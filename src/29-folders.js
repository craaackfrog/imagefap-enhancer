// ===================== [FOLDERS] =====================
// A profile's galleries and favorites: the folder overview, one folder of galleries and one folder of photos.

function getFolderId(url) {
  return url.match(/[?&]folderid=(-?\d+)/i)?.[1] || url.match(/\/organizer\/(\d+)/i)?.[1] || '';
}

// The folder tree on the left of ImageFap's page. Folder 0 is its "Overview" link.
function readFolderLinks(root) {
  return Array.from(root.querySelectorAll('td > a[onclick*="ugallery.toggle"] ~ a[href]'), function (link) {
    return { id: getFolderId(link.href), text: link.textContent.trim(), href: link.href };
  }).filter(function (folder) { return folder.id && folder.id !== '0' && folder.text; });
}

// The 16px titles with a cover. The overview has one for each folder, and an open folder has only its own.
function readFolderCards(root) {
  return Array.from(root.querySelectorAll('a[href*="folderid="][style*="font-size: 16px"]')).map(function (link) {
    var table = link.closest('table');
    var src = table.querySelector('img')?.getAttribute('src') || '';
    return {
      id: getFolderId(link.href),
      title: link.textContent.trim(),
      url: link.href,
      src: /\/images\//.test(src) ? src : '',
      about: Array.from(table.rows).slice(1).map(function (row) { return row.textContent.trim(); }).join(' ').trim(),
    };
  }).filter(function (card) { return card.id !== '0' && card.title; });
}

function readFolderPhotos(root) {
  return Array.from(root.querySelectorAll('td[id^="img-"] a[href*="/photo/"]:has(img)'), function (link) {
    return { id: link.href.match(/\/photo\/(\d+)/)?.[1] || '', url: link.href, src: link.querySelector('img').getAttribute('src'), name: '' };
  });
}

function createFolderTile(card) {
  var tile = createTile(card.url, upgradeThumbUrl(card.src), card.title, card.about);
  if (!card.src) {
    tile.querySelector('img').remove();
    tile.classList.add('ife-tile-empty');
    tile.insertAdjacentHTML('afterbegin', ifeIcon('folder', 24));
  }
  return tile;
}

function cleanFoldersPageDOM(isFavorites) {
  var root = document.querySelector('center.expp-container, .expp-container');
  if (!root || document.querySelector('.ife-folders-page')) return;
  var name = readProfileName(root);
  var section = isFavorites ? 'Favorites' : 'Galleries';
  var folderId = getFolderId(location.href);
  if (folderId === '0') folderId = '';
  var folders = readFolderLinks(root);
  var cards = readFolderCards(root);
  var tabs = readProfileTabs(section);
  var overview = tabs.find(function (tab) { return tab.isActive; })?.href || '';

  var container = document.createElement('div');
  container.className = 'ife-results ife-folders-page';
  container.dataset.owner = name === 'Profile' ? '' : name;
  if (isFavorites) container.dataset.favorites = '';
  if (tabs.length) container.appendChild(createProfileTabs(tabs));

  var folder = folderId && (cards.find(function (card) { return card.id === folderId; }) || folders.find(function (item) { return item.id === folderId; }));
  var head = document.createElement('header');
  head.className = 'ife-page-head';
  var text = document.createElement('div');
  var title = document.createElement('h1');
  title.textContent = folder ? folder.title || folder.text : container.dataset.owner ? container.dataset.owner + "'s " + section.toLowerCase() : section;
  text.appendChild(title);
  var about = document.createElement('p');
  about.textContent = folderId ? folder?.about || '' : folders.length + (folders.length === 1 ? ' folder' : ' folders');
  if (about.textContent && (folderId || folders.length)) text.appendChild(about);
  head.appendChild(text);
  container.appendChild(head);

  if (folderId && folders.length > 1) {
    container.appendChild(createFacetRow(folders.map(function (item) {
      var isSelected = item.id === folderId;
      return { text: item.text, href: item.href, isSelected: isSelected, removeHref: isSelected ? overview : '' };
    })));
  }

  var galleries = folderId || !cards.length ? readProfileGalleries({ body: root }) : [];
  var photos = readFolderPhotos(root);
  var tiles = galleries.length ? galleries.map(createGalleryTile)
    : photos.length ? photos.map(createPhotoTile)
    : folderId ? [] : cards.map(createFolderTile);

  var filters = document.createElement('div');
  filters.className = 'ife-filters';
  var sorts = Array.from(root.querySelectorAll('td.blk_galleries_hdr a[href*="sort="]'), function (link) {
    var key = new URL(link.href).searchParams.get('sort');
    return {
      text: { name: 'Name', pics: 'Photos', quality: 'Size', date: 'Date', rating: 'Rating' }[key] || link.textContent.trim(),
      href: link.href,
      isActive: new URLSearchParams(location.search).get('sort') === key,
    };
  });
  if (sorts.length > 1 && galleries.length > 1) filters.appendChild(createSortSegment(sorts));

  if (tiles.length) {
    var grid = document.createElement('div');
    grid.className = 'ife-grid';
    grid.append(...tiles);
    if (galleries.length) setupGallerySelection(filters, grid);
    if (filters.childElementCount) container.appendChild(filters);
    container.appendChild(grid);
  } else {
    var empty = document.createElement('p');
    empty.className = 'ife-empty';
    empty.textContent = folderId ? 'This folder is empty.' : 'Nothing here yet.';
    container.appendChild(empty);
  }

  var pages = readPageLinks(root.querySelector('a[href*="page="]')?.parentElement);
  if (pages.length > 1) container.appendChild(createPageLinks(pages));

  // The old page stays hidden, because ImageFap's scripts still use parts of it.
  var host = document.getElementById('main') || root.parentElement;
  var old = document.createElement('div');
  old.hidden = true;
  old.append(...host.childNodes);
  host.append(container, old);
}
