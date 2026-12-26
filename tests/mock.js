// A mock ImageFap that serves the built script, for the page tests.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'dist', 'imagefap-enhancer.user.js'), 'utf8');

// Shaped like the markup that the script reads; the real pages may differ.
const NAV = ['Home /', 'Pictures /gallery.php', 'Videos /videos.php', 'Members /profiles.php', 'Clubs /clubs.php', 'Blogs /latest.php', 'Hookups /hookups'];
const NICHES = ['Amateur', 'Art', 'Beach', 'Black and white', 'Cosplay', 'Couples', 'Curvy', 'Dance', 'Fashion', 'Fitness', 'Latex', 'Lingerie', 'Outdoor', 'Pin-up', 'Portrait', 'Retro', 'Studio', 'Tattoo', 'Travel', 'Vintage'];
const TITLES = ['Summer studio set', 'Golden hour on the roof, the complete series with outtakes', 'Black and white portraits', 'Weekend at the lake', 'Retro pin-up collection', 'Film scans, volume 3', 'Red dress', 'Backstage'];
const HEADER = (signedIn) => `<table class="no-popunder"><tr><td><a href="/" title="ImageFap"><img src="/img/0/200/60.svg"></a></td>
  <td><form action="/gallery.php"><input type="text" name="search"><input type="submit" value="Search"></form></td>
  <td>${signedIn ? '<a href="/logout.php">Logout</a><table><tr><td><span class="msgHover"><a href="/mailbox.php"><img src="/mail.gif"></a> 2 new</span></td></tr></table>' : '<a href="/login.php">Login</a>'}</td></tr>
  <tr>${NAV.map((n) => { const i = n.indexOf(' '); return `<td class="mnu0"><a href="${n.slice(i + 1)}"><b>${n.slice(0, i).toUpperCase()}</b></a></td>`; }).join('')}</tr></table>`;
const HOME = `<table width="150">${NICHES.map((n, i) => `<tr><td><div class="changeCat"><a href="/pics/${i}">${n}</a><span>(${(i * 7919) % 90000})</span></div></td></tr>`).join('')}</table>
  <center><table class="mainouter"><tr><td><h2>Quick selection of the hottest porn galleries uploaded by our members</h2><table width="750">
  ${TITLES.map((t, i) => `<tr id="${1000 + i}" bgcolor="#E5E5E5"><td><a class="link3" href="/gallery/${1000 + i}"><font><span><b>${t}</b> by user_${i}</span></font></a>${i % 3 ? '' : '<img alt="High Definition" src="/huge_img.gif">'}</td><td>${20 + i}</td><td>2026-12-${10 + i}</td></tr>
    <tr><td>${[0, 1, 2, 3].map((n) => `<a href="/photo/${i}${n}00/"><img src="/img/${i * 5 + n}/160/${n % 2 ? 240 : 120}.svg"></a>`).join('')}</td></tr>`).join('')}
  <tr><td><h2>December 25, 2026</h2></td></tr>
  ${TITLES.map((t, i) => `<tr id="${2000 + i}"><td><a class="link3" href="/gallery/${2000 + i}"><b><font color="#FF6600">${NICHES[i]}</font></b> <span style="font-size:11px">${t}</span></a></td><td align="right">${12 + i * 9} pics</td></tr>`).join('')}
  </table>
  <h2>Featured members</h2><table><tr><td bgcolor="#ffffff"><table cellpadding="1" cellspacing="0"><tr>${[0, 1, 2, 3].map((i) => `<td><a href="/profile/user_${i}"><img src="/img/${i + 30}/100/100.svg"></a></td><td><a href="/profile/user_${i}">user_${i}</a><font>Collects film photography</font></td>`).join('')}</tr></table></td></tr></table>
  <h2>Search members by their interests</h2>${NICHES.map((n) => `<a href="/profiles.php?interest=${n}">${n}</a> `).join('')}</td></tr></table></center>`;
const SEARCH = `<table width="1000"><tr><td valign="top"><ul id="facets"><li class="selected"><a href="/gallery.php?search=film&gen=3">Portrait</a> <a href="/gallery.php?search=film">x</a></li>${NICHES.slice(0, 14).map((n) => `<li><a href="/gallery.php?search=film&gen=${n}">${n}</a></li>`).join('')}</ul></td>
  <td><form name="form" action="/gallery.php"><input name="search" value="film"><select name="filter_size"><option value="">Any size</option><option value="hd">High quality</option></select>
  <select name="filter_date"><option value="">Anytime</option><option value="week">This week</option></select><select name="perpage"><option>25</option><option>50</option></select></form>
  <div class="gallerylist expp-container"><table><tr><td><b><a href="/gallery.php?search=film&sort=pics">Images</a> <a href="/gallery.php?search=film&sort=quality">Quality</a> <a href="/gallery.php?search=film&sort=date"><b>Added</b></a></td></tr>
  ${[...TITLES, ...TITLES].map((t, i) => `<tr id="${3000 + i}"><td><a class="gal_title" href="/gallery.php?gid=${3000 + i}">${t}</a></td><td>${14 + i * 3}</td><td>${i % 2 ? '' : '<img alt="High Quality">'}</td><td>2026-12-${10 + i}</td></tr>
    <tr><td><table><tr>${i === 5 ? '' : [0, 1, 2, 3].map((n) => `<td width="148"><a href="/photo/9${i}${n}00/"><img src="/img/${i * 3 + n}/160/${n % 2 ? 240 : 120}.svg"></a></td>`).join('')}<td><div class="avatar"><a href="/profile/user_${i}">user_${i}</a></div></td></tr></table></td></tr>`).join('')}
  </table></div><center style="font-size: 16px"><div>:: <b>1</b> <a href="/gallery.php?search=film&page=1">2</a> <a href="/gallery.php?search=film&page=2">3</a> <a href="/gallery.php?search=film&page=1">:: next ::</a></div></center></td></tr></table>`;
const PAGE = (signedIn, pathname) => `<!doctype html><html><head><meta name="viewport" content="width=device-width"><script src="/enhancer.js"></script><title>ImageFap</title></head><body>${HEADER(signedIn)}${pathname === '/gallery.php' ? SEARCH : HOME}</body></html>`;
const picture = (n, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${n * 47} 45% 45%)"/><stop offset="1" stop-color="hsl(${n * 47 + 60} 45% 18%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;

async function open(browser, options) {
  const page = await (await browser.newContext({ ...options, signedIn: undefined, url: undefined })).newPage();
  page.setDefaultTimeout(4000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url()), img = u.pathname.match(/^\/img\/(\d+)\/(\d+)\/(\d+)\.svg/);
    if (!u.hostname.endsWith('imagefap.com')) page.errors.push('request to ' + u.hostname);
    if (u.pathname === '/enhancer.js') return r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: SRC });
    if (img) return r.fulfill({ contentType: 'image/svg+xml', body: picture(+img[1], img[2], img[3]) });
    return r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: PAGE(options.signedIn, u.pathname) }) : r.abort();
  });
  await page.addInitScript(() => {
    const S = JSON.parse(sessionStorage.getItem('gm') || '{}'), save = () => sessionStorage.setItem('gm', JSON.stringify(S));
    Object.assign(window, {
      GM_getValue: (k, d) => (k in S ? S[k] : d), GM_setValue: (k, v) => { S[k] = v; save(); }, GM_deleteValue: (k) => { delete S[k]; save(); }, GM_listValues: () => Object.keys(S),
      GM_registerMenuCommand() {}, GM_download() {}, GM_xmlhttpRequest() {},
    });
  });
  await page.goto('https://www.imagefap.com' + (options.url || '/'));
  await page.waitForSelector('#pf-grid-modal', { state: 'attached', timeout: 5000 }).catch(() => { throw new Error('The script did not start: ' + page.errors.join(' | ')); });
  await page.waitForTimeout(500);
  page.css = (sel, prop) => page.$eval(sel, (n, p) => getComputedStyle(n).getPropertyValue(p), prop);
  page.shot = (name) => page.screenshot({ path: path.join(SHOTS, name + '.png') });
  return page;
}

// Runs a test in a browser and sets the exit code.
async function run(test) {
  const browser = await chromium.launch();
  let fail = 0;
  const ok = (c, m) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  try { await test((options) => open(browser, options), ok); } catch (e) { ok(false, e.message.split('\n')[0] + (e.stack.match(/\S+\.test\.js:\d+/) || '')); }
  await browser.close();
  process.exit(fail ? 1 : 0);
}
module.exports = { run };
