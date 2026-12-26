// The mock photo page. Run: npm test
require('./mock').run(async (open, ok) => {
  const url = '/photo/8000/', size = { width: 1400, height: 900 };
  const page = await open({ viewport: size, url, signedIn: true });
  const text = (selector, p = page) => p.$eval(selector, (n) => n.innerText.replace(/\s+/g, ' ').trim());
  const go = (hash, p = page) => p.evaluate((h) => { location.hash = h; }, hash).then(() => p.waitForTimeout(250));
  const row = '[aria-controls="ife-photo-comments"]';
  await page.waitForSelector('.ife-photo-comment');
  ok(await text('.ife-side-by') === 'user_1' && /^Photo 1 of 60 Size 800 × 1200 Views 1,000 Added .+ Rating 4\.2 from 5$/.test(await text('.ife-facts')), 'the author and the facts: ' + await text('.ife-facts'));
  ok(await page.$$eval('.ife-side-rows:last-child .ife-side-row', (n) => n.map((x) => x.textContent).join()) === 'Open full size,Copy link,BBCode,Report', 'the links');
  ok(await page.evaluate(() => {
    const box = (s) => document.querySelector(s).getBoundingClientRect(), side = box('.ife-side'), stage = box('.ife-stage'), img = box('.ife-stage img'), strip = box('.ife-photo-thumbs'), notes = box('.ife-photo-comments');
    return side.right < stage.left && side.width === 232 && stage.right < notes.left && notes.right <= innerWidth && img.height <= stage.height && img.width > 100 && strip.top > stage.bottom && Math.abs(strip.bottom - notes.bottom) < 3 && strip.bottom < innerHeight;
  }), 'the panel, the photo over its thumbnails and the comments, all on one screen');
  ok(await text(row) === 'Comments 2' && await text('.ife-photo-comment .ife-comment-text') === 'Good light', 'the comments of the photo');
  ok(await page.evaluate(() => {
    const box = (s) => document.querySelector(s).getBoundingClientRect(), side = box('.ife-side'), stars = box('.ife-rating'), heart = box('.ife-side-actions .ife-icon-btn'), all = box('.ife-side-actions > a');
    return heart.top >= stars.bottom && Math.abs(heart.top - all.top) < 1 && heart.left < side.left + 24 && all.right < side.right;
  }), 'the heart and "All photos" share one row under the stars');
  await page.shot('photo');

  const thumbs = () => page.$$eval('.ife-photo-thumbs > a', (n) => [n.length, n.filter((a) => a.firstChild).length]);
  const [all, loaded] = await thumbs();
  ok(all === 60 && loaded >= 12 && loaded < 50, 'every thumbnail is there, and only the near ones load: ' + loaded);
  await page.evaluate(() => { document.querySelector('.ife-photo-thumbs').scrollLeft = 1e6; });
  await page.waitForFunction(() => document.querySelector('.ife-photo-thumbs > a:last-child img')?.src.includes('/images/mini/59/'));
  await page.click('.ife-photo-thumbs > a >> nth=55');
  await page.waitForTimeout(700);
  ok((await text('.ife-facts')).startsWith('Photo 56 of 60') && await page.getAttribute('.ife-photo-thumbs > a[aria-current]', 'href') === '#55', 'a thumbnail opens its photo');
  await go('30');
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => { const s = document.querySelector('.ife-photo-thumbs').getBoundingClientRect(), a = document.querySelector('.ife-photo-thumbs > [aria-current]').getBoundingClientRect(); return Math.abs(a.left + a.width / 2 - s.left - s.width / 2) < 3; }), 'the current thumbnail is in the middle');
  await go('0');

  const width = () => page.$eval('.ife-stage', (n) => n.offsetWidth), narrow = await width();
  await page.click('.ife-photo-comments .ife-chip');
  ok(!(await page.isVisible('.ife-photo-comments')) && await text(row) === 'Comments 2' && await width() > narrow + 300, 'Hide gives the room to the photo');
  await page.click('.ife-stage > .next');
  await page.waitForTimeout(250);
  ok((await text('.ife-facts')).startsWith('Photo 2 of 60') && (await text('.ife-facts')).endsWith('Rating No votes') && await text(row) === 'Write a comment', 'the next photo has no comments');
  await page.click(row);
  ok(await page.evaluate(() => document.activeElement.id) === 'comments_content', 'the first comment can be written');
  await go('8');
  ok(!(await page.isVisible('.ife-photo-comments')), 'another photo starts without the form');
  await go('0');
  ok(!(await page.isVisible('.ife-photo-comments')) && await text(row) === 'Comments 2', 'the comments stay hidden on a photo that has some');
  await page.reload();
  await page.waitForFunction((s) => document.querySelector(s)?.textContent.includes('Comments'), row);
  ok(!(await page.isVisible('.ife-photo-comments')), 'and after a reload');
  await page.click(row);
  ok(await page.isVisible('.ife-photo-comment') && await page.isVisible('.ife-comment-form'), 'the panel brings them back');
  await page.goto('https://www.imagefap.com/newsfeed.php?user=user_1');
  await page.goBack();
  await page.waitForSelector('.ife-photo-comment');
  ok(await page.isVisible('#ife-header') && await page.$$eval('.ife-photo-page', (n) => n.length) === 1, 'the page is whole after going back');

  const guest = await open({ viewport: size, url, late: true });
  await guest.waitForSelector('.ife-photo-comment');
  ok(await text('.ife-photo-comments > p', guest) === 'Log in to write a comment.' && await guest.isVisible('#ife-header'), 'signed out, with a late start');
  await go('1', guest);
  ok(!(await guest.isVisible('.ife-photo-comments')) && !(await guest.isVisible(row)) && await guest.$$eval('.ife-side-rows', (n) => n.filter((x) => x.offsetHeight).length) === 1, 'signed out, no comments means nothing at all');

  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, url, signedIn: true });
  await phone.waitForSelector('.ife-photo-comment');
  ok(await phone.evaluate(() => { const top = (s) => document.querySelector(s).getBoundingClientRect().top; return document.documentElement.scrollWidth <= 390 && top('.ife-stage') < top('.ife-photo-thumbs') && top('.ife-photo-thumbs') < top('.ife-side') && top('.ife-side') < top('.ife-photo-comments'); }), 'on a phone: the photo, the thumbnails, the panel, the comments');
  await phone.shot('photo-phone');
  const errors = page.errors.concat(guest.errors, phone.errors);
  ok(!errors.length, 'no errors ' + errors.join(' | '));
});
