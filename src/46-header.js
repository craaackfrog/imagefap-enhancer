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
  return Array.from(document.querySelectorAll(HEADER_TABLE + ' td.mnu0 a[href], #menubar a[href]')).filter(function (link) {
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
  link.setAttribute('aria-label', isNew ? label + ', new' : label);
  link.dataset.ifeTip = label;
  link.innerHTML = ifeIcon(icon);
  return link;
}

function buildHeader() {
  if (document.getElementById('ife-header')) return;
  var header = document.createElement('header');
  header.id = 'ife-header';
  header.innerHTML = `
    <a class="ife-logo" href="https://www.imagefap.com/">Image<b>Fap</b></a>
    <nav aria-label="Main"></nav>
    <form class="ife-search" role="search">
      ${ifeIcon('search')}
      <input type="search" name="search" placeholder="Search galleries" aria-label="Search galleries" autocomplete="off">
    </form>
    <div class="ife-header-tools">${ifeIconButton('ife-header-palette', 'command', 'Commands and settings')}</div>`;

  var nav = header.querySelector('nav');
  readHeaderLinks().forEach(function (item) {
    var link = document.createElement('a');
    link.href = item.url;
    link.textContent = item.label;
    if (isCurrentPage(item.url)) link.setAttribute('aria-current', 'page');
    nav.appendChild(link);
  });
  var niches = readNiches();
  if (niches.length) header.querySelector('nav').after(buildNicheMenu(niches));

  var tools = header.querySelector('.ife-header-tools');
  var account = readHeaderAccount();
  if (account) {
    tools.append(
      headerIconLink('mail', 'Messages', account.messages, account.newMessages),
      headerIconLink('bell', 'Alerts', 'https://www.imagefap.com/myalerts.php', account.newAlerts),
      headerIconLink('user', 'Profile', 'https://www.imagefap.com/profile.php'),
      headerIconLink('logout', 'Log out', account.logout),
    );
  } else {
    var login = document.createElement('a');
    login.className = 'ife-btn';
    login.href = 'https://www.imagefap.com/login.php';
    login.textContent = 'Log in';
    tools.append(login);
  }

  var input = header.querySelector('input');
  input.value = new URLSearchParams(location.search).get('search') || '';
  header.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (input.value.trim()) searchImageFap(input.value.trim());
  });
  header.querySelector('#ife-header-palette').addEventListener('click', openPalette);
  document.body.prepend(header);
}

// <details> opens by click and by keyboard, also on touch screens.
function buildNicheMenu(niches) {
  var menu = document.createElement('details');
  menu.className = 'ife-niche-menu';
  menu.innerHTML = '<summary>Niches</summary><div class="ife-menu"></div>';
  niches.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (niche) {
    menu.lastElementChild.appendChild(createNicheChip(niche));
  });
  document.addEventListener('pointerdown', function (e) { if (!menu.contains(e.target)) menu.open = false; });
  menu.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !menu.open) return;
    e.stopPropagation();
    menu.open = false;
    menu.firstElementChild.focus();
  });
  return menu;
}

function createNicheChip(niche) {
  var chip = document.createElement('a');
  chip.className = 'ife-chip';
  chip.href = niche.href;
  chip.textContent = niche.name;
  if (niche.count > 0) {
    var count = document.createElement('small');
    count.textContent = formatCount(niche.count);
    chip.appendChild(count);
  }
  return chip;
}
