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

// The folders of the overview, or the galleries or photos of an open folder.
function readFolderTiles(root, isOverview) {
  if (isOverview) return readFolderCards(root).map(createFolderTile);
  var galleries = readProfileGalleries({ body: root });
  return galleries.length ? galleries.map(createGalleryTile) : readFolderPhotos(root).map(createPhotoTile);
}

// ImageFap shows "next" on the last page too, so this looks for the number. Pages count from 0, and the sort links have a page as well.
function findNextFolderPage(root, address) {
  var next = (Number(new URL(address).searchParams.get('page')) || 0) + 1;
  return Array.from(root.querySelectorAll('a[href*="page="]')).find(function (link) {
    return link.textContent.trim() === String(next + 1) && new URL(link.href).searchParams.get('page') === String(next);
  })?.href || '';
}

function cleanFoldersPageDOM(isFavorites) {
  var root = document.querySelector('center.expp-container, .expp-container');
  if (!root || document.querySelector('.ife-folders-page')) return;
  var name = readProfileName(root);
  if (name === 'Profile') name = '';
  var section = isFavorites ? 'Favorites' : 'Galleries';
  var folderId = getFolderId(location.href);
  if (folderId === '0') folderId = '';
  var folders = readFolderLinks(root);
  var cards = readFolderCards(root);
  var folder = folderId && (cards.find(function (card) { return card.id === folderId; }) || folders.find(function (item) { return item.id === folderId; }));
  var isOverview = !folderId && cards.length > 0 && !readFolderPhotos(root).length;
  var tiles = readFolderTiles(root, isOverview);
  var words = '';
  var filter = function (list) {
    list.forEach(function (tile) { tile.hidden = !tile.textContent.toLowerCase().includes(words); });
  };
  var frame = createPage('folders', {
    placeholder: isOverview ? 'Find a folder' : 'Find in this folder',
    onInput: function (text) {
      words = text;
      filter(frame.main.querySelectorAll('.ife-grid > .ife-tile'));
    },
  });
  frame.page.dataset.owner = name;
  if (isFavorites) frame.page.dataset.favorites = '';
  addFoldersHero(frame.page, name, section, folders.length);

  var overview = readProfileTabs(section).find(function (tab) { return tab.isActive; })?.href || '';
  if (folders.length) {
    addSideRows(frame.side, 'Folders', [{ text: 'All folders', icon: 'folder', note: String(folders.length), href: overview, isCurrent: !folderId }].concat(folders.map(function (item) {
      return { text: item.text, icon: 'folder', href: item.href, isCurrent: item.id === folderId };
    })));
  }

  addProfileSide(frame.side, name, section, null, true);

  var head = addPageHead(frame.main, folder ? folder.title || folder.text : folders.length ? 'All folders' : section, folder?.about || (!folderId && folders.length ? folders.length + (folders.length === 1 ? ' folder' : ' folders') : ''));
  var sorts = Array.from(root.querySelectorAll('td.blk_galleries_hdr a[href*="sort="]'), function (link) {
    var key = new URL(link.href).searchParams.get('sort');
    return {
      text: { name: 'Name', pics: 'Photos', quality: 'Size', date: 'Date', rating: 'Rating' }[key] || link.textContent.trim(),
      href: link.href,
      isActive: new URLSearchParams(location.search).get('sort') === key,
    };
  });
  var end = head.querySelector('.ife-head-end');
  if (sorts.length > 1 && tiles.length > 1 && tiles[0].dataset.galleryId) end.appendChild(createSortSegment(sorts));

  if (tiles.length) {
    var grid = createGrid(tiles);
    var addToSelection = setupGallerySelection(end, grid);
    frame.main.appendChild(grid);
    addMorePages(frame.main, grid, {
      nextUrl: findNextFolderPage(root, location.href),
      read: function (doc, url) {
        var next = doc.querySelector('.expp-container');
        if (!next) return { tiles: [] };
        var more = readFolderTiles(next, isOverview);
        // The last number can lead to an empty page.
        return { tiles: more, isEnd: !more.length, nextUrl: more.length ? findNextFolderPage(next, url) : '' };
      },
      onAdd: function (added) {
        addToSelection?.(added);
        filter(added);
      },
    });
  } else {
    frame.main.appendChild(createEmptyText(folderId ? 'This folder is empty.' : 'Nothing here yet.'));
  }
  mountPage(frame, root);
}

// The page itself has no total, so the number comes from the profile. Until then it counts the folders.
function addFoldersHero(page, name, section, folderCount) {
  var hero = document.createElement('div');
  hero.className = 'ife-hero';
  hero.innerHTML = '<strong></strong><h1><b></b><span></span></h1>';
  hero.querySelector('span').textContent = section === 'Favorites' ? 'All filed. Allegedly.' : 'All hung. Mostly straight.';
  var set = function (count, one, many) {
    hero.hidden = !count;
    hero.querySelector('strong').textContent = count.toLocaleString('en');
    hero.querySelector('b').textContent = (count === 1 ? one : many) + '.';
  };
  set(folderCount, 'folder', 'folders');
  page.prepend(hero);
  if (!name) return;
  fetchProfile(name).then(function (profile) {
    var total = Number((profile.counts[section] || '').replace(/,/g, ''));
    if (!total) return;
    if (section === 'Favorites') set(total, 'favorite', 'favorites');
    else set(total, 'gallery', 'galleries');
  }).catch(function () { /* The sidebar reports it. */ });
}
