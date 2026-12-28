// ===================== [PALETTE: QUEUE AND HISTORY] =====================
// The download queue and history as a page of the palette. Each download opens a page with its actions.

function getQueueDownloadRow(batch) {
  var isActive = batch === activeDownloadBatch;
  var sub = isActive ? (downloadPauseRequested ? 'Pausing…' : downloadStatusLabel) : describeQueuedDownload(batch);
  var eta = isActive ? document.getElementById('pf-dl-eta')?.textContent : '';
  return {
    id: 'queue-' + batch.id, icon: batch.paused ? 'pause' : 'save', title: batch.title, sub: sub, words: getDownloadPlace(batch), view: 'download',
    detail: (isActive ? [batch.transferStatus, eta, getDownloadPlace(batch)] : [sub]).filter(Boolean).join(' · '),
  };
}

function getHistoryDownloadRow(record) {
  var date = Number.isFinite(record.completedAt) ? new Date(record.completedAt) : null;
  return {
    id: 'history-' + record.historyKey, icon: record.failures.length ? 'info' : 'check', title: record.title, words: getDownloadPlace(record), view: 'download',
    sub: [record.summary, date?.toLocaleDateString(undefined, { dateStyle: 'medium' })].filter(Boolean).join(' · '),
    detail: [record.summary, date?.toLocaleString(), getDownloadPlace(record)].filter(Boolean).join(' · '),
  };
}

function readDownloadGroups() {
  var groups = [];
  if (activeDownloadBatch) groups.push(['Downloading', [getQueueDownloadRow(activeDownloadBatch)]]);
  var waiting = pendingDownloadBatches.map(getQueueDownloadRow);
  if (downloadQueueNeedsResume && !activeDownloadBatch && waiting.length) waiting.unshift(getResumeRow());
  groups.push(['Waiting', waiting.length ? waiting : [{ id: 'no-queue', icon: 'save', title: 'No galleries waiting', isEmpty: true }]]);
  if (!activeDownloadBatch && !waiting.length) groups.push(['How to download', getDownloadHelpRows()]);

  var isArmed = PALETTE.armed === 'clear-history';
  groups.push(['Download history', downloadBatchHistory.length ? [{
    id: 'clear-history', icon: 'x', title: isArmed ? 'Clear all history?' : 'Clear history', sub: isArmed ? 'Press again to confirm' : 'The files stay',
    detail: 'Forgets every finished download. The files on your computer stay.', words: 'delete downloads', isDanger: true,
    action: isArmed ? 'Yes, clear' : 'Clear', run: function () { confirmPaletteItem('clear-history', clearDownloadHistory); },
  }].concat(downloadBatchHistory.map(getHistoryDownloadRow)) : [{ id: 'no-history', icon: 'check', title: 'No gallery downloads yet', isEmpty: true }]]);
  return groups;
}

// This page only follows downloads, so an empty queue says where they start.
function getDownloadHelpRows() {
  return [
    { id: 'help-one', icon: 'images', title: 'One gallery', sub: 'Open a photo, then Save all', isEmpty: true,
      detail: 'Open any photo of the gallery and click Save all in the viewer. The gallery shows up here, where you can pause or cancel it.' },
    { id: 'help-many', icon: 'folder', title: 'Several galleries', sub: 'Select, on a Galleries page or in a favorites folder', isEmpty: true,
      detail: 'On the Galleries page of a member, or in a folder of favorite galleries, click Select, pick the galleries and click Download. They wait here and download one at a time.' },
  ];
}

function getResumeRow() {
  return { id: 'resume', icon: 'play', title: 'Resume downloads', sub: 'The queue is paused', action: 'Resume', run: resumeDownloadQueue };
}

// The page of one download, or null when it is no longer there.
function readDownloadActions(id) {
  var batch = [activeDownloadBatch].concat(pendingDownloadBatches).find(function (entry) { return entry && 'queue-' + entry.id === id; });
  var record = batch ? null : downloadBatchHistory.find(function (entry) { return 'history-' + entry.historyKey === id; });
  var download = batch || record;
  if (!download) return null;

  var rows = [];
  var add = function (icon, title, run, detail) {
    rows.push({ id: title, icon: icon, title: title, sub: download.title, detail: detail, action: title, run: run });
  };
  var cancelDetail = download.zip ? 'Stops this gallery. No zip is saved.' : 'Stops this gallery. Photos already saved stay.';
  if (batch && batch === activeDownloadBatch) {
    if (!downloadPauseRequested) add('pause', 'Pause', requestDownloadPause, 'Stops after the current file. The rest of the queue waits too.');
    if (downloadPanelMinimized) {
      add('rows', 'Show progress', function () { closePalette(); downloadPanelMinimized = false; updateGridDownloadBar(); }, 'Brings back the progress panel in the corner.');
    }
    add('x', 'Cancel', cancelActiveDownload, cancelDetail);
  } else if (batch) {
    if (batch.paused && downloadQueueNeedsResume) add('play', 'Resume', resumeDownloadQueue);
    if (canDownloadNext(batch)) add('save', 'Download next', function () { downloadNext(batch); }, 'Moves this gallery to the front of the queue.');
    add('x', batch.paused ? 'Cancel' : 'Remove', function () { removeQueuedDownload(batch); }, batch.paused ? cancelDetail : 'Takes this gallery out of the queue.');
  } else {
    var enqueue = function (start) { return function () { start(record.historyKey); leavePaletteView(); }; };
    if (hasRetry(record) && !isRetryQueued(record)) add('reset', 'Retry failed', enqueue(retryFailedDownload), 'Downloads only the photos that failed.');
    if (hasRepeat(record) && !isRepeatQueued(record)) add('save', 'Download again', enqueue(repeatGalleryDownload), 'Downloads every photo again, also the ones already saved.');
  }
  var galId = download.gallery?.galId;
  if (/^[1-9]\d*$/.test(galId)) add('images', 'Open gallery', function () { openInNewTab('https://www.imagefap.com/gallery/' + galId); }, 'Opens in a new tab.');

  var groups = [['Download', rows]];
  if (record?.failures.length) {
    groups.push(['Failed photos', record.failures.map(function (failure) {
      var row = { id: 'photo-' + failure.key, icon: 'info', title: 'Photo ' + (failure.index + 1).toLocaleString(), sub: failure.reason };
      if (!/^\d+$/.test(failure.photoId)) return row;
      return Object.assign(row, { action: 'Open photo', run: function () { openInNewTab(getNativeGalleryPhotoUrl({ photoId: failure.photoId, galId: galId })); } });
    })]);
  }
  return groups;
}

function openInNewTab(url) {
  window.open(url, '_blank', 'noopener');
}

// Follows the queue while its pages are open. The selection stays on its row when rows come and go.
function refreshPaletteDownloads() {
  if (!PALETTE.open || PALETTE.pressed || !['downloads', 'download', 'review'].includes(PALETTE.view)) return;
  var selected = PALETTE.items[PALETTE.index]?.id;
  renderPalette();
  var index = PALETTE.items.findIndex(function (item) { return item.id === selected; });
  if (index >= 0 && index !== PALETTE.index) movePalette(index, true);
}

// ---------- Review ----------
// The galleries picked on a page, checked one by one before they join the queue.

var downloadReview = null;

async function reviewCatalogDownloads(entries, onQueued) {
  if (!entries.length) return;
  downloadReview?.controller.abort();
  var review = { entries: entries, controller: new AbortController(), isDone: false, again: false, onQueued: onQueued };
  downloadReview = review;
  PALETTE.view = 'review';
  PALETTE.index = 1;
  openPalette();

  var signal = review.controller.signal;
  for (var entry of entries.slice()) {
    if (!review.entries.includes(entry)) continue;
    try {
      if (entry !== entries[0]) await delay(PAGE_REQUEST_DELAY_MS, signal);
      if (signal.aborted) return;
      var batch = await prepareCatalogDownload(entry, Boolean(pfDownloadSubfolder), signal);
      if (signal.aborted) return;
      batch.zip = shouldZip(batch);
      entry.batch = batch;
    } catch (error) {
      if (signal.aborted) return;
      entry.problem = error.message;
    }
    refreshPaletteDownloads();
  }
  review.isDone = true;
  refreshPaletteDownloads();
}

function endDownloadReview() {
  downloadReview?.controller.abort();
  downloadReview = null;
  if (PALETTE.view === 'review') PALETTE.view = null;
}

function readReviewGroups() {
  var review = downloadReview;
  if (!review) return null;
  var ready = review.entries.filter(function (entry) { return entry.batch; });
  var checked = ready.length + review.entries.filter(function (entry) { return entry.problem; }).length;
  var name = ready.length.toLocaleString() + (ready.length === 1 ? ' gallery' : ' galleries');
  var photos = ready.reduce(function (sum, entry) { return sum + entry.batch.count; }, 0);
  var first = !review.isDone
    ? { id: 'queue-review', icon: 'save', title: 'Checking the galleries…', sub: checked.toLocaleString() + ' of ' + review.entries.length.toLocaleString() }
    : !ready.length ? { id: 'queue-review', icon: 'info', title: 'Nothing to download', sub: 'None of these galleries can be read' }
      : { id: 'queue-review', icon: 'save', title: 'Download ' + name, sub: formatPhotoCount(photos), action: 'Download', run: queueDownloadReview };
  var rows = [first];
  // A zip always holds the whole gallery.
  if (!pfDownloadZip) {
    rows.push({
      id: 'review-again', icon: 'reset', title: 'Include saved photos', sub: review.again ? 'Downloads them again' : 'Skips what you already have',
      on: review.again, set: function (v) { review.again = v; },
    });
  }
  return [['', rows], ['Galleries', review.entries.map(function (entry) {
    return {
      id: 'review-' + entry.galId, icon: entry.problem ? 'info' : entry.batch ? 'check' : 'images', title: entry.album.title,
      sub: entry.problem || (entry.batch ? formatPhotoCount(entry.batch.count) + ' · ' + getDownloadPlace(entry.batch) : 'Checking…'),
      action: 'Remove', run: function () {
        entry.input.checked = false;
        entry.input.dispatchEvent(new Event('change', { bubbles: true }));
        review.entries = review.entries.filter(function (other) { return other !== entry; });
        if (!review.entries.length) closePalette();
      },
    };
  })]];
}

function formatPhotoCount(count) {
  return count.toLocaleString() + (count === 1 ? ' photo' : ' photos');
}

function queueDownloadReview() {
  var review = downloadReview;
  var ready = review.entries.filter(function (entry) { return entry.batch; });
  PALETTE.view = 'downloads';
  PALETTE.index = 1;
  PALETTE.returnTo.downloads = 'queue';
  downloadReview = null;
  enqueueDownloadBatches(ready.map(function (entry) {
    entry.batch.allowDuplicates = review.again;
    entry.input.checked = false;
    return entry.batch;
  }));
  review.onQueued();
}
