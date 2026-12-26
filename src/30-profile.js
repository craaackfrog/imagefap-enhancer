function buildProfileSubnav(activeTabOverride) {
  var blkHeader = document.querySelector('div.blk_header');
  var blkHeaderHdr = document.querySelector('div.blk_header_hdr');

  // Guard against duplicate creation
  var existingNav = document.querySelector('.ife-tabs[data-pf-nav-built="true"]');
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
  var subnavRow = createProfileTabs(subnavLinks);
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

/* =========================================================
   #36 ✅ RESOLVED: Newsfeed-exclusive classes, only wrapper shared
   URL: https://www.imagefap.com/profile/{username}/newsfeed
   ========================================================= */
function cleanNewsfeedDOM() {
  var path = window.location.pathname.toLowerCase();
  var isNewsfeed =
    path.includes('newsfeed.php') ||
    path.includes('newsfeed.html') ||
    path.includes('newsfeedog.html') ||
    path.includes('newsfeednew.html') ||
    /\/profile\/[^\/]+\/newsfeed/i.test(path) ||
    path.endsWith('/newsfeed');
  if (!isNewsfeed) return;

  var postsWrapper = document.getElementById('postswrapper');
  if (!postsWrapper || postsWrapper.getAttribute('data-pf-newsfeed-cleaned') === 'true') return;
  postsWrapper.setAttribute('data-pf-newsfeed-cleaned', 'true');
  document.body.classList.add('pf-newsfeed-active');

  // Unified Profile Gallery Wrapper
  var pWrap = createProfileGalleryWrapper('Newsfeed', 'newsfeed-gallery');

  // 3. STYLE FILTER TOOLBAR
  var statusCb = document.getElementById('status') || document.querySelector('input[name="status"]');
  var updatesCb = document.getElementById('updates') || document.querySelector('input[name="updates"]');
  var galleriesCb = document.getElementById('galleries') || document.querySelector('input[name="galleries"]');
  var commentsCb = document.getElementById('comments') || document.querySelector('input[name="comments"]');
  var filterBar = null;

  if (!document.querySelector('.pf-feed-filter-bar') && (statusCb || galleriesCb || commentsCb)) {
    filterBar = document.createElement('div');
    filterBar.className = 'pf-feed-filter-bar';

    function makeFilterPill(cb, label) {
      if (!cb) return null;
      // Before moving cb, remove adjacent text node from original parent
      var nextNode = cb.nextSibling;
      while (nextNode && nextNode.nodeType === 3) {
        var t = nextNode.textContent.trim().toLowerCase();
        if (
          t.includes('status') ||
          t.includes('update') ||
          t.includes('galleries') ||
          t.includes('comments') ||
          t.length === 0
        ) {
          var toRemove = nextNode;
          nextNode = nextNode.nextSibling;
          if (toRemove.parentNode) toRemove.parentNode.removeChild(toRemove);
        } else {
          break;
        }
      }

      var pill = document.createElement('label');
      pill.className = 'pf-feed-filter-pill';
      pill.appendChild(cb);
      var span = document.createElement('span');
      span.textContent = label;
      pill.appendChild(span);
      return pill;
    }

    var pStatus = makeFilterPill(statusCb, 'Status');
    var pUpdates = makeFilterPill(updatesCb, 'Updates');
    var pGalleries = makeFilterPill(galleriesCb, 'Galleries');
    var pComments = makeFilterPill(commentsCb, 'Comments');

    if (pStatus) filterBar.appendChild(pStatus);
    if (pGalleries) filterBar.appendChild(pGalleries);
    if (pComments) filterBar.appendChild(pComments);

    // Deep clean any residual orphan text nodes in parent container
    var navDiv = document.querySelector('div.blk_header');
    if (navDiv && navDiv.parentElement) {
      Array.from(navDiv.parentElement.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && n.textContent.trim().length > 0) {
          var txt = n.textContent.trim().toLowerCase();
          if (
            txt.includes('status') ||
            txt.includes('update') ||
            txt.includes('galleries') ||
            txt.includes('comments')
          ) {
            n.textContent = '';
          }
        }
      });
    }

    // Direct event controller to guarantee seamless filter reloads on all 3 checkboxes
    function handleFeedFilterChange() {
      var s = document.getElementById('status');
      var g = document.getElementById('galleries');
      var c = document.getElementById('comments');
      var user = new URLSearchParams(window.location.search).get('user') || '';
      var url = window.location.pathname + '?';
      if (user) url += 'user=' + encodeURIComponent(user) + '&';
      url += 'status=' + (s && s.checked ? '1' : 'no') + '&';
      url += 'galleries=' + (g && g.checked ? '1' : 'no') + '&';
      url += 'comments=' + (c && c.checked ? '1' : 'no');
      window.location.href = url;
    }

    [statusCb, galleriesCb, commentsCb].forEach(function (cb) {
      if (!cb) return;
      cb.removeAttribute('onchange');
      cb.onchange = null;
      cb.addEventListener('change', function (e) {
        e.stopPropagation();
        handleFeedFilterChange();
      });
    });
  }

  // 2. TRANSFORM POST TABLES INTO CARDS
  var feedContainer = document.createElement('div');
  feedContainer.className = 'pf-feed-stream-container';

  function parsePostTable(table) {
    if (
      !table ||
      table.classList.contains('pf-feed-card') ||
      table.classList.contains('mainouter') ||
      table.classList.contains('no-popunder') ||
      table.getAttribute('data-pf-converted') === 'true' ||
      table.querySelector('table:has(div.avatar)') !== null
    ) {
      return null;
    }
    table.setAttribute('data-pf-converted', 'true');
    table.classList.add('pf-legacy-feed-table');

    var avatarDiv = table.querySelector('div.avatar');
    var rightTd = table.querySelector('td:last-child');
    if (!avatarDiv || !rightTd || avatarDiv === rightTd) return null;

    // Author details
    var uLink = avatarDiv.querySelector('a.gal_title, a[href*="/profile/"], a');
    var uImg = avatarDiv.querySelector('img:not([src*="online.png"]):not([src*="pm.gif"])');
    var isOnline = avatarDiv.querySelector('img.uonline, img[src*="online.png"]') != null;
    var subDiv = avatarDiv.querySelector('div.subscribers');
    var subText = subDiv ? (subDiv.textContent || '').replace(/[<>]/g, '').trim() : '';

    var authorName = uLink ? uLink.textContent.trim() : 'User';
    var authorHref = uLink ? uLink.getAttribute('href') : '#';
    var authorAvatar = uImg ? uImg.src : ifFallBackImage;

    // Activity Details
    var timeSpan = rightTd.querySelector('span.blk_comments');
    var timestamp = timeSpan ? timeSpan.textContent.trim() : '';

    var galLink = rightTd.querySelector('a.blk_galleries[href*="/gallery/"]');
    var galTitle = galLink ? galLink.textContent.trim() : '';
    var galHref = galLink ? galLink.getAttribute('href') : '';

    // Gallery Thumbs
    var thumbs = [];
    rightTd.querySelectorAll('table.blk_galleries a[href*="/photo/"]').forEach(function (a) {
      var img = a.querySelector('img');
      if (img && img.src) {
        thumbs.push({
          href: a.getAttribute('href'),
          src: img.src,
        });
      }
    });

    // Comment Photo & Text
    var commentPhotoLink = rightTd.querySelector('a[href*="/photo/"] img');
    var commentPhotoSrc = commentPhotoLink ? commentPhotoLink.src : '';
    var commentQuote = rightTd.querySelector('i, div[style*="word-wrap"]');
    var commentText = '';
    if (rightTd.textContent.includes('Commented')) {
      if (commentQuote) commentText = commentQuote.textContent.trim();
    }

    // Status Text
    var statusText = '';
    if (!galTitle && !commentText) {
      var mainTextDiv = rightTd.querySelector('div[style*="word-wrap"]');
      if (mainTextDiv) statusText = mainTextDiv.textContent.trim();
    }

    // Create Card
    var card = document.createElement('div');
    card.className = 'pf-feed-card';

    // Author Col
    var authCol = document.createElement('div');
    authCol.className = 'pf-feed-author-col';
    authCol.innerHTML =
      '<div class="pf-feed-author-avatar-wrap"><img class="pf-feed-author-avatar" src="' +
      authorAvatar +
      '" alt="' +
      authorName +
      '" loading="lazy">' +
      (isOnline ? '<div class="pf-feed-online-dot" title="Online"></div>' : '') +
      '</div>';
    card.appendChild(authCol);

    // Content Col
    var contCol = document.createElement('div');
    contCol.className = 'pf-feed-content-col';

    var headerRow = document.createElement('div');
    headerRow.className = 'pf-feed-content-header';

    var actionType = 'Activity';
    if (galTitle) actionType = 'Uploaded Gallery';
    else if (commentText || rightTd.textContent.includes('Commented')) actionType = 'Comment';
    else actionType = 'Status Update';

    headerRow.innerHTML =
      '<a href="' +
      authorHref +
      '" class="pf-feed-author-name">' +
      authorName +
      '</a>' +
      (subText ? '<div class="pf-feed-author-badge">' + subText + '</div>' : '') +
      '<span class="pf-feed-action-tag">' +
      actionType +
      '</span><span class="pf-feed-timestamp">' +
      timestamp +
      '</span>';
    contCol.appendChild(headerRow);

    if (galTitle) {
      var gTitleLink = document.createElement('a');
      gTitleLink.className = 'pf-feed-gallery-title';
      gTitleLink.href = galHref;
      gTitleLink.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg> ' +
        galTitle;
      headerRow.appendChild(gTitleLink);

      if (thumbs.length > 0) {
        var gStrip = document.createElement('div');
        gStrip.className = 'pf-feed-gallery-strip';
        thumbs.forEach(function (th) {
          var tA = document.createElement('a');
          tA.className = 'pf-feed-thumb-link';
          tA.href = th.href;
          var upSrc = upgradeThumbUrl(th.src);
          tA.innerHTML =
            '<img class="pf-feed-thumb-img" src="' +
            upSrc +
            '" data-orig-src="' +
            th.src +
            '" loading="lazy" alt="" onerror="this.onerror=null; if(this.getAttribute(\'data-orig-src\')){ this.src = this.getAttribute(\'data-orig-src\'); } else { this.style.opacity=\'0.4\'; }">';
          gStrip.appendChild(tA);
        });
        contCol.appendChild(gStrip);
      }
    } else if (commentText) {
      var cRow = document.createElement('div');
      cRow.className = 'pf-feed-comment-row';
      if (commentPhotoSrc) {
        var cImg = document.createElement('img');
        cImg.className = 'pf-feed-comment-photo';
        var upPhoto = upgradeThumbUrl(commentPhotoSrc);
        cImg.src = upPhoto;
        cImg.setAttribute('data-orig-src', commentPhotoSrc);
        cImg.setAttribute(
          'onerror',
          "this.onerror=null; if(this.getAttribute('data-orig-src')){ this.src = this.getAttribute('data-orig-src'); } else { this.style.opacity='0.4'; }",
        );
        cRow.appendChild(cImg);
      }
      var cTxt = document.createElement('div');
      cTxt.className = 'pf-feed-comment-text';
      cTxt.textContent = commentText;
      cRow.appendChild(cTxt);
      contCol.appendChild(cRow);
    } else if (statusText) {
      var sBox = document.createElement('div');
      sBox.className = 'pf-feed-status-text';
      sBox.textContent = statusText;
      contCol.appendChild(sBox);
    }

    card.appendChild(contCol);
    return card;
  }

  // Convert all initial post tables (handling any nested postswrapper structures while strictly excluding layout wrappers)
  var allInitialPostTables = Array.from(document.querySelectorAll('table:not(.mainouter):not(.no-popunder)')).filter(
    function (t) {
      return (
        t.querySelector('td > div.avatar') !== null &&
        !t.classList.contains('pf-feed-card') &&
        !t.classList.contains('mainouter') &&
        !t.classList.contains('no-popunder') &&
        t.querySelector('table:has(div.avatar)') === null
      );
    },
  );
  allInitialPostTables.forEach(function (tbl) {
    var c = parsePostTable(tbl);
    if (c) feedContainer.appendChild(c);
  });

  postsWrapper.appendChild(feedContainer);

  // Assemble components into gallery wrapper
  if (filterBar) pWrap.wrapper.appendChild(filterBar);
  pWrap.wrapper.appendChild(postsWrapper);
  pWrap.mount(document.getElementById('main') || postsWrapper.parentElement);

  // 3. EXTRACT FEED METADATA FOR AUTONOMOUS DYNAMIC LOADING
  var currentUserId = '';
  var userParam = new URLSearchParams(window.location.search).get('userid');
  if (userParam) {
    currentUserId = userParam;
  } else {
    var uLnk = document.querySelector(
      'a[href*="usergallery.php?userid="], a[href*="showfavorites.php?userid="], a[href*="fanbase.php?userid="], a[href*="comments.php?userid="]',
    );
    if (uLnk) {
      var uMatch = uLnk.getAttribute('href').match(/userid=(\d+)/i);
      if (uMatch) currentUserId = uMatch[1];
    }
  }
  if (!currentUserId) {
    Array.from(document.querySelectorAll('script')).forEach(function (s) {
      var t = s.textContent || '';
      var m = t.match(/userid=(\d+)/i);
      if (m && !currentUserId) currentUserId = m[1];
    });
  }

  // Extract starting timestamp ts
  var currentTs = '';
  if (typeof window.ts !== 'undefined' && window.ts) {
    currentTs = String(window.ts);
  } else {
    Array.from(document.querySelectorAll('script')).forEach(function (s) {
      var t = s.textContent || '';
      var m = t.match(/var\s+ts\s*=\s*(\d+)/i) || t.match(/ts\s*=\s*(\d+)/i);
      if (m && !currentTs) currentTs = m[1];
    });
  }

  // 4. AUTONOMOUS SCRIPT-DRIVEN AUTO-LOAD ENGINE
  var feedLoader = document.createElement('div');
  feedLoader.className = 'pf-feed-loader';
  feedLoader.innerHTML =
    '<div class="pf-feed-spinner pf-loader-bar-inline"></div><span class="pf-feed-loader-text">Loading more updates...</span>';
  feedContainer.appendChild(feedLoader);

  var isLoadingFeed = false;
  var isFeedEnd = false;

  function resetLoaderIdle() {
    feedLoader.classList.remove('pf-feed-loading');
  }

  function handleBatchHtml(html) {
    if (!html || html.trim().length === 0 || html.includes('No more posts') || html.includes('no more posts')) {
      isFeedEnd = true;
      feedLoader.classList.add('pf-feed-loading');
      feedLoader.innerHTML = '<span class="pf-feed-end-badge">No more updates to show</span>';
      isLoadingFeed = false;
      return;
    }

    // Parse returned HTML
    var parser = new DOMParser();
    var doc = parser.parseFromString('<div>' + html + '</div>', 'text/html');

    // Extract next timestamp from response scripts or text
    var nextTs = '';
    var tsMatch = html.match(/ts\s*=\s*['"]?(\d+)['"]?/i);
    if (tsMatch && tsMatch[1]) {
      nextTs = tsMatch[1];
    } else {
      Array.from(doc.querySelectorAll('script')).forEach(function (s) {
        var t = s.textContent || '';
        var m = t.match(/ts\s*=\s*(\d+)/i) || t.match(/var\s+ts\s*=\s*(\d+)/i);
        if (m && !nextTs) nextTs = m[1];
      });
    }

    if (nextTs) {
      currentTs = nextTs;
      if (typeof unsafeWindow !== 'undefined') {
        try {
          unsafeWindow.ts = parseInt(nextTs, 10);
        } catch (e) {}
      }
    }

    var newPostTables = Array.from(doc.querySelectorAll('table:not(.mainouter):not(.no-popunder)')).filter(
      function (t) {
        return (
          t.querySelector('td > div.avatar') !== null &&
          !t.classList.contains('mainouter') &&
          !t.classList.contains('no-popunder') &&
          t.querySelector('table:has(div.avatar)') === null
        );
      },
    );

    var cardsAdded = 0;
    newPostTables.forEach(function (tbl) {
      var c = parsePostTable(tbl);
      if (c) {
        feedContainer.insertBefore(c, feedLoader);
        cardsAdded++;
      }
    });

    if (cardsAdded === 0) {
      isFeedEnd = true;
      feedLoader.classList.add('pf-feed-loading');
      feedLoader.innerHTML = '<span class="pf-feed-end-badge">No more updates to show</span>';
    } else {
      resetLoaderIdle();
    }

    isLoadingFeed = false;
  }

  function loadNextNewsfeedBatch() {
    if (isLoadingFeed || isFeedEnd || !currentUserId) return;
    isLoadingFeed = true;
    feedLoader.classList.add('pf-feed-loading');

    // Sync latest ts from page scope if present
    if (typeof unsafeWindow !== 'undefined' && unsafeWindow.ts) {
      currentTs = String(unsafeWindow.ts);
    }

    var sVal = statusCb && !statusCb.checked ? 'no' : '1';
    var gVal = galleriesCb && !galleriesCb.checked ? 'no' : '1';
    var cVal = commentsCb && !commentsCb.checked ? 'no' : '1';

    var ajaxUrl =
      '/ajax/newsdata.php?userid=' +
      encodeURIComponent(currentUserId) +
      '&status=' +
      sVal +
      '&galleries=' +
      gVal +
      '&comments=' +
      cVal +
      (currentTs ? '&ts=' + encodeURIComponent(currentTs) : '');

    var fullTargetUrl = window.location.protocol === 'file:' ? 'https://www.imagefap.com' + ajaxUrl : ajaxUrl;

    if (typeof GM_xmlhttpRequest !== 'undefined') {
      GM_xmlhttpRequest({
        method: 'GET',
        url: fullTargetUrl,
        onload: function (res) {
          handleBatchHtml(res.responseText || '');
        },
        onerror: function (err) {
          console.warn('[GOD Mode] GM_xmlhttpRequest newsfeed error:', err);
          isLoadingFeed = false;
          resetLoaderIdle();
        },
      });
    } else {
      fetch(fullTargetUrl, { credentials: 'same-origin' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.text();
        })
        .then(handleBatchHtml)
        .catch(function (err) {
          console.warn('[GOD Mode] Newsfeed fetch error:', err);
          isLoadingFeed = false;
          resetLoaderIdle();
        });
    }
  }

  // Dual-trigger auto-load (IntersectionObserver + Scroll fallback)
  try {
    if ('IntersectionObserver' in window) {
      var feedIO = new IntersectionObserver(
        function (entries) {
          if (entries[0] && entries[0].isIntersecting) {
            loadNextNewsfeedBatch();
          }
        },
        { rootMargin: '600px' },
      );
      feedIO.observe(feedLoader);
    }

    window.addEventListener(
      'scroll',
      function () {
        if (document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 800) {
          loadNextNewsfeedBatch();
        }
      },
      { passive: true },
    );
  } catch (e) {}

  // Hide legacy GIF loader non-destructively
  var oldLoader = document.getElementById('loadmoreajaxloader');
  if (oldLoader) {
    oldLoader.style.setProperty('display', 'none', 'important');
  }
}

/* =========================================================
   #37 ⚠️ NO AUTO-LOADER — needs infinite scroll
   URL: https://www.imagefap.com/showvideos.php?userid={uid}
   ========================================================= */
function cleanProfileVideosDOM() {
  var path = window.location.pathname.toLowerCase();
  var isProfileVideos =
    path.includes('showvideos.php') || path.includes('profile.video.html') || path.includes('profile.video');
  if (!isProfileVideos) return;

  var mainEl = document.getElementById('main') || document.body;
  if (!mainEl || mainEl.getAttribute('data-pf-videos-cleaned') === 'true') return;
  mainEl.setAttribute('data-pf-videos-cleaned', 'true');
  document.body.classList.add('pf-videos-active');

  // Unified Profile Gallery Wrapper
  var pWrap = createProfileGalleryWrapper('Videos', 'videogallery');

  // 3. TRANSFORM VIDEOS INTO MODERN CARDS GRID
  var videoSourceEl = document.querySelector('div.blk_videos, table.blk_videos');
  var cards = [];
  var seenVids = new Set();

  if (videoSourceEl) {
    var existingCards = videoSourceEl.querySelectorAll('.pf-video-card');
    if (existingCards && existingCards.length > 0) {
      Array.from(existingCards).forEach(function (c) {
        cards.push(c);
      });
    } else {
      var thumbImgs = videoSourceEl.querySelectorAll('img');
      thumbImgs.forEach(function (img) {
        var thumbAnchor = img.closest('a');
        if (!thumbAnchor) return;
        var videoUrl = thumbAnchor.href || '';
        if (!videoUrl || videoUrl.includes('javascript:') || videoUrl.includes('#')) return;

        var imgSrc = img.getAttribute('src') || img.src || '';
        if (!imgSrc || imgSrc.includes('data:image')) return;

        var vidMatch = videoUrl.match(/(?:vid|id|video)=(\d+)/i) || imgSrc.match(/\/(\d{5,})\//);
        var vidKey = vidMatch ? vidMatch[1] : videoUrl;

        if (seenVids.has(vidKey)) return;
        seenVids.add(vidKey);

        var cell = thumbAnchor.closest('td') || thumbAnchor.parentElement;

        // Title Extraction
        var titleText = '';
        if (vidKey && vidKey.length >= 3) {
          var vidLinks = document.querySelectorAll('a[href*="' + vidKey + '"]');
          vidLinks.forEach(function (a) {
            if (!titleText || titleText.toLowerCase() === 'video') {
              var t = a.textContent.trim();
              if (t && t.toLowerCase() !== 'video' && !a.querySelector('img')) {
                titleText = t;
              }
            }
          });
        }
        if (!titleText) {
          titleText = img.getAttribute('alt') || img.getAttribute('title') || 'Video';
        }

        // Duration Extraction
        var duration = '';
        var durEl = cell ? cell.querySelector('.pf-video-duration, font[color="#999999"], span.duration') : null;
        if (durEl) {
          duration = durEl.textContent.trim().replace(/[()]/g, '');
        } else if (cell) {
          var durMatch = cell.textContent.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/);
          if (durMatch) duration = durMatch[1];
        }

        // Date / Meta Extraction
        var dateText = '';
        var dateMatch = (cell ? cell.textContent : '').match(
          /\b(\d{1,2}\s+[A-Za-z]{3},?\s+\d{4}|\d+\s+(?:days?|hours?|mins?|weeks?|months?|years?|secs?)\s+ago)\b/i,
        );
        if (dateMatch) dateText = dateMatch[1];

        var card = document.createElement('div');
        card.className = 'pf-video-card';

        var thumbWrap = document.createElement('div');
        thumbWrap.className = 'pf-video-thumb-wrap';

        var newThumbAnchor = document.createElement('a');
        newThumbAnchor.className = 'pf-video-thumb-link';
        newThumbAnchor.href = videoUrl;

        var thumbImg = document.createElement('img');
        thumbImg.className = 'pf-video-thumb';
        thumbImg.src = imgSrc;
        thumbImg.alt = titleText;
        thumbImg.loading = 'lazy';
        thumbImg.setAttribute('onerror', "this.onerror=null; this.style.opacity='0.4';");

        if (img.getAttribute('onmouseover')) {
          thumbImg.setAttribute('onmouseover', img.getAttribute('onmouseover'));
        }
        if (img.getAttribute('onmouseout')) {
          thumbImg.setAttribute('onmouseout', img.getAttribute('onmouseout'));
        }

        newThumbAnchor.appendChild(thumbImg);
        thumbWrap.appendChild(newThumbAnchor);

        if (duration) {
          var durBadge = document.createElement('span');
          durBadge.className = 'pf-video-duration';
          durBadge.textContent = duration;
          thumbWrap.appendChild(durBadge);
        }

        card.appendChild(thumbWrap);

        var infoDiv = document.createElement('div');
        infoDiv.className = 'pf-video-info';

        var newTitleAnchor = document.createElement('a');
        newTitleAnchor.className = 'pf-video-title';
        newTitleAnchor.href = videoUrl;
        newTitleAnchor.textContent = titleText;
        newTitleAnchor.title = titleText;
        infoDiv.appendChild(newTitleAnchor);

        if (dateText) {
          var metaDiv = document.createElement('div');
          metaDiv.className = 'pf-video-meta';
          var dateSpan = document.createElement('span');
          dateSpan.className = 'pf-video-date';
          dateSpan.textContent = dateText;
          metaDiv.appendChild(dateSpan);
          infoDiv.appendChild(metaDiv);
        }

        card.appendChild(infoDiv);
        cards.push(card);
      });
    }
  }

  var videosMainContainer = document.createElement('div');
  videosMainContainer.className = 'pf-videos-main-container';
  var videosGrid = document.createElement('div');
  videosGrid.className = 'pf-videos-grid';

  if (cards.length > 0) {
    cards.forEach(function (c) {
      videosGrid.appendChild(c);
    });
  } else {
    var emptyBadge = document.createElement('div');
    emptyBadge.className = 'pf-feed-end-badge';
    emptyBadge.style.cssText = 'padding: 40px; text-align: center; width: 100%;';
    emptyBadge.textContent = 'No videos found on this profile.';
    videosGrid.appendChild(emptyBadge);
  }
  videosMainContainer.appendChild(videosGrid);

  // Assemble and mount
  pWrap.wrapper.appendChild(videosMainContainer);
  pWrap.mount(mainEl);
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
   #38 #14 Blog Comments View R1-R3 — Comments Gallery Engine
   URL: https://www.imagefap.com/blogcomments.php?topicid=146094
   ========================================================= */
function cleanProfileCommentsDOM() {
  var path = window.location.pathname.toLowerCase();
  var isBlogComments = path.includes('blogcomments.php');
  var isComments =
    path.includes('comments.php') ||
    path.includes('comments.html') ||
    path.includes('profile.comments') ||
    isBlogComments;
  if (!isComments) return;

  var mainEl = document.getElementById('main') || document.body;
  if (!mainEl || mainEl.getAttribute('data-pf-comments-cleaned') === 'true') return;
  mainEl.setAttribute('data-pf-comments-cleaned', 'true');
  document.body.classList.add('pf-comments-active');

  var exppContainer = document.querySelector('center.expp-container, .expp-container');

  // 1. EXTRACT & RE-RENDER VIEW SWITCHER (Profile comments vs Image comments)
  var isImageView = window.location.search.includes('view=image');
  var viewLinks = exppContainer ? Array.from(exppContainer.querySelectorAll('a[href*="comments.php"]')) : [];
  var imgViewLink = viewLinks.find(function (a) {
    return a.href.includes('view=image');
  });
  var profViewLink = viewLinks.find(function (a) {
    return !a.href.includes('view=image');
  });

  var imgHref = imgViewLink ? imgViewLink.getAttribute('href') : '?view=image';
  var profHref = profViewLink ? profViewLink.getAttribute('href') : '?view=profile';

  var viewBar = document.createElement('div');
  viewBar.className = 'pf-comments-view-bar';
  viewBar.innerHTML =
    '<a href="' +
    profHref +
    '" class="pf-comments-view-btn ' +
    (!isImageView ? 'pf-view-active' : '') +
    '">Profile Comments</a><a href="' +
    imgHref +
    '" class="pf-comments-view-btn ' +
    (isImageView ? 'pf-view-active' : '') +
    '">Image Comments</a>';

  var feedContainer = document.createElement('div');
  feedContainer.className = 'pf-feed-stream-container';
  feedContainer.appendChild(viewBar);

  // 1B. EXTRACT BLOG POST CONTENT (blogcomments.php only)
  if (isBlogComments && exppContainer) {
    var blogTable = exppContainer.querySelector(
      'table[width="740"], table[width="100%"] > tbody > tr > td > table[width="740"]',
    );
    if (blogTable) {
      var blogTitleEl = blogTable.querySelector('font[color="#4691F7"] b, font b');
      var blogTitle = blogTitleEl ? blogTitleEl.textContent.trim() : '';
      var blogThumb = blogTable.querySelector('img[width="90"]');
      var blogThumbSrc = blogThumb ? blogThumb.getAttribute('src') : '';
      var blogRows = Array.from(blogTable.querySelectorAll('tr'));
      var blogTextTd = null;
      var blogDateTd = null;
      blogRows.forEach(function (r) {
        var tds = r.querySelectorAll('td');
        var lastTd = tds.length > 0 ? tds[tds.length - 1] : null;
        if (!lastTd) return;
        var txt = lastTd.textContent.trim();
        if (txt.match(/Posted on/i)) {
          blogDateTd = lastTd;
        } else if (txt.length > 50 && !blogTextTd) {
          blogTextTd = lastTd;
        }
      });
      var blogDateText = '';
      if (blogDateTd) {
        blogDateText = blogDateTd.textContent.replace(/Posted on\s*:\s*/i, '').trim();
      }
      var blogText = blogTextTd ? blogTextTd.textContent.trim() : '';

      if (blogTitle || blogText) {
        var blogPost = document.createElement('div');
        blogPost.className = 'pf-blog-post';
        blogPost.innerHTML =
          (blogThumbSrc ?
            '<div class="pf-blog-post-thumb"><img src="' +
            blogThumbSrc +
            '" alt="' +
            blogTitle +
            '" loading="lazy"></div>'
          : '') +
          (blogTitle ? '<h3 class="pf-blog-post-title">' + blogTitle + '</h3>' : '') +
          (blogText ? '<div class="pf-blog-post-text">' + blogText + '</div>' : '') +
          (blogDateText ? '<div class="pf-blog-post-date">Posted on ' + blogDateText + '</div>' : '');
        feedContainer.appendChild(blogPost);
      }
    }
  }

  // 2. PARSE COMMENT ROWS
  var commentRows = exppContainer ? exppContainer.querySelectorAll('table table tr:has(div.avatar)') : [];
  if (commentRows.length === 0 && exppContainer) {
    commentRows = exppContainer.querySelectorAll('tr:has(div.avatar)');
  }

  var cmtListEl = document.createElement('div');
  cmtListEl.className = 'pf-comments-list';

  var seenComments = {};
  commentRows.forEach(function (row) {
    var avatarDiv = row.querySelector('div.avatar');
    var rightTd = row.querySelector('td:last-child');
    if (!avatarDiv || !rightTd || avatarDiv === rightTd) return;
    if (rightTd.getAttribute('colspan')) return;

    var uLink = avatarDiv.querySelector('a.gal_title, a[href*="/profile/"], a');
    var uImg = avatarDiv.querySelector('img:not([src*="online.png"]):not([src*="pm.gif"])');
    var authorName = uLink ? uLink.textContent.trim() : 'User';
    var authorHref = uLink ? uLink.getAttribute('href') : '#';
    var authorAvatar = uImg ? uImg.src : ifFallBackImage;

    var dateHeader = rightTd.querySelector('div.blk_comments');
    var dateLabel = rightTd.querySelector('span.labels');
    var dateText =
      dateLabel ? dateLabel.textContent.trim()
      : dateHeader ? dateHeader.textContent.replace(/Wrote on|Commented on/i, '').trim()
      : '';
    if (!dateHeader && !dateLabel) return;

    var photoImg = rightTd.querySelector('a[href*="/photo/"] img');
    var photoHref = photoImg && photoImg.closest('a') ? photoImg.closest('a').getAttribute('href') : '';
    var photoSrc = photoImg ? photoImg.src : '';

    var textWrap = rightTd.querySelector('div[style*="word-wrap"]');
    var rawCommentText =
      textWrap ? textWrap.textContent.trim()
      : rightTd.querySelector('i') ? rightTd.querySelector('i').textContent.trim()
      : '';
    if (!rawCommentText) {
      var dateEl = rightTd.querySelector('div[style*="font-weight: bold"], div.blk_comments');
      if (dateEl) {
        var sibling = dateEl.nextSibling;
        var parts = [];
        while (sibling) {
          if (sibling.nodeType === 3) {
            var t = sibling.textContent.trim();
            if (t) parts.push(t);
          } else if (sibling.nodeType === 1 && sibling.tagName !== 'DIV') {
            var t = sibling.textContent.trim();
            if (t) parts.push(t);
          }
          sibling = sibling.nextSibling;
        }
        rawCommentText = parts.join(' ').trim();
      } else {
        var clone = rightTd.cloneNode(true);
        clone.querySelectorAll('div').forEach(function (d) {
          d.remove();
        });
        rawCommentText = clone.textContent.replace(/\s+/g, ' ').trim();
      }
    }

    var commentText = rawCommentText;
    if (commentText && !commentText.startsWith('"') && !commentText.startsWith('\u201C')) {
      commentText = '"' + commentText + '"';
    }

    var commentKey = authorName + '|' + dateText + '|' + commentText.substring(0, 80);
    if (seenComments[commentKey]) return;
    seenComments[commentKey] = true;

    var cItem = document.createElement('div');
    cItem.className = 'pf-comment-item';

    var photoHtml = '';
    if (photoSrc) {
      var upPhoto = typeof upgradeThumbUrl === 'function' ? upgradeThumbUrl(photoSrc) : photoSrc;
      var linkWrapStart =
        photoHref ?
          '<a href="' + photoHref + '" class="pf-comment-photo-link" style="display:block; width:100%;">'
        : '';
      var linkWrapEnd = photoHref ? '</a>' : '';
      photoHtml =
        linkWrapStart +
        '<img class="pf-comment-photo-thumb" src="' +
        upPhoto +
        '" data-orig-src="' +
        photoSrc +
        '" loading="lazy" alt="" onerror="this.onerror=null; if(this.getAttribute(\'data-orig-src\')){ this.src = this.getAttribute(\'data-orig-src\'); } else { this.style.opacity=\'0.4\'; }">' +
        linkWrapEnd;
    }

    cItem.innerHTML =
      '<div class="pf-comment-header">' +
      '<img class="pf-comment-author-avatar" src="' +
      authorAvatar +
      '" alt="' +
      authorName +
      '" onerror="this.onerror=null;">' +
      '<a href="' +
      authorHref +
      '" class="pf-comment-author-name">' +
      authorName +
      '</a>' +
      '<div class="pf-comment-date">' +
      dateText +
      '</div>' +
      '</div>' +
      '<div class="pf-comment-body">' +
      photoHtml +
      '<div class="pf-comment-text">' +
      commentText +
      '</div>' +
      '</div>';

    cmtListEl.appendChild(cItem);
  });

  if (commentRows.length > 0) {
    feedContainer.appendChild(cmtListEl);
  } else {
    var origText = exppContainer ? (exppContainer.textContent || '').replace(/[\r\n\t]+/g, ' ').trim() : '';
    var msg = origText && origText.toLowerCase().includes('no comments') ? origText : 'No comments yet';
    var emptyState = document.createElement('div');
    emptyState.className = 'pf-feed-empty-state';
    emptyState.innerHTML =
      '<div style="text-align:center; padding: 50px 20px; color: var(--if-text-main); opacity: 0.85;"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom:12px; opacity:0.5;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg><div style="font-size: 15px; font-weight: 600;">' +
      msg +
      '</div></div>';
    feedContainer.appendChild(emptyState);
  }

  // 3. EXTRACT COMMENT FORM — find original form with input[type="submit"], not reconstructed button
  var submitInput = exppContainer ? exppContainer.querySelector('input[type="submit"][name="submit"]') : null;
  var legacyForm = submitInput ? submitInput.closest('form') : null;
  if (!legacyForm) {
    legacyForm =
      exppContainer ? exppContainer.querySelector('form[action*="comment"], form textarea[name="message"]') : null;
    if (legacyForm && legacyForm.tagName !== 'FORM') legacyForm = legacyForm.closest('form');
    if (legacyForm && legacyForm.querySelector('button[type="submit"]')) legacyForm = null;
  }
  if (legacyForm) {
    var formAction = legacyForm.getAttribute('action') || '';
    var hiddenInputs = Array.from(legacyForm.querySelectorAll('input[type="hidden"]'))
      .map(function (i) {
        return '<input type="hidden" name="' + i.name + '" value="' + i.value + '">';
      })
      .join('');
    var commentForm = document.createElement('div');
    commentForm.className = 'pf-comments-form';
    commentForm.innerHTML =
      '<form action="' +
      formAction +
      '" method="POST" style="width: 100%;">' +
      hiddenInputs +
      '<textarea name="message" rows="5" placeholder="Write a comment..." style="width: 100%; padding: 12px 16px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--if-text-main) 8%, transparent); background: var(--if-bg-base); color: var(--if-color-primary); font-family: inherit; font-size: 14px; resize: vertical; box-sizing: border-box;"></textarea>' +
      '<div style="display: flex; justify-content: flex-end; margin-top: 8px;">' +
      '<input type="submit" name="submit" value="Send comment" style="padding: 8px 24px; border-radius: 8px; border: none; background: var(--if-color-primary); color: var(--if-bg-base); font-weight: 600; font-size: 14px; cursor: pointer;">' +
      '</div></form>';
    feedContainer.appendChild(commentForm);
  }

  // 4. EXTRACT PAGINATION
  var pagNav = exppContainer ? extractPaginationNav(exppContainer) : null;
  if (pagNav) feedContainer.appendChild(pagNav);

  // 5. ASSEMBLE AND MOUNT
  var pWrap = createProfileGalleryWrapper('Comments', 'comments-gallery');
  pWrap.wrapper.appendChild(feedContainer);
  pWrap.mount(mainEl);
}

/* =========================================================
   #39 ✅ Distinct class names from #19 Fanbase (.pf-catalog-club-*)
   URL: https://www.imagefap.com/showclubs.php?userid={uid}
   ========================================================= */
function cleanProfileClubsDOM() {
  var path = window.location.pathname.toLowerCase();
  var isClubs = path.includes('showclubs.php') || path.includes('clubs.html') || path.includes('profile.clubs');
  if (!isClubs) return;

  var mainEl = document.getElementById('main') || document.body;
  if (!mainEl || mainEl.getAttribute('data-pf-clubs-cleaned') === 'true') return;
  mainEl.setAttribute('data-pf-clubs-cleaned', 'true');
  document.body.classList.add('pf-clubs-active');

  var exppContainer = document.querySelector('center.expp-container, .expp-container');

  // 1. EXTRACT CLUBS
  var clubsList = [];
  var clubDivs =
    exppContainer ?
      Array.from(exppContainer.querySelectorAll('div[style*="float: left;"], td.blk_clubs:has(img)'))
    : [];
  clubDivs.forEach(function (el) {
    var cImg = el.querySelector('img[src*="/images/"], img');
    var cLinks = Array.from(el.querySelectorAll('a'));
    var cTextLink = cLinks.find(function (a) {
      var t = (a.textContent || '').trim();
      return t.length > 0 && !a.querySelector('img');
    });
    var imgLink = cLinks.find(function (a) {
      return a.querySelector('img');
    });
    var cHref =
      cTextLink ? cTextLink.getAttribute('href')
      : imgLink ? imgLink.getAttribute('href')
      : '#';
    var cName =
      cTextLink ? cTextLink.textContent.trim()
      : cImg && cImg.alt ? cImg.alt.trim()
      : 'Club';
    var cAvatar = cImg ? cImg.src : ifFallBackImage;

    if (
      cName &&
      !clubsList.some(function (x) {
        return x.href === cHref && x.name === cName;
      })
    ) {
      clubsList.push({
        name: cName,
        href: cHref,
        avatar: cAvatar,
      });
    }
  });

  // 2. EXTRACT PAGINATION
  var pagNav = exppContainer ? extractPaginationNav(exppContainer) : null;

  // 3. BUILD MODERN CLUBS CONTAINER
  var feedContainer = document.createElement('div');
  feedContainer.className = 'pf-feed-stream-container';

  if (clubsList.length === 0) {
    var origText = exppContainer ? (exppContainer.textContent || '').replace(/[\r\n\t]+/g, ' ').trim() : '';
    var msg =
      origText && origText.toLowerCase().includes('not a member') ? 'This user is not a member of any clubs'
      : origText && origText.length > 0 && origText.length < 80 ? origText
      : 'This user is not a member of any clubs';

    var emptyState = document.createElement('div');
    emptyState.className = 'pf-clubs-empty-state';
    emptyState.innerHTML =
      '<div style="text-align:center; padding: 50px 20px; color: var(--if-text-main); opacity: 0.85;"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom:12px; opacity:0.5;"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg><div style="font-size: 15px; font-weight: 600;">' +
      msg +
      '</div></div>';
    feedContainer.appendChild(emptyState);
  } else {
    var grid = document.createElement('div');
    grid.className = 'pf-clubs-catalog-grid';

    clubsList.forEach(function (cl) {
      var card = document.createElement('a');
      card.className = 'pf-catalog-club-card';
      card.href = cl.href;
      var upAvatar = typeof upgradeThumbUrl === 'function' ? upgradeThumbUrl(cl.avatar) : cl.avatar;
      card.innerHTML =
        '<img class="pf-catalog-club-avatar" src="' +
        upAvatar +
        '" data-orig-src="' +
        cl.avatar +
        '" alt="' +
        cl.name +
        '" loading="lazy" onerror="this.onerror=null; if(this.getAttribute(\'data-orig-src\')){ this.src = this.getAttribute(\'data-orig-src\'); } else { this.style.opacity=\'0.4\'; }"><div class="pf-catalog-club-name">' +
        cl.name +
        '</div>';
      grid.appendChild(card);
    });

    feedContainer.appendChild(grid);
  }

  if (pagNav) feedContainer.appendChild(pagNav);

  var pWrap = createProfileGalleryWrapper('Clubs', 'clubs-gallery');
  pWrap.wrapper.appendChild(feedContainer);
  pWrap.mount(mainEl);
}

/* =========================================================
   #40 CSS: Section 5N (line 6894–7153)
   URL: https://www.imagefap.com/fanbase.php?userid={uid}
   ========================================================= */
function cleanProfileFanbaseDOM() {
  var path = window.location.pathname.toLowerCase();
  var isFollowing = path.includes('myfanlist.php');
  var isFanbase = path.includes('fanbase.php') || path.includes('fanbase.html') || path.includes('profile.fanbase');
  if (!isFanbase && !isFollowing) return;

  var mainEl = document.getElementById('main') || document.body;
  if (!mainEl || mainEl.getAttribute('data-pf-fanbase-cleaned') === 'true') return;
  mainEl.setAttribute('data-pf-fanbase-cleaned', 'true');
  document.body.classList.add('pf-fanbase-active');

  var exppContainer = document.querySelector('center.expp-container, .expp-container');
  var nativeFanbaseLink = document.querySelector('a[href*="fanbase.php"]');
  var nativeFollowingLink = document.querySelector('a[href*="myfanlist.php"]');
  var fanbaseHref = nativeFanbaseLink ? nativeFanbaseLink.getAttribute('href') : '';
  var followingHref = nativeFollowingLink ? nativeFollowingLink.getAttribute('href') : '';
  if (!fanbaseHref && isFanbase) fanbaseHref = window.location.pathname + window.location.search;
  if (!followingHref && isFollowing) followingHref = window.location.pathname + window.location.search;

  // 1. EXTRACT FANS
  var fansList = [];
  var fanCells = exppContainer ? Array.from(exppContainer.querySelectorAll('td.blk_fanbase, td:has(div.avatar)')) : [];
  fanCells.forEach(function (td) {
    var avatarDiv = td.querySelector('div.avatar');
    if (!avatarDiv) return;

    var uLink = avatarDiv.querySelector('a.gal_title, a[href*="/profile/"], a');
    var uImg = avatarDiv.querySelector('img:not([src*="pm.gif"]):not([src*="online.png"])');
    var countryDiv = avatarDiv.querySelector('.iconCountry, [style*="/images/country/"]');
    var countrySrc = '';
    if (countryDiv) {
      var match = countryDiv.style.backgroundImage || countryDiv.getAttribute('style') || '';
      var urlMatch = match.match(/url\(['"]?([^'")]+)['"]?\)/);
      if (urlMatch) countrySrc = urlMatch[1];
    }
    var pmLink = avatarDiv.querySelector('a[href*="message.php"]');
    var pmHref = pmLink ? pmLink.getAttribute('href') : '';

    var sexDiv = avatarDiv.querySelector('div.sex, .iconSex');
    var gender = null;
    if (sexDiv) {
      var sClass = sexDiv.className || '';
      if (sClass.includes('sexM')) {
        gender = { code: 'M', symbol: '♂', label: 'Male' };
      } else if (sClass.includes('sexF') || sClass.includes('sexW')) {
        gender = { code: 'F', symbol: '♀', label: 'Female' };
      } else if (sClass.includes('sexC')) {
        gender = { code: 'C', symbol: '👥', label: 'Couple' };
      } else if (sClass.includes('sexS')) {
        gender = { code: 'S', symbol: '⚧', label: 'Transsexual' };
      }
    }

    var name = uLink ? uLink.textContent.trim() : 'User';
    var href = uLink ? uLink.getAttribute('href') : '#';
    var avatar = uImg ? uImg.src : ifFallBackImage;

    if (
      name &&
      !fansList.some(function (x) {
        return x.name === name;
      })
    ) {
      fansList.push({
        name: name,
        href: href,
        avatar: avatar,
        countrySrc: countrySrc,
        gender: gender,
        pmHref: pmHref,
      });
    }
  });

  // 2. EXTRACT PAGINATION
  var pagNav = exppContainer ? extractPaginationNav(exppContainer) : null;

  // 3. BUILD MODERN FANBASE CONTAINER
  var feedContainer = document.createElement('div');
  feedContainer.className = 'pf-feed-stream-container';

  if (fansList.length === 0) {
    var origText = exppContainer ? (exppContainer.textContent || '').replace(/[\r\n\t]+/g, ' ').trim() : '';
    var msg =
      origText && origText.toLowerCase().includes(isFollowing ? 'following' : 'fanbase') ? origText
      : isFollowing ? 'Not following anyone yet'
      : 'This user has no fanbase members yet';
    var emptyState = document.createElement('div');
    emptyState.className = 'pf-fanbase-empty-state';
    emptyState.innerHTML =
      '<div style="text-align:center; padding: 50px 20px; color: var(--if-text-main); opacity: 0.85;"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom:12px; opacity:0.5;"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg><div style="font-size: 15px; font-weight: 600;">' +
      msg +
      '</div></div>';
    feedContainer.appendChild(emptyState);
  } else {
    var grid = document.createElement('div');
    grid.className = 'pf-fanbase-catalog-grid';

    fansList.forEach(function (fan) {
      var card = document.createElement('div');
      card.className = 'pf-catalog-member-card';
      var upAvatar = typeof upgradeThumbUrl === 'function' ? upgradeThumbUrl(fan.avatar) : fan.avatar;

      var avatarWrap = document.createElement('div');
      avatarWrap.className = 'pf-catalog-member-avatar-wrap';
      var avatarLink = document.createElement('a');
      avatarLink.className = 'pf-catalog-member-avatar-link';
      avatarLink.href = fan.href;
      var avatarImage = document.createElement('img');
      avatarImage.className = 'pf-catalog-member-avatar';
      avatarImage.src = upAvatar;
      avatarImage.setAttribute('data-orig-src', fan.avatar);
      avatarImage.alt = fan.name + "'s profile";
      avatarImage.loading = 'lazy';
      avatarImage.onerror = function () {
        var originalSource = this.getAttribute('data-orig-src');
        if (originalSource && this.src !== originalSource) {
          this.src = originalSource;
        } else {
          this.onerror = null;
          this.style.opacity = '0.4';
        }
      };
      avatarLink.appendChild(avatarImage);
      avatarWrap.appendChild(avatarLink);
      card.appendChild(avatarWrap);

      var nameLink = document.createElement('a');
      nameLink.className = 'pf-catalog-member-name';
      nameLink.href = fan.href;
      nameLink.title = fan.name;
      nameLink.textContent = fan.name;
      card.appendChild(nameLink);

      var actions = document.createElement('div');
      actions.className = 'pf-fanbase-actions';

      var flagAction = document.createElement('span');
      flagAction.className = 'pf-fanbase-action is-static' + (fan.countrySrc ? '' : ' is-muted');
      flagAction.title = fan.countrySrc ? 'Country' : 'Country not specified';
      flagAction.innerHTML = fan.countrySrc
        ? '<img src="' + fan.countrySrc + '" alt="">'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path></svg>';
      actions.appendChild(flagAction);

      var messageAction = document.createElement(fan.pmHref ? 'a' : 'span');
      messageAction.className = 'pf-fanbase-action' + (fan.pmHref ? '' : ' is-static is-muted');
      messageAction.title = fan.pmHref ? 'Send message' : 'Messaging unavailable';
      if (fan.pmHref) messageAction.href = fan.pmHref;
      messageAction.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="m3 7 9 6 9-6"></path></svg>';
      actions.appendChild(messageAction);

      var sexAction = document.createElement('span');
      sexAction.className = 'pf-fanbase-action pf-fanbase-action-sex is-static' +
        (fan.gender ? ' is-' + fan.gender.code : ' is-muted');
      sexAction.title = fan.gender ? fan.gender.label : 'Sex not specified';
      sexAction.textContent = fan.gender ? fan.gender.symbol : '—';
      actions.appendChild(sexAction);

      card.appendChild(actions);

      grid.appendChild(card);
    });

    feedContainer.appendChild(grid);
  }

  if (pagNav) feedContainer.appendChild(pagNav);

  var pWrap = createProfileGalleryWrapper(isFollowing ? "People I'm Following" : 'My Fanbase', 'fanbase-gallery');
  var fanbaseSwitcher = document.createElement('nav');
  fanbaseSwitcher.className = 'pf-fanbase-switcher';
  fanbaseSwitcher.setAttribute('aria-label', 'Fanbase sections');
  [
    { label: 'My Fanbase', href: fanbaseHref, active: !isFollowing },
    { label: "People I'm Following", href: followingHref, active: isFollowing },
  ].forEach(function (tab) {
    if (!tab.href) return;
    var tabLink = document.createElement('a');
    tabLink.className = 'pf-fanbase-switcher-tab' + (tab.active ? ' is-active' : '');
    tabLink.href = tab.href;
    tabLink.textContent = tab.label;
    if (tab.active) tabLink.setAttribute('aria-current', 'page');
    fanbaseSwitcher.appendChild(tabLink);
  });
  if (fanbaseSwitcher.children.length > 0) pWrap.wrapper.appendChild(fanbaseSwitcher);
  pWrap.wrapper.appendChild(feedContainer);
  // Hide only the exact legacy Fanbase container after its replacement is ready.
  // Do not hide broader profile/page containers that may hold other functionality.
  if (exppContainer && exppContainer.parentNode) {
    exppContainer.parentNode.insertBefore(pWrap.wrapper, exppContainer);
    exppContainer.style.setProperty('display', 'none', 'important');
  } else {
    pWrap.mount(mainEl);
  }
}

/* =========================================================
   #42 ✅ RESOLVED: Compound selectors (.pf-fav.pf-favorites)
   URL: https://www.imagefap.com/profile/{username}/favorites
   ========================================================= */
