// The mock photo page. Run: npm test
require('./mock').run(async (open, ok) => {
  const url = '/photo/8000/', size = { width: 1400, height: 900 };
  const page = await open({ viewport: size, url, signedIn: true });
  const text = (selector, p = page) => p.$eval(selector, (n) => n.innerText.replace(/\s+/g, ' ').trim());
  const go = (hash, p = page) => p.evaluate((h) => { location.hash = h; }, hash).then(() => p.waitForTimeout(250));
  await page.waitForSelector('.ife-photo-comment');
  ok(/^user_1 · .+ · ★ 4\.2$/.test(await text('.ife-photo-head p')), 'the author, the date and the rating: ' + await text('.ife-photo-head p'));
  ok(await text('.ife-facts') === 'Photo 1 of 12 Size 800 × 1200 Views 1,000', 'the facts');
  ok(await page.evaluate(() => { const a = document.querySelector('.ife-stage').getBoundingClientRect(), b = document.querySelector('.ife-photo-page .ife-side').getBoundingClientRect(), i = document.querySelector('.ife-stage img').getBoundingClientRect(); return b.left > a.right && b.right <= innerWidth && i.height <= a.height && i.width > 100; }), 'the photo fits, with the card on its right');
  ok(await text('.ife-photo-comments > header small') === '2' && await text('.ife-photo-comment .ife-comment-text') === 'Good light', 'the comments of the photo');
  await page.shot('photo');
  await page.click('.ife-photo-comments .ife-chip');
  ok(!(await page.isVisible('.ife-photo-comment')) && !(await page.isVisible('.ife-comment-form')) && await text('.ife-photo-comments .ife-chip') === 'Show', 'Hide hides them');
  await page.click('.ife-stage > .next');
  await page.waitForTimeout(250);
  ok((await text('.ife-facts')).startsWith('Photo 2 of 12') && !(await page.isVisible('.ife-photo-comments h2')), 'the next photo has no comments, so no section');
  ok(!(await text('.ife-photo-head p')).includes('★'), 'no rating without votes');
  await page.click('.ife-first-comment');
  ok(await page.evaluate(() => document.activeElement.id) === 'comments_content', 'the first comment can be written');
  await go('8');
  ok((await text('.ife-facts')).startsWith('Photo 9 of 12') && !(await page.isVisible('.ife-comment-form')), 'another photo starts without the form');
  await go('0');
  ok(await page.isVisible('.ife-photo-comments h2') && !(await page.isVisible('.ife-photo-comment')), 'the comments stay hidden on a photo that has some');
  await page.reload();
  await page.waitForSelector('.ife-photo-comments h2');
  ok(!(await page.isVisible('.ife-photo-comment')), 'and after a reload');
  await page.click('.ife-photo-comments .ife-chip');
  ok(await page.isVisible('.ife-photo-comment') && await page.isVisible('.ife-comment-form'), 'Show brings them back');
  await page.goto('https://www.imagefap.com/newsfeed.php?user=user_1');
  await page.goBack();
  await page.waitForSelector('.ife-photo-comment');
  ok(await page.isVisible('#ife-header') && await page.$$eval('.ife-photo-page', (n) => n.length) === 1, 'the page is whole after going back');

  const guest = await open({ viewport: size, url, late: true });
  await guest.waitForSelector('.ife-photo-comment');
  ok(await text('.ife-photo-comments > p', guest) === 'Log in to write a comment.' && await guest.isVisible('#ife-header'), 'signed out, with a late start');
  await go('1', guest);
  ok(!(await guest.isVisible('.ife-photo-comments')), 'signed out, no comments means nothing at all');

  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, url, signedIn: true });
  await phone.waitForSelector('.ife-photo-comment');
  ok(await phone.evaluate(() => document.documentElement.scrollWidth <= 390 && document.querySelector('.ife-photo-head').getBoundingClientRect().top > document.querySelector('.ife-stage').getBoundingClientRect().bottom), 'on a phone the card is under the photo');
  await phone.shot('photo-phone');
  const errors = page.errors.concat(guest.errors, phone.errors);
  ok(!errors.length, 'no errors ' + errors.join(' | '));
});
