// The mock favorites folders. Run: npm test
require('./mock').run(async (open, ok) => {
  const url = '/showfavorites.php?userid=1', desktop = { width: 1400, height: 900 };
  const texts = (page, selector) => page.$$eval(selector, (n) => n.map((x) => x.textContent.trim()).join());
  const page = await open({ viewport: desktop, url });
  ok(await texts(page, '.ife-page-head h1') === 'All folders', 'the overview title');
  ok(await texts(page, '.ife-page-head small') === '3 folders', 'the folder count');
  ok(await texts(page, '.ife-side [aria-current]') === 'All folders3,Favorites', 'the current folder and page');
  ok(await texts(page, '.ife-tile') === 'Film,Photos,Later', 'one tile per folder');
  ok(await page.$$eval('.ife-tile-empty', (n) => n.length) === 1, 'a folder without a cover gets an icon');
  await page.shot('folders');

  const galleries = await open({ viewport: desktop, url: url + '&folderid=11' });
  ok(await texts(galleries, '.ife-page-head h1') === 'Film', 'the folder title');
  ok(await texts(galleries, '.ife-side-rows:first-child .ife-side-row:not(.ife-side-more)') === 'All folders3,Film,Photos,Later', 'the folders');
  await galleries.fill('.ife-search input', 'zzz');
  ok(!(await galleries.isVisible('.ife-gallery')), 'the search filters this folder');
  await galleries.fill('.ife-search input', '');
  ok(await texts(galleries, '.ife-gallery .ife-badge') === '14,15,16', 'photo counts');
  ok(await galleries.$$eval('.ife-gallery:first-child .ife-shot', (n) => n.length) === 3, 'preview photos');
  ok(!(await galleries.isVisible('.ife-head-end > .ife-btn')), 'no download button before you select');
  await galleries.click('.ife-head-end > .ife-chip');
  ok(await galleries.isDisabled('.ife-head-end > .ife-btn'), 'nothing to download yet');
  await galleries.evaluate(() => { window.preRun = () => { window.opened = true; }; });
  await galleries.click('.ife-gallery:nth-child(1)');
  await galleries.click('.ife-gallery:nth-child(3)');
  ok(!(await galleries.evaluate(() => window.opened)), 'picking a gallery does not open it');
  ok(await texts(galleries, '.ife-head-end > .ife-btn') === 'Download 2 galleries', 'the number of picked galleries');
  await galleries.shot('folder-pick');
  await galleries.click('.ife-head-end > .ife-btn');
  ok(await galleries.isVisible('.pf-dl-review[open]'), 'the download review opens');
  ok(await galleries.evaluate(() => JSON.stringify(readCatalogDownloadAlbum(document.querySelector('.ife-gallery'))).includes('"owner":"user_1","fromFavorites":true')), 'downloads go under the profile name');

  const photos = await open({ viewport: desktop, url: url + '&folderid=12' });
  ok(await photos.$$eval('.ife-photo', (n) => n.map((x) => x.dataset.photoId).join()) === '771,772,773,774', 'one tile per photo');
  ok(await texts(photos, '.ife-pages > *') === '1,2,Next', 'pages');
  await photos.evaluate(() => { window.preRun = (photo, gallery) => { window.opened = [photo, gallery]; }; });
  await photos.click('.ife-photo:nth-child(2)');
  ok((await photos.evaluate(() => window.opened))?.[0] === '772', 'a photo opens in the viewer');
  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, url: url + '&folderid=13' });
  ok(await texts(phone, '.ife-empty') === 'This folder is empty.', 'an empty folder');
  ok(await phone.evaluate(() => document.documentElement.scrollWidth) <= 390, 'the phone page does not scroll sideways');
  const errors = [page, galleries, photos, phone].flatMap((p) => p.errors);
  ok(!errors.length, 'no errors ' + errors.join(' | '));
});
