// Runs the built script on a mock page and checks the Dark Glass theme. Run: npm test
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'dist', 'imagefap-enhancer.user.js'), 'utf8');
let fail = 0;
const ok = (c, m) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

const PAGE = `<!doctype html><html><head><script src="/enhancer.js"></script><title>ImageFap</title></head><body>
  <table class="no-popunder"><tr><td><a href="/" title="ImageFap"><img src="/logo.gif"></a></td>
  <td><form action="/gallery.php"><input type="text" name="search"><input type="submit" value="Search"></form></td></tr></table>
  <div style="padding:40px;display:flex;gap:12px;align-items:center">
    <button class="pf-hero-action-btn primary">Primary</button><button class="pf-hero-action-btn">Secondary</button>
    <button class="pf-members-btn-submit">Search</button><span class="pf-niche-pill">Pill</span><div class="pf-loader-themed" style="width:34px;height:34px"></div></div>
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (!u.hostname.endsWith('imagefap.com')) outside.push(u.hostname);
    if (u.pathname === '/enhancer.js') return r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: SRC });
    return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: PAGE }) : r.abort();
  });
  await page.addInitScript(() => {
    const S = {};
    Object.assign(window, {
      GM_getValue: (k, d) => (k in S ? S[k] : d), GM_setValue: (k, v) => { S[k] = v; }, GM_deleteValue: (k) => { delete S[k]; }, GM_listValues: () => Object.keys(S),
      GM_registerMenuCommand() {}, GM_download() {}, GM_xmlhttpRequest() {},
    });
  });
  await page.goto('https://www.imagefap.com/');
  await page.waitForSelector('#pf-push-sidebar', { state: 'attached', timeout: 5000 }).catch(() => ok(false, 'the script starts: ' + errors.join(' | ')));
  await page.waitForTimeout(800);

  const css = (sel, prop) => page.$eval(sel, (n, p) => getComputedStyle(n).getPropertyValue(p), prop);
  ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  ok(!outside.length, 'no requests to other sites' + (outside.length ? ': ' + [...new Set(outside)].join(', ') : ''));
  ok(await page.$eval('body', (b) => b.classList.contains('pf-theme-glass')), 'Dark Glass is the default theme');
  ok(await css('body', 'background-color') === 'rgb(15, 15, 15)', 'page background: ' + await css('body', 'background-color'));
  ok((await css('body', 'font-family')).startsWith('system-ui'), 'font: ' + await css('body', 'font-family'));
  ok(await css('.pf-hero-action-btn.primary', 'background-color') === 'rgb(249, 115, 22)', 'primary button: ' + await css('.pf-hero-action-btn.primary', 'background-color'));
  ok(await css('.pf-hero-action-btn.primary', 'border-radius') === '999px', 'buttons are pills');
  await page.screenshot({ path: path.join(SHOTS, 'page.png') });

  await page.evaluate(() => window.openSettingsModal());
  await page.waitForTimeout(600);
  await page.$eval('[data-accordion="theme"] .pf-accordion-header', (n) => n.click());
  await page.waitForTimeout(500);
  ok(await page.$eval('[data-opt-val="glass"]', (n) => n.classList.contains('active')), 'settings show Dark Glass as selected');
  await page.screenshot({ path: path.join(SHOTS, 'settings.png') });
  await page.click('[data-opt-val="aurora"]');
  ok(await css('body', 'background-color') === 'rgb(30, 30, 45)', 'the upstream themes still work: ' + await css('body', 'background-color'));
  await page.click('[data-opt-val="glass"]');
  ok(await css('body', 'background-color') === 'rgb(15, 15, 15)', 'and Dark Glass can be picked again');

  await browser.close();
  process.exit(fail ? 1 : 0);
})();
