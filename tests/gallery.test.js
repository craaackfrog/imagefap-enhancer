// The mock gallery page, signed out and as its owner. Run: npm test
require('./mock').run(async (open, ok) => {
  const url = '/pictures/4000/Film-scans';
  const page = await open({ viewport: { width: 1400, height: 900 }, url });
  const text = (selector) => page.$eval(selector, (n) => n.innerText.replace(/\s+/g, ' ').trim());
  ok(await text('.ife-gallery-title') === 'Film scans, volume 3', 'the title');
  ok(await text('.ife-side-by') === 'user_1' && await text('.ife-facts') === 'Photos 30 Rating 9.5 from 12', 'author, count and rating: ' + await text('.ife-facts'));
  ok(!/usergallery|showfavorites/.test(await page.$eval('#ife-menu', (n) => n.innerHTML)), "the uploader's tabs stay out of the header");
  ok(await page.$$eval('.ife-photo', (n) => new Set(n.map((t) => { const b = t.getBoundingClientRect(); return Math.round(b.width) + 'x' + Math.round(b.height); })).size === 1 && n.length === 24), 'every photo has the same size');
  ok(await page.$$eval('.ife-pages .ife-chip', (n) => n.map((c) => c.textContent).join()) === '1,2,Next', 'page links');
  ok(await text('.ife-side [aria-current]') === 'Pages', 'pages or all photos');
  ok(await page.isVisible('text=Report'), 'the report link is visible');
  ok(!(await page.isVisible('text=In the favorites of')), 'no empty favorites list');
  ok(await page.evaluate(() => extractLiveDomGalleryItems('4000').length) === 24, 'the viewer finds the photos');
  ok(await page.evaluate(() => getActiveGalleryTitle()) === 'Film scans, volume 3', 'downloads use the title');
  await page.evaluate(() => { document.getElementById('galleryUsersFavorites').innerHTML = '<table><tr><td><div><a href="/profile.php?user=user_2"><img src="/img/9/100/100.svg"></a></div></td></tr><tr><td colspan="5"><a href="" onclick="return loadFavoritesPage(4000,0)">:: View more ::</a></td></tr></table>'; });
  await page.waitForSelector('text=In the favorites of');
  ok(await page.isVisible('#galleryUsersFavorites .ife-chip:text-is("View more")') && await page.$$eval('.ife-block:has(#galleryUsersFavorites) .ife-tile', (n) => n.length) === 1, 'people who saved it');
  await page.shot('gallery');
  // The mock has no photo pages to load, so this stops where the viewer starts loading.
  await page.evaluate(() => { window.preRun = (...args) => { window.opened = args.slice(0, 3).join(); }; });
  await page.click('.ife-photo >> nth=2');
  ok(await page.evaluate(() => window.opened) === '7002,4000,' + await page.textContent('.ife-gallery-title'), 'a photo opens the viewer with the title of the gallery: ' + await page.evaluate(() => window.opened));
  ok(page.errors.length === 0, 'no errors ' + page.errors.join(' | '));

  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, url });
  ok(await phone.evaluate(() => document.documentElement.scrollWidth) <= 390, 'the phone page does not scroll sideways');
  await phone.shot('gallery-phone');

  const own = await open({ viewport: { width: 1400, height: 900 }, url, signedIn: true });
  await own.evaluate(() => { window.gman = { description: { save() { window.saved = document.getElementById('gdesc_text').value; document.getElementById('gal_desc_saved').style.display = 'block'; } } }; });
  await own.click('text=Description');
  await own.fill('.ife-editor:not([hidden]) textarea', 'Scanned at home');
  await own.click('.ife-editor:not([hidden]) .ife-btn');
  await own.waitForFunction(() => document.querySelector('.ife-editor:not([hidden]) [role="status"]').textContent === 'Saved');
  ok(await own.evaluate(() => window.saved) === 'Scanned at home', "the description goes through ImageFap's form");
  await own.evaluate(() => { document.getElementById('favorites_container').innerHTML = '<table><tr><td><select id="user_favorite_maps"><option>Folder</option></select><input type="button" value="Add"></td></tr></table>'; });
  await own.waitForSelector('#favorites_container > table');
  ok(await own.isVisible('#user_favorite_maps'), 'the folder form opens');
  await own.shot('gallery-own');
  await own.keyboard.press('Escape');
  ok(await own.isVisible('#favorites_container > .ife-btn'), 'Esc closes the folder form');
  ok(own.errors.length === 0, 'no errors for the owner ' + own.errors.join(' | '));
});
