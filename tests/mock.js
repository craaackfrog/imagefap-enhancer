// A mock ImageFap that serves the built script, for the page tests.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'dist', 'imagefap-enhancer.user.js'), 'utf8');

// Shaped like the markup that the script reads; the real pages may differ.
const NAV = ['Home /', 'Pictures /gallery.php', 'Videos /videos.php', 'Members /profiles.php', 'Clubs /clubs.php', 'Blogs /latest.php', 'Hookups /hookups'];
const NICHES = ['Amateur', 'Art', 'Beach', 'Black and white', 'Cosplay', 'Couples', 'Curvy', 'Dance', 'Fashion', 'Fitness', 'Latex', 'Lingerie', 'Outdoor', 'Pin-up', 'Portrait', 'Retro', 'Studio', 'Tattoo', 'Travel', 'Vintage'];
const TITLES = ['Summer studio set', 'Golden hour on the roof, the complete series with outtakes', 'Black and white portraits', 'Weekend at the lake', 'Retro pin-up collection', 'Film scans, volume 3', 'Red dress', 'Backstage'];
const HEADER = (signedIn) => `<table class="no-popunder"><tr><td><a href="/" title="ImageFap"><img src="/img/0/200/60.svg"></a></td>
  <td><form action="/gallery.php"><input type="text" name="search"><input type="submit" name="submit" value="Search!"></form></td>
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
// 250 galleries. Every page from the second on repeats the last gallery of the page before it.
const SEARCH = (search) => { const params = new URLSearchParams(search), page = Number(params.get('page')) || 1, size = Number(params.get('perpage')) || 16, from = (page - 1) * size - (page > 1 ? 1 : 0), last = Math.ceil(250 / size), link = (n) => `/gallery.php?search=film${params.get('perpage') ? '&perpage=' + size : ''}&page=${n}`; return `<table width="1000"><tr><td valign="top"><ul id="facets"><li class="selected"><a href="/gallery.php?search=film&gen=3">Portrait</a> <a href="/gallery.php?search=film">x</a></li>${NICHES.slice(0, 14).map((n) => `<li><a href="/gallery.php?search=film&gen=${n}">${n}</a></li>`).join('')}</ul></td>
  <td><form name="form" action="/gallery.php"><input name="search" value="film"><select name="filter_size"><option value="">Any size</option><option value="hd">High quality</option></select>
  <select name="filter_date"><option value="">Anytime</option><option value="week">This week</option></select><select name="perpage"><option>25</option><option>50</option></select></form>
  <div class="gallerylist expp-container"><table><tr><td><b><a href="/gallery.php?search=film&sort=pics">Images</a> <a href="/gallery.php?search=film&sort=quality">Quality</a> <a href="/gallery.php?search=film&sort=date"><b>Added</b></a></td></tr>
  ${Array.from({ length: Math.min(250, page * size) - from }, (_, n) => from + n).map((i) => [TITLES[i % 8], i]).map(([t, i]) => `<tr id="${3000 + i}"><td><a class="gal_title" href="/gallery.php?gid=${3000 + i}">${t}</a></td><td>${14 + i * 3}</td><td>${i % 2 ? '' : '<img alt="High Quality">'}</td><td>2026-12-${10 + i}</td></tr>
    <tr><td><table><tr>${i === 5 ? '' : [0, 1, 2, 3].map((n) => `<td width="148"><a href="/photo/9${i}${n}00/"><img src="/img/${i * 3 + n}/160/${n % 2 ? 240 : 120}.svg"></a></td>`).join('')}<td><div class="avatar"><a href="/profile/user_${i}">user_${i}</a></div></td></tr></table></td></tr>`).join('')}
  </table></div><center style="font-size: 16px"><div>:: ${[1, 2, 3].map((n) => n === page ? `<b>${n}</b>` : `<a href="${link(n)}">${n}</a>`).join(' ')}${page < last ? ` <a href="${link(page + 1)}">:: next ::</a>` : ''}</div></center></td></tr></table>`; };
// Signed in, this is the uploader's own gallery.
const GALLERY = (signedIn, search) => { const params = new URLSearchParams(search), view = params.get('view') || 0, size = view === '2' ? 100 : 24, from = (Number(params.get('page')) || 0) * size; return `<div id="main"><center><input type="hidden" id="galleryid_input" value="4000"><table width="745"><tr><td><div id="menubar"><table><tr><td><b><font size="4">Film scans, volume 3</font></b><br><b><font size="3">Uploaded by user_1</font></b></td></tr>
  <tr>${['Profile /profile.php?user=user_1', 'Galleries /usergallery.php?userid=1', 'Favorites /showfavorites.php?userid=1'].map((n) => `<td class="mnu0"><a href="${n.split(' ')[1]}"><b>${n.split(' ')[0]}</b></a></td>`).join('')}</tr></table></div>
  ${signedIn ? '<a href="?gid=4000&edit=1">Edit mode</a> <a href="https://upload.imagefap.com/gallery/4000">Add images</a>' : ''}
  <table id="gal_desc" style="display:none"><tr><td><textarea id="gdesc_text"></textarea><input type="button" value="Save" onclick="gman.description.save();"><div id="gal_desc_saved" style="display:none">Saved</div></td></tr></table>
  <span id="cnt_description"></span><div id="cnt_cats">Gallery Categories:<br><a href="/pics/30/portrait.php">Portrait</a></div><div id="cnt_tags"></div>
  <table cellpadding="20"><tr><td><center><font color=#3366cc>9,5 (12 votes)</font></center><center><b>Detailed View</b> / <a href="?gid=4000&view=2"><b>One page</b></a></center></td></tr></table>
  <center><div class="expp-container" id="gallery"><font><span><b>1</b> | <a class="link3" href="?gid=4000&page=1&view=${view}">2</a> <a class="link3" href="?gid=4000&page=1&view=${view}">:: next ::</a></span></font><form><table><tr>
  ${Array.from({ length: Math.max(0, Math.min(230, from + size) - from) }, (_, n) => from + n).map((i) => `<td id="${7000 + i}"><table><tr><td><a name="${7000 + i}" href="/photo/${7000 + i}/?gid=4000"><img alt="Film scans ${i + 1} of 230 pics" src="/images/thumb/${i}/160/${i % 2 ? 240 : 120}.svg"></a></td></tr><tr><td><font><i>scan-${i}.jpg</i></font><br><font><b>1600</b>&nbsp;x&nbsp;<b>2400</b></font><font>&lt; ${i * 7} Views &gt;</font></td></tr></table></td>`).join('')}</tr></table></form></div>
  <table><tr><td><h1>Users who added this gallery</h1></td></tr><tr><td><div id="galleryUsersFavorites"></div></td></tr></table>
  <div id="favorites_container"><a href="${signedIn ? '#' : '/login.php'}"><b>Add</b></a></div><a href="/contact.php?abuse=2&gid=4000">Report this gallery</a></center></center></div>`; };
const FAN = (i) => `<div class="avatar"><a class="gal_title" href="/profile/user_${i}">user_${i}</a><br><a class="link3" href="/profile/user_${i}"><img src="/img/${i}/90/90.svg"></a></div>`;
const FANS = [3, 4, 5].map(FAN);
const box = (type, title, url, body) => `<div class="blk_${type}_hdr"><table><tr><td class="blk_${type}_hdr">${title}</td><td>(<a href="${url}">See all</a>)</td></tr></table></div><div class="blk_${type}">${body}</div><br>`;
// The signed-in user's own page: a status form, links to edit, and private favorites.
const OWN = {
  links: '<a href="/myprofile.php?tab=account">Edit</a> <a href="/myprofile.php?tab=interests">Edit interests</a>',
  status: '<form action="" method="POST"><textarea onfocus="this.value=\'\';" name="shout">How are you feeling?</textarea><br><input type="submit" name="submit" value="Post Status"></form>',
  favorites: box('favorites', 'Favorites (9)', '/showfavorites.php?userid=1', `<table><tr><td><font><span><a href="/gallery/7000"><b>Saved</b></a></span></font></td><td><font>12</font></td><td><font>2026-12-20 03:05:35</font></td></tr><tr><td colspan="3"><table><tr><td><a href="/photo/70/"><img src="/images/mini/3/50/50.svg"></a></td></tr></table></td></tr></table>`),
};
const PROFILE = (signedIn, own) => `<div id="main"><div class="blk_header_hdr"><table><tr><td class="blk_header_hdr"><b>user_1's profile</b></td></tr></table></div>
  <div class="blk_header"><table class="blk_header no-popunder"><tr>${['Profile /profile.php?user=user_1', 'Galleries /usergallery.php?userid=1', 'Favorites /showfavorites.php?userid=1'].map((n, i) => `<td class="blk_header"><a href="${n.split(' ')[1]}"><b>${i ? n.split(' ')[0] : '<u>Profile</u>'}</b></a></td>`).join('')}</tr></table></div>
  <table class="expp-container"><tr valign="top"><td><div class="blk_profile"><table><tr><td class="blk_profile"><table><tr><td class="blk_profile"><img width="130" src="/img/30/100/100.svg"></td></tr></table>
  <b>Profile views:</b> 2680<br><b>Fanbase:</b> <a href="/fanbase.php?userid=1">403</a><br><br><b>About Me</b><br>Film photography.<br><br>Mostly <i>expired</i> rolls.<br><br><b>Interests</b><br><a href="/profiles.php?interest=film">film</a>
  <strong>Images uploaded: </strong>1975<br><strong>Gender: </strong>Male<br><strong>Location: </strong><a href="/profiles.php?countryid=1">Norway</a><br><strong>Last Online: </strong> 2 hours ago<br></td></tr></table></div>
  <div class="blk_contact"><a href="/message.php?uid=1"><img src="/m.gif"></a> <a href="/message.php?uid=1">Send Message</a> <a href="/profile.php?user=user_1&fan=1">Become a fan</a></div>${own ? OWN.links + OWN.status : ''}
  ${box('comments', 'Comments (2)', '/comments.php?userid=1', `<table class="blk_comments"><tr><td><div class="avatar"><a href="/profile/user_2">user_2</a><br><a href="/profile/user_2"><img src="/img/8/80/80.svg"></a></div></td><td><div style="font-weight: bold">Commented on <span>Dec 24, 2026</span></div><a href="/photo/99100/"><img src="/images/thumb/9/150/150.svg"></a><i>"Lovely grain"</i>${signedIn ? '<a href="/profile.php?delimgcomment=1">x</a>' : ''}<div class="cmReplies"><b><a href="/profile.php?user=user_1">user_1</a> | Dec 25, 2026</b><br>Thanks</div></td></tr></table>`)}</td>
  <td><div>${box('galleries', 'Galleries (8)', '/usergallery.php?userid=1', `<table>${[0, 1, 2].map((i) => `<tr><td><font><span><a href="/gallery/500${i}"><b>${TITLES[i]}</b></a></span></font></td><td><font>${20 + i}</font></td><td><font>2026-12-2${i} 03:05:35</font></td></tr><tr><td colspan="3"><table><tr>${[0, 1, 2].map((n) => `<td><a href="/photo/5${i}${n}00/"><img src="/images/mini/${i * 3 + n}/50/50.svg"></a></td>`).join('')}</tr></table></td></tr>`).join('')}</table>`)}${own ? OWN.favorites : ''}</div>
  <div class="blk_fanbase_hdr subscriber_extra_block" style="display:none">Fanbase (403) <a href="/fanbase.php?userid=1">See all</a></div><div class="blk_fanbase subscriber_extra_block" style="display:none"></div></td></tr></table></div>`;
const FOLDER = (search) => {
  const id = search.match(/folderid=(\d+)/)?.[1], next = search.includes('page='), url = (n) => `https://www.imagefap.com/showfavorites.php?userid=1&folderid=${n}`;
  const card = ([n, name, cover]) => `<table class="blk_favorites" width="350"><tr><td class="blk_favorites"><a class="blk_favorites" href="${url(n)}" style="font-size: 16px; text-decoration: none;">${name}</a></td></tr>${cover ? `<tr><td class="blk_favorites"><a href="${url(n)}"><img class="_lazy" src="${cover}"></a></td></tr>` : ''}</table>`;
  const folders = [[11, 'Film', '/images/thumb/1/300/400.svg'], [12, 'Photos', '/images/thumb/2/400/300.svg'], [13, 'Later', '/img/pic_folders.png']];
  const galleries = `<table width="100%"><tr><td class="blk_favorites_hdr"><b>Gallery Name</td><td class="blk_favorites_hdr"><b>Images</td></tr>${(search.includes('page=2') ? [] : next ? [3, 4] : [0, 1, 2]).map((i) => `<tr class="blk_favorites" id="gid-${i}"><td class="blk_favorites"><img src="/img/arrow-r.gif">&nbsp;<font face="verdana"><a class="blk_favorites" href="https://www.imagefap.com/gallery.php?gid=600${i}&gen="><b>${TITLES[i]}</b></a></td><td class="blk_favorites"><center>&nbsp;${i + 14}&nbsp;</td><td class="blk_favorites"><center><font color="green">Huge</font></td><td class="blk_favorites">&nbsp;2020-10-06&nbsp;</td></tr>
  <tr><td colspan="5"><table><tr><td>${[1, 2, 3].map((n) => `<a href="https://www.imagefap.com/photo/${i}${n}/?link=thm"><img class="gal_mini _lazy" src="/images/mini/${i + n}/160/240.svg"></a>`).join('')}</td></tr></table></td></tr>`).join('')}</table>${next ? `<a href="${url(11)}&page=1&sort=name&order=1">Gallery Name</a><font><a class="link3" href="${url(11)}&page=">1</a> | <b>2</b> | <a class="link3" href="${url(11)}&page=2">3</a> | <a class="link3" href="${url(11)}&page=2">:: next ::</a></font>` : `<font><b>1</b> | <a class="link3" href="${url(11)}&page=1">2</a> | <a class="link3" href="${url(11)}&page=1">:: next ::</a></font>`}`;
  const photos = `<table width="100%"><tr>${(next ? [5, 6] : [1, 2, 3, 4]).map((n) => `<td class="blk_favorites" id="img-77${n}"><table><tr><td><a class="blk_galleries" name="77${n}" href="https://www.imagefap.com/photo/77${n}/"><img alt="Free" src="/images/thumb/${n}/240/300.svg"></a></td></tr></table></td>`).join('')}</tr></table>${next ? '' : `<font><b>1</b> | <a class="link3" href="${url(12)}&page=1">2</a> | <a class="link3" href="${url(12)}&page=1">:: next ::</a></font>`}`;
  return `<div id="main"><div class="blk_header_hdr"><table><tr><td class="blk_header_hdr"><b>user_1's profile</b></td></tr></table></div>
  <div class="blk_header"><table class="blk_header"><tr>${['Profile /profile.php?user=user_1', 'Galleries /usergallery.php?userid=1', 'Favorites /showfavorites.php?userid=1'].map((l) => `<td class="blk_header"><a class="blk_header" href="${l.split(' ')[1]}"><b>${l.split(' ')[0]}</b></a></td>`).join('<td class="blk_header">|</td>')}</tr></table></div>
  <center class="expp-container"><table width="100%"><tr><td class="blk_favorites"><table><tr><td class="blk_galleries"><a href="/showfavorites.php?userid=1">Overview</a></td></tr>${folders.map(([n, name]) => `<tr><td class="blk_favorites"><a class="blk_favorites" href="#" onclick="return false && ugallery.toggle(${n});"><img src="/img/arrow_left.gif"></a>&nbsp;<a class="blk_favorites" href="${url(n)}">${name}</a><div id="ug_${n}" style="display:none"></div></td></tr>`).join('')}</table></td>
  <td class="blk_favorites">${id ? card(folders.find((f) => f[0] === +id)) + { 11: galleries, 12: photos, 13: '<h2>This user has no favorites yet.</h2>' }[id] : folders.map(card).join('')}</td></tr></table></center></div>`;
};
// The page of a photo in the folder above: its gallery, and a strip with the original.
// The first strip of 774 does not have it, as on some real pages.
const FOLDER_PHOTO = (id, search) => `<div id="main"><input type="hidden" id="imageid_input" value="${id}"><a href="/gallery.php?gid=4${id}"><img src="/img/1/9/9.svg"></a><a href="/gallery.php?gid=4${id}">Gallery ${id}</a>
  <img id="mainPhoto" data-src="/images/frame-thumb/${id}.jpg?secure=1"><div id="_navi_cavi" data-total="60" data-idx="0"><ul class="thumbs"><li><a href="/images/full/${id}.jpg?secure=1" original="/images/full/${id}.jpg?secure=1" imageid="${id === '774' && !search.includes('idx=24&') ? 1 : id}"><img src="/images/thumb/${id}/240/300.svg"></a></li></ul></div></div>`;
const post = (n, body) => `<table><tr><td class="blk_comments"><div class="avatar"><a class="gal_title" href="/profile/user_${n}">user_${n}</a><br><a class="link3" href="/profile/user_${n}"><img src="/img/${n}/90/90.svg"></a></div></td><td class="blk_comments"><div><div class="blk_comments"><span class="blk_comments">${n} hours ago</span></div>${body}</div></td></tr></table><br>`;
const albumPost = (n, id) => post(n, `<a class="blk_galleries" href="/gallery/${id}"><b>${TITLES[n]}</b></a><table class="blk_galleries"><tr>${[1, 2, 3, 4, 5].map((i) => `<td><a href="/photo/${id}${i}/"><img src="/img/${i}/160/240.svg"></a></td>`).join('')}</tr></table>`);
const FEED = () => `<div id="main"><div class="blk_header_hdr"><b>user_1's profile</b></div><table><tr>${['Profile /profile.php?user=user_1', 'Newsfeed /newsfeed.php?user=user_1'].map((l) => `<td class="blk_header"><a href="${l.split(' ')[1]}">${l.split(' ')[0]}</a></td>`).join('')}</tr></table>
  <script>var ts = 200; var next = "/ajax/newsdata.php?userid=1&ts=";</script><div id="postswrapper" class="expp-container">${albumPost(1, 6000)}${post(2, '<div>Back from the lab</div>')}${post(3, 'Commented on <a href="/photo/31/"><img src="/img/4/160/240.svg"></a><br><i>"Good light"</i>')}</div></div>`;
// A photo of a gallery of 60, with ImageFap's slideshow: it knows the first 24, follows the hash and loads the comments of each photo. Photo 1 has two comments, the others have none.
const REMARK = (n, text) => `<table width="600"><tr><td><div class="avatar"><a class="gal_title" href="/profile/user_${n}">user_${n}</a><br><a href="/profile/user_${n}"><img src="/img/${n}/90/90.svg"></a></div></td><td><b>Commented on Dec ${20 + n}, 2026</b><br>${text}</td></tr><tr><td colspan="2"><a href="#" onclick="return false" class="answer_img_comment"><b>Answer this comment</b></a></td></tr></table>`;
const PHOTO = (signedIn) => `<div id="main"><input type="hidden" id="galleryid_input" value="4000"><input type="hidden" id="imageid_input" value="8000">
  <div id="_navi_cavi" data-total="60" data-idx="0"></div><div id="controls"></div><div id="slideshow"></div>
  <form action="#" id="comments"><div id="comments_first">Be the first one</div><textarea id="comments_content"></textarea><div id="cf" class="cntCommentControls">${signedIn ? '<input type="button" value="Post">' : '<a href="/login.php">Login</a>'}</div></form>
  <input id="img_link_forum" value="[IMG]"><div class="image_info"><a href="/gallery.php?gid=4000">Film scans, volume 3</a> <a href="/profile.php?user=user_1">user_1</a><span id="img_dimension"></span><span id="img_views"></span><span id="img_added"></span><div id="img_votes" style="float:left"><span class="star-rating-control">${'<div class="star-rating star-rating-on"><a>1</a></div>'.repeat(5)}</span></div><div id="img_voted"></div><a href="/pics/30/portrait.php">Portrait</a></div>
  <span id="cntComments"></span></div>
  <script>
    const get = (id) => document.getElementById(id);
    var _gallery = { data: Array.from({ length: 60 }, (_, i) => ({ votes: i ? '|' : '21|5', thumb: i < 24 ? '/images/mini/' + i + '/80/120.svg' : undefined })) };
    function show() {
      const at = Number(location.hash.slice(1)) || 0, first = at - at % 8;
      get('_navi_cavi').innerHTML = '<ul class="thumbs">' + _gallery.data.slice(first, first + 8).map((_, i) => '<li' + (first + i === at ? ' class="selected"' : '') + '><a href="#' + (first + i) + '"><img src="/images/mini/' + (first + i) + '/80/120.svg"></a></li>').join('') + '</ul>';
      get('controls').innerHTML = '<a class="prev" href="#' + (at + 59) % 60 + '"></a><a class="next" href="#' + (at + 1) % 60 + '"></a>';
      get('slideshow').innerHTML = '<center><div class="image-wrapper" style="width:900px;height:1200px"><img src="/images/full/' + (8000 + at) + '.svg"></div></center>';
      get('img_dimension').textContent = '800x1200'; get('img_views').textContent = 1000 + at; get('img_added').textContent = '2026-12-20 10:00:00';
      get('img_voted').textContent = at ? 'no votes' : '5 votes';
      fetch('/ajax_comments.php', { method: 'POST', body: 'id=' + (8000 + at) }).then((r) => r.text()).then((html) => { get('cntComments').innerHTML = html; });
    }
    addEventListener('hashchange', show); show();
  </script>`;
const THUMBS = (start) => `<div id="_navi_cavi" data-total="1"><ul class="thumbs">${Array.from({ length: Math.min(24, 60 - start) }, (_, i) => `<li><a imageid="${8000 + start + i}"><img src="/images/mini/${start + i}/80/120.svg"></a></li>`).join('')}</ul></div>`;
const pageLinks = '|<b>1</b>|<a href="?page=1">2</a>|<a href="?page=2">3</a>';
const MEMBERS = (search) => `<table><tr><td><a href="https://www.imagefap.com/profiles.php?countryid=2&view=1">Norway (1200)</a></td></tr></table><form action="profiles.php"><select name="countryid"><option value="0">- none -</option><option value="1">Albania</option><option value="2">Norway</option></select>
  <select name=gender><option selected value=0>All</option><option value=1>Male</option></select><select name=orientation><option selected value=0>All</option><option value=1>Straight</option></select><select name=sort><option selected value=1>Sort by recently online</option><option value=2>Sort by biggest fanbase</option></select></form>
  <table class="expp-container"><tr>${(search.includes('page=') ? [3, 4] : [1, 2]).map((i) => `<td><div class="avatar"><a href="/profile/user_${i}">user_${i}</a><br><a href="/profile/user_${i}"><img src="/img/${i}/90/90.svg">${i === 1 ? '<img class="uonline" src="/img/9/9/9.svg">' : ''}</a><div class="subscribers">&lt;${i},485 fans&gt;</div></div></td>`).join('')}</tr></table>${search.includes('page=') ? '' : '<link rel="next" href="/profiles.php?page=1">'}<span>${pageLinks}</span>`;
const CLUBS = `<form><select name="filter_category"><option selected value="0">All Categories</option><option value="5">Film</option></select></form><div class="gallerylist"><table><thead><tr><td>Club Name</td></tr></thead><tbody class="expp-container"><tr><td><a href="/clubs/index.php?cid=1"><img src="/img/5/90/90.svg"></a></td><td><a href="/clubs/index.php?cid=1"><b>Grain</b></a></td><td>Real rolls only.<br><br>Categories: <b>Film</b></td><td>4294967295</td><td>32767</td><td>1</td><td>01/07/2007</td></tr></tbody></table></div><span>${pageLinks}</span>`;
const CATEGORIES = `<center class="expp-container"><table><tr>${[['Studio', '1,200'], ['Beach', '900'], ['Latex', '3,100']].map(([n, c], i) => `<td id="cat"><b>${n}</b><br><a href="/pics/${i}/x.php"><img src="/img/${i}/100/100.svg"></a><br><i>${c} galleries</i></td>`).join('')}</tr></table></center>`;
const PAGE = (signedIn, pathname, search) => `<!doctype html><html><head><meta name="viewport" content="width=device-width"><script src="/enhancer.js"></script><title>ImageFap</title><style>html, body { height: 100%; }</style></head><body>${HEADER(signedIn)}${pathname === '/gallery.php' ? SEARCH(search) : pathname === '/profiles.php' ? MEMBERS(search) : pathname === '/clubs.php' ? CLUBS : pathname === '/categories.php' ? CATEGORIES : pathname.startsWith('/pictures/') ? GALLERY(signedIn, search) : /^\/photo\/77\d\//.test(pathname) ? FOLDER_PHOTO(pathname.match(/\d+/)[0], search) : pathname.startsWith('/photo/') ? PHOTO(signedIn) : pathname === '/newsfeed.php' ? FEED() : pathname.startsWith('/profile') && pathname !== '/profiles.php' ? PROFILE(signedIn, search.includes('own=1')) : pathname === '/fanbase.php' ? `<center class="expp-container">${[3, 4, 5, 6, 7].map(FAN).join('')}</center>` : pathname === '/showfavorites.php' ? FOLDER(search) : HOME}</body></html>`;
const picture = (n, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl(${n * 47} 45% 45%)"/><stop offset="1" stop-color="hsl(${n * 47 + 60} 45% 18%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;

// With `late`, the script starts after the page has loaded, as it can on a page that comes from the cache.
const LATE = `<script>addEventListener('load', () => { const s = document.createElement('script'); s.src = '/enhancer.js'; document.head.append(s); })</script>`;
async function open(browser, options) {
  const page = await (await browser.newContext({ ...options, signedIn: undefined, url: undefined, late: undefined, hold: undefined })).newPage();
  page.setDefaultTimeout(4000);
  page.errors = [];
  page.fetched = [];
  page.hold = options.hold;
  page.on('pageerror', (e) => page.errors.push(e.message));
  await page.route('**/*', async (r) => {
    const u = new URL(r.request().url()), img = u.pathname.match(/^\/(?:img|images\/\w+)\/(\d+)\/(\d+)\/(\d+)\.svg/);
    if (!u.hostname.endsWith('imagefap.com')) page.errors.push('request to ' + u.hostname);
    if (u.pathname === '/enhancer.js') return r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: SRC });
    const full = u.pathname.match(/^\/images\/(?:full|frame-thumb)\/(\d+)\.(?:svg|jpg)/);
    if (full) return r.fulfill({ contentType: 'image/svg+xml', body: picture(+full[1], 800, 1200) });
    if (img) return r.fulfill({ contentType: 'image/svg+xml', body: picture(+img[1], img[2], img[3]) });
    if (u.pathname === '/ajax/newsdata.php') return r.fulfill({ contentType: 'text/html', body: u.searchParams.get('ts') === '200' ? albumPost(4, 6100) + '<script>ts = 100;</script>' : '' });
    if (u.searchParams.get('partial') && !u.pathname.startsWith('/photo/77')) return r.fulfill({ contentType: 'text/html', body: THUMBS(+u.searchParams.get('idx')) });
    if (u.pathname === '/ajax_comments.php') return r.fulfill({ contentType: 'text/html', body: r.request().postData() === 'id=8000' ? REMARK(3, 'Good light') + REMARK(2, 'Which film is this?') : '' });
    if (u.pathname === '/gallery_add_favorites.php') return r.fulfill({ contentType: 'text/html', body: '' });
    if (u.pathname === '/ajax_profile.php') return r.fulfill({ contentType: 'application/json', body: JSON.stringify(FANS) });
    if (r.request().resourceType() === 'fetch') { page.fetched.push(u.pathname + u.search); if (page.hold && u.search.includes('page=')) await page.hold; if (page.failNext) { page.failNext = false; return r.fulfill({ status: 503, body: '' }); } }
    return r.request().resourceType() === 'document' || u.pathname.startsWith('/photo/77') || ['/gallery.php', '/pictures/4000/Film-scans', '/profiles.php', '/fanbase.php', '/showfavorites.php'].includes(u.pathname) ? r.fulfill({ contentType: 'text/html', body: options.late ? PAGE(options.signedIn, u.pathname, u.search).replace('<script src="/enhancer.js"></script>', LATE) : PAGE(options.signedIn, u.pathname, u.search) }) : r.abort();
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
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  let fail = 0;
  const ok = (c, m) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
  try { await test((options) => open(browser, options), ok); } catch (e) { ok(false, e.message.split('\n')[0] + (e.stack.match(/\S+\.test\.js:\d+/) || '')); }
  await browser.close();
  process.exit(fail ? 1 : 0);
}
module.exports = { run };
