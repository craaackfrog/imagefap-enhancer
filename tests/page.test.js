// Runs the built script on a mock page: palette, debug blur and viewer. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'dist', 'imagefap-enhancer.user.js'), 'utf8');
let fail = 0;
const ok = (c, m) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

const PAGE = `<!doctype html><html><head><meta name="viewport" content="width=device-width"><script src="/enhancer.js"></script><title>ImageFap</title></head><body>
  <table class="no-popunder"><tr><td><a href="/" title="ImageFap"><img src="/img/0/200/60.svg"></a></td>
  <td><form action="/gallery.php"><input type="text" name="search"><input type="submit" value="Search"></form></td></tr></table>
  <div style="padding:40px"><button class="pf-hero-action-btn primary">Primary</button><img id="sample" src="/img/3/320/400.svg"></div>
</body></html>`;
const picture = (n, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${n * 47} 45% 45%)"/><stop offset="1" stop-color="hsl(${n * 47 + 60} 45% 18%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;

(async () => {
  const browser = await chromium.launch();
  async function open(options) {
    const page = await (await browser.newContext(options)).newPage();
    page.setDefaultTimeout(4000);
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push(e.message));
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url()), img = u.pathname.match(/^\/img\/(\d+)\/(\d+)\/(\d+)\.svg/);
      if (!u.hostname.endsWith('imagefap.com')) page.errors.push('request to ' + u.hostname);
      if (u.pathname === '/enhancer.js') return r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: SRC });
      if (img) return r.fulfill({ contentType: 'image/svg+xml', body: picture(+img[1], img[2], img[3]) });
      return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: PAGE }) : r.abort();
    });
    await page.addInitScript(() => {
      const S = JSON.parse(sessionStorage.getItem('gm') || '{}'), save = () => sessionStorage.setItem('gm', JSON.stringify(S));
      Object.assign(window, {
        GM_getValue: (k, d) => (k in S ? S[k] : d), GM_setValue: (k, v) => { S[k] = v; save(); }, GM_deleteValue: (k) => { delete S[k]; save(); }, GM_listValues: () => Object.keys(S),
        GM_registerMenuCommand() {}, GM_download() {}, GM_xmlhttpRequest() {},
      });
    });
    await page.goto('https://www.imagefap.com/');
    await page.waitForSelector('#pf-grid-modal', { state: 'attached', timeout: 5000 }).catch(() => ok(false, 'the script starts: ' + page.errors.join(' | ')));
    await page.waitForTimeout(500);
    page.css = (sel, prop) => page.$eval(sel, (n, p) => getComputedStyle(n).getPropertyValue(p), prop);
    page.shot = (name) => page.screenshot({ path: path.join(SHOTS, name + '.png') });
    return page;
  }
  const view = (page) => page.evaluate(() => {
    const items = Array.from({ length: 24 }, (_, i) => {
      const [w, h] = [[1600, 1067], [1000, 1500], [1400, 1400]][i % 3];
      return { src: `/img/${i}/${w}/${h}.svg`, thumb: `/img/${i}/${w / 10}/${Math.round(h / 10)}.svg` };
    });
    openNativeLightbox(items, 3);
  });

  const page = await open({ viewport: { width: 1400, height: 900 } });
  ok(await page.css('body', 'background-color') === 'rgb(15, 15, 15)', 'page background');
  ok(await page.css('.pf-hero-action-btn.primary', 'background-color') === 'rgb(249, 115, 22)', 'primary button');
  await page.shot('page');

  await page.keyboard.press('Shift+Space');
  await page.waitForTimeout(450);
  ok(await page.css('#ife-palette', 'visibility') === 'visible', 'Shift+Space opens the palette');
  await page.shot('palette');
  await page.keyboard.type('blur');
  await page.waitForTimeout(150);
  await page.shot('palette-search');
  await page.keyboard.press('Enter');
  ok(await page.css('#sample', 'filter') === 'blur(16px)', 'debug blur covers images: ' + await page.css('#sample', 'filter'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  ok(await page.css('#ife-palette', 'visibility') === 'hidden', 'Esc closes the palette');
  await page.reload();
  ok(await page.css('#sample', 'filter') === 'blur(16px)', 'debug blur survives a reload');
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

  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await view(phone);
  await phone.waitForTimeout(900);
  await phone.shot('phone-viewer');
  await phone.evaluate(() => openPalette());
  await phone.waitForTimeout(450);
  await phone.shot('phone-palette');
  ok(!phone.errors.length, 'no errors on a phone' + (phone.errors.length ? ': ' + phone.errors.join(' | ') : ''));

  await browser.close();
  process.exit(fail ? 1 : 0);
})();
