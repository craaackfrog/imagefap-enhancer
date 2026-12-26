function formatCount(num) {
  if (!num) return '';
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return num.toString();
}

// One row of the largest niches. The rest are in the header menu.
function buildNicheRow(niches) {
  var row = document.createElement('div');
  row.className = 'ife-chip-row';
  niches.slice().sort(function (a, b) { return b.count - a.count; }).slice(0, 24).forEach(function (niche) {
    row.appendChild(createNicheChip(niche));
  });
  return row;
}

function cleanOurNichesDOM() {
  var foundCats = document.querySelectorAll('.changeCat');
  var outerNichesTable = null;
  var sidebarTd = null;

  if (foundCats && foundCats.length > 0) {
    var el = foundCats[0];
    while (el && el !== document.body) {
      if (el.id === 'main' || el.contains(document.getElementById('main'))) {
        break;
      }
      if (
        el.tagName === 'TABLE' &&
        (el.getAttribute('width') === '150' || el.classList.contains('outer') || !el.parentElement.closest('table'))
      ) {
        outerNichesTable = el;
        break;
      }
      if (el.tagName === 'TD' && el.getAttribute('valign') === 'top') {
        sidebarTd = el;
        outerNichesTable = el.querySelector('table');
        break;
      }
      el = el.parentElement;
    }
    if (!outerNichesTable) {
      var candidate = foundCats[0].closest('table');
      if (candidate && !candidate.querySelector('#main') && !candidate.contains(document.getElementById('main'))) {
        outerNichesTable = candidate;
      }
    }
  }

  var sidebarTables = document.querySelectorAll('table[width="150"]');
  var freeSitesTable = null;
  var fapTable = null;

  sidebarTables.forEach(function (table) {
    var text = (table.textContent || '').toLowerCase();
    if (text.includes('our niches') && !outerNichesTable) {
      outerNichesTable = table;
    } else if (text.includes('more free sites') && !freeSitesTable) {
      freeSitesTable = table;
    } else if (text.includes('the fap') && text.includes('press ctrl+d') && !fapTable) {
      fapTable = table;
    }
  });

  // Purge "More Free Sites" and "The Fap" tables safely
  if (freeSitesTable) {
    var nextBr = freeSitesTable.nextElementSibling;
    if (nextBr && nextBr.tagName === 'BR') nextBr.remove();
    freeSitesTable.remove();
  }
  if (fapTable) {
    var nextBr2 = fapTable.nextElementSibling;
    if (nextBr2 && nextBr2.tagName === 'BR') nextBr2.remove();
    fapTable.remove();
  }

  if (!outerNichesTable || outerNichesTable.getAttribute('data-pf-cleaned') === 'true') {
    return;
  }
  outerNichesTable.setAttribute('data-pf-cleaned', 'true');

  var niches = [];
  var allCats = outerNichesTable.querySelectorAll('.changeCat');
  if (!allCats || allCats.length === 0) {
    allCats = document.querySelectorAll('.changeCat');
  }
  allCats.forEach(function (cat) {
    var link = cat.querySelector('a');
    var span = cat.querySelector('span');
    if (link) {
      var name = (link.textContent || '').replace(/\s+(P|porn)$/i, '').trim();
      var countText = span ? span.textContent || '' : '';
      var countMatch = countText.match(/([\d,]+)/);
      var countNum = 0;
      if (countMatch) {
        countNum = parseInt(countMatch[1].replace(/,/g, ''), 10);
      }
      niches.push({
        name: name,
        href: link.href,
        count: countNum,
      });
    }
  });

  if (niches.length > 0) {
    try {
      GM_setValue('pf_cached_niches', JSON.stringify(niches));
    } catch (e) {}

    var wrapper = buildNicheRow(niches);

    // Clean up sidebar column and outer table completely
    if (!sidebarTd && outerNichesTable) {
      var candidateTd = outerNichesTable.closest('td');
      if (
        candidateTd &&
        !candidateTd.querySelector('#main') &&
        !candidateTd.contains(document.getElementById('main'))
      ) {
        sidebarTd = candidateTd;
      }
    }
    if (
      outerNichesTable &&
      !outerNichesTable.querySelector('#main') &&
      !outerNichesTable.contains(document.getElementById('main'))
    ) {
      var nextBr3 = outerNichesTable.nextElementSibling;
      if (nextBr3 && nextBr3.tagName === 'BR') nextBr3.remove();
      outerNichesTable.remove();
    }

    if (sidebarTd && !sidebarTd.querySelector('#main') && !sidebarTd.contains(document.getElementById('main'))) {
      if (!sidebarTd.querySelector('ul#facets')) {
        sidebarTd.innerHTML = '';
      }
      sidebarTd.style.setProperty('display', 'none', 'important');
      sidebarTd.style.setProperty('width', '0px', 'important');
      sidebarTd.style.setProperty('padding', '0px', 'important');
      sidebarTd.style.setProperty('margin', '0px', 'important');
    }

    // Insert wrapper cleanly above outer table
    var exppContainer = document.querySelector('td.expp-container');
    if (exppContainer) {
      var parentTable = exppContainer.closest('table');
      if (parentTable) {
        parentTable.parentNode.insertBefore(wrapper, parentTable);
      } else {
        exppContainer.insertBefore(wrapper, exppContainer.firstChild);
      }
    } else {
      var mainEl = document.getElementById('main') || document.querySelector('#main table');
      if (mainEl) {
        mainEl.parentNode.insertBefore(wrapper, mainEl);
      } else {
        document.body.insertBefore(wrapper, document.body.firstChild);
      }
    }
  }
}

function cleanFeaturedMembersDOM() {
  var memberTables = document.querySelectorAll('td[bgcolor="#ffffff"] > table[cellpadding="1"][cellspacing="0"]');
  memberTables.forEach(function (table) {
    if (table.getAttribute('data-pf-cleaned')) return;

    var rows = table.querySelectorAll('tbody > tr, tr');
    var cards = [];

    rows.forEach(function (row) {
      var cells = Array.from(row.children).filter(function (child) {
        return child.tagName === 'TD';
      });

      for (var i = 0; i < cells.length; i += 2) {
        var imgCell = cells[i];
        var dataCell = cells[i + 1];
        if (!imgCell) continue;

        var imgAnchor = imgCell.querySelector('a');
        var imgTag = imgCell.querySelector('img');
        var profileUrl = imgAnchor ? imgAnchor.getAttribute('href') : '';
        var imgSrc = imgTag ? imgTag.getAttribute('src') || '' : '';

        var username = '';
        var bioText = '';

        if (dataCell) {
          var userAnchor = dataCell.querySelector('a');
          if (userAnchor) {
            username = userAnchor.textContent.trim();
            if (!profileUrl) profileUrl = userAnchor.getAttribute('href') || '';
          }
          var fontTag = dataCell.querySelector('font');
          var bioSource = fontTag || dataCell;
          var bioClone = bioSource.cloneNode(true);
          var insideLinks = bioClone.querySelectorAll('a');
          insideLinks.forEach(function (l) {
            l.remove();
          });
          bioText = (bioClone.textContent || '')
            .replace(/[\r\n\t]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        }

        if (imgSrc) {
          var card = createTile(profileUrl || '#', imgSrc, username || 'Member', bioText);
          cards.push(card);
        }
      }
    });

    if (cards.length > 0) {
      table.setAttribute('data-pf-cleaned', 'true');
      var grid = document.createElement('div');
      grid.className = 'ife-grid';
      cards.forEach(function (c) {
        grid.appendChild(c);
      });
      table.parentNode.replaceChild(grid, table);
    }
  });
}

function cleanMemberInterestsDOM() {
  var h2s = document.querySelectorAll('h2');
  var targetH2 = null;
  h2s.forEach(function (h2) {
    if ((h2.textContent || '').toLowerCase().includes('search members by their interests')) {
      targetH2 = h2;
    }
  });

  if (!targetH2 || targetH2.getAttribute('data-pf-cleaned') === 'true') return;
  targetH2.setAttribute('data-pf-cleaned', 'true');

  var parent = targetH2.parentNode;
  if (!parent) return;

  var nodesToCollect = [];
  var links = [];
  var node = targetH2.nextSibling;

  while (node) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      if (node.tagName === 'H2' || node.tagName === 'TABLE' || node.tagName === 'CENTER') {
        break;
      }
      if (node.tagName === 'A' && node.href && node.href.includes('interest=')) {
        var rawText = (node.textContent || '').trim();
        if (rawText.length > 0) {
          links.push({
            text: rawText,
            href: node.href,
          });
        }
      }
    }
    nodesToCollect.push(node);
    node = node.nextSibling;
  }

  if (links.length > 0) {
    var grid = document.createElement('div');
    grid.className = 'ife-chip-wrap';

    links.forEach(function (item) {
      var btn = document.createElement('a');
      btn.className = 'ife-chip';
      btn.href = item.href;
      btn.textContent = item.text;
      grid.appendChild(btn);
    });

    nodesToCollect.forEach(function (n) {
      if (n.parentNode) {
        n.parentNode.removeChild(n);
      }
    });

    targetH2.insertAdjacentElement('afterend', grid);
  }
}

/* =========================================================
   #28 JS: cleanVideoDOM() — #10 R2-R3 (also Profile Videos)
   URL: https://www.imagefap.com/video.php?vid={vid}
   ========================================================= */
