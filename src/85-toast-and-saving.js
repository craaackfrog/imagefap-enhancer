// ===================== [SINGLE-GALLERY LIGHTBOX HELPERS] =====================

function readFirstGalleryPhotoId(doc) {
  var links = doc?.querySelectorAll(
    "ul.thumbs li a, #_navi_cavi a, td[id] a[href*='/photo/'], #gallery a[href*='/photo/'], .gal_thumb",
  );
  for (var link of links || []) {
    var match = galRegex.exec(link.getAttribute('href') || '');
    if (match) return match[1];
  }
  return '';
}

function fetchFirstPhotoId(pageUrl, callback) {
  var absoluteUrl = pageUrl.indexOf('http') === 0 ? pageUrl : 'https://www.imagefap.com' + pageUrl;

  GM_xmlhttpRequest({
    method: 'GET',
    url: absoluteUrl,
    timeout: 20000,
    onload: function (response) {
      var parser = new DOMParser();
      var doc = parser.parseFromString(response.responseText, 'text/html');
      var blockReason = getGalleryFetchBlockReason(response, doc);
      if (response.status !== 200 || blockReason) {
        callback(null, blockReason);
        return;
      }
      var photoId = readFirstGalleryPhotoId(doc);
      if (!photoId) console.warn("Powerfap: couldn't find a photo id on next gallery page", absoluteUrl);
      callback(photoId || null, null, photoId ? readGalleryAlbumUploader(doc) : '');
    },
    onerror: function () {
      console.warn('Powerfap: fetch error on next gallery page', absoluteUrl);
      callback(null);
    },
    ontimeout: function () { callback(null, 'The album request timed out.'); },
  });
}

// ===================== [TOAST / TITLE BAR UI] =====================

function updateInlineTitle() {
  var titleText = currentGalleryTitle;
  if (!titleText) {
    titleText = extractPageTitleForElement(document.body);
  }
  if (!titleText) return;

  var el = document.getElementById('fap-gal');
  var lgUid = el ? el.getAttribute('lg-uid') : null;
  var itemCount =
    window.lgData && window.lgData[lgUid] && window.lgData[lgUid].items ? window.lgData[lgUid].items.length : 0;

  if (itemCount > 0) {
    titleText += ' (' + itemCount + ' images)';
  }

  var existing = document.getElementById('pf-inline-title');
  if (existing) {
    existing.textContent = titleText;
    return;
  }

  var counter = document.getElementById('lg-counter') || document.querySelector('.lg-toolbar');
  if (counter) {
    var titleEl = document.createElement('span');
    titleEl.id = 'pf-inline-title';
    titleEl.textContent = titleText;
    if (counter.id === 'lg-counter') {
      counter.parentNode.insertBefore(titleEl, counter.nextSibling);
    } else {
      counter.appendChild(titleEl);
    }
  }
}

function showToast(message, { variant = '', duration = 3200 } = {}) {
  var toast = document.getElementById('pf-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'pf-toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  if (variant) toast.dataset.variant = variant;
  else delete toast.dataset.variant;
  toast.textContent = message;

  if (toast._hideTimer) clearTimeout(toast._hideTimer);

  setTimeout(function () {
    toast.classList.add('show');
  }, 10);
  toast._hideTimer = setTimeout(function () {
    toast.classList.remove('show');
  }, duration);
}

// ===================== [DOWNLOAD HANDLING] =====================

function setupDownloadInterceptor() {
  document.addEventListener(
    'click',
    function (e) {
      var target = e.target.closest && e.target.closest('#lg-download');
      if (!target) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      var url = target.getAttribute('href');
      var activeItem = null;
      var activeIndex = 0;

      var el = document.getElementById('fap-gal');
      var lgUid = el ? el.getAttribute('lg-uid') : null;
      if (window.lgData && window.lgData[lgUid]) {
        var instance = window.lgData[lgUid];
        if (instance.items && typeof instance.index === 'number' && instance.items[instance.index]) {
          activeItem = instance.items[instance.index];
          activeIndex = instance.index;
          if (!url || url === 'javascript:void(0)' || url === '#' || url.indexOf('/photo/') !== -1) {
            url = activeItem.src;
          }
        }
      }

      if (!activeItem && typeof currentLightboxItems !== 'undefined' && currentLightboxItems[currentLightboxIndex]) {
        activeItem = currentLightboxItems[currentLightboxIndex];
        activeIndex = currentLightboxIndex;
        if (!url || url === 'javascript:void(0)' || url === '#' || url.indexOf('/photo/') !== -1) {
          url = activeItem.src;
        }
      }

      if (!url || url === 'javascript:void(0)' || url === '#') {
        console.warn('Powerfap: could not determine image URL for download');
        return;
      }

      downloadImage(url, activeItem, activeIndex);
    },
    true,
  );
}

function downloadImage(url, item, index) {
  var filename = buildPhotoDownloadPath(item || { src: url }, index || 0);
  downloadSingleFile(url, filename);
}

function downloadImageFallback(url, filename) {
  GM_xmlhttpRequest({
    method: 'GET',
    url: url,
    responseType: 'blob',
    onload: function (response) {
      var blobUrl = URL.createObjectURL(response.response);
      var a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    },
    onerror: function (err) {
      console.error('Powerfap: download fallback failed', err);
      alert('Could not download image.');
    },
  });
}

// Replace broken images with userscript icon
document.addEventListener(
  'error',
  function (e) {
    var target = e.target;
    if (target.tagName && target.tagName.toLowerCase() === 'img') {
      // Avoid showing the replacement picture inside the lightbox or grid
      if (target.id === 'pf-lightbox-img' || (target.closest && (target.closest('#pf-lightbox-modal') || target.closest('#pf-grid-modal') || target.closest('.lg-outer')))) {
        return;
      }

      // Prevent infinite loops if the fallback icon also fails to load
      var fallbackIcon = ifFallBackImage;
      if (target.src !== fallbackIcon) {
        target.src = fallbackIcon;
        target.title = 'Image not found';
      }
    }
  },
  true,
); // Use capture phase because error events don't bubble

// Ensure reCAPTCHA renders properly on Auth pages if delayed or uninitialized
(function checkRecaptcha() {
  try {
    var path = window.location.pathname.toLowerCase();
    if (path.includes('login.php') || path.includes('signup.php') || path.includes('password.php')) {
      var rc = document.querySelector('.g-recaptcha');
      if (rc && !rc.querySelector('iframe')) {
        if (!document.querySelector('script[src*="recaptcha/api.js"]')) {
          var s = document.createElement('script');
          s.src = 'https://www.google.com/recaptcha/api.js';
          s.async = true;
          s.defer = true;
          document.head.appendChild(s);
        }
      }
    }
  } catch (e) {}
})();
