// ===================== [FILMSTRIP] =====================
// Thumbnails or a slider over the photo. It comes and goes with the counter bar.
var isFilmstripScrubbing = false;

function isVerticalFilmstrip() {
  return pfLightboxFilmstripPosition === 'left' || pfLightboxFilmstripPosition === 'right';
}

function centerLightboxFilmstrip(strip, behavior, thumb) {
  thumb = thumb || strip.querySelector('.pf-glider-item.active');
  if (!thumb || strip.hidden) return;
  if (isVerticalFilmstrip()) strip.scrollTo({ top: thumb.offsetTop + (thumb.offsetHeight - strip.clientHeight) / 2, behavior: behavior });
  else strip.scrollTo({ left: thumb.offsetLeft + (thumb.offsetWidth - strip.clientWidth) / 2, behavior: behavior });
}

// Shows the strip that the settings ask for.
function showFilmstrip(modal) {
  var strip = modal.querySelector('#pf-lightbox-glider');
  var slider = modal.querySelector('#pf-lightbox-filmstrip-scrubber');
  var isHidden = pfLightboxFilmstripVisibility === 'hide';
  hideFilmstripPeek();
  isFilmstripScrubbing = false;
  strip.hidden = isHidden || pfLightboxFilmstripView !== 'expanded';
  slider.hidden = isHidden || pfLightboxFilmstripView !== 'scrubber';
  slider.querySelector('input').setAttribute('aria-orientation', isVerticalFilmstrip() ? 'vertical' : 'horizontal');
  if (!isLightboxOpen) return;
  if (!strip.hidden) {
    buildGliderThumbnails();
    centerLightboxFilmstrip(strip, 'auto');
  }
  if (!slider.hidden) activateLightboxFilmstripScrubber();
}

function markFilmstripPhoto(index) {
  var strip = document.getElementById('pf-lightbox-glider');
  if (strip.hidden) return;
  var previous = strip.querySelector('.pf-glider-item.active');
  var current = strip.querySelector('.pf-glider-item[data-index="' + index + '"]');
  if (previous !== current) {
    previous?.classList.remove('active');
    previous?.removeAttribute('aria-current');
    current?.classList.add('active');
    current?.setAttribute('aria-current', 'true');
  }
  if (!strip.contains(document.activeElement)) {
    strip.querySelector('.pf-glider-item[tabindex="0"]')?.setAttribute('tabindex', '-1');
    current?.setAttribute('tabindex', '0');
  }
  centerLightboxFilmstrip(strip, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', current);
}

function buildGliderThumbnails(firstNewIndex) {
  var strip = document.getElementById('pf-lightbox-glider');
  if (!strip || strip.hidden) return;
  var start = firstNewIndex || 0;
  var focusedKey = strip.contains(document.activeElement) ? document.activeElement.dataset.photoKey : '';
  if (!start) {
    hideFilmstripPeek();
    strip.replaceChildren();
  }
  var albumOffset = activeFetchContext?.resultOffset || 0;
  var replacement;
  for (var i = start; i < currentLightboxItems.length; i++) {
    var item = currentLightboxItems[i];
    var isActive = i === currentLightboxIndex;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'pf-glider-item' + (isActive ? ' active' : '');
    button.dataset.index = String(i);
    button.dataset.photoKey = getGalleryItemKey(item);
    button.setAttribute('aria-label', 'Photo ' + (albumOffset + i + 1));
    if (isActive) button.setAttribute('aria-current', 'true');
    button.tabIndex = isActive ? 0 : -1;
    var thumb = document.createElement('img');
    thumb.loading = 'lazy';
    thumb.alt = '';
    thumb.draggable = false;
    thumb.src = item.thumb || item.src;
    button.appendChild(thumb);
    strip.appendChild(button);
    if (!start && focusedKey && button.dataset.photoKey === focusedKey) replacement = button;
  }
  replacement?.focus({ preventScroll: true });
  // Earlier photos can move the current one.
  if (!start) centerLightboxFilmstrip(strip, 'auto');
}

function setupFilmstrip(modal) {
  var strip = modal.querySelector('#pf-lightbox-glider');
  strip.addEventListener('click', function (event) {
    var thumb = event.target.closest('.pf-glider-item');
    if (thumb) renderLightboxSlide(Number(thumb.dataset.index));
  });
  strip.addEventListener('pointerover', function (event) {
    var thumb = event.target.closest('.pf-glider-item');
    if (thumb && event.pointerType === 'mouse') showFilmstripPeek(currentLightboxItems[Number(thumb.dataset.index)], thumb.getBoundingClientRect());
  });
  strip.addEventListener('pointerout', hideFilmstripPeek);
  strip.addEventListener('scroll', hideFilmstripPeek, { passive: true });
  strip.addEventListener('wheel', function (event) {
    if (isVerticalFilmstrip() || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    strip.scrollLeft += event.deltaY;
  }, { passive: false });
  strip.addEventListener('keydown', function (event) {
    var thumb = event.target.closest('.pf-glider-item');
    var next = {
      [isVerticalFilmstrip() ? 'ArrowUp' : 'ArrowLeft']: thumb.previousElementSibling,
      [isVerticalFilmstrip() ? 'ArrowDown' : 'ArrowRight']: thumb.nextElementSibling,
      Home: strip.firstElementChild,
      End: strip.lastElementChild,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (!next) return;
    thumb.tabIndex = -1;
    next.tabIndex = 0;
    centerLightboxFilmstrip(strip, 'auto', next);
    next.focus({ preventScroll: true });
  });

  var range = modal.querySelector('#pf-filmstrip-scrubber-range');
  function preview() {
    if (!isFilmstripScrubbing && isActiveGalleryFetchContext(activeFetchContext)) activeFetchContext.pendingFilmstripIndex = null;
    isFilmstripScrubbing = true;
    updateLightboxFilmstripScrubber();
  }
  function stop() {
    if (!isFilmstripScrubbing) return;
    isFilmstripScrubbing = false;
    hideFilmstripPeek();
    updateLightboxFilmstripScrubber();
  }
  range.addEventListener('input', preview);
  range.addEventListener('change', function () {
    var index = Number(range.value) - 1;
    isFilmstripScrubbing = false;
    hideFilmstripPeek();
    jumpWithFilmstripScrubber(index);
    resetHudAutohide();
  });
  // A press without a move sends no change event.
  range.addEventListener('pointerup', function () { setTimeout(stop, 0); });
  range.addEventListener('pointercancel', stop);
  range.addEventListener('blur', stop);
}

// ===================== [LARGER PREVIEW] =====================

function hideFilmstripPeek() {
  var peek = document.getElementById('ife-view-peek');
  if (peek) peek.hidden = true;
}

function showFilmstripPeek(item, box) {
  var peek = document.getElementById('ife-view-peek');
  if (!item) return hideFilmstripPeek();
  var img = peek.querySelector('img');
  var small = item.thumb || item.src;
  var large = upgradeThumbUrl(small);
  img.src = small;
  if (large !== small) {
    var loader = new Image();
    loader.onload = function () { if (img.getAttribute('src') === small) img.src = large; };
    loader.src = large;
  }
  peek.hidden = false;
  var width = peek.offsetWidth, height = peek.offsetHeight, gap = 14, side = pfLightboxFilmstripPosition;
  var left = side === 'left' ? box.right + gap : side === 'right' ? box.left - width - gap : box.left + (box.width - width) / 2;
  var top = isVerticalFilmstrip() ? box.top + (box.height - height) / 2 : side === 'top' ? box.bottom + gap : box.top - height - gap;
  peek.style.left = Math.max(16, Math.min(window.innerWidth - width - 16, left)) + 'px';
  peek.style.top = Math.max(16, Math.min(window.innerHeight - height - 16, top)) + 'px';
}

// ===================== [SLIDER] =====================

function readGalleryPhotoAtIndex(ctx, index) {
  var offset = Math.floor(index / 24) * 24;
  return ctx.pagesData[offset]?.[index - offset];
}

function updateLightboxFilmstripScrubber() {
  var slider = document.getElementById('pf-lightbox-filmstrip-scrubber');
  if (!slider || slider.hidden) return;
  var range = slider.querySelector('input');
  var ctx = isActiveGalleryFetchContext(activeFetchContext) ? activeFetchContext : null;

  // The parts of the gallery that are loaded, as [start, end].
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
  range.max = String(total);
  if (!isFilmstripScrubbing) range.value = String(Number.isInteger(ctx?.pendingFilmstripIndex) ? ctx.pendingFilmstripIndex + 1 : current);
  range.setAttribute('aria-valuetext', 'Photo ' + range.value + ' of ' + total);
  document.getElementById('pf-lightbox-current').textContent = Number(range.value).toLocaleString('en');
  if (isFilmstripScrubbing) {
    var index = Number(range.value) - 1;
    var box = range.getBoundingClientRect();
    var part = total > 1 ? index / (total - 1) : 0;
    var point = isVerticalFilmstrip()
      ? new DOMRect(box.left, box.top + box.height * part, box.width, 0)
      : new DOMRect(box.left + box.width * part, box.top, 0, box.height);
    showFilmstripPeek(ctx ? readGalleryPhotoAtIndex(ctx, index) : currentLightboxItems[index], point);
  }

  slider.querySelector('#pf-filmstrip-loaded-ranges').replaceChildren(...ranges.map(function (part) {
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
