// ===================== [TILES] =====================
// Every thumbnail grid uses these: same size, 4:5, caption at the bottom.

function createTile(url, src, title, sub, badgeText) {
  var tile = document.createElement('a');
  tile.className = 'ife-tile';
  tile.href = url;
  var img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.loading = 'lazy';
  tile.append(img, createTileCaption(title, sub));
  if (badgeText) tile.appendChild(createTileBadge(badgeText));
  return tile;
}

function createTileBadge(text) {
  var badge = document.createElement('span');
  badge.className = 'ife-badge';
  badge.textContent = text;
  return badge;
}

function createTileCaption(title, sub) {
  var caption = document.createElement('div');
  caption.className = 'ife-caption';
  [title, sub].filter(Boolean).forEach(function (text) {
    var line = document.createElement('span');
    line.textContent = text;
    caption.appendChild(line);
  });
  return caption;
}

// One tile per gallery. Moving the pointer across it goes through the preview photos; each photo opens the viewer, the title opens the gallery.
function createGalleryTile(gallery) {
  var tile = document.createElement('div');
  tile.className = 'ife-tile ife-gallery';
  var id = (gallery.url || '').match(/(?:gid=|\/(?:gallery|pictures)\/)(\d+)/)?.[1] || '';
  tile.dataset.galleryId = id;
  tile.dataset.imageCount = gallery.count || '';
  var shots = gallery.photos.map(function (photo, index) {
    var shot = document.createElement('a');
    shot.className = 'ife-shot';
    shot.href = photo.url;
    shot.setAttribute('aria-label', gallery.title + ', photo ' + (index + 1));
    var img = document.createElement('img');
    img.src = photo.src;
    img.alt = '';
    img.loading = 'lazy';
    shot.appendChild(img);
    tile.appendChild(shot);
    return shot;
  });

  var caption = createTileCaption('', '');
  var sub = document.createElement('span');
  if (gallery.author) {
    var author = document.createElement('a');
    author.className = 'ife-tile-author';
    author.href = gallery.authorUrl || 'https://www.imagefap.com/profile.php?user=' + encodeURIComponent(gallery.author);
    author.textContent = gallery.author;
    sub.appendChild(author);
  }
  if (gallery.date) sub.append((gallery.author ? ' · ' : '') + gallery.date);
  if (sub.textContent) caption.appendChild(sub);
  var title = document.createElement('a');
  title.className = 'ife-tile-title';
  title.href = gallery.url;
  title.textContent = gallery.title;
  if (gallery.note) title.dataset.ifeTip = gallery.note;
  caption.prepend(title);
  tile.appendChild(caption);

  if (gallery.isHD || gallery.count) {
    var badge = createTileBadge([gallery.count, gallery.isHD && 'HD'].filter(Boolean).join(' '));
    badge.setAttribute('aria-label', [gallery.count && gallery.count + ' photos', gallery.isHD && 'high quality'].filter(Boolean).join(', '));
    tile.appendChild(badge);
  }

  if (id) {
    var grid = document.createElement('button');
    grid.type = 'button';
    grid.className = 'ife-icon-btn sm';
    setIfeButton(grid, 'Grid', 'grid');
    grid.addEventListener('click', function () { openGalleryGrid(id, gallery.title, readCatalogDownloadAlbum(tile)); });
    tile.appendChild(grid);
  }

  var bar = document.createElement('div');
  bar.className = 'ife-shot-bar';
  shots.forEach(function () { bar.appendChild(document.createElement('i')); });
  if (shots.length > 1) tile.appendChild(bar);

  function show(index) {
    [shots, Array.from(bar.children)].forEach(function (list) {
      list.forEach(function (node, i) { node.classList.toggle('on', i === index); });
    });
  }
  if (!shots.length) {
    tile.classList.add('ife-tile-empty');
    tile.insertAdjacentHTML('afterbegin', ifeIcon('images', 24));
  }
  show(0);
  tile.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var box = tile.getBoundingClientRect();
    show(Math.max(0, Math.min(shots.length - 1, Math.floor((e.clientX - box.left) / box.width * shots.length))));
  });
  tile.addEventListener('pointerleave', function () { show(0); });
  return tile;
}

// ===================== [FILTERS] =====================

function createSortSegment(links, label = 'Sort by') {
  var segment = document.createElement('div');
  segment.className = 'ife-seg';
  segment.setAttribute('role', 'group');
  segment.setAttribute('aria-label', label);
  segment.style.setProperty('--n', links.length);
  segment.innerHTML = '<i></i>';
  links.forEach(function (link) {
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = link.text;
    button.setAttribute('aria-pressed', String(link.isActive));
    button.addEventListener('click', function () { goTo(link.href); });
    segment.appendChild(button);
  });
  return segment;
}

function createFilterSelect(label, param, options) {
  var chip = document.createElement('label');
  chip.className = 'ife-chip ife-select';
  chip.textContent = label;
  var select = document.createElement('select');
  options.forEach(function (item) {
    select.add(new Option(item.text, item.value, item.selected, item.selected));
  });
  select.addEventListener('change', function () {
    var url = new URL(location.href);
    url.searchParams.set(param, select.value);
    url.searchParams.delete('page');
    goTo(url.href);
  });
  chip.appendChild(select);
  return chip;
}

function createFacetRow(facets) {
  var row = document.createElement('div');
  row.className = 'ife-chip-row';
  facets.slice().sort(function (a, b) { return b.isSelected - a.isSelected; }).forEach(function (facet) {
    var chip = document.createElement('a');
    chip.className = 'ife-chip';
    chip.textContent = facet.text;
    chip.href = facet.isSelected && facet.removeHref ? facet.removeHref : facet.href;
    if (facet.isSelected) {
      chip.setAttribute('aria-current', 'true');
      if (facet.removeHref) {
        chip.insertAdjacentHTML('beforeend', ifeIcon('x', 12));
        chip.dataset.ifeTip = 'Remove filter';
      }
    }
    row.appendChild(chip);
  });
  return row;
}

function createPageLinks(items) {
  var pages = document.createElement('nav');
  pages.className = 'ife-pages';
  pages.setAttribute('aria-label', 'Pages');
  items.forEach(function (item) {
    var page = document.createElement(item.isCurrent ? 'span' : 'a');
    page.className = 'ife-chip';
    page.textContent = item.text;
    if (item.isCurrent) page.setAttribute('aria-current', 'page');
    else page.href = item.href;
    pages.appendChild(page);
  });
  return pages;
}
