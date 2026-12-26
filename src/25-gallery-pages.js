function cleanVideoDOM() {
  var path = window.location.pathname.toLowerCase();
  var isProfileVideoPage =
    path.includes('showvideos.php') || path.includes('profile.video.html') || path.includes('profile.video');

  if (isProfileVideoPage) {
    document.body.classList.add('pf-videos-active');
  }

  var videoTables = document.querySelectorAll('table.blk_videos, div.blk_videos:not(.expp-container)');
  if (!videoTables || videoTables.length === 0) {
    if (isProfileVideoPage) {
      videoTables = document.querySelectorAll('div.blk_videos, .expp-container');
    }
  }
  if (!videoTables || videoTables.length === 0) return;

  videoTables.forEach(function (table) {
    if (table.getAttribute('data-pf-cleaned') === 'true') return;

    var thumbImgs = table.querySelectorAll('img');
    var cards = [];
    var seenVids = new Set();

    thumbImgs.forEach(function (img) {
      var thumbAnchor = img.closest('a');
      if (!thumbAnchor) return;
      var videoUrl = thumbAnchor.href || '';
      if (!videoUrl || videoUrl.includes('javascript:') || videoUrl.includes('#')) return;

      var imgSrc = img.getAttribute('src') || img.src || '';
      if (!imgSrc || imgSrc.includes('data:image')) return;

      var vidMatch = videoUrl.match(/(?:vid|id|video)=(\d+)/i) || imgSrc.match(/\/(\d{5,})\//);
      var vidKey = vidMatch ? vidMatch[1] : videoUrl;

      if (seenVids.has(vidKey)) return;
      seenVids.add(vidKey);

      var cell = thumbAnchor.closest('td') || thumbAnchor.parentElement;
      var row = cell ? cell.closest('tr') : null;

      // 1. Extract title using vidKey across document OR adjacent elements
      var titleText = '';

      // A. Query any link across page containing the numeric ID (excluding thumbnail img links)
      if (vidKey && vidKey.length >= 3) {
        var vidLinks = document.querySelectorAll('a[href*="' + vidKey + '"]');
        vidLinks.forEach(function (a) {
          if (!titleText || titleText.toLowerCase() === 'video') {
            if (!a.querySelector('img')) {
              var boldChild = a.querySelector('b, strong');
              var rawTxt = (boldChild ? boldChild.textContent : a.textContent || '').replace(/[\r\n\t]+/g, ' ').trim();
              if (rawTxt.length > 0 && rawTxt.toLowerCase() !== 'video') {
                titleText = rawTxt;
              }
            }
          }
        });
      }

      // B. Check text in cell or sibling rows if still empty
      if (!titleText || titleText.toLowerCase() === 'video') {
        if (cell) {
          var boldEl = cell.querySelector('b, strong');
          if (boldEl) {
            var bTxt = (boldEl.textContent || '').replace(/[\r\n\t]+/g, ' ').trim();
            if (bTxt.length > 0 && bTxt.toLowerCase() !== 'video' && !bTxt.match(/^\d{1,3}:\d{2}$/)) {
              titleText = bTxt;
            }
          }
        }
      }

      // C. Check title / alt attributes
      if (!titleText || titleText.toLowerCase() === 'video') {
        titleText =
          thumbAnchor.getAttribute('title') || (img ? img.getAttribute('alt') || img.getAttribute('title') : '') || '';
      }

      // D. Sanitize titleText (strip duration timestamps and relative/calendar dates)
      if (titleText) {
        titleText = titleText
          .replace(/\b\d{1,3}:\d{2}(?::\d{2})?\b/gi, '')
          .replace(/\b\d{1,2}\s+[A-Za-z]{3},?\s+\d{4}\b/gi, '')
          .replace(/\b\d+\s+(?:days?|hours?|mins?|weeks?|months?|years?|secs?)\s+ago\b/gi, '')
          .replace(/[\s\-\|]+$/, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
      }
      if (!titleText) titleText = 'Video';

      // 2. Extract duration and date using regex
      var searchScopeText = (cell ? cell.textContent : '') + ' ' + (row ? row.textContent : '');

      var durMatch = searchScopeText.match(/\b(\d{1,3}:\d{2}(?::\d{2})?)\b/);
      var duration = durMatch ? durMatch[1] : '';

      var dateMatch = searchScopeText.match(
        /\b(\d{1,2}\s+[A-Za-z]{3},?\s+\d{4}|\d+\s+(?:days?|hours?|mins?|weeks?|months?|years?|secs?)\s+ago)\b/i,
      );
      var dateText = dateMatch ? dateMatch[1] : '';

      var card = createTile(videoUrl, imgSrc, titleText, dateText ? formatRelativeDate(dateText) : '', duration);
      // The site plays a preview by swapping the image while the pointer is over it.
      ['onmouseover', 'onmouseout'].forEach(function (name) {
        if (img.hasAttribute(name)) card.querySelector('img').setAttribute(name, img.getAttribute(name));
      });
      cards.push(card);
    });

    if (cards.length > 0) {
      table.setAttribute('data-pf-cleaned', 'true');
      var grid = document.createElement('div');
      grid.className = 'ife-grid';
      cards.forEach(function (c) {
        grid.appendChild(c);
      });

      var container = grid;
      if (isProfileVideoPage) {
        var wrapper = document.createElement('div');
        wrapper.className = 'pf-videos-main-container';
        wrapper.appendChild(grid);
        container = wrapper;
      }

      if (typeof table.replaceWith === 'function') {
        table.replaceWith(container);
      } else if (table.parentNode) {
        table.parentNode.replaceChild(container, table);
      }
    }
  });
}

/* =========================================================
   #29 JS: enhanceVideoPageHeader() — #10 R1-R3
   URL: https://www.imagefap.com/video.php?vid={vid}
   ========================================================= */
function enhanceVideoPageHeader() {
  if (
    !window.location.pathname.toLowerCase().includes('video.php') &&
    !window.location.pathname.toLowerCase().includes('viewvideo.php')
  ) {
    return;
  }

  var headerCard =
    document.querySelector('#main center > table:has(h1)') ||
    document.querySelector('#main center > table[height="60"]') ||
    document.querySelector('.fap-video-header-card');
  if (!headerCard || headerCard.getAttribute('data-pf-header-enhanced') === 'true') return;
  headerCard.setAttribute('data-pf-header-enhanced', 'true');
  headerCard.classList.add('fap-video-header-card');

  // Extract avatar
  var avatarImg = headerCard.querySelector('td img');
  var avatarSrc = avatarImg ? avatarImg.getAttribute('src') : '';

  // Extract metadata
  var dateAddedEl = document.getElementById('img_added');
  var dateAdded = dateAddedEl ? dateAddedEl.textContent.trim() : '';

  var durationEl = document.getElementById('vid_duration');
  var duration = durationEl ? durationEl.textContent.trim() : '';

  var titleEl = headerCard.querySelector('h1 font') || headerCard.querySelector('h1');
  var title = titleEl ? titleEl.textContent.trim() : '';

  // Extract uploader link & name
  var uploaderName = '';
  var uploaderHref = '#';
  var uploaderLink =
    document.querySelector('.image_info a[href*="profile.php"]') || headerCard.querySelector('a[href*="profile.php"]');
  if (uploaderLink) {
    uploaderName = uploaderLink.textContent.trim();
    uploaderHref = uploaderLink.getAttribute('href');
  } else {
    var rawText = headerCard.textContent;
    var match = rawText.match(/Uploaded by\s+([^\s\n\r]+)/i);
    if (match) {
      uploaderName = match[1];
      uploaderHref = 'https://www.imagefap.com/profile.php?user=' + encodeURIComponent(uploaderName);
    }
  }

  // Extract navigation buttons
  var navLinks = [];
  var mnuTds = headerCard.querySelectorAll('tr:last-child td.mnu0 a');
  mnuTds.forEach(function (a) {
    var isVideos = a.querySelector('u') || a.textContent.trim().toLowerCase() === 'videos';
    navLinks.push({
      text: a.textContent.trim(),
      href: a.getAttribute('href') || '#',
      isActive: isVideos,
    });
  });

  // Rebuild the unified card layout with full-height avatar
  headerCard.innerHTML = `
    <div class="fap-video-card-inner">
      <div class="fap-video-avatar-col">
        <a href="${uploaderHref}"><img src="${avatarSrc}" alt="${uploaderName}" class="fap-video-avatar-img" /></a>
      </div>
      <div class="fap-video-content-col">
        <div class="fap-video-meta-row">
          <div class="fap-video-meta-left">
            <div class="fap-meta-item">
              <span class="fap-meta-label">TITLE:</span>
              <span class="fap-meta-val fap-meta-title">${title}</span>
            </div>
            <div class="fap-meta-item">
              <span class="fap-meta-label">UPLOADER:</span>
              <span class="fap-meta-val fap-meta-uploader"><a href="${uploaderHref}">${uploaderName}</a></span>
            </div>
          </div>
          <div class="fap-video-meta-right">
            <div class="fap-meta-item">
              <span class="fap-meta-label">DATE ADDED:</span>
              <span class="fap-meta-val">${dateAdded}</span>
            </div>
            <div class="fap-meta-item">
              <span class="fap-meta-label">DURATION:</span>
              <span class="fap-meta-val">${duration}</span>
            </div>
          </div>
        </div>
        <div class="fap-video-nav-row">
          ${navLinks
            .map(
              (link) => `
            <a href="${link.href}" class="fap-video-nav-btn ${link.isActive ? 'fap-nav-active' : ''}">${link.text}</a>
          `,
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  // Safely remove bottom metadata table from DOM
  document.querySelectorAll('.image_info, #img_description').forEach(function (el) {
    el.remove();
  });
}

/* =========================================================
   #30 JS: cleanGalleryReorderDOM() — single-gallery reorder mode
   Uses the native image ids and ImageFap reorder endpoint.
   ========================================================= */
function cleanGalleryReorderDOM() {
  var params = new URLSearchParams(window.location.search);
  if (params.get('reorder') !== '1' || document.getElementById('pf-reorder-workspace')) return false;

  var nativeList = document.getElementById('boxes');
  if (!nativeList) return false;

  var gid = params.get('gid') || '';
  if (!gid) {
    var gidInput = document.getElementById('galleryid_input');
    if (gidInput) gid = gidInput.value || '';
  }
  if (!gid) {
    var pathMatch = window.location.pathname.match(/\/(?:gallery|pictures)\/(\d+)/i);
    if (pathMatch) gid = pathMatch[1];
  }
  if (!gid) return false;

  var items = Array.from(nativeList.children).map(function (item) {
    var img = item.querySelector('img');
    return {
      id: item.id || '',
      src: img ? (img.currentSrc || img.src || '') : '',
      alt: img ? (img.alt || '') : ''
    };
  }).filter(function (item) { return item.id && item.src; });
  if (!items.length) return false;

  var nativeForm = nativeList.closest('form');
  var finishLink = nativeForm ? nativeForm.querySelector('a[href]') : null;
  var finishHref = finishLink ? finishLink.href : (window.location.pathname + '?gid=' + encodeURIComponent(gid));
  var workspace = document.createElement('section');
  workspace.id = 'pf-reorder-workspace';
  workspace.className = 'pf-gallery-grid-container pf-reorder-workspace';
  workspace.innerHTML = '<div class="pf-gallery-toolbar-wrap"><div class="pf-gallery-toolbar"><div class="pf-toolbar-left-group"><a class="pf-gallery-back-btn" href="' + finishHref + '">Finished reordering</a></div><div class="pf-toolbar-right-group"><span class="pf-reorder-status" aria-live="polite">Ready to reorder ' + items.length + ' images.</span></div></div><div class="pf-gallery-desc-banner pf-reorder-heading"><div><p class="pf-reorder-title">Reorder gallery images</p><p class="pf-reorder-instruction">Drag a thumbnail to a new position. Each drop saves the order to ImageFap.</p></div></div></div><div class="pf-reorder-grid" role="list"></div>';

  var grid = workspace.querySelector('.pf-reorder-grid');
  var status = workspace.querySelector('.pf-reorder-status');
  var dragged = null;

  function refreshIndexes() {
    Array.from(grid.children).forEach(function (item, index) {
      var label = item.querySelector('.pf-reorder-index');
      if (label) label.textContent = String(index + 1);
    });
  }

  function persistOrder() {
    var order = Array.from(grid.children).map(function (item) { return item.dataset.photoId; }).join(',');
    status.dataset.state = '';
    status.textContent = 'Saving order…';
    fetch('/reorder_gallery.php?gid=' + encodeURIComponent(gid), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: 'order=' + encodeURIComponent(order)
    }).then(function (response) {
      if (!response.ok) throw new Error('ImageFap returned ' + response.status);
      return response.text();
    }).then(function () {
      status.dataset.state = 'saved';
      status.textContent = 'Order saved to ImageFap.';
    }).catch(function () {
      status.dataset.state = 'error';
      status.textContent = 'Could not save the order. Your visible order is unchanged; try the drop again.';
    });
  }

  items.forEach(function (item) {
    var tile = document.createElement('div');
    tile.className = 'pf-reorder-item';
    tile.dataset.photoId = item.id;
    tile.draggable = true;
    tile.setAttribute('role', 'listitem');
    tile.setAttribute('aria-grabbed', 'false');
    var image = document.createElement('img');
    image.src = item.src;
    image.alt = item.alt || 'Gallery image ' + item.id;
    var index = document.createElement('span');
    index.className = 'pf-reorder-index';
    tile.appendChild(image);
    tile.appendChild(index);
    tile.addEventListener('dragstart', function (event) {
      dragged = tile;
      tile.setAttribute('aria-grabbed', 'true');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', item.id);
    });
    tile.addEventListener('dragend', function () {
      if (dragged) dragged.setAttribute('aria-grabbed', 'false');
      dragged = null;
    });
    tile.addEventListener('dragover', function (event) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    });
    tile.addEventListener('drop', function (event) {
      event.preventDefault();
      if (!dragged || dragged === tile) return;
      var bounds = tile.getBoundingClientRect();
      if (event.clientX < bounds.left + bounds.width / 2) grid.insertBefore(dragged, tile);
      else grid.insertBefore(dragged, tile.nextSibling);
      refreshIndexes();
      persistOrder();
    });
    grid.appendChild(tile);
  });
  refreshIndexes();

  if (nativeForm && nativeForm.parentNode) {
    nativeForm.parentNode.insertBefore(workspace, nativeForm);
    nativeForm.style.display = 'none';
  } else {
    nativeList.parentNode.insertBefore(workspace, nativeList);
    nativeList.style.display = 'none';
  }
  var nativeClose = document.querySelector('#gallery > div[style*="float:right"]');
  if (nativeClose) nativeClose.style.display = 'none';
  return true;
}

// =========================================================
// THUMB SHARPEN ENHANCER — rendered ImageFap content only
// Fetches small native thumbnails via GM_xmlhttpRequest, upscales with
// high-quality smoothing, applies a 3x3 sharpen kernel, then lazily swaps in
// the result. Work is visibility-gated, deduplicated, and capped per page.
// =========================================================
var pfThumbEnhancer = (function () {
  var CACHE = {};
  var QUEUE = [];
  var ACTIVE = 0;
  var MAX_CONCURRENT = 2;
  var PAGE_JOB_LIMIT = 160;
  var JOBS_STARTED = 0;
  var io = null;
  var mo = null;
  var IMG_SELECTOR = [
    '.pf-gallery-avatar-1x1',
    '.pf-gallery-thumb-img',
    '.pf-fav-gallery-thumb-img',
    '.pf-fav-cover-img',
    '.pf-fav-hero-thumb',
    '.pf-fav-thumb-img',
    '.pf-feed-thumb-img',
    '.pf-feed-comment-photo',
    '.pf-video-thumb',
    '.ife-tile img',
    '.pf-member-avatar-img',
    '.pf-club-avatar-img',
    '.pf-fan-avatar-img',
    '.pf-profile-hero-avatar',
    '.pf-profile-hero-cover',
    '#galleryUsersFavorites img',
    '.pf-category-img-wrap img',
    '.pf-blog-post-thumb img',
    '.pf-glider-item img',
    '.msnrRandom img',
  ].join(', ');
  var WRAP_SELECTOR = [
    '.pf-gallery-thumb-wrap',
    '.pf-gallery-avatar-link-1x1',
    '.pf-gallery-thumb-item',
    '.ife-tile',
    '.pf-fav-gallery-thumb-link',
    '.pf-fav-cover-wrap',
    '.pf-fav-hero-thumb-wrap',
    '.pf-feed-thumb-link',
    '.pf-video-thumb-wrap',
    '.pf-category-img-wrap',
    '.pf-member-card-img-wrap',
    '.pf-blog-post-thumb',
    '.pf-glider-item',
  ].join(', ');

  function isSharpenableSrc(src) {
    if (!isImageFapMediaUrl(src)) return false;
    return (
      !!src &&
      src.indexOf('data:') !== 0 &&
      src.indexOf('blob:') !== 0 &&
      /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(src) &&
      !/(logo|banner|badge|icon|arrow|online\.png|pm\.gif|flag|unknown\.jpg)/i.test(src)
    );
  }

  // The sharpen enhancer may use GM_xmlhttpRequest for a CORS-safe image decode.
  // Keep that privileged request strictly within ImageFap-owned media hosts.
  function isImageFapMediaUrl(src) {
    try {
      var parsed = new URL(src, window.location.href);
      var host = (parsed.hostname || '').toLowerCase();
      return parsed.protocol === 'https:' && (host === 'imagefap.com' || host.endsWith('.imagefap.com'));
    } catch (e) {
      return false;
    }
  }

  function fetchBlobGM(url, done) {
    if (!isImageFapMediaUrl(url)) {
      done(null);
      return;
    }
    GM_xmlhttpRequest({
      method: 'GET',
      url: url,
      headers: {
        Referer: window.location.href,
        'Cache-Control': 'no-cache, no-store',
        Pragma: 'no-cache',
      },
      responseType: 'arraybuffer',
      timeout: 15000,
      onload: function (r) {
        if (r.status >= 200 && r.status < 300 && r.response) {
          var mime =
            /\.png/i.test(url) ? 'image/png'
            : /\.webp/i.test(url) ? 'image/webp'
            : 'image/jpeg';
          try {
            done(new Blob([r.response], { type: mime }));
            return;
          } catch (e) {}
        }
        done(null);
      },
      onerror: function () {
        done(null);
      },
      ontimeout: function () {
        done(null);
      },
    });
  }

  function buildVariants(src) {
    return [src];
  }

  function loadProbe(src, done) {
    var variants = buildVariants(src);
    var gIdx = 0;
    function nextGM() {
      if (gIdx >= variants.length) {
        done(null);
        return;
      }
      fetchBlobGM(variants[gIdx], function (blob) {
        if (!blob) {
          gIdx++;
          nextGM();
          return;
        }
        var url = URL.createObjectURL(blob);
        var im = new Image();
        im.onload = function () {
          done(im, function () {
            URL.revokeObjectURL(url);
          });
        };
        im.onerror = function () {
          URL.revokeObjectURL(url);
          gIdx++;
          nextGM();
        };
        im.src = url;
      });
    }
    nextGM();
  }

  function fetchBufferGM(url, done) {
    if (!isImageFapMediaUrl(url)) {
      done(null);
      return;
    }
    GM_xmlhttpRequest({
      method: 'GET',
      url: url,
      headers: {
        Referer: window.location.href,
        'Cache-Control': 'no-cache, no-store',
        Pragma: 'no-cache',
      },
      responseType: 'arraybuffer',
      timeout: 15000,
      onload: function (r) {
        if (r.status >= 200 && r.status < 300 && r.response) done(r.response);
        else done(null);
      },
      onerror: function () {
        done(null);
      },
      ontimeout: function () {
        done(null);
      },
    });
  }

  function isAnimatedGif(buffer) {
    try {
      var b = new Uint8Array(buffer);
      if (b.length < 13) return false;
      if (b[0] !== 0x47 || b[1] !== 0x49 || b[2] !== 0x46) return true;
      var off = 6;
      var packed = b[off + 4];
      off += 7;
      if (packed & 0x80) off += (2 << (packed & 0x07)) * 3;
      var frames = 0;
      while (off < b.length - 1) {
        var block = b[off++];
        if (block === 0x3b) break;
        if (block === 0x2c) {
          frames++;
          if (frames > 1) return true;
          if (off + 9 >= b.length) return true;
          var packed2 = b[off + 9];
          off += 10;
          if (packed2 & 0x80) off += (2 << (packed2 & 0x07)) * 3;
          off += 1;
          var sz;
          do {
            if (off >= b.length) break;
            sz = b[off++];
            off += sz;
          } while (sz > 0 && off < b.length);
          if (off >= b.length) break;
        } else if (block === 0x21) {
          off++;
          var es;
          do {
            if (off >= b.length) break;
            es = b[off++];
            off += es;
          } while (es > 0 && off < b.length);
        } else {
          return true;
        }
      }
      return frames > 1;
    } catch (e) {
      return true;
    }
  }

  function sharpenCanvas(ctx, w, h) {
    try {
      var imgData = ctx.getImageData(0, 0, w, h);
      var d = imgData.data;
      var out = new Uint8ClampedArray(d);
      var stride = w * 4;
      var amount = 0.75;
      var sat = 1.05;
      var con = 1.05;
      for (var y = 1; y < h - 1; y++) {
        for (var x = 1; x < w - 1; x++) {
          var i = y * stride + x * 4;
          var r = (1 + 4 * amount) * d[i] - amount * (d[i - stride] + d[i + stride] + d[i - 4] + d[i + 4]);
          var g =
            (1 + 4 * amount) * d[i + 1] -
            amount * (d[i - stride + 1] + d[i + stride + 1] + d[i - 4 + 1] + d[i + 4 + 1]);
          var b =
            (1 + 4 * amount) * d[i + 2] -
            amount * (d[i - stride + 2] + d[i + stride + 2] + d[i - 4 + 2] + d[i + 4 + 2]);
          r = con * (r - 128) + 128;
          g = con * (g - 128) + 128;
          b = con * (b - 128) + 128;
          var gray = 0.299 * r + 0.587 * g + 0.114 * b;
          r = gray + (r - gray) * sat;
          g = gray + (g - gray) * sat;
          b = gray + (b - gray) * sat;
          out[i] =
            r < 0 ? 0
            : r > 255 ? 255
            : r;
          out[i + 1] =
            g < 0 ? 0
            : g > 255 ? 255
            : g;
          out[i + 2] =
            b < 0 ? 0
            : b > 255 ? 255
            : b;
        }
      }
      imgData.data.set(out);
      ctx.putImageData(imgData, 0, 0);
      return true;
    } catch (e) {
      return false;
    }
  }

  function cacheStore(src, url) {
    var keys = Object.keys(CACHE);
    if (keys.length >= 300) {
      var oldest = keys[0];
      try {
        URL.revokeObjectURL(CACHE[oldest]);
      } catch (e) {}
      delete CACHE[oldest];
    }
    CACHE[src] = url;
  }

  function finish(canvas, src, img, done) {
    canvas.toBlob(
      function (outBlob) {
        if (outBlob) {
          var outUrl = URL.createObjectURL(outBlob);
          cacheStore(src, outUrl);
          if (img && img.isConnected) {
            img.dataset.pfEnhanced = '1';
            img.src = outUrl;
          }
        }
        done();
      },
      'image/jpeg',
      0.88,
    );
  }

  function renderFromProbe(probe, img, src, done, cleanupProbe) {
    cleanupProbe = cleanupProbe || function () {};
    var wrap = img.closest(WRAP_SELECTOR);
    var targetW = Math.max(wrap && wrap.clientWidth ? wrap.clientWidth : img.clientWidth || 0, 200);
    var targetH = Math.max(
      wrap && wrap.clientHeight ? wrap.clientHeight : img.clientHeight || 0,
      Math.round(targetW * 1.25),
    );
    var nw = probe.naturalWidth || 1;
    var nh = probe.naturalHeight || 1;
    if (nw < 2 || nh < 2 || nw >= 400 || nh >= 400) {
      cleanupProbe();
      done();
      return;
    }
    var scale = Math.max(targetW / nw, targetH / nh);
    if (scale < 1) scale = 1;
    var cw = Math.max(1, Math.round(nw * scale));
    var ch = Math.max(1, Math.round(nh * scale));
    var cap = 640;
    if (cw > cap) {
      ch = Math.max(1, Math.round(ch * (cap / cw)));
      cw = cap;
    }
    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(probe, 0, 0, cw, ch);
    if (sharpenCanvas(ctx, cw, ch)) {
      finish(canvas, src, img, function () {
        cleanupProbe();
        done();
      });
      return;
    }
    // CORS-tainted canvas -> retry via GM fetch (bypasses page CORS)
    fetchBlobGM(src, function (blob) {
      if (!blob) {
        cleanupProbe();
        done();
        return;
      }
      var url = URL.createObjectURL(blob);
      var im2 = new Image();
      im2.onload = function () {
        URL.revokeObjectURL(url);
        var c2 = document.createElement('canvas');
        c2.width = cw;
        c2.height = ch;
        var ctx2 = c2.getContext('2d');
        ctx2.imageSmoothingEnabled = true;
        ctx2.imageSmoothingQuality = 'high';
        ctx2.drawImage(im2, 0, 0, cw, ch);
        if (sharpenCanvas(ctx2, cw, ch)) {
          finish(c2, src, img, function () {
            cleanupProbe();
            done();
          });
        } else {
          cleanupProbe();
          done();
        }
      };
      im2.onerror = function () {
        URL.revokeObjectURL(url);
        cleanupProbe();
        done();
      };
      im2.src = url;
    });
  }

  function processJob(img, src, done) {
    if (/\.gif(\?|$)/i.test(src)) {
      var gVariants = buildVariants(src);
      var gIdx = 0;
      function nextGif() {
        if (gIdx >= gVariants.length) {
          done();
          return;
        }
        fetchBufferGM(gVariants[gIdx], function (buf) {
          if (!buf) {
            gIdx++;
            nextGif();
            return;
          }
          if (isAnimatedGif(buf)) {
            done();
            return;
          }
          var blob = new Blob([buf], { type: 'image/gif' });
          var url = URL.createObjectURL(blob);
          var im = new Image();
          im.onload = function () {
            URL.revokeObjectURL(url);
            renderFromProbe(im, img, src, done);
          };
          im.onerror = function () {
            URL.revokeObjectURL(url);
            gIdx++;
            nextGif();
          };
          im.src = url;
        });
      }
      nextGif();
      return;
    }
    loadProbe(src, function (probe, cleanupProbe) {
      if (!probe) {
        done();
        return;
      }
      renderFromProbe(probe, img, src, done, cleanupProbe);
    });
  }

  function getSource(img) {
    return (
      img.getAttribute('data-pf-enhance-source') ||
      img.getAttribute('data-orig-src') ||
      img.getAttribute('data-src') ||
      img.currentSrc ||
      img.src ||
      ''
    );
  }

  function pump() {
    if (document.hidden) return;
    while (ACTIVE < MAX_CONCURRENT && QUEUE.length > 0) {
      var job = QUEUE.shift();
      if (!job.img.isConnected || job.img.dataset.pfEnhanceState !== 'queued') continue;
      ACTIVE++;
      JOBS_STARTED++;
      var finished = false;
      processJob(job.img, job.src, function () {
        if (finished) return;
        finished = true;
        if (job.img.isConnected) {
          job.img.dataset.pfEnhanceState = 'complete';
        }
        ACTIVE--;
        pump();
      });
    }
  }

  function enqueue(img) {
    if (!img || img.dataset.pfEnhanced === '1' || img.dataset.pfEnhanceState) return;
    if (img.complete && img.naturalWidth === 0) return;
    var src = getSource(img);
    if (!isSharpenableSrc(src)) return;
    img.dataset.pfEnhanceSource = src;
    if (CACHE[src]) {
      img.dataset.pfEnhanced = '1';
      img.dataset.pfEnhanceState = 'complete';
      img.src = CACHE[src];
      return;
    }
    if (JOBS_STARTED + QUEUE.length >= PAGE_JOB_LIMIT) return;
    img.dataset.pfEnhanceState = 'queued';
    QUEUE.push({ img: img, src: src });
    pump();
  }

  function observeImage(img) {
    if (!io || !img || img.dataset.pfEnhanced === '1' || img.dataset.pfEnhanceState) return;
    io.observe(img);
  }

  function observeWithin(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches && root.matches(IMG_SELECTOR)) observeImage(root);
    if (!root.querySelectorAll) return;
    root.querySelectorAll(IMG_SELECTOR).forEach(function (img) {
      observeImage(img);
    });
  }

  function observeInitialImages() {
    document.querySelectorAll(IMG_SELECTOR).forEach(function (img) {
      observeImage(img);
    });
  }

  function init() {
    if (io || mo) return;
    io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            io.unobserve(entry.target);
            enqueue(entry.target);
          }
        });
      },
      { rootMargin: '250px 0px' },
    );
    mo = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          observeWithin(node);
        });
      });
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) pump();
    });
    observeInitialImages();
  }

  return { init: init };
})();

pfThumbEnhancer.init();

/* =========================================================
   #33 JS: cleanVideoBrowseDOM() — #9 R1-R4
   URL: https://www.imagefap.com/browse-video.php
   ========================================================= */
function cleanVideoBrowseDOM() {
  var browseVideosContainer = document.querySelector('.browse_videos');
  var leftSide = document.querySelector('.left_side');
  var rightSide = document.querySelector('.right_side');

  if (!browseVideosContainer && !leftSide && !rightSide) return;

  // 1. Extract Niches & Populate Header Dropdown + Kinetic Marquee
  var niches = [];
  if (leftSide) {
    var catElements = leftSide.querySelectorAll('.changeCat');
    catElements.forEach(function (cat) {
      var link = cat.querySelector('a');
      var span = cat.querySelector('span');
      if (link) {
        var name = (link.textContent || '').replace(/\s+(P|porn)$/i, '').trim();
        var countText = span ? span.textContent || '' : '';
        var countMatch = countText.match(/([\d,]+)/);
        var countNum = 0;
        if (countMatch) {
          countNum = parseInt(countMatch[1].replace(/,/g, ''), 10);
        }
        niches.push({
          name: name,
          href: link.href,
          count: countNum,
        });
      }
    });
    if (niches.length > 0) {
      try {
        GM_setValue('pf_cached_niches', JSON.stringify(niches));
      } catch (e) {}
    }
  }

  // 2. Hide left sidebar and expand right container to full width
  if (leftSide) {
    leftSide.innerHTML = '';
    leftSide.style.setProperty('display', 'none', 'important');
    leftSide.style.setProperty('width', '0px', 'important');
    leftSide.style.setProperty('height', '0px', 'important');
    leftSide.style.setProperty('padding', '0px', 'important');
    leftSide.style.setProperty('margin', '0px', 'important');
    leftSide.remove();
  }
  if (rightSide) {
    rightSide.style.setProperty('float', 'none', 'important');
  }

  // 3. Move .browse_videos_text outside .right_side_top directly below niches
  var browseVideosText = document.querySelector('.browse_videos_text');
  var rightSideTop = document.querySelector('.right_side_top');
  if (browseVideosText && rightSideTop && rightSideTop.contains(browseVideosText)) {
    rightSideTop.parentElement.insertBefore(browseVideosText, rightSideTop);
  }

  // 4. Inject "COLUMNS PER ROW" Dropdown Toolbar Control
  if (rightSideTop && !rightSideTop.querySelector('#pf-select-video-cols')) {
    var savedCols = GM_getValue('pf_video_cols', '4');

    var colGroup = document.createElement('div');
    colGroup.className = 'pf-toolbar-group';

    var colLabel = document.createElement('span');
    colLabel.className = 'pf-toolbar-label';
    colLabel.textContent = 'COLUMNS PER ROW';
    colGroup.appendChild(colLabel);

    var colSelect = document.createElement('select');
    colSelect.id = 'pf-select-video-cols';
    colSelect.className = 'pf-toolbar-select';

    var options = [
      { val: '1', label: '1 Column' },
      { val: '2', label: '2 Columns' },
      { val: '3', label: '3 Columns' },
      { val: '4', label: '4 Columns' },
      { val: '5', label: '5 Columns' },
    ];

    options.forEach(function (opt) {
      var optEl = document.createElement('option');
      optEl.value = opt.val;
      optEl.textContent = opt.label;
      if (opt.val === savedCols) optEl.selected = true;
      colSelect.appendChild(optEl);
    });

    colSelect.addEventListener('change', function () {
      var chosen = colSelect.value;
      GM_setValue('pf_video_cols', chosen);
      var gridEl = document.querySelector('.browse_videos') || document.querySelector('.pf-videos-grid');
      if (gridEl) {
        gridEl.classList.remove(
          'pf-videos-cols-1',
          'pf-videos-cols-2',
          'pf-videos-cols-3',
          'pf-videos-cols-4',
          'pf-videos-cols-5',
        );
        gridEl.classList.add('pf-videos-cols-' + chosen);
      }
    });

    colGroup.appendChild(colSelect);
    rightSideTop.insertBefore(colGroup, rightSideTop.firstChild);

    // Bundle results_per_page_text + select[name="videos_per_page"] into a single right group
    var rppText = rightSideTop.querySelector('.results_per_page_text');
    var rppSelect = rightSideTop.querySelector('select[name="videos_per_page"]');
    var clearDiv = rightSideTop.querySelector('.clear');
    if (clearDiv) clearDiv.remove();

    if (rppText && rppSelect && !rightSideTop.querySelector('.pf-toolbar-right')) {
      var rppGroup = document.createElement('div');
      rppGroup.className = 'pf-toolbar-group pf-toolbar-right';
      rightSideTop.appendChild(rppGroup);
      rppGroup.appendChild(rppText);
      rppGroup.appendChild(rppSelect);
    }
  }

  // 5. Transform Video Items into .pf-videos-grid
  if (browseVideosContainer && browseVideosContainer.getAttribute('data-pf-cleaned') !== 'true') {
    var videoItems = browseVideosContainer.querySelectorAll('.video_item');
    var cards = [];

    videoItems.forEach(function (item) {
      var img = item.querySelector('img');
      var titleLink = null;
      var imgLink = null;

      var allLinks = item.querySelectorAll('a[href*="video.php?vid="]');
      allLinks.forEach(function (a) {
        if (a.querySelector('img')) {
          imgLink = a;
        } else if (!titleLink && (a.textContent || '').trim().length > 0) {
          titleLink = a;
        }
      });

      if (!titleLink && allLinks.length > 0) titleLink = allLinks[0];
      if (!imgLink && img && img.closest('a')) imgLink = img.closest('a');

      var videoUrl = (titleLink ? titleLink.href : '') || (imgLink ? imgLink.href : '');
      var titleText = titleLink ? (titleLink.textContent || '').replace(/[\r\n\t]+/g, ' ').trim() : 'Video';
      var imgSrc = img ? img.getAttribute('src') || '' : '';

      var duration = '';
      var dateText = '';
      var innerTdList = item.querySelectorAll('table td.blk_videos');
      if (innerTdList.length >= 2) {
        duration = (innerTdList[0].textContent || '').trim();
        dateText = (innerTdList[1].textContent || '').trim();
      } else if (innerTdList.length === 1) {
        duration = (innerTdList[0].textContent || '').trim();
      }

      if (imgSrc && videoUrl) {
        var card = document.createElement('div');
        card.className = 'pf-video-card';

        var thumbWrap = document.createElement('div');
        thumbWrap.className = 'pf-video-thumb-wrap';

        var thumbAnchor = document.createElement('a');
        thumbAnchor.className = 'pf-video-thumb-link';
        thumbAnchor.href = videoUrl;

        var thumbImg = document.createElement('img');
        thumbImg.className = 'pf-video-thumb';
        thumbImg.src = imgSrc;
        thumbImg.alt = titleText;
        thumbImg.loading = 'lazy';

        if (img && img.getAttribute('onmouseover')) {
          thumbImg.setAttribute('onmouseover', img.getAttribute('onmouseover'));
        }
        if (img && img.getAttribute('onmouseout')) {
          thumbImg.setAttribute('onmouseout', img.getAttribute('onmouseout'));
        }

        thumbAnchor.appendChild(thumbImg);
        thumbWrap.appendChild(thumbAnchor);

        if (duration) {
          var durBadge = document.createElement('span');
          durBadge.className = 'pf-video-duration';
          durBadge.textContent = duration;
          thumbWrap.appendChild(durBadge);
        }

        card.appendChild(thumbWrap);

        var infoDiv = document.createElement('div');
        infoDiv.className = 'pf-video-info';

        var titleAnchor = document.createElement('a');
        titleAnchor.className = 'pf-video-title';
        titleAnchor.href = videoUrl;
        titleAnchor.textContent = titleText;
        titleAnchor.title = titleText;
        infoDiv.appendChild(titleAnchor);

        if (dateText) {
          var metaDiv = document.createElement('div');
          metaDiv.className = 'pf-video-meta';
          var dateSpan = document.createElement('span');
          dateSpan.className = 'pf-video-date';
          dateSpan.textContent = dateText;
          metaDiv.appendChild(dateSpan);
          infoDiv.appendChild(metaDiv);
        }

        card.appendChild(infoDiv);
        cards.push(card);
      }
    });

    if (cards.length > 0) {
      var currentCols = GM_getValue('pf_video_cols', '4');
      browseVideosContainer.setAttribute('data-pf-cleaned', 'true');
      browseVideosContainer.innerHTML = '';
      browseVideosContainer.className = 'pf-videos-grid pf-videos-cols-' + currentCols;
      cards.forEach(function (c) {
        browseVideosContainer.appendChild(c);
      });
    }
  }

  // 4. Modernize Pagination Area
  var paginationArea = document.querySelector('.pagination_area');
  if (paginationArea && paginationArea.getAttribute('data-pf-cleaned') !== 'true') {
    paginationArea.setAttribute('data-pf-cleaned', 'true');
    var pageDiv = paginationArea.querySelector('div');
    if (pageDiv) {
      var childNodes = Array.from(pageDiv.childNodes);
      childNodes.forEach(function (node) {
        if (node.nodeType === Node.TEXT_NODE && node.textContent.includes('|')) {
          node.remove();
        }
      });
      pageDiv.querySelectorAll('a.link3').forEach(function (a) {
        var txt = (a.textContent || '').trim();
        if (txt.includes('next')) {
          a.textContent = 'Next →';
        } else if (txt.includes('prev')) {
          a.textContent = '← Prev';
        }
      });
    }
  }
}

/* =========================================================
   #34 JS: cleanRandomImagesDOM() — #12 R1-R4
   URL: https://www.imagefap.com/random.php
   ========================================================= */
// =========================================================
// RANDOM IMAGES PAGE ENHANCEMENT
// =========================================================
function cleanRandomImagesDOM() {
  if (!window.location.pathname.toLowerCase().includes('random.php')) return;

  // 1. Convert Legacy Blue Title to ImageFap H2 Heading
  var titleTd = document.querySelector('td[style*="background: url(img/win-fff.gif) #3366cc"], td[style*="#3366cc"]');
  if (
    titleTd &&
    titleTd.textContent.includes('Search for random images') &&
    !document.querySelector('.pf-random-heading')
  ) {
    var h2 = document.createElement('h2');
    h2.className = 'pf-random-heading';
    h2.textContent = 'Search for Random Images';
    var topTable = titleTd.closest('table');
    if (topTable && topTable.parentElement) {
      topTable.parentElement.insertBefore(h2, topTable);
      titleTd.parentElement.remove();
    }
  }

  // 2. Wrap Facets into modern Sticky Card Container (preserving nested #facets)
  var facetsUl = document.getElementById('facets');
  if (facetsUl && !facetsUl.closest('.pf-random-facets-card')) {
    var facetTable = facetsUl.closest('table[width="150"]');
    if (facetTable) {
      facetTable.classList.add('pf-random-facets-card');
      var titleFont = facetTable.querySelector('font[color="white"] b');
      if (titleFont && !facetTable.querySelector('.pf-random-facets-title')) {
        var titleDiv = document.createElement('div');
        titleDiv.className = 'pf-random-facets-title';
        titleDiv.textContent = 'Narrow Selection';
        var fontEl = titleFont.closest('font');
        if (fontEl && fontEl.parentElement) {
          fontEl.parentElement.insertBefore(titleDiv, fontEl);
          fontEl.remove();
        }
      }
      var facetBrs = facetTable.querySelectorAll('br');
      facetBrs.forEach(function (br) {
        br.remove();
      });
      var pre = facetTable.querySelector('pre');
      if (pre) pre.remove();
    }
  }

  // 3. Setup LightGallery on Random Images
  var randomContainer = document.querySelector('.msnrRandom');
  if (randomContainer && randomContainer.getAttribute('data-pf-lg-setup') !== 'true') {
    randomContainer.setAttribute('data-pf-lg-setup', 'true');
    var photoAnchors = randomContainer.querySelectorAll('a[href*="/photo/"]');

    photoAnchors.forEach(function (a, index) {
      var img = a.querySelector('img');
      if (img) {
        var thumbSrc = img.getAttribute('src') || '';
        var fullSrc = thumbSrc.replace(/\/thumb\//i, '/full/');
        a.setAttribute('data-src', fullSrc);
        a.setAttribute('data-sub-html', '<h4>Random Photo #' + (index + 1) + '</h4>');
      }
    });

    if (typeof lightGallery === 'function') {
      try {
        lightGallery(randomContainer, {
          selector: 'a[data-src]',
          download: true,
          counter: true,
          enableDrag: true,
          enableSwipe: true,
          mode: 'lg-fade',
        });
      } catch (e) {}
    }
  }

  // 4. Trigger Masonry Recalibration via standard resize event & layout call
  setTimeout(function () {
    window.dispatchEvent(new Event('resize'));
    try {
      if (typeof $ !== 'undefined' && $.fn && $.fn.masonry) {
        $('.msnrRandom').masonry('layout');
      }
    } catch (e) {}
  }, 100);
  setTimeout(function () {
    window.dispatchEvent(new Event('resize'));
    try {
      if (typeof $ !== 'undefined' && $.fn && $.fn.masonry) {
        $('.msnrRandom').masonry('layout');
      }
    } catch (e) {}
  }, 500);
}

function cleanHottestGalleriesDOM() {
  var tables = document.querySelectorAll('table[width="750"]');
  tables.forEach(function (table) {
    if (table.getAttribute('data-pf-cleaned') === 'true') return;

    var rows = table.querySelectorAll('tr');
    if (rows.length < 2) return;

    var tiles = [];
    var dateGroups = [];
    var currentGroup = { date: 'Recent Galleries', items: [] };

    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var bgcolor = row.getAttribute('bgcolor');

      // 1. Date Header Detection
      var h2 = row.querySelector('h2');
      if (h2) {
        var dateText = (h2.textContent || '').trim();
        if (dateText) {
          if (currentGroup.items.length > 0) {
            dateGroups.push(currentGroup);
          }
          currentGroup = { date: dateText, items: [] };
        }
        continue;
      }

      // 2. Featured Thumbnail Galleries (Header row + Thumb row)
      if (bgcolor === '#E5E5E5' && row.id) {
        var headerRow = row;
        var thumbRow = rows[i + 1];

        var galleryLink = headerRow.querySelector('a.link3') || headerRow.querySelector('a[href*="/gallery/"]');
        var galleryUrl = galleryLink ? galleryLink.href : '';

        var titleText = '';
        var authorText = '';
        var fontSpan = headerRow.querySelector('font span');
        if (fontSpan) {
          var boldTitle = fontSpan.querySelector('b');
          if (boldTitle) {
            titleText = (boldTitle.textContent || '').trim();
          }
          var spanText = (fontSpan.textContent || '')
            .replace(/[\r\n\t]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          var byMatch = spanText.match(/by\s+([A-Za-z0-9_\-\.]+)/i);
          if (byMatch && byMatch[1]) {
            authorText = byMatch[1].trim();
          }
        }
        if (!titleText && galleryLink) {
          titleText = (galleryLink.getAttribute('title') || galleryLink.textContent || '')
            .replace(/^View\s+/i, '')
            .trim();
        }
        if (!titleText) titleText = 'Gallery ' + headerRow.id;

        var isHD = !!headerRow.querySelector('img[src*="huge_img.gif"], img[alt*="High Definition"]');

        var dateText = '';
        var tdList = headerRow.querySelectorAll('td');
        if (tdList.length >= 3) {
          dateText = (tdList[2].textContent || '').replace(/[\r\n\t\s]+/g, ' ').trim();
        }

        if (thumbRow) {
          tiles.push(createGalleryTile({
            title: titleText,
            url: galleryUrl,
            author: authorText,
            date: formatRelativeDate(dateText),
            isHD: isHD,
            photos: Array.from(thumbRow.querySelectorAll('a[href*="/photo/"]:has(img[src])')).map(function (a) {
              return { url: a.href, src: a.querySelector('img').getAttribute('src') };
            }),
          }));
        }
        continue;
      }

      // 3. Dynamic Text Gallery Archive Links
      var archiveLink = row.querySelector('a.link3, a[href*="/gallery/"]');
      if (archiveLink && row.id && !row.querySelector('a[href*="/photo/"]')) {
        var aUrl = archiveLink.href || '';
        var catEl = row.querySelector('font[color="#FF6600"], b font');
        var aCat = catEl ? (catEl.textContent || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim() : '';

        var titleSpan = row.querySelector('font > span > span') || row.querySelector('span[style*="font-size:11px"]');
        var aTitle = titleSpan ? (titleSpan.textContent || '').trim() : '';
        if (!aTitle) {
          aTitle = (archiveLink.getAttribute('title') || archiveLink.textContent || '')
            .replace(/^View\s+/i, '')
            .trim();
        }
        aTitle = aTitle.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();

        var rightTd = row.querySelector('td[align="right"]') || row.children[row.children.length - 1];
        var aCountText = rightTd ? (rightTd.textContent || '').trim() : '';
        var numMatch = aCountText.match(/(\d+)/);
        var aPicsCount = numMatch ? numMatch[1] : aCountText;

        currentGroup.items.push({
          id: row.id,
          url: aUrl,
          title: aTitle,
          category: aCat,
          picsCount: aPicsCount
        });
      }
    }

    if (currentGroup.items.length > 0) {
      dateGroups.push(currentGroup);
    }

    if (tiles.length > 0 || dateGroups.length > 0) {
      table.setAttribute('data-pf-cleaned', 'true');
      var fragment = document.createDocumentFragment();

      // 1. Featured Masonry Stream
      if (tiles.length > 0) {
        var container = document.createElement('div');
        container.className = 'ife-grid ife-home-grid';
        tiles.forEach(function (t) {
          container.appendChild(t);
        });
        fragment.appendChild(container);
      }

      // 2. Recent Galleries Archive (3-Column Grid)
      if (dateGroups.length > 0) {
        var archiveContainer = document.createElement('div');
        dateGroups.forEach(function (group) {
          var section = document.createElement('section');
          section.className = 'ife-archive';
          section.innerHTML = '<div class="ife-section"></div><div class="ife-archive-list"></div>';
          section.firstElementChild.textContent = group.date;
          group.items.forEach(function (item) {
            var row = document.createElement('a');
            row.className = 'ife-archive-row';
            row.href = item.url;
            [item.title, item.category, item.picsCount].forEach(function (text) {
              var cell = document.createElement('span');
              cell.textContent = text || '';
              row.appendChild(cell);
            });
            section.lastElementChild.appendChild(row);
          });
          archiveContainer.appendChild(section);
        });

        fragment.appendChild(archiveContainer);
      }

      table.parentNode.insertBefore(fragment, table);
      table.remove();
    }
  });
}

// Galleries come first on the home page, and the headings get shorter.
function arrangeHome() {
  if (location.pathname !== '/') return;
  var names = [[/hottest/i, 'Hottest galleries'], [/featured member/i, 'Featured members'], [/interests/i, 'Interests'], [/latest porn videos/i, 'Latest videos']];
  document.querySelectorAll('h2').forEach(function (heading) {
    var match = names.find(function (entry) { return entry[0].test(heading.textContent); });
    if (match) heading.textContent = match[1];
  });
  var grid = document.querySelector('.ife-home-grid');
  var top = document.querySelector('.ife-chip-row');
  if (!grid || !top) return;
  var section = document.createElement('section');
  section.className = 'ife-home-top';
  var heading = Array.from(document.querySelectorAll('h2')).find(function (node) { return node.textContent === 'Hottest galleries'; });
  if (heading) section.appendChild(heading);
  section.appendChild(grid);
  top.after(section);
}

function cleanCategoriesDOM() {
  var catCells = document.querySelectorAll('td#cat, [id="cat"]');
  if (!catCells || catCells.length === 0) return;
  if (document.querySelector('.pf-categories-grid, .pf-category-grid')) return;

  var grid = document.createElement('div');
  grid.className = 'pf-categories-grid pf-category-grid';

  catCells.forEach(function (catCell) {
    var bEl = catCell.querySelector('b');
    var titleText = bEl ? bEl.textContent.trim() : '';
    if (!titleText) return;

    var linkEl = catCell.querySelector('a[href*="/pics/"]') || catCell.querySelector('a');
    var href = linkEl ? linkEl.getAttribute('href') : '';
    var img = catCell.querySelector('img');
    var imgSrc = img ? img.getAttribute('src') || '' : '';
    var altText = img ? img.getAttribute('alt') || '' : titleText;

    var iEl = catCell.querySelector('i');
    var countText = iEl ? iEl.textContent.trim() : '';

    var isNew =
      !!catCell.querySelector('span[style*="color:red"], span[style*="color: red"]') ||
      titleText.toLowerCase().includes('*new*');
    titleText = titleText.replace(/\*NEW\*/gi, '').trim();

    var card = document.createElement('a');
    card.className = 'pf-category-card';
    card.href = href ? toAbsoluteUrl(href) : '#';

    // 1. Image Thumbnail
    var imgWrap = document.createElement('div');
    imgWrap.className = 'pf-category-img-wrap';
    var imgEl = document.createElement('img');
    imgEl.src = imgSrc ? toAbsoluteUrl(imgSrc) : '';
    imgEl.alt = altText;
    imgEl.loading = 'lazy';
    imgWrap.appendChild(imgEl);
    card.appendChild(imgWrap);

    // 2. Optional *NEW* Badge
    if (isNew) {
      var badge = document.createElement('span');
      badge.className = 'pf-category-badge-new';
      badge.textContent = 'NEW';
      card.appendChild(badge);
    }

    // 3. Bottom Frosted Glass Scrim
    var scrim = document.createElement('div');
    scrim.className = 'pf-category-scrim';

    var titleSpan = document.createElement('span');
    titleSpan.className = 'pf-category-title';
    titleSpan.textContent = titleText;
    scrim.appendChild(titleSpan);

    if (countText) {
      var countSpan = document.createElement('span');
      countSpan.className = 'pf-category-count';
      countSpan.textContent = countText;
      scrim.appendChild(countSpan);
    }

    card.appendChild(scrim);
    grid.appendChild(card);
  });

  // Find the true outermost table containing all category cells
  var firstCell = catCells[0];
  var innerTable = firstCell.closest('table');
  var outerTable = innerTable && innerTable.parentElement ? innerTable.parentElement.closest('table') : null;
  if (!outerTable) {
    outerTable =
      firstCell.closest('center.expp-container > table') ||
      document.querySelector('center.expp-container > table') ||
      innerTable;
  }

  if (outerTable && outerTable.parentNode) {
    outerTable.parentNode.replaceChild(grid, outerTable);
  }
}

function upgradeThumbUrl(src) {
  if (!src) return '';
  if (src.includes('?secure=') || src.includes('&secure=')) {
    return src;
  }
  return src.replace(/\/images\/thumb\//i, '/images/grid/').replace(/\/images\/mini\//i, '/images/grid/');
}

/* =========================================================
   #35 CSS: Section 5L (line 5226–6399)
   URL: https://www.imagefap.com/profile.php?user={username}
   ========================================================= */
