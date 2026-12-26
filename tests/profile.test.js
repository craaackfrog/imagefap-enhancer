// The mock profile page. Run: npm test
require('./mock').run(async (open, ok) => {
  const url = '/profile/user_1';
  const page = await open({ viewport: { width: 1400, height: 900 }, url, signedIn: true });
  const text = (selector) => page.$eval(selector, (n) => n.innerText.replace(/\s+/g, ' ').trim());
  ok(await text('.ife-side-card h1') === 'user_1', 'the name');
  const facts = await text('.ife-facts');
  ok(['Online 2 hours ago', 'Gender Male', 'From Norway', 'Views 2,680', 'Uploads 1,975'].every((f) => facts.includes(f)), 'who they are: ' + facts);
  ok(await text('.ife-about') === 'Film photography. Mostly expired rolls.', 'the whole about text');
  ok(await text('.ife-side [aria-current]') === 'Profile', 'the current tab');
  ok(await page.$$eval('.ife-side-actions > *', (n) => n.map((a) => a.textContent).join()) === 'Message,Become a fan', 'the actions');
  ok(await page.$$eval('.ife-gallery', (n) => n.length) === 3, 'one tile per gallery');
  const fans = '.ife-block:has(h2:text-is("Fans")) .ife-tile';
  await page.waitForSelector(fans);
  ok(await page.$$eval(fans, (n) => n.map((t) => t.textContent.trim() + t.getAttribute('href')).join()) === ['user_3', 'user_4', 'user_5'].map((u) => u + 'https://www.imagefap.com/profile/' + u).join(), 'fans load');
  ok(await text('.ife-comment-text') === 'Lovely grain', 'a comment');
  ok(await text('.ife-comment p') === 'user_2 · Dec 24, 2026 · Delete', 'its author, date and tools');
  ok(await text('.ife-replies') === 'user_1 | Dec 25, 2026 Thanks', 'its reply');
  await page.shot('profile');
  const feed = await open({ viewport: { width: 1400, height: 900 }, url: '/newsfeed.php?user=user_1' });
  await feed.waitForSelector('.ife-post >> nth=3');
  ok(await feed.$$eval('.ife-post', (n) => n.map((x) => x.dataset.kind).join()) === 'gallery,status,comment,gallery', 'the newsfeed loads older posts');
  ok(await feed.$$eval('.ife-post-photos .ife-tile', (n) => n.length) === 8, 'four photos per gallery');
  await feed.click('.ife-head-end .ife-chip:text-is("Galleries")');
  ok(!(await feed.isVisible('.ife-post[data-kind="gallery"]')) && await feed.isVisible('.ife-post[data-kind="status"]'), 'a filter hides one kind of post');
  await feed.shot('newsfeed');
  // The next visit is a day later, and one post is new.
  await feed.evaluate(() => GM_setValue('pfFeedVisit:user_1', JSON.stringify({ key: 'user_2  Back from the lab', time: Date.now() - 86400000 })));
  await feed.reload();
  await feed.waitForSelector('.ife-seen');
  ok(await feed.$eval('.ife-seen', (n) => n.textContent + ' ' + n.nextElementSibling.dataset.kind) === 'You were here yesterday status', 'the line of the last visit');
  // Signed out, ImageFap answers with nothing.
  await feed.click('.ife-head-end .ife-chip:text-is("Galleries")');
  await feed.click('.ife-post .ife-icon-btn');
  await feed.waitForFunction(() => /Log in/.test(document.getElementById('pf-toast')?.textContent));
  await feed.evaluate(() => { window.favorites = true; const old = fetch; window.fetch = (u, o) => (u.includes('gallery_add_favorites') ? (window.saved = u, Promise.resolve(new Response(u.includes('&folder=') ? '7' : '<select id="user_favorite_maps"><option value="0">New</option><option value="7">Film</option></select>'))) : old(u, o)); });
  await feed.click('.ife-post .ife-icon-btn');
  await feed.waitForSelector('#ife-favorite-menu');
  await feed.shot('favorite-menu');
  await feed.click('#ife-favorite-menu .ife-menu-row');
  await feed.waitForSelector('.ife-post .ife-icon-btn.on');
  ok((await feed.evaluate(() => window.saved)).endsWith('gid=6000&type=gallery&folder=7'), 'the heart saves to a folder');
  const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, url });
  ok(await phone.evaluate(() => document.documentElement.scrollWidth) <= 390, 'the phone page does not scroll sideways');
  await phone.shot('profile-phone');
  ok(page.errors.concat(feed.errors, phone.errors).length === 0, 'no errors ' + page.errors.concat(feed.errors, phone.errors).join(' | '));
});
