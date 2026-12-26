// ===================== [MENU COMMANDS & DOWNLOAD STATUS] =====================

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
  refreshPaletteDownloads();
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

