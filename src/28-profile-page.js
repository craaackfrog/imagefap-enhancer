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
      // The first cell is the title, which can be a number too.
      count: cells.slice(1).find(function (text) { return /^\d+$/.test(text); }) || '',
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

function createPersonTile(person, note) {
  var tile = createTile(person.url, upgradeThumbUrl(person.src), person.name, note);
  var img = tile.querySelector('img');
  img.addEventListener('error', function () { img.src = person.src; }, { once: true });
  return tile;
}

// Fans and followed people are not in the page: ImageFap loads them as a list of HTML pieces.
// That list can be shorter than the count. `box.url` is the page with everyone.
function loadProfilePeople(section, action, name, box, onCount) {
  section.hidden = true;
  var known = Number(box.count.replace(/,/g, ''));
  fetch('/ajax_profile.php?action=' + action + '&user=' + encodeURIComponent(name)).then(function (response) {
    return response.json();
  }).then(function (data) {
    var parsed = new DOMParser().parseFromString((Array.isArray(data) ? data : data?.items || []).join(''), 'text/html');
    var base = parsed.createElement('base');
    base.href = location.origin;
    parsed.head.appendChild(base);
    var people = readProfilePeople(parsed);
    if (!box.url || known <= people.length) return people;
    return fetchPage(box.url).then(function (doc) {
      var all = readProfilePeople(doc.querySelector('center.expp-container, .expp-container'));
      return all.length > people.length ? all : people;
    }).catch(function () { return people; });
  }).then(function (people) {
    if (!people.length) return;
    var count = known || people.length;
    section.querySelector('header small').textContent = count.toLocaleString('en');
    onCount?.(count);
    addShelf(section, people.map(function (person) { return createPersonTile(person); }));
    section.hidden = false;
  }).catch(function () {
    console.warn('[Imagefap Enhancer] Could not load ' + action);
  });
}

// The profile shows only the newest favorites, or none. The folders fill the rest of the row.
function addFavoriteFolders(section, url) {
  var shelf = section.querySelector('.ife-shelf');
  section.hidden = !shelf.children.length;
  if (!url) return;
  fetchPage(url).then(function (doc) {
    shelf.append(...readFolderCards(doc).map(function (card) {
      var tile = createFolderTile(card);
      tile.querySelector('.ife-caption').replaceWith(createTileCaption(card.title, 'Folder'));
      return tile;
    }));
    section.hidden = !shelf.children.length;
    // The arrows depend on the number of tiles.
    shelf.dispatchEvent(new Event('scroll'));
  }).catch(function () { /* The newest favorites are still there. */ });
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
  var avatar = createFace(person.src, person.url, person.name);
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

function isOwnProfile(root) {
  return Boolean(root.querySelector('a[href*="myprofile.php?tab=account"]'));
}

// What the sidebar shows about a person. `doc` is their profile page.
function readProfileCard(doc) {
  var root = doc.querySelector('table.expp-container:has(.blk_profile)');
  if (!root) throw new Error('No profile');
  var cell = Array.from(root.querySelectorAll('td.blk_profile')).find(function (node) { return node.querySelector(':scope > b, :scope > strong'); });
  var facts = readProfileFacts(cell);
  var number = function (value) { return Number(value) ? Number(value).toLocaleString('en') : ''; };
  var certified = root.querySelector('img[src*="real_tstv"], img[title*="certified" i]');
  var about = facts['about me'] || '';
  var isOwn = isOwnProfile(root);
  var counts = {};
  [['Galleries', 'blk_galleries'], ['Favorites', 'blk_favorites'], ['Clubs', 'blk_clubs']].forEach(function (item) { counts[item[0]] = readProfileBox(root, item[1]).count; });
  counts.Comments = readProfileBox(root, 'blk_comments', function (node) { return /^\s*comments/i.test(node.textContent); }).count;
  counts.Following = readFollowingBox(root).count;
  counts.Fanbase = readProfileBox(root, 'blk_fanbase', function (node) { return node.matches('.subscriber_extra_block'); }).count || facts.fanbase || '';
  return {
    src: root.querySelector('td.blk_profile img[width="130"], td.blk_profile img[src*="/images/"], td.blk_profile img[src*="unknown"]')?.src || '',
    fullUrl: root.querySelector('td.blk_profile a[href*="/images/full/"]')?.href || '',
    about: /write your ['"]?about me/i.test(about) ? '' : about,
    facts: [
      ['Online', facts['last online'] && facts['last online'].charAt(0).toUpperCase() + facts['last online'].slice(1).toLowerCase()],
      // The owner knows these.
      ['Gender', !isOwn && facts.gender], ['Orientation', !isOwn && facts['sexual orientation']], ['Born', !isOwn && facts.birth],
      ['From', facts.location?.replace(/\s+/g, ' ')], ['Joined', facts['signed up']?.replace(/ and \d+ days?/, '')],
      ['Views', number(facts['profile views'])], ['Uploads', number(facts['images uploaded'])], ['Seen', !isOwn && number(facts['images viewed'])],
      ['Status', certified && (certified.title || 'Certified')],
    ],
    counts: counts,
    followingUrl: readFollowingBox(root).url,
    galleries: readProfileGalleries(readProfileBox(root, 'blk_galleries')),
  };
}

function readFollowingBox(root) {
  return readProfileBox(root, 'blk_fanbase', function (node) { return node.matches('.fanbase_block_ext') || node.querySelector('a[href*="myfanlist.php"]'); });
}

// The other pages of a person do not have this data. It is read from their profile and kept until the tab closes.
function fetchProfile(name) {
  var key = 'ife-profile-' + name;
  try {
    var saved = JSON.parse(sessionStorage.getItem(key));
    if (saved && Date.now() - saved.time < 3600000) return Promise.resolve(saved.card);
  } catch (e) { /* Read it again. */ }
  return fetchPage('/profile.php?user=' + encodeURIComponent(name)).then(readProfileCard).then(function (card) {
    try { sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), card: card })); } catch (e) { /* The storage is full. */ }
    return card;
  });
}

const PROFILE_ICONS = { Profile: 'user', Newsfeed: 'feed', Galleries: 'images', Videos: 'video', Favorites: 'heart', Fanbase: 'users', Following: 'users', Clubs: 'home', Comments: 'chat', Blog: 'pen' };

// The same sidebar on every page of a person. `actions` are nodes for the card. The folder pages show only the menu.
function addProfileSide(side, name, current, actions, isMenuOnly) {
  var tabs = readProfileTabs(current);
  var box = document.createElement('div');
  box.className = 'ife-side-card';
  box.hidden = Boolean(isMenuOnly);
  side.appendChild(box);
  var nav = null;

  function render(profile) {
    var face = createFace(profile?.src, profile?.fullUrl, 'Open the full photo');
    face.classList.add('lg');
    if (profile?.fullUrl) face.target = '_blank';
    var title = document.createElement('h1');
    title.textContent = name;
    box.replaceChildren(face, title);
    if (profile?.about) box.appendChild(createCollapsedText(profile.about));
    if (profile) box.appendChild(createFactList(profile.facts));
    if (actions?.length) {
      var row = document.createElement('div');
      row.className = 'ife-side-actions';
      row.append(...actions);
      box.appendChild(row);
    }
    var items = tabs.map(function (tab) {
      var count = Number((profile?.counts[tab.text] || '').replace(/,/g, ''));
      return { text: tab.text === 'Fanbase' ? 'Fans' : tab.text, icon: PROFILE_ICONS[tab.text], href: tab.href, note: count ? count.toLocaleString('en') : '', isCurrent: tab.isActive };
    });
    if (profile?.followingUrl) {
      items.splice(items.findIndex(function (item) { return item.text === 'Fans'; }) + 1, 0, { text: 'Following', icon: 'users', href: profile.followingUrl, note: profile.counts.Following });
    }
    var old = nav;
    nav = document.createElement('div');
    nav.className = 'ife-side-rows';
    if (isMenuOnly && name) {
      var heading = document.createElement('h2');
      heading.textContent = name;
      nav.appendChild(heading);
    }
    nav.append(...items.map(createSideRow));
    if (old) old.replaceWith(nav);
    else if (items.length) box.after(nav);
    addMoreRow(side);
  }

  if (current === 'Profile') {
    render(readProfileCard(document));
  } else {
    render(null);
    if (name) fetchProfile(name).then(render).catch(function () { console.warn('[Imagefap Enhancer] Could not read the profile'); });
  }
}

// The main action is a button. The others are behind "More", and becoming a fan stays outside.
function readProfileActions(root) {
  var isOwn = isOwnProfile(root);
  var used = new Set();
  var main = null;
  var fan = null;
  var rows = [];
  var addRow = function (label, url) {
    var row = document.createElement('a');
    row.className = 'ife-menu-row';
    row.href = url;
    row.textContent = label;
    rows.push(row);
  };
  Array.from(root.querySelectorAll('.blk_contact a[href]')).forEach(function (link) {
    var label = link.textContent.replace(/\s+/g, ' ').trim();
    if (!label || used.has(label) || link.closest('#userblockwidget')) return;
    used.add(label);
    var isMessage = /message/i.test(label);
    if (isMessage && isOwn) return;
    var isMain = isMessage && !main;
    if (!isMain && !/\bfan\b/i.test(label)) return addRow(label.charAt(0).toUpperCase() + label.slice(1).toLowerCase(), link.href);
    var button = document.createElement('a');
    button.className = 'ife-btn pill';
    button.href = link.href;
    button.textContent = isMain ? 'Message' : label;
    if (isMain) main = button;
    else {
      button.classList.add('quiet');
      fan = button;
    }
  });
  [
    ['Edit profile', 'a[href*="myprofile.php?tab=account"]'],
    ['Edit interests', 'a[href*="myprofile.php?tab=interests"]'],
    ['Write a blog post', 'a[href*="blogedit.php"]'],
    ['Verify your account', 'a[href*="verify_account.php"]'],
  ].forEach(function (item) {
    var link = root.querySelector(item[1]);
    if (!link) return;
    if (item[0] !== 'Edit profile') return addRow(item[0], link.href);
    main = document.createElement('a');
    main.className = 'ife-btn pill';
    main.href = link.href;
    main.textContent = item[0];
  });
  // The block link keeps ImageFap's own node, because its script handles the click.
  var block = root.querySelector('#userblockwidget');
  if (block?.querySelector('a')) {
    block.querySelector('a').className = 'ife-menu-row';
    rows.push(block);
  }
  return [main, rows.length && createMoreMenu(rows), fan].filter(Boolean);
}

function createMoreMenu(rows) {
  var box = document.createElement('div');
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'ife-icon-btn';
  setIfeButton(button, 'More actions', 'more');
  var menu = document.createElement('div');
  menu.className = 'ife-menu ife-more-menu';
  menu.popover = 'auto';
  menu.append(...rows);
  button.popoverTargetElement = menu;
  menu.addEventListener('toggle', function (event) {
    if (event.newState !== 'open') return;
    var place = button.getBoundingClientRect();
    menu.style.left = Math.max(12, Math.min(window.innerWidth - menu.offsetWidth - 12, place.left)) + 'px';
    menu.style.top = Math.max(12, Math.min(window.innerHeight - menu.offsetHeight - 12, place.bottom + 8)) + 'px';
  });
  box.append(button, menu);
  return box;
}

// ImageFap's form, on one line. Its prompt is typed into the field, so it becomes a placeholder.
function createStatusForm(form) {
  var field = form.querySelector('textarea[name="shout"]');
  var submit = form.querySelector('input[type="submit"]');
  field.value = '';
  field.rows = 1;
  field.required = true;
  field.placeholder = 'Say something to your fans';
  field.setAttribute('aria-label', 'Status update');
  field.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit(submit);
  });
  // The visible name is not the value that ImageFap receives.
  var button = document.createElement('button');
  button.className = 'ife-btn pill';
  button.name = submit.name;
  button.value = submit.value;
  button.textContent = 'Post';
  form.className = 'ife-status-form';
  submit.replaceWith(button);
  submit = button;
  form.querySelectorAll('br').forEach(function (node) { node.remove(); });
  return form;
}

function cleanUserProfileDOM() {
  var root = document.querySelector('table.expp-container:has(.blk_profile)');
  if (!root || document.querySelector('.ife-profile-page')) return;
  var name = readProfileName(root);
  var frame = createPage('profile');
  addProfileSide(frame.side, name, 'Profile', readProfileActions(root));

  var status = root.querySelector('form:has(textarea[name="shout"])');
  if (status) frame.main.appendChild(createStatusForm(status));

  var addComments = function (title, pattern, field) {
    var box = readProfileBox(root, 'blk_comments', function (node) { return pattern.test(node.textContent); });
    var comments = Array.from(box.body?.querySelectorAll('tr') || [], createProfileComment).filter(Boolean);
    var form = field && Array.from(root.querySelectorAll('form')).find(function (node) { return node.querySelector(field); });
    if (!comments.length && !form) return;
    var section = createSection(title, box);
    if (form) {
      form.classList.add('ife-editor');
      section.appendChild(form);
    }
    var cards = document.createElement('div');
    cards.className = 'ife-cards';
    cards.append(...comments.slice(0, 12));
    section.appendChild(cards);
    frame.main.appendChild(section);
  };
  addComments('Status updates', /status update/i);

  [['Galleries', 'blk_galleries'], ['Favorites', 'blk_favorites']].forEach(function (item) {
    var box = readProfileBox(root, item[1]);
    var galleries = readProfileGalleries(box);
    var isFavorites = item[0] === 'Favorites';
    // A box can have a count but no rows. The sidebar still links to the page.
    if (!galleries.length && (!isFavorites || !Number(box.count.replace(/,/g, '')))) return;
    var section = createSection(item[0], box);
    addShelf(section, galleries.map(createGalleryTile));
    if (isFavorites) addFavoriteFolders(section, box.url);
    frame.main.appendChild(section);
  });

  var fanBox = readProfileBox(root, 'blk_fanbase', function (node) { return node.matches('.subscriber_extra_block'); });
  var fans = createSection('Fans', fanBox);
  frame.main.appendChild(fans);
  loadProfilePeople(fans, 'subscribers', name, fanBox);
  var box = readFollowingBox(root);
  if (box.head) {
    var following = createSection('Following', box);
    frame.main.appendChild(following);
    loadProfilePeople(following, 'fanlist', name, box, function (count) {
      var row = Array.from(frame.side.querySelectorAll('.ife-side-row')).find(function (node) { return node.querySelector('span').textContent === 'Following'; });
      if (!row || row.querySelector('small')) return;
      var note = document.createElement('small');
      note.textContent = count.toLocaleString('en');
      row.appendChild(note);
    });
  }
  [['Clubs', 'blk_clubs'], ['Relations', 'blk_relations']].forEach(function (item) {
    var group = readProfileBox(root, item[1]);
    var people = readProfilePeople(group.body);
    if (!people.length) return;
    var section = createSection(item[0], group);
    addShelf(section, people.map(function (person) { return createPersonTile(person); }));
    frame.main.appendChild(section);
  });
  addComments('Comments', /^\s*comments/i, 'textarea[name="message"]');

  var interests = Array.from(root.querySelectorAll('td.blk_profile a[href*="interest="], td.blk_profile a[href*="search.php?inter="]'));
  if (interests.length) {
    var section = createSection('Interests');
    var chips = document.createElement('div');
    chips.className = 'ife-chips';
    interests.forEach(function (link) { chips.appendChild(createActionChip(link.textContent.trim(), link.href)); });
    section.appendChild(chips);
    frame.main.appendChild(section);
  }
  mountPage(frame, root);
}
