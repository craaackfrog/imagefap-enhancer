// The mock profile page. Run: npm test
require('./mock').run(async (open, ok) => {
  const url = '/profile/user_1';
  const page = await open({ viewport: { width: 1400, height: 900 }, url, signedIn: true });
  const text = (selector) => page.$eval(selector, (n) => n.innerText.replace(/\s+/g, ' ').trim());
  ok(await text('.ife-page-head h1') === 'user_1', 'the name');
  ok(await text('.ife-page-head p:nth-of-type(1)') === 'Online 2 hours ago · Male · Norway', 'who they are');
  ok(await text('.ife-page-head p:nth-of-type(2)') === '403 fans · 1,975 uploads · 2,680 profile views', 'their numbers');
  ok(await text('.ife-about') === 'Film photography. Mostly expired rolls.', 'the whole about text');
  ok(await text('.ife-tabs [aria-current]') === 'Profile', 'the current tab');
  ok(await page.$$eval('.ife-page-actions > *', (n) => n.map((a) => a.textContent).join()) === 'Message,Become a fan', 'the actions');
  ok(await page.$$eval('.ife-gallery', (n) => n.length) === 3, 'one tile per gallery');
  await page.waitForSelector('.ife-people .ife-tile');
  ok(await page.$$eval('.ife-block:has(.ife-people) .ife-tile', (n) => n.map((t) => t.textContent.trim() + t.getAttribute('href')).join()) === ['user_3', 'user_4', 'user_5'].map((u) => u + 'https://www.imagefap.com/profile/' + u).join(), 'fans load');
  ok(await text('.ife-comment-text') === 'Lovely grain', 'a comment');
  ok(await text('.ife-comment p') === 'user_2 · Dec 24, 2026 · Delete', 'its author, date and tools');
  ok(await text('.ife-replies') === 'user_1 | Dec 25, 2026 Thanks', 'its reply');
  await page.shot('profile');
  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, url });
  ok(await phone.evaluate(() => document.documentElement.scrollWidth) <= 390, 'the phone page does not scroll sideways');
  await phone.shot('profile-phone');
  ok(page.errors.concat(phone.errors).length === 0, 'no errors ' + page.errors.concat(phone.errors).join(' | '));
});
