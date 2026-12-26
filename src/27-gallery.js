// ===================== [GALLERY PAGE] =====================
// /pictures/{id}/{title}, /gallery/{id} and /gallery.php?gid={id}

function getPageGalleryId(doc = document, url = location) {
  return new URLSearchParams(url.search).get('gid') ||
    url.pathname.match(/\/(?:gallery|pictures)\/(\d+)/)?.[1] ||
    doc.getElementById('galleryid_input')?.value || '';
}

function readGalleryInfo(doc = document, url = location) {
  var menu = doc.getElementById('menubar');
  var clean = function (text) { return (text || '').replace(/\s+/g, ' ').trim(); };
  var urlTitle = url.pathname.match(/^\/pictures\/\d+\/([^/]+)/)?.[1] || '';
  try { urlTitle = decodeURIComponent(urlTitle); } catch (e) { /* Keep the encoded title. */ }

  var profileUrl = menu?.querySelector('a[href*="profile.php?user="]')?.href || '';
  var author = clean(menu?.querySelector('font[size="3"]')?.textContent).replace(/^uploaded by\s+/i, '') ||
    (profileUrl && new URL(profileUrl).searchParams.get('user')) || '';

  // "10,0 (1 votes)"
  var rating = Array.from(doc.querySelectorAll('font[color="#3366cc"]'), function (node) {
    return node.textContent.match(/(\d+(?:[.,]\d+)?)\s*\((\d+)\s*votes?\)/i);
  }).find(Boolean);

  var readLinks = function (id) {
    return Array.from(doc.querySelectorAll('#' + id + ' a[href]'), function (link) {
      return { text: clean(link.textContent), href: link.href };
    }).filter(function (link) { return link.text; });
  };

  return {
    id: getPageGalleryId(doc, url),
    title: clean(menu?.querySelector('font[size="4"]')?.textContent) || clean(urlTitle.replace(/-/g, ' ')) ||
      clean(doc.title.replace(/\s*-\s*ImageFap.*$/i, '')) || 'Gallery',
    author: author,
    authorUrl: profileUrl || (author && 'https://www.imagefap.com/profile.php?user=' + encodeURIComponent(author)),
    description: clean(doc.getElementById('cnt_description')?.textContent),
    rating: rating && Number(rating[2]) ? { score: rating[1].replace(',', '.'), votes: Number(rating[2]) } : null,
    categories: readLinks('cnt_cats'),
    tags: readLinks('cnt_tags'),
    galleriesUrl: menu?.querySelector('td.mnu0 a[href*="usergallery.php"]')?.href || '',
  };
}

function readGalleryPhotos(gallery) {
  var seen = new Set();
  return Array.from(gallery.querySelectorAll('a[href*="/photo/"]')).map(function (link) {
    var img = link.querySelector('img');
    var id = link.getAttribute('href').match(/\/photo\/(\d+)/)?.[1];
    var src = img?.getAttribute('src') || img?.getAttribute('data-src');
    if (!id || !src || seen.has(id)) return null;
    seen.add(id);
    var cell = link.closest('td[id]') || link.closest('td');
    var text = cell?.textContent || '';
    var size = text.match(/(\d+)\s*x\s*(\d+)/);
    return {
      id: id,
      url: link.href,
      src: src,
      name: gallery.ownerDocument.getElementById('img_' + id + '_desc')?.textContent.trim() || cell?.querySelector('i')?.textContent.trim() || '',
      size: size ? size[1] + ' × ' + size[2] : '',
      views: text.match(/([\d.,]+)\s*Views/i)?.[1] || '',
      total: Number(img.alt.match(/\d+ of (\d+) pics/i)?.[1]) || 0,
      deleteUrl: cell?.querySelector('a[href*="imgdelete="]')?.href || '',
    };
  }).filter(Boolean);
}

function readGalleryPages(gallery) {
  return readPageLinks(gallery.querySelector('font span:has(a[href*="page="])'));
}

function readPageLinks(row) {
  return Array.from(row?.childNodes || []).map(function (node) {
    var text = node.textContent.replace(/[|:\s]+/g, ' ').trim();
    if (!text) return null;
    if (node.nodeName === 'A') return { text: text, href: node.href };
    return node.nodeName === 'B' || /^\d+$/.test(text) ? { text: text, isCurrent: true } : null;
  }).filter(Boolean);
}

function createPhotoTile(photo) {
  var tile = createTile(photo.url, upgradeThumbUrl(photo.src), photo.name, [photo.size, photo.views && photo.views + ' views'].filter(Boolean).join(' · '));
  tile.classList.add('ife-photo');
  tile.dataset.photoId = photo.id;
  tile.setAttribute('aria-label', photo.name || 'Photo');
  var img = tile.querySelector('img');
  img.dataset.origSrc = photo.src;
  img.addEventListener('error', function () { img.src = photo.src; }, { once: true });
  return tile;
}

function createActionChip(label, onClick) {
  var chip = document.createElement(typeof onClick === 'string' ? 'a' : 'button');
  chip.className = 'ife-chip';
  chip.textContent = label;
  if (typeof onClick === 'string') {
    chip.href = onClick;
  } else {
    chip.type = 'button';
    chip.addEventListener('click', onClick);
  }
  return chip;
}

function addGalleryCard(side, info, photoCount) {
  var card = addSideCard(side);
  var title = document.createElement('h1');
  title.className = 'ife-gallery-title';
  title.textContent = info.title;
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
  if (info.description) card.appendChild(createCollapsedText(info.description));
  card.appendChild(createFactList([
    ['Photos', photoCount.toLocaleString('en')],
    ['Rating', info.rating && info.rating.score + ' from ' + info.rating.votes.toLocaleString('en')],
  ]));

  var actions = document.createElement('div');
  actions.className = 'ife-side-actions';
  var favorites = document.getElementById('favorites_container');
  if (favorites) {
    setupGalleryFavorites(favorites);
    actions.appendChild(favorites);
  }
  var grid = document.createElement('button');
  grid.type = 'button';
  grid.id = 'ife-gallery-grid';
  grid.className = 'ife-icon-btn';
  setIfeButton(grid, 'Grid', 'grid');
  grid.addEventListener('click', function () { openGalleryGrid(info.id, title.textContent); });
  actions.appendChild(grid);
  card.appendChild(actions);

  var links = info.categories.concat(info.tags);
  if (links.length) {
    var chips = document.createElement('div');
    chips.className = 'ife-chips';
    links.forEach(function (link) { chips.appendChild(createActionChip(link.text, link.href)); });
    card.appendChild(chips);
  }
}

// ImageFap swaps this node's content: a link, then a folder form, then "Gallery added to your favorites".
// Its own nodes stay in place, because its script finds them by id.
function setupGalleryFavorites(container) {
  container.removeAttribute('style');
  var opener = null;
  function refresh() {
    var link = container.querySelector(':scope > a');
    var form = container.querySelector(':scope > table');
    if (form) {
      form.querySelector('input[type="text"]')?.setAttribute('placeholder', 'New folder');
      return;
    }
    if (!link) return;
    opener = link;
    var label = /added to/i.test(container.textContent) ? 'In your favorites' : 'Add to favorites';
    if (link.textContent === label) return;
    if (/login\.php/.test(link.getAttribute('href'))) link.dataset.ifeTip = 'Log in to save galleries';
    link.className = 'ife-btn pill';
    link.textContent = label;
    container.replaceChildren(link);
  }
  // ImageFap has no way to close the folder form. A click outside or Esc puts the button back.
  function close(event) {
    var isOutside = event.type === 'keydown' ? event.key === 'Escape' : !container.contains(event.target);
    if (isOutside && opener && container.querySelector(':scope > table')) container.replaceChildren(opener);
  }
  document.addEventListener('click', close);
  document.addEventListener('keydown', close);
  new MutationObserver(refresh).observe(container, { childList: true });
  refresh();
}

function isNativelyShown(node) {
  return Boolean(node) && getComputedStyle(node).display !== 'none';
}

// Editing goes through ImageFap's own form, which stays hidden in the page.
function createGalleryEditor(options) {
  var native = document.getElementById(options.field);
  var save = document.querySelector(options.save);
  if (!native || !save) return null;
  var form = document.createElement('form');
  form.className = 'ife-editor';
  form.hidden = true;
  form.innerHTML = '<label></label><div><button type="submit" class="ife-btn pill">Save</button><span role="status"></span></div>';
  var field = document.createElement(options.rows ? 'textarea' : 'input');
  if (options.rows) field.rows = options.rows;
  field.value = native.value;
  form.querySelector('label').append(options.help, field);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var value = field.value.trim();
    var status = form.querySelector('[role="status"]');
    if (!value) {
      status.textContent = 'Write something first.';
      return;
    }
    native.value = value;
    var saved = document.getElementById(options.saved);
    if (saved) saved.style.display = 'none';
    save.click();
    status.textContent = 'Saving…';
    var checks = 0;
    var timer = setInterval(function () {
      if (isNativelyShown(saved)) {
        clearInterval(timer);
        status.textContent = 'Saved';
        options.onSave?.(value);
      } else if (++checks > 40) {
        clearInterval(timer);
        status.textContent = 'ImageFap did not confirm it. Reload the page to check.';
      }
    }, 250);
  });
  return form;
}

function buildGalleryOwnerTools(info) {
  var findLink = function (selector, text) {
    return Array.from(document.querySelectorAll(selector)).find(function (link) { return !text || text.test(link.textContent); });
  };
  var edit = findLink('a[href*="edit=1"]');
  var isEditing = new URLSearchParams(location.search).get('edit') === '1';
  var folders = document.querySelector('select#folders, select[name="folders"]');
  var move = Array.from(folders?.closest('td')?.querySelectorAll('input[type="button"][onclick], button[onclick]') || [])
    .find(function (button) { return /act=move(?:&|['"])/.test(button.getAttribute('onclick')); });
  var links = [
    ['Add images', findLink('a[href*="upload.imagefap.com/gallery/"]', /add\s+images/i)],
    ['Reorder', findLink('a[href*="reorder=1"]')],
    ['Folders', findLink('a[href]', /organize\s+folders/i)],
  ].filter(function (item) { return item[1]; });
  if (!edit && !isEditing && !links.length && !folders) return null;

  var tools = document.createElement('div');
  var row = document.createElement('div');
  row.className = 'ife-tools';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Your gallery');
  tools.appendChild(row);

  if (edit || isEditing) {
    var editUrl = new URL(location.href);
    if (isEditing) editUrl.searchParams.delete('edit');
    else editUrl.searchParams.set('edit', '1');
    row.appendChild(createActionChip(isEditing ? 'Stop editing' : 'Edit photos', editUrl.href));
  }
  links.forEach(function (item) { row.appendChild(createActionChip(item[0], item[1].href)); });

  var editors = [];
  [
    ['Name', { field: 'title_text', save: '#title_edit input[onclick*="gman.title.save"]', saved: 'title_saved', help: 'Gallery name', onSave: function (value) { document.querySelector('.ife-gallery-title').textContent = value; } }],
    ['Description', { field: 'gdesc_text', save: '#gal_desc input[onclick*="gman.description.save"]', saved: 'gal_desc_saved', help: 'What is in this gallery', rows: 4 }],
    ['Tags', { field: 'tags_text', save: '#gal_tags input[onclick*="gman.tags.save"]', saved: 'gal_tags_saved', help: 'Up to 10 tags, one on each line', rows: 5 }],
  ].forEach(function (item) {
    var form = createGalleryEditor(item[1]);
    if (!form) return;
    var chip = createActionChip(item[0], function () {
      var open = form.hidden;
      editors.forEach(function (editor) {
        editor.form.hidden = editor.form !== form || !open;
        editor.chip.setAttribute('aria-pressed', String(!editor.form.hidden));
      });
      if (open) form.querySelector('input, textarea').focus();
    });
    chip.setAttribute('aria-pressed', 'false');
    editors.push({ form: form, chip: chip });
    row.appendChild(chip);
    tools.appendChild(form);
  });

  if (folders && move) {
    var chip = document.createElement('label');
    chip.className = 'ife-chip ife-select';
    chip.textContent = 'Folder';
    var select = document.createElement('select');
    Array.from(folders.options).forEach(function (option) {
      select.add(new Option(option.text, option.value, option.selected, option.selected));
    });
    chip.appendChild(select);
    var moveChip = createActionChip('Move', function () {
      folders.value = select.value;
      move.click();
    });
    row.append(chip, moveChip);
  }
  return tools;
}

function addGalleryLinks(side, info) {
  var rows = [
    { text: 'Copy link', onClick: function () {
      navigator.clipboard.writeText('https://www.imagefap.com/gallery/' + info.id).then(function () { showToast('Link copied'); }, function () { showToast('Could not copy the link'); });
    } },
    { text: 'BBCode', onClick: function () { window.open('/links.php?gid=' + info.id, 'links', 'width=680,height=720'); } },
  ];
  // Signed out, this link only shows an alert.
  var share = document.getElementById('share_lnk');
  if (share && !/alert\(/.test(share.getAttribute('onclick') || '')) rows.push({ text: 'Send to a friend', onClick: function () { share.click(); } });
  rows.push({ text: 'Report', href: '/contact.php?abuse=2&gid=' + info.id });
  addSideRows(side, '', rows);
}

// ImageFap loads this list later, and again for each of its pages, as nested tables.
function setupGalleryFans(list) {
  function refresh() {
    var table = list.querySelector(':scope > table');
    if (!table) return;
    var tiles = [];
    table.querySelectorAll('a[href*="profile.php"]:has(img)').forEach(function (link) {
      var name = new URL(link.href).searchParams.get('user') || '';
      tiles.push(createTile(link.href, upgradeThumbUrl(link.querySelector('img').getAttribute('src')), name));
    });
    var more = Array.from(table.querySelectorAll('a[onclick*="loadFavoritesPage"]'));
    more.forEach(function (link) {
      link.className = 'ife-chip';
      link.textContent = link.textContent.replace(/::/g, '').trim();
    });
    var section = list.closest('.ife-block');
    section.hidden = !tiles.length;
    section.querySelector('.ife-shelf-arrows')?.remove();
    list.replaceChildren(...more);
    addShelf(section, tiles);
    list.before(section.querySelector('.ife-shelf:last-of-type'));
    section.querySelectorAll('.ife-shelf').forEach(function (shelf, i) { if (i) shelf.remove(); });
  }
  new MutationObserver(refresh).observe(list, { childList: true });
  refresh();
}

// The uploader's photo and other galleries come from the profile page.
function loadMoreFromAuthor(frame, info, section) {
  fetchProfile(info.author).then(function (profile) {
    if (profile.src) frame.side.querySelector('.ife-side-by > .ife-face')?.replaceWith(createFace(profile.src));
    var galleries = profile.galleries.filter(function (gallery) { return !gallery.url.includes(info.id); });
    if (!galleries.length) return;
    addShelf(section, galleries.map(createGalleryTile));
    section.hidden = false;
  }).catch(function () { console.warn('[Imagefap Enhancer] Could not read the profile of the uploader'); });
}

// ImageFap's "One page" view (view=2) still has pages, of 100 photos each. The first is page 0.
function addAllPhotos(main, grid, pages, total, isEditing, createCell) {
  var link = pages.find(function (page) { return page.href; });
  if (!link) return;
  var getUrl = function (page) {
    var url = new URL(link.href);
    url.searchParams.set('view', '2');
    url.searchParams.set('page', page);
    if (isEditing) url.searchParams.set('edit', '1');
    return url.href;
  };
  addMorePages(main, grid, {
    nextUrl: getUrl(0),
    eagerPages: 10,
    isWhole: true,
    getLabel: function (count) { return 'Loading photos, ' + count.toLocaleString('en') + ' of ' + total.toLocaleString('en'); },
    read: function (doc, url) {
      var gallery = doc.getElementById('gallery');
      var next = Number(new URL(url).searchParams.get('page')) + 1;
      return { tiles: gallery ? readGalleryPhotos(gallery).map(createCell) : [], nextUrl: next * 100 < total ? getUrl(next) : '' };
    },
  });
}

function cleanGalleryPageDOM() {
  var gallery = document.getElementById('gallery');
  if (!gallery || document.querySelector('.ife-gallery-page')) return;
  var photos = readGalleryPhotos(gallery);
  if (!photos.length) return;
  var info = readGalleryInfo();
  galleryInfos[info.id] = info;
  var pages = readGalleryPages(gallery);
  var total = Math.max(photos.length, photos[0].total);
  var frame = createPage('gallery');
  addGalleryCard(frame.side, info, total);

  addGalleryLinks(frame.side, info);

  // Read the owner's links before the native rows go away.
  var owner = buildGalleryOwnerTools(info);
  if (owner) frame.main.appendChild(owner);
  var isEditing = new URLSearchParams(location.search).get('edit') === '1';
  var createCell = function (photo) {
    var tile = createPhotoTile(photo);
    if (!isEditing || !photo.deleteUrl) return tile;
    var cell = document.createElement('div');
    cell.append(tile, createActionChip('Delete', photo.deleteUrl));
    return cell;
  };
  var grid = createGrid(photos.map(createCell));
  frame.main.appendChild(grid);
  addAllPhotos(frame.main, grid, pages, total, isEditing, createCell);

  if (info.author) {
    var others = createSection('More from ' + info.author, { url: info.galleriesUrl || info.authorUrl });
    others.hidden = true;
    frame.main.appendChild(others);
    loadMoreFromAuthor(frame, info, others);
  }
  var fans = document.getElementById('galleryUsersFavorites');
  if (fans) {
    var section = createSection('In the favorites of');
    section.appendChild(fans);
    frame.main.appendChild(section);
    setupGalleryFans(fans);
    section.hidden = !section.querySelector('.ife-tile');
  }

  // ImageFap's own forms stay in the page, hidden, because the editors use them.
  mountPage(frame, document.getElementById('main') || gallery);
  gallery.remove();
}
