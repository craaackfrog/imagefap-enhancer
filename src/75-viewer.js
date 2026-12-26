// ===================== [NATIVE LIGHTBOX ENGINE] =====================
var currentLightboxItems = [];
var currentLightboxIndex = 0;
var isLightboxOpen = false;
var isSlideshowPlaying = false;
var slideshowTimer = null;
var hudAutohideTimer = null;
var pillHideTimer = null;
var currentZoomLevel = 1.0;
var lightboxZoomX = 0;
var lightboxZoomY = 0;
var clearLightboxPhotoGesture = null;
var isOriginalSize = false;
var lightboxFullImageRequestId = 0;
var lightboxFullImageTimeout = null;
var lightboxFullImageLoading = false;
var lightboxSlideRequestId = 0;
var lightboxLoaderDebounceTimer = null;
var isFilmstripScrubbing = false;
var spotlightPreview = null;
var scrubberPreview = null;
var unavailableFilmstripGridPreviews = new Set();

function buildNativeLightboxDOM() {
  if (document.getElementById('pf-lightbox-modal')) return;

  var modal = document.createElement('div');
  modal.id = 'pf-lightbox-modal';
  modal.innerHTML = `
    <div id="pf-lightbox-topbar">
      <span id="pf-lightbox-title"></span>
      <div class="ife-viewer-tools">
        ${ifeIconButton('pf-tb-zoom-out', 'zoomOut', 'Zoom out')}
        ${ifeIconButton('pf-tb-zoom-in', 'zoomIn', 'Zoom in')}
        ${ifeIconButton('pf-tb-original', 'original', 'Original size')}
        <span class="ife-viewer-gap"></span>
        <div class="pf-play-dropdown-container">
          ${ifeIconButton('pf-tb-play', 'play', 'Play slideshow')}
          <div class="pf-play-dropdown ife-menu">
            <span class="ife-eyebrow">Seconds per image</span>
            <div class="ife-seg" style="--n:6"><i></i>
              <button type="button" class="pf-speed-btn" data-speed="1">1</button>
              <button type="button" class="pf-speed-btn" data-speed="2">2</button>
              <button type="button" class="pf-speed-btn" data-speed="3">3</button>
              <button type="button" class="pf-speed-btn" data-speed="5">5</button>
              <button type="button" class="pf-speed-btn" data-speed="8">8</button>
              <button type="button" class="pf-speed-btn" data-speed="10">10</button>
            </div>
          </div>
        </div>
        ${ifeIconButton('pf-tb-grid', 'grid', 'Grid')}
        <div class="pf-filmstrip-control">
          ${ifeIconButton('pf-tb-filmstrip', 'filmstrip', 'Filmstrip')}
          <div id="pf-filmstrip-menu" class="ife-menu" role="group" aria-label="Filmstrip options" hidden>
            <span class="ife-eyebrow">Position</span>
            <div class="ife-seg" style="--n:4"><i></i><button type="button" data-position="bottom" aria-pressed="false">Bottom</button><button type="button" data-position="top" aria-pressed="false">Top</button><button type="button" data-position="left" aria-pressed="false">Left</button><button type="button" data-position="right" aria-pressed="false">Right</button></div>
            <span class="ife-eyebrow">Size</span>
            <div class="ife-seg" style="--n:3"><i></i><button type="button" data-filmstrip-size="compact" aria-pressed="false">Small</button><button type="button" data-filmstrip-size="regular" aria-pressed="false">Medium</button><button type="button" data-filmstrip-size="large" aria-pressed="false">Large</button></div>
            <span class="ife-eyebrow">Show</span>
            <div class="ife-seg" style="--n:3"><i></i><button type="button" data-filmstrip-visibility="auto" aria-pressed="false">With controls</button><button type="button" data-filmstrip-visibility="show" aria-pressed="false">Always</button><button type="button" data-filmstrip-visibility="hide" aria-pressed="false">Never</button></div>
            <div class="ife-menu-rows">
              <button type="button" class="ife-menu-row" id="pf-filmstrip-spotlight-toggle" aria-pressed="false">Preview on hover<span class="ife-switch" aria-hidden="true"><i></i></span></button>
              <button type="button" class="ife-menu-row" id="pf-filmstrip-sheet-toggle" aria-controls="pf-lightbox-glider" aria-pressed="false">Contact sheet<span class="ife-switch" aria-hidden="true"><i></i></span></button>
              <button type="button" class="ife-menu-row" data-filmstrip-view="scrubber" aria-pressed="false">Slider only<span class="ife-switch" aria-hidden="true"><i></i></span></button>
            </div>
            <span class="ife-eyebrow" id="pf-filmstrip-sheet-count-label">Rows</span>
            <div class="ife-seg" style="--n:3"><i></i><button type="button" data-sheet-lanes="2" aria-pressed="false">2</button><button type="button" data-sheet-lanes="3" aria-pressed="false">3</button><button type="button" data-sheet-lanes="4" aria-pressed="false">4</button></div>
          </div>
        </div>
        ${ifeIconButton('pf-tb-info', 'info', 'Shortcuts')}
        <span class="ife-viewer-gap"></span>
        ${ifeIconButton('pf-tb-save', 'save', 'Save image')}
        ${ifeIconButton('pf-tb-save-all', 'saveAll', 'Save all')}
        <span class="ife-viewer-gap"></span>
        ${ifeIconButton('pf-tb-close', 'x', 'Close')}
      </div>
    </div>
    <div id="pf-slideshow-progress"></div>
    <div id="pf-lightbox-stage">
      <div id="pf-lightbox-loader" role="status" aria-label="Loading"><div class="pf-loader-themed"></div></div>
      <img id="pf-lightbox-img" src="" alt="Gallery image" tabindex="0" draggable="false" />
    </div>
    <div id="pf-lightbox-glider" role="group" aria-label="Filmstrip thumbnails"></div>
    <button type="button" id="pf-filmstrip-sheet-handle" aria-label="Contact sheet" aria-controls="pf-lightbox-glider" aria-pressed="false" hidden></button>
    <div id="pf-lightbox-filmstrip-preview" class="pf-filmstrip-preview" aria-hidden="true" hidden><img alt="" hidden><span></span></div>
    <div id="pf-lightbox-filmstrip-scrubber" hidden>
      <button type="button" class="ife-icon-btn sm" id="pf-filmstrip-scrubber-expand" aria-label="Back to thumbnails" data-ife-tip="Back to thumbnails" aria-controls="pf-lightbox-glider">${ifeIcon('filmstrip', 14)}</button>
      <div class="pf-filmstrip-scrubber-track">
        <div id="pf-filmstrip-loaded-ranges" aria-hidden="true"></div>
        <input id="pf-filmstrip-scrubber-range" type="range" min="1" max="1" value="1" aria-label="Album photo">
      </div>
      <span id="pf-filmstrip-scrubber-count"></span>
    </div>
    <div id="pf-filmstrip-scrubber-preview" class="pf-filmstrip-preview" aria-hidden="true" hidden><img alt="" hidden><span></span></div>
    <div id="pf-lightbox-counter">
      <span class="ife-counter-pos"><span id="pf-lightbox-current">1</span> / <span id="pf-lightbox-total">1</span></span>
      <button type="button" id="pf-lightbox-prev" aria-label="Previous">${ifeIcon('left')}</button>
      <button type="button" id="pf-lightbox-next" aria-label="Next">${ifeIcon('right')}</button>
      <span class="ife-counter-hint"><kbd class="ife-kbd">Space</kbd> Play</span>
      <span class="ife-counter-hint"><kbd class="ife-kbd">G</kbd> Grid</span>
      <span class="ife-counter-hint"><kbd class="ife-kbd">S</kbd> Save</span>
    </div>
    <div id="pf-lightbox-counter-pill"><span id="pf-pill-current">1</span> / <span id="pf-pill-total">1</span></div>
  `;
  document.body.appendChild(modal);
  applyLightboxFilmstripPosition(modal);
  applyLightboxFilmstripSize(modal);
  applyLightboxFilmstripSpotlight(modal);
  applyLightboxFilmstripVisibility(modal);
  applyLightboxFilmstripView(modal);

  // Pre-initialize sub-modals so they are 100% available and event-bound
  buildGridModalDOM();
  buildInfoModal();

  // Bind Buttons
  document.getElementById('pf-tb-close').addEventListener('click', closeNativeLightbox);
  document.getElementById('pf-tb-save-all').addEventListener('click', downloadAllImagesFromLightbox);
  document.getElementById('pf-tb-save').addEventListener('click', downloadCurrentPhoto);
  document.getElementById('pf-tb-zoom-in').addEventListener('click', zoomIn);
  document.getElementById('pf-tb-zoom-out').addEventListener('click', zoomOut);
  document.getElementById('pf-tb-original').addEventListener('click', toggleOriginalSize);
  document.getElementById('pf-tb-play').addEventListener('click', toggleSlideshow);
  document.getElementById('pf-tb-info').addEventListener('click', toggleInfoModal);
  document.getElementById('pf-tb-grid').addEventListener('click', toggleGridModal);
  bindSlideshowSpeedEvents();
  var filmstripControl = modal.querySelector('.pf-filmstrip-control');
  var filmstripMenu = document.getElementById('pf-filmstrip-menu');
  document.getElementById('pf-tb-filmstrip').addEventListener('click', function () {
    setFilmstripMenuOpen(filmstripMenu.hidden, true);
  });
  function expandFilmstrip() {
    setLightboxFilmstripView(modal, 'expanded');
    document.getElementById('pf-tb-filmstrip')?.focus();
    resetHudAutohide();
  }
  document.getElementById('pf-filmstrip-scrubber-expand').addEventListener('click', expandFilmstrip);
  setupLightboxFilmstripThumbnailSizing(modal.querySelector('#pf-lightbox-glider'));
  setupLightboxFilmstripPreview(modal);
  setupFilmstripScrubber(modal);
  setupLightboxContactSheet(modal);
  modal.querySelector('#pf-filmstrip-spotlight-toggle').addEventListener('click', function () {
    pfLightboxFilmstripSpotlight = !pfLightboxFilmstripSpotlight;
    GM_setValue('pfLightboxFilmstripSpotlight', pfLightboxFilmstripSpotlight);
    applyLightboxFilmstripSpotlight(modal);
    setFilmstripMenuOpen(false, true);
  });
  filmstripMenu.addEventListener('click', function (e) {
    var visibility = e.target.closest('button[data-filmstrip-visibility]')?.dataset.filmstripVisibility;
    if (visibility) {
      if (visibility !== pfLightboxFilmstripVisibility) {
        pfLightboxFilmstripVisibility = visibility;
        GM_setValue('pfLightboxFilmstripVisibility', visibility);
        applyLightboxFilmstripVisibility(modal);
      }
      setFilmstripMenuOpen(false, true);
      return;
    }
    var view = e.target.closest('button[data-filmstrip-view]');
    if (view) {
      // The row is a switch: press it again to get the thumbnails back.
      setLightboxFilmstripView(modal, pfLightboxFilmstripView === 'scrubber' ? 'expanded' : 'scrubber');
      setFilmstripMenuOpen(false, true);
      return;
    }
    var size = e.target.closest('button[data-filmstrip-size]')?.dataset.filmstripSize;
    if (size) {
      if (size !== pfLightboxFilmstripSize) {
        pfLightboxFilmstripSize = size;
        GM_setValue('pfLightboxFilmstripSize', size);
        applyLightboxFilmstripSize(modal);
      }
      if (pfLightboxFilmstripView === 'scrubber') setLightboxFilmstripView(modal, 'expanded');
      setFilmstripMenuOpen(false, true);
      return;
    }
    var option = e.target.closest('button[data-position]');
    if (!option) return;
    var position = option.dataset.position;
    if (position !== pfLightboxFilmstripPosition) {
      pfLightboxFilmstripPosition = position;
      GM_setValue('pfLightboxFilmstripPosition', position);
      applyLightboxFilmstripPosition(modal);
    }
    setFilmstripMenuOpen(false, true);
  });
  filmstripControl.addEventListener('focusout', function (e) {
    if (e.relatedTarget && !filmstripControl.contains(e.relatedTarget)) setFilmstripMenuOpen(false);
  });

  document.getElementById('pf-lightbox-prev').addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    lightboxPrev();
  });
  document.getElementById('pf-lightbox-next').addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    lightboxNext();
  });

  clearLightboxPhotoGesture = setupLightboxPhotoGestures(modal.querySelector('#pf-lightbox-img'));

  // Backdrop click to dismiss the menu, pause, or close.
  var stage = document.getElementById('pf-lightbox-stage');
  modal.addEventListener('click', function (e) {
    if (!filmstripMenu.hidden && !filmstripControl.contains(e.target)) {
      setFilmstripMenuOpen(false);
      resetHudAutohide();
    } else if (e.target === modal || e.target === stage) {
      if (isSlideshowPlaying) {
        stopSlideshow();
        showToast('Slideshow: Paused');
      } else {
        closeNativeLightbox();
      }
    }
  });

  // Mouse activity timer for HUD autohide (5.0s) — Arrow keys keep HUD hidden, pill handled in renderLightboxSlide
  modal.addEventListener('mousemove', function () {
    if (Date.now() - lastHudToggleTime < 400) return; // avoid mouse click jitter unhiding
    resetHudAutohide();
  });
  window.addEventListener('keydown', function (e) {
    if (document.querySelector('.pf-dl-review[open]')) return;
    if (!isLightboxOpen) return;
    var isArrowNav = e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown';
    if (isArrowNav) {
      // keep HUD hidden on arrow navigation; counter pill will flash from renderLightboxSlide
      return;
    }
    resetHudAutohide();
  });
}

function setFilmstripMenuOpen(open, restoreFocus) {
  var trigger = document.getElementById('pf-tb-filmstrip');
  var menu = document.getElementById('pf-filmstrip-menu');
  if (!trigger || !menu || menu.hidden === !open) return;
  menu.hidden = !open;
  trigger.setAttribute('aria-expanded', String(open));
  if (open) menu.querySelector('[aria-pressed="true"]')?.focus();
  else if (restoreFocus) trigger.focus();
  resetHudAutohide();
}

function isVerticalFilmstrip() {
  return pfLightboxFilmstripPosition === 'left' || pfLightboxFilmstripPosition === 'right';
}

function centerLightboxFilmstrip(glider, behavior, thumb) {
  if (!glider || glider.hidden) return;
  thumb = thumb || glider.querySelector('.pf-glider-item.active');
  if (!thumb) return;
  if (isVerticalFilmstrip()) {
    glider.scrollTo({ top: Math.max(0, thumb.offsetTop + (thumb.offsetHeight - glider.clientHeight) / 2), behavior: behavior });
  } else {
    glider.scrollTo({ left: Math.max(0, thumb.offsetLeft + (thumb.offsetWidth - glider.clientWidth) / 2), behavior: behavior });
  }
}

function applyLightboxFilmstripPosition(modal) {
  clearLightboxFilmstripPreview();
  modal.dataset.filmstripPosition = pfLightboxFilmstripPosition;
  modal.querySelectorAll('#pf-filmstrip-menu [data-position]').forEach(function (option) {
    option.setAttribute('aria-pressed', String(option.dataset.position === pfLightboxFilmstripPosition));
  });
  var glider = document.getElementById('pf-lightbox-glider');
  if (glider) {
    glider.scrollTo({ top: 0, left: 0 });
    centerLightboxFilmstrip(glider, 'auto');
  }
  document.getElementById('pf-filmstrip-scrubber-range')?.setAttribute('aria-orientation', isVerticalFilmstrip() ? 'vertical' : 'horizontal');
  applyLightboxContactSheet(modal);
}

function applyLightboxFilmstripSize(modal) {
  clearLightboxFilmstripPreview();
  modal.dataset.filmstripSize = pfLightboxFilmstripSize;
  modal.querySelectorAll('#pf-filmstrip-menu button[data-filmstrip-size]').forEach(function (option) {
    option.setAttribute('aria-pressed', String(option.dataset.filmstripSize === pfLightboxFilmstripSize));
  });
  centerLightboxFilmstrip(modal.querySelector('#pf-lightbox-glider'), 'auto');
}

function applyLightboxFilmstripVisibility(modal) {
  var previous = modal.dataset.filmstripVisibility;
  modal.dataset.filmstripVisibility = pfLightboxFilmstripVisibility;
  modal.querySelectorAll('#pf-filmstrip-menu button[data-filmstrip-visibility]').forEach(function (option) {
    option.setAttribute('aria-pressed', String(option.dataset.filmstripVisibility === pfLightboxFilmstripVisibility));
  });
  if (previous && (previous === 'hide' || pfLightboxFilmstripVisibility === 'hide')) applyLightboxFilmstripView(modal);
}

function applyLightboxFilmstripSpotlight(modal) {
  clearLightboxFilmstripPreview();
  modal.dataset.filmstripSpotlight = String(pfLightboxFilmstripSpotlight);
  modal.querySelector('#pf-filmstrip-spotlight-toggle').setAttribute('aria-pressed', String(pfLightboxFilmstripSpotlight));
  centerLightboxFilmstrip(modal.querySelector('#pf-lightbox-glider'), 'auto');
}

function applyLightboxContactSheet(modal) {
  var expanded = modal.dataset.filmstripView === 'expanded' && pfLightboxFilmstripVisibility !== 'hide';
  var sheet = String(expanded && pfLightboxContactSheet);
  var lanes = String(sheet === 'true' ? pfLightboxContactSheetLanes : 1);
  var changed = modal.style.getPropertyValue('--pf-sheet-lanes') !== lanes;
  var laneLabel = isVerticalFilmstrip() ? 'columns' : 'rows';
  var handle = modal.querySelector('#pf-filmstrip-sheet-handle');
  modal.dataset.filmstripSheet = sheet;
  modal.style.setProperty('--pf-sheet-lanes', lanes);
  handle.hidden = !expanded;
  handle.setAttribute('aria-pressed', sheet);
  handle.dataset.ifeTip = sheet === 'true' ? 'Close contact sheet' : 'Contact sheet';
  modal.querySelector('#pf-filmstrip-sheet-toggle').setAttribute('aria-pressed', sheet);
  modal.querySelector('#pf-filmstrip-sheet-count-label').textContent = isVerticalFilmstrip() ? 'Columns' : 'Rows';
  modal.querySelectorAll('button[data-sheet-lanes]').forEach(function (button) {
    button.setAttribute('aria-label', button.dataset.sheetLanes + ' ' + laneLabel);
    button.setAttribute('aria-pressed', String(Number(button.dataset.sheetLanes) === pfLightboxContactSheetLanes));
  });
  if (changed) {
    clearLightboxFilmstripPreview();
    centerLightboxFilmstrip(modal.querySelector('#pf-lightbox-glider'), 'auto');
  }
}

function setupLightboxContactSheet(modal) {
  var handle = modal.querySelector('#pf-filmstrip-sheet-handle');
  var drag = null;
  var ignoreDragClick = false;
  var pullThreshold = 18;
  var snapStep = 56;

  function setSheet(lanes) {
    if (lanes > 1) pfLightboxContactSheetLanes = lanes;
    pfLightboxContactSheet = lanes > 1;
    applyLightboxContactSheet(modal);
  }

  function saveSheet() {
    GM_setValue('pfLightboxContactSheet', pfLightboxContactSheet);
    GM_setValue('pfLightboxContactSheetLanes', pfLightboxContactSheetLanes);
  }

  function chooseSheetSize(lanes) {
    setSheet(lanes);
    if (pfLightboxFilmstripView === 'scrubber') {
      setLightboxFilmstripView(modal, 'expanded');
    }
    saveSheet();
    resetHudAutohide();
  }

  function toggleSheet() {
    var open = pfLightboxFilmstripView === 'expanded' && pfLightboxContactSheet;
    chooseSheetSize(open ? 1 : pfLightboxContactSheetLanes);
  }

  modal.querySelector('#pf-filmstrip-sheet-toggle').addEventListener('click', function () {
    toggleSheet();
    setFilmstripMenuOpen(false, true);
  });
  modal.querySelectorAll('button[data-sheet-lanes]').forEach(function (button) {
    button.addEventListener('click', function () {
      chooseSheetSize(Number(button.dataset.sheetLanes));
      setFilmstripMenuOpen(false, true);
    });
  });
  handle.addEventListener('click', function (event) {
    if (event.detail > 0 && ignoreDragClick) return;
    toggleSheet();
  });
  handle.addEventListener('pointerdown', function (event) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    handle.focus({ preventScroll: true });
    ignoreDragClick = false;
    drag = {
      id: event.pointerId,
      open: pfLightboxContactSheet,
      lanes: pfLightboxContactSheetLanes,
      vertical: isVerticalFilmstrip(),
      inwardSign: pfLightboxFilmstripPosition === 'left' || pfLightboxFilmstripPosition === 'top' ? 1 : -1,
      x: event.clientX,
      y: event.clientY,
    };
    handle.setPointerCapture(event.pointerId);
    handle.classList.add('is-dragging');
    clearLightboxFilmstripPreview();
    resetHudAutohide();
  });
  handle.addEventListener('pointermove', function (event) {
    if (!drag || event.pointerId !== drag.id) return;
    var distance = (drag.vertical ? event.clientX - drag.x : event.clientY - drag.y) * drag.inwardSign;
    var steps = Math.max(0, 1 + Math.floor((Math.abs(distance) - pullThreshold) / snapStep));
    if (steps) ignoreDragClick = true;
    var lanes = drag.open ? drag.lanes : 1;
    if (steps && distance > 0) lanes = Math.min(4, drag.lanes + steps - (drag.open ? 0 : 1));
    if (steps && distance < 0 && drag.open) lanes = Math.max(1, drag.lanes - steps);
    if (lanes === 1) pfLightboxContactSheetLanes = drag.lanes;
    if (lanes !== Number(modal.style.getPropertyValue('--pf-sheet-lanes'))) setSheet(lanes);
  });

  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (event.type !== 'pointerup') {
      pfLightboxContactSheetLanes = drag.lanes;
      setSheet(drag.open ? drag.lanes : 1);
    } else if (pfLightboxContactSheet !== drag.open || pfLightboxContactSheetLanes !== drag.lanes) {
      saveSheet();
    }
    handle.classList.remove('is-dragging');
    drag = null;
    if (isLightboxOpen) resetHudAutohide();
  }

  handle.addEventListener('pointerup', finishDrag);
  handle.addEventListener('pointercancel', finishDrag);
  handle.addEventListener('lostpointercapture', finishDrag);
}

function clearLightboxFilmstripPreview() {
  spotlightPreview?.hide();
}

function readFilmstripPreviewSources(item) {
  var gallerySource = item?.src || '';
  var source = item?.thumb || '';
  if (/\/images\/full\//i.test(source)) source = '';
  if (!source && /\/images\/(?:mini|thumb|grid)\//i.test(gallerySource)) source = gallerySource;
  var medium = /\/images\/grid\//i.test(gallerySource) ? gallerySource : upgradeThumbUrl(source);
  var thumbnail = /\/images\/grid\//i.test(source) ? '' : source;
  return {
    thumbnail: thumbnail,
    medium: medium === thumbnail ? '' : medium,
    original: /\/images\/full\//i.test(gallerySource) ? gallerySource : '',
  };
}

function createFilmstripPreview(modal, dock, preview, upgradeDelay, waitForSharp = false) {
  var image = preview.querySelector('img');
  var caption = preview.querySelector('span');
  var toolbar = modal.querySelector('#pf-lightbox-topbar');
  var anchor = dock;
  var selected = null;
  var upgradeTimer = null;

  function setImage(source) {
    var changed = image.getAttribute('src') !== source;
    if (waitForSharp && changed) preview.toggleAttribute('data-awaiting-sharp-preview', true);
    image.hidden = !source;
    if (!source) image.removeAttribute('src');
    else if (changed) image.src = source;
  }

  function hide() {
    clearTimeout(upgradeTimer);
    upgradeTimer = null;
    selected = null;
    preview.hidden = true;
    if (waitForSharp) setImage('');
  }

  function position() {
    if (preview.hidden) return;
    if (dock.hidden || !anchor.isConnected) {
      hide();
      return;
    }
    var viewport = modal.getBoundingClientRect();
    var dockBox = dock.getBoundingClientRect();
    var anchorBox = anchor.getBoundingClientRect();
    var gap = 8;
    var top = viewport.top + toolbar.offsetHeight + gap;
    var bottom = viewport.bottom - gap;
    var left = viewport.left + gap;
    var right = viewport.right - gap;

    if (anchorBox.right <= dockBox.left || anchorBox.left >= dockBox.right ||
        anchorBox.bottom <= dockBox.top || anchorBox.top >= dockBox.bottom) {
      hide();
      return;
    }
    switch (pfLightboxFilmstripPosition) {
      case 'top': top = dockBox.bottom + gap; break;
      case 'bottom': bottom = dockBox.top - gap; break;
      case 'left': left = dockBox.right + gap; break;
      case 'right': right = dockBox.left - gap; break;
    }
    if (right - left < 68 || bottom - top < 58) {
      hide();
      return;
    }

    var thumbnail = anchor.querySelector('img');
    var ratioSource = image.complete && image.naturalHeight ? image : thumbnail;
    var ratio = ratioSource?.naturalHeight ? ratioSource.naturalWidth / ratioSource.naturalHeight : 1;
    preview.style.setProperty('--pf-preview-image-ratio', String(ratio));
    preview.style.setProperty('--pf-preview-available-width', (right - left) + 'px');
    preview.style.setProperty('--pf-preview-available-height', (bottom - top) + 'px');
    var distanceX = anchorBox.left + (anchorBox.width - preview.offsetWidth) / 2;
    var distanceY = anchorBox.top + (anchorBox.height - preview.offsetHeight) / 2;
    if (pfLightboxFilmstripPosition === 'left') distanceX = left;
    if (pfLightboxFilmstripPosition === 'right') distanceX = right - preview.offsetWidth;
    if (pfLightboxFilmstripPosition === 'top') distanceY = top;
    if (pfLightboxFilmstripPosition === 'bottom') distanceY = bottom - preview.offsetHeight;
    preview.style.left = (Math.max(left, Math.min(distanceX, right - preview.offsetWidth)) - viewport.left) + 'px';
    preview.style.top = (Math.max(top, Math.min(distanceY, bottom - preview.offsetHeight)) - viewport.top) + 'px';
  }

  function upgradePreview() {
    if (!selected?.ready || preview.hidden || dock.hidden || !isLightboxOpen) return;
    var medium = unavailableFilmstripGridPreviews.has(selected.medium) ? '' : selected.medium;
    var original = selected.original === selected.failedOriginal ? '' : selected.original;
    // Use the gallery's original if the Grid rendition would have to be enlarged.
    var useOriginal = original && (!medium || selected.undersizedMedium === medium);
    var thumbnail = waitForSharp || selected.thumbnailFailed ? '' : selected.thumbnail;
    setImage(useOriginal ? original : medium || thumbnail);
  }

  function show(item, label, reference) {
    var sources = readFilmstripPreviewSources(item);
    anchor = reference || dock;
    var key = item ? getGalleryItemKey(item) : null;
    if (!selected || selected.label !== label || selected.key !== key) {
      clearTimeout(upgradeTimer);
      selected = { ...sources, label: label, key: key, ready: false, thumbnailFailed: false };
      setImage(waitForSharp ? '' : selected.thumbnail);
      upgradeTimer = setTimeout(function () {
        upgradeTimer = null;
        selected.ready = true;
        upgradePreview();
      }, upgradeDelay);
    } else {
      if (selected.thumbnail !== sources.thumbnail) {
        selected.thumbnailFailed = false;
        if (!waitForSharp && !selected.ready) setImage(sources.thumbnail);
      }
      Object.assign(selected, sources);
    }
    caption.textContent = label;
    preview.hidden = false;
    position();
    upgradePreview();
  }

  function checkImageQuality() {
    position();
    if (!selected?.ready || preview.hidden || !image.complete || !image.naturalWidth || image.currentSrc !== image.src) return;
    var tooSmall = image.naturalWidth < image.clientWidth || image.naturalHeight < image.clientHeight;
    if (waitForSharp) preview.toggleAttribute('data-awaiting-sharp-preview', tooSmall);
    if (tooSmall && image.getAttribute('src') === selected.medium) {
      selected.undersizedMedium = selected.medium;
      upgradePreview();
    }
  }
  image.addEventListener('load', checkImageQuality);
  image.addEventListener('error', function () {
    if (!selected || !image.complete || image.naturalWidth) return;
    var source = image.getAttribute('src');
    if (source === selected.medium) {
      unavailableFilmstripGridPreviews.add(source);
      upgradePreview();
    } else if (source === selected.original) {
      selected.failedOriginal = source;
      upgradePreview();
    } else if (source === selected.thumbnail) {
      selected.thumbnailFailed = true;
      setImage('');
    }
    position();
  });
  window.addEventListener('resize', waitForSharp ? checkImageQuality : position);
  return {
    show: show,
    hide: hide,
    position: position,
    refreshAnchoredPhoto: function (items) {
      if (!selected || !anchor.isConnected) return;
      var item = items[Number(anchor.dataset.index)];
      if (item && getGalleryItemKey(item) === selected.key) show(item, selected.label, anchor);
    },
  };
}

function setupLightboxFilmstripPreview(modal) {
  var glider = modal.querySelector('#pf-lightbox-glider');
  var preview = modal.querySelector('#pf-lightbox-filmstrip-preview');
  var previewedThumb = null;
  var previewFromPointer = false;
  spotlightPreview = createFilmstripPreview(modal, glider, preview, 400, true);

  function previewPhoto(thumb, fromPointer) {
    if (!pfLightboxFilmstripSpotlight || !isLightboxOpen || glider.hidden || thumb.classList.contains('active')) {
      clearLightboxFilmstripPreview();
      return;
    }
    var item = currentLightboxItems[Number(thumb.dataset.index)];
    if (!item) {
      clearLightboxFilmstripPreview();
      return;
    }
    previewedThumb = thumb;
    previewFromPointer = fromPointer;
    spotlightPreview.show(item, thumb.getAttribute('aria-label'), thumb);
  }

  function dismissPointerPreview() {
    if (!previewFromPointer || preview.hidden) return;
    clearLightboxFilmstripPreview();
    resetHudAutohide();
  }

  glider.addEventListener('pointermove', function (event) {
    if (event.pointerType === 'touch') return;
    var thumb = event.target.closest('.pf-glider-item');
    if (!thumb) dismissPointerPreview();
    else if (thumb !== previewedThumb || preview.hidden || !previewFromPointer) previewPhoto(thumb, true);
  });
  glider.addEventListener('pointerleave', dismissPointerPreview);
  glider.addEventListener('focusin', function (event) {
    var thumb = event.target.closest('.pf-glider-item');
    if (!thumb) return;
    glider.querySelector('.pf-glider-item[tabindex="0"]')?.setAttribute('tabindex', '-1');
    thumb.tabIndex = 0;
    resetHudAutohide();
    previewPhoto(thumb, false);
  });
  glider.addEventListener('focusout', function (event) {
    if (glider.contains(event.relatedTarget)) return;
    event.target.tabIndex = -1;
    glider.querySelector('.pf-glider-item.active')?.setAttribute('tabindex', '0');
    clearLightboxFilmstripPreview();
    if (!glider.hidden && isLightboxOpen) resetHudAutohide();
  });
  glider.addEventListener('keydown', function (event) {
    var thumb = event.target.closest('.pf-glider-item');
    if (!thumb) return;
    var vertical = isVerticalFilmstrip();
    var index = Number(thumb.dataset.index);
    var stride = modal.dataset.filmstripSheet === 'true' ? pfLightboxContactSheetLanes : 1;
    var lane = index % stride;
    var next;
    if (event.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) next = glider.children[index - stride];
    else if (event.key === (vertical ? 'ArrowDown' : 'ArrowRight')) next = glider.children[index + stride];
    else if (stride > 1 && event.key === (vertical ? 'ArrowLeft' : 'ArrowUp')) next = lane > 0 ? glider.children[index - 1] : null;
    else if (stride > 1 && event.key === (vertical ? 'ArrowRight' : 'ArrowDown')) next = lane < stride - 1 ? glider.children[index + 1] : null;
    else if (event.key === 'Home') next = glider.firstElementChild;
    else if (event.key === 'End') next = glider.lastElementChild;
    else return;
    event.preventDefault();
    event.stopPropagation();
    if (next) {
      centerLightboxFilmstrip(glider, 'auto', next);
      next.focus({ preventScroll: true });
    }
  });
  glider.addEventListener('click', function (event) {
    var thumb = event.target.closest('.pf-glider-item');
    if (!thumb) return;
    event.stopPropagation();
    renderLightboxSlide(Number(thumb.dataset.index));
    if (event.detail > 0) thumb.blur();
  });
  glider.addEventListener('scroll', spotlightPreview.position, { passive: true });
}

function applyLightboxFilmstripView(modal) {
  var glider = modal.querySelector('#pf-lightbox-glider');
  var scrubber = modal.querySelector('#pf-lightbox-filmstrip-scrubber');
  var view = pfLightboxFilmstripView;
  var hidden = pfLightboxFilmstripVisibility === 'hide';
  clearLightboxFilmstripPreview();
  modal.dataset.filmstripView = view;
  glider.hidden = hidden || view !== 'expanded';
  scrubber.hidden = hidden || view !== 'scrubber';
  applyLightboxContactSheet(modal);
  modal.querySelectorAll('#pf-filmstrip-menu [data-filmstrip-view]').forEach(function (button) {
    button.setAttribute('aria-pressed', String(view === button.dataset.filmstripView));
  });
  clearFilmstripScrubberPreview();

  if (!isLightboxOpen || hidden) return;
  if (view === 'expanded') {
    buildGliderThumbnails();
    centerLightboxFilmstrip(glider, 'auto');
  } else {
    activateLightboxFilmstripScrubber();
  }
}

function setLightboxFilmstripView(modal, view) {
  pfLightboxFilmstripView = view;
  GM_setValue('pfLightboxFilmstripView', view);
  applyLightboxFilmstripView(modal);
}

function readGalleryPhotoAtIndex(ctx, index) {
  var offset = Math.floor(index / 24) * 24;
  return ctx.pagesData[offset]?.[index - offset];
}

function updateLightboxFilmstripScrubber() {
  var scrubber = document.getElementById('pf-lightbox-filmstrip-scrubber');
  if (!scrubber || scrubber.hidden) return;

  var range = document.getElementById('pf-filmstrip-scrubber-range');
  var count = document.getElementById('pf-filmstrip-scrubber-count');
  var marks = document.getElementById('pf-filmstrip-loaded-ranges');
  var ctx = isActiveGalleryFetchContext(activeFetchContext) ? activeFetchContext : null;
  var ranges = [];
  var pages = ctx ? ctx.pagesData : { 0: currentLightboxItems };
  Object.keys(pages).map(Number).sort(function (a, b) { return a - b; }).forEach(function (offset) {
    var end = offset + pages[offset].length;
    if (end === offset) return;
    var last = ranges[ranges.length - 1];
    if (last && offset <= last[1]) last[1] = Math.max(last[1], end);
    else ranges.push([offset, end]);
  });

  var current = (ctx?.resultOffset || 0) + currentLightboxIndex + 1;
  var total = Math.max(1, current, ctx?.expectedCount || 0, ranges[ranges.length - 1]?.[1] || 0);
  var pending = Number.isInteger(ctx?.pendingFilmstripIndex) ? ctx.pendingFilmstripIndex + 1 : 0;
  range.max = String(total);
  if (!isFilmstripScrubbing) range.value = String(pending || current);
  var shownTotal = ctx && !ctx.expectedCount ? '…' : total;
  count.textContent = !isFilmstripScrubbing && pending ? 'Loading ' + pending + '…' : range.value + ' / ' + shownTotal;
  range.setAttribute('aria-valuetext', 'Photo ' + range.value + (shownTotal === '…' ? '' : ' of ' + shownTotal));
  if (isFilmstripScrubbing) {
    var index = Number(range.value) - 1;
    var item = ctx ? readGalleryPhotoAtIndex(ctx, index) : currentLightboxItems[index];
    scrubberPreview?.show(item, 'Photo ' + range.value);
  }

  var signature = total + ':' + JSON.stringify(ranges);
  if (marks.dataset.ranges === signature) return;
  marks.dataset.ranges = signature;
  marks.replaceChildren(...ranges.map(function (part) {
    var mark = document.createElement('span');
    mark.style.setProperty('--pf-loaded-start', (part[0] / total * 100) + '%');
    mark.style.setProperty('--pf-loaded-length', ((part[1] - part[0]) / total * 100) + '%');
    return mark;
  }));
}

function activateLightboxFilmstripScrubber() {
  if (pfLightboxFilmstripVisibility === 'hide') return;
  var ctx = activeFetchContext;
  if (isActiveGalleryFetchContext(ctx) && !ctx.blocked && !ctx.stopped) {
    ctx.loadScrubber = true;
    ctx.loadAround = true;
    if (ctx.isComplete && !ctx.totalVerified && !ctx.gridTotalChecked) {
      ctx.isComplete = false;
      isCurrentGalleryFullyLoaded = false;
    }
    fetchNextBatch(ctx);
  }
  updateLightboxFilmstripScrubber();
}

function jumpWithFilmstripScrubber(index) {
  if (isSlideshowPlaying) stopSlideshow();
  var ctx = activeFetchContext;
  if (!isActiveGalleryFetchContext(ctx)) {
    renderLightboxSlide(index);
    return;
  }

  if (index === ctx.resultOffset + currentLightboxIndex) {
    ctx.pendingFilmstripIndex = null;
    updateLightboxFilmstripScrubber();
    return;
  }
  if (readGalleryPhotoAtIndex(ctx, index)) {
    ctx.pendingFilmstripIndex = index;
    rebuildResultAndCheckDisplay(ctx);
    return;
  }
  if (ctx.isComplete || ctx.blocked || ctx.stopped) {
    showToast(ctx.blockReason || 'That photo could not be loaded.');
    updateLightboxFilmstripScrubber();
    return;
  }

  var offset = Math.floor(index / 24) * 24;
  var queued = ctx.offsetsQueue.indexOf(offset);
  if (queued >= 0) {
    ctx.offsetsQueue.splice(queued, 1);
    ctx.offsetsQueue.unshift(offset);
  } else if (!ctx.requestedOffsets.has(offset)) {
    ctx.requestedOffsets.add(offset);
    ctx.offsetsQueue.unshift(offset);
  }
  ctx.pendingFilmstripIndex = index;
  updateLightboxFilmstripScrubber();
  fetchNextBatch(ctx);
}

function clearFilmstripScrubberPreview() {
  isFilmstripScrubbing = false;
  scrubberPreview?.hide();
}

function setupFilmstripScrubber(modal) {
  var dock = modal.querySelector('#pf-lightbox-filmstrip-scrubber');
  var range = dock.querySelector('#pf-filmstrip-scrubber-range');
  var preview = modal.querySelector('#pf-filmstrip-scrubber-preview');
  scrubberPreview = createFilmstripPreview(modal, dock, preview, 180);

  function previewPhoto() {
    var ctx = activeFetchContext;
    if (!isFilmstripScrubbing && isActiveGalleryFetchContext(ctx)) ctx.pendingFilmstripIndex = null;
    isFilmstripScrubbing = true;
    updateLightboxFilmstripScrubber();
  }

  function stopPreview() {
    clearFilmstripScrubberPreview();
    updateLightboxFilmstripScrubber();
  }

  range.addEventListener('pointerdown', previewPhoto);
  range.addEventListener('input', previewPhoto);
  range.addEventListener('change', function () {
    var index = Number(range.value) - 1;
    clearFilmstripScrubberPreview();
    jumpWithFilmstripScrubber(index);
    resetHudAutohide();
  });
  range.addEventListener('pointerup', function () {
    setTimeout(function () {
      if (isFilmstripScrubbing) stopPreview();
    }, 0);
  });
  range.addEventListener('pointercancel', stopPreview);
  range.addEventListener('blur', stopPreview);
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
    imgEl.classList.remove('pf-slide-next-enter', 'pf-slide-prev-enter', 'pf-slide-fade-enter');
    imgEl.classList.add('ife-sharpen');
    dismissLoader();
  };
  fullImage.onerror = dismissLoader;
  fullImage.src = fullSrc;

  // Keep the preview usable if a remote full image stalls indefinitely.
  lightboxFullImageTimeout = setTimeout(dismissLoader, 12000);
}

var lastHudToggleTime = 0;

function toggleHudVisibility() {
  var modal = document.getElementById('pf-lightbox-modal');
  if (!modal) return;
  lastHudToggleTime = Date.now();
  if (modal.classList.contains('hide-hud')) {
    resetHudAutohide();
  } else {
    setFilmstripMenuOpen(false);
    clearLightboxFilmstripPreview();
    if (hudAutohideTimer) {
      clearTimeout(hudAutohideTimer);
      hudAutohideTimer = null;
    }
    modal.classList.add('hide-hud');
  }
}

function resetHudAutohide() {
  var modal = document.getElementById('pf-lightbox-modal');
  if (!modal) return;
  modal.classList.remove('hide-hud');
  // hide pill when full HUD is visible
  var pill = document.getElementById('pf-lightbox-counter-pill');
  if (pill) pill.classList.remove('show');
  if (pillHideTimer) {
    clearTimeout(pillHideTimer);
    pillHideTimer = null;
  }

  if (hudAutohideTimer) {
    clearTimeout(hudAutohideTimer);
  }
  hudAutohideTimer = setTimeout(function () {
    if (isLightboxOpen && !isFilmstripScrubbing && !modal.querySelector(
      '.ife-viewer-tools:hover, #pf-lightbox-counter:hover, #pf-lightbox-glider:hover, #pf-tb-filmstrip[aria-expanded="true"], #pf-tb-filmstrip:focus-visible, #pf-lightbox-filmstrip-scrubber :focus-visible, #pf-filmstrip-sheet-handle:is(:focus-visible, .is-dragging), .pf-glider-item:focus-visible, #pf-lightbox-filmstrip-preview:not([hidden])',
    )) {
      modal.classList.add('hide-hud');
    }
  }, 2600);
}

function updateCounterPill() {
  var pillCurr = document.getElementById('pf-pill-current');
  var pillTotal = document.getElementById('pf-pill-total');
  if (pillCurr) pillCurr.textContent = ((activeFetchContext && activeFetchContext.resultOffset) || 0) + currentLightboxIndex + 1;
  var displayTotal = (activeFetchContext && activeFetchContext.expectedCount > (currentLightboxItems ? currentLightboxItems.length : 0))
    ? activeFetchContext.expectedCount
    : (currentLightboxItems ? currentLightboxItems.length : 1);
  if (pillTotal) pillTotal.textContent = displayTotal;
}

function flashCounterPill() {
  var modal = document.getElementById('pf-lightbox-modal');
  if (!modal || !modal.classList.contains('hide-hud')) return;
  updateCounterPill();
  var pill = document.getElementById('pf-lightbox-counter-pill');
  if (!pill) return;
  pill.classList.add('show');
  if (pillHideTimer) clearTimeout(pillHideTimer);
  pillHideTimer = setTimeout(function () {
    pill.classList.remove('show');
  }, 1200);
}

function openNativeLightbox(items, startIndex) {
  hideOverlay();
  if (!items || items.length === 0) return;

  buildNativeLightboxDOM();
  currentLightboxItems = items;
  currentLightboxIndex = startIndex || 0;
  isLightboxOpen = true;
  isOriginalSize = false;

  // Sync global mock object so existing grid / batch download logic reads items seamlessly
  var galEl = document.getElementById('fap-gal');
  if (galEl) {
    galEl.setAttribute('lg-uid', 'native');
  }
  window.lgData = window.lgData || {};
  window.lgData['native'] = {
    items: currentLightboxItems,
    index: currentLightboxIndex,
    slide: function (idx) {
      renderLightboxSlide(idx);
    },
    destroy: function () {
      closeNativeLightbox();
    },
  };

  var modal = document.getElementById('pf-lightbox-modal');
  if (modal) {
    modal.classList.add('open');
  }

  buildGliderThumbnails();
  renderLightboxSlide(currentLightboxIndex);
  if (pfLightboxFilmstripView === 'scrubber') activateLightboxFilmstripScrubber();
  resetHudAutohide();
}

function showGallery(items, startIndex) {
  openNativeLightbox(items, startIndex);
}

function setupLightboxFilmstripThumbnailSizing(glider) {
  var pendingRatios = new Map();
  var frame = 0;

  function applyRatios() {
    frame = 0;
    var focused = document.activeElement;
    var anchor = glider.contains(focused) ? focused : glider.querySelector('.pf-glider-item.active');
    var vertical = isVerticalFilmstrip();
    var offset = vertical ? 'offsetTop' : 'offsetLeft';
    var size = vertical ? 'offsetHeight' : 'offsetWidth';
    var scroll = vertical ? 'scrollTop' : 'scrollLeft';
    var extent = vertical ? glider.clientHeight : glider.clientWidth;
    var previousScroll = glider[scroll];
    var anchorVisible = anchor && extent > 0 && anchor[offset] < previousScroll + extent &&
      anchor[offset] + anchor[size] > previousScroll;
    var previousCenter = anchorVisible ? anchor[offset] + anchor[size] / 2 : 0;

    pendingRatios.forEach(function (ratio, thumb) {
      if (thumb.parentElement === glider) thumb.style.setProperty('--pf-glider-image-ratio', ratio);
    });
    pendingRatios.clear();
    if (anchorVisible) glider[scroll] = previousScroll + anchor[offset] + anchor[size] / 2 - previousCenter;
  }

  glider.addEventListener('load', function (event) {
    var image = event.target;
    if (!image.matches('.pf-glider-item > img') || !image.naturalWidth || !image.naturalHeight) return;
    var thumb = image.parentElement;
    var ratio = String(image.naturalWidth / image.naturalHeight);
    pendingRatios.set(thumb, ratio);
    if (!frame) frame = requestAnimationFrame(applyRatios);
  }, true);
}

function buildGliderThumbnails(firstNewIndex) {
  var glider = document.getElementById('pf-lightbox-glider');
  if (!glider || glider.hidden) return;
  var start = firstNewIndex || 0;
  var previousThumb = start ? null : glider.querySelector('.pf-glider-item.active');
  var vertical = isVerticalFilmstrip();
  var offsetProperty = vertical ? 'offsetTop' : 'offsetLeft';
  var scrollProperty = vertical ? 'scrollTop' : 'scrollLeft';
  var previousOffset = previousThumb ? previousThumb[offsetProperty] : 0;
  var previousScroll = glider[scrollProperty];
  var focusedKey;
  var replacement;
  if (!start) {
    if (glider.contains(document.activeElement)) focusedKey = document.activeElement.dataset.photoKey;
    clearLightboxFilmstripPreview();
    glider.replaceChildren();
  }
  var albumOffset = activeFetchContext?.resultOffset || 0;
  var fragment = document.createDocumentFragment();

  for (var i = start; i < currentLightboxItems.length; i++) {
    var item = currentLightboxItems[i];
    var active = i === currentLightboxIndex;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'pf-glider-item' + (active ? ' active' : '');
    button.dataset.index = String(i);
    button.dataset.photoKey = getGalleryItemKey(item);
    button.setAttribute('aria-label', 'Photo ' + (albumOffset + i + 1));
    if (active) button.setAttribute('aria-current', 'true');
    button.tabIndex = active ? 0 : -1;
    if (focusedKey && button.dataset.photoKey === focusedKey) replacement = button;

    var thumbImg = document.createElement('img');
    thumbImg.loading = 'lazy';
    thumbImg.alt = '';
    thumbImg.src = item.thumb || item.src;
    button.appendChild(thumbImg);
    fragment.appendChild(button);
  }
  glider.appendChild(fragment);
  if (previousThumb) {
    var currentThumb = glider.querySelector('.pf-glider-item.active');
    if (currentThumb) glider[scrollProperty] = previousScroll + currentThumb[offsetProperty] - previousOffset;
  }
  if (replacement) replacement.focus({ preventScroll: true });
}

function renderLightboxSlide(index, transitionType) {
  if (!currentLightboxItems || currentLightboxItems.length === 0) return;
  clearLightboxFilmstripPreview();
  if (isActiveGalleryFetchContext(activeFetchContext)) activeFetchContext.pendingFilmstripIndex = null;
  clearLightboxFullImageUpgrade();
  var slideRequestId = ++lightboxSlideRequestId;
  if (lightboxLoaderDebounceTimer) {
    clearTimeout(lightboxLoaderDebounceTimer);
    lightboxLoaderDebounceTimer = null;
  }
  if (index < 0) index = 0;
  if (index >= currentLightboxItems.length) index = currentLightboxItems.length - 1;

  currentLightboxIndex = index;
  if (window.lgData && window.lgData['native']) {
    window.lgData['native'].index = index;
    window.lgData['native'].items = currentLightboxItems;
  }

  var item = currentLightboxItems[index];
  var imgEl = document.getElementById('pf-lightbox-img');
  var loaderEl = document.getElementById('pf-lightbox-loader');

  if (imgEl) {
    var imageWasShown = false;
    var transitionClass = 'pf-slide-fade-enter';
    if (transitionType === 'next') transitionClass = 'pf-slide-next-enter';
    else if (transitionType === 'prev') transitionClass = 'pf-slide-prev-enter';
    else if (transitionType === 'slideshow') transitionClass = 'pf-slide-fade-enter';

    if (loaderEl) {
      loaderEl.classList.remove('visible');
      loaderEl.classList.add('active');
    }
    imgEl.classList.remove('ife-sharpen');
    imgEl.style.opacity = '0';

    lightboxLoaderDebounceTimer = setTimeout(function () {
      if (slideRequestId === lightboxSlideRequestId && loaderEl && loaderEl.classList.contains('active')) {
        loaderEl.classList.add('visible');
      }
    }, 300);

    imgEl.onload = function () {
      if (slideRequestId !== lightboxSlideRequestId || !isLightboxOpen) return;
      clearTimeout(lightboxLoaderDebounceTimer);
      lightboxLoaderDebounceTimer = null;
      loaderEl?.classList.remove('active', 'visible');
      sizeLightboxPhoto(imgEl, item);
      imgEl.style.opacity = '1';
      if (!imageWasShown) {
        imgEl.classList.remove('pf-slide-next-enter', 'pf-slide-prev-enter', 'pf-slide-fade-enter');
        void imgEl.offsetWidth; // Animate the first visible image, not the full-size upgrade.
        imgEl.classList.add(transitionClass);
        imageWasShown = true;
      }
    };
    imgEl.onerror = function () {
      if (slideRequestId !== lightboxSlideRequestId || !isLightboxOpen) return;
      // A failed preview must not cancel the independently loading original.
      if (lightboxFullImageLoading) return;
      clearTimeout(lightboxLoaderDebounceTimer);
      lightboxLoaderDebounceTimer = null;
      if (item && item.thumb && this.src !== item.thumb) {
        this.src = item.thumb;
        return;
      }
      if (loaderEl) {
        loaderEl.classList.remove('active');
        loaderEl.classList.remove('visible');
      }
      imgEl.style.opacity = '1';
      imgEl.classList.remove('pf-slide-next-enter', 'pf-slide-prev-enter', 'pf-slide-fade-enter');
      void imgEl.offsetWidth;
      imgEl.classList.add(transitionClass);
    };

    var originalIsCached = preloadedImages[item.src] === true;
    imgEl.src = originalIsCached ? item.src : (item.thumb || item.src);
    if (item.src && item.src !== imgEl.src && item.src !== item.thumb) {
      upgradeLightboxToFullImage(imgEl, item.src);
    }
    setLightboxOriginalSize(imgEl, false);
    resetLightboxPhotoZoom(imgEl);
  }

  // Update Title & Counter
  var titleEl = document.getElementById('pf-lightbox-title');
  if (titleEl) {
    var galleryUrl = '';
    galleryUrl = currentGalleryPageUrl;
    if (!galleryUrl) {
      var pagePath = window.location.pathname;
      if (pagePath.match(/\/gallery\/\d+/) || pagePath.match(/\/pictures\/\d+/)) {
        galleryUrl = pagePath;
      }
    }
    if (galleryUrl && !galleryUrl.startsWith('http')) {
      galleryUrl = 'https://www.imagefap.com' + galleryUrl;
    }
    var title = currentGalleryTitle || 'Gallery';
    if (galleryUrl) {
      var titleLink = document.createElement('a');
      titleLink.href = galleryUrl;
      titleLink.target = '_blank';
      titleLink.textContent = title;
      titleLink.dataset.ifeTip = 'Open gallery page';
      titleEl.replaceChildren(titleLink);
    } else {
      titleEl.textContent = title;
    }
  }
  var currEl = document.getElementById('pf-lightbox-current');
  if (currEl) currEl.textContent = ((activeFetchContext && activeFetchContext.resultOffset) || 0) + index + 1;
  updateLightboxGalleryTotal();
  updateCounterPill();
  // Show counter pill on every slide when HUD+Glider are hidden (not just slideshow)
  var _m = document.getElementById('pf-lightbox-modal');
  if (_m && _m.classList.contains('hide-hud')) {
    flashCounterPill();
  }

  // Keep the active thumbnail in view on the current scroll axis.
  var glider = document.getElementById('pf-lightbox-glider');
  if (glider && !glider.hidden) {
    var previousThumb = glider.querySelector('.pf-glider-item.active');
    var currentThumb = glider.querySelector('.pf-glider-item[data-index="' + index + '"]');
    if (previousThumb !== currentThumb) {
      previousThumb?.classList.remove('active');
      previousThumb?.removeAttribute('aria-current');
      currentThumb?.classList.add('active');
      currentThumb?.setAttribute('aria-current', 'true');
    }
    if (!glider.contains(document.activeElement)) {
      glider.querySelector('.pf-glider-item[tabindex="0"]')?.setAttribute('tabindex', '-1');
      currentThumb?.setAttribute('tabindex', '0');
    }
    centerLightboxFilmstrip(glider, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', currentThumb);
  }
  updateLightboxFilmstripScrubber();

  // Preload upcoming 5 images in background
  queuePreloadImages(currentLightboxItems, index + 1, 5);

  // Ask for one additional same-gallery page only near the loaded edge.
  checkAndFetchAhead(index);
  updateLightboxNavigationAvailability();
}

function lightboxNext() {
  if (currentLightboxIndex < currentLightboxItems.length - 1) {
    renderLightboxSlide(currentLightboxIndex + 1, 'next');
  } else {
    var ctx = activeFetchContext;
    if (canFetchLaterLightboxBatch(ctx)) {
      showToast('Loading more images...');
      checkAndFetchAhead(currentLightboxIndex);
    } else {
      updateLightboxNavigationAvailability();
      var message = 'End of this gallery.';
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
  var canLoadMore = canFetchLaterLightboxBatch(ctx);

  if (prevBtn) prevBtn.disabled = !hasPrevious && !canFetchEarlierLightboxBatch(ctx);
  if (nextBtn) nextBtn.disabled = !hasLoadedNext && !canLoadMore;
}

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

function updateSpeedButtonStates() {
  var buttons = document.querySelectorAll('.pf-speed-btn');
  buttons.forEach(function (btn) {
    var spd = parseInt(btn.getAttribute('data-speed'), 10);
    btn.setAttribute('aria-pressed', String(spd === pfSlideshowSpeed));
  });
}

// One setter for the palette and the viewer, so both show the same values.
function setViewerSetting(key, value) {
  if (key === 'pfSlideshowSpeed') pfSlideshowSpeed = value;
  if (key === 'pfLightboxFilmstripView') pfLightboxFilmstripView = value;
  if (key === 'pfLightboxFilmstripVisibility') pfLightboxFilmstripVisibility = value;
  if (key === 'pfLightboxFilmstripPosition') pfLightboxFilmstripPosition = value;
  if (key === 'pfLightboxFilmstripSize') pfLightboxFilmstripSize = value;
  GM_setValue(key, value);
  updateSpeedButtonStates();
  if (key === 'pfSlideshowSpeed' && isSlideshowPlaying) startSlideshow();
  var modal = document.getElementById('pf-lightbox-modal');
  if (!modal) return;
  applyLightboxFilmstripVisibility(modal);
  applyLightboxFilmstripPosition(modal);
  applyLightboxFilmstripSize(modal);
  applyLightboxFilmstripView(modal);
}

function setSlideshowSpeed(seconds) {
  pfSlideshowSpeed = seconds;
  GM_setValue('pfSlideshowSpeed', seconds);
  updateSpeedButtonStates();
  showToast('Slideshow speed set to ' + seconds + 's');
  if (isSlideshowPlaying) {
    startSlideshow();
  }
}

function bindSlideshowSpeedEvents() {
  updateSpeedButtonStates();
  var buttons = document.querySelectorAll('.pf-speed-btn');
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var speed = parseInt(this.getAttribute('data-speed'), 10) || 3;
      setSlideshowSpeed(speed);
    });
  });
}

function resetProgressBar() {
  var bar = document.getElementById('pf-slideshow-progress');
  if (!bar) return;
  bar.style.transition = 'none';
  bar.style.width = '0%';
  bar.classList.remove('active');
}

function startProgressBar() {
  var bar = document.getElementById('pf-slideshow-progress');
  if (!bar) return;
  bar.style.transition = 'none';
  bar.style.width = '0%';
  bar.classList.add('active');
  void bar.offsetWidth;
  bar.style.transition = 'width ' + pfSlideshowSpeed + 's linear';
  bar.style.width = '100%';
}

function startSlideshow() {
  isSlideshowPlaying = true;
  var playBtn = document.getElementById('pf-tb-play');
  if (playBtn) {
    setIfeButton(playBtn, 'Pause slideshow', 'pause');
    playBtn.classList.add('on');
  }
  if (slideshowTimer) clearInterval(slideshowTimer);
  startProgressBar();
  slideshowTimer = setInterval(function () {
    advanceSlideshow();
    startProgressBar();
  }, pfSlideshowSpeed * 1000);
}

function stopSlideshow() {
  isSlideshowPlaying = false;
  var playBtn = document.getElementById('pf-tb-play');
  if (playBtn) {
    setIfeButton(playBtn, 'Play slideshow', 'play');
    playBtn.classList.remove('on');
  }
  if (slideshowTimer) {
    clearInterval(slideshowTimer);
    slideshowTimer = null;
  }
  resetProgressBar();
}

function toggleSlideshow() {
  if (isSlideshowPlaying) {
    stopSlideshow();
    showToast('Slideshow: Paused');
  } else {
    startSlideshow();
    showToast('Slideshow: Playing (' + pfSlideshowSpeed + 's)');
  }
}

function toggleCustomAutoplay() {
  toggleSlideshow();
}
function stopCustomAutoplay() {
  stopSlideshow();
}

function closeNativeLightbox() {
  setFilmstripMenuOpen(false);
  clearLightboxFilmstripPreview();
  clearFilmstripScrubberPreview();
  clearLightboxPhotoGesture?.();
  stopSlideshow();
  clearLightboxFullImageUpgrade();
  lightboxSlideRequestId++;
  if (lightboxLoaderDebounceTimer) {
    clearTimeout(lightboxLoaderDebounceTimer);
    lightboxLoaderDebounceTimer = null;
  }
  cancelGalleryFetchContext(activeFetchContext);
  closeGridModal();
  var infoModal = document.getElementById('pf-info-modal');
  if (infoModal) infoModal.classList.remove('open');

  var imgEl = document.getElementById('pf-lightbox-img');
  if (imgEl) {
    imgEl.onload = null;
    imgEl.onerror = null;
    imgEl.style.opacity = '0';
    imgEl.src = '';
  }

  var modal = document.getElementById('pf-lightbox-modal');
  if (modal) {
    modal.classList.remove('open');
    modal.classList.remove('hide-hud');
  }
  var pill = document.getElementById('pf-lightbox-counter-pill');
  if (pill) pill.classList.remove('show');
  if (pillHideTimer) {
    clearTimeout(pillHideTimer);
    pillHideTimer = null;
  }
  if (hudAutohideTimer) {
    clearTimeout(hudAutohideTimer);
    hudAutohideTimer = null;
  }
  isLightboxOpen = false;
}

function setupLightboxPhotoGestures(photo) {
  var stage = photo.parentElement;
  var touches = new Map();
  var previousPinch = null;
  var webkitScale = null;
  var skipTouchClick = false;

  function readPinch() {
    if (touches.size !== 2) return null;
    var [first, second] = touches.values();
    return {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
      distance: Math.hypot(first.x - second.x, first.y - second.y),
    };
  }

  photo.addEventListener('pointerdown', function (event) {
    if (event.pointerType !== 'touch' || !isLightboxOpen || !photo.naturalWidth) return;
    if (!touches.size) skipTouchClick = false;
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touches.size > 1) skipTouchClick = true;
    previousPinch = readPinch();
  });
  photo.addEventListener('pointermove', function (event) {
    if (!touches.has(event.pointerId)) return;
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    var pinch = readPinch();
    if (previousPinch?.distance && pinch?.distance) {
      setLightboxPhotoZoom(photo, currentZoomLevel * pinch.distance / previousPinch.distance, pinch, previousPinch);
    }
    previousPinch = pinch;
  });
  function finishTouch(event) {
    if (touches.delete(event.pointerId)) previousPinch = readPinch();
  }
  photo.addEventListener('pointerup', finishTouch);
  photo.addEventListener('pointercancel', finishTouch);
  photo.addEventListener('lostpointercapture', finishTouch);

  function isPhotoGestureTarget(event) {
    // Keyboard focus can also route a pinch over the empty part of the stage.
    return isLightboxOpen && photo.naturalWidth &&
      (event.target === photo || (event.target === stage && document.activeElement === photo));
  }

  stage.addEventListener('wheel', function (event) {
    if (!event.deltaY || !event.cancelable || !isPhotoGestureTarget(event)) return;
    var delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
    if (event.ctrlKey) {
      event.preventDefault();
      if (webkitScale !== null || previousPinch) return;
      setLightboxPhotoZoom(photo, currentZoomLevel * Math.exp(-delta / 100), { x: event.clientX, y: event.clientY });
      return;
    }

    if (event.shiftKey || event.altKey || event.metaKey || currentZoomLevel <= 1 || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    var panLimit = (photo.offsetHeight * currentZoomLevel - stage.clientHeight) / 2;
    if (panLimit <= 0) return;
    event.preventDefault();
    lightboxZoomY = Math.max(-panLimit, Math.min(panLimit, lightboxZoomY - delta));
    photo.classList.add('is-gesture-zooming');
    applyLightboxPhotoTransform(photo);
  }, { passive: false });

  // Safari trackpads can deliver GestureEvents instead of Ctrl+wheel.
  stage.addEventListener('gesturestart', function (event) {
    if (!isPhotoGestureTarget(event)) return;
    event.preventDefault();
    if (!touches.size) webkitScale = event.scale > 0 && Number.isFinite(event.scale) ? event.scale : 1;
  }, { passive: false });
  stage.addEventListener('gesturechange', function (event) {
    if (webkitScale === null && !previousPinch) return;
    event.preventDefault();
    if (webkitScale === null || event.scale <= 0 || !Number.isFinite(event.scale)) return;
    var point = { x: event.clientX, y: event.clientY };
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      var bounds = photo.getBoundingClientRect();
      point = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    }
    setLightboxPhotoZoom(photo, currentZoomLevel * event.scale / webkitScale, point);
    webkitScale = event.scale;
  }, { passive: false });
  stage.addEventListener('gestureend', function () { webkitScale = null; });

  photo.addEventListener('click', function (event) {
    event.preventDefault();
    event.stopPropagation();
    if (skipTouchClick && (event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents)) return;
    toggleHudVisibility();
  });

  return function () {
    touches.clear();
    previousPinch = null;
    webkitScale = null;
    skipTouchClick = false;
  };
}

function setLightboxPhotoZoom(photo, level, point, previousPoint) {
  photo.classList.toggle('is-gesture-zooming', Boolean(point));
  photo.classList.remove('pf-slide-next-enter', 'pf-slide-prev-enter', 'pf-slide-fade-enter');
  var zoom = Math.min(3.5, Math.max(0.6, level));
  if (zoom <= 1) {
    lightboxZoomX = 0;
    lightboxZoomY = 0;
  } else if (point) {
    previousPoint = previousPoint || point;
    var stage = photo.parentElement.getBoundingClientRect();
    var factor = 1 - zoom / currentZoomLevel;
    lightboxZoomX += (previousPoint.x - stage.left - stage.width / 2 - lightboxZoomX) * factor + point.x - previousPoint.x;
    lightboxZoomY += (previousPoint.y - stage.top - stage.height / 2 - lightboxZoomY) * factor + point.y - previousPoint.y;
  }
  if (zoom > 1) {
    var maxX = Math.abs(photo.offsetWidth * zoom - photo.parentElement.clientWidth) / 2;
    var maxY = Math.abs(photo.offsetHeight * zoom - photo.parentElement.clientHeight) / 2;
    lightboxZoomX = Math.max(-maxX, Math.min(maxX, lightboxZoomX));
    lightboxZoomY = Math.max(-maxY, Math.min(maxY, lightboxZoomY));
  }
  currentZoomLevel = zoom;
  applyLightboxPhotoTransform(photo);
}

function applyLightboxPhotoTransform(photo) {
  photo.style.transform = 'translate(' + lightboxZoomX + 'px, ' + lightboxZoomY + 'px) scale(' + currentZoomLevel + ')';
}

function resetLightboxPhotoZoom(photo) {
  clearLightboxPhotoGesture?.();
  currentZoomLevel = 1.0;
  lightboxZoomX = 0;
  lightboxZoomY = 0;
  photo.classList.remove('is-gesture-zooming');
  photo.style.transform = 'scale(1)';
}

function changeLightboxPhotoZoom(step) {
  var imgEl = document.getElementById('pf-lightbox-img');
  if (!imgEl) return;
  setLightboxPhotoZoom(imgEl, currentZoomLevel + step);
  showToast('Zoom: ' + Math.round(currentZoomLevel * 100) + '%');
}

function zoomIn() {
  changeLightboxPhotoZoom(0.3);
}

function zoomOut() {
  changeLightboxPhotoZoom(-0.3);
}

function toggleOriginalSize() {
  var imgEl = document.getElementById('pf-lightbox-img');
  if (!imgEl) return;
  setLightboxOriginalSize(imgEl, !isOriginalSize);
  resetLightboxPhotoZoom(imgEl);
}

function setLightboxOriginalSize(imgEl, on) {
  isOriginalSize = on;
  imgEl.classList.toggle('pf-original-size', on);
  document.getElementById('pf-tb-original')?.classList.toggle('on', on);
}

// The thumbnail fills the same box as the full image, so nothing jumps when the full one arrives.
function sizeLightboxPhoto(imgEl, item) {
  var isThumbnail = item && item.src !== item.thumb && imgEl.getAttribute('src') === item.thumb;
  imgEl.style.setProperty('--ife-photo-ratio', String(imgEl.naturalWidth / imgEl.naturalHeight || 1));
  imgEl.style.setProperty('--ife-photo-width', isThumbnail ? '100cqw' : imgEl.naturalWidth + 'px');
}

async function downloadCurrentPhoto() {
  var item = currentLightboxItems[currentLightboxIndex];
  if (!item?.src) return;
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

function downloadAllImagesFromLightbox() {
  if (!isLightboxOpen || !currentLightboxItems.length) return;
  var batch = createDownloadBatch(true);
  var ctx = batch.context;
  if (!ctx || (ctx.isComplete && ctx.totalVerified)) {
    var items = ctx ? ctx.result : currentLightboxItems;
    batch.jobs = items.map(function (item, index) { return createPhotoDownloadJob(batch, item, index); });
    batch.targets = batch.jobs.map(function (job) { return job.target; });
    batch.context = null;
  }
  enqueueDownloadBatch(batch);
}

function updateLightboxGalleryTotal() {
  var ctx = isActiveGalleryFetchContext(activeFetchContext) ? activeFetchContext : null;
  var total = Math.max(ctx?.expectedCount || 0, currentLightboxItems?.length || 0);
  var counter = document.getElementById('pf-lightbox-total');
  var downloadButton = document.getElementById('pf-tb-save-all');
  if (counter) counter.textContent = total;
  if (downloadButton) {
    var known = total > 0 && (!ctx || ctx.totalVerified || ctx.isComplete);
    var action = activeBatchDownload || pendingDownloadBatches.length ? 'Add to queue: ' : 'Save ';
    setIfeButton(downloadButton, action + 'all' + (known ? ' ' + total.toLocaleString() : ''));
  }
}

function updateActiveGalleryItems(items, jumpIndex) {
  var previousItems = currentLightboxItems;
  var previousActiveItem = previousItems[currentLightboxIndex];
  var isJump = Number.isInteger(jumpIndex) && jumpIndex >= 0;
  var orderChanged = previousItems.length > items.length || previousItems.some(function (item, index) {
    return getGalleryItemKey(item) !== getGalleryItemKey(items[index]);
  });

  currentLightboxItems = items;
  if (window.lgData && window.lgData['native']) {
    window.lgData['native'].items = items;
  }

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
        if (window.lgData && window.lgData['native']) {
          window.lgData['native'].index = k;
        }
        var currEl = document.getElementById('pf-lightbox-current');
        if (currEl) currEl.textContent = ((activeFetchContext && activeFetchContext.resultOffset) || 0) + k + 1;
        updateCounterPill();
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
      spotlightPreview?.refreshAnchoredPhoto(items);
      updateLightboxFilmstripScrubber();
    }
  }

  if (isGridOpen) {
    renderGridMasonry(orderChanged);
    updateGridDownloadBar();
    updateSelectButtonsLabels();
    updateGridProgress();
  } else if (orderChanged) {
    var gridMasonry = document.getElementById('pf-grid-masonry');
    if (gridMasonry) gridMasonry.querySelectorAll('.pf-grid-card').forEach(function (card) { card.remove(); });
  }
  var gridTitle = document.getElementById('pf-grid-title');
  if (gridTitle && currentGalleryTitle) {
    gridTitle.textContent = currentGalleryTitle;
  }
  updateLightboxNavigationAvailability();
}

