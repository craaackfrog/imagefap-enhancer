// The mock gallery page, signed out and as its owner. Run: npm test
require('./mock').run(async (open, ok) => {
  const url = '/pictures/4000/Film-scans';
  const page = await open({ viewport: { width: 1400, height: 900 }, url });
  const text = (selector) => page.$eval(selector, (n) => n.innerText.replace(/\s+/g, ' ').trim());
  ok(await text('.ife-gallery-title') === 'Film scans, volume 3', 'the title');
  ok(await text('.ife-side-by') === 'user_1' && await text('.ife-facts') === 'Photos 230 Rating 9.5 from 12', 'author, count and rating: ' + await text('.ife-facts'));
  ok(!/usergallery|showfavorites/.test(await page.$eval('#ife-menu', (n) => n.innerHTML)), "the uploader's tabs stay out of the header");
  await page.waitForFunction(() => document.querySelectorAll('.ife-photo').length === 230);
  ok(await page.$$eval('.ife-photo', (n) => n.every((t, i) => t.dataset.photoId === String(7000 + i))) && page.fetched.filter((u) => u.includes('view=2')).join() === [0, 1, 2].map((n) => `/pictures/4000/Film-scans?gid=4000&page=${n}&view=2`).join(), 'every photo loads by itself, in order: ' + page.fetched.join());
  ok(await page.$$eval('.ife-photo', (n) => new Set(n.map((t) => { const b = t.getBoundingClientRect(); return Math.round(b.width) + 'x' + Math.round(b.height); })).size === 1 && n.length === 230), 'every photo has the same size');
  ok(!(await page.isVisible('.ife-more')), 'nothing is left to load');
  ok(await page.isVisible('text=Report'), 'the report link is visible');
  ok(!(await page.isVisible('text=In the favorites of')), 'no empty favorites list');
  ok(await page.evaluate(() => extractLiveDomGalleryItems('4000').length) === 230, 'the viewer finds the photos');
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

  // Page 6 of ImageFap's own pages.
  const middle = await open({ viewport: { width: 1400, height: 900 }, url: url + '?gid=4000&page=5&view=0' });
  await middle.waitForFunction(() => document.querySelectorAll('.ife-photo').length === 230);
  ok(await middle.$$eval('.ife-photo', (n) => n.every((t, i) => t.dataset.photoId === String(7000 + i))), 'an address in the middle also gets every photo in order');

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
  const save = '.ife-side-actions > .ife-btn', label = () => own.textContent(save);
  await own.evaluate(() => {
    const send = window.fetch;
    window.fetch = (url) => { if (!String(url).includes('gallery_add_favorites')) return send(url); window.sent = url; return Promise.resolve(new Response('<select id="user_favorite_maps"><option value="0">New</option><option value="8">Portraits</option></select>')); };
  });
  ok(await label() === 'Add to favorites', 'the save button');
  await own.click(save);
  await own.waitForSelector('#ife-favorite-menu');
  ok(await own.evaluate(() => { const [a, b] = [...document.querySelectorAll('#ife-favorite-menu > form > *')].map((n) => n.getBoundingClientRect()); return a.top === b.top && a.bottom === b.bottom; }), 'the folder name and Create line up');
  await own.shot('gallery-own');
  await own.click('#ife-favorite-menu .ife-menu-row');
  await own.waitForFunction((s) => document.querySelector(s).textContent === 'In your favorites', save);
  ok(/gid=4000&type=gallery&folder=8$/.test(await own.evaluate(() => window.sent)) && !(await own.$('#ife-favorite-menu')), 'a folder saves the gallery');
  ok(await own.evaluate((s) => Math.abs(document.querySelector(s).getBoundingClientRect().top - document.getElementById('ife-gallery-grid').getBoundingClientRect().top) < 2, save), 'the saved button stays beside the grid button');
  await own.click(save);
  await own.waitForSelector('#ife-favorite-menu');
  ok(own.url().includes('/pictures/'), 'after saving, the button still opens the folders');
  ok(own.errors.length === 0, 'no errors for the owner ' + own.errors.join(' | '));
});
