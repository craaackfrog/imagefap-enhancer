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
