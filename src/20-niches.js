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

function createNichePill(niche) {
  var pill = document.createElement('a');
  pill.className = 'pf-niche-pill';
  pill.href = niche.href;

  var nameSpan = document.createElement('span');
  nameSpan.className = 'pf-niche-name';
  nameSpan.textContent = niche.name;
  pill.appendChild(nameSpan);

  if (niche.count > 0) {
    var countSpan = document.createElement('span');
    countSpan.className = 'pf-niche-count';
    countSpan.textContent = formatCount(niche.count);
    pill.appendChild(countSpan);
  }
  return pill;
}

// Setup NICHES tab replacing Live Sex with frosted glass hover dropdown
function setupNichesNavbarTab(nichesList) {
  if (!nichesList || !nichesList.length) {
    try {
      var cached = JSON.parse(GM_getValue('pf_cached_niches', '[]'));
      if (cached && cached.length) nichesList = cached;
    } catch (e) {}
  }
  if (!nichesList || !nichesList.length) return;

  var allNavLinks = document.querySelectorAll('table.no-popunder td.mnu0 a');
  var targetTab = null;
  allNavLinks.forEach(function (a) {
    var txt = (a.textContent || '').toLowerCase();
    var href = a.getAttribute('href') || '';
    if (txt.includes('live sex') || href.includes('/goto/323') || txt.includes('niches')) {
      targetTab = a;
    }
  });

  if (!targetTab) return;
  var parentTd = targetTab.closest('td');
  if (!parentTd) return;

  targetTab.innerHTML = '<b>NICHES</b>';
  targetTab.href = 'javascript:void(0);';
  targetTab.removeAttribute('target');
  targetTab.removeAttribute('rel');
  targetTab.removeAttribute('style');
  parentTd.classList.add('pf-niches-nav-item');

  var existingPanel = parentTd.querySelector('.pf-niches-dropdown-panel');
  if (existingPanel) existingPanel.remove();

  var dropdownPanel = document.createElement('div');
  dropdownPanel.className = 'pf-niches-dropdown-panel';

  var catalogGrid = document.createElement('div');
  catalogGrid.className = 'pf-niches-catalog-grid';

  var sortedNiches = nichesList.slice().sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });

  sortedNiches.forEach(function (n) {
    var p = createNichePill(n);
    catalogGrid.appendChild(p);
  });

  dropdownPanel.appendChild(catalogGrid);
  parentTd.appendChild(dropdownPanel);

  var hideTimer = null;
  parentTd.addEventListener('mouseenter', function () {
    if (hideTimer) clearTimeout(hideTimer);
    dropdownPanel.classList.add('open');
  });
  parentTd.addEventListener('mouseleave', function () {
    hideTimer = setTimeout(function () {
      dropdownPanel.classList.remove('open');
    }, 180);
  });
}

function buildNichesTicker(niches) {
  if (!niches || niches.length === 0) return null;

  var wrapper = document.createElement('div');
  wrapper.className = 'pf-niches-wrapper';

  // Kinetic Drag-to-Scrub Viewport with Autoplay
  var kineticViewport = document.createElement('div');
  kineticViewport.className = 'pf-kinetic-viewport';

  var kineticTrack = document.createElement('div');
  kineticTrack.className = 'pf-kinetic-track';

  // Duplicate list for infinite seamless wrap
  var duplicatedNiches = niches.concat(niches);
  var pillElements = [];

  duplicatedNiches.forEach(function (n) {
    var pill = createNichePill(n);
    kineticTrack.appendChild(pill);
    pillElements.push(pill);
  });

  kineticViewport.appendChild(kineticTrack);
  wrapper.appendChild(kineticViewport);

  // Kinetic Drag Physics & Position State
  var isDown = false;
  var isDragging = false;
  var startX = 0;
  var startScrollLeft = 0;
  var lastX = 0;
  var lastTime = 0;
  var velocity = 0;
  var isInertia = false;
  var isHovered = false;
  var resumeTime = 0;
  var inertiaRaf = null;
  var currentScroll = 0;

  // Pointer Events for Dragging
  kineticViewport.addEventListener('pointerdown', function (e) {
    isDown = true;
    isDragging = false;
    startX = e.pageX;
    startScrollLeft = kineticViewport.scrollLeft;
    currentScroll = kineticViewport.scrollLeft;
    lastX = e.pageX;
    lastTime = performance.now();
    velocity = 0;
    if (inertiaRaf) cancelAnimationFrame(inertiaRaf);
    isInertia = false;
  });

  kineticViewport.addEventListener('pointermove', function (e) {
    if (!isDown) return;
    var now = performance.now();
    var dx = e.pageX - startX;

    if (!isDragging && Math.abs(dx) > 6) {
      isDragging = true;
      kineticViewport.classList.add('is-dragging');
      try {
        kineticViewport.setPointerCapture(e.pointerId);
      } catch (err) {}
    }

    if (!isDragging) return;

    var dt = now - lastTime;
    if (dt > 0) {
      velocity = (e.pageX - lastX) / dt;
    }
    lastX = e.pageX;
    lastTime = now;

    currentScroll = startScrollLeft - dx;
    kineticViewport.scrollLeft = currentScroll;

    // Wrap checks during drag
    var half = kineticTrack.scrollWidth / 2;
    if (half > 0) {
      if (currentScroll >= half) {
        currentScroll -= half;
        startScrollLeft -= half;
        kineticViewport.scrollLeft = currentScroll;
      } else if (currentScroll < 0) {
        currentScroll += half;
        startScrollLeft += half;
        kineticViewport.scrollLeft = currentScroll;
      }
    }
  });

  function endDrag(e) {
    if (!isDown) return;
    isDown = false;
    if (isDragging) {
      kineticViewport.classList.remove('is-dragging');
      try {
        kineticViewport.releasePointerCapture(e.pointerId);
      } catch (err) {}
      resumeTime = performance.now() + 1500;
      currentScroll = kineticViewport.scrollLeft;
      startInertia(velocity);
      setTimeout(function () {
        isDragging = false;
      }, 60);
    }
  }

  kineticViewport.addEventListener('pointerup', endDrag);
  kineticViewport.addEventListener('pointercancel', endDrag);

  // Suppress clicks ONLY during active drag release
  pillElements.forEach(function (p) {
    p.addEventListener('click', function (e) {
      if (isDragging) {
        e.preventDefault();
        e.stopPropagation();
      }
    });
  });

  // Hover detection
  kineticViewport.addEventListener('pointerenter', function () {
    isHovered = true;
  });
  kineticViewport.addEventListener('pointerleave', function () {
    isHovered = false;
    currentScroll = kineticViewport.scrollLeft;
  });

  // Horizontal wheel scrub
  kineticViewport.addEventListener(
    'wheel',
    function (e) {
      var delta = e.deltaX || e.deltaY;
      if (delta) {
        currentScroll = kineticViewport.scrollLeft + delta;
        kineticViewport.scrollLeft = currentScroll;
        resumeTime = performance.now() + 1500;
        var half = kineticTrack.scrollWidth / 2;
        if (half > 0) {
          if (currentScroll >= half) currentScroll -= half;
          else if (currentScroll < 0) currentScroll += half;
          kineticViewport.scrollLeft = currentScroll;
        }
      }
    },
    { passive: true },
  );

  // Momentum Inertia Function
  function startInertia(initialVelocity) {
    var v = initialVelocity * 14;
    if (Math.abs(v) < 0.5) return;
    isInertia = true;
    function stepInertia() {
      currentScroll -= v;
      var half = kineticTrack.scrollWidth / 2;
      if (half > 0) {
        if (currentScroll >= half) currentScroll -= half;
        else if (currentScroll < 0) currentScroll += half;
        kineticViewport.scrollLeft = currentScroll;
      }
      v *= 0.94;
      if (Math.abs(v) > 0.3 && !isDown) {
        inertiaRaf = requestAnimationFrame(stepInertia);
      } else {
        isInertia = false;
        currentScroll = kineticViewport.scrollLeft;
      }
    }
    inertiaRaf = requestAnimationFrame(stepInertia);
  }

  // 60FPS Ambient Autoplay Loop
  function autoplayLoop() {
    var now = performance.now();
    if (!isDown && !isInertia && !isHovered && now > resumeTime) {
      currentScroll += 0.65;
      var half = kineticTrack.scrollWidth / 2;
      if (half > 0) {
        if (currentScroll >= half) {
          currentScroll -= half;
        }
        kineticViewport.scrollLeft = currentScroll;
      }
    } else if (isDown || isInertia || isHovered) {
      currentScroll = kineticViewport.scrollLeft;
    }
    requestAnimationFrame(autoplayLoop);
  }
  requestAnimationFrame(autoplayLoop);

  return wrapper;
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
    // If on a page without niches table, still initialize navbar dropdown from cache
    var cachedNiches = [];
    try {
      var raw = GM_getValue('pf_cached_niches', '');
      if (raw) cachedNiches = JSON.parse(raw);
    } catch (e) {}
    if (cachedNiches && cachedNiches.length > 0) {
      setupNichesNavbarTab(cachedNiches);
    } else {
      setupNichesNavbarTab();
    }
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

    // Setup the NICHES tab in the navbar with the frosted dropdown
    setupNichesNavbarTab(niches);

    var wrapper = buildNichesTicker(niches);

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
          var card = document.createElement('div');
          card.className = 'pf-member-card';

          var imgWrap = document.createElement('a');
          imgWrap.className = 'pf-member-card-img-wrap';
          imgWrap.href = profileUrl || '#';

          var cardImg = document.createElement('img');
          cardImg.src = imgSrc;
          cardImg.alt = username || 'Member';
          cardImg.loading = 'lazy';
          imgWrap.appendChild(cardImg);
          card.appendChild(imgWrap);

          var overlay = document.createElement('div');
          overlay.className = 'pf-member-overlay';

          if (username) {
            var nameLink = document.createElement('a');
            nameLink.className = 'pf-member-name';
            nameLink.href = profileUrl || '#';
            nameLink.textContent = username;
            overlay.appendChild(nameLink);
          }

          if (bioText) {
            var bioDiv = document.createElement('div');
            bioDiv.className = 'pf-member-bio';
            bioDiv.textContent = bioText;
            overlay.appendChild(bioDiv);
          }

          card.appendChild(overlay);
          cards.push(card);
        }
      }
    });

    if (cards.length > 0) {
      table.setAttribute('data-pf-cleaned', 'true');
      var grid = document.createElement('div');
      grid.className = 'pf-featured-members-grid';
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
    grid.className = 'pf-member-interests-grid';

    links.forEach(function (item) {
      var btn = document.createElement('a');
      btn.className = 'pf-interest-item';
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
