// ===================== [PROFILE PAGE] =====================
// /profile.php?user={name} and /profile/{name}

// Reads "<b>Label:</b> value" pairs. Each value runs to the next label.
function readProfileFacts(cell) {
  var facts = {};
  var label = '';
  Array.from(cell?.childNodes || []).forEach(function (node) {
    if (/^(B|STRONG)$/.test(node.nodeName)) {
      label = node.textContent.replace(':', '').trim().toLowerCase();
      facts[label] = '';
    } else if (label) {
      facts[label] += node.nodeName === 'BR' ? '\n' : node.textContent.replace(/\s+/g, ' ');
    }
  });
  Object.keys(facts).forEach(function (key) {
    facts[key] = facts[key].replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').replace(/\((?:everyone|no one|only you) can see this\)/i, '').trim();
  });
  return facts;
}

function readProfileTabs(current) {
  return Array.from(document.querySelectorAll('td.blk_header a[href]'), function (link) {
    var text = link.textContent.trim();
    return { text: text, href: link.href, isActive: text === current };
  });
}

function readProfileName(root) {
  var fromUrl = new URLSearchParams(location.search).get('user') || location.pathname.match(/^\/profile\/([^/]+)/)?.[1] || '';
  try { fromUrl = decodeURIComponent(fromUrl); } catch (e) { /* Keep the encoded name. */ }
  var heading = document.querySelector('div.blk_header_hdr b, td.blk_header_hdr b')?.textContent.match(/^\s*(.+?)['’]s profile/i)?.[1];
  return heading || fromUrl.trim() || root.querySelector('td.blk_profile strong')?.textContent.trim() || 'Profile';
}

// Boxes are a heading ("Clubs (6)" with a "See all" link) followed by the content.
function readProfileBox(root, type, isWanted) {
  var head = Array.from(root.querySelectorAll('div.' + type + '_hdr')).find(function (node) { return !isWanted || isWanted(node); });
  var body = head;
  var climbs = 0;
  // Some headings sit inside an extra div.
  while (head && climbs++ < 3) {
    var next = body.nextElementSibling;
    while (next && !next.matches('.' + type)) next = next.matches('br, script') ? next.nextElementSibling : null;
    if (next) {
      body = next;
      break;
    }
    body = body.parentElement;
  }
  if (!head || body === head || !body?.matches('.' + type)) body = null;
  return {
    head: head,
    body: body,
    count: head?.textContent.match(/\(([\d,]+)\)/)?.[1] || '',
    note: head?.textContent.match(/\(((?:everyone|no one|only you) can see this)\)/i)?.[1] || '',
    url: head?.querySelector('a[href]')?.href || '',
  };
}

function readProfileGalleries(box) {
  return Array.from(box.body?.querySelectorAll('tr') || []).map(function (row) {
    var link = row.querySelector(':scope > td > font a[href*="/gallery/"], :scope > td > font a[href*="gid="], :scope > td a[href*="/gallery/"]:has(> b)');
    // An open folder also lists its galleries in the tree on the left.
    if (!link || row.querySelector('table') || link.closest('[id^="ug_"]')) return null;
    var cells = Array.from(row.children, function (cell) { return cell.textContent.trim(); });
    var rating = Number(row.querySelector('img[src*="ratingstar"]')?.getAttribute('src').match(/ratingstar(\d+)/)?.[1] || 0);
    var date = cells.map(function (text) { return text.match(/\d{4}-\d{2}-\d{2}/)?.[0]; }).find(Boolean);
    return {
      title: link.textContent.trim(),
      url: link.href,
      count: cells.find(function (text) { return /^\d+$/.test(text); }) || '',
      date: date ? formatRelativeDate(date) : '',
      isHD: Boolean(row.querySelector('img[alt*="High" i]')),
      note: [
        cells.find(function (text) { return /^(small|medium|large|huge)$/i.test(text); }),
        rating > 0 && 'rated ' + (rating / 10).toFixed(1),
      ].filter(Boolean).join(', '),
      photos: Array.from(row.nextElementSibling?.querySelectorAll('a[href*="/photo/"]:has(img)') || [], function (photo) {
        return { url: photo.href, src: upgradeThumbUrl(photo.querySelector('img').getAttribute('src')) };
      }),
    };
  }).filter(Boolean);
}

function readProfilePeople(root) {
  var seen = new Set();
  return Array.from(root?.querySelectorAll('a:has(> img)') || []).map(function (link) {
    var url = link.href;
    if (!/profile|clubs?\//.test(url) || seen.has(url)) return null;
    seen.add(url);
    var name = Array.from(root.querySelectorAll('a[href]')).find(function (other) { return other.href === url && other.textContent.trim(); });
    return { url: url, src: link.querySelector('img').getAttribute('src'), name: name?.textContent.trim() || '' };
  }).filter(Boolean);
}

function createProfileSection(title, box) {
  var section = document.createElement('section');
  section.className = 'ife-block';
  var head = document.createElement('header');
  var heading = document.createElement('h2');
  heading.textContent = title;
  head.appendChild(heading);
  if (box?.count && box.count !== '0') {
    var count = document.createElement('small');
    count.textContent = Number(box.count.replace(/,/g, '')).toLocaleString('en');
    heading.append(' ', count);
  }
  if (box?.note) {
    var note = document.createElement('small');
    note.textContent = box.note.charAt(0).toUpperCase() + box.note.slice(1).toLowerCase();
    head.appendChild(note);
  }
  if (box?.url) {
    var all = document.createElement('a');
    all.href = box.url;
    all.textContent = 'See all';
    head.appendChild(all);
  }
  section.appendChild(head);
  return section;
}

function createPeopleGrid(people) {
  var grid = document.createElement('div');
  grid.className = 'ife-grid ife-people';
  people.slice(0, 18).forEach(function (person) {
    var tile = createTile(person.url, upgradeThumbUrl(person.src), person.name);
    var img = tile.querySelector('img');
    img.addEventListener('error', function () { img.src = person.src; }, { once: true });
    grid.appendChild(tile);
  });
  return grid;
}

// Fans and followed people are not in the page: ImageFap loads them as a list of HTML pieces.
function loadProfilePeople(section, action, name) {
  section.hidden = true;
  fetch('/ajax_profile.php?action=' + action + '&user=' + encodeURIComponent(name)).then(function (response) {
    return response.json();
  }).then(function (data) {
    var parsed = new DOMParser().parseFromString((Array.isArray(data) ? data : data?.items || []).join(''), 'text/html');
    var base = parsed.createElement('base');
    base.href = location.origin;
    parsed.head.appendChild(base);
    var people = readProfilePeople(parsed);
    if (!people.length) return;
    section.appendChild(createPeopleGrid(people));
    section.hidden = false;
  }).catch(function () {
    console.warn('[Imagefap Enhancer] Could not load ' + action);
  });
}

// ImageFap builds its comment editor in #edit-overlay after a click on "edit". It is moved into the comment.
function openCommentEditor(item, body) {
  var tries = 0;
  (function find() {
    document.getElementById('exposeMask')?.remove();
    var editor = document.getElementById('edit-overlay');
    if (!editor?.querySelector('textarea')) {
      if (tries++ < 40) setTimeout(find, 50);
      return;
    }
    editor.removeAttribute('style');
    editor.classList.add('ife-editor');
    body.hidden = true;
    item.insertBefore(editor, body.nextSibling);
    editor.querySelector('input[type="button"]')?.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      editor.style.display = 'none';
      body.hidden = false;
    }, { capture: true, once: true });
  })();
}

function createProfileComment(row) {
  var cells = row.querySelectorAll(':scope > td');
  var source = cells[cells.length - 1];
  var person = readProfilePeople(cells[0])[0];
  if (cells.length < 2 || !person) return null;
  var photo = source.querySelector('a[href*="/photo/"]:has(img)');
  var replies = Array.from(source.querySelectorAll('.cmReplies, [id^="replies"]'));
  var forms = Array.from(source.querySelectorAll('form[id^="comments"]'));
  var tools = Array.from(source.querySelectorAll('a[href*="delimgcomment"], a[href*="delcomment="], a[href*="delshout="], a.edit-comment'));
  var date = source.textContent.match(/[A-Z][a-z]{2}\s+\d{1,2},\s+\d{4}/)?.[0] || '';
  // The text is the quote, or what is left once everything else is taken out.
  var copy = source.cloneNode(true);
  copy.querySelectorAll('.cmReplies, [id^="replies"], form, a, script, div[style*="font-weight"]').forEach(function (node) { node.remove(); });
  var text = (copy.querySelector('i') || copy).textContent.replace(/\s+/g, ' ').trim().replace(/^"(.*)"$/, '$1');
  if (!text && !photo) return null;

  var item = document.createElement('article');
  item.className = 'ife-comment';
  var avatar = document.createElement('a');
  avatar.className = 'ife-avatar';
  avatar.href = person.url;
  var face = document.createElement('img');
  face.src = person.src;
  face.alt = '';
  avatar.appendChild(face);
  var main = document.createElement('div');
  var meta = document.createElement('p');
  var name = document.createElement('a');
  name.href = person.url;
  name.textContent = person.name;
  meta.append(name, date ? ' · ' + date : '');
  tools.forEach(function (tool) {
    tool.textContent = tool.matches('.edit-comment') ? 'Edit' : 'Delete';
    meta.append(' · ', tool);
  });
  var body = document.createElement('p');
  body.className = 'ife-comment-text';
  body.textContent = text;
  main.append(meta, body);
  tools.filter(function (tool) { return tool.matches('.edit-comment'); }).forEach(function (tool) {
    tool.addEventListener('click', function () { openCommentEditor(main, body); });
  });
  replies.forEach(function (reply) {
    if (!reply.textContent.trim()) return;
    reply.className = 'ife-replies';
    main.appendChild(reply);
  });
  forms.forEach(function (form) {
    form.classList.add('ife-editor');
    main.appendChild(form);
  });
  item.append(avatar, main);
  if (photo) {
    var thumb = createTile(photo.href, upgradeThumbUrl(photo.querySelector('img').getAttribute('src')), '');
    thumb.setAttribute('aria-label', 'The photo');
    item.appendChild(thumb);
  }
  return item;
}

function createCollapsedText(text) {
  var box = document.createElement('div');
  var body = document.createElement('p');
  body.className = 'ife-about';
  body.textContent = text;
  box.appendChild(body);
  if (text.length > 280 || text.split('\n').length > 4) {
    body.classList.add('is-short');
    var more = createActionChip('Show more', function () {
      more.textContent = body.classList.toggle('is-short') ? 'Show more' : 'Show less';
    });
    box.appendChild(more);
  }
  return box;
}

function buildProfileHead(root, name, facts) {
  var head = document.createElement('header');
  head.className = 'ife-page-head';
  var avatarImage = root.querySelector('td.blk_profile img[width="130"], td.blk_profile img[src*="/images/"], td.blk_profile img[src*="unknown"]');
  if (avatarImage) {
    var full = root.querySelector('td.blk_profile a[href*="/images/full/"]');
    var avatar = document.createElement(full ? 'a' : 'span');
    avatar.className = 'ife-avatar lg';
    if (full) {
      avatar.href = full.href;
      avatar.target = '_blank';
      avatar.dataset.ifeTip = 'Open the full photo';
      avatar.setAttribute('aria-label', 'Open the full photo');
    }
    var image = document.createElement('img');
    image.src = avatarImage.src;
    image.alt = '';
    avatar.appendChild(image);
    head.appendChild(avatar);
  }

  var count = function (value) { return /^\d+$/.test(value || '') ? Number(value).toLocaleString('en') : ''; };
  var text = document.createElement('div');
  var title = document.createElement('h1');
  title.textContent = name;
  text.appendChild(title);
  var certified = root.querySelector('img[src*="real_tstv"], img[title*="certified" i]');
  [
    [facts['last online'] && (/ago/.test(facts['last online']) ? 'Online ' : '') + facts['last online'].toLowerCase(), facts.gender, facts['sexual orientation'], facts.birth && 'born ' + facts.birth, facts.location, certified && (certified.title || 'Certified')],
    [count(facts.fanbase) && count(facts.fanbase) + ' fans', count(facts['images uploaded']) && count(facts['images uploaded']) + ' uploads', count(facts['profile views']) && count(facts['profile views']) + ' profile views', count(facts['images viewed']) && count(facts['images viewed']) + ' images viewed', facts['signed up'] && 'joined ' + facts['signed up']],
  ].forEach(function (parts) {
    var line = document.createElement('p');
    line.textContent = parts.filter(Boolean).join(' · ').replace(/\s+/g, ' ');
    if (line.textContent) text.appendChild(line);
  });

  var actions = document.createElement('div');
  actions.className = 'ife-page-actions';
  var used = new Set();
  Array.from(root.querySelectorAll('.blk_contact a[href]')).forEach(function (link) {
    var label = link.textContent.replace(/\s+/g, ' ').trim();
    if (!label || used.has(label)) return;
    used.add(label);
    var isMessage = /message/i.test(label);
    var action = createActionChip(isMessage ? 'Message' : label.charAt(0).toUpperCase() + label.slice(1).toLowerCase(), link.href);
    if (isMessage) action.className = 'ife-btn';
    actions.appendChild(action);
  });
  // The block link keeps ImageFap's own node, because its script handles the click.
  var block = root.querySelector('#userblockwidget');
  if (block?.querySelector('a')) actions.appendChild(block);

  head.append(text, actions);
  return head;
}

function cleanUserProfileDOM() {
  var root = document.querySelector('table.expp-container:has(.blk_profile)');
  if (!root || document.querySelector('.ife-profile-page')) return;
  var name = readProfileName(root);
  var cell = Array.from(root.querySelectorAll('td.blk_profile')).find(function (node) { return node.querySelector(':scope > b, :scope > strong'); });
  var facts = readProfileFacts(cell);

  var container = document.createElement('div');
  container.className = 'ife-results ife-profile-page';
  var verify = root.querySelector('a[href*="verify_account.php"]');
  var tabs = readProfileTabs('Profile');
  if (tabs.length) container.appendChild(createProfileTabs(tabs));
  container.appendChild(buildProfileHead(root, name, facts));

  var own = document.createElement('div');
  own.className = 'ife-filters';
  if (verify) own.appendChild(createActionChip('Verify your account', verify.href));
  [
    ['Edit profile', 'a[href*="myprofile.php?tab=account"]'],
    ['Edit interests', 'a[href*="myprofile.php?tab=interests"]'],
    ['Write a blog post', 'a[href*="blogedit.php"]'],
    ['People you follow', 'a[href*="myfanlist.php"]'],
  ].forEach(function (item) {
    var link = root.querySelector(item[1]);
    if (link) own.appendChild(createActionChip(item[0], link.href));
  });
  if (own.childElementCount) container.appendChild(own);

  var about = facts['about me'] || '';
  if (about && !/write your ['"]?about me/i.test(about)) container.appendChild(createCollapsedText(about));
  var interests = document.createElement('div');
  interests.className = 'ife-filters';
  root.querySelectorAll('td.blk_profile a[href*="interest="], td.blk_profile a[href*="search.php?inter="]').forEach(function (link) {
    interests.appendChild(createActionChip(link.textContent.trim(), link.href));
  });
  if (interests.childElementCount) container.appendChild(interests);

  [['Galleries', 'blk_galleries'], ['Favorites', 'blk_favorites']].forEach(function (item) {
    var box = readProfileBox(root, item[1]);
    var galleries = readProfileGalleries(box);
    // A box can have a count but no rows. The link is still useful then.
    if (!galleries.length && (!box.url || !Number(box.count.replace(/,/g, '')))) return;
    var section = createProfileSection(item[0], box);
    var grid = document.createElement('div');
    grid.className = 'ife-grid';
    galleries.forEach(function (gallery) {
      grid.appendChild(createGalleryTile(gallery));
    });
    if (galleries.length) section.appendChild(grid);
    container.appendChild(section);
  });

  var fans = readProfileBox(root, 'blk_fanbase', function (node) { return node.matches('.subscriber_extra_block'); });
  var fanSection = createProfileSection('Fans', fans);
  container.appendChild(fanSection);
  loadProfilePeople(fanSection, 'subscribers', name);
  var following = readProfileBox(root, 'blk_fanbase', function (node) { return node.matches('.fanbase_block_ext') || node.querySelector('a[href*="myfanlist.php"]'); });
  if (following.head) {
    var followingSection = createProfileSection('Following', following);
    container.appendChild(followingSection);
    loadProfilePeople(followingSection, 'fanlist', name);
  }
  [['Clubs', 'blk_clubs'], ['Relations', 'blk_relations']].forEach(function (item) {
    var box = readProfileBox(root, item[1]);
    var people = readProfilePeople(box.body);
    if (!people.length) return;
    var section = createProfileSection(item[0], box);
    section.appendChild(createPeopleGrid(people));
    container.appendChild(section);
  });

  [['Status updates', /status update/i, 'textarea[name="shout"]'], ['Comments', /^\s*comments/i, 'textarea[name="message"]']].forEach(function (item) {
    var box = readProfileBox(root, 'blk_comments', function (node) { return item[1].test(node.textContent); });
    var comments = Array.from(box.body?.querySelectorAll('tr') || [], createProfileComment).filter(Boolean);
    var form = Array.from(root.querySelectorAll('form')).find(function (node) { return node.querySelector(item[2]); });
    if (!comments.length && !form) return;
    var section = createProfileSection(item[0], box);
    if (form) {
      form.classList.add('ife-editor');
      section.appendChild(form);
    }
    comments.slice(0, 10).forEach(function (comment) { section.appendChild(comment); });
    container.appendChild(section);
  });

  // The old page stays hidden, because ImageFap's scripts still use parts of it.
  var host = document.getElementById('main') || root.parentElement;
  var old = document.createElement('div');
  old.hidden = true;
  old.append(...host.childNodes);
  host.append(container, old);
}
