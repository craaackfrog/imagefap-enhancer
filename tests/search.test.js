// The mock search page. Run: npm test
require('./mock').run(async (open, ok) => {
  const page = await open({ url: '/gallery.php?search=film', viewport: { width: 1400, height: 900 } });
  const texts = (sel) => page.$$eval(sel, (list) => list.map((n) => n.textContent.trim()));
  ok((await texts('.ife-page-head h1')).join() === 'film', 'the title is the search');
  ok(await page.inputValue('.ife-search input') === 'film', 'the header keeps the search text');
  const titles = (await texts('.ife-side h2')).join();
  ok(['Added', 'Photo size', 'Sort by', 'Categories'].every((t) => titles.includes(t)), 'filter groups: ' + titles);
  ok((await texts('.ife-side-rows:has(h2:text-is("Sort by")) .ife-side-row')).join() === 'Images,Quality,Added', 'sort options');
  ok((await texts('.ife-side-rows:has(h2:text-is("Sort by")) [aria-current]')).join() === 'Added', 'only the current sort is on');
  await page.waitForFunction(() => document.querySelectorAll('.ife-gallery').length === 100);
  ok(true, 'the first request brings 100 galleries, also those without thumbnails');
  ok(await page.getAttribute('.ife-gallery', 'data-gallery-id') === '3000', 'tiles know their gallery');
  ok(await page.$eval('table[width="1000"]', (n) => getComputedStyle(n).display) === 'none', 'the old results are hidden');
  ok((await page.getAttribute('.ife-side-rows:has(h2:text-is("Categories")) [aria-current]', 'href')).endsWith('/gallery.php?search=film'), 'the selected category removes itself');
  await page.hover('.ife-tile >> nth=1');
  await page.waitForTimeout(250);
  await page.shot('search');
  await page.click('.ife-side-row:has-text("High quality")');
  await page.waitForURL(/filter_size=hd/);
  ok(true, 'a filter reloads the page with its value');
  ok(!page.errors.length, 'no errors' + (page.errors.length ? ': ' + page.errors.join(' | ') : ''));

  // ImageFap's own search button is named "submit", which hides the form's submit() method.
  await page.fill('.ife-search input', 'red & blue');
  await page.press('.ife-search input', 'Enter');
  await page.waitForURL('**/gallery.php?search=red%20%26%20blue');
  await page.fill('.ife-search input', 'boats');
  await page.click('.ife-search button');
  await page.waitForURL('**/gallery.php?search=boats');
  ok(true, 'the search bar searches with Enter and with its button');

  // Picking galleries for download.
  const picks = await open({ url: '/gallery.php?search=film', viewport: { width: 1400, height: 900 } });
  await picks.waitForFunction(() => document.querySelectorAll('.ife-gallery').length === 100);
  await picks.click('.ife-head-end > .ife-chip');
  await picks.click('.ife-gallery >> nth=1');
  await picks.click('.ife-gallery >> nth=2');
  await picks.click('.ife-gallery >> nth=50');
  ok(await picks.isVisible('.ife-head-end > .ife-btn') && await picks.evaluate(() => { const n = document.querySelector('.ife-head-end > .ife-btn'), b = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }), 'the download button follows the scroll');
  await picks.waitForTimeout(300);
  await picks.shot('search-pick');
  await picks.evaluate(() => {
    window.queued = [];
    enqueueDownloadBatches = (list) => window.queued.push(...list);
    // The third gallery cannot be read.
    prepareCatalogDownload = async (entry) => {
      if (entry.galId === '3050') throw new Error('Could not find photos for this gallery.');
      return { title: entry.album.title, count: 40, destination: 'Browser Downloads', results: new Map() };
    };
  });
  await picks.click('.ife-head-end > .ife-btn');
  const rows = () => picks.$$eval('.ife-row', (list) => list.map((n) => n.innerText.replace(/\n/g, ' | ')));
  ok((await rows())[1].startsWith('Checking the galleries'), 'the review checks each gallery first');
  await picks.waitForFunction(() => document.querySelector('.ife-row:nth-of-type(3)')?.innerText.startsWith('Download 2'), null, { timeout: 8000 }).catch(() => {});
  await picks.waitForTimeout(300);
  await picks.shot('palette-review');
  const listed = await rows();
  ok(listed[1] === 'Download 2 galleries | 80 photos' && listed[4].includes('Could not find photos'), 'then says what can be downloaded: ' + listed.join(' / '));
  await picks.click('.ife-row >> nth=3');
  ok((await rows())[1] === 'Download 1 gallery | 40 photos', 'a gallery can be taken out');
  await picks.click('.ife-row >> nth=1');
  ok(await picks.evaluate(() => window.queued.length) === 1 && await picks.textContent('.ife-pal-chip') === 'Queue and history', 'the rest joins the queue, and the palette shows it');
  await picks.keyboard.press('Escape');
  await picks.keyboard.press('Escape');
  ok(await picks.textContent('.ife-head-end > .ife-btn') === 'Download 1 gallery', 'only the gallery that failed stays picked');
  ok(!picks.errors.length, 'no errors while picking: ' + picks.errors.join(' | '));

  const small = await open({ url: '/gallery.php?search=film', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await small.click('.ife-head-end > .ife-chip');
  await small.click('.ife-gallery >> nth=11');
  ok(await small.evaluate(() => { const n = document.querySelector('.ife-head-end > .ife-btn'), b = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }), 'the button follows the scroll on a phone');
  await small.shot('search-pick-phone');

  // Endless scroll.
  const list = await open({ url: '/gallery.php?search=film', viewport: { width: 1400, height: 900 } });
  const ids = () => list.$$eval('.ife-gallery', (n) => n.map((t) => Number(t.dataset.galleryId)));
  const isWhole = (n, count) => n.length === count && n.every((id, i) => id === 3000 + i);
  await list.waitForFunction(() => document.querySelectorAll('.ife-gallery').length === 100);
  await list.waitForTimeout(300);
  ok(list.fetched.length === 1, 'nothing else loads until you scroll: ' + list.fetched.join());
  list.failNext = true;
  await list.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await list.click('.ife-more .ife-btn:text("Try again")');
  await list.waitForFunction(() => document.querySelectorAll('.ife-gallery').length === 200);
  ok(isWhole(await ids(), 200), 'a failed page can be tried again, and no gallery repeats');
  await list.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await list.waitForFunction(() => document.querySelectorAll('.ife-gallery').length === 250);
  ok(isWhole(await ids(), 250) && !(await list.isVisible('.ife-more')), 'the list ends after its last page');

  // Back to the same place.
  await list.evaluate(() => document.querySelector('[data-gallery-id="3180"]').scrollIntoView({ block: 'start' }));
  const before = await list.$eval('[data-gallery-id="3180"]', (n) => n.getBoundingClientRect().top);
  await list.evaluate(() => { location.href = '/pictures/4000/Film-scans'; });
  await list.waitForSelector('.ife-gallery-page');
  await list.goBack();
  // The mock answers slowly while the thumbnails load.
  await list.waitForFunction(() => Math.abs(document.querySelector('[data-gallery-id="3180"]')?.getBoundingClientRect().top) < 50, null, { timeout: 15000 });
  const after = await list.$eval('[data-gallery-id="3180"]', (n) => n.getBoundingClientRect().top);
  ok(Math.abs(before - after) < 3, 'going back finds the same place: ' + before + ', ' + after);
  ok(!list.errors.length, 'no errors while scrolling ' + list.errors.join(' | '));

  const home = await open({ url: '/', viewport: { width: 1400, height: 900 } });
  await home.keyboard.press('Shift+Space');
  await home.keyboard.type('red & blue');
  await home.keyboard.press('Enter');
  await home.waitForURL('**/gallery.php?search=red%20%26%20blue');
  ok(!page.errors.length && !home.errors.length, 'the palette searches from another page');

  const phone = await open({ url: '/gallery.php?search=film', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phone.shot('phone-search');
  ok(!phone.errors.length, 'no errors on a phone');
});
