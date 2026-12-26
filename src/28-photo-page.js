// ===================== [PHOTO PAGE] =====================
// /photo/{id}/ and image.php?id={id}
// ImageFap's own slideshow stays in charge: it loads the photo, the rating and the comments, and it follows the hash.
// This page only moves its parts and reads what it writes.

function readPhotoGallery() {
  var clean = function (text) { return (text || '').replace(/\s+/g, ' ').trim(); };
  var info = document.querySelector('.image_info');
  var link = info?.querySelector('a[href*="gallery.php?gid="]') || document.querySelector('#main a[href*="gallery.php?gid="]');
  var author = info?.querySelector('a[href*="profile.php?user="]') || document.querySelector('#main a[href*="profile.php?user="]');
  var id = document.getElementById('galleryid_input')?.value || (link && new URL(link.href).searchParams.get('gid')) || '';
  return {
    id: id,
    title: clean(link?.textContent) || 'Gallery',
    url: link?.href || (id && 'https://www.imagefap.com/gallery/' + id),
    author: (author && new URL(author.href).searchParams.get('user')) || '',
    authorUrl: author?.href || '',
    galleriesUrl: document.querySelector('td.mnu0 a[href*="usergallery.php"]')?.href || '',
    categories: Array.from(info?.querySelectorAll('a[href*="/pics/"]') || [], function (item) {
      return { text: clean(item.textContent), href: item.href };
    }),
  };
}

// The average, such as "4.2". ImageFap keeps "sum|votes" in its slideshow and shows only whole stars.
function readPhotoRating(index) {
  var native = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window)._gallery;
  var votes = String(native?.data?.[index]?.votes || '').split('|').map(Number);
  return votes[1] > 0 ? (votes[0] / votes[1]).toFixed(1) : '';
}

// What the slideshow shows now.
function readCurrentPhoto() {
  var text = function (id) { return document.getElementById(id)?.textContent.trim() || ''; };
  var src = document.querySelector('#slideshow img[src*="/images/full/"], #slideshow .image-wrapper img')?.src || '';
  var thumb = document.querySelector('#_navi_cavi li.selected a[href^="#"]');
  var native = document.getElementById('_navi_cavi');
  var index = Number((thumb?.getAttribute('href') || '#' + (native?.dataset.idx || 0)).slice(1));
  var added = text('img_added').match(/^\d{4}-\d\d-\d\d/)?.[0];
  return {
    id: src.match(/\/(\d+)\.\w+(?:\?|$)/)?.[1] || document.getElementById('imageid_input')?.value || '',
    src: src,
    thumb: thumb?.querySelector('img')?.src || '',
    index: index,
    rating: readPhotoRating(index),
    total: Number(native?.dataset.total) || 0,
    size: text('img_dimension').replace(/^(\d+)\s*x\s*(\d+)$/, '$1 × $2'),
    views: Number(text('img_views')) || 0,
    added: added ? formatRelativeDate(added) : text('img_added'),
    description: text('img_description'),
  };
}

function openPhotoInViewer(info) {
  var photo = readCurrentPhoto();
  if (!photo.id) return;
  showOverlay();
  preRun(photo.id, info.id, info.title, photo.total, {
    targetThumb: photo.thumb,
    targetHref: '/photo/' + photo.id + '/',
    resolvePhotoPosition: Boolean(info.id),
    requireTargetMatch: true,
    loadAround: true,
  });
}

function createPhotoStage(info) {
  var stage = document.createElement('div');
  stage.className = 'ife-stage';
  var slideshow = document.getElementById('slideshow');
  // ImageFap's click makes the photo larger than the page. The viewer has a real zoom.
  slideshow.addEventListener('click', function (event) {
    if (!event.target.closest('.image-wrapper')) return;
    event.preventDefault();
    event.stopPropagation();
    openPhotoInViewer(info);
  }, true);
  stage.appendChild(slideshow);
  [['Previous photo', 'left', 'prev'], ['Next photo', 'right', 'next']].forEach(function (item) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'ife-icon-btn ' + item[2];
    setIfeButton(button, item[0], item[1]);
    button.addEventListener('click', function () {
      var hash = document.querySelector('#controls a.' + item[2])?.getAttribute('href');
      if (hash) location.hash = hash;
    });
    stage.appendChild(button);
  });
  return stage;
}

// ImageFap loads comments as nested tables, again for each photo. They stay hidden, because "Reply" uses their links.
function createPhotoComment(table) {
  var source = table.rows[0]?.cells[1];
  var person = source && readProfilePeople(table.rows[0].cells[0])[0];
  if (!person) return null;
  var card = document.createElement('article');
  card.className = 'ife-photo-comment';
  var meta = document.createElement('p');
  var name = document.createElement('a');
  name.href = person.url;
  name.textContent = person.name;
  var end = document.createElement('span');
  end.textContent = source.textContent.match(/[A-Z][a-z]{2}\s+\d{1,2},\s+\d{4}/)?.[0] || '';
  meta.append(name, end);
  var body = document.createElement('p');
  body.className = 'ife-comment-text';
  var copy = source.cloneNode(true);
  copy.querySelectorAll('b:first-of-type, table, .cmReplies, [id^="replies"]').forEach(function (node) { node.remove(); });
  body.textContent = copy.textContent.replace(/\s+/g, ' ').trim();
  card.append(meta, body);

  var answers = Array.from(table.querySelectorAll('.cmReplies, [id^="replies"]'))
    .concat(Array.from(table.rows).slice(1).filter(function (row) { return !row.querySelector('.answer_img_comment'); }));
  answers.forEach(function (answer) {
    var text = answer.textContent.replace(/\s+/g, ' ').trim();
    if (!text || answers.some(function (other) { return other !== answer && other.contains(answer); })) return;
    var reply = document.createElement('div');
    reply.className = 'ife-replies';
    reply.textContent = text;
    card.appendChild(reply);
  });
  var link = table.querySelector('.answer_img_comment');
  if (link && !document.querySelector('#cf a[href*="login.php"]')) {
    end.append(' · ');
    var reply = document.createElement('button');
    reply.type = 'button';
    reply.textContent = 'Reply';
    reply.addEventListener('click', function () { link.click(); });
    end.appendChild(reply);
  }
  return card;
}

// Shown only when the photo has comments. "Hide" is remembered for every photo.
// Returns { section, reset }. Call `reset` when the photo changes.
function createPhotoComments() {
  var source = document.getElementById('cntComments');
  var form = document.getElementById('comments');
  var isSignedOut = Boolean(form?.querySelector('#cf a[href*="login.php"]'));
  var isShown = GM_getValue('pfPhotoComments', true) !== false;
  var isWriting = false;

  var section = document.createElement('section');
  section.className = 'ife-photo-comments';
  section.innerHTML = '<header><h2>Comments</h2><small></small></header><div id="ife-photo-comments"></div>';
  var head = section.firstElementChild;
  var cards = section.lastElementChild;
  var toggle = createActionChip('', function () {
    isShown = !isShown;
    GM_setValue('pfPhotoComments', isShown);
    update();
  });
  toggle.setAttribute('aria-controls', cards.id);
  head.appendChild(toggle);
  var first = document.createElement('button');
  first.type = 'button';
  first.className = 'ife-first-comment';
  first.textContent = 'Write the first comment';
  first.addEventListener('click', function () {
    isWriting = true;
    update();
    form.querySelector('textarea')?.focus();
  });
  section.appendChild(first);

  var writer = form;
  if (isSignedOut) {
    writer = document.createElement('p');
    var login = document.createElement('a');
    login.href = '/login.php';
    login.textContent = 'Log in';
    writer.append(login, ' to write a comment.');
  } else if (form) {
    form.classList.add('ife-comment-form');
    form.querySelector('textarea')?.setAttribute('placeholder', 'Write a comment');
  }
  if (writer) section.appendChild(writer);

  function update() {
    var count = cards.childElementCount;
    head.hidden = !count;
    head.querySelector('small').textContent = count;
    cards.hidden = !count || !isShown;
    toggle.textContent = isShown ? 'Hide' : 'Show';
    toggle.setAttribute('aria-expanded', String(isShown));
    first.hidden = Boolean(count) || isWriting;
    if (writer) writer.hidden = count ? !isShown : !isWriting;
    section.hidden = !count && (isSignedOut || !form);
  }
  function refresh() {
    var comments = Array.from(source?.querySelectorAll('table') || []).filter(function (table) {
      return !table.parentElement.closest('#cntComments table');
    }).map(createPhotoComment).filter(Boolean);
    cards.replaceChildren(...comments);
    // Your own first comment shows, also when comments are hidden.
    if (isWriting && comments.length) isShown = true;
    if (comments.length) isWriting = false;
    update();
  }
  if (source) new MutationObserver(refresh).observe(source, { childList: true });
  refresh();
  return { section: section, reset: function () { isWriting = false; update(); } };
}

// One card, as on a Realbooru post: the title stays, and the rest scrolls under it.
function addPhotoCard(side, info, rows) {
  var head = document.createElement('header');
  head.className = 'ife-photo-head';
  var title = document.createElement('h1');
  title.className = 'ife-gallery-title';
  var link = document.createElement('a');
  link.href = info.url;
  link.textContent = info.title;
  title.appendChild(link);
  var meta = document.createElement('p');
  if (info.author) {
    var author = document.createElement('a');
    author.href = info.authorUrl;
    author.textContent = info.author;
    meta.appendChild(author);
  }
  var added = document.createElement('span');
  var score = document.createElement('b');
  meta.append(added, score);
  head.append(title, meta);

  var card = document.createElement('div');
  card.className = 'ife-photo-body';
  side.append(head, card);

  var actions = document.createElement('div');
  actions.className = 'ife-side-actions';
  var open = document.createElement('button');
  open.type = 'button';
  open.className = 'ife-btn pill';
  open.textContent = 'Open viewer';
  open.addEventListener('click', function () { openPhotoInViewer(info); });
  var all = document.createElement('a');
  all.className = 'ife-btn pill quiet';
  all.href = info.url;
  all.textContent = 'All photos';
  var heart = document.createElement('span');
  actions.append(open, all, heart, createMoreMenu(rows));

  var about = document.createElement('p');
  about.className = 'ife-about';
  var facts = document.createElement('div');
  card.append(actions, about, facts);

  var votes = document.getElementById('img_votes');
  if (votes) {
    var rating = document.createElement('div');
    rating.className = 'ife-rating';
    rating.append(votes, document.getElementById('img_voted') || '');
    card.appendChild(rating);
  }
  if (info.categories.length) {
    var chips = document.createElement('div');
    chips.className = 'ife-chips';
    info.categories.forEach(function (item) { chips.appendChild(createActionChip(item.text, item.href)); });
    card.appendChild(chips);
  }
  var comments = createPhotoComments();
  card.appendChild(comments.section);

  var shownId = '';
  return function (photo) {
    about.textContent = photo.description;
    about.hidden = !photo.description;
    facts.replaceChildren(createFactList([
      ['Photo', photo.total && (photo.index + 1).toLocaleString('en') + ' of ' + photo.total.toLocaleString('en')],
      ['Size', /\d/.test(photo.size) && photo.size],
      ['Views', photo.views && photo.views.toLocaleString('en')],
    ]));
    added.textContent = photo.added ? ' · ' + photo.added : '';
    score.textContent = photo.rating && ' · ★ ' + photo.rating;
    // A new photo gets a new heart, because the old one can be filled.
    if (photo.id === shownId) return;
    shownId = photo.id;
    heart.replaceChildren(createFavoriteButton('image', photo.id, 'photo'));
    comments.reset();
  };
}

function cleanPhotoPageDOM() {
  var slideshow = document.getElementById('slideshow');
  var strip = document.getElementById('_navi_cavi');
  if (!slideshow || !strip || document.querySelector('.ife-photo-page')) return;
  var host = slideshow.closest('#main') || slideshow;
  var info = readPhotoGallery();
  var frame = createPage('photo');

  var copy = function (text) {
    navigator.clipboard.writeText(text).then(function () { showToast('Link copied'); }, function () { showToast('Could not copy the link'); });
  };
  var createRow = function (text, onClick) {
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'ife-menu-row';
    row.textContent = text;
    row.addEventListener('click', function () {
      row.closest('[popover]').hidePopover();
      onClick();
    });
    return row;
  };
  var rows = [
    createRow('Open full size', function () { window.open(readCurrentPhoto().src, '_blank', 'noopener'); }),
    createRow('Copy link', function () { copy('https://www.imagefap.com/photo/' + readCurrentPhoto().id + '/'); }),
  ];
  // Signed out, this link only shows an alert.
  var share = document.getElementById('share_lnk');
  if (share && !/alert\(/.test(share.getAttribute('onclick') || '')) rows.push(createRow('Send to a friend', function () { share.click(); }));
  rows.push(createRow('Report', function () { location.href = '/contact.php?abuse=1&gid=' + info.id + '&imgid=' + readCurrentPhoto().id; }));
  var showPhoto = addPhotoCard(frame.side, info, rows);

  frame.main.append(createPhotoStage(info), strip);
  if (info.author) {
    var others = createSection('More from ' + info.author, { url: info.galleriesUrl || info.authorUrl });
    others.hidden = true;
    frame.main.appendChild(others);
    loadMoreFromAuthor(frame, info, others);
  }
  mountPage(frame, host);

  var refresh = function () { showPhoto(readCurrentPhoto()); };
  var observer = new MutationObserver(refresh);
  [slideshow, strip, document.getElementById('img_dimension'), document.getElementById('img_views'), document.getElementById('img_voted')].filter(Boolean).forEach(function (node) {
    observer.observe(node, { childList: true, subtree: true });
  });
  refresh();
}
