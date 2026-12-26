// ===================== [PAGE FRAME] =====================
// Every rewritten page has the same frame: the search bar, a sidebar and the content.

const PHONE_QUERY = '(max-width: 860px)';

// `search` is { placeholder, value, onSubmit } or, to filter the page while you type, { placeholder, onInput }.
function createSearchBar(search) {
  var form = document.createElement('form');
  form.className = 'ife-search';
  form.setAttribute('role', 'search');
  form.innerHTML = ifeIcon('search', 20) + '<input type="search" name="search" autocomplete="off">' +
    (search.onInput ? '<kbd class="ife-kbd">/</kbd>' : '<button type="submit" class="ife-btn pill">Search</button>');
  var input = form.querySelector('input');
  input.placeholder = search.placeholder;
  input.setAttribute('aria-label', search.placeholder);
  input.value = search.value || '';
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (search.onSubmit && input.value.trim()) search.onSubmit(input.value.trim());
  });
  if (search.onInput) input.addEventListener('input', function () { search.onInput(input.value.trim().toLowerCase()); });
  return form;
}

function getGallerySearch() {
  return {
    placeholder: 'Search galleries',
    value: /gallery\.php|\/pics\//.test(location.pathname) ? new URLSearchParams(location.search).get('search') || '' : '',
    onSubmit: searchImageFap,
  };
}

// Returns { page, side, main }. `side` stays hidden while it is empty.
function createPage(name, search = getGallerySearch()) {
  var page = document.createElement('div');
  page.className = 'ife-page ife-' + name + '-page';
  var layout = document.createElement('div');
  layout.className = 'ife-layout';
  var side = document.createElement('aside');
  side.className = 'ife-side';
  var main = document.createElement('main');
  layout.append(side, main);
  page.append(createSearchBar(search), layout);
  return { page: page, side: side, main: main };
}

// The page is a direct child of <body>. ImageFap's nested tables cannot change its width or its margins there.
function mountPage(frame, host) {
  var old = host;
  while (old.parentElement && old.parentElement !== document.body) old = old.parentElement;
  old.before(frame.page);
  // The old page stays hidden, because ImageFap's scripts still use parts of it.
  for (var node = frame.page.nextElementSibling; node; node = node.nextElementSibling) {
    if (!node.matches('script, style, link, dialog, [id^="pf-"], [id^="ife-"], [class^="pf-"]')) node.classList.add('ife-old-page');
  }
  for (var before = frame.page.previousElementSibling; before; before = before.previousElementSibling) {
    if (!before.matches('script, style, link, dialog, table, [id^="pf-"], [id^="ife-"], [class^="pf-"]')) before.classList.add('ife-old-page');
  }
  new ResizeObserver(function () { fitGrids(frame.main); }).observe(frame.main);
}

// A tile is about 190px wide. Few tiles get wider, so a grid has no hole in its last row.
function countColumns(count, columns) {
  if (columns > 5 && count < columns) return Math.max(5, count);
  return columns > 3 && count % columns && count % (columns - 1) === 0 ? columns - 1 : columns;
}

// Every shelf and every full grid on a page has the same number of columns, so their tiles have one size.
function fitGrids(main) {
  var isPhone = window.matchMedia(PHONE_QUERY).matches;
  var columns = isPhone ? 2 : Math.max(3, Math.floor((main.clientWidth + 6) / 196));
  main.style.setProperty('--ife-cols', columns);
  main.querySelectorAll('.ife-grid').forEach(function (grid) {
    // A teaser shows two full rows, or eight tiles on a phone.
    if ('teaser' in grid.dataset) {
      Array.from(grid.children).forEach(function (tile, i) { tile.hidden = i >= (isPhone ? 8 : columns * 2); });
    } else {
      grid.style.setProperty('--ife-cols', isPhone ? 2 : countColumns(grid.childElementCount, columns));
    }
  });
}

// ===================== [SIDEBAR] =====================

// `item` is { text, note, icon, href or onClick, isCurrent }.
function createSideRow(item) {
  var row = document.createElement(item.href ? 'a' : 'button');
  row.className = 'ife-side-row';
  if (item.href) row.href = item.href;
  else row.type = 'button';
  if (item.onClick) row.addEventListener('click', item.onClick);
  if (item.icon) row.innerHTML = ifeIcon(item.icon);
  var text = document.createElement('span');
  text.textContent = item.text;
  row.appendChild(text);
  if (item.note) {
    var note = document.createElement('small');
    note.textContent = item.note;
    row.appendChild(note);
  }
  if (item.isCurrent) row.setAttribute('aria-current', 'true');
  return row;
}

function addSideRows(side, title, items) {
  if (!items.length) return null;
  var box = document.createElement('div');
  box.className = 'ife-side-rows';
  if (title) {
    var heading = document.createElement('h2');
    heading.textContent = title;
    box.appendChild(heading);
  }
  box.append(...items.map(createSideRow));
  side.appendChild(box);
  addMoreRow(side);
  return box;
}

// A phone shows the first group. The others open with this button.
function addMoreRow(side) {
  if (side.querySelectorAll('.ife-side-rows').length > 1 && !side.querySelector('.ife-side-more')) {
    var more = createSideRow({ text: 'More', onClick: function () { more.hidden = side.classList.toggle('is-open'); } });
    more.classList.add('ife-side-more');
    side.querySelector('.ife-side-rows').prepend(more);
  }
}

// Rows that set one search parameter and reload the page.
function addSideFilter(side, title, param, options) {
  return addSideRows(side, title, options.map(function (option) {
    var url = new URL(location.href);
    url.searchParams.set(param, option.value);
    url.searchParams.delete('page');
    return { text: option.text, note: option.note, href: url.href, isCurrent: option.selected };
  }));
}

function addSideCard(side) {
  var card = document.createElement('div');
  card.className = 'ife-side-card';
  side.appendChild(card);
  return card;
}

function createFactList(facts) {
  var list = document.createElement('dl');
  list.className = 'ife-facts';
  facts.forEach(function (fact) {
    if (!fact[1]) return;
    var term = document.createElement('dt');
    term.textContent = fact[0];
    var value = document.createElement('dd');
    value.textContent = fact[1];
    list.append(term, value);
  });
  return list;
}

function createFace(src, url, label) {
  var face = document.createElement(url ? 'a' : 'span');
  face.className = 'ife-face';
  if (url) {
    face.href = url;
    face.setAttribute('aria-label', label);
  }
  if (src) {
    var img = document.createElement('img');
    img.src = src;
    img.alt = '';
    face.appendChild(img);
  } else {
    face.innerHTML = ifeIcon('user', 18);
  }
  return face;
}

// ===================== [CONTENT] =====================

function addPageHead(main, title, note) {
  var head = document.createElement('header');
  head.className = 'ife-page-head';
  var heading = document.createElement('h1');
  heading.textContent = title;
  var count = document.createElement('small');
  count.textContent = note || '';
  var end = document.createElement('div');
  end.className = 'ife-head-end';
  head.append(heading, count, end);
  main.appendChild(head);
  return head;
}

// `options` is { count, note, url }.
function createSection(title, options) {
  var section = document.createElement('section');
  section.className = 'ife-block';
  var head = document.createElement('header');
  var heading = document.createElement('h2');
  heading.textContent = title;
  head.appendChild(heading);
  var count = Number((options?.count || '').replace(/,/g, ''));
  var small = document.createElement('small');
  small.textContent = count ? count.toLocaleString('en') : '';
  head.appendChild(small);
  if (options?.note && !/^everyone/i.test(options.note)) {
    var lock = document.createElement('span');
    lock.className = 'ife-lock';
    lock.tabIndex = 0;
    lock.setAttribute('role', 'img');
    setIfeButton(lock, options.note.charAt(0).toUpperCase() + options.note.slice(1).toLowerCase(), 'lock');
    head.appendChild(lock);
  }
  var end = document.createElement('div');
  end.className = 'ife-head-end';
  if (options?.url) {
    var all = document.createElement('a');
    all.href = options.url;
    all.textContent = 'See all';
    end.appendChild(all);
  }
  head.appendChild(end);
  section.appendChild(head);
  return section;
}

function createGrid(tiles) {
  var grid = document.createElement('div');
  grid.className = 'ife-grid';
  grid.append(...tiles);
  return grid;
}

function createEmptyText(text) {
  var empty = document.createElement('p');
  empty.className = 'ife-empty';
  empty.textContent = text;
  return empty;
}

// One row of tiles that scrolls sideways, with arrows in the section header.
function addShelf(section, tiles) {
  var title = section.querySelector('h2').textContent.toLowerCase();
  var shelf = document.createElement('div');
  shelf.className = 'ife-shelf';
  shelf.append(...tiles);
  var arrows = [['Previous', 'left', -1], ['Next', 'right', 1]].map(function (item) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'ife-icon-btn sm';
    setIfeButton(button, item[0] + ' ' + title, item[1]);
    button.addEventListener('click', function () { shelf.scrollBy({ left: item[2] * shelf.clientWidth, behavior: 'smooth' }); });
    return button;
  });
  var group = document.createElement('div');
  group.className = 'ife-shelf-arrows';
  group.append(...arrows);
  section.querySelector('.ife-head-end').appendChild(group);
  function update() {
    var room = shelf.scrollWidth - shelf.clientWidth;
    group.hidden = room < 2;
    arrows[0].disabled = shelf.scrollLeft < 2;
    arrows[1].disabled = shelf.scrollLeft > room - 2;
  }
  shelf.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(shelf);
  section.appendChild(shelf);
}

// ===================== [MORE PAGES] =====================

function fetchPage(url) {
  return fetch(url).then(function (response) {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.text();
  }).then(function (html) { return new DOMParser().parseFromString(html, 'text/html'); });
}

// "Load more" adds the next page to the grid. `read` takes a document and returns { tiles, nextUrl }.
function addLoadMore(main, grid, nextUrl, read) {
  if (!nextUrl) return;
  var row = document.createElement('div');
  row.className = 'ife-more';
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'ife-btn pill';
  button.textContent = 'Load more';
  button.addEventListener('click', function () {
    button.disabled = true;
    button.textContent = 'Loading';
    fetchPage(nextUrl).then(function (doc) {
      var next = read(doc);
      grid.append(...next.tiles);
      fitGrids(main);
      nextUrl = next.tiles.length ? next.nextUrl : '';
      row.hidden = !nextUrl;
      button.textContent = 'Load more';
    }).catch(function () {
      button.textContent = 'Try again';
    }).then(function () { button.disabled = false; });
  });
  row.appendChild(button);
  main.appendChild(row);
}
