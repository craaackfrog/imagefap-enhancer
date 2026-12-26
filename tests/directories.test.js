// The mock members, clubs and categories pages. Run: npm test
require('./mock').run(async (open, ok) => {
  const viewport = { width: 1400, height: 900 };
  const texts = (page, selector) => page.$$eval(selector, (n) => n.map((x) => x.textContent.trim()).join());
  const members = await open({ viewport, url: '/profiles.php?gender=0' });
  await members.waitForSelector('.ife-tile >> nth=3');
  ok(await texts(members, '.ife-tile .ife-caption') === 'user_11,485 fans,user_22,485 fans,user_33,485 fans,user_44,485 fans', 'members with their fans, and the next page by itself');
  ok(await texts(members, '.ife-tile .ife-badge') === 'Online', 'who is online');
  ok((await texts(members, '.ife-side-row')).includes('Everywhere,Norway1.2K,All countries'), 'countries');
  await members.click('.ife-side-row:has-text("All countries")');
  ok((await texts(members, '.ife-side-row')).endsWith('Albania'), 'every country opens in place');
  ok(!(await members.isVisible('.ife-more')), 'the last page has no more to load');
  await members.shot('members');
  await members.click('.ife-seg button:text-is("City")');
  await members.fill('.ife-search input', 'oslo');
  await members.keyboard.press('Enter');
  await members.waitForURL(/town=oslo/);
  ok(!/search=/.test(members.url()), 'the search looks for one thing at a time');

  const clubs = await open({ viewport, url: '/clubs.php' });
  ok(await texts(clubs, '.ife-club') === 'GrainReal rolls only.32.8K members1 post', 'a club, without an impossible count');
  ok((await clubs.getAttribute('.ife-side-row:has-text("Newest")', 'href')).endsWith('sort=created&order=1'), 'sort links');
  await clubs.shot('clubs');

  const categories = await open({ viewport, url: '/categories.php' });
  ok(await texts(categories, '.ife-tile .ife-caption > :first-child') === 'Latex,Studio,Beach', 'the biggest category comes first');
  await categories.click('.ife-seg button:text-is("A to Z")');
  ok(await texts(categories, '.ife-tile .ife-caption > :first-child') === 'Beach,Latex,Studio', 'sorted by name');
  await categories.fill('.ife-search input', 'lat');
  ok(await categories.$$eval('.ife-tile', (n) => n.filter((x) => x.offsetWidth).length) === 1, 'the search filters the page');
  const errors = [members, clubs, categories].flatMap((p) => p.errors);
  ok(!errors.length, 'no errors ' + errors.join(' | '));
});
