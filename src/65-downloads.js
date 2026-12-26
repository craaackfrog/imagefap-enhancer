// ===================== [GRID BATCH DOWNLOAD ENGINE] =====================

function getGridTotalItems() {
  if (currentLightboxItems && currentLightboxItems.length > 0) {
    return currentLightboxItems.length;
  }
  if (activeFetchContext && activeFetchContext.result && activeFetchContext.result.length > 0) {
    currentLightboxItems = activeFetchContext.result;
    return currentLightboxItems.length;
  }
  var cards = document.querySelectorAll('#pf-grid-masonry .pf-grid-card');
  return cards.length;
}

function updateSelectButtonsLabels() {
  if (!selectedGridIndices) selectedGridIndices = new Set();
  var totalItems = getGridTotalItems();
  var select10Btn = document.getElementById('pf-btn-select-10');
  var selectAllBtn = document.getElementById('pf-btn-select-all');

  if (selectAllBtn) {
    if (selectedGridIndices.size > 0) {
      selectAllBtn.textContent = 'Deselect All';
      selectAllBtn.classList.add('active');
    } else {
      selectAllBtn.textContent = 'Select All';
      selectAllBtn.classList.remove('active');
    }
  }

  if (select10Btn) {
    var isAllSelected = totalItems > 0 && selectedGridIndices.size >= totalItems;
    if (isAllSelected) {
      select10Btn.textContent = 'All Selected ✓';
      select10Btn.classList.add('all-selected');
    } else {
      select10Btn.classList.remove('all-selected');
      if (totalItems <= 0) {
        select10Btn.textContent = 'Select 10';
      } else if (totalItems < 10) {
        select10Btn.textContent = 'Select ' + totalItems;
      } else {
        var remaining = totalItems - lastSelect10Index;
        if (lastSelect10Index === 0 || remaining <= 0) {
          select10Btn.textContent = 'Select 10';
        } else if (remaining >= 10) {
          select10Btn.textContent = 'Select Next 10';
        } else {
          select10Btn.textContent = 'Select Remaining ' + remaining;
        }
      }
    }
  }
}

function setupGridDownloadEvents() {
  var select10Btn = document.getElementById('pf-btn-select-10');
  var selectAllBtn = document.getElementById('pf-btn-select-all');
  var startDlBtn = document.getElementById('pf-btn-dl-start');
  var clearDlBtn = document.getElementById('pf-btn-dl-clear');

  if (select10Btn) {
    select10Btn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      handleSelect10();
    };
  }
  if (selectAllBtn) {
    selectAllBtn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      handleSelectAll();
    };
  }
  if (startDlBtn) {
    startDlBtn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      startGridBatchDownload();
    };
  }
  if (clearDlBtn) {
    clearDlBtn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      clearGridSelection();
    };
  }

  updateSelectButtonsLabels();
}

// Global delegated capture listener ensures batch clicks always fire regardless of dynamic DOM lifecycle
document.addEventListener(
  'click',
  function (e) {
    var target = e.target;
    if (!target) return;

    var s10 = target.closest('#pf-btn-select-10');
    if (s10) {
      e.preventDefault();
      e.stopPropagation();
      handleSelect10();
      return;
    }

    var sAll = target.closest('#pf-btn-select-all');
    if (sAll) {
      e.preventDefault();
      e.stopPropagation();
      handleSelectAll();
      return;
    }

    var dlStart = target.closest('#pf-btn-dl-start');
    if (dlStart) {
      e.preventDefault();
      e.stopPropagation();
      startGridBatchDownload();
      return;
    }

    var dlClear = target.closest('#pf-btn-dl-clear');
    if (dlClear) {
      e.preventDefault();
      e.stopPropagation();
      clearGridSelection();
      return;
    }

    if (target.closest('#pf-btn-dl-cancel')) {
      e.preventDefault();
      e.stopPropagation();
      downloadPauseRequested = false;
      activeBatchDownload?.abort();
      return;
    }
    if (target.closest('#pf-btn-dl-pause')) {
      requestDownloadPause();
      return;
    }
    if (target.closest('#pf-btn-dl-queue')) {
      downloadQueueExpanded = !downloadQueueExpanded;
      updateGridDownloadBar();
      return;
    }
    if (target.closest('#pf-btn-dl-close-history')) {
      closeDownloadHistory();
      return;
    }
    if (target.closest('#pf-btn-dl-clear-history')) {
      clearDownloadHistory();
      return;
    }
    if (target.closest('#pf-btn-dl-show-more-history')) {
      var nextRow = shownDownloadHistoryCount;
      shownDownloadHistoryCount += downloadHistoryPageSize;
      renderDownloadHistory();
      var revealed = document.getElementById('pf-dl-history-list')?.children[nextRow];
      if (revealed) {
        revealed.tabIndex = -1;
        revealed.focus();
      }
      return;
    }
    if (target.closest('#pf-btn-dl-resume')) {
      resumeDownloadQueue();
      return;
    }
    var repeat = target.closest('#pf-dl-history-list [data-repeat-download]');
    if (repeat) {
      repeatGalleryDownload(repeat.dataset.repeatDownload);
      return;
    }
    var retry = target.closest('#pf-dl-history-list [data-retry-download]');
    if (retry) {
      retryFailedDownload(retry.dataset.retryDownload);
      return;
    }
    var next = target.closest('#pf-dl-queue-list [data-download-next]');
    if (next) {
      var nextId = Number(next.dataset.downloadNext);
      var position = pendingDownloadBatches.findIndex(function (batch) { return batch.id === nextId; });
      var firstWaiting = pendingDownloadBatches[0]?.paused ? 1 : 0;
      if (position <= firstWaiting) return;
      var promoted = pendingDownloadBatches.splice(position, 1)[0];
      pendingDownloadBatches.splice(firstWaiting, 0, promoted);
      saveDownloadRecovery();
      updateGridDownloadBar();
      document.querySelector('#pf-dl-queue-list [data-download-id="' + nextId + '"]')?.focus();
      showToast('Up next: ' + promoted.title, { variant: 'download-queued', duration: 2400 });
      return;
    }
    var remove = target.closest('#pf-dl-queue-list [data-download-id]');
    if (remove) {
      var index = pendingDownloadBatches.findIndex(function (batch) { return batch.id === Number(remove.dataset.downloadId); });
      if (index < 0) return;
      var inDialog = Boolean(remove.closest('#pf-download-dialog'));
      var removed = pendingDownloadBatches.splice(index, 1)[0];
      if (removed.paused) {
        var saved = countSavedDownloads(removed);
        var summary = 'Download canceled · ' + saved.toLocaleString() + ' saved';
        rememberDownloadBatch(removed, summary, saved);
        showToast(summary, { variant: 'download-canceled', duration: 2800 });
      }
      if (!pendingDownloadBatches.length) downloadQueueNeedsResume = false;
      saveDownloadRecovery();
      updateGridDownloadBar();
      var remaining = document.querySelectorAll('#pf-dl-queue-list [data-download-id]');
      (remaining[Math.min(index, remaining.length - 1)] ||
        document.getElementById(downloadHistoryOpen || inDialog ? 'pf-btn-dl-close-history' : 'pf-btn-dl-queue'))?.focus();
    }
  },
  true,
);

function handleSelect10() {
  var totalItems = getGridTotalItems();
  if (totalItems === 0) {
    showToast('No images found in grid');
    return;
  }

  if (selectedGridIndices.size >= totalItems) {
    lastSelect10Index = 0;
  }

  var start = lastSelect10Index;
  if (start >= totalItems) {
    start = 0;
  }
  var end = Math.min(start + 10, totalItems);

  for (var i = start; i < end; i++) {
    selectedGridIndices.add(i);
  }

  lastSelect10Index = end >= totalItems ? 0 : end;

  updateGridCardSelectionUI();
  updateGridDownloadBar();
  updateSelectButtonsLabels();
  showToast('Selected ' + selectedGridIndices.size + ' of ' + totalItems + ' images');
}

function handleSelectAll() {
  var totalItems = getGridTotalItems();
  if (totalItems === 0) {
    showToast('No images found in grid');
    return;
  }

  if (selectedGridIndices.size > 0) {
    clearGridSelection();
    showToast('Deselected all images');
  } else {
    selectedGridIndices.clear();
    for (var i = 0; i < totalItems; i++) {
      selectedGridIndices.add(i);
    }
    lastSelect10Index = 0;
    updateGridCardSelectionUI();
    updateGridDownloadBar();
    updateSelectButtonsLabels();
    showToast('Selected all ' + totalItems + ' images');
  }
}

function clearGridSelection() {
  selectedGridIndices.clear();
  lastSelect10Index = 0;

  updateGridCardSelectionUI();
  updateGridDownloadBar();
  updateSelectButtonsLabels();
}

function updateGridCardSelectionUI() {
  var container = document.getElementById('pf-grid-masonry');
  if (!container) return;

  var cards = container.querySelectorAll('.pf-grid-card');
  cards.forEach(function (card) {
    var idx = parseInt(card.getAttribute('data-index'), 10);
    var chk = card.querySelector('.pf-grid-checkbox');

    if (selectedGridIndices.has(idx)) {
      card.classList.add('selected');
      if (chk) chk.checked = true;
    } else {
      card.classList.remove('selected');
      if (chk) chk.checked = false;
    }
  });
}

function updateGridDownloadBar() {
  var bar = document.getElementById('pf-grid-download-bar');
  if (!bar) return;

  var count = selectedGridIndices.size;
  var downloading = Boolean(activeBatchDownload);
  var inDialog = Boolean(bar.closest('#pf-download-dialog[open]'));
  var reviewing = (inDialog || downloadHistoryOpen) && !downloading;
  var hasSelection = isGridOpen && count > 0;
  var visible = inDialog || (downloading || reviewing ? !downloadPanelMinimized : hasSelection);
  bar.classList.toggle('active', visible);
  bar.classList.toggle('downloading', downloading);
  bar.classList.toggle('reviewing', reviewing);
  var pause = document.getElementById('pf-btn-dl-pause');
  pause.hidden = !downloading;
  pause.disabled = downloadPauseRequested;
  pause.textContent = downloadPauseRequested ? 'Pausing…' : 'Pause';
  pause.setAttribute('aria-label', downloadPauseRequested ? 'Pause requested' : 'Pause after this file');
  document.getElementById('pf-btn-dl-resume').hidden = !reviewing || !downloadQueueNeedsResume || !pendingDownloadBatches.length;
  var close = document.getElementById('pf-btn-dl-close-history');
  close.hidden = !reviewing && !downloading;
  close.textContent = downloading && !inDialog ? 'Minimize' : 'Close';
  var title = document.getElementById('pf-dl-title');
  if (title) {
    title.textContent = activeDownloadBatch?.title || (reviewing ? 'Queue & History' : 'Batch download');
    title.title = title.textContent;
  }
  var countText = document.getElementById('pf-dl-count-text');
  if (countText && !downloading) {
    countText.textContent = reviewing
      ? (downloadQueueNeedsResume ? 'Queue paused · Resume to continue' : 'Gallery download history')
      : count.toLocaleString() + (count === 1 ? ' photo selected' : ' photos selected');
  }
  var destination = document.getElementById('pf-dl-queue-destination');
  destination.hidden = !activeDownloadBatch;
  destination.textContent = activeDownloadBatch?.destination || '';
  if (visible) renderDownloadQueue(inDialog);
  updateToolsDownloadStatus();
  updateLightboxGalleryTotal();
}

function renderDownloadQueue(inDialog) {
  var toggle = document.getElementById('pf-btn-dl-queue');
  var details = document.getElementById('pf-dl-queue-details');
  if (!toggle || !details) return;
  var waiting = pendingDownloadBatches.length;
  var expanded = inDialog || downloadHistoryOpen || (downloadQueueExpanded && Boolean(activeDownloadBatch));
  toggle.textContent = waiting ? 'Queue (' + waiting.toLocaleString() + ')' : 'Queue';
  toggle.setAttribute('aria-expanded', String(expanded));
  details.hidden = !expanded;
  if (!expanded) return;

  var list = document.getElementById('pf-dl-queue-list');
  var focusedId = list.contains(document.activeElement) ? document.activeElement.dataset.downloadId : '';
  var firstWaiting = pendingDownloadBatches[0]?.paused ? 1 : 0;
  list.replaceChildren(...pendingDownloadBatches.map(function (batch, index) {
    var total = batch.context?.totalVerified ? batch.context.expectedCount : batch.count;
    var count = total ? total.toLocaleString() + (total === 1 ? ' photo' : ' photos') : 'Photo count pending';
    var status = batch.paused ? 'Paused · ' + countSavedDownloads(batch).toLocaleString() + ' saved' :
      (index === firstWaiting ? 'Up next' : 'Waiting');
    var item = makeDownloadQueueRow(batch.title, status + ' · ' + count + ' · ' + batch.destination);
    var actions = document.createElement('div');
    actions.className = 'pf-dl-queue-row-actions';
    if (index > firstWaiting) {
      var next = document.createElement('button');
      next.type = 'button';
      next.textContent = 'Download next';
      next.setAttribute('aria-label', 'Download ' + batch.title + ' next');
      next.dataset.downloadNext = batch.id;
      actions.appendChild(next);
    }
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = batch.paused ? 'Cancel' : 'Remove';
    remove.setAttribute('aria-label', batch.paused ? 'Cancel paused ' + batch.title : 'Remove ' + batch.title + ' from the queue');
    remove.dataset.downloadId = batch.id;
    actions.appendChild(remove);
    item.appendChild(actions);
    return item;
  }));
  if (focusedId) {
    var fallback = inDialog ? document.getElementById('pf-btn-dl-close-history') : toggle;
    (list.querySelector('[data-download-id="' + focusedId + '"]') || fallback)?.focus();
  }
  document.getElementById('pf-dl-queue-empty').hidden = waiting > 0;
  renderDownloadHistory();
}

function makeDownloadQueueRow(title, description) {
  var item = document.createElement('li');
  var content = document.createElement('div');
  var name = document.createElement('strong');
  var detail = document.createElement('small');
  name.textContent = title;
  detail.textContent = description;
  content.append(name, detail);
  item.appendChild(content);
  return item;
}

function makeDownloadHistoryRow(batch, expanded) {
  var row = makeDownloadQueueRow(batch.title, batch.summary);
  var content = row.firstElementChild;
  content.className = 'pf-dl-history-copy';
  var name = content.firstElementChild;
  var galId = batch.gallery?.galId;
  if (/^[1-9]\d*$/.test(galId)) {
    var galleryLink = document.createElement('a');
    galleryLink.className = 'pf-dl-history-title-link';
    galleryLink.href = 'https://www.imagefap.com/gallery/' + galId;
    galleryLink.target = '_blank';
    galleryLink.rel = 'noopener noreferrer';
    galleryLink.textContent = batch.title;
    name.replaceChildren(galleryLink);
  }

  var meta = document.createElement('div');
  meta.className = 'pf-dl-history-meta';
  meta.appendChild(content.lastElementChild);
  if (Number.isFinite(batch.completedAt)) {
    var time = document.createElement('time');
    var date = new Date(batch.completedAt);
    time.dateTime = date.toISOString();
    time.textContent = date.toLocaleDateString(undefined, { dateStyle: 'medium' });
    time.title = date.toLocaleString();
    meta.appendChild(time);
  }
  if (batch.destination) {
    var destination = document.createElement('span');
    destination.textContent = batch.destination;
    meta.appendChild(destination);
  }
  content.appendChild(meta);
  var actions = document.createElement('div');
  actions.className = 'pf-dl-queue-row-actions';
  row.appendChild(actions);
  if (batch.gallery && (batch.allOriginals || batch.targets?.some(function (target) { return target.photoId; }))) {
    var repeat = makeDownloadReviewButton('Download again');
    repeat.setAttribute('aria-label', 'Download again: ' + batch.title);
    repeat.dataset.repeatDownload = batch.historyKey;
    repeat.disabled = Boolean(batch.key && (activeDownloadBatch?.key === batch.key ||
      pendingDownloadBatches.some(function (entry) { return entry.key === batch.key; })));
    actions.appendChild(repeat);
  }
  if (!batch.failures?.length) return row;

  var details = document.createElement('details');
  details.className = 'pf-dl-summary-details';
  details.dataset.historyId = batch.historyKey;
  details.open = expanded;
  var summary = document.createElement('summary');
  summary.textContent = batch.failures.length.toLocaleString() + (batch.failures.length === 1 ? ' failed photo' : ' failed photos');
  var list = document.createElement('ul');
  list.className = 'pf-dl-failed-photos';
  batch.failures.forEach(function (failure) {
    var entry = document.createElement('li');
    var label = 'Photo ' + (failure.index + 1).toLocaleString();
    if (/^\d+$/.test(failure.photoId)) {
      var link = document.createElement('a');
      link.href = getNativeGalleryPhotoUrl({ photoId: failure.photoId, galId: batch.gallery?.galId });
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = label;
      entry.appendChild(link);
    } else entry.append(label);
    entry.append(' · ' + failure.reason);
    list.appendChild(entry);
  });
  details.append(summary, list);
  content.appendChild(details);

  if (batch.gallery && batch.failures.some(function (failure) { return failure.photoId; })) {
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Retry failed';
    button.setAttribute('aria-label', 'Retry failed photos in ' + batch.title);
    button.dataset.retryDownload = batch.historyKey;
    button.disabled = activeDownloadBatch?.retryOf === batch.historyKey ||
      pendingDownloadBatches.some(function (entry) { return entry.retryOf === batch.historyKey; });
    actions.prepend(button);
  }
  return row;
}

function hasPersistentDownloadHistory() {
  return typeof GM_listValues === 'function' && typeof GM_deleteValue === 'function';
}

function getDownloadArchiveGeneration() {
  return GM_getValue(downloadArchiveGenerationKey, 'initial');
}

function getDownloadArchiveRecordPrefix(generation) {
  return downloadArchivePrefix + generation + ':';
}

function writeDownloadHistoryRecord(record) {
  if (!hasPersistentDownloadHistory()) return;
  try {
    if (record.historyGeneration !== getDownloadArchiveGeneration()) return;
    GM_setValue(getDownloadArchiveRecordPrefix(record.historyGeneration) + record.historyKey, record);
  } catch (error) {
    console.warn('ImageFap could not save download history:', error);
    showToast('Could not save this result to download history.', { variant: 'download-warning' });
  }
}

function restorePersistentDownloadHistory(legacyRecords = []) {
  if (!hasPersistentDownloadHistory()) {
    downloadBatchHistory = legacyRecords.length ? legacyRecords : downloadBatchHistory;
    downloadBatchHistory.forEach(function (record) { record.historyKey ||= String(record.id); });
    return;
  }
  try {
    var generation = getDownloadArchiveGeneration();
    var prefix = getDownloadArchiveRecordPrefix(generation);
    var records = new Map();
    if (generation === 'initial') {
      legacyRecords.filter(function (record) { return !record.historyKey; }).forEach(function (record) {
        // Pre-upgrade session records have no timestamp or durable identifier.
        var historyKey = 'legacy:' + JSON.stringify([record.id, record.title, record.destination, record.gallery?.galId]);
        if (GM_getValue(prefix + historyKey, null)) return;
        var entry = { ...record, historyKey: historyKey, historyGeneration: generation, completedAt: null };
        writeDownloadHistoryRecord(entry);
        records.set(historyKey, entry);
      });
    }
    GM_listValues().forEach(function (key) {
      if (!key.startsWith(prefix)) return;
      var record = GM_getValue(key, null);
      if (record?.historyKey && Array.isArray(record.failures)) records.set(record.historyKey, record);
    });
    downloadBatchHistory = Array.from(records.values()).sort(function (a, b) {
      return (b.completedAt || 0) - (a.completedAt || 0) || b.id - a.id;
    });
  } catch (error) {
    console.warn('ImageFap could not read download history:', error);
    if (legacyRecords.length) downloadBatchHistory = legacyRecords;
    downloadBatchHistory.forEach(function (record) { record.historyKey ||= String(record.id); });
  }
}

function clearDownloadHistory() {
  try {
    if (hasPersistentDownloadHistory()) {
      var prefix = getDownloadArchiveRecordPrefix(getDownloadArchiveGeneration());
      GM_setValue(downloadArchiveGenerationKey, crypto.randomUUID());
      GM_listValues().filter(function (key) { return key.startsWith(prefix); }).forEach(function (key) { GM_deleteValue(key); });
    }
  } catch (error) {
    console.warn('ImageFap could not clear download history:', error);
    restorePersistentDownloadHistory();
    updateGridDownloadBar();
    showToast('Could not clear all download history.', { variant: 'download-warning' });
    return;
  }
  downloadBatchHistory = [];
  resetDownloadHistorySearch();
  saveDownloadRecovery();
  updateGridDownloadBar();
  document.getElementById('pf-btn-dl-close-history')?.focus();
  showToast('Download history cleared.');
}

function resetDownloadHistorySearch() {
  var search = document.getElementById('pf-dl-history-search');
  if (search) search.value = '';
  shownDownloadHistoryCount = downloadHistoryPageSize;
}

function renderDownloadHistory() {
  var section = document.getElementById('pf-dl-queue-results');
  var results = document.getElementById('pf-dl-history-list');
  var search = document.getElementById('pf-dl-history-search');
  var clear = document.getElementById('pf-btn-dl-clear-history');
  var more = document.getElementById('pf-btn-dl-show-more-history');
  var empty = document.getElementById('pf-dl-history-empty');
  var count = downloadBatchHistory.length;
  section.hidden = !section.closest('#pf-download-dialog') && !downloadHistoryOpen && !count;
  clear.disabled = !count;
  search.hidden = !count;

  var query = search.value.trim().toLocaleLowerCase();
  var matched = query ? downloadBatchHistory.filter(function (batch) {
    return [batch.title, batch.destination, batch.summary].some(function (value) {
      return value?.toLocaleLowerCase().includes(query);
    });
  }) : downloadBatchHistory;
  empty.hidden = matched.length > 0;
  empty.textContent = query ? 'No matching downloads.' : 'No gallery downloads yet.';
  more.hidden = matched.length <= shownDownloadHistoryCount;

  var openResults = new Set(Array.from(results.querySelectorAll('details[open]'), function (details) {
    return details.dataset.historyId;
  }));
  results.replaceChildren(...matched.slice(0, shownDownloadHistoryCount).map(function (batch) {
    return makeDownloadHistoryRow(batch, openResults.has(batch.historyKey));
  }));
}

function closeDownloadHistory() {
  var dialog = document.getElementById('pf-download-dialog');
  if (dialog?.open) {
    var bar = document.getElementById('pf-grid-download-bar');
    dialog.close();
    dialog.before(bar);
    updateGridDownloadBar();
    return;
  }
  downloadHistoryOpen = false;
  downloadPanelMinimized = true;
  updateGridDownloadBar();
}
function cleanFilesystemName(str, fallback) {
  if (!str || typeof str !== 'string') return fallback || 'ImageFap_Gallery';
  var clean = str.replace(/<[^>]+>/g, '');
  clean = clean.replace(/[\\/:*?"<>|\x00-\x1F]/g, '');
  clean = clean.replace(/\s+/g, ' ').trim();
  clean = clean.replace(/[. ]+$/, '');
  if (clean.length > 80) clean = clean.substring(0, 80).trim();
  return clean || fallback || 'ImageFap_Gallery';
}

function cleanDownloadFolder(name, fallback) {
  return cleanFilesystemName(name, fallback).replace(/^\.+|[. ]+$/g, '').trim() || fallback;
}

function getActiveGalleryTitle() {
  var titleEl = document.querySelector('.ife-gallery-title') || document.querySelector("font[size='4'] b, .gal_title, h1");
  var t = (titleEl ? titleEl.textContent : '') || (typeof currentGalleryTitle !== 'undefined' ? currentGalleryTitle : '') || '';
  t = t.replace(/\s*-\s*ImageFap.*$/i, '').trim();
  return t || 'ImageFap_Gallery';
}

function getGalleryDownloadFolder(album, title) {
  var folders = ['ImageFab'];
  if (album?.owner) folders.push(cleanDownloadFolder(album.owner, 'Unknown uploader'));
  folders.push(cleanDownloadFolder(title, 'Gallery'));
  return folders.join('/');
}

function buildPhotoDownloadPath(item, index, useSubfolder = pfDownloadSubfolder) {
  var url = (item && item.src) ? item.src : (typeof item === 'string' ? item : '');
  if (!url) return 'image_' + Date.now() + '.jpg';

  var cleanUrl = url.split('?')[0].split('#')[0];
  var extMatch = cleanUrl.match(/\.(jpg|jpeg|png|gif|webp)$/i);
  var ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';

  var photoId = '';
  if (item && item.id && String(item.id).match(/^\d+$/)) {
    photoId = String(item.id);
  } else if (item && item.href) {
    var m = item.href.match(/\/photo\/(\d+)/);
    if (m) photoId = m[1];
  }
  if (!photoId) {
    var parts = cleanUrl.split('/');
    var lastPart = parts[parts.length - 1];
    var baseName = lastPart.replace(/\.[^.]+$/, '');
    if (baseName && baseName.match(/^\d+$/)) {
      photoId = baseName;
    } else {
      photoId = baseName || ('photo_' + (typeof index === 'number' ? (index + 1) : Date.now()));
    }
  }

  var rawTitle = '';
  if (item && (item.title || item.alt)) {
    rawTitle = (item.title || item.alt || '').trim();
    rawTitle = rawTitle.replace(/^free\s+(?:porn\s+)?(?:pics|pictures|photos|images)\s+of\s+/i, '');
    rawTitle = rawTitle.replace(/\s*\d+\s+of\s+\d*\s*(?:pics|photos|images)?$/i, '');
    rawTitle = rawTitle.replace(/\s*-\s*ImageFap.*$/i, '');
    rawTitle = rawTitle.trim();
  }

  var cleanTitle = rawTitle ? cleanFilesystemName(rawTitle, '') : '';
  var album = item?.downloadAlbum;
  var galleryTitle = album?.title || getActiveGalleryTitle();
  var galTitleClean = cleanFilesystemName(galleryTitle, '');
  if (cleanTitle.toLowerCase() === galTitleClean.toLowerCase() || cleanTitle === photoId) {
    cleanTitle = '';
  }

  var fileName = cleanTitle ? (cleanTitle + ' - ' + photoId + '.' + ext) : (photoId + '.' + ext);

  if (useSubfolder) return getGalleryDownloadFolder(album, galleryTitle) + '/' + fileName;

  return fileName;
}

function extractCdnFilename(url) {
  if (!url) return 'image.jpg';
  var clean = url.split('?')[0].split('#')[0];
  var parts = clean.split('/');
  var fname = parts[parts.length - 1];
  return fname && fname.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? fname : 'image_' + Date.now() + '.jpg';
}

function delay(ms, signal) {
  return new Promise(function (resolve) {
    if (signal?.aborted) {
      resolve();
      return;
    }
    var timer = setTimeout(finish, ms);
    signal?.addEventListener('abort', finish, { once: true });

    function finish() {
      clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve();
    }
  });
}

function saveDownloadRecovery() {
  var batches = activeDownloadBatch ? [activeDownloadBatch, ...pendingDownloadBatches] : pendingDownloadBatches;
  var queue = batches.filter(function (batch) { return batch.gallery; }).map(function (batch) {
    return {
      id: batch.id, key: batch.key, title: batch.title, album: batch.album,
      folderMode: batch.folderMode, destination: batch.destination,
      count: batch.count, allOriginals: batch.allOriginals, gallery: batch.gallery,
      targets: batch.targets, results: Array.from(batch.results.values()), retryOf: batch.retryOf,
      paused: Boolean(batch.paused || batch === activeDownloadBatch), allowDuplicates: Boolean(batch.allowDuplicates),
    };
  });
  try {
    // The session snapshot is for queue recovery and compatibility with existing tabs.
    var snapshot = hasPersistentDownloadHistory() ? downloadBatchHistory.slice(0, 8) : downloadBatchHistory;
    sessionStorage.setItem(downloadRecoveryKey, JSON.stringify({ queue: queue, history: snapshot }));
  } catch (error) {
    console.warn('ImageFap could not save download recovery:', error);
    if (!downloadRecoveryWarningShown) {
      downloadRecoveryWarningShown = true;
      showToast('Could not save the queue for refresh recovery. Keep this page open until the downloads finish.', {
        variant: 'download-warning',
      });
    }
  }
}

function restoreDownloadRecovery() {
  try {
    var state = JSON.parse(sessionStorage.getItem(downloadRecoveryKey) || '{}');
    var previousHistory = Array.isArray(state.history) ? state.history.filter(function (record) {
      return Number.isSafeInteger(record?.id) && typeof record.title === 'string' &&
        typeof record.summary === 'string' && Array.isArray(record.failures);
    }) : [];
    restorePersistentDownloadHistory(previousHistory);
    pendingDownloadBatches = Array.isArray(state.queue) ? state.queue.filter(function (batch) {
      return Number.isSafeInteger(batch?.id) && typeof batch.title === 'string' && /^\d+$/.test(batch.gallery?.photoId) &&
        (!batch.gallery.galId || /^\d+$/.test(batch.gallery.galId)) && Array.isArray(batch.results) &&
        (batch.targets === null || Array.isArray(batch.targets));
    }).map(function (batch) {
      var previous = typeof batch.retryOf === 'number' ? previousHistory.find(function (entry) { return entry.id === batch.retryOf; }) : null;
      var migrated = previous && downloadBatchHistory.find(function (entry) {
        return entry.id === previous.id && entry.title === previous.title && entry.destination === previous.destination;
      });
      return {
        ...batch, launchId: -1, jobs: null, context: createRecoveryDownloadContext(batch.gallery),
        retryOf: migrated?.historyKey || batch.retryOf,
        results: new Map(batch.results.map(function (result) { return [result.key, result]; })),
        paused: Boolean(batch.paused || batch.results.length),
      };
    }) : [];
    // Older full-gallery records contain confirmed originals even without the new index.
    previousHistory.filter(function (batch) { return !batch.historyKey; }).forEach(function (batch) {
      indexPreviousOriginals(batch, batch.savedPhotos || []);
    });
    pendingDownloadBatches.forEach(function (batch) {
      indexPreviousOriginals(batch, batch.results.values());
    });
    nextDownloadBatchId = Math.max(0, ...pendingDownloadBatches.map(function (batch) { return batch.id; }),
      ...previousHistory.map(function (batch) { return batch.id; }));
    downloadQueueNeedsResume = pendingDownloadBatches.length > 0;
    downloadHistoryOpen = downloadQueueNeedsResume;
  } catch (error) {
    console.warn('ImageFap could not restore the download queue:', error);
  }
  updateGridDownloadBar();
}

function createRecoveryDownloadContext(gallery) {
  return { ...gallery, pagesData: {}, loadedNativeOffsets: new Set() };
}

function readDownloadPhotoId(item) {
  var id = String(item?.photoId || item?.id || '');
  if (/^\d+$/.test(id)) return id;
  return String(item?.href || '').match(/(?:\/photo\/|[?&]id=)(\d+)/)?.[1] ||
    String(item?.src || '').match(/\/(\d+)\.[a-z]+(?:[?#]|$)/i)?.[1] || '';
}

function getDownloadDestination(album, folderMode) {
  return folderMode ? getGalleryDownloadFolder(album, album.title) : 'Browser Downloads';
}

function makeDownloadReviewButton(label, primary = false) {
  var button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  if (primary) button.className = 'pf-dl-review-primary';
  return button;
}

function makeDownloadReview(title) {
  var dialog = document.createElement('dialog');
  dialog.className = 'pf-dl-review';
  dialog.setAttribute('aria-labelledby', 'pf-dl-review-heading');
  var heading = document.createElement('h2');
  heading.id = 'pf-dl-review-heading';
  heading.textContent = title;
  var actions = document.createElement('footer');
  var cancel = makeDownloadReviewButton('Cancel');
  cancel.autofocus = true;
  cancel.addEventListener('click', function () { dialog.close(); });
  actions.appendChild(cancel);
  dialog.append(heading, actions);
  dialog.addEventListener('close', function () { dialog.remove(); }, { once: true });
  return { dialog: dialog, actions: actions };
}

function setupCatalogDownloadSelection(container) {
  var list = container.querySelector('.pf-fav-content > .pf-fav-galleries-list');
  if (!list || container.closest('.pf-organizer') || list.dataset.downloadSelection) return;

  var entries = Array.from(list.querySelectorAll(':scope > .pf-fav-gallery-card')).flatMap(function (card) {
    var link = card.querySelector('.pf-fav-gallery-title[href]');
    var header = card.querySelector('.pf-fav-gallery-header');
    if (!link || !header || !/^https?:$/.test(link.protocol) || !/^(?:www\.)?imagefap\.com$/i.test(link.hostname)) return [];
    var galId = link.pathname.match(/^\/(?:gallery|pictures)\/(\d+)(?:\/|$)/i)?.[1] ||
      (/^\/gallery\.php$/i.test(link.pathname) ? new URLSearchParams(link.search).get('gid') : '');
    var album = readCatalogDownloadAlbum(card);
    if (!/^[1-9]\d*$/.test(galId) || !album.title) return [];
    var control = document.createElement('label');
    control.className = 'pf-dl-catalog-check';
    control.hidden = true;
    var input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('aria-label', 'Select ' + album.title);
    control.append(input, ' Select');
    header.prepend(control);
    return [{ galId: galId, album: album, control: control, input: input }];
  });
  if (!entries.length) return;
  list.dataset.downloadSelection = 'ready';

  var tools = document.createElement('div');
  tools.className = 'pf-dl-catalog-tools';
  var toggle = makeDownloadReviewButton('Queue galleries');
  toggle.setAttribute('aria-pressed', 'false');
  var count = document.createElement('span');
  count.setAttribute('role', 'status');
  count.hidden = true;
  var review = makeDownloadReviewButton('Review selection', true);
  review.hidden = true;
  tools.append(toggle, count, review);
  list.before(tools);

  function updateSelection() {
    var selected = entries.filter(function (entry) { return entry.input.checked; }).length;
    count.textContent = selected.toLocaleString() + ' selected';
    review.disabled = selected === 0;
  }

  toggle.addEventListener('click', function () {
    var selecting = toggle.getAttribute('aria-pressed') === 'false';
    toggle.setAttribute('aria-pressed', String(selecting));
    toggle.textContent = selecting ? 'Exit selection' : 'Queue galleries';
    count.hidden = review.hidden = !selecting;
    entries.forEach(function (entry) {
      entry.control.hidden = !selecting;
      if (!selecting) entry.input.checked = false;
    });
    updateSelection();
  });
  list.addEventListener('change', updateSelection);
  review.addEventListener('click', function () {
    reviewCatalogDownloads(entries.filter(function (entry) { return entry.input.checked; }), updateSelection);
  });
}

async function reviewCatalogDownloads(entries, onQueued) {
  if (!entries.length || document.querySelector('.pf-dl-review[open]')) return;
  var { dialog, actions } = makeDownloadReview('Review gallery downloads');
  var controller = new AbortController();
  var signal = controller.signal;
  dialog.addEventListener('close', function () { controller.abort(); }, { once: true });

  var status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Checking gallery counts and destinations…';
  var list = document.createElement('ul');
  list.className = 'pf-dl-review-list';
  var folderMode = Boolean(pfDownloadSubfolder);
  var rows = entries.map(function (entry) {
    var row = makeDownloadQueueRow(entry.album.title, 'Checking photo count…');
    list.appendChild(row);
    return row.querySelector('small');
  });

  var override = document.createElement('label');
  var downloadAgain = document.createElement('input');
  downloadAgain.type = 'checkbox';
  override.append(downloadAgain, ' Download again, including previously saved originals');
  var confirm = makeDownloadReviewButton('Add to queue', true);
  confirm.disabled = true;
  actions.appendChild(confirm);
  actions.before(status, list, override);
  var ready = [];
  confirm.addEventListener('click', function () {
    enqueueDownloadBatches(ready.map(function ({ batch, entry }) {
      batch.allowDuplicates = downloadAgain.checked;
      entry.input.checked = false;
      return batch;
    }));
    dialog.close();
    onQueued();
  });
  document.body.appendChild(dialog);
  dialog.showModal();

  for (var i = 0; i < entries.length && !signal.aborted; i++) {
    var entry = entries[i];
    try {
      if (i) await delay(PAGE_REQUEST_DELAY_MS, signal);
      var batch = await prepareCatalogDownload(entry, folderMode, signal);
      if (signal.aborted) return;
      ready.push({ batch: batch, entry: entry });
      rows[i].textContent = batch.count.toLocaleString() + (batch.count === 1 ? ' photo' : ' photos') +
        ' · ' + batch.destination;
    } catch (error) {
      if (signal.aborted) return;
      rows[i].textContent = error.message;
      rows[i].closest('li').dataset.unavailable = 'true';
    }
  }
  if (signal.aborted) return;
  status.textContent = ready.length.toLocaleString() + ' of ' + entries.length.toLocaleString() + ' ready to queue';
  confirm.textContent = 'Queue ' + ready.length.toLocaleString() + (ready.length === 1 ? ' gallery' : ' galleries');
  confirm.disabled = ready.length === 0;
}

async function prepareCatalogDownload(entry, folderMode, signal) {
  var doc = await requestDownloadDocument('https://www.imagefap.com/gallery/' + entry.galId, signal);
  var photoId = readFirstGalleryPhotoId(doc);
  if (!photoId) throw new Error('Could not find photos for this gallery.');
  var gallery = { photoId: photoId, galId: entry.galId };
  var context = createRecoveryDownloadContext(gallery);
  await delay(PAGE_REQUEST_DELAY_MS, signal);
  var photoPage = await requestQueuedGalleryDocument(context, signal);
  var count = readNativeGalleryTotal(photoPage, context);
  if (!count) throw new Error('Could not verify this gallery’s photo count.');
  var album = { ...entry.album };
  if (!album.owner && !album.fromFavorites) {
    album.owner = readGalleryAlbumUploader(doc) || readGalleryAlbumUploader(photoPage);
  }
  if (folderMode && !album.owner) throw new Error('Could not verify the username for this download folder.');
  var destination = getDownloadDestination(album, folderMode);
  // The worker rechecks the total when it starts in case the gallery changed while waiting.
  return {
    id: ++nextDownloadBatchId, launchId: -1, key: entry.galId + '|' + destination,
    title: album.title, album: album, folderMode: folderMode, destination: destination,
    count: count, allOriginals: true, gallery: gallery, context: context,
    jobs: null, targets: null, results: new Map(),
  };
}

function startGridBatchDownload() {
  if (activeBatchDownload || selectedGridIndices.size === 0 || !currentLightboxItems.length) return;
  var batch = createDownloadBatch(false);
  var indices = Array.from(selectedGridIndices).sort(function (a, b) { return a - b; });
  batch.jobs = indices.map(function (index) {
    return createPhotoDownloadJob(batch, currentLightboxItems[index], index + (activeFetchContext?.resultOffset || 0));
  });
  batch.targets = batch.jobs.map(function (job) { return job.target; });
  enqueueDownloadBatch(batch);
}

function createDownloadBatch(allOriginals) {
  var ctx = isActiveGalleryFetchContext(activeFetchContext) ? activeFetchContext : null;
  var first = currentLightboxItems[0];
  var album = { ...(ctx?.downloadAlbum || first?.downloadAlbum) };
  album.title = album.title || getActiveGalleryTitle();
  var folderMode = Boolean(pfDownloadSubfolder);
  var destination = getDownloadDestination(album, folderMode);
  var photoId = String(ctx?.photoId || readDownloadPhotoId(first));
  var galId = String(ctx?.galId || currentGalleryPageUrl?.match(/\/gallery\/(\d+)/)?.[1] || '');
  var key = /^\d+$/.test(galId) && galId !== '0' ? galId : currentGalleryPageUrl || getGalleryItemKey(first);
  return {
    id: ++nextDownloadBatchId,
    launchId: galleryLaunchId,
    key: allOriginals ? key + '|' + destination : '',
    title: album.title,
    album: album,
    folderMode: folderMode,
    destination: destination,
    count: ctx ? (ctx.totalVerified || ctx.isComplete ? ctx.expectedCount || ctx.result.length : 0) : currentLightboxItems.length,
    allOriginals: allOriginals,
    gallery: /^\d+$/.test(photoId) ? { photoId: photoId, galId: /^\d+$/.test(galId) ? galId : '' } : null,
    context: allOriginals ? ctx : null,
    jobs: null,
    targets: null,
    results: new Map(),
  };
}

function createPhotoDownloadJob(batch, item, index, target) {
  var photoId = readDownloadPhotoId(item);
  var available = item?.src && (!batch.allOriginals || isFullSizeDownload(item.src));
  var filename = available
    ? buildPhotoDownloadPath({ ...item, downloadAlbum: batch.album }, index, batch.folderMode)
    : '';
  target = target || { key: photoId || 'index:' + index, photoId: photoId, index: index, filename: filename };
  return {
    target: target,
    src: available ? item.src : '',
    thumb: batch.allOriginals ? '' : item?.thumb,
    filename: target.filename || filename,
    reason: !item ? 'Photo could not be located in this gallery.' : 'Full-size original unavailable.',
  };
}

function enqueueDownloadBatch(batch) {
  enqueueDownloadBatches([batch]);
}

function enqueueDownloadBatches(batches) {
  var keys = new Set([activeDownloadBatch?.key, ...pendingDownloadBatches.map(function (batch) { return batch.key; })]);
  var added = batches.filter(function (batch) {
    if (batch.key && keys.has(batch.key)) return false;
    keys.add(batch.key);
    return true;
  });
  var alreadyQueued = batches.length - added.length;
  if (!added.length) {
    showToast(batches.length === 1 ? 'Already in the download queue: ' + batches[0].title : 'These galleries are already queued.', {
      variant: 'download-queued', duration: 2400,
    });
    return;
  }
  added.forEach(function (batch) { pendingDownloadBatches.push(batch); });
  saveDownloadRecovery();
  if (activeBatchDownload || downloadQueueNeedsResume || batches.length > 1) {
    var message = batches.length === 1 ? 'Queued: ' + added[0].title : added.length.toLocaleString() +
      (added.length === 1 ? ' gallery queued' : ' galleries queued');
    if (alreadyQueued) message += ' · ' + alreadyQueued.toLocaleString() + ' already queued';
    showToast(message, { variant: 'download-queued', duration: 2400 });
  }
  if (activeBatchDownload || downloadQueueNeedsResume) updateGridDownloadBar();
  else {
    downloadPanelMinimized = false;
    startNextDownloadBatch();
  }
}

function retryFailedDownload(historyKey) {
  var history = downloadBatchHistory.find(function (batch) { return batch.historyKey === historyKey; });
  if (!history?.gallery || !history.failures.length) return;
  if (activeDownloadBatch?.retryOf === historyKey || pendingDownloadBatches.some(function (batch) {
    return batch.retryOf === historyKey;
  })) return;
  var targets = history.failures.filter(function (failure) { return /^\d+$/.test(failure.photoId); }).map(function (failure) {
    return { key: failure.key, photoId: failure.photoId, index: failure.index, filename: failure.filename };
  });
  if (!targets.length) return;
  enqueueDownloadBatch({
    id: ++nextDownloadBatchId, launchId: galleryLaunchId, key: history.key,
    title: history.title, album: history.album, folderMode: history.folderMode,
    destination: history.destination, count: targets.length, allOriginals: history.allOriginals,
    gallery: history.gallery, context: createRecoveryDownloadContext(history.gallery),
    jobs: null, targets: targets, results: new Map(), retryOf: historyKey, allowDuplicates: history.allowDuplicates,
  });
}

function repeatGalleryDownload(historyKey) {
  var history = downloadBatchHistory.find(function (batch) { return batch.historyKey === historyKey; });
  if (!history?.gallery) return;
  var targets = history.allOriginals ? null : history.targets?.filter(function (target) { return /^\d+$/.test(target.photoId); });
  if (!history.allOriginals && !targets?.length) return;
  enqueueDownloadBatch({
    id: ++nextDownloadBatchId, launchId: -1, key: history.key,
    title: history.title, album: history.album, folderMode: history.folderMode,
    destination: history.destination, count: targets?.length || history.count, allOriginals: history.allOriginals,
    gallery: history.gallery, context: createRecoveryDownloadContext(history.gallery),
    jobs: null, targets: targets, results: new Map(), allowDuplicates: true,
  });
}

function describeDownloadResult(saved, failed, skipped = 0) {
  var summary = failed
    ? saved.toLocaleString() + ' downloaded · ' + failed.toLocaleString() + ' failed'
    : saved.toLocaleString() + (saved === 1 ? ' file downloaded' : ' files downloaded');
  return skipped ? summary + ' · ' + skipped.toLocaleString() + ' already saved' : summary;
}

function countSavedDownloads(batch) {
  return Array.from(batch.results.values()).filter(function (result) {
    return result.state === 'saved' || result.state === 'submitted';
  }).length;
}

function rememberDownloadBatch(batch, summary, saved, skipped) {
  if (batch.retryOf) return;
  var results = Array.from(batch.results.values());
  var record = {
    id: batch.id, key: batch.key, title: batch.title, summary: summary, saved: saved,
    historyKey: crypto.randomUUID(), completedAt: Date.now(),
    album: batch.album, folderMode: batch.folderMode, destination: batch.destination,
    allOriginals: batch.allOriginals, gallery: batch.gallery, allowDuplicates: Boolean(batch.allowDuplicates),
    count: batch.targets?.length || batch.count, targets: batch.allOriginals ? null : batch.targets, skipped: skipped,
    failures: results.filter(function (result) { return result.state === 'failed'; }),
    savedPhotos: results.filter(function (result) { return result.state === 'saved' || result.state === 'submitted'; }),
  };
  try {
    record.historyGeneration = getDownloadArchiveGeneration();
    writeDownloadHistoryRecord(record);
  } catch (error) {
    console.warn('ImageFap could not initialize the download history record:', error);
  }
  downloadBatchHistory.unshift(record);
}

function formatDownloadDuration(milliseconds) {
  var seconds = Math.ceil(milliseconds / 1000);
  var hours = Math.floor(seconds / 3600);
  var minutes = Math.floor(seconds % 3600 / 60);
  if (hours) return hours + 'h ' + minutes + 'm';
  return (minutes ? minutes + 'm ' : '') + (seconds % 60) + 's';
}

async function recordDownloadResult(batch, job, result) {
  var record = {
    ...job.target, filename: job.filename || job.target.filename,
    state: result.duplicate ? 'skipped' : result.success ? (result.submitted ? 'submitted' : 'saved') : 'failed',
    reason: result.success || result.duplicate ? '' : (result.reason || job.reason),
  };
  batch.results.set(record.key, record);
  if (batch.retryOf) await updateHistoryAfterRetry(batch.retryOf, record);
  saveDownloadRecovery();
}

// Concurrent retries merge photo results into the latest history record.
async function updateHistoryAfterRetry(historyKey, record) {
  function merge() {
    var position = downloadBatchHistory.findIndex(function (entry) { return entry.historyKey === historyKey; });
    if (position < 0) return;
    var history = downloadBatchHistory[position];
    if (hasPersistentDownloadHistory()) {
      if (history.historyGeneration !== getDownloadArchiveGeneration()) return;
      var key = getDownloadArchiveRecordPrefix(history.historyGeneration) + historyKey;
      history = GM_getValue(key, history);
    }
    var index = history.failures.findIndex(function (failure) { return failure.key === record.key; });
    if (index < 0) return;
    if (record.state === 'failed') history.failures[index] = record;
    else {
      history.failures.splice(index, 1);
      if (record.state === 'skipped') history.skipped = (history.skipped || 0) + 1;
      else {
        history.saved++;
        (history.savedPhotos ||= []).push(record);
      }
    }
    history.summary = describeDownloadResult(history.saved, history.failures.length, history.skipped);
    downloadBatchHistory[position] = history;
    writeDownloadHistoryRecord(history);
  }

  try {
    if (hasPersistentDownloadHistory() && navigator.locks?.request) {
      await navigator.locks.request(downloadArchivePrefix + historyKey, merge);
    } else merge();
  } catch (error) {
    console.warn('ImageFap could not update download history after retry:', error);
  }
}

async function startNextDownloadBatch(keepCancelFocus = false) {
  if (activeBatchDownload || downloadQueueNeedsResume || pendingDownloadBatches.length === 0) return;
  var batch = pendingDownloadBatches.shift();
  var total = batch.targets?.length || 0;
  var completed = batch.results.size;
  var downloaded = countSavedDownloads(batch);
  var skipped = Array.from(batch.results.values()).filter(function (result) { return result.state === 'skipped'; }).length;
  var initialCompleted = completed;
  var transferStartedAt = 0;
  var failure = '';
  var countText = document.getElementById('pf-dl-count-text');
  var track = document.getElementById('pf-dl-progress-track');
  var fill = document.getElementById('pf-dl-progress-fill');
  var statusText = document.getElementById('pf-dl-status-text');
  var statusPercent = document.getElementById('pf-dl-status-percent');
  var cancelButton = document.getElementById('pf-btn-dl-cancel');
  var pauseButton = document.getElementById('pf-btn-dl-pause');
  var eta = document.getElementById('pf-dl-eta');
  batch.paused = false;
  activeDownloadBatch = batch;
  activeBatchDownload = new AbortController();
  downloadPauseRequested = false;
  downloadHistoryOpen = false;
  var signal = activeBatchDownload.signal;
  saveDownloadRecovery();

  function setStatus(message) {
    batch.transferStatus = message;
    if (statusText) statusText.textContent = message;
    updateToolsDownloadStatus();
  }

  function setProgress(completed) {
    batch.transferProgress = { total: total, completed: completed, saved: downloaded, skipped: skipped };
    updateToolsDownloadStatus();
    var percent = total ? Math.floor((completed / total) * 100) : 0;
    if (track) track.setAttribute('aria-valuenow', String(percent));
    if (fill) fill.style.width = percent + '%';
    if (statusPercent) statusPercent.textContent = percent + '%';
    if (countText) {
      countText.textContent = downloaded.toLocaleString() + ' saved · ' + (completed - downloaded - skipped).toLocaleString() +
        ' failed' + (skipped ? ' · ' + skipped.toLocaleString() + ' already saved' : '');
    }
    if (eta) {
      var samples = completed - initialCompleted;
      var elapsed = transferStartedAt ? performance.now() - transferStartedAt : 0;
      var remaining = total - completed;
      eta.hidden = samples < 3 || elapsed < 1200 || remaining < 1;
      eta.textContent = eta.hidden ? '' : 'About ' + formatDownloadDuration(elapsed * remaining / samples) + ' left';
    }
  }

  function showPreparation(loaded, expected) {
    if (countText) {
      countText.textContent = expected
        ? loaded.toLocaleString() + ' of ' + expected.toLocaleString() + ' photos ready'
        : loaded.toLocaleString() + ' photos found';
    }
  }

  setProgress(completed);
  setStatus('Preparing download…');
  var startedFromButton = batch.launchId === galleryLaunchId &&
    document.activeElement?.matches('#pf-btn-dl-start, #pf-tb-save-all');
  updateGridDownloadBar();
  if (!downloadPanelMinimized && (startedFromButton || keepCancelFocus)) cancelButton?.focus();

  try {
    if (!batch.jobs) {
      setStatus('Loading the complete gallery…');
      if (batch.targets) {
        var recovered = await recoverQueuedPhotoJobs(batch, signal, showPreparation);
        if (signal.aborted) return;
        batch.jobs = recovered;
      } else {
        var items = await prepareQueuedGallery(batch.context, signal, showPreparation);
        if (signal.aborted) return;
        if (!items?.length) throw new Error('Could not load the complete gallery for download.');
        batch.jobs = items.map(function (item, index) { return createPhotoDownloadJob(batch, item, index); });
        batch.targets = batch.jobs.map(function (job) { return job.target; });
        saveDownloadRecovery();
      }
      if (signal.aborted) return;
    }

    total = batch.targets.length;
    transferStartedAt = performance.now();
    setProgress(completed);
    for (var i = 0; i < batch.jobs.length && !signal.aborted && !downloadPauseRequested; i++) {
      var job = batch.jobs[i];
      if (batch.results.has(job.target.key)) continue;
      if (i > 0 && i % 30 === 0) {
        setStatus('Pausing after ' + completed.toLocaleString() + ' of ' + total.toLocaleString());
        await delay(2500, signal);
        if (signal.aborted) break;
      }
      setStatus('Downloading ' + (completed + 1).toLocaleString() + ' of ' + total.toLocaleString());

      var result;
      batch.fileInProgress = true;
      try {
        result = await downloadPhotoOnce(job.target.photoId, batch.destination, batch.allowDuplicates, signal, function () {
          if (!job.src) return { success: false, reason: job.reason };
          return downloadSingleFileWithRetry(job.src, job.filename, 2, job.thumb, signal, function (seconds) {
            setStatus('Retrying photo ' + (job.target.index + 1).toLocaleString() +
              (seconds ? ' in ' + seconds + 's' : '…'));
          });
        });
      } catch (error) {
        if (!signal.aborted) console.warn('ImageFap download failed:', error);
        result = { success: false, reason: getDownloadFailureReason(error) || 'Could not save the photo.' };
      } finally {
        batch.fileInProgress = false;
      }
      if (result.success || result.duplicate || !signal.aborted) {
        if (result.success) downloaded++;
        if (result.duplicate) skipped++;
        completed++;
        await recordDownloadResult(batch, job, result);
      }
      setProgress(completed);
      if (signal.aborted || downloadPauseRequested) break;
      if (i + 1 < batch.jobs.length && !result.duplicate) await delay(200, signal);
    }
  } catch (error) {
    failure = error?.message || 'Could not prepare the gallery download.';
  } finally {
    var restoreFocus = cancelButton && document.activeElement === cancelButton;
    var pauseFocus = document.activeElement === pauseButton || restoreFocus;
    var wasPauseRequested = downloadPauseRequested;
    var paused = wasPauseRequested && !failure && (!batch.targets || completed < total);
    downloadPauseRequested = false;
    var failed = completed - downloaded - skipped;
    var summary;
    var variant;
    if (paused) {
      summary = 'Download paused · ' + downloaded.toLocaleString() + ' saved';
      variant = 'download-paused';
    } else if (signal.aborted && !wasPauseRequested) {
      summary = 'Download canceled · ' + downloaded.toLocaleString() + ' saved';
      variant = 'download-canceled';
    } else if (failure) {
      summary = failure;
      variant = 'download-warning';
    } else {
      summary = describeDownloadResult(downloaded, failed, skipped);
      variant = failed ? 'download-warning' : 'download-complete';
    }

    var keepPending = failure && batch.launchId === -1 && !batch.jobs && !signal.aborted;
    if (paused || keepPending) {
      batch.paused = true;
      pendingDownloadBatches.unshift(batch);
    } else {
      rememberDownloadBatch(batch, summary, downloaded, skipped);
    }
    if (keepPending || (wasPauseRequested && pendingDownloadBatches.length)) {
      downloadQueueNeedsResume = true;
      downloadHistoryOpen = true;
    }
    activeBatchDownload = null;
    activeDownloadBatch = null;
    saveDownloadRecovery();
    if (!pendingDownloadBatches.length) downloadQueueExpanded = false;
    if (!paused && !batch.allOriginals && batch.launchId === galleryLaunchId) clearGridSelection();
    else updateGridDownloadBar();
    showToast(summary, { variant: variant, duration: variant === 'download-warning' ? 4000 : 2800 });

    if (pendingDownloadBatches.length && !downloadQueueNeedsResume) {
      startNextDownloadBatch(restoreFocus);
    } else if (downloadQueueNeedsResume && pauseFocus) {
      document.getElementById('pf-btn-dl-resume')?.focus();
    } else if (pauseFocus && cancelButton?.closest('#pf-download-dialog[open]')) {
      document.getElementById('pf-btn-dl-close-history')?.focus();
    } else if (restoreFocus && isGridOpen) {
      document.getElementById('pf-btn-select-all')?.focus();
    } else if (restoreFocus && isLightboxOpen) {
      resetHudAutohide();
      document.getElementById('pf-tb-save-all')?.focus();
    }
  }
}

function runDownloadRequest(signal, start) {
  return new Promise(function (resolve) {
    if (signal?.aborted) {
      resolve(false);
      return;
    }
    var request;
    var finished = false;

    function finish(result) {
      if (finished) return;
      finished = true;
      signal?.removeEventListener('abort', abortRequest);
      resolve(result);
    }

    function abortRequest() {
      finish(false);
      try {
        request?.abort?.();
      } catch (error) {
        console.warn('ImageFap could not abort the download:', error);
      }
    }

    signal?.addEventListener('abort', abortRequest, { once: true });
    try {
      request = start(finish, function () { return finished; });
      if (signal?.aborted) abortRequest();
    } catch (error) {
      console.warn('ImageFap could not start the download:', error);
      finish(false);
    }
  });
}

function isFullSizeDownload(url) {
  return /\/images\/full\//i.test(String(url || '').split(/[?#]/, 1)[0]);
}

function getSavedOriginalKey(photoId, destination) {
  return /^\d+$/.test(photoId) && destination
    ? 'pfSavedOriginal-v1:' + JSON.stringify([destination.normalize('NFC'), photoId]) : '';
}

function hasSavedOriginal(key) {
  try {
    return Boolean(key) && GM_getValue(key, false) === true;
  } catch (error) {
    console.warn('ImageFap could not read the saved originals index:', error);
    return false;
  }
}

function indexSavedOriginal(key) {
  try {
    GM_setValue(key, true);
  } catch (error) {
    console.warn('ImageFap could not index the saved original:', error);
  }
}

function indexPreviousOriginals(batch, results) {
  if (!batch.allOriginals) return;
  for (var result of results) {
    if (result.state !== 'saved') continue;
    var key = getSavedOriginalKey(result.photoId, batch.destination);
    if (key && !hasSavedOriginal(key)) indexSavedOriginal(key);
  }
}

var localOriginalDownloadLocks = new Map();

async function downloadPhotoOnce(photoId, destination, allowDuplicates, signal, transfer) {
  var key = getSavedOriginalKey(photoId, destination);
  if (!key) return transfer();

  async function save() {
    if (signal?.aborted) return { success: false };
    if (!allowDuplicates && hasSavedOriginal(key)) return { duplicate: true };
    var result = await transfer();
    if (result.success && result.original && !result.submitted) indexSavedOriginal(key);
    return result;
  }

  if (navigator.locks?.request) return navigator.locks.request(key, signal ? { signal: signal } : {}, save);
  // Serialize single saves and the queue within this page on browsers without Web Locks.
  var pending = localOriginalDownloadLocks.get(key) || Promise.resolve();
  var current = pending.catch(function () {}).then(save);
  localOriginalDownloadLocks.set(key, current);
  try {
    return await current;
  } finally {
    if (localOriginalDownloadLocks.get(key) === current) localOriginalDownloadLocks.delete(key);
  }
}

function getDownloadFailureReason(error) {
  var detail = typeof error === 'string' ? error : error?.message || error?.error || error?.details?.current;
  return typeof detail === 'string' ? detail.replace(/https?:\/\/\S+/gi, '[URL]').trim().slice(0, 160) : '';
}

function downloadWithManager(source, filename, signal, reportFailure) {
  if (typeof GM_download !== 'function') return Promise.resolve(false);
  return runDownloadRequest(signal, function (finish, isFinished) {
    return GM_download({
      url: source,
      name: filename,
      saveAs: false,
      onload: function () { finish(true); },
      onerror: function (error) {
        if (!isFinished()) console.warn('Powerfap: GM_download error:', error);
        if (!isFinished()) reportFailure?.(getDownloadFailureReason(error) || 'The download manager could not save the file.');
        finish(false);
      },
      ontimeout: function () {
        if (!isFinished()) console.warn('Powerfap: GM_download timed out');
        if (!isFinished()) reportFailure?.('The download manager timed out.');
        finish(false);
      },
    });
  });
}

async function downloadSingleAttempt(url, filename, signal, reportFailure, reportSubmission) {
  var saved = await downloadWithManager(url, filename, signal, reportFailure);
  if (saved || signal?.aborted) return saved;
  try {
    return await downloadViaBlob(url, filename, signal, reportFailure, reportSubmission);
  } catch (error) {
    console.warn('ImageFap could not save the file:', error);
    reportFailure?.(getDownloadFailureReason(error) || 'Could not save the photo.');
    return false;
  }
}

async function downloadViaBlob(url, filename, signal, reportFailure, reportSubmission) {
  if (signal?.aborted) return false;
  var folderDownload = filename.includes('/');
  if (folderDownload && typeof GM_download !== 'function') return false;
  if (typeof GM_xmlhttpRequest !== 'function') {
    if (folderDownload) return false;
    fallbackAnchorDownload(url, filename);
    reportSubmission?.();
    return true;
  }

  var blob = await runDownloadRequest(signal, function (finish) {
    return GM_xmlhttpRequest({
      method: 'GET',
      url: url,
      headers: { Referer: window.location.href },
      responseType: 'blob',
      onload: function (response) {
        if (response.status !== 200) reportFailure?.('Image server returned HTTP ' + response.status + '.');
        else if (!response.response) reportFailure?.('The image server returned an empty response.');
        finish(response.status === 200 && response.response);
      },
      onabort: function () { finish(false); },
      onerror: function () { reportFailure?.('Could not reach the image server.'); finish(false); },
      ontimeout: function () { reportFailure?.('The image server timed out.'); finish(false); },
    });
  });
  if (!blob || signal?.aborted) return false;
  // The browser's anchor download attribute flattens directory separators.
  if (folderDownload) return downloadWithManager(blob, filename, signal, reportFailure);

  var blobUrl = URL.createObjectURL(blob);
  try {
    fallbackAnchorDownload(blobUrl, filename);
    reportSubmission?.();
    return true;
  } finally {
    setTimeout(function () { URL.revokeObjectURL(blobUrl); }, 1000);
  }
}

function downloadSingleFile(url, filename) {
  return downloadSingleAttempt(url, filename).then(function (saved) {
    if (saved) showToast('Download started: ' + filename);
    else showToast(filename.includes('/') ? 'Could not save to the requested gallery folder.' : 'Could not save the file.', {
      variant: 'download-warning',
    });
    return saved;
  });
}

async function downloadSingleFileWithRetry(url, filename, maxRetries, fallbackThumbUrl, signal, reportRetry) {
  var attempts = 0;
  var reason = '';
  var submitted = false;
  maxRetries = maxRetries || 2;
  while (attempts <= maxRetries && !signal?.aborted) {
    var targetUrl = (attempts === maxRetries && fallbackThumbUrl) ? fallbackThumbUrl : url;
    var ok = await downloadSingleAttempt(targetUrl, filename, signal,
      function (message) { reason = message; }, function () { submitted = true; });
    if (ok) {
      return { success: true, retryCount: attempts, submitted: submitted, original: isFullSizeDownload(targetUrl) };
    }
    attempts++;
    if (attempts <= maxRetries) {
      var deadline = performance.now() + 800 * attempts;
      for (var remaining = deadline - performance.now(); remaining > 0 && !signal?.aborted; remaining = deadline - performance.now()) {
        reportRetry?.(Math.ceil(remaining / 1000));
        await delay(Math.min(1000, remaining), signal);
      }
      if (!signal?.aborted) reportRetry?.(0);
    }
  }
  return { success: false, retryCount: attempts - 1, reason: reason || 'Could not save the photo after retrying.' };
}

function fallbackAnchorDownload(url, filename) {
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

