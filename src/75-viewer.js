// ===================== [VIEWER] =====================
// The photo fills the window. Its buttons, the counter bar and the filmstrip float over it and leave when the mouse rests.
var currentLightboxItems = [];
var currentLightboxIndex = 0;
var isLightboxOpen = false;
var isSlideshowPlaying = false;
var slideshowTimer = null;
var hudAutohideTimer = null;
var lightboxFullImageRequestId = 0;
var lightboxFullImageTimeout = null;
var lightboxFullImageLoading = false;
var lightboxSlideRequestId = 0;
var lightboxLoaderDebounceTimer = null;
var viewerOrigin = null;
var savedPhotoIds = new Set();
// Facts about a gallery for the info card, by gallery id. The gallery page fills in its own.
var galleryInfos = {};

// The palette and the info card show the same options.
const VIEWER_OPTIONS = {
  pfLightboxFilmstripView: [['expanded', 'Thumbnails'], ['scrubber', 'Slider']],
  pfLightboxFilmstripPosition: [['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right']],
  pfLightboxFilmstripSize: [['compact', 'Small'], ['regular', 'Medium'], ['large', 'Large']],
  pfLightboxFilmstripVisibility: [['auto', 'Auto'], ['show', 'Always'], ['hide', 'Never']],
};

function createViewerOption(key, label) {
  var row = document.createElement('div');
  row.className = 'ife-view-option';
  row.dataset.key = key;
  var name = document.createElement('span');
  name.textContent = label;
  var segment = document.createElement('div');
  segment.className = 'ife-seg';
  segment.setAttribute('role', 'group');
  segment.setAttribute('aria-label', label);
  segment.style.setProperty('--n', VIEWER_OPTIONS[key].length);
  segment.innerHTML = '<i></i>';
  VIEWER_OPTIONS[key].forEach(function (option) {
    var button = document.createElement('button');
    button.type = 'button';
    button.dataset.value = option[0];
    button.textContent = option[1];
    button.addEventListener('click', function () { setViewerSetting(key, option[0]); });
    segment.appendChild(button);
  });
  row.append(name, segment);
  return row;
}

function buildNativeLightboxDOM() {
  if (document.getElementById('pf-lightbox-modal')) return;

  var hint = function (id, key, label) {
    return `<button type="button" class="ife-view-hint" id="${id}"><kbd class="ife-kbd">${key}</kbd><span>${label}</span></button>`;
  };
  var modal = document.createElement('div');
  modal.id = 'pf-lightbox-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-label', 'Photo');
  modal.innerHTML = `
    <div id="pf-lightbox-stage">
      <div id="ife-view-photo">
        <div id="ife-view-zoom"><img id="pf-lightbox-img" alt="Gallery photo" draggable="false"></div>
        <div class="ife-view-stack">
          ${ifeIconButton('pf-tb-close', 'x', 'Close')}
          ${ifeIconButton('pf-tb-heart', 'heart', 'Add photo to favorites')}
          ${ifeIconButton('pf-tb-save', 'save', 'Save photo')}
          ${ifeIconButton('pf-tb-info', 'info', 'Photo info')}
        </div>
      </div>
    </div>
    <div id="pf-lightbox-loader" role="status" aria-label="Loading"><div class="pf-loader-themed"></div></div>
    <div id="pf-lightbox-glider" role="group" aria-label="Photos in this gallery"></div>
    <div id="pf-lightbox-filmstrip-scrubber" hidden>
      <div id="pf-filmstrip-loaded-ranges" aria-hidden="true"></div>
      <input id="pf-filmstrip-scrubber-range" type="range" min="1" max="1" value="1" aria-label="Photo">
    </div>
    <div id="ife-view-peek" aria-hidden="true" hidden><img alt=""></div>
    <div id="pf-lightbox-counter">
      <span class="ife-counter-pos"><span id="pf-lightbox-current">1</span> / <span id="pf-lightbox-total">1</span><i></i></span>
      <button type="button" class="ife-view-step" id="pf-lightbox-prev" aria-label="Previous">${ifeIcon('left')}</button>
      <button type="button" class="ife-view-step" id="pf-lightbox-next" aria-label="Next">${ifeIcon('right')}</button>
      <button type="button" class="ife-view-step touch" id="pf-tb-play-touch" aria-label="Play">${ifeIcon('play')}</button>
      <button type="button" class="ife-view-step touch" id="pf-tb-grid-touch" aria-label="Grid">${ifeIcon('grid')}</button>
      ${hint('pf-tb-play', 'Space', 'Play')}${hint('ife-hint-heart', 'F', 'Favorite')}${hint('ife-hint-info', 'O', 'Info')}${hint('ife-hint-gallery', 'V', 'Go to gallery')}
      ${hint('pf-tb-grid', 'G', 'Grid')}${hint('ife-hint-save', 'S', 'Save')}${hint('ife-hint-close', 'Esc', 'Close')}
    </div>
    <aside id="ife-view-card" aria-label="Photo info" inert>
      <header>
        <div><a id="pf-lightbox-title"></a><div id="ife-view-by"></div></div>
        <button type="button" class="ife-icon-btn sm" id="ife-card-close" aria-label="Close info" data-ife-tip="Close info">${ifeIcon('x', 14)}</button>
      </header>
      <div class="ife-view-card-body">
        <div id="ife-view-facts"></div>
        <div class="ife-chips" id="ife-view-chips"></div>
        <div class="ife-view-saves">
          <button type="button" class="ife-btn pill" id="ife-card-save">Save photo</button>
          <button type="button" class="ife-btn pill" id="pf-tb-save-all">Save all</button>
        </div>
        <section id="ife-view-slideshow"><h3>Slideshow</h3></section>
        <section id="ife-view-strip"><h3>Filmstrip</h3></section>
        <section class="ife-view-keys"><h3>More keys</h3><dl class="ife-facts">
          <dt>Previous and next</dt><dd><kbd class="ife-kbd">←</kbd> <kbd class="ife-kbd">→</kbd></dd>
          <dt>Zoom</dt><dd><kbd class="ife-kbd">+</kbd> <kbd class="ife-kbd">-</kbd> <kbd class="ife-kbd">0</kbd></dd>
          <dt>Original size</dt><dd><kbd class="ife-kbd">A</kbd></dd>
        </dl></section>
      </div>
    </aside>
  `;
  document.body.appendChild(modal);

  var speed = document.createElement('div');
  speed.className = 'ife-view-range';
  speed.innerHTML = renderIfeRange('Seconds per photo', { min: 1, max: 10, step: 1, unit: ' s' }, pfSlideshowSpeed);
  speed.firstChild.removeAttribute('tabindex');
  speed.addEventListener('input', function (e) { setViewerSetting('pfSlideshowSpeed', Number(e.target.value)); });
  document.getElementById('ife-view-slideshow').append(speed);
  document.getElementById('ife-view-strip').append(
    createViewerOption('pfLightboxFilmstripView', 'Style'),
    createViewerOption('pfLightboxFilmstripPosition', 'Position'),
    createViewerOption('pfLightboxFilmstripSize', 'Size'),
    createViewerOption('pfLightboxFilmstripVisibility', 'Show'),
  );

  var actions = {
    'pf-tb-close': closeNativeLightbox, 'ife-hint-close': closeNativeLightbox,
    'pf-tb-heart': favoriteCurrentPhoto, 'ife-hint-heart': favoriteCurrentPhoto,
    'pf-tb-save': downloadCurrentPhoto, 'ife-hint-save': downloadCurrentPhoto, 'ife-card-save': downloadCurrentPhoto,
    'pf-tb-info': toggleViewerInfo, 'ife-hint-info': toggleViewerInfo, 'ife-card-close': toggleViewerInfo,
    'ife-hint-gallery': openPhotoGallery,
    'pf-tb-play': toggleSlideshow, 'pf-tb-play-touch': toggleSlideshow,
    'pf-tb-grid': toggleGridModal, 'pf-tb-grid-touch': toggleGridModal,
    'pf-tb-save-all': downloadAllImagesFromLightbox,
    'pf-lightbox-prev': lightboxPrev, 'pf-lightbox-next': lightboxNext,
  };
  var stage = document.getElementById('pf-lightbox-stage');
  modal.addEventListener('click', function (event) {
    if (event.target === modal || event.target === stage) return closeNativeLightbox();
    var button = event.target.closest('button');
    if (!button) return;
    // After a click with the mouse, Space plays the slideshow and does not press the button again.
    if (event.detail > 0) button.blur();
    actions[button.id]?.();
  });

  var pointer = null;
  modal.addEventListener('pointermove', function (event) {
    // A new photo under a resting mouse also sends this event, at the same place.
    var place = event.clientX + ',' + event.clientY;
    if (event.pointerType === 'mouse' && place !== pointer) resetHudAutohide();
    pointer = place;
  });
  document.addEventListener('keydown', function (event) {
    if (isLightboxOpen && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) resetHudAutohide();
  });

  setupViewerZoom(stage, document.getElementById('pf-lightbox-img'));
  setupFilmstrip(modal);
  applyViewerSettings();
}

// ===================== [CONTROLS] =====================

function hideHud() {
  var modal = document.getElementById('pf-lightbox-modal');
  if (!modal || modal.classList.contains('info')) return;
  hideFilmstripPeek();
  modal.classList.add('hide-hud');
}

function resetHudAutohide() {
  var modal = document.getElementById('pf-lightbox-modal');
  if (!modal) return;
  modal.classList.remove('hide-hud');
  clearTimeout(hudAutohideTimer);
  hudAutohideTimer = setTimeout(function () {
    var isInUse = isFilmstripScrubbing || document.getElementById('ife-favorite-menu') ||
      modal.querySelector('.ife-view-stack:hover, #pf-lightbox-counter:hover, .pf-glider-item:hover, #pf-lightbox-filmstrip-scrubber:hover, :focus-visible');
    if (isLightboxOpen && !isInUse) hideHud();
  }, 2600);
}

function toggleHudVisibility() {
  if (document.getElementById('pf-lightbox-modal').classList.contains('hide-hud')) return resetHudAutohide();
  clearTimeout(hudAutohideTimer);
  hideHud();
}

function updateViewerPosition() {
  var position = (activeFetchContext?.resultOffset || 0) + currentLightboxIndex + 1;
  var current = document.getElementById('pf-lightbox-current');
  if (current) current.textContent = position.toLocaleString('en');
}

function updateLightboxGalleryTotal() {
  var ctx = isActiveGalleryFetchContext(activeFetchContext) ? activeFetchContext : null;
  var total = Math.max(ctx?.expectedCount || 0, currentLightboxItems.length);
  var counter = document.getElementById('pf-lightbox-total');
  if (!counter) return;
  counter.textContent = total.toLocaleString('en') + (folderAlbum && folderList?.hasMore() ? '+' : '');
  var isKnown = total > 0 && !(folderAlbum && folderList?.hasMore()) && (!ctx || ctx.totalVerified || ctx.isComplete);
  document.getElementById('pf-tb-save-all').textContent =
    (activeBatchDownload || pendingDownloadBatches.length ? 'Add all to queue' : 'Save all') + (isKnown ? ' ' + total.toLocaleString('en') : '');
}

// The palette and the info card both save through here, so they show the same values.
function setViewerSetting(key, value) {
  if (key === 'pfSlideshowSpeed') pfSlideshowSpeed = value;
  if (key === 'pfLightboxFilmstripView') pfLightboxFilmstripView = value;
  if (key === 'pfLightboxFilmstripVisibility') pfLightboxFilmstripVisibility = value;
  if (key === 'pfLightboxFilmstripPosition') pfLightboxFilmstripPosition = value;
  if (key === 'pfLightboxFilmstripSize') pfLightboxFilmstripSize = value;
  GM_setValue(key, value);
  if (!document.getElementById('pf-lightbox-modal')) return;
  applyViewerSettings();
  if (key === 'pfSlideshowSpeed' && isSlideshowPlaying) startSlideshowWait();
}

function applyViewerSettings() {
  var modal = document.getElementById('pf-lightbox-modal');
  var values = {
    pfLightboxFilmstripView: pfLightboxFilmstripView,
    pfLightboxFilmstripPosition: pfLightboxFilmstripPosition,
    pfLightboxFilmstripSize: pfLightboxFilmstripSize,
    pfLightboxFilmstripVisibility: pfLightboxFilmstripVisibility,
  };
  modal.dataset.filmstripView = pfLightboxFilmstripView;
  modal.dataset.filmstripPosition = pfLightboxFilmstripPosition;
  modal.dataset.filmstripSize = pfLightboxFilmstripSize;
  modal.dataset.filmstripVisibility = pfLightboxFilmstripVisibility;
  modal.querySelectorAll('.ife-view-option').forEach(function (row) {
    row.querySelectorAll('button').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.value === String(values[row.dataset.key])));
    });
  });
  updateIfeRange(modal.querySelector('.ife-view-range > input'), pfSlideshowSpeed);
  showFilmstrip(modal);
}

// ===================== [INFO CARD] =====================

function toggleViewerInfo() {
  var modal = document.getElementById('pf-lightbox-modal');
  var isOpen = modal.classList.toggle('info');
  document.getElementById('ife-view-card').inert = !isOpen;
  document.getElementById('pf-tb-info').classList.toggle('on', isOpen);
  if (isOpen) {
    renderViewerInfo();
    loadViewerGallery();
  }
  resetHudAutohide();
}

function renderViewerInfo() {
  var modal = document.getElementById('pf-lightbox-modal');
  if (!modal?.classList.contains('info')) return;
  var item = currentLightboxItems[currentLightboxIndex];
  var info = galleryInfos[activeFetchContext?.galId];
  var img = document.getElementById('pf-lightbox-img');
  var title = document.getElementById('pf-lightbox-title');
  title.textContent = currentGalleryTitle || info?.title || 'Gallery';
  if (currentGalleryPageUrl) title.href = new URL(currentGalleryPageUrl, 'https://www.imagefap.com').href;
  else title.removeAttribute('href');

  var by = document.getElementById('ife-view-by');
  by.replaceChildren();
  if (folderAlbum) {
    if (item.gallery) {
      var gallery = document.createElement('a');
      gallery.href = item.gallery.url;
      gallery.textContent = item.gallery.title;
      by.append('from ', gallery);
    }
  } else if (info?.author) {
    var author = document.createElement('a');
    author.href = info.authorUrl;
    author.textContent = info.author;
    by.append('by ', author);
  }
  var isOriginal = img.naturalWidth && img.getAttribute('src') === item.src && item.src !== item.thumb && (!folderAlbum || isFullSizeDownload(item.src));
  var photoId = readDownloadPhotoId(item);
  var tile = photoId && document.querySelector('.ife-photo[data-photo-id="' + photoId + '"]');
  document.getElementById('ife-view-facts').replaceChildren(createFactList([
    ['Photo', !folderAlbum && tile?.getAttribute('aria-label') || photoId],
    ['Size', isOriginal && img.naturalWidth + ' × ' + img.naturalHeight],
    ['Gallery rating', info?.rating && info.rating.score + ' from ' + info.rating.votes.toLocaleString('en')],
  ]));
  document.getElementById('ife-view-chips').replaceChildren(...(info ? info.categories.concat(info.tags) : []).map(function (link) {
    return createActionChip(link.text, link.href);
  }));
}

// A gallery opened from another page: its author, rating and categories are only on its own page.
function loadViewerGallery() {
  var id = activeFetchContext?.galId;
  if (!/^[1-9]\d*$/.test(id || '') || galleryInfos[id]) return;
  var url = 'https://www.imagefap.com/gallery/' + id;
  fetch(url).then(function (response) {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.text();
  }).then(function (html) {
    galleryInfos[id] = readGalleryInfo(new DOMParser().parseFromString(html, 'text/html'), new URL(url));
    renderViewerInfo();
  }).catch(function (error) { console.warn('Could not read the gallery details:', error); });
}

function favoriteCurrentPhoto() {
  var id = readDownloadPhotoId(currentLightboxItems[currentLightboxIndex]);
  if (!id) return showToast('Could not identify this photo.');
  openFavoriteMenu(document.getElementById('pf-tb-heart'), 'image', id, function () {
    savedPhotoIds.add(id);
    updateViewerHeart();
  });
}

function updateViewerHeart() {
  var isSaved = savedPhotoIds.has(readDownloadPhotoId(currentLightboxItems[currentLightboxIndex]));
  document.getElementById('pf-tb-heart').setAttribute('aria-pressed', String(isSaved));
}

// ===================== [OPEN, SHOW, CLOSE] =====================

// The tile that the photo grows out of, when it is on the screen.
function findViewerOrigin(item) {
  var id = readDownloadPhotoId(item);
  var tile = id && document.querySelector('.ife-photo[data-photo-id="' + id + '"], main a[href*="/photo/' + id + '"]');
  var box = tile?.getBoundingClientRect();
  return box?.width && box.bottom > 0 && box.top < window.innerHeight ? box : null;
}

function openNativeLightbox(items, startIndex) {
  hideOverlay();
  if (!items || items.length === 0) return;
  buildNativeLightboxDOM();
  currentLightboxItems = items;
  currentLightboxIndex = startIndex || 0;
  isLightboxOpen = true;
  document.getElementById('ife-hint-gallery').hidden = !folderAlbum;
  viewerOrigin = isGridOpen ? null : findViewerOrigin(items[currentLightboxIndex]);
  document.getElementById('pf-lightbox-modal').classList.add('open');
  buildGliderThumbnails();
  renderLightboxSlide(currentLightboxIndex);
  if (pfLightboxFilmstripView === 'scrubber') activateLightboxFilmstripScrubber();
  resetHudAutohide();
}

function showGallery(items, startIndex) {
  openNativeLightbox(items, startIndex);
}

function animateViewerPhoto(direction) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var frame = document.getElementById('ife-view-photo');
  var from = viewerOrigin;
  viewerOrigin = null;
  var easing = 'cubic-bezier(.16, 1, .3, 1)';
  if (from) {
    var to = frame.getBoundingClientRect();
    var x = from.left + from.width / 2 - to.left - to.width / 2;
    var y = from.top + from.height / 2 - to.top - to.height / 2;
    frame.animate([
      { transform: 'translate(' + x + 'px, ' + y + 'px) scale(' + from.width / to.width + ', ' + from.height / to.height + ')' },
      { transform: 'none' },
    ], { duration: 450, easing: easing });
  } else {
    frame.animate([{ opacity: 0, transform: 'translateX(' + direction * 24 + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: easing });
  }
}

function renderLightboxSlide(index, transitionType) {
  if (!currentLightboxItems.length) return;
  hideFilmstripPeek();
  if (isActiveGalleryFetchContext(activeFetchContext)) activeFetchContext.pendingFilmstripIndex = null;
  clearLightboxFullImageUpgrade();
  clearTimeout(lightboxLoaderDebounceTimer);
  var requestId = ++lightboxSlideRequestId;
  index = Math.max(0, Math.min(currentLightboxItems.length - 1, index));
  currentLightboxIndex = index;

  var item = currentLightboxItems[index];
  var frame = document.getElementById('ife-view-photo');
  var imgEl = document.getElementById('pf-lightbox-img');
  var loaderEl = document.getElementById('pf-lightbox-loader');
  var wasShown = false;
  loaderEl.classList.remove('visible');
  loaderEl.classList.add('active');
  lightboxLoaderDebounceTimer = setTimeout(function () { loaderEl.classList.add('visible'); }, 300);
  frame.classList.add('is-loading');
  imgEl.classList.remove('ife-sharpen');

  function finish() {
    clearTimeout(lightboxLoaderDebounceTimer);
    loaderEl.classList.remove('active', 'visible');
    frame.classList.remove('is-loading');
  }
  imgEl.onload = function () {
    if (requestId !== lightboxSlideRequestId || !isLightboxOpen) return;
    finish();
    sizeLightboxPhoto(frame, imgEl, item);
    // Only the first image moves in, not the full-size one that replaces it.
    if (!wasShown) animateViewerPhoto(transitionType === 'next' ? 1 : transitionType === 'prev' ? -1 : 0);
    wasShown = true;
    renderViewerInfo();
  };
  imgEl.onerror = function () {
    if (requestId !== lightboxSlideRequestId || !isLightboxOpen) return;
    // A failed preview must not cancel the original, which loads on its own.
    if (lightboxFullImageLoading) return;
    if (item.thumb && imgEl.getAttribute('src') !== item.thumb) imgEl.src = item.thumb;
    else finish();
  };

  resetLightboxPhotoZoom(imgEl);
  imgEl.src = preloadedImages[item.src] === true ? item.src : (item.thumb || item.src);
  if (item.src && item.src !== item.thumb && item.src !== imgEl.getAttribute('src')) upgradeLightboxToFullImage(imgEl, item.src);

  updateViewerPosition();
  updateLightboxGalleryTotal();
  updateViewerHeart();
  renderViewerInfo();
  markFilmstripPhoto(index);
  updateLightboxFilmstripScrubber();
  queuePreloadImages(currentLightboxItems, index + 1, 5);
  // Ask for one more page of the gallery only near the loaded edge.
  checkAndFetchAhead(index);
  if (folderAlbum) showFolderPhoto(index);
  updateLightboxNavigationAvailability();
  if (isSlideshowPlaying) startSlideshowWait();
}

// The thumbnail fills the same box as the full image, so nothing jumps when the full one arrives.
function sizeLightboxPhoto(frame, imgEl, item) {
  var isThumbnail = (item.isPreview || item.src !== item.thumb) && imgEl.getAttribute('src') === item.thumb;
  frame.style.setProperty('--ife-photo-ratio', String(imgEl.naturalWidth / imgEl.naturalHeight || 1));
  frame.style.setProperty('--ife-photo-width', isThumbnail || !imgEl.naturalWidth ? '100cqw' : imgEl.naturalWidth + 'px');
}

function closeNativeLightbox() {
  if (!isLightboxOpen) return;
  isLightboxOpen = false;
  hideFilmstripPeek();
  isFilmstripScrubbing = false;
  clearLightboxPhotoGesture();
  stopSlideshow();
  clearLightboxFullImageUpgrade();
  lightboxSlideRequestId++;
  clearTimeout(lightboxLoaderDebounceTimer);
  clearTimeout(hudAutohideTimer);
  cancelGalleryFetchContext(activeFetchContext);
  closeGridModal();
  folderAlbum = null;
  document.getElementById('ife-favorite-menu')?.remove();

  var imgEl = document.getElementById('pf-lightbox-img');
  imgEl.onload = null;
  imgEl.onerror = null;
  imgEl.removeAttribute('src');
  document.getElementById('ife-view-photo').classList.add('is-loading');
  document.getElementById('ife-view-card').inert = true;
  document.getElementById('pf-tb-info').classList.remove('on');
  document.getElementById('pf-lightbox-modal').classList.remove('open', 'info', 'hide-hud');
}

function clearLightboxFullImageUpgrade() {
  lightboxFullImageRequestId++;
  lightboxFullImageLoading = false;
  if (lightboxFullImageTimeout) {
    clearTimeout(lightboxFullImageTimeout);
    lightboxFullImageTimeout = null;
  }
}

function upgradeLightboxToFullImage(imgEl, fullSrc) {
  if (!imgEl || !fullSrc) return;

  clearLightboxFullImageUpgrade();
  var requestId = lightboxFullImageRequestId;
  lightboxFullImageLoading = true;
  var loaderEl = document.getElementById('pf-lightbox-loader');

  function dismissLoader() {
    if (requestId !== lightboxFullImageRequestId) return;
    lightboxFullImageLoading = false;
    if (lightboxFullImageTimeout) {
      clearTimeout(lightboxFullImageTimeout);
      lightboxFullImageTimeout = null;
    }
    if (loaderEl) loaderEl.classList.remove('active', 'visible');
  }

  var fullImage = new Image();
  fullImage.fetchPriority = 'high';
  fullImage.onload = function () {
    if (requestId !== lightboxFullImageRequestId || !isLightboxOpen) return;
    preloadedImages[fullSrc] = true;
    imgEl.src = fullSrc;
    imgEl.classList.add('ife-sharpen');
    dismissLoader();
  };
  fullImage.onerror = dismissLoader;
  fullImage.src = fullSrc;

  // Keep the preview usable if a remote full image stalls indefinitely.
  lightboxFullImageTimeout = setTimeout(dismissLoader, 12000);
}

function updateActiveGalleryItems(items, jumpIndex) {
  var previousItems = currentLightboxItems;
  var previousActiveItem = previousItems[currentLightboxIndex];
  var isJump = Number.isInteger(jumpIndex) && jumpIndex >= 0;
  var orderChanged = previousItems.length > items.length || previousItems.some(function (item, index) {
    return getGalleryItemKey(item) !== getGalleryItemKey(items[index]);
  });

  currentLightboxItems = items;

  // Keep existing selections attached to the same photos when earlier pages shift indexes.
  if (orderChanged && selectedGridIndices.size > 0) {
    var selectedKeys = new Set();
    selectedGridIndices.forEach(function (index) {
      if (previousItems[index]) selectedKeys.add(getGalleryItemKey(previousItems[index]));
    });
    selectedGridIndices.clear();
    items.forEach(function (item, index) {
      if (selectedKeys.has(getGalleryItemKey(item))) selectedGridIndices.add(index);
    });
    lastSelect10Index = 0;
  }

  // Keep the active photo selected even when an earlier batch shifts its index.
  if (!isJump && previousActiveItem) {
    var activeKey = getGalleryItemKey(previousActiveItem);
    for (var k = 0; k < items.length; k++) {
      if (getGalleryItemKey(items[k]) === activeKey) {
        currentLightboxIndex = k;
        updateViewerPosition();
        break;
      }
    }
  }

  updateLightboxGalleryTotal();

  // Upgrade active slide image if real high-res ?secure= URL arrived
  var imgEl = document.getElementById('pf-lightbox-img');
  if (!isJump && imgEl && isLightboxOpen && items[currentLightboxIndex]) {
    var cur = items[currentLightboxIndex];
    if (cur.src && cur.src !== previousActiveItem?.src && cur.src !== imgEl.src && cur.src !== cur.thumb) {
      upgradeLightboxToFullImage(imgEl, cur.src);
    }
  }

  // Initial seeds contain preview URLs. Refill the queue as soon as native
  // originals arrive instead of waiting for the next navigation keypress.
  if (isLightboxOpen) {
    if (isJump) {
      buildGliderThumbnails();
      renderLightboxSlide(jumpIndex);
    } else {
      queuePreloadImages(items, currentLightboxIndex + 1, 5);
      buildGliderThumbnails(orderChanged ? 0 : previousItems.length);
      updateLightboxFilmstripScrubber();
    }
  }

  if (isGridOpen) {
    renderPhotoGrid(orderChanged);
    updateGridDownloadBar();
    updateSelectButtonsLabels();
    updateGridProgress();
  } else if (orderChanged) {
    document.getElementById('pf-grid-masonry')?.replaceChildren();
  }
  var gridTitle = document.getElementById('pf-grid-title');
  if (gridTitle && currentGalleryTitle) {
    gridTitle.textContent = currentGalleryTitle;
  }
  updateLightboxNavigationAvailability();
}

// ===================== [NEXT AND PREVIOUS] =====================

function lightboxNext() {
  if (currentLightboxIndex < currentLightboxItems.length - 1) {
    renderLightboxSlide(currentLightboxIndex + 1, 'next');
  } else {
    var ctx = activeFetchContext;
    if (folderAlbum && folderList?.hasMore()) {
      showToast('Loading more images...');
      loadMoreFolderPhotos();
    } else if (canFetchLaterLightboxBatch(ctx)) {
      showToast('Loading more images...');
      checkAndFetchAhead(currentLightboxIndex);
    } else {
      updateLightboxNavigationAvailability();
      var message = folderAlbum ? 'End of this folder.' : 'End of this gallery.';
      if (ctx && ctx.blocked) message = ctx.blockReason || 'ImageFap verification is required before more images can load.';
      else if (ctx && (ctx.stopped || ctx.cancelled)) message = 'Image loading stopped. Reopen the gallery to try again.';
      showToast(message);
    }
  }
}

function lightboxPrev() {
  if (currentLightboxIndex > 0) {
    renderLightboxSlide(currentLightboxIndex - 1, 'prev');
  } else if (canFetchEarlierLightboxBatch(activeFetchContext)) {
    showToast('Loading earlier photos…');
  }
}

function canFetchEarlierLightboxBatch(ctx) {
  return isActiveGalleryFetchContext(ctx) && ctx.loadAround && ctx.resultOffset > 0 &&
    !ctx.isComplete && !ctx.blocked && !ctx.stopped;
}

function canFetchLaterLightboxBatch(ctx) {
  if (!isActiveGalleryFetchContext(ctx) || ctx.isComplete || ctx.blocked || ctx.stopped) return false;
  if (ctx.loadAround && ctx.expectedCount) return ctx.nextOffset < ctx.expectedCount;
  return !ctx.reachedEnd;
}

function updateLightboxNavigationAvailability() {
  var prevBtn = document.getElementById('pf-lightbox-prev');
  var nextBtn = document.getElementById('pf-lightbox-next');
  var ctx = activeFetchContext;
  var hasPrevious = currentLightboxIndex > 0;
  var hasLoadedNext = currentLightboxIndex < currentLightboxItems.length - 1;
  var canLoadMore = canFetchLaterLightboxBatch(ctx) || Boolean(folderAlbum && folderList?.hasMore());

  if (prevBtn) prevBtn.disabled = !hasPrevious && !canFetchEarlierLightboxBatch(ctx);
  if (nextBtn) nextBtn.disabled = !hasLoadedNext && !canLoadMore;
}

// ===================== [SLIDESHOW] =====================

function advanceSlideshow() {
  if (!isLightboxOpen || !currentLightboxItems || currentLightboxItems.length <= 1) return;
  var nextIdx = currentLightboxIndex + 1;
  if (nextIdx >= currentLightboxItems.length) {
    if (isCurrentGalleryFullyLoaded) {
      nextIdx = 0; // loop back to first image
    } else {
      return; // wait for background batches
    }
  }
  renderLightboxSlide(nextIdx, 'slideshow');
}

// Every photo gets the full time, also one that was opened by hand.
function startSlideshowWait() {
  clearTimeout(slideshowTimer);
  var bar = document.querySelector('.ife-counter-pos > i');
  bar.style.setProperty('--ife-wait', pfSlideshowSpeed + 's');
  bar.classList.remove('run');
  void bar.offsetWidth;
  bar.classList.add('run');
  slideshowTimer = setTimeout(function () {
    advanceSlideshow();
    // Still on the same photo: the next page of the gallery has not arrived.
    if (isSlideshowPlaying) startSlideshowWait();
  }, pfSlideshowSpeed * 1000);
}

function showSlideshowState() {
  document.querySelector('#pf-tb-play > span').textContent = isSlideshowPlaying ? 'Pause' : 'Play';
  setIfeButton(document.getElementById('pf-tb-play-touch'), isSlideshowPlaying ? 'Pause' : 'Play', isSlideshowPlaying ? 'pause' : 'play');
}

function startSlideshow() {
  isSlideshowPlaying = true;
  showSlideshowState();
  startSlideshowWait();
}

function stopSlideshow() {
  isSlideshowPlaying = false;
  clearTimeout(slideshowTimer);
  document.querySelector('.ife-counter-pos > i').classList.remove('run');
  showSlideshowState();
}

function toggleSlideshow() {
  if (isSlideshowPlaying) stopSlideshow();
  else startSlideshow();
}

// ===================== [SAVE] =====================

async function downloadCurrentPhoto() {
  var item = currentLightboxItems[currentLightboxIndex];
  if (!item?.src) return;
  if (folderAlbum && !isFullSizeDownload(item.src)) {
    await loadFolderOriginal(item);
    if (!isFullSizeDownload(item.src)) return showToast('Could not find the full-size photo.');
  }
  var filename = buildPhotoDownloadPath(item, currentLightboxIndex);
  var destination = filename.includes('/') ? filename.slice(0, filename.lastIndexOf('/')) : 'Browser Downloads';
  var photoId = readDownloadPhotoId(item);

  async function save(allowDuplicates) {
    try {
      return await downloadPhotoOnce(photoId, destination, allowDuplicates, null, async function () {
        var submitted = false;
        var saved = await downloadSingleAttempt(item.src, filename, null, null, function () { submitted = true; });
        if (saved) showToast('Download started: ' + filename);
        else showToast(filename.includes('/') ? 'Could not save to the requested gallery folder.' : 'Could not save the file.', {
          variant: 'download-warning',
        });
        return { success: saved, submitted: submitted, original: isFullSizeDownload(item.src) };
      });
    } catch (error) {
      console.warn('ImageFap could not save the photo:', error);
      showToast('Could not save the file.', { variant: 'download-warning' });
      return { success: false };
    }
  }

  var result = await save(false);
  if (!result.duplicate || !isLightboxOpen || currentLightboxItems[currentLightboxIndex] !== item ||
      document.querySelector('.pf-dl-review[open]')) return;

  var { dialog, actions } = makeDownloadReview('Photo already saved');
  var detail = document.createElement('p');
  detail.textContent = destination;
  actions.before(detail);
  var repeat = makeDownloadReviewButton('Download again', true);
  repeat.addEventListener('click', function () {
    dialog.close();
    save(true);
  });
  actions.appendChild(repeat);
  document.body.appendChild(dialog);
  dialog.showModal();
}

async function downloadAllImagesFromLightbox() {
  if (!isLightboxOpen || !currentLightboxItems.length) return;
  if (folderAlbum && !await loadWholeFolder()) return;
  var batch = createDownloadBatch(true);
  var ctx = batch.context;
  if (!ctx || (ctx.isComplete && ctx.totalVerified)) {
    var items = ctx ? ctx.result : currentLightboxItems;
    batch.jobs = items.map(function (item, index) { return createPhotoDownloadJob(batch, item, index); });
    batch.targets = batch.jobs.map(function (job) { return job.target; });
    batch.context = null;
    // The originals of a folder are read when the download starts.
    if (folderAlbum) batch.jobs = null;
  }
  enqueueDownloadBatch(batch);
}
