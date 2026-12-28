// The download queue and history inside the palette. Run: npm test
const { execFileSync } = require('child_process');
require('./mock').run(async (open, ok) => {
  const page = await open({ viewport: { width: 1400, height: 900 } });
  const chip = () => page.evaluate(() => { const n = document.querySelector('.ife-pal-chip'); return n.hidden ? '' : n.textContent; });
  const titles = () => page.$$eval('.ife-row-title', (rows) => rows.map((n) => n.textContent));
  const has = async (title) => (await titles()).includes(title);
  const row = (title) => page.click(`.ife-row:has(.ife-row-title:text-is("${title}"))`);

  await page.keyboard.press('Shift+Space');
  await row('Queue and history');
  ok(await chip() === 'Queue and history', 'the queue and history are a page of the palette');
  ok(await has('No galleries waiting') && await has('No gallery downloads yet') && !await has('Clear history'), 'the empty page says so');
  ok(await has('One gallery') && await has('Several galleries'), 'an empty queue says how to start a download');
  await row('One gallery');
  ok(await chip() === 'Queue and history' && (await page.textContent('.ife-pal-detail')).includes('click Save all'), 'the help explains where the button is');
  await row('No galleries waiting');
  ok(!page.errors.length, 'an empty row does nothing');
  await page.waitForTimeout(300);
  await page.shot('palette-downloads-empty');

  await page.evaluate(() => {
    const batch = (id, title, more) => ({
      id, key: 'k' + id, title, destination: 'ImageFab/user_1/' + title, count: 60, allOriginals: true, gallery: { galId: String(4000 + id) }, targets: null, results: new Map(), ...more,
    });
    const failure = { key: 'p8001', photoId: '8001', index: 1, reason: 'Timed out', state: 'failed' };
    rememberDownloadBatch(batch(1, 'Old harbor'), '60 files downloaded', 60);
    rememberDownloadBatch(batch(2, 'Night trains', { results: new Map([['p8001', failure]]) }), '59 downloaded · 1 failed', 59);
    pendingDownloadBatches.push(batch(3, 'Film scans'), batch(4, 'City <b>lights</b>'), batch(5, 'Winter coast'));
    downloadQueueNeedsResume = true;
    window.started = [];
    startNextDownloadBatch = () => { window.started.push(pendingDownloadBatches[0].title); };
    updateGridDownloadBar();
  });
  ok(await has('Film scans') && await has('City <b>lights</b>') && await has('Night trains'), 'the page follows the queue while it is open');
  ok(!await has('One gallery'), 'the help leaves when the queue has something');
  await page.shot('palette-downloads');

  await row('Winter coast');
  ok(await chip() === 'Download' && await has('Download next'), 'a waiting gallery opens its actions');
  await page.shot('palette-download');
  await row('Download next');
  ok(await page.evaluate(() => pendingDownloadBatches[0].title) === 'Winter coast', 'a gallery moves to the front');
  await row('Remove');
  ok(await chip() === 'Queue and history' && !await has('Winter coast'), 'a removed gallery leaves the queue and its page');

  await row('Night trains');
  ok(await has('Retry failed') && await has('Photo 2'), 'a finished download lists its failed photos');
  await page.keyboard.press('Escape');
  ok(await chip() === 'Queue and history' && await page.textContent('.ife-row.sel .ife-row-title') === 'Night trains', 'Esc goes back to the row');
  await row('Night trains');
  await row('Retry failed');
  ok(await page.evaluate(() => pendingDownloadBatches.at(-1).retryOf === downloadBatchHistory[0].historyKey) && await chip() === 'Queue and history', 'failed photos are queued again');
  await row('Resume downloads');
  ok(await page.evaluate(() => window.started.join()) === 'Film scans', 'the paused queue resumes');

  await page.keyboard.press('Escape');
  ok(await chip() === '', 'Esc leaves the page');
  await page.fill('#ife-pal-input', 'harbor');
  ok((await titles())[0] === 'Old harbor', 'the search finds a past download from anywhere');
  await page.fill('#ife-pal-input', 'files downloaded');
  ok(!await has('Old harbor'), 'the history does not flood other searches');
  await page.fill('#ife-pal-input', 'clear history');
  await page.keyboard.press('Enter');
  ok(await page.evaluate(() => downloadBatchHistory.length) === 2 && await has('Clear all history?'), 'clearing asks first');
  await page.keyboard.press('Enter');
  ok(await page.evaluate(() => downloadBatchHistory.length + GM_listValues().filter((k) => k.startsWith(downloadArchivePrefix)).length) === 0, 'clearing empties the saved history');
  ok(await page.evaluate(() => document.activeElement.id) === 'ife-pal-input', 'the keyboard stays in the palette');

  // A running download. The mock's download manager never answers, so it stays on the first photo.
  await page.reload();
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const target = { key: 'p1', photoId: '1', index: 0, filename: '1.jpg' };
    enqueueDownloadBatch({ id: 90, key: 'k90', title: 'Long run', destination: 'ImageFab/Long run', count: 1, gallery: { galId: '4090' }, results: new Map(), targets: [target], jobs: [{ target, src: 'https://www.imagefap.com/images/full/1.jpg', filename: '1.jpg' }], allowDuplicates: true });
    minimizeDownloadPanel();
  });
  await page.keyboard.press('Shift+Space');
  await row('Queue and history');
  ok(await page.textContent('.ife-section') === 'Downloading' && await has('Long run'), 'the running download is on the page');
  await row('Long run');
  ok(await has('Pause') && await has('Show progress') && await has('Cancel'), 'a running download can be paused, shown and canceled');
  await row('Cancel');
  await page.waitForTimeout(400);
  ok(await chip() === 'Queue and history' && await has('Long run') && await has('Clear history'), 'a canceled download moves to the history by itself');

  // A download whose files arrive one by one, so it can be paused in the middle.
  await page.evaluate(() => {
    pfDownloadZip = false;
    window.saved = [];
    GM_download = (o) => { window.arrive = () => { window.saved.push(o.name); o.onload(); }; };
    const targets = [1, 2, 3].map((n) => ({ key: 'q' + n, photoId: '', index: n - 1, filename: n + '.jpg' }));
    enqueueDownloadBatch({ id: 91, key: 'k91', title: 'Slow boat', destination: 'ImageFab/Slow boat', count: 3, gallery: { photoId: '1', galId: '4091' }, results: new Map(), targets, jobs: targets.map((target) => ({ target, src: 'https://www.imagefap.com/images/full/1.jpg', filename: target.filename })), allowDuplicates: true });
  });
  const arrive = async (n) => { await page.waitForFunction(() => window.arrive); await page.evaluate(() => { const next = window.arrive; window.arrive = null; next(); }); await page.waitForFunction((n) => window.saved.length === n, n); };
  await arrive(1);
  await page.waitForFunction(() => window.arrive);
  await row('Slow boat');
  await row('Pause');
  await arrive(2);
  await page.waitForFunction(() => !activeDownloadBatch);
  ok(await page.evaluate(() => pendingDownloadBatches[0].paused && pendingDownloadBatches[0].results.size === 2 && !window.arrive), 'a pause lets the current file finish and starts no other');
  await page.keyboard.press('Escape');
  await row('Resume downloads');
  await arrive(3);
  await page.waitForFunction(() => !activeDownloadBatch);
  ok(await page.evaluate(() => window.saved.join() + downloadBatchHistory[0].summary) === '1.jpg,2.jpg,3.jpg3 files downloaded', 'the resumed download goes on where it stopped');

  // One zip per gallery. The image server answers one photo at a time, and one photo is missing.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  const serve = () => page.evaluate(() => {
    pfDownloadZip = true;
    window.asked = [];
    GM_xmlhttpRequest = (o) => {
      const id = o.url.match(/(\d+)\.jpg/)[1];
      window.asked.push(id);
      const answer = () => o.onload(id === '3' && !window.isFixed ? { status: 404 } : { status: 200, response: new Blob(['photo ' + id], { type: 'image/jpeg' }) });
      if (window.asked.length === window.holdAt) window.arrive = answer; else setTimeout(answer, 5);
      return { abort() {} };
    };
    // The real lookup reads the site; here every photo has a known address.
    recoverQueuedPhotoJobs = async (batch) => batch.targets.filter((t) => !batch.results.has(t.key)).map((target) => ({ target, src: 'https://www.imagefap.com/images/full/' + target.photoId + '.jpg', filename: target.filename }));
  });
  const read = async (download) => JSON.parse(execFileSync('python3', ['-c', 'import json,sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({n:z.read(n).decode() for n in z.namelist()}))', await download.path()], { encoding: 'utf8' }));
  await serve();
  await page.evaluate(() => {
    window.holdAt = 2;
    const targets = [1, 2, 3, 4].map((n) => ({ key: 'z' + n, photoId: String(n), index: n - 1, filename: 'Caf\u00e9 ' + n + '.jpg' }));
    downloadPanelMinimized = false;
    enqueueDownloadBatches([
      { id: 92, key: 'k92', title: 'Film: scans', destination: 'Browser Downloads', count: 4, gallery: { photoId: '1', galId: '4092' }, results: new Map(), targets, jobs: null },
      { id: 93, key: 'k93', title: 'Next one', destination: 'Browser Downloads', count: 2, gallery: { photoId: '1', galId: '4093' }, results: new Map(), targets: targets.slice(0, 2), jobs: null },
    ]);
  });
  await page.waitForFunction(() => window.arrive);
  await page.waitForTimeout(400);
  await page.shot('download-panel');
  ok(await page.textContent('#pf-dl-title') === 'Film: scans' && await page.textContent('#pf-dl-status-text') === 'Downloading 2 of 4' && await page.textContent('#pf-btn-dl-queue') === 'Queue 1', 'the panel shows the gallery, its progress and the queue');
  await page.click('#pf-btn-dl-pause');
  await page.evaluate(() => window.arrive());
  await page.waitForFunction(() => !activeDownloadBatch);
  await page.waitForTimeout(400);
  await page.shot('download-panel-paused');
  ok(await page.isVisible('#pf-btn-dl-resume') && !await page.isVisible('#pf-btn-dl-pause'), 'a paused panel offers to resume');
  await page.click('#pf-btn-dl-queue');
  ok(await chip() === 'Queue and history' && await has('Film: scans'), 'the queue button opens the palette on its page');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  await page.reload();
  await page.waitForTimeout(500);
  await serve();
  let coming = page.waitForEvent('download', { timeout: 15000 });
  const second = coming.then(() => page.waitForEvent('download', { timeout: 15000 }));
  await page.click('#pf-btn-dl-resume');
  const zip = await coming;
  ok(zip.suggestedFilename() === 'Film scans.zip', 'the zip has the name of the gallery: ' + zip.suggestedFilename());
  ok(JSON.stringify(await read(zip)) === JSON.stringify({ 'Caf\u00e9 1.jpg': 'photo 1', 'Caf\u00e9 2.jpg': 'photo 2', 'Caf\u00e9 4.jpg': 'photo 4' }), 'the zip holds every photo that came');
  ok(!await page.evaluate(() => window.asked.slice(0, 4).some((id) => id === '1' || id === '2')), 'a refresh keeps the photos that came before it');
  ok((await second).suggestedFilename() === 'Next one.zip', 'the next gallery gets its own zip');
  await page.waitForFunction(() => !activeDownloadBatch);
  ok(await page.evaluate(async () => (await caches.keys()).length) === 0, 'nothing is left in the cache');
  coming = page.waitForEvent('download', { timeout: 15000 });
  await page.evaluate(() => {
    window.isFixed = true;
    // Two missing photos make a zip; a single one is saved as it is.
    const record = downloadBatchHistory.find((entry) => entry.id === 92);
    record.failures.push({ ...record.failures[0], key: 'z5', photoId: '5', filename: '5.jpg' });
    writeDownloadHistoryRecord(record);
    retryFailedDownload(record.historyKey);
  });
  const retried = await coming;
  ok(retried.suggestedFilename() === 'Film scans - retry.zip' && Object.keys(await read(retried)).length === 2, 'the missing photos come in a zip of their own');
  await page.waitForFunction(() => !activeDownloadBatch);
  ok(await page.evaluate(() => downloadBatchHistory.find((entry) => entry.id === 92).failures.length) === 0, 'the history forgets the failures once the zip is saved');
  ok(!page.errors.length, 'no page errors: ' + page.errors.join(' | '));
});
