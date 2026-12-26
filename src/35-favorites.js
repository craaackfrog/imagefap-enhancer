function cleanFavoritesPageDOM() {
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

    // Gallery Overview is the native folder-tree header, not a regular folder row.
    if (isUserGallery && folderId === '0') return;

    var isCurrent =
      !isOverviewMode && currentFolderId ?
        folderId === currentFolderId ||
        fHref.includes('folderid=' + currentFolderId) ||
        fHref.includes('/organizer/' + currentFolderId)
      : false;

    // Find child galleries for this folder (from inside div#ug_[id] or next siblings)
    var childGalleries = [];
    var subDiv = folderId ? td.querySelector('#ug_' + folderId) : td.querySelector('div[id^="ug_"]');
    var emptyFolderListLink = subDiv ? Array.from(subDiv.querySelectorAll('a')).find(function (link) {
      return /view\s+list\s+of\s+pics/i.test((link.textContent || '').replace(/\s+/g, ' ').trim());
    }) : null;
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
        emptyFolderListHref: emptyFolderListLink ? (emptyFolderListLink.getAttribute('href') || '') : '',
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
    // Keep the native Overview (folderid=0) out of Gallery right-side cards.
    if (isUserGallery && /[?&]folderid=0(?:&|$)/i.test(href || '')) return;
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
    var galleryRow = gLink.closest('tr');
    var galleryTable = galleryRow.closest('table');
    var headers = galleryTable?.querySelectorAll(':scope > :is(thead, tbody) > tr > :is(th, td.blk_galleries_hdr)');
    var countHeader = Array.from(headers || []).find(function (cell) {
      return /^images$/i.test(cell.textContent.trim()) || cell.querySelector('a[href*="sort=pics"]');
    });
    var countText = countHeader ? (galleryRow.cells[countHeader.cellIndex]?.textContent.trim() || '') : '';
    var count = /^(?:\d+|\d{1,3}(?:[,\s]\d{3})+)$/.test(countText) ? countText : '';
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

  // Favorites folder image-list mode: native page content is title, images, and pagination.
  var favoriteFolderImages = [];
  var favoriteFolderTitle = '';
  if (!isUserGallery && currentFolderId) {
    var titleAnchor = Array.from(exppContainer.querySelectorAll('table[width="350"] a[href*="folderid="]')).find(function (link) {
      return (link.getAttribute('href') || '').includes('folderid=' + currentFolderId);
    });
    favoriteFolderTitle = titleAnchor ? (titleAnchor.textContent || '').trim() : (activeFolder ? activeFolder.name : 'Favorites');

    Array.from(exppContainer.querySelectorAll('td[id^="img-"]')).forEach(function (cell) {
      var photoLink = cell.querySelector('a[href*="/photo/"]');
      var photoImg = photoLink ? photoLink.querySelector('img') : null;
      if (!photoLink || !photoImg) return;
      var photoHref = photoLink.getAttribute('href') || '';
      var photoSrc =
        photoImg.getAttribute('data-src') ||
        photoImg.getAttribute('data-original') ||
        photoImg.getAttribute('src') ||
        photoImg.src ||
        '';
      if (!photoHref || !photoSrc || favoriteFolderImages.some(function (item) { return item.href === photoHref; })) return;
      favoriteFolderImages.push({
        href: photoHref,
        src: photoSrc,
        alt: photoImg.getAttribute('alt') || favoriteFolderTitle
      });
    });
  }
  var isFavoritesFolderImageList = !isUserGallery && favoriteFolderImages.length > 0;

  // 3. BUILD MODERN 2-COLUMN FAVORITES/GALLERIES LAYOUT
  var favContainer = document.createElement('div');
  favContainer.className = 'pf-fav pf-fav-container ' + (isUserGallery ? 'pf-gallery' : 'pf-favorites');

  // Shared Sidebar Builder
  var sidebar = buildProfileFolderSidebar(overviewLink, foldersList, isUserGallery ? 'Gallery' : 'Favorite', !isUserGallery);
  favContainer.appendChild(sidebar);

  // Right Content Area
  var contentArea = document.createElement('div');
  contentArea.className = 'pf-fav-content';

  // Extract User Name for Author Badge
  var headerHdrEl = document.querySelector('div.blk_header_hdr b, td.blk_header_hdr b, div.blk_profile_hdr b');
  var headerUserName = headerHdrEl ? headerHdrEl.textContent.replace(/'s profile/i, '').trim() : '';
  if (!headerUserName && currentParams.get('user')) headerUserName = currentParams.get('user');

  // Galleries retain native sort choices only; Favorites intentionally has no toolbar.
  if (isUserGallery && sortLinksData.length > 0) {
    var toolbar = document.createElement('div');
    toolbar.className = 'pf-fav-toolbar';

    var sortHtml = '';
    if (sortLinksData.length > 0) {
      sortHtml =
        '<div class="pf-fav-sort-group">' +
        sortLinksData
          .map(function (s) {
            return (
              '<a href="' +
              s.href +
              '" class="pf-fav-sort-link ' +
              (s.isActive ? 'active' : '') +
              '">' +
              s.name +
              '</a>'
            );
          })
          .join('') +
        '</div>';
    }

    toolbar.innerHTML = sortHtml;
    contentArea.appendChild(toolbar);
  }

  // Render View (Favorites folder image list, overview cards, or gallery preview cards)
  if (isFavoritesFolderImageList) {
    var imageListTitle = document.createElement('h2');
    imageListTitle.className = 'pf-fav-image-list-title';
    imageListTitle.textContent = favoriteFolderTitle || 'Favorites';
    contentArea.appendChild(imageListTitle);

    var imageListGrid = document.createElement('div');
    imageListGrid.className = 'pf-fav-image-list-grid';
    favoriteFolderImages.forEach(function (photo) {
      var photoCard = document.createElement('div');
      photoCard.className = 'pf-fav-image-list-card';
      var photoThumbLink = document.createElement('a');
      photoThumbLink.className = 'pf-fav-image-list-thumb';
      photoThumbLink.href = photo.href;
      var photoImage = document.createElement('img');
      photoImage.src = upgradeThumbUrl(photo.src);
      photoImage.setAttribute('data-orig-src', photo.src);
      photoImage.alt = photo.alt;
      photoImage.loading = 'lazy';
      photoImage.onerror = function () {
        if (this.getAttribute('data-orig-src') && this.src !== this.getAttribute('data-orig-src')) {
          this.src = this.getAttribute('data-orig-src');
        } else {
          this.style.opacity = '0.4';
        }
      };
      photoThumbLink.appendChild(photoImage);
      photoCard.appendChild(photoThumbLink);

      var openImageLink = document.createElement('a');
      openImageLink.className = 'pf-fav-image-open-btn';
      openImageLink.href = photo.href;
      openImageLink.textContent = '[ Open image ]';
      openImageLink.addEventListener('click', function (event) {
        event.stopPropagation();
      });
      photoCard.appendChild(openImageLink);
      imageListGrid.appendChild(photoCard);
    });
    contentArea.appendChild(imageListGrid);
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
    // Render Top Folder Hero Banner (#7) with Hybrid (1 + 2) Design
    if (topFolderHero) {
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
          '<div class="pf-fav-hero-desc"><span class="pf-hero-desc-quote">“</span>' +
          topFolderHero.desc +
          '<span class="pf-hero-desc-quote">”</span></div>'
        : '') +
        (profileStatsHtml ?
          '<div class="pf-fav-hero-badges-row" style="margin-top:0px; margin-bottom:12px;">' +
          profileStatsHtml +
          '</div>'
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
      contentArea.appendChild(heroCard);
    }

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
  if (pagNav) contentArea.appendChild(pagNav);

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
  setupCatalogDownloadSelection(favContainer);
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

