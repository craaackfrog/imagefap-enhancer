// ===================== [TILES] =====================
// Every thumbnail grid uses these: same size, 4:5, caption at the bottom.

function createTile(url, src, title, sub) {
  var tile = document.createElement('a');
  tile.className = 'ife-tile';
  tile.href = url;
  var img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.loading = 'lazy';
  tile.append(img, createTileCaption(title, sub));
  return tile;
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
  if (!gallery.photos.length) return null;
  var tile = document.createElement('div');
  tile.className = 'ife-tile';
  var shots = gallery.photos.map(function (photo, index) {
    var native = photo.querySelector('img');
    var shot = document.createElement('a');
    shot.className = 'ife-shot';
    shot.href = photo.href;
    shot.setAttribute('aria-label', gallery.title + ', photo ' + (index + 1));
    var img = document.createElement('img');
    img.src = native.getAttribute('src');
    img.alt = '';
    img.loading = 'lazy';
    shot.appendChild(img);
    tile.appendChild(shot);
    return shot;
  });

  var caption = createTileCaption('', [gallery.author, gallery.date].filter(Boolean).join(' · '));
  var title = document.createElement('a');
  title.className = 'ife-tile-title';
  title.href = gallery.url || gallery.photos[0].href;
  title.textContent = gallery.title;
  caption.prepend(title);
  tile.appendChild(caption);

  if (gallery.isHD) {
    var badge = document.createElement('span');
    badge.className = 'ife-badge';
    badge.textContent = 'HD';
    tile.appendChild(badge);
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
  show(0);
  tile.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var box = tile.getBoundingClientRect();
    show(Math.max(0, Math.min(shots.length - 1, Math.floor((e.clientX - box.left) / box.width * shots.length))));
  });
  tile.addEventListener('pointerleave', function () { show(0); });
  return tile;
}
