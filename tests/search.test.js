// The mock search page. Run: npm test
require('./mock').run(async (open, ok) => {
  const page = await open({ url: '/gallery.php?search=film', viewport: { width: 1400, height: 900 } });
  const texts = (sel) => page.$$eval(sel, (list) => list.map((n) => n.textContent.trim()));
  ok((await texts('.ife-results > h1')).join() === 'film', 'the title is the search');
  ok(await page.inputValue('.ife-search input') === 'film', 'the header keeps the search text');
  ok((await texts('.ife-filters .ife-seg button')).join() === 'Images,Quality,Added', 'sort options: ' + (await texts('.ife-filters .ife-seg button')).join());
  ok((await texts('.ife-seg [aria-pressed="true"]')).join() === 'Added', 'only the current sort is on');
  ok((await page.$$('.ife-select')).length === 3, 'size, date and page filters');
  ok((await texts('.ife-results .ife-tile-title')).length === 16, 'every gallery is listed, also without thumbnails');
  ok(await page.getAttribute('.ife-gallery', 'data-gallery-id') === '3000', 'tiles know their gallery');
  ok((await texts('.ife-pages > *')).join() === '1,2,3,Next', 'pages: ' + (await texts('.ife-pages > *')).join());
  ok(await page.$eval('table[width="1000"]', (n) => getComputedStyle(n).display) === 'none', 'the old results are hidden');
  ok(await page.getAttribute('.ife-results .ife-chip-row > .ife-chip', 'href') === '/gallery.php?search=film', 'the selected category comes first and removes itself');
  await page.hover('.ife-tile >> nth=1');
  await page.waitForTimeout(250);
  await page.shot('search');
  await page.selectOption('.ife-select >> nth=0 >> select', 'hd');
  await page.waitForURL(/filter_size=hd/);
  ok(true, 'a filter reloads the page with its value');
  ok(!page.errors.length, 'no errors' + (page.errors.length ? ': ' + page.errors.join(' | ') : ''));

  const phone = await open({ url: '/gallery.php?search=film', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phone.shot('phone-search');
  ok(!phone.errors.length, 'no errors on a phone');
});
