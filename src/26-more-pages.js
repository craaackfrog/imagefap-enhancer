// ===================== [ENDLESS LISTS] =====================
// Adds the next pages of a list to its grid, and finds the place again after going back.

// After this many pages, the list waits for a click.
const AUTO_PAGES = 20;

function readTileKey(tile) {
  var photo = tile.matches('[data-photo-id]') ? tile : tile.querySelector('[data-photo-id]');
  return photo?.dataset.photoId || tile.dataset.galleryId || (tile.href ? tile : tile.querySelector('a[href]'))?.href || '';
}

// `options` is { nextUrl, read, eagerPages, isWhole, getLabel, onAdd }.
// `read` takes a document and its address and returns { tiles, nextUrl, isEnd }.
// `eagerPages` load at once, the others when the end of the grid comes near.
// `onAdd` gets the new tiles of each page.
// Returns { hasMore, load } for a list with more pages. `load` resolves to false when the page fails.
// With `isWhole`, the loaded pages start at the first tile of the list and replace what the grid shows.
function addMorePages(main, grid, options) {
  var nextUrl = options.nextUrl;
  if (!nextUrl) return;
  var loadedUrls = [];
  var autoLimit = AUTO_PAGES;
  var hasFailed = false;
  var loading = null;
  var isRestoring = false;
  var position = 0;
  var tiles = new Map(Array.from(grid.children, function (tile) { return [readTileKey(tile), tile]; }));
  grid.dataset.endless = '';

  var row = document.createElement('div');
  row.className = 'ife-more';
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'ife-btn pill';
  row.appendChild(button);
  grid.after(row);

  function update() {
    row.hidden = !nextUrl;
    button.disabled = Boolean(loading);
    button.textContent = loading ? options.getLabel?.(grid.childElementCount) || 'Loading' : hasFailed ? 'Could not load more. Try again' : 'Load more';
  }

  // Lists move while you read them, so a page can repeat tiles of the page before it.
  function place(newTiles) {
    newTiles.forEach(function (tile) {
      var key = readTileKey(tile);
      var known = tiles.get(key);
      if (!known) tiles.set(key, tile);
      if (!options.isWhole) {
        if (!known) grid.appendChild(tile);
        return;
      }
      var current = grid.children[position];
      if (current !== (known || tile)) grid.insertBefore(known || tile, current || null);
      position++;
    });
    while (options.isWhole && grid.childElementCount > position) grid.lastElementChild.remove();
  }

  function load() {
    if (loading || !nextUrl) return loading || Promise.resolve();
    var url = nextUrl;
    hasFailed = false;
    loading = fetchPage(url).then(function (doc) {
      var next = options.read(doc, url);
      // ImageFap linked to this page, so an empty one is an error page, unless `read` knows better.
      if (!next.tiles.length && !next.isEnd) throw new Error('No tiles in ' + url);
      place(next.tiles);
      options.onAdd?.(next.tiles.filter(function (tile) { return tile.isConnected; }));
      loadedUrls.push(url);
      nextUrl = loadedUrls.includes(next.nextUrl) ? '' : next.nextUrl;
      fitGrids(main);
    }).catch(function (error) {
      hasFailed = true;
      console.warn('[Imagefap Enhancer] Could not load the next page:', error);
    }).then(function () {
      loading = null;
      update();
      proceed();
      return !hasFailed;
    });
    update();
    return loading;
  }

  var observer = new IntersectionObserver(function (entries) {
    if (entries[entries.length - 1].isIntersecting) load();
  }, { rootMargin: '0px 0px 2000px' });

  function proceed() {
    observer.disconnect();
    if (!nextUrl || hasFailed || isRestoring) return;
    if (loadedUrls.length < (options.eagerPages || 0)) load();
    // A new observation reports at once, also when the end of the grid is still near.
    else if (loadedUrls.length < autoLimit) observer.observe(row);
  }

  button.addEventListener('click', function () {
    autoLimit = loadedUrls.length + AUTO_PAGES;
    load();
  });

  var storageKey = 'ife-place:' + location.pathname + location.search;

  function savePlace() {
    if (isRestoring) return;
    try {
      var tile = window.scrollY > 200 && Array.from(grid.children).find(function (item) { return item.getBoundingClientRect().bottom > 0; });
      if (!tile) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, JSON.stringify({ key: readTileKey(tile), top: tile.getBoundingClientRect().top, pages: loadedUrls.length }));
    } catch (e) { /* The storage is full. */ }
  }

  function readPlace() {
    if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') return null;
    try { return JSON.parse(sessionStorage.getItem(storageKey)); } catch (e) { return null; }
  }

  // The browser restores the scroll position before the next pages are back, so this loads them first.
  function restorePlace(place) {
    var isCancelled = false;
    var cancel = function () { isCancelled = true; };
    var events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    events.forEach(function (name) { addEventListener(name, cancel, { passive: true, capture: true }); });
    isRestoring = true;
    history.scrollRestoration = 'manual';
    (function step() {
      var tile = tiles.get(place.key);
      if (!isCancelled && !tile?.isConnected && nextUrl && !hasFailed && loadedUrls.length < place.pages) return load().then(step);
      if (!isCancelled && tile?.isConnected) window.scrollBy({ top: tile.getBoundingClientRect().top - place.top, behavior: 'instant' });
      events.forEach(function (name) { removeEventListener(name, cancel, { capture: true }); });
      isRestoring = false;
      history.scrollRestoration = 'auto';
      proceed();
    })();
  }

  update();
  addEventListener('pagehide', savePlace);
  // The page is not in the document yet.
  setTimeout(function () {
    var place = readPlace();
    if (place) restorePlace(place);
    else proceed();
  });
  return { hasMore: function () { return Boolean(nextUrl); }, load: load };
}
