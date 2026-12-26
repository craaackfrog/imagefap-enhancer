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

// ImageFap's slideshow has one entry for each photo of the gallery. Entries far from the first photo stay empty until it goes there.
function readSlideshowEntry(index) {
  return (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window)._gallery?.data?.[index];
}

// Such as "4.2 from 5". The slideshow keeps "sum|votes" and shows only whole stars.
function readPhotoRating(index) {
  var votes = String(readSlideshowEntry(index)?.votes || '').split('|').map(Number);
  return votes[1] > 0 ? (votes[0] / votes[1]).toFixed(1) + ' from ' + votes[1].toLocaleString('en') : '';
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

// The column on the right. It shows only for a photo with comments, and "Hide" is remembered for every photo.
// Returns { section, row, reset }: `row` is the switch in the sidebar. Call `reset` when the photo changes.
function createPhotoComments() {
  var source = document.getElementById('cntComments');
  var form = document.getElementById('comments');
  var isSignedOut = Boolean(form?.querySelector('#cf a[href*="login.php"]'));
  var isShown = GM_getValue('pfPhotoComments', true) !== false;
  var isWriting = false;

  var section = document.createElement('section');
  section.id = 'ife-photo-comments';
  section.className = 'ife-photo-comments';
  section.setAttribute('aria-label', 'Comments');
  section.innerHTML = '<header><h2>Comments</h2><small></small></header><div></div>';
  var cards = section.lastElementChild;
  function toggle() {
    if (!cards.childElementCount) isWriting = !isWriting;
    else {
      isShown = !isShown;
      GM_setValue('pfPhotoComments', isShown);
    }
    update();
    if (isWriting) form.querySelector('textarea')?.focus();
    else row.focus();
  }
  section.firstElementChild.appendChild(createActionChip('Hide', toggle));
  var row = createSideRow({ text: 'Comments', note: '0', onClick: toggle });
  row.setAttribute('aria-controls', section.id);

  if (isSignedOut) {
    var note = document.createElement('p');
    var login = document.createElement('a');
    login.href = '/login.php';
    login.textContent = 'Log in';
    note.append(login, ' to write a comment.');
    section.appendChild(note);
  } else if (form) {
    form.classList.add('ife-comment-form');
    section.appendChild(form);
  }

  function update() {
    var count = cards.childElementCount;
    var isOpen = count ? isShown : isWriting;
    section.hidden = !isOpen;
    row.hidden = !count && (isSignedOut || !form);
    row.setAttribute('aria-expanded', String(isOpen));
    row.querySelector('span').textContent = count ? 'Comments' : 'Write a comment';
    [row, section].forEach(function (part) { part.querySelector('small').textContent = count || ''; });
    form?.querySelector('textarea')?.setAttribute('placeholder', count ? 'Write a comment' : 'Write the first comment');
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
  return { section: section, row: row, reset: function () { isWriting = false; update(); } };
}

// Every photo of the gallery, in the look of the viewer's filmstrip. A picture loads when it comes near.
// ImageFap gives the thumbnails in batches of 24, from any position. Returns { strip, mark }.
function createPhotoThumbs(galleryId, total) {
  var strip = document.createElement('nav');
  strip.className = 'ife-photo-thumbs';
  strip.setAttribute('aria-label', 'Photos in this gallery');
  strip.hidden = total < 2;
  var thumbs = strip.hidden ? [] : Array.from({ length: total }, function (_, i) {
    var link = document.createElement('a');
    link.href = '#' + i;
    link.tabIndex = -1;
    link.setAttribute('aria-label', 'Photo ' + (i + 1));
    return link;
  });
  strip.append(...thumbs);

  var near = new Set();
  var requested = new Set();
  var timer = null;
  function fill(link, src) {
    if (!src || link.firstChild) return;
    var img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.src = src;
    link.appendChild(img);
    watch.unobserve(link);
    near.delete(link);
  }
  function load() {
    near.forEach(function (link) {
      var index = thumbs.indexOf(link);
      fill(link, readSlideshowEntry(index)?.thumb);
      var start = index - index % 24;
      if (link.firstChild || requested.has(start)) return;
      requested.add(start);
      fetchPage('/photo/' + readCurrentPhoto().id + '/?gid=' + galleryId + '&idx=' + start + '&partial=true').then(function (doc) {
        doc.querySelectorAll('ul.thumbs li a img').forEach(function (img, i) {
          if (thumbs[start + i]) fill(thumbs[start + i], img.getAttribute('src'));
        });
      }).catch(function () { requested.delete(start); });
    });
  }
  // The wait keeps a fast scroll from loading everything on its way.
  var watch = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) { near[entry.isIntersecting ? 'add' : 'delete'](entry.target); });
    clearTimeout(timer);
    timer = setTimeout(load, 120);
  }, { root: strip, rootMargin: '0px 400px' });
  thumbs.forEach(function (link) { watch.observe(link); });

  strip.addEventListener('wheel', function (event) {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    strip.scrollLeft += event.deltaY;
  }, { passive: false });

  var current = null;
  function center(behavior) {
    if (current) strip.scrollTo({ left: current.offsetLeft + (current.offsetWidth - strip.clientWidth) / 2, behavior: behavior });
  }
  // The comments column changes the width of the strip.
  new ResizeObserver(function () { center('instant'); }).observe(strip);
  return {
    strip: strip,
    mark: function (index) {
      if (!thumbs[index] || thumbs[index] === current) return;
      if (current) {
        current.removeAttribute('aria-current');
        current.tabIndex = -1;
      }
      var isFirst = !current;
      current = thumbs[index];
      current.setAttribute('aria-current', 'true');
      current.tabIndex = 0;
      center(isFirst || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
    },
  };
}

// The gallery page's card, with the facts of one photo.
function addPhotoCard(side, info) {
  var card = addSideCard(side);
  var title = document.createElement('h1');
  title.className = 'ife-gallery-title';
  var link = document.createElement('a');
  link.href = info.url;
  link.textContent = info.title;
  title.appendChild(link);
  card.appendChild(title);
  if (info.author) {
    var author = document.createElement('a');
    author.className = 'ife-side-by';
    author.href = info.authorUrl;
    var name = document.createElement('span');
    name.textContent = info.author;
    author.append(createFace(''), name);
    card.appendChild(author);
  }
  var about = document.createElement('p');
  about.className = 'ife-about';
  var facts = document.createElement('div');
  card.append(about, facts);

  var votes = document.getElementById('img_votes');
  if (votes) {
    var rating = document.createElement('div');
    rating.className = 'ife-rating';
    rating.appendChild(votes);
    card.appendChild(rating);
  }

  var actions = document.createElement('div');
  actions.className = 'ife-side-actions';
  var save = document.createElement('button');
  save.type = 'button';
  var shownId = '';
  save.addEventListener('click', function () {
    var id = shownId;
    openFavoriteMenu(save, 'image', id, function () { if (id === shownId) setSaved(true); });
  });
  function setSaved(isSaved) {
    save.className = 'ife-btn pill' + (isSaved ? ' quiet' : '');
    save.textContent = isSaved ? 'In your favorites' : 'Add to favorites';
  }
  var all = document.createElement('a');
  all.className = 'ife-icon-btn';
  all.href = info.url;
  setIfeButton(all, 'All photos', 'grid');
  actions.append(save, all);
  card.appendChild(actions);

  if (info.categories.length) {
    var chips = document.createElement('div');
    chips.className = 'ife-chips';
    info.categories.forEach(function (item) { chips.appendChild(createActionChip(item.text, item.href)); });
    card.appendChild(chips);
  }

  return function (photo) {
    about.textContent = photo.description;
    about.hidden = !photo.description;
    facts.replaceChildren(createFactList([
      ['Photo', photo.total && (photo.index + 1).toLocaleString('en') + ' of ' + photo.total.toLocaleString('en')],
      ['Size', /\d/.test(photo.size) && photo.size],
      ['Views', photo.views && photo.views.toLocaleString('en')],
      ['Added', photo.added],
      ['Rating', photo.rating || 'No votes'],
    ]));
    if (photo.id !== shownId) setSaved(false);
    shownId = photo.id;
  };
}

function addPhotoLinks(side, info) {
  var copy = function (text, name) {
    navigator.clipboard.writeText(text).then(function () { showToast(name + ' copied'); }, function () { showToast('Could not copy it'); });
  };
  var getUrl = function () { return 'https://www.imagefap.com/photo/' + readCurrentPhoto().id + '/'; };
  var rows = [
    { text: 'Open full size', onClick: function () { window.open(readCurrentPhoto().src, '_blank', 'noopener'); } },
    { text: 'Copy link', onClick: function () { copy(getUrl(), 'Link'); } },
  ];
  // ImageFap writes the code of the current photo into a field.
  var code = document.getElementById('img_link_forum');
  if (code) rows.push({ text: 'BBCode', onClick: function () { copy(code.value, 'BBCode'); } });
  // Signed out, this link only shows an alert.
  var share = document.getElementById('share_lnk');
  if (share && !/alert\(/.test(share.getAttribute('onclick') || '')) rows.push({ text: 'Send to a friend', onClick: function () { share.click(); } });
  rows.push({ text: 'Report', onClick: function () { location.href = '/contact.php?abuse=1&gid=' + info.id + '&imgid=' + readCurrentPhoto().id; } });
  addSideRows(side, '', rows);
}

function cleanPhotoPageDOM() {
  var slideshow = document.getElementById('slideshow');
  var native = document.getElementById('_navi_cavi');
  if (!slideshow || !native || document.querySelector('.ife-photo-page')) return;
  var host = slideshow.closest('#main') || slideshow;
  var info = readPhotoGallery();
  var frame = createPage('photo');
  var showPhoto = addPhotoCard(frame.side, info);
  var comments = createPhotoComments();
  var group = document.createElement('div');
  group.className = 'ife-side-rows';
  group.appendChild(comments.row);
  frame.side.appendChild(group);
  addPhotoLinks(frame.side, info);

  var row = document.createElement('div');
  row.className = 'ife-photo-row';
  var column = document.createElement('div');
  column.className = 'ife-photo-column';
  var thumbs = createPhotoThumbs(info.id, readCurrentPhoto().total);
  column.append(createPhotoStage(info), thumbs.strip);
  row.append(column, comments.section);
  frame.main.appendChild(row);
  if (info.author) {
    var others = createSection('More from ' + info.author, { url: info.galleriesUrl || info.authorUrl });
    others.hidden = true;
    frame.main.appendChild(others);
    loadMoreFromAuthor(frame, info, others);
  }
  mountPage(frame, host);

  var shownId = '';
  var refresh = function () {
    var photo = readCurrentPhoto();
    showPhoto(photo);
    thumbs.mark(photo.index);
    if (photo.id !== shownId) comments.reset();
    shownId = photo.id;
  };
  var observer = new MutationObserver(refresh);
  [slideshow, native, document.getElementById('img_dimension'), document.getElementById('img_views'), document.getElementById('img_voted')].filter(Boolean).forEach(function (node) {
    observer.observe(node, { childList: true, subtree: true });
  });
  // A photo far away takes a moment to load. Its thumbnail is marked at once.
  window.addEventListener('hashchange', function () { if (/^#\d+$/.test(location.hash)) thumbs.mark(Number(location.hash.slice(1))); });
  refresh();
}
