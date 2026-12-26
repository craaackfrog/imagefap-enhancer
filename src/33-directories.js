// ===================== [DIRECTORIES] =====================
// Members (/profiles.php), clubs (/clubs.php) and categories (/categories.php).

function openSearch(params, isKept) {
  var url = new URL(location.pathname, location.origin);
  if (isKept) url.search = location.search;
  url.searchParams.delete('page');
  Object.keys(params).forEach(function (name) {
    if (params[name]) url.searchParams.set(name, params[name]);
    else url.searchParams.delete(name);
  });
  goTo(url.href);
}

function readDirectoryPages(root) {
  return readPageLinks(Array.from(root.querySelectorAll('b')).find(function (mark) {
    return /^\d+$/.test(mark.textContent.trim()) && mark.parentElement.querySelector(':scope > a[href*="page="]');
  })?.parentElement);
}

// ===================== [MEMBERS] =====================

// ImageFap searches one of these at a time.
const MEMBER_SEARCHES = { search: 'Name', interest: 'Interest', town: 'City' };

function readMembers(root) {
  return Array.from(root.querySelectorAll('.expp-container div.avatar')).map(function (box) {
    var person = readProfilePeople(box)[0];
    if (!person) return null;
    var fans = box.querySelector('.subscribers')?.textContent.match(/[\d,]+/)?.[0];
    var tile = createPersonTile(person, fans && fans + (fans === '1' ? ' fan' : ' fans'));
    if (box.querySelector('img.uonline')) tile.appendChild(createTileBadge('Online'));
    return tile;
  }).filter(Boolean);
}

function addMemberCountries(side) {
  var current = new URLSearchParams(location.search).get('countryid') || '0';
  var counts = {};
  document.querySelectorAll('td > a[href*="profiles.php?countryid="]').forEach(function (link) {
    var id = new URL(link.href).searchParams.get('countryid');
    counts[id] = Number(link.textContent.match(/\((\d+)\)/)?.[1] || 0);
  });
  var createRow = function (option) {
    var url = new URL(location.href);
    url.searchParams.delete('page');
    if (option.value === '0') url.searchParams.delete('countryid');
    else url.searchParams.set('countryid', option.value);
    return { text: option.value === '0' ? 'Everywhere' : option.text, note: counts[option.value] ? formatCount(counts[option.value]) : '', href: url.href, isCurrent: option.value === current };
  };
  var options = readSelectOptions('countryid');
  var isShort = function (option) { return option.value === '0' || option.value === current || counts[option.value]; };
  var top = options.filter(isShort).sort(function (a, b) {
    return a.value === '0' ? -1 : b.value === '0' ? 1 : (counts[b.value] || 0) - (counts[a.value] || 0);
  });
  var box = addSideRows(side, 'Country', top.map(createRow));
  if (!box || top.length === options.length) return;
  var more = createSideRow({ text: 'All countries', onClick: function () {
    more.replaceWith(...options.filter(function (option) { return !isShort(option); }).map(function (option) { return createSideRow(createRow(option)); }));
  } });
  box.appendChild(more);
}

function cleanMembersDirectoryDOM() {
  var root = document.querySelector('select[name="orientation"]');
  if (!root || document.querySelector('.ife-page')) return;
  var params = new URLSearchParams(location.search);
  var field = Object.keys(MEMBER_SEARCHES).find(function (name) { return params.get(name); }) || 'search';
  var frame = createPage('members', {
    placeholder: 'Search members',
    value: params.get(field) || '',
    onSubmit: function (text) { search(field, text); },
  });
  var input = frame.page.querySelector('.ife-search input');
  function search(name, text) {
    var next = {};
    Object.keys(MEMBER_SEARCHES).forEach(function (key) { next[key] = key === name ? text : ''; });
    openSearch(next, true);
  }

  var tidy = function (option) {
    option.text = option.text.replace(/^Sort by (.)/, function (all, letter) { return letter.toUpperCase(); });
    return option;
  };
  addSideFilter(frame.side, 'Sort by', 'sort', readSelectOptions('sort').map(tidy));
  addSideFilter(frame.side, 'Gender', 'gender', readSelectOptions('gender'));
  addSideFilter(frame.side, 'Orientation', 'orientation', readSelectOptions('orientation'));
  addSideRows(frame.side, 'Only show', [['avatar', 'With a photo'], ['aboutme', 'With an about text'], ['verified', 'Verified']].map(function (item) {
    var isOn = params.get(item[0]) === '1';
    return { text: item[1], isCurrent: isOn, onClick: function () {
      var next = {};
      next[item[0]] = isOn ? '' : '1';
      openSearch(next, true);
    } };
  }));
  addMemberCountries(frame.side);

  var head = addPageHead(frame.main, params.get(field) || 'Members', '');
  var kinds = createSortSegment(Object.keys(MEMBER_SEARCHES).map(function (name) { return { text: MEMBER_SEARCHES[name], href: '', isActive: name === field }; }), 'Search by');
  // The choice sets what the search bar looks for. With words in it, it searches again.
  kinds.querySelectorAll('button').forEach(function (button, i) {
    button.addEventListener('click', function (event) {
      event.stopImmediatePropagation();
      field = Object.keys(MEMBER_SEARCHES)[i];
      kinds.querySelectorAll('button').forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      if (input.value.trim()) search(field, input.value.trim());
      else input.focus();
    }, true);
  });
  head.querySelector('.ife-head-end').appendChild(kinds);

  var read = function (doc) {
    return { tiles: readMembers(doc), nextUrl: doc.querySelector('link[rel="next"]')?.href || '' };
  };
  addDirectoryGrid(frame, read, 'No members found. Change the filters or search for something else.');
  mountPage(frame, root);
}

function addDirectoryGrid(frame, read, emptyText, className) {
  var first = read(document);
  if (!first.tiles.length) return frame.main.appendChild(createEmptyText(emptyText));
  var grid = createGrid(first.tiles);
  if (className) grid.className = className;
  frame.main.appendChild(grid);
  addLoadMore(frame.main, grid, first.nextUrl, read);
  var pages = readDirectoryPages(document);
  if (pages.length > 1) frame.main.appendChild(createPageLinks(pages));
}

// ===================== [CLUBS] =====================

function readClubs(root) {
  return Array.from(root.querySelectorAll('.gallerylist tbody > tr:has(a[href*="cid="] > img)')).map(function (row) {
    var cells = row.children;
    var link = cells[1]?.querySelector('a');
    if (!link) return null;
    var count = function (i, one, many) {
      var number = Number(cells[i]?.textContent);
      // ImageFap writes -1 as 4294967295.
      return number && number < 4e9 ? formatCount(number) + ' ' + (number === 1 ? one : many) : '';
    };
    return createInfoCard({
      url: link.href,
      src: row.querySelector('img').getAttribute('src'),
      title: link.textContent.trim(),
      text: cells[2]?.textContent.replace(/Categories:[^:]*$/, '').replace(/\s+/g, ' ').trim() || '',
      facts: [count(4, 'member', 'members'), count(3, 'gallery', 'galleries'), count(5, 'post', 'posts')],
    });
  }).filter(Boolean);
}

function cleanClubsDirectoryDOM() {
  var root = document.querySelector('.gallerylist');
  if (!root || !document.querySelector('select[name="filter_category"]') || document.querySelector('.ife-page')) return;
  var params = new URLSearchParams(location.search);
  var words = params.get('search') || '';
  var frame = createPage('clubs', {
    placeholder: 'Search clubs',
    value: words,
    onSubmit: function (text) { openSearch({ search: text, names: '1', themes: '1', descriptions: '1' }, true); },
  });
  var sort = params.get('sort') || 'members';
  addSideRows(frame.side, 'Sort by', [['members', 'Most members'], ['galleries', 'Most galleries'], ['posts', 'Most posts'], ['created', 'Newest'], ['name', 'Name']].map(function (item) {
    var url = new URL(location.href);
    url.searchParams.delete('page');
    url.searchParams.set('sort', item[0]);
    url.searchParams.set('order', item[0] === 'name' ? '0' : '1');
    return { text: item[1], href: url.href, isCurrent: sort === item[0] };
  }));
  addSideFilter(frame.side, 'Categories', 'filter_category', readSelectOptions('filter_category'));
  addPageHead(frame.main, words || 'Clubs', '');
  addDirectoryGrid(frame, function (doc) {
    return { tiles: readClubs(doc), nextUrl: findNextPage(readDirectoryPages(doc)) };
  }, 'No clubs found. Change the filters or search for something else.', 'ife-cards');
  mountPage(frame, root);
}

// ===================== [CATEGORIES] =====================

function cleanCategoriesDOM() {
  var cells = Array.from(document.querySelectorAll('td[id="cat"]'));
  if (!cells.length || document.querySelector('.ife-page')) return;
  var frame = createPage('categories', {
    placeholder: 'Find a category',
    onInput: function (text) {
      frame.main.querySelectorAll('.ife-tile').forEach(function (tile) { tile.hidden = !tile.textContent.toLowerCase().includes(text); });
    },
  });
  var items = cells.map(function (cell) {
    var link = cell.querySelector('a[href]');
    var name = cell.querySelector('b')?.textContent.trim();
    var count = cell.querySelector('i')?.textContent.trim() || '';
    if (!link || !name) return null;
    var tile = createTile(link.href, link.querySelector('img')?.getAttribute('src') || '', name, count, cell.querySelector('span[style*="red"]') ? 'New' : '');
    return { tile: tile, name: name, count: Number(count.replace(/\D/g, '')) };
  }).filter(Boolean);
  var head = addPageHead(frame.main, 'Categories', String(items.length));
  var grid = createGrid([]);
  var sorts = createSortSegment([{ text: 'Biggest', isActive: true }, { text: 'A to Z' }]);
  function show(isByName) {
    sorts.querySelectorAll('button').forEach(function (button, i) { button.setAttribute('aria-pressed', String(Boolean(i) === isByName)); });
    items.sort(function (a, b) { return isByName ? a.name.localeCompare(b.name) : b.count - a.count; });
    grid.replaceChildren(...items.map(function (item) { return item.tile; }));
  }
  // The order changes on the page, so the buttons must not follow a link.
  sorts.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    event.stopPropagation();
    show(button === sorts.querySelectorAll('button')[1]);
  }, true);
  head.querySelector('.ife-head-end').appendChild(sorts);
  show(false);
  frame.main.appendChild(grid);
  mountPage(frame, cells[0]);
}
