// ===================== [MASONRY GRID MODAL & QUICK JUMP] =====================

var currentGridCols = 4;
var isGridOpen = false;
var gridOriginalLoader = null;

function buildGridModalDOM() {
  if (!document.getElementById('pf-grid-download-bar')) {
    document.body.insertAdjacentHTML('beforeend', batchDownloadMarkup);
  }
  if (document.getElementById('pf-grid-modal')) {
    var controls = document.getElementById('pf-grid-controls');
    if (controls && !document.getElementById('pf-btn-grid-info')) {
      var infoBtn = document.createElement('button');
      infoBtn.type = 'button';
      infoBtn.className = 'pf-col-btn';
      infoBtn.id = 'pf-btn-grid-info';
      infoBtn.textContent = 'INFO';
      controls.insertBefore(infoBtn, controls.firstChild);
    }
    setupGridModalEvents();
    setupGridDownloadEvents();
    return;
  }

  var modal = document.createElement('div');
  modal.id = 'pf-grid-modal';
  modal.innerHTML = `
    <div id="pf-grid-header">
      <div>
        <div id="pf-grid-title">Gallery Grid</div>
        <div id="pf-grid-progress" role="status"></div>
      </div>
      <div id="pf-grid-controls">
        <button type="button" class="pf-col-btn" id="pf-btn-grid-info">INFO</button>
        <button type="button" class="pf-col-btn" id="pf-btn-select-10">Select 10</button>
        <button type="button" class="pf-col-btn" id="pf-btn-select-all">Select All</button>
        <button type="button" class="pf-col-btn" data-cols="2">2 Cols</button>
        <button type="button" class="pf-col-btn" data-cols="3">3 Cols</button>
        <button type="button" class="pf-col-btn active" data-cols="4">4 Cols</button>
        <button type="button" id="pf-grid-close" title="Close Grid (Esc)">&times;</button>
      </div>
    </div>
    <div id="pf-grid-body">
      <div id="pf-grid-masonry" class="cols-4"></div>
    </div>
    <button type="button" id="pf-scroll-top" title="Scroll to Top">
      <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
    </button>
  `;
  document.body.appendChild(modal);

  setupGridModalEvents();
  setupGridDownloadEvents();
}

function setupGridModalEvents() {
  var modal = document.getElementById('pf-grid-modal');
  if (!modal) return;

  var gridInfoBtn = document.getElementById('pf-btn-grid-info');
  if (gridInfoBtn && !gridInfoBtn.getAttribute('data-pf-bound')) {
    gridInfoBtn.setAttribute('data-pf-bound', 'true');
    gridInfoBtn.addEventListener('click', toggleGridInfoModal);
  }

  var closeBtn = document.getElementById('pf-grid-close');
  if (closeBtn && !closeBtn.getAttribute('data-pf-bound')) {
    closeBtn.setAttribute('data-pf-bound', 'true');
    closeBtn.addEventListener('click', closeGridModal);
  }

  var colBtns = modal.querySelectorAll('.pf-col-btn');
  colBtns.forEach(function (btn) {
    if (!btn.getAttribute('data-pf-bound')) {
      btn.setAttribute('data-pf-bound', 'true');
      btn.addEventListener('click', function () {
        var cols = parseInt(this.getAttribute('data-cols'), 10) || 4;
        setGridColumns(cols);
      });
    }
  });

  var gridBody = document.getElementById('pf-grid-body');
  var scrollTopBtn = document.getElementById('pf-scroll-top');
  if (gridBody && scrollTopBtn && !scrollTopBtn.getAttribute('data-pf-bound')) {
    scrollTopBtn.setAttribute('data-pf-bound', 'true');
    gridBody.addEventListener('scroll', function () {
      if (gridBody.scrollTop > 300) {
        scrollTopBtn.classList.add('visible');
      } else {
        scrollTopBtn.classList.remove('visible');
      }
    });
    scrollTopBtn.addEventListener('click', function () {
      gridBody.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

function openGalleryGrid(galId, title, downloadAlbum) {
  if (!/^[1-9]\d*$/.test(galId || '')) {
    showToast('Could not identify this album.');
    return;
  }
  preRun(null, galId, title, 0, {
    openInGrid: true,
    startFromFirst: true,
    loadAround: true,
    downloadAlbum: downloadAlbum,
  });
}

function updateGridProgress(message) {
  if (!isGridOpen) return;
  var progress = document.getElementById('pf-grid-progress');
  if (!progress) return;
  var ctx = activeFetchContext;
  var count = currentLightboxItems.length.toLocaleString();
  var total = ctx?.totalVerified ? ctx.expectedCount.toLocaleString() : '';
  var loaded = total ? count + ' of ' + total + ' loaded' : count + ' photos loaded';
  if (message) progress.textContent = message;
  else if (ctx?.isComplete) progress.textContent = count + (count === '1' ? ' photo' : ' photos');
  else if (ctx?.stopped || ctx?.blocked) progress.textContent = loaded + ' · Loading paused';
  else progress.textContent = currentLightboxItems.length ? loaded : 'Loading album…';
}

function openGridModal(allowEmpty) {
  buildGridModalDOM();
  if (!allowEmpty && !currentLightboxItems.length) return;

  var modal = document.getElementById('pf-grid-modal');
  if (modal) {
    modal.classList.add('open');
    isGridOpen = true;
  }

  setGridColumns(4); // Default to 4 columns every time opened
  renderGridMasonry(true);
  var gridBody = document.getElementById('pf-grid-body');
  if (gridBody) gridBody.scrollTop = 0;
  updateSelectButtonsLabels();
  updateGridDownloadBar();

  var titleEl = document.getElementById('pf-grid-title');
  if (titleEl && currentGalleryTitle) {
    titleEl.textContent = currentGalleryTitle;
  }
  var ctx = activeFetchContext;
  if (isActiveGalleryFetchContext(ctx) && !ctx.blocked && !ctx.stopped) {
    ctx.loadAround = true;
    ctx.loadGrid = true;
    if (ctx.isComplete && !ctx.gridTotalChecked) {
      ctx.isComplete = false;
      isCurrentGalleryFullyLoaded = false;
    }
    fetchNextBatch(ctx);
  }
  updateGridProgress();
}

function closeGridModal() {
  gridOriginalLoader?.disconnect();
  gridOriginalLoader = null;
  var gridInfoModal = document.getElementById('pf-grid-info-modal');
  if (gridInfoModal) gridInfoModal.classList.remove('open');
  var modal = document.getElementById('pf-grid-modal');
  if (modal) modal.classList.remove('open');
  if (isGridOpen && !isLightboxOpen) {
    galleryLaunchId++;
    cancelGalleryFetchContext(activeFetchContext);
    hideOverlay();
  }
  isGridOpen = false;
  updateGridDownloadBar();
}

function buildGridInfoModal() {
  if (document.getElementById('pf-grid-info-modal')) return;

  var modal = document.createElement('div');
  modal.id = 'pf-grid-info-modal';
  modal.innerHTML = `
    <div class="pf-info-card">
      <div class="pf-info-header">
        <h2>MASONRY GRID CONTROLS</h2>
      </div>
      <div class="pf-info-body">
        <div class="pf-info-grid">
          <div class="pf-info-col">
            <div class="pf-info-col-title">SELECTION & DOWNLOAD</div>
            <div class="pf-shortcut-row"><kbd>Click Card</kbd><span>Select / Deselect Photo</span></div>
            <div class="pf-shortcut-row"><kbd>Select 10</kbd><span>Batch 10 Photos at a time</span></div>
            <div class="pf-shortcut-row"><kbd>Select All</kbd><span>Select / Deselect Entire Gallery</span></div>
            <div class="pf-shortcut-row"><kbd>Download</kbd><span>Instant Multi-Worker ZIP</span></div>
          </div>
          <div class="pf-info-col">
            <div class="pf-info-col-title">VIEW & NAVIGATION</div>
            <div class="pf-shortcut-row"><kbd>2 / 3 / 4</kbd><span>Switch Column Density</span></div>
            <div class="pf-shortcut-row"><kbd>Click Img</kbd><span>Open Lightbox on Photo</span></div>
            <div class="pf-shortcut-row"><kbd>Esc</kbd><span>Close Grid / Back to Lightbox</span></div>
            <div class="pf-shortcut-row"><kbd>Scroll</kbd><span>Bottom-Right Top Button</span></div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.addEventListener('click', function (e) {
    if (e.target === modal) toggleGridInfoModal();
  });
}

function toggleGridInfoModal() {
  buildGridInfoModal();
  var modal = document.getElementById('pf-grid-info-modal');
  if (!modal) return;
  modal.classList.toggle('open');
}

function toggleGridModal() {
  if (isGridOpen) {
    closeGridModal();
  } else {
    openGridModal();
  }
}

function setGridColumns(cols) {
  var container = document.getElementById('pf-grid-masonry');
  var hasColumns = container && container.querySelectorAll('.pf-masonry-column').length === cols;
  var colsChanged = currentGridCols !== cols || !hasColumns;
  currentGridCols = cols;

  if (container && colsChanged) {
    container.innerHTML = '';
    for (var i = 0; i < cols; i++) {
      var colDiv = document.createElement('div');
      colDiv.className = 'pf-masonry-column';
      container.appendChild(colDiv);
    }
    renderGridMasonry(true);
  }

  var colBtns = document.querySelectorAll('#pf-grid-modal .pf-col-btn');
  colBtns.forEach(function (btn) {
    var num = parseInt(btn.getAttribute('data-cols'), 10);
    if (num === cols) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

function createGridOriginalLoader(root) {
  if (!root || typeof IntersectionObserver !== 'function') return null;

  var pending = new Set();
  var inFlight = new Set();
  var disconnected = false;
  var observer = new IntersectionObserver(function (entries) {
    if (disconnected) return;
    entries.forEach(function (entry) {
      if (entry.isIntersecting) pending.add(entry.target);
      else pending.delete(entry.target);
    });
    loadNext();
  }, { root: root });

  function loadNext() {
    while (pending.size && inFlight.size < 3) {
      var preview = pending.values().next().value;
      pending.delete(preview);
      observer.unobserve(preview);
      if (preview.isConnected) loadOriginal(preview);
    }
  }

  function loadOriginal(preview) {
    var source = preview.dataset.pfGridOriginal;
    var original = new Image();
    original.alt = preview.alt;
    original.decoding = 'async';

    function finish(loaded) {
      if (!inFlight.delete(finish)) return;
      clearTimeout(timeout);
      original.onload = null;
      original.onerror = null;
      // Swap in the loaded image itself so the card keeps its preview during the request.
      if (loaded && preview.isConnected && preview.dataset.pfGridOriginal === source) {
        original.dataset.pfGridOriginal = source;
        preview.replaceWith(original);
      } else {
        original.removeAttribute('src');
      }
      loadNext();
    }

    inFlight.add(finish);
    var timeout = setTimeout(function () { finish(false); }, 12000);
    original.onload = function () { finish(true); };
    original.onerror = function () { finish(false); };
    original.src = source;
  }

  return {
    observe: function (preview) { observer.observe(preview); },
    disconnect: function () {
      disconnected = true;
      observer.disconnect();
      pending.clear();
      inFlight.forEach(function (finish) { finish(false); });
    },
  };
}

function renderGridMasonry(forceRebuild) {
  var container = document.getElementById('pf-grid-masonry');
  if (!container) return;

  var columns = container.querySelectorAll('.pf-masonry-column');
  if (columns.length === 0) {
    setGridColumns(currentGridCols);
    return;
  }

  var items = currentLightboxItems || [];
  var currentIndex = isLightboxOpen ? currentLightboxIndex : -1;

  var existingCardCount = container.querySelectorAll('.pf-grid-card').length;

  if (forceRebuild || existingCardCount > items.length) {
    gridOriginalLoader?.disconnect();
    gridOriginalLoader = null;
    columns.forEach(function (col) {
      col.innerHTML = '';
    });
    existingCardCount = 0;
  }
  if (isGridOpen && !gridOriginalLoader && items.length) {
    gridOriginalLoader = createGridOriginalLoader(document.getElementById('pf-grid-body'));
  }

  for (var index = existingCardCount; index < items.length; index++) {
    (function (i) {
      var item = items[i];
      var card = document.createElement('div');
      card.className =
        'pf-grid-card' + (i === currentIndex ? ' active' : '') + (selectedGridIndices.has(i) ? ' selected' : '');
      card.setAttribute('data-index', i);

      var chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'pf-grid-checkbox';
      chk.checked = selectedGridIndices.has(i);

      chk.addEventListener('click', function (e) {
        e.stopPropagation();
      });

      chk.addEventListener('change', function (e) {
        e.stopPropagation();
        if (this.checked) {
          selectedGridIndices.add(i);
          card.classList.add('selected');
        } else {
          selectedGridIndices.delete(i);
          card.classList.remove('selected');
        }
        updateGridDownloadBar();
        updateSelectButtonsLabels();
      });

      var img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = '';
      img.src = item.thumb || item.src;

      card.appendChild(chk);
      card.appendChild(img);

      card.addEventListener('click', function () {
        jumpToGridSlide(i);
      });

      // Round-robin distribution avoids race conditions with lazy loaded image heights and hidden modal states
      var targetCol = columns[i % columns.length];
      targetCol.appendChild(card);
    })(index);
  }

  var cards = container.querySelectorAll('.pf-grid-card');
  cards.forEach(function (card) {
    var index = Number(card.getAttribute('data-index'));
    card.classList.toggle('active', index === currentIndex);
    var item = items[index];
    var image = card.querySelector('img');
    if (gridOriginalLoader && image && item.src && item.src !== item.thumb && image.dataset.pfGridOriginal !== item.src) {
      image.dataset.pfGridOriginal = item.src;
      gridOriginalLoader.observe(image);
    }
  });
}

