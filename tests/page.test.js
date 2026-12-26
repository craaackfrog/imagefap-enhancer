// The mock home page: header, tiles, palette, debug blur and viewer. Run: npm test
require('./mock').run(async (open, ok) => {
  const view = (page) => page.evaluate(() => {
    const items = Array.from({ length: 24 }, (_, i) => {
      const [w, h] = [[1600, 1067], [1000, 1500], [1400, 1400]][i % 3];
      return { src: `/img/${i}/${w}/${h}.svg`, thumb: `/img/${i}/${w / 10}/${Math.round(h / 10)}.svg` };
    });
    openNativeLightbox(items, 3);
  });

  const page = await open({ viewport: { width: 1400, height: 900 } });
  ok(await page.css('body', 'background-color') === 'rgb(15, 15, 15)', 'page background');
  ok(await page.$$eval('#ife-header nav > a', (n) => n.map((a) => a.textContent).join()) === 'Home,Pictures,Videos,Members,Clubs,Blogs', 'the header has the menu without ads');
  ok(await page.css('table.no-popunder', 'display') === 'none', 'the old header is hidden');
  ok(await page.$$eval('.ife-home-grid > .ife-tile', (n) => n.length) === 8, 'one tile per gallery');
  ok(await page.evaluate(() => [...document.querySelectorAll('#ife-header, .ife-tile')].every((n) => n.getBoundingClientRect().right <= innerWidth)), 'nothing sticks out on the right');
  await page.shot('home');
  await page.hover('.ife-tile >> nth=1', { position: { x: 120, y: 60 } });
  ok(await page.$eval('.ife-tile:nth-child(2) .ife-shot.on', (n) => n.getAttribute('aria-label').endsWith('photo 3')), 'moving across a tile shows its other photos');
  await page.shot('home-hover');
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(200);
  ok(await page.$eval('#ife-header', (n) => n.getBoundingClientRect().top) === 0, 'the header stays at the top');
  await page.shot('home-scrolled');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('.ife-niche-menu > summary');
  await page.shot('niches');
  await page.keyboard.press('Escape');
  ok(!(await page.$eval('.ife-niche-menu', (n) => n.open)), 'Esc closes the niches menu');

  await page.keyboard.press('Shift+Space');
  await page.waitForTimeout(450);
  ok(await page.css('#ife-palette', 'visibility') === 'visible', 'Shift+Space opens the palette');
  await page.shot('palette');
  await page.keyboard.type('blur');
  await page.waitForTimeout(150);
  await page.shot('palette-search');
  await page.keyboard.press('Enter');
  ok(await page.css('.ife-shot.on img', 'filter') === 'blur(16px)', 'debug blur covers images: ' + await page.css('.ife-shot.on img', 'filter'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  ok(await page.css('#ife-palette', 'visibility') === 'hidden', 'Esc closes the palette');
  await page.reload();
  ok(await page.css('.ife-shot.on img', 'filter') === 'blur(16px)', 'debug blur survives a reload');
  await view(page);
  await page.waitForTimeout(900);
  ok(await page.css('#pf-lightbox-img', 'filter') === 'blur(48px)', 'debug blur covers the viewer');
  await page.shot('viewer-blurred');
  await page.evaluate(() => { closeNativeLightbox(); pfDebugBlur = false; applyDebugBlur(); });

  await view(page);
  await page.mouse.move(700, 400);
  await page.waitForTimeout(900);
  const box = () => page.$eval('#pf-lightbox-img', (n) => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  let b = await box();
  ok(b[0] >= 0 && b[1] >= 0 && b[2] <= 1400 && b[3] <= 900 && b[3] - b[1] > 500, 'the photo fits the window: ' + b);
  ok(await page.$eval('#pf-lightbox-img', (n) => n.getAttribute('src').includes('1600')), 'the full image replaces the thumbnail');
  await page.shot('viewer');
  await page.click('#pf-tb-filmstrip');
  await page.waitForTimeout(300);
  await page.shot('viewer-menu');
  const slider = 'button[data-filmstrip-view="scrubber"]', shown = () => page.$eval('#pf-lightbox-modal', (n) => n.dataset.filmstripView);
  await page.click(slider);
  const isSlider = await shown() === 'scrubber';
  await page.click('#pf-tb-filmstrip');
  await page.click(slider);
  ok(isSlider && await shown() === 'expanded', 'Slider only turns on and off again');
  await page.click('#pf-tb-filmstrip');
  for (const side of ['left', 'top']) {
    if (await page.$eval('#pf-filmstrip-menu', (n) => n.hidden)) await page.click('#pf-tb-filmstrip');
    await page.click(`[data-position="${side}"]`);
    await page.waitForTimeout(300);
    await page.shot('viewer-' + side);
  }
  await page.evaluate(() => document.querySelector('[data-position="bottom"]').click());
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(500);
  ok(await page.textContent('#pf-lightbox-current') === '5', 'the right arrow key shows the next photo: ' + await page.textContent('#pf-lightbox-current'));
  await page.click('#pf-lightbox-prev');
  await page.waitForTimeout(500);
  ok(await page.textContent('#pf-lightbox-current') === '4', 'the previous button works');
  await page.click('#pf-tb-play');
  ok(await page.getAttribute('#pf-tb-play', 'aria-label') === 'Pause slideshow', 'play turns into pause');
  await page.click('#pf-tb-play');
  await page.mouse.move(700, 300);
  await page.waitForTimeout(3300);
  ok(await page.css('#pf-lightbox-topbar', 'visibility') === 'hidden', 'the controls leave when idle');
  await page.keyboard.press('Shift+Space');
  await page.waitForTimeout(400);
  ok(await page.css('#ife-palette', 'visibility') === 'visible', 'the palette opens over the viewer');
  await page.shot('palette-over-viewer');
  await page.keyboard.press('Escape');
  ok(await page.$eval('#pf-lightbox-modal', (n) => n.classList.contains('open')), 'Esc in the palette keeps the viewer open');
  await page.evaluate(() => showToast('Saved to ImageFap'));
  await page.waitForTimeout(500);
  await page.shot('toast');
  await page.click('#pf-tb-close', { force: true });
  await page.waitForTimeout(400);
  ok(await page.css('#pf-lightbox-modal', 'display') === 'none', 'the close button closes the viewer');
  ok(!page.errors.length, 'no errors on desktop' + (page.errors.length ? ': ' + page.errors.join(' | ') : ''));

  const phone = await open({ signedIn: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phone.shot('phone-home');
  ok(await phone.$eval('#ife-header a[data-ife-tip="Messages"]', (n) => n.classList.contains('has-new')), 'unread messages show in the header');
  await view(phone);
  await phone.waitForTimeout(900);
  await phone.shot('phone-viewer');
  await phone.evaluate(() => openPalette());
  await phone.waitForTimeout(450);
  await phone.shot('phone-palette');
  ok(!phone.errors.length, 'no errors on a phone' + (phone.errors.length ? ': ' + phone.errors.join(' | ') : ''));

});
