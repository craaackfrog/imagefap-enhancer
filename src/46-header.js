// ===================== [PAGE HEADER] =====================
// Replaces ImageFap's header table. The table stays in the page, hidden: the menu, the account links and the search form are read from it.

// Profiles use the same class for their own menu, .blk_header.
const HEADER_TABLE = 'table.no-popunder:not(.blk_header, .blk_header *)';

function readNiches() {
  try {
    return JSON.parse(GM_getValue('pf_cached_niches', '[]')) || [];
  } catch (e) {
    return [];
  }
}

function readHeaderLinks() {
  var seen = new Set();
  return Array.from(document.querySelectorAll(HEADER_TABLE + ' td.mnu0 a[href]')).filter(function (link) {
    var text = link.textContent.trim();
    // Hookups, live sex and other partner links are ads.
    if (!text || !/(^|\.)imagefap\.com$/.test(link.hostname) || /hookup|dating|live sex|\/goto\//i.test(text + link.href)) return false;
    if (seen.has(link.href)) return false;
    return seen.add(link.href);
  }).map(function (link) {
    var text = link.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
    return { label: text.charAt(0).toUpperCase() + text.slice(1), url: link.href };
  });
}

function isCurrentPage(url) {
  var target = new URL(url, location.href);
  if (target.hostname !== location.hostname) return false;
  return target.pathname === '/' ? location.pathname === '/' : location.pathname.toLowerCase().startsWith(target.pathname.toLowerCase());
}

function readHeaderAccount() {
  var table = document.querySelector(HEADER_TABLE);
  var link = function (part) { return table?.querySelector('a[href*="' + part + '"]')?.href; };
  if (!link('logout.php')) return null;
  // A digit in the native cell means something is unread.
  var hasNew = function (selector) { return /[1-9]/.test(table.querySelector(selector)?.closest('td')?.textContent || ''); };
  return {
    messages: link('mailbox.php') || 'https://www.imagefap.com/mailbox.php',
    newMessages: hasNew('.msgHover, a[href*="mailbox.php"]'),
    newAlerts: hasNew('.relHover, a[href*="myalerts.php"]'),
    logout: link('logout.php'),
  };
}

function headerIconLink(icon, label, url, isNew) {
  var link = document.createElement('a');
  link.className = 'ife-icon-btn' + (isNew ? ' has-new' : '');
  link.href = url;
  if (isCurrentPage(url)) link.setAttribute('aria-current', 'page');
  link.setAttribute('aria-label', isNew ? label + ', new' : label);
  link.dataset.ifeTip = label;
  link.innerHTML = ifeIcon(icon);
  return link;
}

// ImageFap's own menu names some of these pages differently, and Newsfeed needs the user's name.
function readMenu(account) {
  var site = 'https://www.imagefap.com';
  var native = readHeaderLinks();
  var find = function (label, url) { return native.find(function (link) { return link.label === label; })?.url || site + url; };
  var browse = [
    ['Home', site + '/'], ['Categories', find('Categories', '/categories.php')], ['Galleries', site + '/gallery.php'], ['Videos', find('Videos', '/browse-video.php')],
    ['Random', find('Random', '/random.php')], ['Blogs', find('Blogs', '/latest.php')], ['Members', find('Members', '/profiles.php')], ['Clubs', find('Clubs', '/clubs.php')],
    ['Forum', find('Forum', '/forum/')],
  ];
  if (!account) return [['Browse', browse], ['You', [['Log in', site + '/login.php']]]];
  var own = readOwnLinks();
  return [['Browse', browse], ['You', [
    ['Profile', site + '/profile.php'], ['Newsfeed', own.newsfeed || site + '/profile.php'], ['Favorites', own.favorites || site + '/profile.php'],
    ['Your galleries', site + '/organizer/'], ['Upload', find('Upload', '').includes('upload') ? find('Upload', '') : 'https://upload.imagefap.com'], ['Log out', account.logout],
  ]]];
}

// The newsfeed and favorites addresses hold the user's name and number. They are on every page of the own profile, so they are read there once.
function readOwnLinks() {
  try {
    return JSON.parse(GM_getValue('pfOwnLinks', '{}')) || {};
  } catch (e) {
    return {};
  }
}

function saveOwnLinks(root) {
  var find = function (part) { return root.querySelector('td.blk_header a[href*="' + part + '"]')?.href || ''; };
  var links = { newsfeed: find('newsfeed.php'), favorites: find('showfavorites.php') };
  if (links.newsfeed) GM_setValue('pfOwnLinks', JSON.stringify(links));
  return links;
}

function loadOwnLinks(account) {
  if (!account) return GM_deleteValue('pfOwnLinks');
  // This address without a name is always the own profile.
  if (location.pathname === '/profile.php' && !location.search) return saveOwnLinks(document);
  if (!readOwnLinks().newsfeed) {
    fetchPage('/profile.php').then(saveOwnLinks).then(fillMenu).catch(function () { console.warn('[Imagefap Enhancer] Could not read the own profile'); });
  }
}

function fillMenu() {
  var menu = document.getElementById('ife-menu');
  menu.replaceChildren(...readMenu(readHeaderAccount()).flatMap(function (group) {
    var heading = document.createElement('h2');
    heading.textContent = group[0];
    return [heading].concat(group[1].map(function (item) {
      var link = document.createElement('a');
      link.href = item[1];
      link.textContent = item[0];
      if (isCurrentPage(item[1])) link.setAttribute('aria-current', 'page');
      return link;
    }));
  }));
  var favorites = readOwnLinks().favorites;
  var heart = document.getElementById('ife-header-favorites');
  if (heart && favorites) heart.href = favorites;
}

function setMenuOpen(open) {
  document.getElementById('ife-menu').hidden = !open;
  document.getElementById('ife-menu-button').setAttribute('aria-expanded', String(open));
}

function buildHeader() {
  if (document.getElementById('ife-header')) return;
  var header = document.createElement('header');
  header.id = 'ife-header';
  header.innerHTML = `
    <button type="button" class="ife-icon-btn" id="ife-menu-button" aria-label="Menu" aria-expanded="false" aria-controls="ife-menu">${ifeIcon('menu')}</button>
    <a class="ife-logo" href="https://www.imagefap.com/">Image<b>Fap</b></a>
    <div class="ife-header-tools">
      <button type="button" class="ife-keys" id="ife-header-palette" aria-label="Commands and settings">${ifeIcon('search', 15)}<kbd class="ife-kbd">Shift</kbd><kbd class="ife-kbd">Space</kbd></button>
    </div>
    <nav class="ife-menu" id="ife-menu" aria-label="Site" hidden></nav>`;

  var tools = header.querySelector('.ife-header-tools');
  var account = readHeaderAccount();
  if (account) {
    tools.append(
      headerIconLink('mail', 'Messages', account.messages, account.newMessages),
      headerIconLink('bell', 'Alerts', 'https://www.imagefap.com/myalerts.php', account.newAlerts),
      headerIconLink('heart', 'Favorites', readOwnLinks().favorites || 'https://www.imagefap.com/profile.php'),
      headerIconLink('user', 'Profile', 'https://www.imagefap.com/profile.php'),
    );
    tools.children[3].id = 'ife-header-favorites';
  } else {
    var login = document.createElement('a');
    login.className = 'ife-btn pill';
    login.href = 'https://www.imagefap.com/login.php';
    login.textContent = 'Log in';
    tools.append(login);
  }
  document.body.prepend(header);
  loadOwnLinks(account);
  fillMenu();
  // Rewritten pages bring their own search bar.
  if (!document.querySelector('.ife-page')) {
    var search = createSearchBar(getGallerySearch());
    search.classList.add('is-alone');
    header.after(search);
  }

  header.querySelector('#ife-header-palette').addEventListener('click', openPalette);
  header.querySelector('#ife-menu-button').addEventListener('click', function () {
    setMenuOpen(document.getElementById('ife-menu').hidden);
  });
  document.addEventListener('pointerdown', function (event) {
    if (!event.target.closest('#ife-menu, #ife-menu-button')) setMenuOpen(false);
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !document.getElementById('ife-menu').hidden) {
      setMenuOpen(false);
      document.getElementById('ife-menu-button').focus();
    }
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !isGridOpen && !isLightboxOpen && !event.target.closest('input, textarea, select, [contenteditable="true"]')) {
      event.preventDefault();
      document.querySelector('.ife-search input')?.focus();
    }
  });
}
