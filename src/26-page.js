// ===================== [PAGE FRAME] =====================
// A rewritten page is a direct child of <body>. ImageFap's nested tables cannot change its width or its margins there.

function mountPage(page, host) {
  var old = host;
  while (old.parentElement && old.parentElement !== document.body) old = old.parentElement;
  old.before(page);
  // The old page stays hidden, because ImageFap's scripts still use parts of it.
  old.classList.add('ife-old-page');
}

// Every grid and shelf on a page has the same number of columns, so all tiles have the same size.
// One column is given up when that leaves fewer holes in the last row of `count` tiles.
function getColumnCount(width, count) {
  var max = Math.max(3, Math.floor((width + 6) / 196));
  var countHoles = function (columns) { return (columns - count % columns) % columns; };
  return countHoles(max - 1) < countHoles(max) ? max - 1 : max;
}

function fitColumns(page, count) {
  new ResizeObserver(function () {
    var style = getComputedStyle(page);
    var width = page.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    page.style.setProperty('--ife-cols', getColumnCount(width, count));
  }).observe(page);
}

// One row of tiles that scrolls sideways, with arrows in the section header.
function addShelf(section, title, tiles) {
  var shelf = document.createElement('div');
  shelf.className = 'ife-shelf';
  shelf.append(...tiles);
  var arrows = [['Previous', 'left', -1], ['Next', 'right', 1]].map(function (item) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'ife-icon-btn sm';
    setIfeButton(button, item[0] + ' ' + title.toLowerCase(), item[1]);
    button.addEventListener('click', function () { shelf.scrollBy({ left: item[2] * shelf.clientWidth, behavior: 'smooth' }); });
    return button;
  });
  var group = document.createElement('div');
  group.className = 'ife-shelf-arrows';
  group.append(...arrows);
  section.firstElementChild.appendChild(group);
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
