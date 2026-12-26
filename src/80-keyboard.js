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

      if (e.key === 'Escape') {
        e.preventDefault();
        if (document.getElementById('pf-grid-info-modal')?.classList.contains('open')) {
          toggleGridInfoModal();
        } else if (document.getElementById('pf-info-modal')?.classList.contains('open')) {
          toggleInfoModal();
        } else if (isGridOpen) {
          closeGridModal();
        } else if (document.getElementById('pf-tb-filmstrip')?.getAttribute('aria-expanded') === 'true') {
          setFilmstripMenuOpen(false, true);
        } else {
          closeNativeLightbox();
        }
        return;
      }

      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) return;
      if (activeEl?.closest('#pf-filmstrip-menu') ||
          ((activeEl?.matches('#pf-tb-filmstrip, #pf-tb-save-all, #pf-filmstrip-scrubber-expand, #pf-filmstrip-sheet-handle, .pf-glider-item') ||
            activeEl?.closest('#pf-grid-download-bar')) &&
            (e.key === ' ' || e.key === 'Enter'))) return;

      if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        toggleGridModal();
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        if (isGridOpen) toggleGridInfoModal();
        else toggleInfoModal();
        return;
      }
      if (!isLightboxOpen) return;

      if (activeEl?.matches('.pf-glider-item') && (!isVerticalFilmstrip() || activeEl.closest('[data-filmstrip-sheet="true"]')) &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;

      // Navigation: ArrowLeft / ArrowRight
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        lightboxNext();
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        lightboxPrev();
        return;
      }

      // Hotkey Space / P: Toggle Slideshow
      if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        toggleSlideshow();
        return;
      }

      // Hotkey + / -: Zoom
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomIn();
        return;
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomOut();
        return;
      }

      // Hotkey A: Original Size
      if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        toggleOriginalSize();
        return;
      }

      // Hotkey / or \ or D or S: Download / Save Current Photo
      if (e.key === '/' || e.key === '\\' || e.key === 'd' || e.key === 'D' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        downloadCurrentPhoto();
        return;
      }

    },
    true,
  );

  document.addEventListener(
    'error',
    function (e) {
      if (e.target && e.target.tagName && e.target.tagName.toLowerCase() === 'img') {
        // The viewer owns its full-image -> thumbnail fallback. Do not replace
        // its URL during capture, before its own error handler can run.
        if (e.target.id === 'pf-lightbox-img' || e.target.closest('.pf-filmstrip-preview')) return;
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

