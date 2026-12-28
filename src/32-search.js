// ===================== [SEARCH AND CATEGORIES] =====================
// /gallery.php (search and all galleries) and /pics/{id} (one category)

// Each gallery is a row with its title, photo count, quality and date, and a row with four photos and its uploader.
function readSearchGalleries(root) {
  var seen = new Set();
  return Array.from(root.querySelectorAll('a.gal_title, a[href*="gallery.php?gid="], a[href*="/gallery/"]')).map(function (link) {
    var href = link.getAttribute('href') || '';
    var id = href.match(/(?:gid=|\/(?:gallery|pictures)\/)(\d+)/i)?.[1];
    var title = link.textContent.trim();
    var row = link.closest('tr');
    if (!id || !title || !row || seen.has(id) || link.closest('.avatar')) return null;
    seen.add(id);
    var cells = Array.from(row.children, function (cell) { return cell.textContent.trim(); });
    var next = row.nextElementSibling;
    var author = next?.querySelector('.avatar a[href*="/profile"], a.gal_title[href*="/profile"], a[href*="/profile/"], a[href*="profile.php"]');
    return {
      title: title,
      url: link.href,
      count: /^[\d,]+$/.test(cells[1] || '') ? cells[1] : '',
      isHD: /high/i.test(row.children[2]?.querySelector('img')?.alt || ''),
      date: (cells[3] || '').length < 30 ? formatRelativeDate(cells[3]) : '',
      author: author?.textContent.trim() || '',
      authorUrl: author?.href || '',
      note: next?.querySelector('div[style*="FCFFE0" i]')?.textContent.trim() || '',
      photos: Array.from(next?.querySelectorAll('a[href*="/photo/"]:has(img)') || []).slice(0, 4).map(function (photo) {
        var img = photo.querySelector('img');
        return { url: photo.href, src: upgradeThumbUrl(img.dataset.original || img.dataset.src || img.getAttribute('src') || '') };
      }),
    };
  }).filter(Boolean);
}

function readSearchPages(root) {
  return readPageLinks(root.querySelector('center[style*="font-size: 16px"] div, center > div[style*="text-align:center"]'));
}

function findNextPage(pages) {
  var next = pages.find(function (page) { return /^next$/i.test(page.text); });
  // Clubs and members have only numbers: the next page follows the current one.
  return (next || pages[pages.findIndex(function (page) { return page.isCurrent; }) + 1])?.href || '';
}

// From the first page on, one request brings 100 galleries. It repeats the ones that are already there.
function findNextSearchPage(pages) {
  var next = findNextPage(pages);
  var url = new URL(location.href);
  if (!next || Number(url.searchParams.get('page')) > 1 || Number(url.searchParams.get('perpage')) >= 100) return next;
  url.searchParams.set('perpage', '100');
  url.searchParams.set('page', '1');
  return url.href;
}

function readSelectOptions(name) {
  return Array.from(document.querySelector('select[name="' + name + '"]')?.options || [], function (option) {
    return { text: option.textContent.trim().replace('Anytime', 'Any time'), value: option.value, selected: option.selected };
  });
}

function readSearchSorts() {
  var current = new URLSearchParams(location.search).get('sort')?.toLowerCase() || 'date';
  return Array.from(document.querySelectorAll('.gallerylist a[href*="sort="], form[name="form"] ~ * a[href*="sort="]')).map(function (link) {
    var sort = new URL(link.href).searchParams.get('sort')?.toLowerCase();
    var text = link.textContent.trim();
    if (!sort || !text || /^\d+$|prev|next/i.test(text)) return null;
    return { text: text, href: link.href, isCurrent: sort === current };
  }).filter(Boolean);
}

// The "Narrow selection" list. A selected category has a second link that removes it.
function readSearchFacets() {
  return Array.from(document.querySelectorAll('ul#facets li')).map(function (item) {
    var links = item.querySelectorAll('a[href]');
    var text = links[0]?.textContent.replace(/\s+/g, ' ').trim();
    if (!text || /show more/i.test(text)) return null;
    var isCurrent = item.classList.contains('selected');
    var count = text.match(/^(.*?)\s*\(([\d,]+)\)$/);
    return { text: count ? count[1] : text, note: count ? formatCount(Number(count[2].replace(/,/g, ''))) : '', href: (isCurrent && links[1] || links[0]).href, isCurrent: isCurrent };
  }).filter(Boolean).sort(function (a, b) { return b.isCurrent - a.isCurrent; });
}

function readSearchTitle() {
  var search = new URLSearchParams(location.search).get('search') || '';
  if (/^tag:/i.test(search)) return 'Tag: ' + search.replace(/^tag:\s*/i, '');
  if (search) return search;
  var heading = document.querySelector('h1')?.textContent.trim() || '';
  if (!heading || /free\s+porn\s+pictures/i.test(heading)) return location.search.includes('tagid=') ? 'Tag' : 'Galleries';
  return heading === heading.toUpperCase() ? heading.charAt(0) + heading.slice(1).toLowerCase() : heading;
}

function buildSearchPage() {
  if (document.querySelector('.ife-search-page')) return;
  var host = document.querySelector('.gallerylist, form[name="form"], table[width="745"]') || document.getElementById('main');
  if (!host) return;
  var tiles = readSearchGalleries(document).map(createGalleryTile);
  var pages = readSearchPages(document);

  var frame = createPage('search');
  var facets = readSearchFacets();
  if (!facets.length) {
    facets = readNiches().sort(function (a, b) { return b.count - a.count; }).map(function (niche) {
      return { text: niche.name, note: formatCount(niche.count), href: niche.href, isCurrent: isCurrentPage(niche.href) };
    });
  }
  addSideFilter(frame.side, 'Added', 'filter_date', readSelectOptions('filter_date'));
  addSideFilter(frame.side, 'Photo size', 'filter_size', readSelectOptions('filter_size'));
  addSideRows(frame.side, 'Sort by', readSearchSorts());
  addSideRows(frame.side, 'Categories', facets);

  var head = addPageHead(frame.main, readSearchTitle());
  if (tiles.length) {
    var grid = createGrid(tiles);
    var addToSelection = setupGallerySelection(head.querySelector('.ife-head-end'), grid);
    frame.main.appendChild(grid);
    addMorePages(frame.main, grid, {
      nextUrl: findNextSearchPage(pages),
      read: function (doc) {
        return { tiles: readSearchGalleries(doc).map(createGalleryTile), nextUrl: findNextPage(readSearchPages(doc)) };
      },
      onAdd: function (added) { addToSelection?.(added); },
    });
  } else {
    frame.main.appendChild(createEmptyText('No galleries found. Change the filters or search for something else.'));
  }
  mountPage(frame, host);
}
