// ===================== [MENU COMMANDS & DOWNLOAD DIALOG] =====================

function setupMenuCommands() {
  if (typeof GM_registerMenuCommand === 'undefined') return;
  GM_registerMenuCommand('Command palette', openPalette);
}

function applyProfileWallpaperMaskPreference() {
  document.body.classList.toggle('pf-profile-wallpaper-masked', pfMaskProfileWallpaper);
}

function updateToolsDownloadStatus() {
  var paused = downloadQueueNeedsResume && !activeDownloadBatch && pendingDownloadBatches.length > 0;
  var batch = activeDownloadBatch || (paused ? pendingDownloadBatches[0] : null);
  var progress = batch?.transferProgress;
  var total = progress?.total || batch?.targets?.length || batch?.count || 0;
  var saved = progress?.saved ?? (paused ? countSavedDownloads(batch) : 0);
  var label = '';
  if (paused) label = 'Downloads paused';
  else if (progress?.total) label = saved.toLocaleString() + ' of ' + total.toLocaleString() + ' saved';
  else if (batch) label = 'Preparing download…';

  downloadStatusLabel = label;
}

function openDownloadDialog() {
  var dialog = document.getElementById('pf-download-dialog');
  var bar = document.getElementById('pf-grid-download-bar');
  if (!dialog || !bar || dialog.open) return;

  restorePersistentDownloadHistory();
  resetDownloadHistorySearch();
  dialog.showModal();
  dialog.appendChild(bar);
  updateGridDownloadBar();
  document.getElementById('pf-btn-dl-close-history')?.focus();
}

function setupDownloadDialog() {
  document.getElementById('pf-download-dialog')?.addEventListener('cancel', function (e) {
    e.preventDefault();
    closeDownloadHistory();
  });
}

function requestDownloadPause() {
  if (!activeDownloadBatch || !activeBatchDownload || activeBatchDownload.signal.aborted || downloadPauseRequested) return;
  downloadPauseRequested = true;
  updateGridDownloadBar();
  if (!activeDownloadBatch.fileInProgress) activeBatchDownload.abort();
}

function resumeDownloadQueue() {
  if (activeBatchDownload || !downloadQueueNeedsResume || !pendingDownloadBatches.length) return;
  downloadQueueNeedsResume = false;
  downloadHistoryOpen = false;
  downloadPanelMinimized = false;
  startNextDownloadBatch(true);
}

