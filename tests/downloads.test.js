// The download queue and history inside the palette. Run: npm test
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
    closeDownloadHistory();
  });
  await page.keyboard.press('Shift+Space');
  await row('Queue and history');
  ok(await page.textContent('.ife-section') === 'Downloading' && await has('Long run'), 'the running download is on the page');
  await row('Long run');
  ok(await has('Pause') && await has('Show progress') && await has('Cancel'), 'a running download can be paused, shown and canceled');
  await row('Cancel');
  await page.waitForTimeout(400);
  ok(await chip() === 'Queue and history' && await has('Long run') && await has('Clear history'), 'a canceled download moves to the history by itself');
  ok(!page.errors.length, 'no page errors: ' + page.errors.join(' | '));
});
