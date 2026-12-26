function jumpToGridSlide(index) {
  if (!currentLightboxItems[index]) return;
  if (!isLightboxOpen) {
    openNativeLightbox(currentLightboxItems, index);
    closeGridModal();
    return;
  }
  closeGridModal();
  renderLightboxSlide(index);
}

function injectGridButton() {
  var toolbar = document.querySelector('.lg-toolbar');
  if (!toolbar || document.getElementById('pf-grid-btn')) return;

  var gridBtn = document.createElement('button');
  gridBtn.type = 'button';
  gridBtn.id = 'pf-grid-btn';
  gridBtn.title = 'Masonry Grid View (G)';

  gridBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    toggleGridModal();
  });

  toolbar.appendChild(gridBtn);
}

function injectDownloadAllButton() {
  var lgToolbar = document.querySelector('.lg-toolbar');
  if (!lgToolbar || document.getElementById('pf-lg-download-all')) return;

  var dlAllBtn = document.createElement('button');
  dlAllBtn.id = 'pf-lg-download-all';
  dlAllBtn.className = 'lg-icon';
  dlAllBtn.title = 'Download All Images in Gallery';
  dlAllBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    downloadAllImagesFromLightbox();
  });
  // Insert before the download icon if exists
  var lgDownload = document.getElementById('lg-download');
  if (lgDownload) {
    lgToolbar.insertBefore(dlAllBtn, lgDownload);
  } else {
    lgToolbar.appendChild(dlAllBtn);
  }
}

function injectAutoplayButton() {
  var toolbar = document.querySelector('.lg-toolbar');
  if (!toolbar || document.getElementById('pf-autoplay-btn')) return;

  var playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.id = 'pf-autoplay-btn';
  playBtn.className = 'lg-icon';
  playBtn.title = 'Play / Pause Slideshow (Space / P)';
  playBtn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    toggleCustomAutoplay();
  });

  var infoBtn = document.getElementById('pf-info-btn');
  var gridBtn = document.getElementById('pf-grid-btn');
  var anchor = infoBtn || gridBtn;
  if (anchor) {
    toolbar.insertBefore(playBtn, anchor);
  } else {
    toolbar.appendChild(playBtn);
  }
}

function injectInfoButton() {
  var toolbar = document.querySelector('.lg-toolbar');
  if (toolbar && !document.getElementById('pf-info-btn')) {
    var infoBtn = document.createElement('button');
    infoBtn.type = 'button';
    infoBtn.id = 'pf-info-btn';
    infoBtn.className = 'lg-icon pf-toolbar-btn';
    infoBtn.title = 'Keyboard Shortcuts & Guide (H)';
    infoBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleInfoModal();
    });

    var gridBtn = document.getElementById('pf-grid-btn');
    if (gridBtn) {
      toolbar.insertBefore(infoBtn, gridBtn);
    } else {
      toolbar.appendChild(infoBtn);
    }
  }

  // Also inject info button into Masonry Grid Header
  var gridControls = document.getElementById('pf-grid-controls');
  if (gridControls && !document.getElementById('pf-btn-grid-info')) {
    var gridInfoBtn = document.createElement('button');
    gridInfoBtn.type = 'button';
    gridInfoBtn.id = 'pf-btn-grid-info';
    gridInfoBtn.className = 'pf-col-btn';
    gridInfoBtn.textContent = 'INFO';
    gridInfoBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleGridInfoModal();
    });
    gridControls.insertBefore(gridInfoBtn, gridControls.firstChild);
  }
}

function enhanceToolbarLabels() {
  var toolbar = document.querySelector('.lg-toolbar');
  if (!toolbar) return;

  var items = [
    { sel: '.lg-close', label: 'Close' },
    { sel: '#lg-download', label: 'Save' },
    { sel: '#pf-lg-download-all', label: 'All' },
    { sel: '#lg-zoom-in', label: 'Zoom In' },
    { sel: '#lg-zoom-out', label: 'Zoom Out' },
    { sel: '#lg-actual-size', label: 'Original' },
    { sel: '#pf-autoplay-btn', label: isCustomAutoplay ? 'Pause' : 'Play' },
    { sel: '.lg-autoplay-button', label: isCustomAutoplay ? 'Pause' : 'Play' },
    { sel: '#pf-info-btn', label: 'Info' },
    { sel: '#pf-grid-btn', label: 'Grid' },
  ];

  items.forEach(function (item) {
    var el = toolbar.querySelector(item.sel);
    if (el) {
      var existing = el.querySelector('.pf-btn-sublabel');
      if (existing) {
        existing.textContent = item.label;
      } else {
        var lbl = document.createElement('span');
        lbl.className = 'pf-btn-sublabel';
        lbl.textContent = item.label;
        el.appendChild(lbl);
      }
    }
  });

  // Intercept Autoplay button click for custom engine
  var playBtn = toolbar.querySelector('.lg-autoplay-button');
  if (playBtn && !playBtn.getAttribute('data-pf-autoplay-bound')) {
    playBtn.setAttribute('data-pf-autoplay-bound', 'true');
    playBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleCustomAutoplay();
    });
  }
}

function buildInfoModal() {
  if (document.getElementById('pf-info-modal')) return;

  var modal = document.createElement('div');
  modal.id = 'pf-info-modal';
  modal.innerHTML = `
    <div class="pf-info-card">
      <div class="pf-info-header">
        <h2>LIGHTBOX CONTROLS</h2>
      </div>
      <div class="pf-info-body">
        <div class="pf-info-grid">
          <div class="pf-info-col">
            <div class="pf-info-col-title">NAVIGATION</div>
            <div class="pf-shortcut-row"><kbd>←</kbd> <kbd>→</kbd><span>Previous / Next Photo</span></div>
            <div class="pf-shortcut-row"><kbd>Space</kbd> <kbd>P</kbd><span>Play / Pause Slideshow</span></div>
            <div class="pf-shortcut-row"><kbd>G</kbd><span>Masonry Grid View</span></div>
            <div class="pf-shortcut-row"><kbd>Esc</kbd><span>Close Lightbox / Modals</span></div>
          </div>
          <div class="pf-info-col">
            <div class="pf-info-col-title">ACTIONS & VIEWING</div>
            <div class="pf-shortcut-row"><kbd>+</kbd> <kbd>-</kbd><span>Zoom In / Out</span></div>
            <div class="pf-shortcut-row"><kbd>A</kbd><span>Actual Size (1:1) / Fit</span></div>
            <div class="pf-shortcut-row"><kbd>D</kbd> <kbd>S</kbd> <kbd>/</kbd><span>Download Photo</span></div>
            <div class="pf-shortcut-row"><kbd>H</kbd><span>Toggle Controls / Help</span></div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.addEventListener('click', function (e) {
    if (e.target === modal) toggleInfoModal();
  });
}

function toggleInfoModal() {
  buildInfoModal();
  var modal = document.getElementById('pf-info-modal');
  if (!modal) return;
  modal.classList.toggle('open');
}

// Built-in Rock-Solid Slideshow Engine
var isCustomAutoplay = false;
var customAutoplayTimer = null;

function toggleCustomAutoplay() {
  var el = document.getElementById('fap-gal');
  var lgUid = el ? el.getAttribute('lg-uid') : null;
  if (!window.lgData || !window.lgData[lgUid]) return;

  if (isCustomAutoplay) {
    stopCustomAutoplay();
    showToast('Slideshow: Paused');
  } else {
    startCustomAutoplay();
    showToast('Slideshow: Playing (3s)');
  }
}

function advanceSlideshow() {
  var activeEl = document.getElementById('fap-gal');
  var uid = activeEl ? activeEl.getAttribute('lg-uid') : null;
  if (!window.lgData || !window.lgData[uid]) {
    stopCustomAutoplay();
    return;
  }
  var inst = window.lgData[uid];
  var totalItems = (inst.s && inst.s.dynamicEl ? inst.s.dynamicEl.length : 0) || (inst.items ? inst.items.length : 0);
  if (totalItems <= 1) return;

  var nextIdx = inst.index + 1;
  if (nextIdx >= totalItems) {
    if (isCurrentGalleryFullyLoaded) {
      nextIdx = 0;
    } else {
      return;
    }
  }

  inst.lgBusy = false;
  if (typeof inst.slide === 'function') {
    inst.slide(nextIdx, false, false);
  }
}

function startCustomAutoplay() {
  var el = document.getElementById('fap-gal');
  var lgUid = el ? el.getAttribute('lg-uid') : null;
  if (!window.lgData || !window.lgData[lgUid]) return;

  isCustomAutoplay = true;
  updateAutoplayButtonUI(true);

  if (customAutoplayTimer) {
    clearInterval(customAutoplayTimer);
    customAutoplayTimer = null;
  }

  customAutoplayTimer = setInterval(function () {
    if (!isCustomAutoplay) {
      clearInterval(customAutoplayTimer);
      customAutoplayTimer = null;
      return;
    }
    advanceSlideshow();
  }, 3000);
}

function stopCustomAutoplay() {
  if (customAutoplayTimer) {
    clearInterval(customAutoplayTimer);
    customAutoplayTimer = null;
  }
  isCustomAutoplay = false;
  updateAutoplayButtonUI(false);
}

function updateAutoplayButtonUI(isPlaying) {
  var playBtn = document.getElementById('pf-autoplay-btn') || document.querySelector('.lg-autoplay-button');
  if (playBtn) {
    if (isPlaying) {
      playBtn.classList.add('active');
    } else {
      playBtn.classList.remove('active');
    }
    var sub = playBtn.querySelector('.pf-btn-sublabel');
    if (sub) {
      sub.textContent = isPlaying ? 'Pause' : 'Play';
    }
  }
}

// ===================== [CACHE / PAGINATION] =====================
function getImgSrc(img) {
  if (!img) return '';
  var dataSrc =
    img.getAttribute('data-src') ||
    img.getAttribute('data-original') ||
    img.getAttribute('data-url') ||
    img.getAttribute('original');
  if (dataSrc && dataSrc.indexOf('blank.gif') === -1 && dataSrc.indexOf('spacer.gif') === -1) {
    return toAbsoluteUrl(dataSrc);
  }
  var src = img.getAttribute('src') || '';
  if (src && src.indexOf('blank.gif') === -1 && src.indexOf('spacer.gif') === -1) {
    return toAbsoluteUrl(src);
  }
  return toAbsoluteUrl(dataSrc || src || '');
}

function isGalleryImage(item) {
  if (!item) return false;
  var src = item.src || '';
  var thumb = item.thumb || '';
  var checkUrl = (thumb || src).toLowerCase();

  if (!checkUrl) return false;

  // Reject site logos, badges, ads, icons, partners
  if (
    checkUrl.match(
      /(asacp|icra|rta|logo|banner|badge|avatar|icon|button|blank\.gif|spacer\.gif|advertisement|i_love_data|tnaflix|empflix|wankspider|moviefap|onsite_|00km|favicons)/i,
    )
  ) {
    return false;
  }

  // Accept if matches Imagefap gallery thumbnail/full patterns or photo CDNs
  if (
    checkUrl.match(/\/images\/(thumb|grid|mini|full)\//i) ||
    checkUrl.match(/(x\.imagefap\.com|cdn[a-z]?\.imagefap\.com|fap\.to|imagefap\.com)\/images\//i)
  ) {
    return true;
  }

  // Accept valid photo URLs with standard image extension if src is not a badge
  if (src.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i) && !src.match(/(logo|banner|badge|icon|00km)/i)) {
    return true;
  }

  return false;
}

function sanitizeImageItems(items) {
  if (!Array.isArray(items)) return [];
  var valid = [];
  for (var i = 0; i < items.length; i++) {
    var src = items[i].src || '';
    var thumb = items[i].thumb || '';
    if (!src || src.indexOf('/photo/') !== -1 || !src.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i)) {
      if (thumb) {
        src = thumb.replace('/thumb/', '/full/').replace('/mini/', '/full/').replace('/grid/', '/full/');
      }
    }
    var item = { src: src, thumb: thumb };
    if (isGalleryImage(item)) {
      valid.push(item);
    }
  }
  return valid;
}

function preRun(photoId, galId, titleHint, expectedCount, options) {
  var launchId = ++galleryLaunchId;
  cancelGalleryFetchContext(activeFetchContext);
  preloadedImages = {}; // Flush image preloader cache on new gallery load
  preloadQueue = [];
  isPreloading = false;
  isCurrentGalleryFullyLoaded = false;
  isGalleryShown = false;

  options = options || {};
  currentGalleryTitle = titleHint || (galId && galId !== '0' ? 'Gallery ' + galId : extractPageTitleForElement(document.body));
  currentGalleryPageUrl = galId && galId !== '0' ? '/gallery/' + galId : '';

  if (options.openInGrid) {
    activeFetchContext = null;
    currentLightboxItems = [];
    currentLightboxIndex = 0;
    selectedGridIndices.clear();
    lastSelect10Index = 0;
    openGridModal(true);
  }

  if (options.resolvePhotoPosition && photoId && galId) {
    showOverlay();
    findGalleryPhotoPosition(galId, photoId, launchId, function (position, error) {
      if (launchId !== galleryLaunchId) return;
      if (!position) {
        hideOverlay();
        showToast(error || 'Could not locate the selected photo in this gallery. Reopen the gallery to try again.');
        return;
      }
      if (options.downloadAlbum && !options.downloadAlbum.fromFavorites && !options.downloadAlbum.owner) {
        options.downloadAlbum.owner = position.owner;
      }
      var launchOptions = Object.assign({}, options, { startOffset: position.offset });
      startGalleryFetch(photoId, galId, photoId, position.total || expectedCount, launchOptions);
    });
  } else if (!options.startFromFirst && photoId && photoId !== 'null' && photoId !== 'undefined') {
    startGalleryFetch(photoId, galId, photoId, expectedCount, options);
  } else if (galId && galId !== '0' && galId !== 'undefined') {
    if (!options.openInGrid) showOverlay();
    fetchFirstPhotoId('/gallery/' + galId, function (firstPhotoId, error, owner) {
      if (launchId !== galleryLaunchId) return;
      if (!firstPhotoId) {
        hideOverlay();
        var message = error || 'Could not load photos for this album.';
        if (options.openInGrid) {
          updateGridProgress(message);
          showToast(message);
        } else {
          alert(message);
        }
        return;
      }
      if (options.downloadAlbum && !options.downloadAlbum.fromFavorites && !options.downloadAlbum.owner) {
        options.downloadAlbum.owner = owner;
      }
      startGalleryFetch(firstPhotoId, galId, firstPhotoId, expectedCount, options);
    });
  } else {
    hideOverlay();
    alert('Cannot load gallery: missing gallery ID and photo ID.');
  }
}

function readGalleryAlbumUploader(doc) {
  var header = doc.getElementById('menubar');
  var uploaderText = header?.querySelector('font[size="3"]')?.textContent || '';
  var uploader = uploaderText.match(/Uploaded by\s+([^\s]+)/i);
  if (uploader) return uploader[1];
  return header?.querySelector('a[href*="profile.php?user="], a[href*="/profile/"]')?.textContent.trim() || '';
}

// Locate by photo ID in native gallery order. Gallery pages can contain more
// than 24 thumbnails, so count their actual entries rather than their page number.
function findGalleryPhotoPosition(galId, photoId, launchId, callback) {
  var seenPages = new Set();
  var seenPhotos = new Set();
  var finished = false;
  var owner = '';

  function finish(position, error) {
    if (finished || launchId !== galleryLaunchId) return;
    finished = true;
    callback(position, error);
  }

  function readPage(url) {
    if (finished || launchId !== galleryLaunchId) return;
    if (seenPages.has(url)) {
      finish(null);
      return;
    }
    seenPages.add(url);
    GM_xmlhttpRequest({
      method: 'GET',
      url: url,
      timeout: 20000,
      onload: function (response) {
        if (finished || launchId !== galleryLaunchId) return;
        var doc = new DOMParser().parseFromString(response.responseText || '', 'text/html');
        var blockReason = getGalleryFetchBlockReason(response, doc);
        if (blockReason || response.status !== 200) {
          finish(null, blockReason || 'Could not read the selected gallery. Please try again.');
          return;
        }
        if (!owner) owner = readGalleryAlbumUploader(doc);
        var root = doc.getElementById('gallery') || doc;
        var links = root.querySelectorAll("a[href*='/photo/'], a[href*='image.php?id=']");
        var position = -1;
        for (var i = 0; i < links.length; i++) {
          if (!links[i].querySelector('img')) continue;
          var href = links[i].getAttribute('href') || '';
          var match = galRegex.exec(href) || homeRegex.exec(href);
          if (!match || seenPhotos.has(match[1])) continue;
          if (match[1] === String(photoId)) position = seenPhotos.size;
          seenPhotos.add(match[1]);
        }
        var currentUrl = new URL(url);
        var currentPage = Number(currentUrl.searchParams.get('page')) || 0;
        var nextUrl = null;
        var nextPage = Infinity;
        doc.querySelectorAll('a[href*="page="]').forEach(function (link) {
          var candidate;
          try { candidate = new URL(link.getAttribute('href'), url); } catch (e) { return; }
          if (candidate.origin !== currentUrl.origin) return;
          var pathId = candidate.pathname.match(/\/(?:gallery|pictures)\/(\d+)/);
          if (!pathId && !candidate.pathname.endsWith('/gallery.php') && candidate.pathname !== currentUrl.pathname) return;
          var candidateGalId = pathId ? pathId[1] : candidate.searchParams.get('gid');
          if (candidateGalId ? candidateGalId !== String(galId) : candidate.pathname !== currentUrl.pathname) return;
          var page = Number(candidate.searchParams.get('page'));
          if (Number.isInteger(page) && page > currentPage && page < nextPage) {
            nextPage = page;
            nextUrl = candidate.href;
          }
        });
        if (position >= 0) {
          finish({ offset: Math.floor(position / 24) * 24, total: nextUrl ? 0 : seenPhotos.size, owner: owner });
          return;
        }
        if (!nextUrl) {
          finish(null);
          return;
        }
        setTimeout(function () { readPage(nextUrl); }, PAGE_REQUEST_DELAY_MS);
      },
      onerror: function () { finish(null, 'Could not read the selected gallery. Please try again.'); },
      ontimeout: function () { finish(null, 'The gallery request timed out. Please try again.'); },
    });
  }

  readPage('https://www.imagefap.com/gallery/' + galId);
}

function extractOrganizerGalId(anchor) {
  var td = anchor.closest("td[colspan='5']");
  if (td && td.parentElement) {
    var prevTr = td.parentElement.previousElementSibling;
    if (prevTr && prevTr.id) {
      var idMatch = /^gid-(\d+)$/.exec(prevTr.id);
      if (idMatch !== null && idMatch[1] !== '0') return idMatch[1];
    }
  }

  var href = anchor.getAttribute('href') || '';
  var hrefGidMatch = /[?&]gid=(\d+)/.exec(href);
  if (hrefGidMatch !== null && hrefGidMatch[1] !== '0') {
    return hrefGidMatch[1];
  }

  return undefined;
}

function detectCurrentPageOffset(targetPhotoId, targetGalId) {
  // A directory's page number belongs to its gallery list, not to the album
  // being opened. Only photo/album routes can supply a photo-page offset.
  var path = window.location.pathname.toLowerCase();
  var params = new URLSearchParams(window.location.search);
  var galleryMatch = path.match(/\/(?:gallery|pictures)\/(\d+)/);
  var sourceGalId = galleryMatch ? galleryMatch[1] : params.get('gid');
  var isAlbumPage = Boolean(galleryMatch) ||
    (path.endsWith('/gallery.php') && Boolean(sourceGalId)) || path.includes('picture.gallery.html');
  var isPhotoPage = /\/photo\/\d+/.test(path) || path.endsWith('/image.php') || path.includes('singlephoto');
  if (!isAlbumPage && !isPhotoPage) return 0;
  if (targetGalId && sourceGalId && String(targetGalId) !== String(sourceGalId)) return 0;

  var pageMatch = window.location.search.match(/[?&]page=(\d+)/i);
  if (pageMatch) {
    var p = parseInt(pageMatch[1], 10);
    if (!isNaN(p) && p >= 0) {
      return p * 24;
    }
  }
  var idxMatch = window.location.search.match(/[?&]idx=(\d+)/i);
  if (idxMatch) {
    var idx = parseInt(idxMatch[1], 10);
    if (!isNaN(idx) && idx >= 0) {
      return Math.floor(idx / 24) * 24;
    }
  }
  return 0;
}

function extractLiveDomGalleryItems(targetGalId) {
  // 1. If on a redesigned gallery page, extract cards directly from the grid in verified order
  var grid = document.querySelector('.pf-gallery-photos-grid');
  if (grid) {
    var cards = grid.querySelectorAll('.pf-gallery-photo-card');
    if (cards && cards.length > 0) {
      var cardLinks = [];
      cards.forEach(function (card) {
        var a = card.querySelector('a.pf-gallery-photo-link') || card.querySelector('a[href*="/photo/"]');
        var img = card.querySelector('img.pf-gallery-photo-img') || card.querySelector('img');
        if (!a || !img) return;
        var thumb = getImgSrc(img);
        if (thumb && thumb.indexOf('/full/') !== -1) {
          thumb = thumb.replace('/full/', '/thumb/');
        }
        if (!thumb) return;
        var fullSrc = a.getAttribute('original') || a.getAttribute('data-original') || '';
        if (!fullSrc || fullSrc.indexOf('/photo/') !== -1 || !fullSrc.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i)) {
          // A thumbnail signature cannot be reused for a different image path.
          // Keep the preview until the native photo response supplies its original URL.
          fullSrc = thumb;
        } else {
          fullSrc = toAbsoluteUrl(fullSrc);
        }
        var pHref = a.getAttribute('href') || '';
        var match = pHref.match(/\/photo\/(\d+)/) || pHref.match(/image\.php\?id=(\d+)/);
        var pId = match ? match[1] : (card.id ? card.id.replace('photo-card-', '') : '');
        var item = { src: fullSrc, thumb: thumb, photoId: pId, href: pHref };
        if (isGalleryImage(item)) {
          cardLinks.push(item);
        }
      });
      if (cardLinks.length > 0) return cardLinks;
    }
  }

  // 2. Only scrape native DOM if we are on a single album/photo page
  var path = window.location.pathname.toLowerCase();
  var isSingleAlbum =
    path.includes('/pictures/') ||
    (path.includes('/gallery/') && !path.includes('gallery.php')) ||
    path.includes('picture.gallery.html') ||
    (path.includes('gallery.php') && window.location.search.includes('gid=')) ||
    path.includes('/photo/') ||
    path.includes('singlephoto');

  if (!isSingleAlbum && !document.getElementById('gallery')) {
    // We are on a catalog/niche/search page with multiple galleries; don't scrape mixed galleries
    return [];
  }

  var container = document.getElementById('gallery') || document.querySelector('#_navi_cavi') || document.body;
  var items = container.querySelectorAll(
    "ul.thumbs li a, #_navi_cavi a, td[id] a[href*='/photo/'], .gal_thumb, a[original]"
  );
  var links = [];
  var seenIds = new Set();
  var seenThumbs = new Set();
  if (items.length > 0) {
    items.forEach(function (a) {
      var thumb = '';
      var img = a.querySelector('img');
      if (img) {
        thumb = getImgSrc(img);
      } else if (a.className === 'gal_thumb') {
        thumb = getImgSrc(a);
      }
      if (thumb && thumb.indexOf('/full/') !== -1) {
        thumb = thumb.replace('/full/', '/thumb/');
      }
      if (!thumb || seenThumbs.has(thumb)) return;

      var fullSrc = a.getAttribute('original') || a.getAttribute('data-original') || '';
      if (!fullSrc || fullSrc.indexOf('/photo/') !== -1 || !fullSrc.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i)) {
        fullSrc = thumb;
      } else {
        fullSrc = toAbsoluteUrl(fullSrc);
      }

      var pHref = a.getAttribute('href') || '';
      var match = pHref.match(/\/photo\/(\d+)/) || pHref.match(/image\.php\?id=(\d+)/);
      var pId = a.getAttribute('imageid') || (match ? match[1] : '');
      if (!pId) {
        var td = a.closest && a.closest('td[id]');
        if (td && /^\d+$/.test(td.id)) pId = td.id;
      }
      if (pId && seenIds.has(pId)) return;
      if (pId) seenIds.add(pId);
      seenThumbs.add(thumb);

      var item = { src: fullSrc, thumb: thumb, photoId: pId, href: pHref };
      if (isGalleryImage(item)) {
        links.push(item);
      }
    });
  }
  return links;
}

function startGalleryFetch(photoId, galId, targetPhotoId, expectedCount, options) {
  if (!photoId || photoId === 'null' || photoId === 'undefined') {
    hideOverlay();
    alert('Missing photo ID for fetch.');
    return;
  }

  options = options || {};
  var activeOffset = Number.isInteger(options.startOffset) && options.startOffset >= 0
    ? options.startOffset : (options.startFromFirst ? 0 : detectCurrentPageOffset(targetPhotoId, galId));
  var liveItems = options.startFromFirst || options.resolvePhotoPosition ? [] : extractLiveDomGalleryItems(galId);

  // One-page galleries can seed more than one network page. Fetch the page
  // containing the clicked photo, and keep that seed aligned to its offset.
  if (liveItems.length > 24) {
    var targetIndex = liveItems.findIndex(function (item) {
      return targetPhotoId && String(item.photoId) === String(targetPhotoId);
    });
    activeOffset = targetIndex >= 0 ? Math.floor(targetIndex / 24) * 24 : activeOffset;
    liveItems = liveItems.slice(activeOffset, activeOffset + 24);
  }

  activeFetchContext = {
    id: ++galleryFetchSessionId,
    photoId: photoId,
    galId: galId,
    targetPhotoId: targetPhotoId,
    requireTargetMatch: Boolean(options.requireTargetMatch || options.resolvePhotoPosition),
    loadAround: Boolean(options.loadAround),
    loadGrid: Boolean(options.openInGrid),
    downloadAlbum: options.downloadAlbum || null,
    loadScrubber: false,
    loadDownload: false,
    pendingFilmstripIndex: null,
    openInGrid: Boolean(options.openInGrid),
    gridTotalChecked: false,
    totalVerified: false,
    preferEarlier: true,
    startOffset: activeOffset,
    resultOffset: activeOffset,
    nextOffset: activeOffset + 24,
    targetThumb: options.startFromFirst ? '' : (options.targetThumb || ''),
    targetHref: options.startFromFirst ? '' : (options.targetHref || ''),
    expectedCount: expectedCount || 0,
    offsetsQueue: [],
    pagesData: {},
    activeWorkers: 0,
    isComplete: false,
    retryCount: {},
    loadedNativeOffsets: new Set(),
    result: [],
    highestOffsetRequested: 0,
    requestedOffsets: new Set(),
    requestHandles: [],
    fetchTimer: null,
    cancelled: false,
    blocked: false,
    stopped: false,
    reachedEnd: false,
  };

  // Seed live items for activeOffset as instant preview, but DO NOT block network fetch
  if (liveItems.length > 0) {
    if (activeFetchContext.downloadAlbum) {
      liveItems.forEach(function (item) { item.downloadAlbum = activeFetchContext.downloadAlbum; });
    }
    activeFetchContext.pagesData[activeOffset] = liveItems;
  }

  // 1. Put activeOffset FIRST in the queue so the user's active page fetches immediately from ImageFap!
  activeFetchContext.offsetsQueue.push(activeOffset);
  activeFetchContext.requestedOffsets.add(activeOffset);
  activeFetchContext.highestOffsetRequested = activeOffset;

  // If live items were seeded, immediately render so Lightbox opens with zero delay on working preview
  if (liveItems.length > 0) {
    rebuildResultAndCheckDisplay(activeFetchContext);
  }

  // One request at a time: ImageFap is sensitive to background page bursts.
  fetchNextBatch(activeFetchContext);
}

function getGalleryItemKey(item) {
  return item.photoId ? 'photo:' + item.photoId : (item.thumb || item.src || item.href);
}

function isActiveGalleryFetchContext(ctx) {
  return Boolean(ctx && ctx === activeFetchContext && !ctx.cancelled);
}

function cancelGalleryFetchContext(ctx) {
  if (!ctx || ctx.cancelled) return;
  ctx.cancelled = true;
  clearTimeout(ctx.fetchTimer);
  ctx.fetchTimer = null;
  ctx.offsetsQueue.length = 0;
  (ctx.requestHandles || []).forEach(function (handle) {
    try {
      if (handle && typeof handle.abort === 'function') handle.abort();
    } catch (e) {}
  });
  ctx.requestHandles = [];
}

function removeGalleryFetchRequestHandle(ctx, handle) {
  if (!ctx || !ctx.requestHandles) return;
  var index = ctx.requestHandles.indexOf(handle);
  if (index !== -1) ctx.requestHandles.splice(index, 1);
}

function getGalleryFetchBlockReason(response, doc) {
  var status = Number(response && response.status) || 0;
  if (status === 429) return 'ImageFap is limiting requests. Wait before reopening the gallery.';
  if (status === 403) return 'ImageFap denied this request. Open the gallery normally to check access or verification.';

  var source = String((response && response.responseText) || '').toLowerCase();
  var hasGalleryPhotos = doc && doc.querySelector('#_navi_cavi a[original], #gallery a[href*="/photo/"], ul.thumbs li a');
  var hasCaptchaMarkup = doc && Array.prototype.some.call(
    doc.querySelectorAll('input[name*="captcha" i], [id*="captcha" i], [class*="captcha" i], .g-recaptcha, iframe[src*="captcha" i]'),
    function (element) {
      if (element.closest('#flag_form, #share_form')) return false;
      // Full photo pages include these controls for posting comments.
      var isCommentControl = (element.id === 'captcha' || element.id === 'comments_captcha') && element.closest('#comments');
      return !(hasGalleryPhotos && isCommentControl);
    },
  );
  if (hasCaptchaMarkup || (!hasGalleryPhotos && /verify\s+(that\s+)?you.?re\s+(not\s+)?a\s+robot|human\s+verification|security\s+check/i.test(source))) {
    return 'ImageFap requires verification before loading more images.';
  }
  return '';
}

function pauseGalleryFetch(ctx, message) {
  if (!isActiveGalleryFetchContext(ctx) || ctx.blocked) return;
  ctx.blocked = true;
  ctx.stopped = true;
  ctx.pendingFilmstripIndex = null;
  ctx.blockReason = message || 'ImageFap requires verification. Open the gallery normally, complete it, then reopen Lightbox.';
  ctx.offsetsQueue.length = 0;
  hideOverlay();
  updateLightboxNavigationAvailability();
  updateGridProgress();
  updateLightboxFilmstripScrubber();
  showToast(ctx.blockReason);
}

function scheduleGalleryFetch(ctx, delay) {
  if (ctx.fetchTimer !== null) return;
  ctx.fetchTimer = setTimeout(function () {
    ctx.fetchTimer = null;
    fetchNextBatch(ctx);
  }, delay);
}

function queueAdjacentLightboxBatch(ctx) {
  if (!ctx.loadAround || !ctx.result.length) return;

  // Alternate directions until the loaded range reaches both ends of the gallery.
  var earlier = ctx.resultOffset - 24;
  var later = ctx.nextOffset;
  var canLoadEarlier = earlier >= 0 && !ctx.requestedOffsets.has(earlier);
  var canLoadLater = canFetchLaterLightboxBatch(ctx) && !ctx.requestedOffsets.has(later);
  if (!canLoadEarlier && !canLoadLater) return;

  var offset = canLoadEarlier && (ctx.preferEarlier || !canLoadLater) ? earlier : later;
  ctx.preferEarlier = offset === later;
  ctx.requestedOffsets.add(offset);
  ctx.offsetsQueue.push(offset);
  ctx.highestOffsetRequested = Math.max(ctx.highestOffsetRequested, offset);
}

function getNativeGalleryPhotoUrl(ctx, offset) {
  var url = 'https://www.imagefap.com/photo/' + ctx.photoId + '/';
  var query = new URLSearchParams();
  if (Number.isInteger(offset)) query.set('idx', offset);
  if (ctx.galId && ctx.galId !== '0' && ctx.galId !== 'undefined') query.set('gid', ctx.galId);
  if (Number.isInteger(offset)) query.set('partial', 'true');
  var parameters = query.toString();
  return parameters ? url + '?' + parameters : url;
}

function readNativeGalleryTotal(doc, ctx) {
  var photo = doc?.getElementById('imageid_input');
  var navigation = doc?.querySelector('#_navi_cavi, ._navi_cavi');
  var total = Number(navigation?.getAttribute('data-total'));
  var index = Number(navigation?.getAttribute('data-idx') ?? -1);
  var loadedEnd = Object.keys(ctx.pagesData).reduce(function (end, offset) {
    return Math.max(end, Number(offset) + ctx.pagesData[offset].length);
  }, 0);
  return photo?.value === String(ctx.photoId) && Number.isSafeInteger(total) &&
    Number.isSafeInteger(index) && index >= 0 && total > index && total >= loadedEnd ? total : 0;
}

function fetchGalleryAlbumTotal(ctx) {
  ctx.gridTotalChecked = true;
  ctx.activeWorkers++;

  function finish(response) {
    removeGalleryFetchRequestHandle(ctx, request);
    ctx.activeWorkers--;
    if (!isActiveGalleryFetchContext(ctx)) return;

    var doc = response?.status === 200 ? new DOMParser().parseFromString(response.responseText, 'text/html') : null;
    var blockReason = getGalleryFetchBlockReason(response, doc);
    if (blockReason) {
      pauseGalleryFetch(ctx, blockReason);
      return;
    }

    // The partial filmstrip can report 1 in data-total. Read the full photo page for the album count.
    var total = readNativeGalleryTotal(doc, ctx);
    if (total) {
      ctx.totalVerified = true;
      ctx.expectedCount = total;
      ctx.reachedEnd = Object.keys(ctx.pagesData).some(function (offset) {
        return Number(offset) + ctx.pagesData[offset].length === total;
      });
      ctx.offsetsQueue = ctx.offsetsQueue.filter(function (offset) { return offset < total; });
      if (ctx.pendingFilmstripIndex >= total) {
        ctx.pendingFilmstripIndex = null;
        showToast('That photo is outside this album.');
      }
    } else if (!ctx.totalVerified) {
      ctx.expectedCount = 0;
      ctx.reachedEnd = false;
    }
    updateGridProgress();
    updateLightboxGalleryTotal();
    updateLightboxFilmstripScrubber();
    scheduleGalleryFetch(ctx, PAGE_REQUEST_DELAY_MS);
  }

  var request = GM_xmlhttpRequest({
    method: 'GET',
    url: getNativeGalleryPhotoUrl(ctx),
    timeout: 20000,
    onload: finish,
    onerror: function () { finish(null); },
    ontimeout: function () { finish(null); },
  });
  ctx.requestHandles.push(request);
}

function readGalleryPhotoBatch(doc) {
  var newLinks = [];
  var rawItemsCount = 0;

  var filmstrip = doc.querySelector('#_navi_cavi ul.thumbs, ._navi_cavi ul.thumbs');
  var nativeIndex = filmstrip?.closest('#_navi_cavi, ._navi_cavi')?.getAttribute('data-idx');
  var items = filmstrip ? filmstrip.querySelectorAll("li a[imageid], li a[original], li a[href*='/photo/']") : doc.querySelectorAll(
    "ul.thumbs li a, #_navi_cavi a, td[id] a[href*='/photo/'], #gallery a[href*='/photo/'], .gal_thumb, a[original]",
  );
  if (items.length > 0) {
    rawItemsCount = items.length;
    items.forEach(function (a) {
      var thumb = '';
      var img = a.querySelector('img');
      if (img) {
        thumb = getImgSrc(img);
      } else if (a.className === 'gal_thumb') {
        thumb = getImgSrc(a);
      }
      if (thumb && thumb.indexOf('/full/') !== -1) {
        thumb = thumb.replace('/full/', '/thumb/');
      }
      if (!thumb) return;

      var fullSrc = a.getAttribute('original') || a.getAttribute('data-original') || a.getAttribute('href') || '';
      if (!fullSrc || fullSrc.indexOf('/photo/') !== -1 || !fullSrc.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i)) {
        fullSrc = thumb;
      } else {
        fullSrc = toAbsoluteUrl(fullSrc);
      }

      var pHref = a.getAttribute('href') || '';
      var match = pHref.match(/\/photo\/(\d+)/) || pHref.match(/image\.php\?id=(\d+)/);
      var pId = a.getAttribute('imageid') || (match ? match[1] : '');
      if (!pId) {
        var td = a.closest && a.closest('td[id]');
        if (td && /^\d+$/.test(td.id)) pId = td.id;
      }

      var item = { src: fullSrc, thumb: thumb, photoId: pId, href: pHref };
      if (isGalleryImage(item)) {
        newLinks.push(item);
      }
    });
  } else {
    var imgs = doc.querySelectorAll('img');
    rawItemsCount = imgs.length;
    imgs.forEach(function (img) {
      var thumb = getImgSrc(img);
      if (thumb && thumb.indexOf('/full/') !== -1) {
        thumb = thumb.replace('/full/', '/thumb/');
      }
      if (!thumb) return;
      var fullSrc = thumb;
      var aWrap = img.closest ? img.closest('a') : null;
      var pHref = aWrap ? aWrap.getAttribute('href') || '' : '';
      var match = pHref.match(/\/photo\/(\d+)/) || pHref.match(/image\.php\?id=(\d+)/);
      var pId = match ? match[1] : '';
      var item = { src: fullSrc, thumb: thumb, photoId: pId, href: pHref };
      if (isGalleryImage(item)) {
        newLinks.push(item);
      }
    });
  }
  return { items: newLinks, rawCount: rawItemsCount, filmstrip: filmstrip, nativeIndex: nativeIndex };
}

function fetchNextBatch(ctx) {
  ctx = ctx || activeFetchContext;
  if (!isActiveGalleryFetchContext(ctx) || ctx.blocked || ctx.stopped || ctx.isComplete) return;
  if (ctx.activeWorkers > 0 || ctx.fetchTimer !== null) return;

  var needsTotal = ctx.loadGrid || (!ctx.totalVerified && (ctx.loadScrubber || ctx.loadDownload || (isGalleryShown && isLightboxOpen)));
  if (needsTotal && ctx.result.length && !ctx.gridTotalChecked) {
    fetchGalleryAlbumTotal(ctx);
    return;
  }
  if (!ctx.offsetsQueue.length) queueAdjacentLightboxBatch(ctx);
  if (!ctx.offsetsQueue.length) {
    var isFull = ctx.resultOffset === 0 && (ctx.expectedCount > 0 ? ctx.result.length >= ctx.expectedCount : ctx.reachedEnd);
    if (isFull) {
      ctx.isComplete = true;
      isCurrentGalleryFullyLoaded = true;
      updateLightboxGalleryTotal();
      updateLightboxNavigationAvailability();
    }
    hideOverlay();
    if (ctx.requireTargetMatch && !isGalleryShown) {
      ctx.stopped = true;
      showToast('The selected photo was not found in the returned gallery images. Please reopen the gallery.');
    } else if ((ctx.loadGrid || ctx.loadDownload) && !isFull) {
      ctx.stopped = true;
      if (ctx.loadGrid) showToast('Could not load the full album. Reopen Grid to try again.');
    }
    updateGridProgress();
    updateLightboxFilmstripScrubber();
    return;
  }

  var currentOffset = ctx.offsetsQueue.shift();
  ctx.activeWorkers++;
  ctx.retryCount[currentOffset] = ctx.retryCount[currentOffset] || 0;

  // Native photo navigation supplies signed original URLs; gallery thumbnails do not.
  if (!ctx.photoId || ctx.photoId === 'undefined') {
    console.warn('Powerfap: Cannot fetch without photoId or galId');
    handleFetchError(ctx, currentOffset);
    return;
  }

  function onFetchError() {
    removeGalleryFetchRequestHandle(ctx, requestHandle);
    ctx.activeWorkers--;
    if (isActiveGalleryFetchContext(ctx) && !ctx.isComplete) handleFetchError(ctx, currentOffset);
  }

  var requestHandle = GM_xmlhttpRequest({
    method: 'GET',
    url: getNativeGalleryPhotoUrl(ctx, currentOffset),
    timeout: 20000,
    headers: {
      Referer: window.location.href,
      'X-Requested-With': 'XMLHttpRequest',
    },
    onload: function (response) {
      removeGalleryFetchRequestHandle(ctx, requestHandle);
      ctx.activeWorkers--;
      if (!isActiveGalleryFetchContext(ctx) || ctx.isComplete) return;

      if (response.status !== 200) {
        var nonOkReason = getGalleryFetchBlockReason(response, null);
        if (nonOkReason) pauseGalleryFetch(ctx, nonOkReason);
        else handleFetchError(ctx, currentOffset);
        return;
      }

      var parser = new DOMParser();
      var doc = parser.parseFromString(response.responseText, 'text/html');
      var blockReason = getGalleryFetchBlockReason(response, doc);
      if (blockReason) {
        pauseGalleryFetch(ctx, blockReason);
        return;
      }

      var pageTitle = doc.querySelector(".gal_title, font[size='4'] b, h1, .blk_galleries b, title");
      if (pageTitle && pageTitle.textContent) {
        var extractedTitle = pageTitle.textContent.replace(/\s*-\s*ImageFap.*$/i, '').trim();
        if (extractedTitle && (!currentGalleryTitle || currentGalleryTitle.indexOf('Gallery ') === 0)) {
          currentGalleryTitle = extractedTitle;
          updateInlineTitle();
        }
      }

      var batch = readGalleryPhotoBatch(doc);
      var newLinks = batch.items;
      var rawItemsCount = batch.rawCount;
      var filmstrip = batch.filmstrip;
      var nativeIndex = batch.nativeIndex;
      if (Number.isInteger(ctx.pendingFilmstripIndex) &&
          currentOffset === Math.floor(ctx.pendingFilmstripIndex / 24) * 24 &&
          nativeIndex != null && Number(nativeIndex) !== currentOffset) {
        handleFetchError(ctx, currentOffset);
        return;
      }
      if (!newLinks.length && filmstrip && rawItemsCount === 0 && !ctx.expectedCount &&
          currentOffset > ctx.startOffset && ctx.pagesData[currentOffset - 24]?.length === 24) {
        ctx.expectedCount = currentOffset;
        ctx.reachedEnd = true;
        ctx.totalVerified = true;
        scheduleGalleryFetch(ctx, PAGE_REQUEST_DELAY_MS);
        rebuildResultAndCheckDisplay(ctx);
        return;
      }
      if (!newLinks.length) {
        handleFetchError(ctx, currentOffset);
        return;
      }

      if ((ctx.loadGrid && ctx.gridTotalChecked || ctx.loadScrubber || ctx.loadDownload) && ctx.totalVerified &&
          newLinks.length < Math.min(24, ctx.expectedCount - currentOffset)) {
        handleFetchError(ctx, currentOffset);
        return;
      }

      if ((ctx.loadGrid || ctx.loadScrubber || ctx.loadDownload) && !ctx.pagesData[currentOffset] && ctx.result.length) {
        var loadedItems = ctx.loadScrubber || ctx.loadDownload ? Object.values(ctx.pagesData).flat() : ctx.result;
        var loadedKeys = new Set(loadedItems.map(getGalleryItemKey));
        if (newLinks.every(function (item) { return loadedKeys.has(getGalleryItemKey(item)); })) {
          handleFetchError(ctx, currentOffset);
          return;
        }
      }

      if (ctx.downloadAlbum) newLinks.forEach(function (item) { item.downloadAlbum = ctx.downloadAlbum; });
      ctx.pagesData[currentOffset] = newLinks;
      if (filmstrip && (nativeIndex == null || Number(nativeIndex) === currentOffset)) ctx.loadedNativeOffsets.add(currentOffset);
      if (ctx.expectedCount > 0 && currentOffset + newLinks.length >= ctx.expectedCount) {
        ctx.reachedEnd = true;
      }

      if (rawItemsCount < 24 && (ctx.expectedCount === 0 || (filmstrip && rawItemsCount === newLinks.length))) {
        // A native final batch can settle the total while earlier pages are still loading.
        ctx.expectedCount = currentOffset + newLinks.length;
        ctx.reachedEnd = true;
        ctx.totalVerified = Boolean(filmstrip && rawItemsCount === newLinks.length);
        ctx.offsetsQueue = ctx.offsetsQueue.filter(function (offset) { return offset < ctx.expectedCount; });
      }

      if (Number.isInteger(ctx.pendingFilmstripIndex) &&
          (ctx.totalVerified && ctx.pendingFilmstripIndex >= ctx.expectedCount ||
           currentOffset === Math.floor(ctx.pendingFilmstripIndex / 24) * 24 &&
           !readGalleryPhotoAtIndex(ctx, ctx.pendingFilmstripIndex))) {
        ctx.pendingFilmstripIndex = null;
        showToast('That photo could not be loaded.');
      }

      scheduleGalleryFetch(ctx, PAGE_REQUEST_DELAY_MS);
      rebuildResultAndCheckDisplay(ctx);
    },
    onerror: onFetchError,
    ontimeout: onFetchError,
  });
  ctx.requestHandles.push(requestHandle);
}

function rebuildResultAndCheckDisplay(ctx) {
  ctx = ctx || activeFetchContext;
  if (!isActiveGalleryFetchContext(ctx)) return;
  var selectedPhoto;
  if (isGalleryShown && Number.isInteger(ctx.pendingFilmstripIndex)) {
    selectedPhoto = readGalleryPhotoAtIndex(ctx, ctx.pendingFilmstripIndex);
    if (selectedPhoto) ctx.startOffset = Math.floor(ctx.pendingFilmstripIndex / 24) * 24;
  }
  var orderedOffsets = Object.keys(ctx.pagesData)
    .map(Number)
    .sort(function (a, b) {
      return a - b;
    });

  var newResult = [];
  var seen = new Set();
  var firstPage = orderedOffsets.indexOf(ctx.startOffset);
  if (firstPage < 0) return;
  while (firstPage > 0 && orderedOffsets[firstPage - 1] === orderedOffsets[firstPage] - 24) firstPage--;
  var expectedNextOffset = orderedOffsets[firstPage];

  for (var i = firstPage; i < orderedOffsets.length; i++) {
    var offset = orderedOffsets[i];
    if (offset !== expectedNextOffset) {
      break;
    }

    var links = ctx.pagesData[offset];
    links.forEach(function (item) {
      var key = getGalleryItemKey(item);
      if (seen.has(key)) return;
      seen.add(key);
      newResult.push(item);
    });
    expectedNextOffset = offset + 24;
  }

  ctx.result = newResult;
  ctx.resultOffset = orderedOffsets[firstPage];
  ctx.nextOffset = expectedNextOffset;
  var progressText = ctx.result.length + (ctx.expectedCount ? ' / ' + ctx.expectedCount : '');
  updateProgress(progressText);

  if (!isGalleryShown && ctx.openInGrid && ctx.result.length > 0) {
    hideOverlay();
    isGalleryShown = true;
    updateActiveGalleryItems(ctx.result);
    return;
  }

  if (!isGalleryShown && ctx.result.length > 0) {
    var startIndex = -1;
    if (ctx.targetPhotoId || ctx.targetThumb || ctx.targetHref) {
      for (var k = 0; k < ctx.result.length; k++) {
        var it = ctx.result[k];
        if (!it) continue;
        if (ctx.requireTargetMatch && String(it.photoId) !== String(ctx.targetPhotoId)) continue;
        // 1. Direct photoId match
        if (ctx.targetPhotoId && it.photoId && String(it.photoId) === String(ctx.targetPhotoId)) {
          startIndex = k;
          break;
        }
        // 2. targetPhotoId in href
        if (ctx.targetPhotoId && it.href && it.href.indexOf(String(ctx.targetPhotoId)) !== -1) {
          startIndex = k;
          break;
        }
        // 3. targetThumb exact match against thumb or src
        if (ctx.targetThumb && (it.thumb === ctx.targetThumb || it.src === ctx.targetThumb)) {
          startIndex = k;
          break;
        }
        // 4. targetHref match
        if (ctx.targetHref && it.href && (it.href === ctx.targetHref || ctx.targetHref.indexOf(it.href) !== -1 || it.href.indexOf(ctx.targetHref) !== -1)) {
          startIndex = k;
          break;
        }
        // 5. Fallback URL substring match (legacy support)
        if (
          ctx.targetPhotoId &&
          ((it.src && it.src.indexOf(String(ctx.targetPhotoId)) !== -1) ||
            (it.thumb && it.thumb.indexOf(String(ctx.targetPhotoId)) !== -1))
        ) {
          startIndex = k;
          break;
        }
      }
    } else {
      startIndex = 0;
    }

    var isEnd = ctx.offsetsQueue.length === 0 && ctx.activeWorkers === 0;

    if (startIndex !== -1 || (isEnd && !ctx.requireTargetMatch)) {
      showGallery(ctx.result, startIndex !== -1 ? startIndex : 0);
      isGalleryShown = true;
    }
  } else if (isGalleryShown && ctx.result.length > 0) {
    var jumpIndex;
    if (selectedPhoto) {
      var selectedKey = getGalleryItemKey(selectedPhoto);
      jumpIndex = ctx.result.findIndex(function (item) { return getGalleryItemKey(item) === selectedKey; });
      ctx.pendingFilmstripIndex = null;
    }
    updateActiveGalleryItems(ctx.result, jumpIndex);
  }
}

function handleFetchError(ctx, offset) {
  if (!isActiveGalleryFetchContext(ctx) || ctx.blocked || ctx.stopped) return;
  ctx.retryCount[offset]++;
  if (ctx.retryCount[offset] <= MAX_RETRIES) {
    console.warn('Powerfap: fetch error at offset ' + offset + ', retrying...');
    ctx.offsetsQueue.unshift(offset);
    scheduleGalleryFetch(ctx, PAGE_REQUEST_DELAY_MS * 4);
  } else {
    ctx.stopped = true;
    ctx.pendingFilmstripIndex = null;
    hideOverlay();
    updateLightboxNavigationAvailability();
    updateGridProgress();
    updateLightboxFilmstripScrubber();
    showToast('Could not load more images. Reopen the gallery to try again.');
  }
}

function checkAndFetchAhead(index) {
  var ctx = activeFetchContext;
  if (!isActiveGalleryFetchContext(ctx) || ctx.loadAround || ctx.isComplete || ctx.blocked || ctx.stopped || ctx.reachedEnd) return;

  var currentCount = ctx.result ? ctx.result.length : 0;
  var expected = ctx.expectedCount || 0;

  if (expected > 0 && currentCount >= expected) {
    if (ctx.activeWorkers === 0 && !ctx.isComplete) {
      ctx.isComplete = true;
      isCurrentGalleryFullyLoaded = true;
      updateLightboxGalleryTotal();
      updateLightboxNavigationAvailability();
    }
    return;
  }

  // Only request the next page when the user is genuinely near the loaded edge.
  if (index + 8 >= currentCount) {
    var nextOffset = ctx.highestOffsetRequested + 24;
    var totalPages = expected > 0 ? Math.ceil(expected / 24) : 9999;
    var pagesToAdd = 1;

    for (var p = 0; p < pagesToAdd; p++) {
      var targetOff = nextOffset + (p * 24);
      var pageNum = Math.floor(targetOff / 24);
      if (pageNum < totalPages && !ctx.requestedOffsets.has(targetOff)) {
        ctx.requestedOffsets.add(targetOff);
        ctx.offsetsQueue.push(targetOff);
        if (targetOff > ctx.highestOffsetRequested) {
          ctx.highestOffsetRequested = targetOff;
        }
      }
    }

    // Keep one polite request in flight for the active gallery only.
    fetchNextBatch(ctx);
  }
}

async function fetchAllRemainingPages(ctx, signal, onProgress) {
  if (!isActiveGalleryFetchContext(ctx) || ctx.blocked || ctx.stopped) return false;
  if (ctx.isComplete && !ctx.totalVerified && !ctx.gridTotalChecked) {
    ctx.isComplete = false;
    isCurrentGalleryFullyLoaded = false;
  }
  if (ctx.isComplete) return true;

  ctx.loadAround = true;
  ctx.loadDownload = true;
  try {
    fetchNextBatch(ctx);
    while (!signal.aborted && isActiveGalleryFetchContext(ctx) && !ctx.blocked && !ctx.stopped && !ctx.isComplete) {
      onProgress(ctx.result.length, ctx.totalVerified ? ctx.expectedCount : 0);
      await delay(200, signal);
    }
    return !signal.aborted && isActiveGalleryFetchContext(ctx) && ctx.isComplete && !ctx.blocked && !ctx.stopped;
  } finally {
    ctx.loadDownload = false;
  }
}

async function prepareQueuedGallery(ctx, signal, onProgress) {
  if (!ctx) return null;
  if (isActiveGalleryFetchContext(ctx) && await fetchAllRemainingPages(ctx, signal, onProgress)) return ctx.result;
  if (signal.aborted) return null;
  if (ctx.blocked) throw new Error(ctx.blockReason);
  if (ctx.isComplete && ctx.totalVerified && ctx.resultOffset === 0) return ctx.result;
  // Preserve the queued gallery when the viewer cancels its own requests on navigation.
  return readQueuedGallery(ctx, signal, onProgress);
}

async function requestQueuedGalleryDocument(ctx, signal, offset) {
  return requestDownloadDocument(getNativeGalleryPhotoUrl(ctx, offset), signal);
}

async function requestDownloadDocument(url, signal) {
  var response = await runDownloadRequest(signal, function (finish) {
    return GM_xmlhttpRequest({
      method: 'GET',
      url: url,
      timeout: 20000,
      headers: { Referer: window.location.href, 'X-Requested-With': 'XMLHttpRequest' },
      onload: finish,
      onerror: function () { finish(null); },
      ontimeout: function () { finish(null); },
    });
  });
  if (!response || signal.aborted) return null;
  var doc = response.status === 200 ? new DOMParser().parseFromString(response.responseText, 'text/html') : null;
  var reason = getGalleryFetchBlockReason(response, doc);
  if (reason) throw new Error(reason);
  return doc;
}

async function recoverQueuedPhotoJobs(batch, signal, onProgress) {
  var targets = batch.targets.filter(function (target) { return !batch.results.has(target.key); });
  var jobs = [];
  var pages = new Map();

  async function readPage(ctx, offset) {
    if (pages.has(offset)) return pages.get(offset);
    await delay(PAGE_REQUEST_DELAY_MS, signal);
    var doc = await requestQueuedGalleryDocument(ctx, signal, offset);
    if (!doc || signal.aborted) return [];
    var page = readGalleryPhotoBatch(doc);
    if (!page.filmstrip || (page.nativeIndex != null && Number(page.nativeIndex) !== offset)) return [];
    pages.set(offset, page.items);
    return page.items;
  }

  for (var target of targets) {
    if (signal.aborted) return [];
    var item = null;
    if (/^\d+$/.test(target.photoId) && Number.isSafeInteger(target.index) && target.index >= 0) {
      var match = function (candidate) { return readDownloadPhotoId(candidate) === target.photoId; };
      var offset = Math.floor(target.index / 24) * 24;
      item = (await readPage(batch.context, offset)).find(match);
      if (!item && !signal.aborted) {
        // The album can have been reordered since the queue was saved.
        var photo = { ...batch.gallery, photoId: target.photoId };
        await delay(PAGE_REQUEST_DELAY_MS, signal);
        var doc = await requestQueuedGalleryDocument(photo, signal);
        var navigation = doc?.querySelector('#_navi_cavi, ._navi_cavi');
        var index = Number(navigation?.getAttribute('data-idx') ?? -1);
        if (doc?.getElementById('imageid_input')?.value === target.photoId && Number.isSafeInteger(index) && index >= 0) {
          item = (await readPage(photo, Math.floor(index / 24) * 24)).find(match);
        }
      }
    }
    jobs.push(createPhotoDownloadJob(batch, item, target.index, target));
    onProgress(jobs.length, targets.length);
  }
  return jobs;
}

async function readQueuedGallery(ctx, signal, onProgress) {
  var total = ctx.totalVerified ? ctx.expectedCount : 0;
  if (!total) total = readNativeGalleryTotal(await requestQueuedGalleryDocument(ctx, signal), ctx);

  var photos = [];
  var seen = new Set();

  function isValidPage(page, offset) {
    if (!page || (total ? page.length !== Math.min(24, total - offset) : page.length > 24)) return false;
    var keys = new Set(page.map(getGalleryItemKey));
    return keys.size === page.length && Array.from(keys).every(function (key) { return !seen.has(key); });
  }

  for (var offset = 0; !signal.aborted && (!total || offset < total); offset += 24) {
    var page = ctx.loadedNativeOffsets.has(offset) ? ctx.pagesData[offset] : null;
    for (var attempt = 0; attempt <= MAX_RETRIES && !signal.aborted && !isValidPage(page, offset); attempt++) {
      await delay(PAGE_REQUEST_DELAY_MS * (attempt ? 4 : 1), signal);
      var doc = await requestQueuedGalleryDocument(ctx, signal, offset);
      if (!doc) continue;
      var batch = readGalleryPhotoBatch(doc);
      if (batch.filmstrip && batch.rawCount === batch.items.length &&
          (batch.nativeIndex == null || Number(batch.nativeIndex) === offset)) page = batch.items;
    }
    if (signal.aborted) return null;
    if (!isValidPage(page, offset) || (!offset && !page.length)) {
      throw new Error('Could not load the gallery page starting at photo ' + (offset + 1).toLocaleString() + '.');
    }
    page.forEach(function (item) { seen.add(getGalleryItemKey(item)); });
    photos.push(...page);
    onProgress(photos.length, total);
    if (!total && page.length < 24) break;
  }
  return signal.aborted ? null : photos;
}

function queuePreloadImages(items, startIndex, count) {
  for (var i = startIndex; i < items.length && i < startIndex + count; i++) {
    var href = items[i].src;
    // The filmstrip already loads previews. Reserve this queue for originals.
    if (items[i].thumb && href === items[i].thumb) continue;
    if (typeof href === 'undefined' || href === null || preloadedImages[href] || preloadQueue.indexOf(href) !== -1) {
      continue;
    }
    if (href.indexOf('/photo/') !== -1 || !href.match(/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i)) {
      continue;
    }
    preloadQueue.push(href);
  }
  processPreloadQueue();
}

function processPreloadQueue() {
  if (isPreloading || preloadQueue.length === 0) return;

  isPreloading = true;
  var href = preloadQueue.shift();
  var launchId = galleryLaunchId;

  var img = new Image();
  img.fetchPriority = 'low';
  function finishPreload(loaded) {
    if (launchId !== galleryLaunchId) return;
    if (loaded) preloadedImages[href] = true;
    isPreloading = false;
    setTimeout(processPreloadQueue, 50);
  }
  img.onload = function () {
    finishPreload(true);
  };
  img.onerror = function () {
    finishPreload(false);
  };
  img.src = href;
}

