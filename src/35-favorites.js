function buildProfileSubnav(activeTabOverride) {
  var blkHeader = document.querySelector('div.blk_header');
  var blkHeaderHdr = document.querySelector('div.blk_header_hdr');

  // Guard against duplicate creation
  var existingNav = document.querySelector('.ife-pages[data-pf-nav-built="true"]');
  if (existingNav) return existingNav;

  // 1. Extract subnavigation links from legacy tables
  var subnavLinks = [];
  var allSubnavAs = Array.from(
    document.querySelectorAll('div.blk_header a, table.blk_header a, div.blk_profile_hdr a, table.blk_profile_hdr a'),
  );

  if (allSubnavAs.length === 0) {
    allSubnavAs = Array.from(document.querySelectorAll('#menubar td.mnu0 a, #menubar a'));
  }

  if (allSubnavAs.length > 0) {
    allSubnavAs.forEach(function (a) {
      var txt = (a.textContent || '').replace(/[<>]/g, '').trim();
      if (!txt || txt === '|') return;
      var isCurrent =
        (activeTabOverride && txt.toLowerCase() === activeTabOverride.toLowerCase()) ||
        !a.hasAttribute('href') ||
        a.getAttribute('href') === '#' ||
        a.classList.contains('active') ||
        a.querySelector('u') !== null;
      if (
        !subnavLinks.some(function (x) {
          return x.text.toLowerCase() === txt.toLowerCase();
        })
      ) {
        subnavLinks.push({
          text: txt,
          href: a.getAttribute('href') || '#',
          isActive: isCurrent,
        });
      }
    });
  }

  if (subnavLinks.length === 0) return null;

  // 2. Build the tabs
  var subnavRow = createPageLinks(subnavLinks.map(function (link) { return { text: link.text, href: link.href, isCurrent: link.isActive }; }));
  subnavRow.setAttribute('data-pf-nav-built', 'true');

  // 3. Place exactly where div.blk_header was located and hide old tables
  if (blkHeader && blkHeader.parentNode) {
    blkHeader.parentNode.insertBefore(subnavRow, blkHeader);
    blkHeader.style.setProperty('display', 'none', 'important');
    if (blkHeaderHdr) {
      blkHeaderHdr.style.setProperty('display', 'none', 'important');
    }
  } else if (blkHeaderHdr && blkHeaderHdr.parentNode) {
    blkHeaderHdr.parentNode.insertBefore(subnavRow, blkHeaderHdr);
    blkHeaderHdr.style.setProperty('display', 'none', 'important');
  }

  return subnavRow;
}

function createProfileGalleryWrapper(activeTabName, extraClass) {
  // Extract User Profile Title Header
  var blkHeaderHdr = document.querySelector('div.blk_header_hdr, table.blk_header_hdr, div.blk_profile_hdr');
  var headerTitle = '';
  if (blkHeaderHdr) {
    var bEl = blkHeaderHdr.querySelector('td b, b');
    if (bEl) headerTitle = bEl.textContent.trim();
  }
  if (!headerTitle) {
    var menubarTitle = document.querySelector('#menubar font, #menubar b');
    if (menubarTitle) {
      headerTitle = menubarTitle.textContent.trim();
    }
  }
  if (!headerTitle) {
    var userParam = new URLSearchParams(window.location.search).get('user') || '';
    headerTitle = userParam ? userParam + "'s profile" : 'User Profile';
  }

  var userHead = document.createElement('div');
  userHead.className = 'pf-profile-userhead';
  var userH2 = document.createElement('h2');
  userH2.className = 'pf-profile-uh';
  userH2.textContent = headerTitle;
  userHead.appendChild(userH2);

  // Build Subnav Row with active tab
  var subnavRow = buildProfileSubnav(activeTabName);

  // Unified Gallery Container
  var galleryWrapper = document.createElement('div');
  galleryWrapper.id = 'gallery';
  if (extraClass) galleryWrapper.className = extraClass;

  galleryWrapper.appendChild(userHead);
  if (subnavRow) galleryWrapper.appendChild(subnavRow);

  return {
    wrapper: galleryWrapper,
    userHead: userHead,
    subnavRow: subnavRow,
    mount: function (mainEl) {
      var targetMain = mainEl || document.getElementById('main') || document.body;
      var centerEl = targetMain.querySelector('center');
      if (centerEl && centerEl.parentNode === targetMain) {
        targetMain.insertBefore(galleryWrapper, centerEl);
        centerEl.style.setProperty('display', 'none', 'important');
      } else {
        targetMain.prepend(galleryWrapper);
      }
    },
  };
}

function buildProfileFolderSidebar(overviewLink, foldersList, sectionTitle, showEmptyFolderListAction) {
  var sidebar = document.createElement('div');
  sidebar.className = 'pf-fav-sidebar';

  var sTitle = document.createElement('div');
  sTitle.className = 'pf-fav-sidebar-title';
  sTitle.innerHTML =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg><span>' +
    (sectionTitle || 'Favorite') +
    ' Folders</span>';
  sidebar.appendChild(sTitle);

  var folderList = document.createElement('div');
  folderList.className = 'pf-fav-folder-list';

  // Overview row
  if (overviewLink) {
    var ovBlock = document.createElement('div');
    ovBlock.className = 'pf-fav-folder-block';
    var ovRow = document.createElement('div');
    ovRow.className = 'pf-fav-folder-row' + (overviewLink.isActive ? ' pf-folder-active' : '');
    ovRow.innerHTML =
      '<a class="pf-fav-folder-link" href="' +
      overviewLink.href +
      '"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><span>' +
      overviewLink.name +
      '</span></a>' +
      (foldersList && foldersList.length > 0 ?
        '<span class="pf-fav-folder-count">' + foldersList.length + '</span>'
      : '');
    ovBlock.appendChild(ovRow);
    folderList.appendChild(ovBlock);
  }

  // Folder accordion items
  if (foldersList && foldersList.length > 0) {
    foldersList.forEach(function (f) {
      var fBlock = document.createElement('div');
      fBlock.className = 'pf-fav-folder-block';

      var fRow = document.createElement('div');
      fRow.className = 'pf-fav-folder-row' + (f.isActive ? ' pf-folder-active' : '');

      var isOpen = f.isActive; // Only auto-open if active on load

      var toggleBtn = document.createElement('button');
      toggleBtn.className = 'pf-fav-folder-toggle' + (isOpen ? ' is-open' : '');
      toggleBtn.setAttribute('type', 'button');
      toggleBtn.setAttribute('title', 'Toggle folder');
      toggleBtn.innerHTML =
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>';

      var fLinkEl = document.createElement('a');
      fLinkEl.className = 'pf-fav-folder-link';
      fLinkEl.href = f.href;
      fLinkEl.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg><span>' +
        f.name +
        '</span>';

      var countBadge = document.createElement('span');
      countBadge.className = 'pf-fav-folder-count';
      countBadge.textContent = f.childGalleries && f.childGalleries.length > 0 ? f.childGalleries.length : '';

      fRow.appendChild(toggleBtn);
      fRow.appendChild(fLinkEl);
      fRow.appendChild(countBadge);
      fBlock.appendChild(fRow);

      // Sublist of Child Galleries
      var sublist = document.createElement('div');
      sublist.className = 'pf-fav-sublist' + (isOpen ? ' is-open' : '');

      function extractGalleries(containerEl) {
        if (!containerEl) return [];
        var gLinks = Array.from(
          containerEl.querySelectorAll('a.blk_galleries, a[href*="gallery.php?gid="], a[href*="/gallery/"]'),
        );
        var items = [];
        gLinks.forEach(function (gl) {
          var gTitle = gl.textContent.trim();
          var gHref = gl.getAttribute('href') || '#';
          if (
            gTitle &&
            !gTitle.toLowerCase().includes('view list of pics') &&
            !items.some(function (x) {
              return x.href === gHref;
            })
          ) {
            items.push({ title: gTitle, href: gHref });
          }
        });
        return items;
      }

      function extractEmptyFolderListHref(containerEl) {
        if (!containerEl) return '';
        var listLink = Array.from(containerEl.querySelectorAll('a')).find(function (link) {
          return /view\s+list\s+of\s+pics/i.test((link.textContent || '').replace(/\s+/g, ' ').trim());
        });
        return listLink ? (listLink.getAttribute('href') || '') : '';
      }

      function renderSublistItems(items, emptyFolderListHref) {
        sublist.innerHTML = '';
        if (items && items.length > 0) {
          items.forEach(function (cg) {
            var subItem = document.createElement('a');
            subItem.className = 'pf-fav-subitem';
            subItem.href = cg.href;
            subItem.innerHTML =
              '<span class="pf-fav-subitem-icon"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></span><span>' +
              cg.title +
              '</span>';
            sublist.appendChild(subItem);
          });
          countBadge.textContent = items.length;
        } else if (showEmptyFolderListAction && emptyFolderListHref) {
          var emptyFolderAction = document.createElement('a');
          emptyFolderAction.className = 'pf-fav-subitem pf-fav-empty-folder-action';
          emptyFolderAction.href = emptyFolderListHref;
          emptyFolderAction.innerHTML =
            '<span class="pf-fav-subitem-icon"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><path d="M8 12h8"/><path d="m13 8 4 4-4 4"/></svg></span><span>View list of pics</span>';
          sublist.appendChild(emptyFolderAction);
          countBadge.textContent = '';
        } else {
          var emptyNote = document.createElement('div');
          emptyNote.className = 'pf-fav-subitem pf-fav-subitem-empty';
          emptyNote.style.cssText =
            'padding-left: 28px !important; font-style: italic; opacity: 0.65; color: var(--if-text-main); font-size: 12px; pointer-events: none;';
          emptyNote.textContent = 'Empty';
          sublist.appendChild(emptyNote);
          countBadge.textContent = '';
        }
      }

      function updateSublistUI() {
        sublist.innerHTML = '';
        if (!sublist.classList.contains('is-open')) return;

        var subDiv =
          document.getElementById('ug_' + f.folderId) || (f.rawTd ? f.rawTd.querySelector('#ug_' + f.folderId) : null);
        var existingItems = extractGalleries(subDiv);
        var emptyFolderListHref = f.emptyFolderListHref || extractEmptyFolderListHref(subDiv);
        if (existingItems.length > 0) {
          f.childGalleries = existingItems;
          renderSublistItems(existingItems);
          return;
        }

        if (f.childGalleries && f.childGalleries.length > 0) {
          renderSublistItems(f.childGalleries);
          return;
        }

        if (showEmptyFolderListAction && emptyFolderListHref) {
          renderSublistItems([], emptyFolderListHref);
          return;
        }

        // Show loading indicator
        var loadingEl = document.createElement('div');
        loadingEl.className = 'pf-fav-subitem';
        loadingEl.style.cssText = 'padding-left: 28px !important; pointer-events: none; width: 70%;';
        var favLoaderBar = document.createElement('div');
        favLoaderBar.className = 'pf-loader-bar-inline';
        loadingEl.appendChild(favLoaderBar);
        sublist.appendChild(loadingEl);
        var topBarFav = document.querySelector('.pf-loader-skeleton');
        if (topBarFav) {
          topBarFav.classList.add('active');
          topBarFav.classList.add('visible');
        }

        // Trigger native toggle
        var nativeToggleA =
          (f.rawTd ? f.rawTd.querySelector('a[onclick*="toggle"]') : null) ||
          document.querySelector('a[onclick*="' + f.folderId + '"]') ||
          (document.getElementById('img_' + f.folderId) ?
            document.getElementById('img_' + f.folderId).closest('a')
          : null);

        if (nativeToggleA) {
          try {
            nativeToggleA.click();
          } catch (err) {}
        } else {
          var ugal = (typeof unsafeWindow !== 'undefined' && unsafeWindow.ugallery) || window.ugallery;
          if (ugal && typeof ugal.toggle === 'function') {
            try {
              ugal.toggle(f.folderId);
            } catch (err) {}
          }
        }

        // Poll native div for arrival of child gallery links
        var checkCount = 0;
        var maxChecks = 40; // 4.0s
        var pollTimer = setInterval(function () {
          checkCount++;
          var liveDiv =
            document.getElementById('ug_' + f.folderId) ||
            (f.rawTd ? f.rawTd.querySelector('#ug_' + f.folderId) : null);
          var items = extractGalleries(liveDiv);

          if (items.length > 0) {
            clearInterval(pollTimer);
            var tbFav = document.querySelector('.pf-loader-skeleton');
            if (tbFav) {
              tbFav.classList.remove('active');
              tbFav.classList.remove('visible');
            }
            f.childGalleries = items;
            renderSublistItems(items);
            return;
          }

          var hasEmptyWord = liveDiv && liveDiv.textContent.toLowerCase().includes('empty');

          if (hasEmptyWord || checkCount >= maxChecks) {
            clearInterval(pollTimer);
            var tbFav2 = document.querySelector('.pf-loader-skeleton');
            if (tbFav2) {
              tbFav2.classList.remove('active');
              tbFav2.classList.remove('visible');
            }
            renderSublistItems([], f.emptyFolderListHref || extractEmptyFolderListHref(liveDiv));
          }
        }, 100);
      }

      if (isOpen) {
        updateSublistUI();
      }

      fBlock.appendChild(sublist);

      function handleToggle(e) {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        var willOpen = !sublist.classList.contains('is-open');
        sublist.classList.toggle('is-open', willOpen);
        toggleBtn.classList.toggle('is-open', willOpen);

        if (willOpen) {
          updateSublistUI();
        }
      }

      toggleBtn.addEventListener('click', handleToggle);

      fRow.addEventListener('click', function (e) {
        if (e.target === fLinkEl || fLinkEl.contains(e.target)) return;
        handleToggle(e);
      });

      folderList.appendChild(fBlock);
    });
  }

  sidebar.appendChild(folderList);
  return sidebar;
}

function extractPaginationNav(container) {
  if (!container) return null;

  var pageLinks = Array.from(container.querySelectorAll('a[href*="page="]'));
  if (pageLinks.length === 0) return null;

  // Legacy Favorites pagination nests page links in a <font> inside the cell.
  var parentSpan = pageLinks[0].closest('span, font') || pageLinks[0].closest('td');
  if (!parentSpan) return null;

  var pagNav = document.createElement('div');
  pagNav.className = 'pf-comments-pagination';

  Array.from(parentSpan.childNodes).forEach(function (node) {
    var text = (node.textContent || '').trim().replace(/::/g, '').trim();
    if (!text || text === '|' || text === '&nbsp;') return;

    if (node.nodeType === 1 && node.tagName === 'A' && (node.getAttribute('href') || '').includes('page=')) {
      var aBtn = document.createElement('a');
      aBtn.className = 'pf-pagination-btn';
      aBtn.href = node.getAttribute('href');
      aBtn.textContent = text;
      pagNav.appendChild(aBtn);
    } else if (node.nodeType === 1 && (node.tagName === 'B' || node.tagName === 'FONT' || node.tagName === 'SPAN')) {
      if (/^(\d+|prev|next)$/i.test(text)) {
        var spanActive = document.createElement('span');
        spanActive.className = 'pf-pagination-btn pf-page-active';
        spanActive.textContent = text;
        pagNav.appendChild(spanActive);
      }
    } else if (node.nodeType === 3) {
      if (/^(prev|next)$/i.test(text)) {
        var spanDisabled = document.createElement('span');
        spanDisabled.className = 'pf-pagination-btn';
        spanDisabled.style.opacity = '0.5';
        spanDisabled.textContent = text;
        pagNav.appendChild(spanDisabled);
      }
    }
  });

  return pagNav.children.length > 0 ? pagNav : null;
}

/* =========================================================
   #43 ✅ RESOLVED: Compound selectors (.pf-fav.pf-organizer)
   URL: https://www.imagefap.com/organizer/{galleryID}/{username}
   ========================================================= */
function cleanOrganizerPageDOM() {
  var path = window.location.pathname.toLowerCase();

  // Guard: Never execute on gallery photo view pages
  if (
    path.includes('/pictures/') ||
    path.includes('/gallery/') ||
    path.includes('grandchild.fav.html') ||
    path.includes('picture.gallery.html') ||
    (path.includes('gallery.php') && !path.includes('usergallery.php')) ||
    (path.includes('gallery.html') && !path.includes('profile.gallery'))
  ) {
    return;
  }

  var isFav =
    path.includes('showfavorites.php') ||
    path.includes('fav.page.html') ||
    path.includes('usergallery.php') ||
    path.includes('profile.gallery.html') ||
    path.includes('profile.gallery') ||
    path.includes('profile.favorite') ||
    path.includes('/organizer/') ||
    path.startsWith('/organizer') ||
    path.includes('organizer') ||
    /\/profile\/[^\/]+\/galleries/i.test(path) ||
    /\/profile\/[^\/]+\/favorites/i.test(path) ||
    path.endsWith('/galleries') ||
    path.endsWith('/favorites');
  if (!isFav) return;

  var isUserGallery =
    path.includes('usergallery.php') ||
    path.includes('profile.gallery.html') ||
    path.includes('profile.gallery') ||
    path.includes('/organizer/') ||
    path.startsWith('/organizer') ||
    path.includes('organizer') ||
    /\/profile\/[^\/]+\/galleries/i.test(path) ||
    path.endsWith('/galleries');
  var sectionTitle = isUserGallery ? 'Galleries' : 'Favorites';
  var mainEl = document.getElementById('main') || document.body;

  var exppContainer = document.querySelector(
    'center.expp-container, .expp-container, center:has(table.blk_galleries):not(:has(.blk_header_hdr)):not(:has(.blk_header)), center:has(table.blk_favorites):not(:has(.blk_header_hdr)):not(:has(.blk_header)), table.blk_galleries, table.blk_favorites',
  );
  if (!exppContainer) return;

  var centerParent = exppContainer.closest(
    'center:not(:has(.blk_header_hdr)):not(:has(.blk_header)):not(:has(div.blk_header))',
  );
  if (centerParent) exppContainer = centerParent;

  if (exppContainer.getAttribute('data-pf-fav-cleaned') === 'true') return;
  exppContainer.setAttribute('data-pf-fav-cleaned', 'true');
  document.body.classList.add('pf-favorites-active');

  // Collapse secondary empty <td> in parent table.mainouter
  var parentTd = exppContainer.closest('td');
  if (parentTd) {
    parentTd.style.width = '100%';
    var row = parentTd.closest('tr');
    if (row) {
      Array.from(row.children).forEach(function (td) {
        if (td !== parentTd) {
          td.style.display = 'none';
          td.style.width = '0px';
        }
      });
    }
  }

  var currentParams = new URLSearchParams(window.location.search);

  // EXTRACT MISSING FEATURES (Search, Sort, Stats)
  var rawSearchInput = document.querySelector('input[name="search"]');
  var rawSearchForm = rawSearchInput ? rawSearchInput.closest('form') : null;
  var rawSortLinks = Array.from(document.querySelectorAll('a[href*="sort="], a[href*="order="]'));
  var sortLinksData = [];
  rawSortLinks.forEach(function (sl) {
    var txt = sl.textContent.trim();
    if (
      txt &&
      !sortLinksData.some(function (s) {
        return s.name === txt;
      })
    ) {
      sortLinksData.push({
        name: txt,
        href: sl.getAttribute('href'),
        isActive:
          window.location.search.includes('sort=') &&
          window.location.search.includes(sl.getAttribute('href').split('sort=')[1].split('&')[0]),
      });
    }
  });

  // Extract Profile Stats (if any)
  var profileStatsHtml = '';
  var statsTd = document.querySelector('td.blk_profile_hdr, div.blk_profile_hdr');
  if (statsTd) {
    var statsText = statsTd.textContent || '';
    var viewsMatch = statsText.match(/(Total Profile Views:\s*\d+)/i);
    var sinceMatch = statsText.match(/(Member since:\s*[^\n]+)/i);
    if (viewsMatch) profileStatsHtml += '<span class="pf-fav-meta-badge badge-size">' + viewsMatch[1] + '</span>';
    if (sinceMatch) profileStatsHtml += '<span class="pf-fav-meta-badge badge-date">' + sinceMatch[1] + '</span>';
  }

  var organizerMatch = path.match(/\/organizer\/(\d+)/i);
  var currentFolderId = currentParams.get('folderid') || (organizerMatch ? organizerMatch[1] : null);
  var isOverviewMode =
    (!currentFolderId || currentFolderId === '0') && !path.includes('/organizer/') && !path.includes('organizer');

  var userId =
    currentParams.get('userid') ||
    (document.getElementById('userid_input') ? document.getElementById('userid_input').value : '') ||
    (document.querySelector('input[name="userid"]') ? document.querySelector('input[name="userid"]').value : '');
  if (!userId) {
    var anyUidLink = document.querySelector('a[href*="userid="]');
    if (anyUidLink) {
      var mUid = (anyUidLink.getAttribute('href') || '').match(/userid=(\d+)/i);
      if (mUid) userId = mUid[1];
    }
  }

  // 1. EXTRACT SIDEBAR ACCORDION TREE (GrandParent, Parent Folders & Child Galleries)
  var overviewLink = {
    name: 'Overview (All)',
    href:
      window.location.pathname +
      (currentParams.get('user') ? '?user=' + currentParams.get('user')
      : currentParams.get('userid') ? '?userid=' + currentParams.get('userid')
      : ''),
    isActive: isOverviewMode,
  };

  var foldersList = [];
  var navTds = Array.from(
    exppContainer.querySelectorAll(
      'td.blk_favorites:has(> a[onclick*="ugallery.toggle"]), td.blk_galleries:has(> a[onclick*="ugallery.toggle"])',
    ),
  );

  navTds.forEach(function (td) {
    var fLink = td.querySelector('a[href*="folderid="], a[href*="/organizer/"]');
    if (!fLink) return;

    var fHref = fLink.getAttribute('href') || '#';
    var fName = fLink.textContent.trim();
    if (!fName || fName.length === 0 || /^\d+$/.test(fName)) return; // skip bare pagination digits

    var folderIdMatch =
      fHref.match(/folderid=(-?\d+)/i) ||
      fHref.match(/\/organizer\/(\d+)/i) ||
      (td.innerHTML || '').match(/toggle\((-?\d+)\)/i);
    var folderId = folderIdMatch ? folderIdMatch[1] : '';

    var isCurrent =
      !isOverviewMode && currentFolderId ?
        folderId === currentFolderId ||
        fHref.includes('folderid=' + currentFolderId) ||
        fHref.includes('/organizer/' + currentFolderId)
      : false;

    // Find child galleries for this folder (from inside div#ug_[id] or next siblings)
    var childGalleries = [];
    var subDiv = folderId ? td.querySelector('#ug_' + folderId) : td.querySelector('div[id^="ug_"]');
    if (subDiv) {
      var gLinks = Array.from(
        subDiv.querySelectorAll('a.blk_galleries, a[href*="gallery.php?gid="], a[href*="/gallery/"]'),
      );
      gLinks.forEach(function (gl) {
        var gTitle = gl.textContent.trim();
        var gHref = gl.getAttribute('href') || '#';
        if (
          gTitle &&
          !gTitle.toLowerCase().includes('view list of pics') &&
          !childGalleries.some(function (x) {
            return x.href === gHref;
          })
        ) {
          childGalleries.push({
            title: gTitle,
            href: gHref,
          });
        }
      });
    }

    if (
      !foldersList.some(function (x) {
        return x.folderId === folderId && x.name === fName;
      })
    ) {
      foldersList.push({
        folderId: folderId,
        name: fName,
        href: fHref,
        isActive: isCurrent,
        childGalleries: childGalleries,
        rawTd: td,
      });
    }
  });

  // 2. EXTRACT RIGHT PANE DATA (Overview Folder Cards OR Folder Gallery Rows)
  var overviewCards = [];
  var albumTables = Array.from(
    exppContainer.querySelectorAll(
      'table.blk_favorites table, td.blk_favorites table[width="350"], table.blk_galleries table, td.blk_galleries table[width="350"], table[width="350"], td.blk_galleries:has(img):has(a), td.blk_favorites:has(img):has(a)',
    ),
  );
  albumTables.forEach(function (tbl) {
    if (
      tbl.tagName.toLowerCase() === 'table' &&
      (tbl.getAttribute('width') === '100%' || tbl.style.width === '100%' || tbl.querySelector('table'))
    )
      return;
    if (tbl.tagName.toLowerCase() === 'td') {
      var hasArrow = tbl.querySelector('img[src*="arrow"]');
      var hasRealImg = tbl.querySelector(
        'img[original], img._lazy, img[src*="thumb"], img[src*="mini"], img[src*="images"], img[data-src]',
      );
      if (hasArrow && !hasRealImg) return;
    }
    var titleLink = tbl.querySelector(
      'a.blk_galleries[style*="font-size: 16px"], a.blk_galleries:not(:has(img)), a[href*="folderid="], a[href*="/organizer/"]',
    );
    var imgLink = tbl.querySelector('a.blk_galleries:has(img), a:has(img)');
    var imgEl = tbl.querySelector(
      'img[original], img._lazy, img[src*="thumb"], img[src*="mini"], img[src*="images"], img[data-src], img[data-original], img[data-echo]',
    );

    var title = titleLink ? titleLink.textContent.trim() : '';
    var href =
      titleLink ? titleLink.getAttribute('href')
      : imgLink ? imgLink.getAttribute('href')
      : '#';
    var imgSrc = '';
    if (imgEl) {
      imgSrc =
        imgEl.getAttribute('original') ||
        imgEl.getAttribute('data-src') ||
        imgEl.getAttribute('data-original') ||
        imgEl.getAttribute('data-echo') ||
        imgEl.getAttribute('src') ||
        imgEl.src ||
        '';
      if (imgSrc && imgSrc.startsWith('/')) {
        imgSrc = 'https://www.imagefap.com' + imgSrc;
      }
    }
    if (!imgSrc || imgSrc.includes('z.gif') || imgSrc.includes('arrow') || imgSrc.includes('folder')) {
      imgSrc = ifFallBackImage;
    }

    if (title && href) {
      var existingCard = overviewCards.find(function (x) {
        return x.href === href && x.title === title;
      });

      if (!existingCard) {
        overviewCards.push({
          title: title,
          href: href,
          imgSrc: imgSrc,
        });
      } else {
        if (imgSrc && imgSrc !== ifFallBackImage && existingCard.imgSrc === ifFallBackImage) {
          existingCard.imgSrc = imgSrc;
        }
      }
    }
  });

  // Extract Gallery Rows across multiple table rows (Title Row + Thumbnail Row pairing)
  var folderGalleries = [];
  var allTrs = Array.from(
    exppContainer.querySelectorAll(
      'table.blk_favorites tr, td.blk_favorites table tr, table.blk_galleries tr, td.blk_galleries table tr, table tr',
    ),
  );

  for (var i = 0; i < allTrs.length; i++) {
    var tr = allTrs[i];
    var gLink = tr.querySelector(
      'a.blk_galleries[href*="gallery.php?gid="], a[href*="gallery.php?gid="], a[href*="/gallery/"]',
    );
    if (!gLink) continue;

    var gTitle = gLink.textContent.trim();
    var gHref = gLink.getAttribute('href') || '#';
    if (!gTitle || gTitle.toLowerCase().includes('overview') || gTitle.toLowerCase().includes('view list of pics'))
      continue;

    // Metadata
    var trText = tr.textContent || '';
    var countMatch = trText.match(/(\d+)\s*(?:images|pics)?/i);
    var count = countMatch ? countMatch[1] : '';
    var sizeMatch = trText.match(/\b(Small|Large|Medium)\b/i);
    var size = sizeMatch ? sizeMatch[1] : '';
    var dateMatch = trText.match(/\b(\d{1,2}:\d{2}(?::\d{2})?|\d{4}-\d{2}-\d{2})\b/);
    var date = dateMatch ? dateMatch[1] : '';

    // Extract Rating Star if present
    var ratingImg = tr.querySelector('img[src*="ratingstar"]');
    var ratingScore = '';
    if (ratingImg) {
      var rSrc = ratingImg.getAttribute('src') || '';
      var rMatch = rSrc.match(/ratingstar(\d+)/i);
      if (rMatch) {
        var rVal = parseInt(rMatch[1], 10);
        ratingScore = (rVal / 10).toFixed(1);
      }
    }

    // Find thumbnails: check current row AND subsequent rows before next title
    var thumbs = [];
    var imgEls = Array.from(
      tr.querySelectorAll(
        'img[original], img._lazy, img[src*="thumb"], img[src*="mini"], img[src*="images/"], img[data-src], img[data-original], img[data-echo]',
      ),
    );

    if (imgEls.length < 2 && i + 1 < allTrs.length) {
      for (var j = i + 1; j < Math.min(i + 4, allTrs.length); j++) {
        var nextTr = allTrs[j];
        if (
          nextTr.querySelector(
            'a.blk_galleries[href*="gallery.php?gid="], a[href*="gallery.php?gid="], a[href*="/gallery/"]',
          )
        ) {
          break;
        }
        var nextImgs = Array.from(
          nextTr.querySelectorAll(
            'img[original], img._lazy, img[src*="thumb"], img[src*="mini"], img[src*="images/"], img[data-src], img[data-original], img[data-echo]',
          ),
        );
        if (nextImgs.length > 0) {
          imgEls = imgEls.concat(nextImgs);
          break;
        }
      }
    }

    imgEls.forEach(function (img) {
      var s =
        img.getAttribute('data-src') ||
        img.getAttribute('data-original') ||
        img.getAttribute('data-echo') ||
        img.getAttribute('src') ||
        img.src ||
        '';
      if (
        s &&
        !s.includes('icon_') &&
        !s.includes('arrow_') &&
        !s.includes('z.gif') &&
        !s.includes('ratingstar') &&
        !thumbs.includes(s)
      ) {
        if (s.startsWith('/')) s = 'https://www.imagefap.com' + s;
        thumbs.push(s);
      }
    });

    if (
      !folderGalleries.some(function (x) {
        return x.href === gHref && x.title === gTitle;
      })
    ) {
      folderGalleries.push({
        title: gTitle,
        href: gHref,
        thumbs: thumbs,
        count: count,
        size: size,
        date: date,
        rating: ratingScore,
      });
    }
  }

  // Active folder object if in folder mode
  var activeFolder =
    foldersList.find(function (f) {
      return f.isActive;
    }) || (foldersList.length > 0 && !isOverviewMode ? foldersList[0] : null);

  // Fallback to childGalleries from sidebar tree if no table rows were detected
  if (
    !isOverviewMode &&
    folderGalleries.length === 0 &&
    activeFolder &&
    activeFolder.childGalleries &&
    activeFolder.childGalleries.length > 0
  ) {
    activeFolder.childGalleries.forEach(function (cg) {
      folderGalleries.push({
        title: cg.title,
        href: cg.href,
        thumbs: [],
        count: '',
        size: '',
        date: '',
        rating: '',
      });
    });
  }

  // Extract Top Folder Hero Cover Image & Description
  var topFolderHero = null;
  if (!isOverviewMode && activeFolder) {
    var heroImgSrc = '';
    var heroDesc = '';
    var heroImgEl = exppContainer.querySelector(
      'td.blk_favorites > table img[original], td.blk_favorites > table img._lazy, td.blk_favorites > table img[src*="thumb"], td.blk_favorites > table img[src*="images/"], td.blk_favorites > table img[data-src], td.blk_favorites > table img[data-original], td.blk_favorites > table img[data-echo], td.blk_galleries > table img[original], td.blk_galleries > table img._lazy, td.blk_galleries > table img[src*="thumb"], td.blk_galleries > table img[src*="images/"], td.blk_galleries > table img[data-src], td.blk_galleries > table img[data-original], td.blk_galleries > table img[data-echo], td.blk_galleries img[align="left"], td.blk_favorites img[align="left"]',
    );
    if (heroImgEl) {
      heroImgSrc =
        heroImgEl.getAttribute('data-src') ||
        heroImgEl.getAttribute('data-original') ||
        heroImgEl.getAttribute('data-echo') ||
        heroImgEl.getAttribute('src') ||
        heroImgEl.src ||
        '';
      if (heroImgSrc && heroImgSrc.startsWith('/')) {
        heroImgSrc = 'https://www.imagefap.com' + heroImgSrc;
      }
      var descTd = heroImgEl.closest('tr') ? heroImgEl.closest('tr').querySelector('td[valign="top"]') : null;
      if (descTd) heroDesc = descTd.textContent.trim();
    }
    if (!heroImgSrc && overviewCards.length > 0) {
      var matchedCard = overviewCards.find(function (c) {
        return (
          (activeFolder.folderId &&
            (c.href.includes('folderid=' + activeFolder.folderId) ||
              c.href.includes('/organizer/' + activeFolder.folderId))) ||
          (activeFolder.name && c.title.toLowerCase() === activeFolder.name.toLowerCase())
        );
      });
      if (matchedCard) heroImgSrc = matchedCard.imgSrc;
    }
    if (heroImgSrc || heroDesc || activeFolder) {
      topFolderHero = {
        name: activeFolder.name || 'Folder',
        imgSrc: heroImgSrc,
        desc: heroDesc,
        galleriesCount:
          folderGalleries.length || (activeFolder.childGalleries ? activeFolder.childGalleries.length : 0),
      };
    }
  }

  // Extract the Organizer's native sortable gallery table exactly as ImageFap supplies it.
  var organizerSortColumns = [];
  var organizerNativeRows = [];
  var organizerNativeTable = Array.from(exppContainer.querySelectorAll('table.blk_galleries')).find(function (table) {
    return table.querySelector('tr.blk_galleries_hdr a[href*="sort="]');
  });
  if (organizerNativeTable) {
    organizerSortColumns = Array.from(organizerNativeTable.querySelectorAll('tr.blk_galleries_hdr a[href*="sort="]')).map(function (link) {
      return { label: (link.textContent || '').trim(), href: link.getAttribute('href') || '#' };
    });
    Array.from(organizerNativeTable.querySelectorAll('tr[id^="gid-"]')).forEach(function (row) {
      var cells = Array.from(row.children).filter(function (cell) { return cell.tagName === 'TD'; });
      var galleryLink = cells[0] ? cells[0].querySelector('a[href*="/gallery/"]') : null;
      if (!galleryLink) return;
      var ratingImage = cells[4] ? cells[4].querySelector('img[src*="ratingstar"]') : null;
      var ratingMatch = ratingImage ? (ratingImage.getAttribute('src') || '').match(/ratingstar(\d+)/i) : null;
      var nativePreviewRow = row.nextElementSibling;
      var previews = nativePreviewRow
        ? Array.from(nativePreviewRow.querySelectorAll('a[href*="/photo/"]')).map(function (photoLink) {
            var previewImage = photoLink.querySelector('img[src]');
            return previewImage
              ? {
                  href: photoLink.getAttribute('href') || '#',
                  src: previewImage.getAttribute('src') || '',
                  alt: previewImage.getAttribute('alt') || ''
                }
              : null;
          }).filter(Boolean)
        : [];
      organizerNativeRows.push({
        title: (galleryLink.textContent || '').trim(),
        href: galleryLink.getAttribute('href') || '#',
        images: cells[1] ? (cells[1].textContent || '').trim() : '',
        size: cells[2] ? (cells[2].textContent || '').trim() : '',
        added: cells[3] ? (cells[3].textContent || '').trim() : '',
        rating: ratingMatch ? (parseInt(ratingMatch[1], 10) / 10).toFixed(1) : '',
        previews: previews
      });
    });
  }

  // 3. BUILD MODERN 2-COLUMN FAVORITES/GALLERIES LAYOUT
  var favContainer = document.createElement('div');
  favContainer.className = 'pf-fav pf-fav-container pf-organizer';

  // Shared Sidebar Builder
  var sidebar = buildProfileFolderSidebar(overviewLink, foldersList, isUserGallery ? 'Gallery' : 'Favorite');
  favContainer.appendChild(sidebar);

  // Right Content Area
  var contentArea = document.createElement('div');
  contentArea.className = 'pf-fav-content';

  // Extract User Name for Author Badge
  var headerHdrEl = document.querySelector('div.blk_header_hdr b, td.blk_header_hdr b, div.blk_profile_hdr b');
  var headerUserName = headerHdrEl ? headerHdrEl.textContent.replace(/'s profile/i, '').trim() : '';
  if (!headerUserName && currentParams.get('user')) headerUserName = currentParams.get('user');

  // Render Hero Banner FIRST (before search/toolbar) for non-overview mode
  if (!isOverviewMode && topFolderHero) {
    var heroCard = document.createElement('div');
    heroCard.className = 'pf-fav-folder-hero';
    var upHero = upgradeThumbUrl(topFolderHero.imgSrc);
    var thumbImgHtml =
      topFolderHero.imgSrc ?
        '<div class="pf-fav-hero-thumb-wrap"><img class="pf-fav-hero-thumb" src="' +
        upHero +
        '" data-orig-src="' +
        topFolderHero.imgSrc +
        '" alt="' +
        topFolderHero.name +
        "\" loading=\"lazy\" onerror=\"this.onerror=null; if(this.getAttribute('data-orig-src') && this.getAttribute('data-orig-src') !== this.src){ this.src = this.getAttribute('data-orig-src'); }\"></div>"
      : '<div class="pf-fav-hero-thumb-wrap"><div class="pf-fav-hero-thumb pf-fav-hero-fallback"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg></div></div>';

    var authorBadgeHtml =
      headerUserName ?
        '<div class="pf-fav-hero-segmented-badge"><span class="pf-badge-cap"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></span><span class="pf-badge-body">' +
        headerUserName +
        '</span></div>'
      : '';

    heroCard.innerHTML =
      thumbImgHtml +
      '<div class="pf-fav-hero-info">' +
      '<h2 class="pf-fav-hero-title">' +
      topFolderHero.name +
      '</h2>' +
      (topFolderHero.desc ?
        '<div class="pf-fav-hero-desc"><span class="pf-hero-desc-quote">"</span>' +
        topFolderHero.desc +
        '<span class="pf-hero-desc-quote">"</span></div>'
      : '') +
      (profileStatsHtml ?
        '<div class="pf-fav-hero-badges-row" style="margin-top:0px; margin-bottom:12px;">' + profileStatsHtml + '</div>'
      : '') +
      '<div class="pf-fav-hero-badges-row">' +
      '<div class="pf-fav-hero-segmented-badge"><span class="pf-badge-cap"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg></span><span class="pf-badge-body">' +
      sectionTitle +
      ' Folder</span></div>' +
      '<div class="pf-fav-hero-segmented-badge"><span class="pf-badge-cap"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg></span><span class="pf-badge-body">' +
      topFolderHero.galleriesCount +
      ' Galleries</span></div>' +
      authorBadgeHtml +
      '</div>' +
      '</div>';
    // Keep the native folder cover, title, and description; omit the generic badges/metadata.
    heroCard.classList.add('pf-organizer-hero');
    heroCard.innerHTML =
      thumbImgHtml +
      '<div class="pf-fav-hero-info">' +
        '<h2 class="pf-fav-hero-title">' +
          topFolderHero.name +
        '</h2>' +
        (topFolderHero.desc
          ? '<div class="pf-fav-hero-desc"><span class="pf-hero-desc-quote">“</span>' +
            topFolderHero.desc +
            '<span class="pf-hero-desc-quote">”</span></div>'
          : '') +
      '</div>';
    var organizerHeaderTable = Array.from(exppContainer.querySelectorAll('table.blk_galleries')).find(function (table) {
      return Boolean(table.querySelector('a[href*="act=title"], a[href*="act=thumb"], a[href*="act=delete"], a[onclick*="act=delete"], form input[name="title"], form[action*="folder-thumb"]'));
    });
    var nativeOrganizerEditLink = organizerHeaderTable ? organizerHeaderTable.querySelector('a[href*="act=title"]') : null;
    var nativeOrganizerThumbLink = organizerHeaderTable ? organizerHeaderTable.querySelector('a[href*="act=thumb"]') : null;
    var nativeOrganizerDeleteLink = organizerHeaderTable ? organizerHeaderTable.querySelector('a[href*="act=delete"], a[onclick*="act=delete"]') : null;
    var nativeOrganizerDetailsForm = organizerHeaderTable ? organizerHeaderTable.querySelector('form input[name="title"]') : null;
    nativeOrganizerDetailsForm = nativeOrganizerDetailsForm ? nativeOrganizerDetailsForm.closest('form') : null;
    var nativeOrganizerThumbForm = organizerHeaderTable ? organizerHeaderTable.querySelector('form[action*="folder-thumb"]') : null;
    var hasNativeOrganizerControls = Boolean(nativeOrganizerEditLink || nativeOrganizerThumbLink || nativeOrganizerDeleteLink || nativeOrganizerDetailsForm || nativeOrganizerThumbForm);
    if (hasNativeOrganizerControls) {
      var organizerActions = document.createElement('div');
      organizerActions.className = 'pf-organizer-header-actions';
      var nativeFolderQuery = currentFolderId ? '?folderid=' + encodeURIComponent(currentFolderId) : '';
      var editHref = nativeOrganizerEditLink ? nativeOrganizerEditLink.getAttribute('href') : nativeFolderQuery ? nativeFolderQuery + '&act=title' : '';
      var thumbHref = nativeOrganizerThumbLink ? nativeOrganizerThumbLink.getAttribute('href') : nativeFolderQuery ? nativeFolderQuery + '&act=thumb' : '';
      [
        { label: 'Edit details', href: editHref },
        { label: 'Change thumbnail', href: thumbHref },
      ].forEach(function (action) {
        if (!action.href) return;
        var actionLink = document.createElement('a');
        actionLink.className = 'pf-organizer-header-action';
        actionLink.href = action.href;
        actionLink.textContent = action.label;
        organizerActions.appendChild(actionLink);
      });
      if (nativeOrganizerDeleteLink) {
        nativeOrganizerDeleteLink.classList.add('pf-organizer-header-action', 'is-delete');
        nativeOrganizerDeleteLink.textContent = 'Delete folder';
        organizerActions.appendChild(nativeOrganizerDeleteLink);
      }
      if (organizerActions.children.length > 0) heroCard.querySelector('.pf-fav-hero-info').appendChild(organizerActions);
      if (nativeOrganizerDetailsForm) {
        nativeOrganizerDetailsForm.classList.add('pf-organizer-inline-form');
        heroCard.appendChild(nativeOrganizerDetailsForm);
      }
      if (nativeOrganizerThumbForm) {
        nativeOrganizerThumbForm.classList.add('pf-organizer-inline-form', 'pf-organizer-thumb-form');
        heroCard.appendChild(nativeOrganizerThumbForm);
      }
    }
    contentArea.appendChild(heroCard);
  }

  // Render View (native Organizer sort table, overview cards, or folder gallery previews)
  if (organizerNativeRows.length > 0) {
    var organizerTableWrap = document.createElement('div');
    organizerTableWrap.className = 'pf-organizer-gallery-table-wrap';
    var organizerTable = document.createElement('table');
    organizerTable.className = 'pf-organizer-gallery-table';
    var organizerHead = document.createElement('thead');
    var organizerHeadRow = document.createElement('tr');
    organizerSortColumns.forEach(function (column) {
      var heading = document.createElement('th');
      var headingLink = document.createElement('a');
      headingLink.href = column.href;
      headingLink.textContent = column.label;
      heading.appendChild(headingLink);
      organizerHeadRow.appendChild(heading);
    });
    organizerHead.appendChild(organizerHeadRow);
    organizerTable.appendChild(organizerHead);
    var organizerBody = document.createElement('tbody');
    organizerNativeRows.forEach(function (gallery) {
      var galleryRow = document.createElement('tr');
      var galleryName = document.createElement('td');
      var galleryLink = document.createElement('a');
      galleryLink.className = 'pf-organizer-gallery-name';
      galleryLink.href = gallery.href;
      galleryLink.textContent = gallery.title;
      galleryName.appendChild(galleryLink);
      galleryRow.appendChild(galleryName);
      [gallery.images, gallery.size, gallery.added, gallery.rating].forEach(function (value) {
        var cell = document.createElement('td');
        cell.textContent = value;
        galleryRow.appendChild(cell);
      });
      organizerBody.appendChild(galleryRow);
      if (gallery.previews.length > 0) {
        var previewRow = document.createElement('tr');
        previewRow.className = 'pf-organizer-gallery-preview-row';
        var previewCell = document.createElement('td');
        previewCell.className = 'pf-organizer-gallery-preview-cell';
        previewCell.colSpan = organizerSortColumns.length;
        var previewStrip = document.createElement('div');
        previewStrip.className = 'pf-organizer-gallery-preview-strip';
        gallery.previews.forEach(function (preview) {
          var previewLink = document.createElement('a');
          previewLink.className = 'pf-organizer-gallery-preview-link';
          previewLink.href = preview.href;
          var previewImage = document.createElement('img');
          previewImage.className = 'pf-organizer-gallery-preview-image';
          previewImage.src = preview.src;
          previewImage.alt = preview.alt;
          previewImage.loading = 'lazy';
          previewLink.appendChild(previewImage);
          previewStrip.appendChild(previewLink);
        });
        previewCell.appendChild(previewStrip);
        previewRow.appendChild(previewCell);
        organizerBody.appendChild(previewRow);
      }
    });
    organizerTable.appendChild(organizerBody);
    organizerTableWrap.appendChild(organizerTable);
    contentArea.appendChild(organizerTableWrap);
  } else if (isOverviewMode && overviewCards.length > 0) {
    var grid = document.createElement('div');
    grid.className = 'pf-fav-catalog-grid';

    overviewCards.forEach(function (c) {
      var card = document.createElement('a');
      card.className = 'pf-fav-folder-card';
      card.href = c.href;
      var upCover = upgradeThumbUrl(c.imgSrc);
      card.innerHTML =
        '<div class="pf-fav-cover-wrap"><img class="pf-fav-cover-img" src="' +
        upCover +
        '" data-orig-src="' +
        c.imgSrc +
        '" alt="' +
        c.title +
        "\" loading=\"lazy\" onerror=\"this.onerror=null; if(this.getAttribute('data-orig-src') && this.getAttribute('data-orig-src') !== this.src){ this.src = this.getAttribute('data-orig-src'); }\"></div><div class=\"pf-fav-title\">" +
        c.title +
        '</div>';
      grid.appendChild(card);
    });

    contentArea.appendChild(grid);
  } else {
    // Folder Mode: Render rich gallery cards with 300W x 250H thumbnail strips
    var galleriesList = document.createElement('div');
    galleriesList.className = 'pf-fav-galleries-list';

    if (folderGalleries.length === 0 && overviewCards.length > 0) {
      // Fallback to overview cards if available
      var fallbackGrid = document.createElement('div');
      fallbackGrid.className = 'pf-fav-catalog-grid';
      overviewCards.forEach(function (c) {
        var card = document.createElement('a');
        card.className = 'pf-fav-folder-card';
        card.href = c.href;
        var upCover = upgradeThumbUrl(c.imgSrc);
        card.innerHTML =
          '<div class="pf-fav-cover-wrap"><img class="pf-fav-cover-img" src="' +
          upCover +
          '" data-orig-src="' +
          c.imgSrc +
          '" alt="' +
          c.title +
          "\" loading=\"lazy\" onerror=\"this.onerror=null; if(this.getAttribute('data-orig-src') && this.getAttribute('data-orig-src') !== this.src){ this.src = this.getAttribute('data-orig-src'); }\"></div><div class=\"pf-fav-title\">" +
          c.title +
          '</div>';
        fallbackGrid.appendChild(card);
      });
      contentArea.appendChild(fallbackGrid);
    } else if (folderGalleries.length === 0) {
      var emptyState = document.createElement('div');
      emptyState.className = 'pf-fav-empty-state';
      emptyState.innerHTML =
        '<div style="text-align:center; padding: 60px 20px; color: var(--if-text-main); opacity: 0.7;"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom:12px; opacity:0.5;"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg><div style="font-size: 16px; font-weight: 600;">This folder is empty</div><div style="font-size: 13px; opacity: 0.6; margin-top: 4px;">No galleries have been added to this folder yet.</div></div>';
      contentArea.appendChild(emptyState);
    } else {
      folderGalleries.forEach(function (gal) {
        var gCard = document.createElement('div');
        gCard.className = 'pf-fav-gallery-card';

        var headerHtml =
          '<div class="pf-fav-gallery-header"><div class="pf-fav-gallery-title-wrap"><a href="' +
          gal.href +
          '" class="pf-fav-gallery-title"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg><span>' +
          gal.title +
          '</span></a><div class="pf-fav-gallery-meta">' +
          (gal.count ?
            '<span class="pf-fav-meta-badge badge-photos"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>' +
            gal.count +
            ' Photos</span>'
          : '') +
          (gal.size ? '<span class="pf-fav-meta-badge badge-size">' + gal.size + '</span>' : '') +
          (gal.date ? '<span class="pf-fav-meta-badge badge-date">' + gal.date + '</span>' : '') +
          (gal.rating && gal.rating !== '0' && gal.rating !== '0.0' && gal.rating !== '0.00' ?
            '<span class="pf-fav-meta-badge badge-rating">★ ' + gal.rating + '</span>'
          : '') +
          '</div></div><a href="' +
          gal.href +
          '" class="pf-fav-open-btn"><span>View Gallery</span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg></a></div>';

        var stripHtml = '';
        if (gal.thumbs && gal.thumbs.length > 0) {
          var thumbsHtml = gal.thumbs
            .slice(0, 8)
            .map(function (src) {
              var upSrc = upgradeThumbUrl(src);
              return (
                '<a href="' +
                gal.href +
                '" class="pf-fav-gallery-thumb-link"><img class="pf-fav-gallery-thumb-img" src="' +
                upSrc +
                '" data-orig-src="' +
                src +
                "\" loading=\"lazy\" alt=\"\" onerror=\"this.onerror=null; if(this.getAttribute('data-orig-src') && this.getAttribute('data-orig-src') !== this.src){ this.src = this.getAttribute('data-orig-src'); }\"></a>"
              );
            })
            .join('');
          stripHtml = '<div class="pf-fav-gallery-strip">' + thumbsHtml + '</div>';
        }

        gCard.innerHTML = headerHtml + stripHtml;
        galleriesList.appendChild(gCard);
      });

      contentArea.appendChild(galleriesList);
    }
  }

  // Extract pagination if present
  var pagNav = extractPaginationNav(exppContainer);
  if (pagNav) {
    pagNav.className = 'pf-fav-sort-group';
    Array.from(pagNav.querySelectorAll('a, span')).forEach(function (el) {
      if (el.classList.contains('pf-pagination-btn')) {
        el.className = el.className.replace('pf-pagination-btn', 'pf-fav-sort-link');
      }
      if (el.classList.contains('pf-page-active')) {
        el.className = el.className.replace('pf-page-active', 'active');
      }
    });
    contentArea.appendChild(pagNav);
  }

  favContainer.appendChild(contentArea);

  // Preserve native elements in hidden container
  var rawWrapper = document.createElement('div');
  rawWrapper.id = 'pf-raw-galleries-hidden';
  rawWrapper.style.display = 'none';

  while (exppContainer.firstChild) {
    rawWrapper.appendChild(exppContainer.firstChild);
  }
  exppContainer.appendChild(rawWrapper);

  // Unified Profile Gallery Wrapper & Mount
  var pWrap = createProfileGalleryWrapper(sectionTitle, isUserGallery ? 'ugallery' : 'favgallery');
  pWrap.wrapper.appendChild(favContainer);
  pWrap.mount(mainEl);
}

