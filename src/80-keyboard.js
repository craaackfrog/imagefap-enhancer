function initGalleryListeners() {
  document.addEventListener(
    'keydown',
    function (e) {
      var activeEl = document.activeElement;
      if (activeEl?.closest('.pf-dl-review[open]')) return;
      if (e.key === 'Escape' && downloadHistoryOpen && activeEl?.closest('#pf-grid-download-bar')) {
        e.preventDefault();
        closeDownloadHistory();
        return;
      }
      if (e.key === 'Escape' && downloadQueueExpanded && activeEl?.closest('#pf-grid-download-bar')) {
        e.preventDefault();
        downloadQueueExpanded = false;
        updateGridDownloadBar();
        document.getElementById('pf-btn-dl-queue')?.focus();
        return;
      }
      if (e.key === 'Escape' && activeBatchDownload && activeEl?.closest('#pf-grid-download-bar')) {
        e.preventDefault();
        closeDownloadHistory();
        return;
      }
      if (!isLightboxOpen && !isGridOpen) return;

      // The browser closes this menu on Esc.
      if (activeEl?.closest('#ife-favorite-menu')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (isGridOpen) closeGridModal();
        else if (document.getElementById('pf-lightbox-modal').classList.contains('info')) toggleViewerInfo();
        else closeNativeLightbox();
        return;
      }

      // The slider and the thumbnails use the arrow keys themselves.
      if (activeEl?.matches('input:not([type="checkbox"]), textarea, .pf-glider-item') && /^(Arrow|Home|End)/.test(e.key)) return;
      if (activeEl?.matches('input:not([type="range"], [type="checkbox"]), textarea')) return;
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey && e.key === ' ') return;
      // A button reached with Tab keeps Space and Enter.
      if (activeEl?.matches('button, a, input') && activeEl.closest('#pf-lightbox-modal, #pf-grid-modal, #pf-grid-download-bar') &&
          (e.key === ' ' || e.key === 'Enter')) return;

      var key = e.key.toLowerCase();
      var action = key === 'g' ? toggleGridModal : isLightboxOpen && !isGridOpen && {
        arrowleft: lightboxPrev, arrowright: lightboxNext,
        ' ': toggleSlideshow, p: toggleSlideshow,
        f: favoriteCurrentPhoto, o: toggleViewerInfo, h: toggleViewerInfo, v: openPhotoGallery,
        s: downloadCurrentPhoto, d: downloadCurrentPhoto, '/': downloadCurrentPhoto, '\\': downloadCurrentPhoto,
        a: toggleOriginalSize, 0: function () { zoomViewer(1); },
        '+': function () { zoomViewer(currentZoomLevel * 1.4); }, '=': function () { zoomViewer(currentZoomLevel * 1.4); },
        '-': function () { zoomViewer(currentZoomLevel / 1.4); }, _: function () { zoomViewer(currentZoomLevel / 1.4); },
      }[key];
      if (!action) return;
      e.preventDefault();
      action();
    },
    true,
  );

  document.addEventListener(
    'error',
    function (e) {
      if (e.target && e.target.tagName && e.target.tagName.toLowerCase() === 'img') {
        // The viewer owns its full-image -> thumbnail fallback. Do not replace
        // its URL during capture, before its own error handler can run.
        if (e.target.id === 'pf-lightbox-img' || e.target.closest('#ife-view-peek')) return;
        if (e.target.closest && (e.target.closest('#pf-lightbox-modal') || e.target.closest('#pf-grid-modal'))) {
          var fallbackSrc = ifFallBackImage;
          if (e.target.src !== fallbackSrc) {
            e.target.src = fallbackSrc;
          }
        }
      }
    },
    true,
  );
}

