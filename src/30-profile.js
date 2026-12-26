// ===================== [PROFILE PAGES] =====================
// The pages behind the profile's menu. They share its sidebar.

function buildProfileSubpage(current, title) {
  var root = document.getElementById('postswrapper') || document.querySelector('center.expp-container, .expp-container, div.blk_videos');
  if (!root || document.querySelector('.ife-page')) return null;
  var frame = createPage(current.toLowerCase());
  // A blog post has no profile menu, so its writer is unknown.
  if (readProfileTabs(current).length) addProfileSide(frame.side, readProfileName(root), current);
  frame.root = root;
  frame.head = addPageHead(frame.main, title || current);
  return frame;
}

function addProfilePages(frame) {
  var link = frame.root.querySelector('a[href*="page="]');
  var pages = readPageLinks(link?.parentElement);
  if (!pages.length) return;
  frame.main.appendChild(createPageLinks(pages));
}

// ===================== [NEWSFEED] =====================
// /newsfeed.php?user={name}

const FEED_KINDS = { gallery: 'Galleries', status: 'Status updates', comment: 'Comments' };

function readFeedPosts(root) {
  return Array.from(root.querySelectorAll('table')).filter(function (table) {
    return table.querySelector('div.avatar') && !table.querySelector(':scope table div.avatar');
  }).map(function (table) {
    var person = readProfilePeople(table.querySelector('div.avatar'))[0];
    var body = table.querySelector('div.avatar').closest('td').nextElementSibling;
    if (!person || !body) return null;
    var link = body.querySelector('a[href*="/gallery/"]:has(b), a[href*="gallery.php?gid="]:has(b)');
    var photos = Array.from(body.querySelectorAll('a[href*="/photo/"]:has(img)'), function (photo) {
      return { url: photo.href, src: photo.querySelector('img').getAttribute('src') };
    });
    var text = '';
    if (!link) {
      var copy = body.cloneNode(true);
      copy.querySelectorAll('div.blk_comments, a:has(img), script').forEach(function (node) { node.remove(); });
      text = (copy.querySelector('i') || copy).textContent.replace(/\s+/g, ' ').trim().replace(/^"(.*)"$/, '$1');
    }
    // The page cuts long names in the text of the link, not in its address.
    var name = decodeURIComponent(person.url.match(/\/profile\/([^/?#]+)/)?.[1] || '') || person.name;
    return {
      kind: link ? 'gallery' : photos.length ? 'comment' : 'status',
      key: link ? link.getAttribute('href') : name + ' ' + (photos[0]?.url || '') + ' ' + text.slice(0, 60),
      person: { name: name, url: person.url, src: person.src },
      date: body.querySelector('span.blk_comments')?.textContent.trim() || '',
      title: link?.textContent.trim() || '',
      url: link?.href || '',
      photos: photos,
      text: text,
    };
  }).filter(function (post) { return post && (post.url || post.text || post.photos.length); });
}

function createFeedPost(post) {
  var item = document.createElement('article');
  item.className = 'ife-post';
  item.dataset.kind = post.kind;
  var head = document.createElement('header');
  var words = document.createElement('div');
  var title = document.createElement('h2');
  var titleLink = document.createElement('a');
  titleLink.href = post.url || post.person.url;
  titleLink.textContent = post.title || post.person.name;
  title.appendChild(titleLink);
  var meta = document.createElement('p');
  if (post.kind === 'gallery') {
    var author = document.createElement('a');
    author.href = post.person.url;
    author.textContent = post.person.name;
    meta.append(author, post.date ? ', ' + post.date : '');
  } else {
    meta.textContent = [post.kind === 'comment' ? 'Commented on a photo' : 'Status', post.date].filter(Boolean).join(', ');
  }
  words.append(title, meta);
  head.append(createFace(post.person.src, post.person.url, post.person.name), words);
  item.appendChild(head);

  var photos = post.photos.slice(0, post.kind === 'gallery' ? 4 : 1).map(function (photo, i) {
    var tile = createPersonTile({ url: photo.url, src: photo.src, name: '' });
    tile.setAttribute('aria-label', post.kind === 'gallery' ? post.title + ', photo ' + (i + 1) : 'The photo');
    return tile;
  });
  if (post.kind === 'gallery') {
    var id = post.url.match(/(?:gid=|\/gallery\/)(\d+)/)?.[1];
    if (id) head.appendChild(createFavoriteButton('gallery', id, post.title));
    var strip = document.createElement('div');
    strip.className = 'ife-post-photos';
    strip.append(...photos);
    item.appendChild(strip);
  } else {
    head.append(...photos);
    var text = document.createElement('p');
    text.className = 'ife-post-text';
    text.textContent = post.text;
    item.appendChild(text);
  }
  return item;
}

// Remembers the newest post of the last visit. Reloads within half an hour count as the same visit.
function readFeedVisit(name, newestKey) {
  var store = 'pfFeedVisit:' + name.toLowerCase();
  var saved = null;
  try { saved = JSON.parse(GM_getValue(store, 'null')); } catch (e) { /* Start again. */ }
  var last = saved && Date.now() - saved.time < 1800000 ? saved.last : saved && { key: saved.key, time: saved.time };
  GM_setValue(store, JSON.stringify({ key: newestKey, time: Date.now(), last: last || null }));
  return last;
}

function formatTimeAgo(time) {
  var hours = Math.floor((Date.now() - time) / 3600000);
  if (hours < 1) return 'less than an hour ago';
  if (hours < 24) return hours === 1 ? 'an hour ago' : hours + ' hours ago';
  var days = Math.floor(hours / 24);
  return days === 1 ? 'yesterday' : days + ' days ago';
}

function cleanNewsfeedDOM() {
  if (!document.getElementById('postswrapper')) return;
  var frame = buildProfileSubpage('Newsfeed');
  if (!frame) return;
  var posts = readFeedPosts(frame.root);
  var name = readProfileName(frame.root);
  var visit = posts.length ? readFeedVisit(name, posts[0].key) : null;
  var shown = new Set();
  var feed = document.createElement('div');
  feed.className = 'ife-feed';

  var hidden = GM_getValue('pfFeedHidden', '').split(' ').filter(Boolean);
  Object.keys(FEED_KINDS).forEach(function (kind) {
    var chip = createActionChip(FEED_KINDS[kind], function () {
      hidden = hidden.includes(kind) ? hidden.filter(function (other) { return other !== kind; }) : hidden.concat(kind);
      GM_setValue('pfFeedHidden', hidden.join(' '));
      filter();
      watch();
    });
    chip.dataset.kind = kind;
    frame.head.querySelector('.ife-head-end').appendChild(chip);
  });
  var status = createEmptyText('');
  status.setAttribute('role', 'status');

  function filter() {
    frame.head.querySelectorAll('[data-kind]').forEach(function (chip) { chip.setAttribute('aria-pressed', String(!hidden.includes(chip.dataset.kind))); });
    feed.querySelectorAll('.ife-post').forEach(function (item) { item.hidden = hidden.includes(item.dataset.kind); });
    var isEmpty = !feed.querySelector('.ife-post:not([hidden])');
    status.textContent = isEmpty && shown.size ? 'Everything is filtered out. Turn a filter back on.'
      : isDone ? (shown.size ? 'That is all of it.' : 'Nothing here yet. Become a fan of someone to fill it.') : 'Loading';
  }
  function add(list) {
    list.forEach(function (post) {
      if (shown.has(post.key)) return;
      if (visit && post.key === visit.key && shown.size) {
        var seen = document.createElement('div');
        seen.className = 'ife-seen';
        seen.textContent = 'You were here ' + formatTimeAgo(visit.time);
        feed.appendChild(seen);
      }
      shown.add(post.key);
      feed.appendChild(createFeedPost(post));
    });
    filter();
  }

  // Each batch of older posts comes with the time of its last post, in a script.
  var source = Array.from(document.scripts, function (script) { return script.textContent; }).join('\n');
  var userId = source.match(/newsdata\.php\?userid=(\d+)/)?.[1];
  var time = source.match(/var ts = (\d+)/)?.[1];
  var isDone = !userId || !time;
  var isLoading = false;
  // The script of the page would load the same posts again. Without a time it does not.
  if (typeof unsafeWindow !== 'undefined') unsafeWindow.ts = 0;

  function load() {
    if (isDone || isLoading || hidden.length === Object.keys(FEED_KINDS).length) return;
    isLoading = true;
    fetch('/ajax/newsdata.php?userid=' + userId + '&status=&galleries=&comments=&ts=' + time).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var base = doc.createElement('base');
      base.href = location.origin;
      doc.head.appendChild(base);
      var next = html.match(/\bts\s*=\s*['"]?(\d+)/)?.[1];
      var older = readFeedPosts(doc);
      isDone = !older.length || !next || next === time;
      time = next;
      isLoading = false;
      add(older);
      watch();
    }).catch(function () {
      isLoading = false;
      status.textContent = 'Could not load older posts. Scroll to try again.';
    });
  }
  var observer = new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) load(); }, { rootMargin: '0px 0px 1200px' });
  // A new observation reports at once, also when the end of the feed is still on the screen.
  function watch() {
    observer.unobserve(status);
    if (!isDone) observer.observe(status);
  }

  frame.main.append(feed, status);
  mountPage(frame, frame.root);
  add(posts);
  watch();
}

// ===================== [VIDEOS, COMMENTS, CLUBS, FANS, BLOG] =====================

function readProfileVideos(root) {
  var seen = new Set();
  return Array.from(root.querySelectorAll('.blk_videos a:has(img)')).map(function (link) {
    if (!/video/.test(link.href) || seen.has(link.href)) return null;
    seen.add(link.href);
    var cell = link.closest('td') || link.parentElement;
    var img = link.querySelector('img');
    var name = Array.from(root.querySelectorAll('a[href]')).find(function (other) { return other.href === link.href && other.textContent.trim(); });
    var date = cell.textContent.match(/\b(\d{1,2} [A-Za-z]{3},? \d{4}|\d+ \w+ ago)\b/)?.[1];
    return createTile(link.href, img.getAttribute('src'), name?.textContent.trim() || img.alt || 'Video', date ? formatRelativeDate(date) : '', cell.textContent.match(/\b\d{1,2}:\d{2}(?::\d{2})?\b/)?.[0]);
  }).filter(Boolean);
}

function cleanProfileVideosDOM() {
  var frame = buildProfileSubpage('Videos');
  if (!frame) return;
  var tiles = readProfileVideos(document);
  frame.main.appendChild(tiles.length ? createGrid(tiles) : createEmptyText('No videos yet.'));
  addProfilePages(frame);
  mountPage(frame, frame.root);
}

// Also /blogcomments.php?topicid={id}: one blog post with its comments.
function cleanProfileCommentsDOM() {
  var isBlog = location.pathname.includes('blogcomments.php');
  var frame = buildProfileSubpage(isBlog ? 'Blog' : 'Comments');
  if (!frame) return;
  var root = frame.root;
  if (isBlog) {
    var post = readBlogPosts(root)[0];
    if (post) {
      frame.head.querySelector('h1').textContent = post.title;
      frame.head.querySelector('small').textContent = post.date;
      var story = document.createElement('div');
      story.className = 'ife-blog-text';
      story.append(...post.body);
      frame.main.appendChild(story);
    }
  } else {
    var isPhotos = new URLSearchParams(location.search).get('view') === 'image';
    frame.head.querySelector('.ife-head-end').appendChild(createSortSegment([['On the profile', ''], ['On photos', 'image']].map(function (item) {
      var url = new URL(location.href);
      url.searchParams.set('view', item[1]);
      url.searchParams.delete('page');
      return { text: item[0], href: url.href, isActive: isPhotos === Boolean(item[1]) };
    }), 'Which comments'));
  }

  var comments = Array.from(root.querySelectorAll('tr:has(> td div.avatar)')).filter(function (row) { return !row.querySelector(':scope tr div.avatar'); }).map(createProfileComment).filter(Boolean);
  var form = root.querySelector('textarea[name="message"]')?.form;
  var write = root.querySelector('a[href*="addcomment"]');
  if (form) {
    form.classList.add('ife-editor');
    frame.main.appendChild(form);
  } else if (write) {
    var chip = createActionChip('Add a comment', write.href);
    chip.className = 'ife-btn pill';
    frame.main.appendChild(chip);
  }
  if (comments.length) {
    var cards = document.createElement('div');
    cards.className = 'ife-cards';
    cards.append(...comments);
    frame.main.appendChild(cards);
  } else {
    frame.main.appendChild(createEmptyText('No comments yet.'));
  }
  addProfilePages(frame);
  mountPage(frame, root);
}

function cleanProfileClubsDOM() {
  buildPeoplePage('Clubs', 'Clubs', 'Not in any club yet.');
}

function cleanProfileFanbaseDOM() {
  if (location.pathname.includes('myfanlist.php')) buildPeoplePage('Following', 'Following', 'Not following anyone yet.');
  else buildPeoplePage('Fanbase', 'Fans', 'No fans yet.');
}

function buildPeoplePage(current, title, emptyText) {
  var frame = buildProfileSubpage(current, title);
  if (!frame) return;
  var people = readProfilePeople(frame.root);
  frame.main.appendChild(people.length ? createGrid(people.map(createPersonTile)) : createEmptyText(emptyText));
  addProfilePages(frame);
  mountPage(frame, frame.root);
}

// All posts share one table. A post ends with its "Posted on" row.
function readBlogPosts(root) {
  var ends = Array.from(root.querySelectorAll('tr')).filter(function (row) { return !row.querySelector('tr') && /Posted on\s*:/.test(row.textContent); });
  return ends.map(function (end) {
    var rows = [];
    for (var row = end.previousElementSibling; row && !ends.includes(row); row = row.previousElementSibling) rows.unshift(row);
    var title = rows.map(function (item) { return item.querySelector('b'); }).find(Boolean);
    var comments = end.querySelector('a[href*="blogcomments.php"]');
    // The words are in the row after the title.
    var body = rows.slice(rows.indexOf(title?.closest('tr')) + 1).find(function (item) { return item.textContent.trim(); });
    return {
      title: title?.textContent.trim() || 'Blog post',
      date: end.textContent.match(/Posted on\s*:\s*([^|]+)/)?.[1].trim() || '',
      src: rows.map(function (item) { return item.querySelector('img'); }).find(Boolean)?.getAttribute('src') || '',
      url: comments?.href || '',
      comments: Number(comments?.textContent.match(/\((\d+)\)/)?.[1] || 0),
      text: body?.textContent.replace(/\s+/g, ' ').trim() || '',
      body: Array.from(body?.querySelector('td:last-child')?.childNodes || []),
    };
  });
}

function cleanProfileBlogDOM() {
  var frame = buildProfileSubpage('Blog');
  if (!frame) return;
  var posts = readBlogPosts(frame.root);
  var feed = document.createElement('div');
  feed.className = 'ife-cards';
  posts.forEach(function (post) {
    var card = document.createElement('a');
    card.className = 'ife-club';
    card.href = post.url;
    var tile = document.createElement('span');
    tile.className = 'ife-tile';
    if (post.src) {
      var img = document.createElement('img');
      img.src = post.src;
      img.alt = '';
      tile.appendChild(img);
    }
    var words = document.createElement('div');
    var title = document.createElement('h3');
    title.textContent = post.title;
    var text = document.createElement('p');
    text.textContent = post.text;
    var foot = document.createElement('div');
    foot.className = 'ife-club-foot';
    [post.date, post.comments === 1 ? '1 comment' : post.comments + ' comments'].forEach(function (fact) {
      var part = document.createElement('span');
      part.textContent = fact;
      foot.appendChild(part);
    });
    words.append(title, text, foot);
    card.append(tile, words);
    feed.appendChild(card);
  });
  frame.main.appendChild(posts.length ? feed : createEmptyText('No blog posts yet.'));
  addProfilePages(frame);
  mountPage(frame, frame.root);
}
