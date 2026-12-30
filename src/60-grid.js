// ===================== [PHOTO GRID] =====================
// Every photo of a gallery on one screen: open one, or pick several to download.

var isGridOpen = false;
const GRID_SIZES = [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']];

function buildGridModalDOM() {
  if (document.getElementById('pf-grid-modal')) return;
  var modal = document.createElement('div');
  modal.id = 'pf-grid-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-labelledby', 'pf-grid-title');
  modal.innerHTML = `
    <header>
      <div><h2 id="pf-grid-title">Gallery</h2><p id="pf-grid-progress" role="status"></p></div>
      <div class="ds-seg ds-root" role="group" aria-label="Thumbnail size" style="--n:${GRID_SIZES.length}"><i></i>${GRID_SIZES.map(function (size) {
        return `<button type="button" data-grid-size="${size[0]}">${size[1]}</button>`;
      }).join('')}</div>
      <button type="button" class="ife-chip" id="pf-btn-select-10">Select 10</button>
      <button type="button" class="ife-chip" id="pf-btn-select-all">Select all</button>
      ${ifeIconButton('pf-grid-close', 'x', 'Close grid')}
    </header>
    <div id="pf-grid-body"><div id="pf-grid-masonry"></div></div>
  `;
  document.body.appendChild(modal);

  document.getElementById('pf-grid-close').addEventListener('click', closeGridModal);
  modal.querySelector('.ds-seg').addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (button) setGridSize(button.dataset.gridSize);
  });
  var grid = document.getElementById('pf-grid-masonry');
  grid.addEventListener('click', function (event) {
    var card = event.target.closest('button')?.parentElement;
    if (card) jumpToGridSlide(Number(card.dataset.index), card);
  });
  grid.addEventListener('change', function (event) {
    var index = Number(event.target.closest('.pf-grid-card').dataset.index);
    if (event.target.checked) selectedGridIndices.add(index);
    else selectedGridIndices.delete(index);
    updateGridCardSelectionUI();
    updateGridDownloadBar();
    updateSelectButtonsLabels();
  });
  setGridSize(GM_getValue('pfGridSize', 'medium'));
}

function setGridSize(size) {
  if (!GRID_SIZES.some(function (option) { return option[0] === size; })) size = 'medium';
  GM_setValue('pfGridSize', size);
  var modal = document.getElementById('pf-grid-modal');
  modal.dataset.size = size;
  modal.querySelectorAll('[data-grid-size]').forEach(function (button) {
    button.setAttribute('aria-pressed', String(button.dataset.gridSize === size));
  });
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
  var ctx = activeFetchContext;
  var count = currentLightboxItems.length.toLocaleString();
  var total = ctx?.totalVerified ? ctx.expectedCount.toLocaleString() : '';
  var loaded = total ? count + ' of ' + total + ' loaded' : count + ' photos loaded';
  if (message) progress.textContent = message;
  else if (ctx?.isComplete) progress.textContent = count + (count === '1' ? ' photo' : ' photos');
  else if (ctx?.stopped || ctx?.blocked) progress.textContent = loaded + ' · Loading paused';
  else progress.textContent = currentLightboxItems.length ? loaded : 'Loading…';
}

function openGridModal(allowEmpty) {
  if (!allowEmpty && !currentLightboxItems.length) return;
  if (isSlideshowPlaying) stopSlideshow();
  buildGridModalDOM();
  isGridOpen = true;
  document.getElementById('pf-grid-modal').classList.add('open');
  document.getElementById('pf-grid-title').textContent = currentGalleryTitle || 'Gallery';
  document.getElementById('pf-grid-body').scrollTop = 0;
  renderPhotoGrid(true);
  document.querySelector('.pf-grid-card.active')?.scrollIntoView({ block: 'center' });
  updateSelectButtonsLabels();
  updateGridDownloadBar();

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
  document.getElementById('pf-grid-modal')?.classList.remove('open');
  if (isGridOpen && !isLightboxOpen) {
    galleryLaunchId++;
    cancelGalleryFetchContext(activeFetchContext);
    hideOverlay();
  }
  isGridOpen = false;
  updateGridDownloadBar();
  if (isLightboxOpen) resetHudAutohide();
}

function toggleGridModal() {
  if (isGridOpen) closeGridModal();
  else openGridModal();
}

function jumpToGridSlide(index, card) {
  if (!currentLightboxItems[index]) return;
  var origin = card.getBoundingClientRect();
  if (isLightboxOpen) renderLightboxSlide(index);
  else openNativeLightbox(currentLightboxItems, index);
  // The photo grows out of the grid tile.
  viewerOrigin = origin;
  closeGridModal();
}

function createPhotoCard(item, index) {
  var card = document.createElement('div');
  card.className = 'ife-tile pf-grid-card';
  card.dataset.index = String(index);
  var name = 'photo ' + ((activeFetchContext?.resultOffset || 0) + index + 1);
  card.innerHTML = `<button type="button" aria-label="Open ${name}"><img loading="lazy" alt=""></button>
    <label><input type="checkbox" class="pf-grid-checkbox" aria-label="Select ${name}"></label>`;
  var img = card.querySelector('img');
  var small = item.thumb || item.src;
  img.addEventListener('error', function () { img.src = small; }, { once: true });
  img.src = upgradeThumbUrl(small);
  return card;
}

function renderPhotoGrid(forceRebuild) {
  var grid = document.getElementById('pf-grid-masonry');
  if (!grid) return;
  if (forceRebuild || grid.children.length > currentLightboxItems.length) grid.replaceChildren();
  for (var i = grid.children.length; i < currentLightboxItems.length; i++) {
    grid.appendChild(createPhotoCard(currentLightboxItems[i], i));
  }
  Array.from(grid.children).forEach(function (card, index) {
    card.classList.toggle('active', isLightboxOpen && index === currentLightboxIndex);
  });
  updateGridCardSelectionUI();
}
