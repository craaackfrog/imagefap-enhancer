// ===================== [HOME] =====================
// Takes the tiles and lists that the readers made from ImageFap's tables and lays them out as one page.

function buildHomePage() {
  if (location.pathname !== '/') return;
  var galleries = document.querySelector('.ife-home-grid');
  if (!galleries || document.querySelector('.ife-home-page')) return;
  var host = galleries.closest('table') || galleries;
  var findGroup = function (heading) {
    var node = Array.from(document.querySelectorAll('h2')).find(function (item) { return heading.test(item.textContent); });
    var group = node && Array.from(document.querySelectorAll('.ife-grid')).find(function (item) {
      return node.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    return group && group !== galleries ? group : null;
  };
  var shelves = [
    ['Latest videos', findGroup(/latest porn videos/i), 'https://www.imagefap.com/browse-video.php'],
    ['Featured members', findGroup(/featured member/i), 'https://www.imagefap.com/profiles.php'],
  ];
  var days = Array.from(document.querySelectorAll('.ife-day'));

  var frame = createPage('home');
  var niches = readNiches().sort(function (a, b) { return b.count - a.count; });
  addSideRows(frame.side, 'Categories', niches.map(function (niche) {
    return { text: niche.name, note: formatCount(niche.count), href: niche.href };
  }).concat({ text: 'All categories', href: 'https://www.imagefap.com/categories.php' }));

  var hottest = createSection('Hottest galleries', { url: 'https://www.imagefap.com/gallery.php' });
  galleries.dataset.teaser = '';
  hottest.appendChild(galleries);
  frame.main.appendChild(hottest);
  shelves.forEach(function (item) {
    if (!item[1]) return;
    var section = createSection(item[0], { url: item[2] });
    addShelf(section, Array.from(item[1].children));
    frame.main.appendChild(section);
  });
  if (days.length) {
    var archive = createSection('New galleries');
    var list = document.createElement('div');
    list.className = 'ife-days';
    list.append(...days);
    archive.appendChild(list);
    frame.main.appendChild(archive);
  }
  mountPage(frame, host);
}
