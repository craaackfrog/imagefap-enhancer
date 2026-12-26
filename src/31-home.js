// ===================== [HOME] =====================
// Takes the tiles, chips and lists that the readers made from ImageFap's tables and lays them out as one page.

function buildHomePage() {
  if (location.pathname !== '/') return;
  var galleries = document.querySelector('.ife-home-grid');
  if (!galleries || document.querySelector('.ife-home-page')) return;
  var host = galleries.closest('table') || galleries;
  var findGroup = function (heading, selector) {
    var node = Array.from(document.querySelectorAll('h2')).find(function (item) { return heading.test(item.textContent); });
    if (!node) return null;
    return Array.from(document.querySelectorAll(selector)).find(function (item) {
      return node.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
  };
  var members = findGroup(/featured member/i, '.ife-grid');
  var interests = findGroup(/by their interests/i, '.ife-chip-wrap');
  var videos = findGroup(/latest porn videos/i, '.ife-grid');
  var niches = document.querySelector('.ife-chip-row');
  var days = Array.from(document.querySelectorAll('.ife-archive'));

  var page = document.createElement('main');
  page.className = 'ife-page ife-home-page';
  if (niches) page.appendChild(niches);

  var hottest = createProfileSection('Hottest galleries', { url: 'https://www.imagefap.com/gallery.php' });
  hottest.appendChild(galleries);
  page.appendChild(hottest);
  [
    ['Latest videos', videos, 'https://www.imagefap.com/videos.php'],
    ['Featured members', members, 'https://www.imagefap.com/profiles.php'],
  ].forEach(function (item) {
    if (!item[1] || item[1] === galleries) return;
    var section = createProfileSection(item[0], { url: item[2] });
    addShelf(section, item[0], item[1].children);
    page.appendChild(section);
  });
  if (interests) {
    var section = createProfileSection('Find members by interest');
    interests.className = 'ife-chip-row';
    section.appendChild(interests);
    page.appendChild(section);
  }
  if (days.length) {
    var archive = createProfileSection('New galleries');
    archive.append(...days);
    page.appendChild(archive);
  }
  fitColumns(page, galleries.childElementCount);
  mountPage(page, host);
}
