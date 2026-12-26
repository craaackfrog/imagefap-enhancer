// The mock search page. Run: npm test
require('./mock').run(async (open, ok) => {
  const page = await open({ url: '/gallery.php?search=film', viewport: { width: 1400, height: 900 } });
  const texts = (sel) => page.$$eval(sel, (list) => list.map((n) => n.textContent.trim()));
  ok((await texts('.ife-page-head h1')).join() === 'film', 'the title is the search');
  ok(await page.inputValue('.ife-search input') === 'film', 'the header keeps the search text');
  const titles = (await texts('.ife-side h2')).join();
  ok(['Added', 'Photo size', 'Sort by', 'Categories', 'Per page'].every((t) => titles.includes(t)), 'filter groups: ' + titles);
  ok((await texts('.ife-side-rows:has(h2:text-is("Sort by")) .ife-side-row')).join() === 'Images,Quality,Added', 'sort options');
  ok((await texts('.ife-side-rows:has(h2:text-is("Sort by")) [aria-current]')).join() === 'Added', 'only the current sort is on');
  ok((await texts('.ife-page .ife-tile-title')).length === 16, 'every gallery is listed, also without thumbnails');
  ok(await page.getAttribute('.ife-gallery', 'data-gallery-id') === '3000', 'tiles know their gallery');
  ok((await texts('.ife-pages > *')).join() === '1,2,3,Next', 'pages: ' + (await texts('.ife-pages > *')).join());
  ok(await page.$eval('table[width="1000"]', (n) => getComputedStyle(n).display) === 'none', 'the old results are hidden');
  ok((await page.getAttribute('.ife-side-rows:has(h2:text-is("Categories")) [aria-current]', 'href')).endsWith('/gallery.php?search=film'), 'the selected category removes itself');
  await page.hover('.ife-tile >> nth=1');
  await page.waitForTimeout(250);
  await page.shot('search');
  await page.click('.ife-side-row:has-text("High quality")');
  await page.waitForURL(/filter_size=hd/);
  ok(true, 'a filter reloads the page with its value');
  ok(!page.errors.length, 'no errors' + (page.errors.length ? ': ' + page.errors.join(' | ') : ''));

  const phone = await open({ url: '/gallery.php?search=film', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phone.shot('phone-search');
  ok(!phone.errors.length, 'no errors on a phone');
});
