function cleanVideoDOM() {
  var path = window.location.pathname.toLowerCase();
  var isProfileVideoPage =
    path.includes('showvideos.php') || path.includes('profile.video.html') || path.includes('profile.video');

  if (isProfileVideoPage) {
    document.body.classList.add('pf-videos-active');
  }

  var videoTables = document.querySelectorAll('table.blk_videos, div.blk_videos:not(.expp-container)');
  if (!videoTables || videoTables.length === 0) {
    if (isProfileVideoPage) {
      videoTables = document.querySelectorAll('div.blk_videos, .expp-container');
    }
  }
  if (!videoTables || videoTables.length === 0) return;

  videoTables.forEach(function (table) {
    if (table.getAttribute('data-pf-cleaned') === 'true') return;

    var thumbImgs = table.querySelectorAll('img');
    var cards = [];
    var seenVids = new Set();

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
      var row = cell ? cell.closest('tr') : null;

      // 1. Extract title using vidKey across document OR adjacent elements
      var titleText = '';

      // A. Query any link across page containing the numeric ID (excluding thumbnail img links)
      if (vidKey && vidKey.length >= 3) {
        var vidLinks = document.querySelectorAll('a[href*="' + vidKey + '"]');
        vidLinks.forEach(function (a) {
          if (!titleText || titleText.toLowerCase() === 'video') {
            if (!a.querySelector('img')) {
              var boldChild = a.querySelector('b, strong');
              var rawTxt = (boldChild ? boldChild.textContent : a.textContent || '').replace(/[\r\n\t]+/g, ' ').trim();
              if (rawTxt.length > 0 && rawTxt.toLowerCase() !== 'video') {
                titleText = rawTxt;
              }
            }
          }
        });
      }

      // B. Check text in cell or sibling rows if still empty
      if (!titleText || titleText.toLowerCase() === 'video') {
        if (cell) {
          var boldEl = cell.querySelector('b, strong');
          if (boldEl) {
            var bTxt = (boldEl.textContent || '').replace(/[\r\n\t]+/g, ' ').trim();
            if (bTxt.length > 0 && bTxt.toLowerCase() !== 'video' && !bTxt.match(/^\d{1,3}:\d{2}$/)) {
              titleText = bTxt;
            }
          }
        }
      }

      // C. Check title / alt attributes
      if (!titleText || titleText.toLowerCase() === 'video') {
        titleText =
          thumbAnchor.getAttribute('title') || (img ? img.getAttribute('alt') || img.getAttribute('title') : '') || '';
      }

      // D. Sanitize titleText (strip duration timestamps and relative/calendar dates)
      if (titleText) {
        titleText = titleText
          .replace(/\b\d{1,3}:\d{2}(?::\d{2})?\b/gi, '')
          .replace(/\b\d{1,2}\s+[A-Za-z]{3},?\s+\d{4}\b/gi, '')
          .replace(/\b\d+\s+(?:days?|hours?|mins?|weeks?|months?|years?|secs?)\s+ago\b/gi, '')
          .replace(/[\s\-\|]+$/, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
      }
      if (!titleText) titleText = 'Video';

      // 2. Extract duration and date using regex
      var searchScopeText = (cell ? cell.textContent : '') + ' ' + (row ? row.textContent : '');

      var durMatch = searchScopeText.match(/\b(\d{1,3}:\d{2}(?::\d{2})?)\b/);
      var duration = durMatch ? durMatch[1] : '';

      var dateMatch = searchScopeText.match(
        /\b(\d{1,2}\s+[A-Za-z]{3},?\s+\d{4}|\d+\s+(?:days?|hours?|mins?|weeks?|months?|years?|secs?)\s+ago)\b/i,
      );
      var dateText = dateMatch ? dateMatch[1] : '';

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

    if (cards.length > 0) {
      table.setAttribute('data-pf-cleaned', 'true');
      var grid = document.createElement('div');
      grid.className = 'pf-videos-grid';
      cards.forEach(function (c) {
        grid.appendChild(c);
      });

      var container = grid;
      if (isProfileVideoPage) {
        var wrapper = document.createElement('div');
        wrapper.className = 'pf-videos-main-container';
        wrapper.appendChild(grid);
        container = wrapper;
      }

      if (typeof table.replaceWith === 'function') {
        table.replaceWith(container);
      } else if (table.parentNode) {
        table.parentNode.replaceChild(container, table);
      }
    }
  });
}

function extractGalleryHeroData(galleryTitle, uploaderName, uploaderHref, avatarSrc, catsHtml) {
  var galleryEl = document.getElementById('gallery');
  var photoCount = galleryEl?.querySelectorAll('.pf-gallery-photo-card').length || 0;

  var viewsEl = document.querySelector('#img_views, [id*="views"]');
  var totalViews = viewsEl ? viewsEl.textContent.trim().replace(/[^\d,]/g, '') : '0';

  var favsEl = document.querySelector('#img_favs, [id*="fav"]');
  var totalFavs = favsEl ? favsEl.textContent.trim().replace(/[^\d,]/g, '') : '0';

  var dateAddedEl = document.getElementById('img_added') || document.querySelector('[id*="added"]');
  var dateAdded = dateAddedEl ? dateAddedEl.textContent.trim() : '';

  var catLinks = [];
  if (catsHtml) {
    var tempDiv = document.createElement('div');
    tempDiv.innerHTML = catsHtml;
    tempDiv.querySelectorAll('a').forEach(function (a) {
      catLinks.push({ name: a.textContent.trim(), href: a.getAttribute('href') || '#' });
    });
  }

  var statItems = [
    { label: 'Photos', val: photoCount.toLocaleString() },
    { label: 'Views', val: totalViews || '0' },
    { label: 'Favorites', val: totalFavs || '0' },
    { label: 'Added', val: dateAdded || 'N/A' },
  ];

  var metaTags = catLinks.slice(0, 6).map(function (c) {
    return c.name;
  });

  return {
    avatar: {
      src: avatarSrc || ifFallBackImage,
      alt: galleryTitle || 'Gallery',
    },
    title: {
      text: galleryTitle || 'Gallery',
      subtext: 'Uploaded by ' + (uploaderName || 'Unknown'),
      badges:
        uploaderName ?
          [
            {
              text: uploaderName,
              href: uploaderHref,
              icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
            },
          ]
        : [],
    },
    metaTags: metaTags,
    actions: [],
    stats: statItems,
  };
}

/* =========================================================
   #29 JS: enhanceVideoPageHeader() — #10 R1-R3
   URL: https://www.imagefap.com/video.php?vid={vid}
   ========================================================= */
function enhanceVideoPageHeader() {
  if (
    !window.location.pathname.toLowerCase().includes('video.php') &&
    !window.location.pathname.toLowerCase().includes('viewvideo.php')
  ) {
    return;
  }

  var headerCard =
    document.querySelector('#main center > table:has(h1)') ||
    document.querySelector('#main center > table[height="60"]') ||
    document.querySelector('.fap-video-header-card');
  if (!headerCard || headerCard.getAttribute('data-pf-header-enhanced') === 'true') return;
  headerCard.setAttribute('data-pf-header-enhanced', 'true');
  headerCard.classList.add('fap-video-header-card');

  // Extract avatar
  var avatarImg = headerCard.querySelector('td img');
  var avatarSrc = avatarImg ? avatarImg.getAttribute('src') : '';

  // Extract metadata
  var dateAddedEl = document.getElementById('img_added');
  var dateAdded = dateAddedEl ? dateAddedEl.textContent.trim() : '';

  var durationEl = document.getElementById('vid_duration');
  var duration = durationEl ? durationEl.textContent.trim() : '';

  var titleEl = headerCard.querySelector('h1 font') || headerCard.querySelector('h1');
  var title = titleEl ? titleEl.textContent.trim() : '';

  // Extract uploader link & name
  var uploaderName = '';
  var uploaderHref = '#';
  var uploaderLink =
    document.querySelector('.image_info a[href*="profile.php"]') || headerCard.querySelector('a[href*="profile.php"]');
  if (uploaderLink) {
    uploaderName = uploaderLink.textContent.trim();
    uploaderHref = uploaderLink.getAttribute('href');
  } else {
    var rawText = headerCard.textContent;
    var match = rawText.match(/Uploaded by\s+([^\s\n\r]+)/i);
    if (match) {
      uploaderName = match[1];
      uploaderHref = 'https://www.imagefap.com/profile.php?user=' + encodeURIComponent(uploaderName);
    }
  }

  // Extract navigation buttons
  var navLinks = [];
  var mnuTds = headerCard.querySelectorAll('tr:last-child td.mnu0 a');
  mnuTds.forEach(function (a) {
    var isVideos = a.querySelector('u') || a.textContent.trim().toLowerCase() === 'videos';
    navLinks.push({
      text: a.textContent.trim(),
      href: a.getAttribute('href') || '#',
      isActive: isVideos,
    });
  });

  // Rebuild the unified card layout with full-height avatar
  headerCard.innerHTML = `
    <div class="fap-video-card-inner">
      <div class="fap-video-avatar-col">
        <a href="${uploaderHref}"><img src="${avatarSrc}" alt="${uploaderName}" class="fap-video-avatar-img" /></a>
      </div>
      <div class="fap-video-content-col">
        <div class="fap-video-meta-row">
          <div class="fap-video-meta-left">
            <div class="fap-meta-item">
              <span class="fap-meta-label">TITLE:</span>
              <span class="fap-meta-val fap-meta-title">${title}</span>
            </div>
            <div class="fap-meta-item">
              <span class="fap-meta-label">UPLOADER:</span>
              <span class="fap-meta-val fap-meta-uploader"><a href="${uploaderHref}">${uploaderName}</a></span>
            </div>
          </div>
          <div class="fap-video-meta-right">
            <div class="fap-meta-item">
              <span class="fap-meta-label">DATE ADDED:</span>
              <span class="fap-meta-val">${dateAdded}</span>
            </div>
            <div class="fap-meta-item">
              <span class="fap-meta-label">DURATION:</span>
              <span class="fap-meta-val">${duration}</span>
            </div>
          </div>
        </div>
        <div class="fap-video-nav-row">
          ${navLinks
            .map(
              (link) => `
            <a href="${link.href}" class="fap-video-nav-btn ${link.isActive ? 'fap-nav-active' : ''}">${link.text}</a>
          `,
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  // Safely remove bottom metadata table from DOM
  document.querySelectorAll('.image_info, #img_description').forEach(function (el) {
    el.remove();
  });
}

/* =========================================================
   #30 JS: cleanGalleryReorderDOM() — single-gallery reorder mode
   Uses the native image ids and ImageFap reorder endpoint.
   ========================================================= */
function cleanGalleryReorderDOM() {
  var params = new URLSearchParams(window.location.search);
  if (params.get('reorder') !== '1' || document.getElementById('pf-reorder-workspace')) return false;

  var nativeList = document.getElementById('boxes');
  if (!nativeList) return false;

  var gid = params.get('gid') || '';
  if (!gid) {
    var gidInput = document.getElementById('galleryid_input');
    if (gidInput) gid = gidInput.value || '';
  }
  if (!gid) {
    var pathMatch = window.location.pathname.match(/\/(?:gallery|pictures)\/(\d+)/i);
    if (pathMatch) gid = pathMatch[1];
  }
  if (!gid) return false;

  var items = Array.from(nativeList.children).map(function (item) {
    var img = item.querySelector('img');
    return {
      id: item.id || '',
      src: img ? (img.currentSrc || img.src || '') : '',
      alt: img ? (img.alt || '') : ''
    };
  }).filter(function (item) { return item.id && item.src; });
  if (!items.length) return false;

  var nativeForm = nativeList.closest('form');
  var finishLink = nativeForm ? nativeForm.querySelector('a[href]') : null;
  var finishHref = finishLink ? finishLink.href : (window.location.pathname + '?gid=' + encodeURIComponent(gid));
  var workspace = document.createElement('section');
  workspace.id = 'pf-reorder-workspace';
  workspace.className = 'pf-gallery-grid-container pf-reorder-workspace';
  workspace.innerHTML = '<div class="pf-gallery-toolbar-wrap"><div class="pf-gallery-toolbar"><div class="pf-toolbar-left-group"><a class="pf-gallery-back-btn" href="' + finishHref + '">Finished reordering</a></div><div class="pf-toolbar-right-group"><span class="pf-reorder-status" aria-live="polite">Ready to reorder ' + items.length + ' images.</span></div></div><div class="pf-gallery-desc-banner pf-reorder-heading"><div><p class="pf-reorder-title">Reorder gallery images</p><p class="pf-reorder-instruction">Drag a thumbnail to a new position. Each drop saves the order to ImageFap.</p></div></div></div><div class="pf-reorder-grid" role="list"></div>';

  var grid = workspace.querySelector('.pf-reorder-grid');
  var status = workspace.querySelector('.pf-reorder-status');
  var dragged = null;

  function refreshIndexes() {
    Array.from(grid.children).forEach(function (item, index) {
      var label = item.querySelector('.pf-reorder-index');
      if (label) label.textContent = String(index + 1);
    });
  }

  function persistOrder() {
    var order = Array.from(grid.children).map(function (item) { return item.dataset.photoId; }).join(',');
    status.dataset.state = '';
    status.textContent = 'Saving order…';
    fetch('/reorder_gallery.php?gid=' + encodeURIComponent(gid), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: 'order=' + encodeURIComponent(order)
    }).then(function (response) {
      if (!response.ok) throw new Error('ImageFap returned ' + response.status);
      return response.text();
    }).then(function () {
      status.dataset.state = 'saved';
      status.textContent = 'Order saved to ImageFap.';
    }).catch(function () {
      status.dataset.state = 'error';
      status.textContent = 'Could not save the order. Your visible order is unchanged; try the drop again.';
    });
  }

  items.forEach(function (item) {
    var tile = document.createElement('div');
    tile.className = 'pf-reorder-item';
    tile.dataset.photoId = item.id;
    tile.draggable = true;
    tile.setAttribute('role', 'listitem');
    tile.setAttribute('aria-grabbed', 'false');
    var image = document.createElement('img');
    image.src = item.src;
    image.alt = item.alt || 'Gallery image ' + item.id;
    var index = document.createElement('span');
    index.className = 'pf-reorder-index';
    tile.appendChild(image);
    tile.appendChild(index);
    tile.addEventListener('dragstart', function (event) {
      dragged = tile;
      tile.setAttribute('aria-grabbed', 'true');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', item.id);
    });
    tile.addEventListener('dragend', function () {
      if (dragged) dragged.setAttribute('aria-grabbed', 'false');
      dragged = null;
    });
    tile.addEventListener('dragover', function (event) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    });
    tile.addEventListener('drop', function (event) {
      event.preventDefault();
      if (!dragged || dragged === tile) return;
      var bounds = tile.getBoundingClientRect();
      if (event.clientX < bounds.left + bounds.width / 2) grid.insertBefore(dragged, tile);
      else grid.insertBefore(dragged, tile.nextSibling);
      refreshIndexes();
      persistOrder();
    });
    grid.appendChild(tile);
  });
  refreshIndexes();

  if (nativeForm && nativeForm.parentNode) {
    nativeForm.parentNode.insertBefore(workspace, nativeForm);
    nativeForm.style.display = 'none';
  } else {
    nativeList.parentNode.insertBefore(workspace, nativeList);
    nativeList.style.display = 'none';
  }
  var nativeClose = document.querySelector('#gallery > div[style*="float:right"]');
  if (nativeClose) nativeClose.style.display = 'none';
  return true;
}

/* =========================================================
   #31 JS: enhanceGalleryPageHeader() — #4 + #7 R1-R2
   URL: https://www.imagefap.com/gallery/{galleryID}
   ========================================================= */
function enhanceGalleryPageHeader() {
  var path = window.location.pathname.toLowerCase();
  if (
    path.includes('profile') ||
    path.includes('showfavorites') ||
    path.includes('usergallery') ||
    path.includes('fav.page')
  ) {
    return;
  }

  var isGalleryPage =
    path.includes('/pictures/') ||
    path.includes('/gallery/') ||
    path.includes('grandchild.fav.html') ||
    path.includes('picture.gallery.html') ||
    (path.includes('gallery.php') && window.location.search.includes('gid=')) ||
    (path.includes('gallery.html') && !path.includes('profile.gallery'));

  if (!isGalleryPage) return;

  var menubarEl = document.getElementById('menubar');
  var headerCard =
    (menubarEl ? menubarEl.closest('table[width="745"]') || menubarEl.closest('div#menubar') : null) ||
    document.querySelector('table[width="745"]') ||
    document.querySelector('#main center > table') ||
    menubarEl;
  if (!headerCard && !menubarEl) return;
  if (headerCard && headerCard.getAttribute('data-pf-header-enhanced') === 'true') return;
  if (headerCard) headerCard.setAttribute('data-pf-header-enhanced', 'true');

  var headerContext = menubarEl || headerCard;

  // Extract cover/avatar image
  var avatarSrc = '';
  var avatarImg = menubarEl ? menubarEl.querySelector('img') : null;
  if (avatarImg) {
    var src = avatarImg.getAttribute('src') || avatarImg.src || '';
    if (src && !src.includes('ajax-loader')) avatarSrc = src;
  }
  // Fallback: first gallery photo thumbnail
  if (!avatarSrc) {
    var firstThumb = document.querySelector('#gallery img[src*="/images/mini/"], img[src*="/images/mini/"], img[src*="/images/thumb/"]');
    if (firstThumb) {
      var tSrc = firstThumb.getAttribute('src') || firstThumb.src || '';
      if (tSrc) avatarSrc = tSrc;
    }
  }
  if (avatarSrc) avatarSrc = upgradeThumbUrl(avatarSrc);

  // Extract gallery title
  var titleEl =
    (menubarEl ? menubarEl.querySelector('font[size="4"]') : null) ||
    (headerCard ? headerCard.querySelector('font[size="4"]') : null);
  var galleryTitle = titleEl ? titleEl.textContent.replace(/[\r\n\t]+/g, ' ').trim() : '';

  // Fallback: derive title from URL path /pictures/{gid}/{Gallery_Title} or document.title
  if (!galleryTitle || galleryTitle.toLowerCase().includes('users who added')) {
    var pathParts = window.location.pathname.split('/');
    if (pathParts.length >= 4 && pathParts[1] === 'pictures' && pathParts[3]) {
      galleryTitle = decodeURIComponent(pathParts[3]).replace(/[\r\n\t]+/g, ' ').trim();
    } else if (document.title) {
      var docTitle = document.title.replace(/\s*-\s*ImageFap.*$/i, '').trim();
      if (docTitle && !docTitle.toLowerCase().includes('users who added')) {
        galleryTitle = docTitle;
      }
    }
  }

  // Extract uploader
  var uploaderEl = menubarEl ? menubarEl.querySelector('font[size="3"]') : (headerCard ? headerCard.querySelector('font[size="3"]') : null);
  var uploaderText = uploaderEl ? uploaderEl.textContent.trim() : '';
  var uploaderName = '';
  var uploaderHref = '#';

  if (uploaderText) {
    var match = uploaderText.match(/Uploaded by\s+([^\s\n\r]+)/i);
    if (match) {
      uploaderName = match[1];
      uploaderHref = 'https://www.imagefap.com/profile.php?user=' + encodeURIComponent(uploaderName);
    }
  }

  if (!uploaderName) {
    var uploaderLink =
      (menubarEl ? menubarEl.querySelector('a[href*="profile.php?user="]') : null) ||
      document.querySelector('a[href*="profile.php?user="]');
    if (uploaderLink) {
      uploaderHref = uploaderLink.getAttribute('href');
      var matchUser = uploaderHref.match(/user=([^&]+)/i);
      uploaderName = matchUser ? decodeURIComponent(matchUser[1]) : uploaderLink.textContent.trim();
    }
  }

  // Extract gallery upload date
  var dateAddedEl = document.getElementById('img_added') || document.querySelector('[id*="added"]');
  var dateAdded = dateAddedEl ? dateAddedEl.textContent.trim() : '';
  if (!dateAdded && headerContext) {
    var dateMatch = headerContext.textContent.match(/(?:added|uploaded)\s*(?:on)?\s*([A-Za-z]{3}\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})/i);
    if (dateMatch) dateAdded = dateMatch[1];
  }

  // Extract Categories and Tags
  var cntCats = document.getElementById('cnt_cats');
  var cntTags = document.getElementById('cnt_tags');
  var categoryLinks = [];
  var tagLinks = [];
  var seenCategoryNames = new Set();
  var seenTagNames = new Set();
  if (cntCats) {
    cntCats.querySelectorAll('a').forEach(function (a) {
      var name = (a.textContent || '').trim();
      var href = a.getAttribute('href') || '#';
      if (name && !seenCategoryNames.has(name.toLowerCase())) {
        seenCategoryNames.add(name.toLowerCase());
        categoryLinks.push({ name: name, href: href });
      }
    });
  }
  if (cntTags) {
    cntTags.querySelectorAll('a').forEach(function (a) {
      var name = (a.textContent || '').trim();
      var href = a.getAttribute('href') || '#';
      if (name && !seenTagNames.has(name.toLowerCase())) {
        seenTagNames.add(name.toLowerCase());
        tagLinks.push({ name: name, href: href });
      }
    });
  }

  // Extract Nav buttons
  var navLinks = [];
  var mnuTds = headerContext.querySelectorAll('td.mnu0 a');
  mnuTds.forEach(function (a) {
    var text = (a.textContent || '').trim();
    var href = a.getAttribute('href') || '#';
    if (text) {
      var isGalleries = text.toLowerCase() === 'galleries';
      navLinks.push({ text: text, href: href, isActive: isGalleries });
    }
  });

  if (navLinks.length === 0 && uploaderHref && uploaderHref !== '#') {
    var uIdParam = uploaderHref.includes('user=') ? uploaderHref.split('user=')[1] : '';
    navLinks = [
      { text: 'Profile', href: 'https://www.imagefap.com/profile.php?user=' + uIdParam, isActive: false },
      { text: 'Galleries', href: 'https://www.imagefap.com/usergallery.php?user=' + uIdParam, isActive: true },
      { text: 'Videos', href: 'https://www.imagefap.com/showvideos.php?user=' + uIdParam, isActive: false },
      { text: 'Favorites', href: 'https://www.imagefap.com/showfavorites.php?user=' + uIdParam, isActive: false },
      { text: 'Fanbase', href: 'https://www.imagefap.com/fanbase.php?user=' + uIdParam, isActive: false },
      { text: 'Clubs', href: 'https://www.imagefap.com/showclubs.php?user=' + uIdParam, isActive: false },
      { text: 'Comments', href: 'https://www.imagefap.com/comments.php?user=' + uIdParam, isActive: false },
      { text: 'Blog', href: 'https://www.imagefap.com/blog.php?user=' + uIdParam, isActive: false },
      { text: 'Chat', href: 'https://mm.imagefap.com', isActive: false },
    ];
  }

  var categoriesHtml = categoryLinks
    .map(function (c) {
      return '<a href="' + c.href + '" class="pf-gallery-cat-pill">' + c.name + '</a>';
    })
    .join('');
  var tagsHtml = tagLinks
    .map(function (tag) {
      return '<a href="' + tag.href + '" class="pf-gallery-tag-pill">' + tag.name + '</a>';
    })
    .join('');
  var nativeFavoriteContainer =
    document.getElementById('favorites_container') ||
    document.querySelector('[id*="favorites_container"]') ||
    document.querySelector('[id*="favorites"]');

  var navHtml = navLinks
    .map(function (l) {
      return (
        '<a href="' +
        l.href +
        '" class="pf-profile-nav-btn pf-profile-nav-tab ' +
        (l.isActive ? 'pf-nav-active active' : '') +
        '">' +
        l.text +
        '</a>'
      );
    })
    .join('');

  var navRow = document.createElement('div');
  navRow.className = 'pf-profile-nav-row';
  navRow.innerHTML = navHtml;

  // Extract Rating, Votes & Stars from legacy table
  var ratingScoreText = '';
  var voteCountText = '';
  var ratingNum = 0;
  var filledStarCount = 0;
  var isNoVotes = false;

  var ratingFont = document.querySelector('table[cellpadding="20"] font[color="#3366cc"], font[color="#3366cc"]');
  if (ratingFont) {
    var rawRatingText = (ratingFont.textContent || '').trim();
    var scoreMatch = rawRatingText.match(/([\d]+[.,][\d]+)/);
    if (scoreMatch) {
      ratingScoreText = scoreMatch[1].replace(',', '.');
      ratingNum = parseFloat(ratingScoreText);
    }
    var voteMatch = rawRatingText.match(/\(([\d]+)\s*votes?\)/i);
    if (voteMatch) {
      voteCountText = voteMatch[1];
    }
  }

  var ratingTable = ratingFont ? ratingFont.closest('table') : document.querySelector('table[cellpadding="20"]');
  if (ratingTable) {
    var rTableText = (ratingTable.textContent || '').toLowerCase();
    if (rTableText.includes('no votes')) {
      isNoVotes = true;
    }
    var starImgs = ratingTable.querySelectorAll('img[src*="/img/"]');
    if (starImgs.length > 0) {
      var points = 0;
      starImgs.forEach(function (img) {
        var src = img.getAttribute('src') || '';
        if (src.includes('2.jpg')) points += 2;
        else if (src.includes('1.jpg')) points += 1;
      });
      filledStarCount = Math.round(points / 2);
    }
  }
  if (!filledStarCount && ratingNum > 0) {
    filledStarCount = Math.min(5, Math.max(0, Math.round(ratingNum / 2)));
  }

  // Generate 3D Star SVGs
  var starsHtml = '';
  for (var i = 1; i <= 5; i++) {
    if (i <= filledStarCount) {
      starsHtml += `<svg class="pf-star-svg pf-star-filled" width="16" height="16" viewBox="0 0 24 24"><g fill="#f59e0b"><path d="M18.4834 16.7674C17.8471 16.9195 17.1829 17 16.5 17C11.8056 17 8 13.1944 8 8.50001C8 8.01653 8.04036 7.54249 8.11791 7.08105C8.08172 7.11586 8.04432 7.14792 8.00494 7.17781C7.72433 7.39083 7.37485 7.46991 6.67589 7.62806L6.03954 7.77204C3.57986 8.32856 2.35002 8.60682 2.05742 9.54774C1.76482 10.4887 2.60325 11.4691 4.2801 13.4299L4.71392 13.9372C5.19042 14.4944 5.42868 14.773 5.53586 15.1177C5.64305 15.4624 5.60703 15.8341 5.53498 16.5776L5.4694 17.2544C5.21588 19.8706 5.08912 21.1787 5.85515 21.7602C6.62117 22.3417 7.77267 21.8116 10.0757 20.7512L10.6715 20.4768C11.3259 20.1755 11.6531 20.0249 12 20.0249C12.3469 20.0249 12.6741 20.1755 13.3285 20.4768L13.9243 20.7512C16.2273 21.8116 17.3788 22.3417 18.1449 21.7602C18.9109 21.1787 18.7841 19.8706 18.5306 17.2544L18.4834 16.7674Z"/><path d="M9.15302 5.40838L8.82532 5.99623C8.46538 6.64194 8.28541 6.96479 8.0048 7.17781C8.04418 7.14791 8.08158 7.11586 8.11777 7.08105C8.04022 7.54249 7.99986 8.01653 7.99986 8.50001C7.99986 13.1944 11.8054 17 16.4999 17C17.1828 17 17.8469 16.9195 18.4833 16.7674L18.4649 16.5776C18.3928 15.8341 18.3568 15.4624 18.464 15.1177C18.5712 14.773 18.8094 14.4944 19.2859 13.9372L19.7198 13.4299C21.3966 11.4691 22.235 10.4886 21.9424 9.54773C21.6498 8.60682 20.42 8.32856 17.9603 7.77203L17.324 7.62805C16.625 7.4699 16.2755 7.39083 15.9949 7.17781C15.7143 6.96479 15.5343 6.64194 15.1744 5.99624L14.8467 5.40837C13.58 3.13612 12.9467 2 11.9999 2C11.053 2 10.4197 3.13613 9.15302 5.40838Z" opacity=".55"/></g></svg>`;
    } else {
      starsHtml += `<svg class="pf-star-svg pf-star-empty" width="16" height="16" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5" d="m12 2l3.104 6.728l7.358.873l-5.44 5.03l1.444 7.268L12 18.28L5.534 21.9l1.444-7.268L1.538 9.6l7.359-.873z"/></svg>`;
    }
  }

  var peopleSvg = `<svg class="pf-people-svg" width="14" height="14" viewBox="0 0 512 512"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="32" d="M402 168c-2.93 40.67-33.1 72-66 72s-63.12-31.32-66-72c-3-42.31 26.37-72 66-72s69 30.46 66 72"/><path fill="none" stroke="currentColor" stroke-miterlimit="10" stroke-width="32" d="M336 304c-65.17 0-127.84 32.37-143.54 95.41c-2.08 8.34 3.15 16.59 11.72 16.59h263.65c8.57 0 13.77-8.25 11.72-16.59C463.85 335.36 401.18 304 336 304Z"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="32" d="M200 185.94c-2.34 32.48-26.72 58.06-53 58.06s-50.7-25.57-53-58.06C91.61 152.15 115.34 128 147 128s55.39 24.77 53 57.94"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-miterlimit="10" stroke-width="32" d="M206 306c-18.05-8.27-37.93-11.45-59-11.45c-52 0-102.1 25.85-114.65 76.2c-1.65 6.66 2.53 13.25 9.37 13.25H154"/></svg>`;

  var heartSvg = `<svg class="pf-heart-svg" width="15" height="15" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6"><path d="M12 5.50063C7.50016 0.825464 2 4.27416 2 9.1371C2 14 6.01943 16.5914 8.96173 18.9109C10 19.7294 11 20.5 12 20.5"/><path d="M12 5.50063C16.4998 0.825464 22 4.27416 22 9.1371C22 14 17.9806 16.5914 15.0383 18.9109C14 19.7294 13 20.5 12 20.5" opacity=".55"/></g></svg>`;

  var hasStars =
    filledStarCount > 0 &&
    ratingNum > 0 &&
    ratingScoreText &&
    ratingScoreText !== '0' &&
    ratingScoreText !== '0.0' &&
    ratingScoreText !== '0.00';
  var hasVotes = voteCountText && voteCountText !== '0';
  var noVotesHtml = isNoVotes || (!hasStars && !hasVotes)
    ? `<div class="pf-gallery-novotes-pill" title="No votes yet"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg><span>No votes yet</span></div>`
    : '';
  var ratingLikesHtml = `
    ${
      hasStars
        ? `<div class="pf-gallery-stars-wrap" title="Rating: ${ratingScoreText}">
            ${starsHtml}
            <span class="pf-gallery-rating-score">${ratingScoreText}</span>
            ${peopleSvg}
          </div>`
        : ''
    }
    ${
      hasVotes
        ? `<div class="pf-gallery-votes-pill" title="${voteCountText} Votes">
            ${heartSvg}
            <span>${voteCountText} Votes</span>
          </div>`
        : ''
    }
    ${!hasStars && !hasVotes ? noVotesHtml : ''}
  `;

  // Extract Owner Controls (if current user owns this gallery)
  var editLink =
    (headerContext ? headerContext.querySelector('a[href*="edit=1"]') : null) ||
    document.querySelector('a[href*="edit=1"]');
  var addImagesLink = Array.from((headerContext || document).querySelectorAll('a')).find(function (link) {
    return /^https:\/\/upload\.imagefap\.com\/gallery\//i.test(link.href || '') && /add\s+images/i.test((link.textContent || '').replace(/\s+/g, ' ').trim());
  }) || null;
  var reorderLink =
    (headerContext ? headerContext.querySelector('a[href*="reorder=1"]') : null) ||
    document.querySelector('a[href*="reorder=1"]');
  var organizeLink = Array.from((headerContext || document).querySelectorAll('a')).find(function (link) {
    return /organize\s+folders/i.test((link.textContent || '').replace(/\s+/g, ' ').trim());
  }) || null;
  var nativeFoldersSelect =
    (headerContext ? headerContext.querySelector('select#folders, select[name="folders"]') : null) ||
    document.getElementById('folders') ||
    document.querySelector('select[name="folders"]');
  var nativeFolderCell = nativeFoldersSelect ? nativeFoldersSelect.closest('td') : null;
  var nativeFolderGoButton = nativeFolderCell ? Array.from(nativeFolderCell.querySelectorAll('input[type="button"][onclick], button[onclick]')).find(function (button) {
    return /act=move(?:&|['"])/.test(button.getAttribute('onclick') || '');
  }) : null;

  var isEditMode = false;
  try {
    var uParams = new URLSearchParams(window.location.search);
    isEditMode = uParams.get('edit') === '1';
  } catch (e) {}
  if (!isEditMode && editLink && /view\s*mode/i.test(editLink.textContent)) {
    isEditMode = true;
  }
  var nativeTitleInput = document.getElementById('title_text');
  var nativeEditNameLink = document.querySelector('a[onclick*="gman.title.show"]');
  var nativeDescInput = document.getElementById('gdesc_text');
  var nativeImageDescriptionLinks = Array.from(document.querySelectorAll('td[id] a[id^="img_ed_"][id$="_lnk"][onclick*="gman.img.show"]'));
  var nativeImageDeleteLinks = Array.from(document.querySelectorAll('td[id] a[href*="imgdelete="]'));
  var nativeTagsInput = document.getElementById('tags_text');
  var nativeTagsLink = document.getElementById('gal_tags_lnk');
  var hasEditName = !!(nativeTitleInput || nativeEditNameLink);
  var hasEditDescription = nativeImageDescriptionLinks.length > 0;
  var hasEditTags = tagLinks.length > 0;
  var hasOwnerControls = !!(
    editLink ||
    addImagesLink ||
    reorderLink ||
    organizeLink ||
    nativeFoldersSelect ||
    hasEditName ||
    hasEditDescription ||
    hasEditTags
  );

  var ownerBar = null;
  var descEditorPanel = null;
  var tagsEditorPanel = null;

  if (hasOwnerControls) {
    ownerBar = document.createElement('div');
    ownerBar.className = 'pf-gallery-owner-bar';

    var toggleEditUrl = '';
    try {
      var editU = new URL(window.location.href);
      if (isEditMode) {
        editU.searchParams.delete('edit');
      } else {
        editU.searchParams.set('edit', '1');
      }
      toggleEditUrl = editU.toString();
    } catch (e) {
      toggleEditUrl = editLink ? editLink.getAttribute('href') : '?edit=1';
    }

    var ownerActionsHtml = `
      <div class="pf-gallery-owner-actions">
        ${
          editLink || isEditMode
            ? `<a href="${toggleEditUrl}" class="pf-gallery-owner-btn ${isEditMode ? 'pf-gallery-owner-active-mode' : ''}" title="${isEditMode ? 'Switch to View Mode' : 'Switch to Edit Mode'}">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                <span>${isEditMode ? 'View Mode' : 'Edit Mode'}</span>
              </a>`
            : ''
        }
        ${
          hasEditName
            ? `<button type="button" class="pf-gallery-owner-btn pf-gallery-btn-toggle-title" title="Edit gallery name">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                <span>Edit Name</span>
              </button>`
            : ''
        }
        ${
          addImagesLink
            ? `<a href="${addImagesLink.getAttribute('href')}" target="_blank" class="pf-gallery-owner-btn" title="Add images to this gallery">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
                <span>Add Images</span>
              </a>`
            : ''
        }
        ${
          reorderLink
            ? `<a href="${reorderLink.getAttribute('href')}" class="pf-gallery-owner-btn" title="Reorder images in this gallery">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
                <span>Reorder Images</span>
              </a>`
            : ''
        }
        ${
          organizeLink
            ? `<a href="${organizeLink.getAttribute('href')}" class="pf-gallery-owner-btn" title="Organize profile folders">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                <span>Organize Folder</span>
              </a>`
            : ''
        }
        ${hasEditDescription ? `<button type="button" class="pf-gallery-owner-btn pf-gallery-btn-toggle-desc" title="Edit gallery description">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>
          <span>Edit Description</span>
        </button>` : ''}
        ${hasEditTags ? `<button type="button" class="pf-gallery-owner-btn pf-gallery-btn-toggle-tags" title="Edit gallery tags">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
          <span>Edit Tags</span>
        </button>` : ''}
      </div>
    `;

    var folderGroupHtml = '';
    if (nativeFoldersSelect && nativeFoldersSelect.options && nativeFoldersSelect.options.length > 0) {
      var optionsHtml = '';
      for (var fIdx = 0; fIdx < nativeFoldersSelect.options.length; fIdx++) {
        var opt = nativeFoldersSelect.options[fIdx];
        optionsHtml += `<option value="${opt.value}" ${opt.selected ? 'selected' : ''}>${opt.text}</option>`;
      }
      folderGroupHtml = `
        <div class="pf-gallery-owner-folder-wrap">
          <span class="pf-gallery-folder-label">Move to:</span>
          <select class="pf-gallery-folder-select" id="pf-folders-custom-select">
            ${optionsHtml}
          </select>
          <button type="button" class="pf-gallery-folder-go-btn" id="pf-folders-custom-go">Move</button>
        </div>
      `;
    }

    ownerBar.innerHTML = ownerActionsHtml + folderGroupHtml;

    // Keep the site's complete move action and synchronize its original select.
    var folderGoBtn = ownerBar.querySelector('#pf-folders-custom-go');
    var folderSelect = ownerBar.querySelector('#pf-folders-custom-select');
    if (folderGoBtn && folderSelect) {
      folderGoBtn.addEventListener('click', function () {
        var chosenFolder = folderSelect.value;
        if (!nativeFoldersSelect || !nativeFoldersSelect.isConnected ||
            !nativeFolderGoButton || !nativeFolderGoButton.isConnected || nativeFolderGoButton.disabled) {
          showToast('The native gallery move control is unavailable. Reload the gallery and try again.');
          return;
        }
        var validFolder = Array.from(nativeFoldersSelect.options).some(function (option) {
          return option.value === chosenFolder && !option.disabled;
        });
        if (!validFolder) {
          showToast('The selected folder is no longer available. Reload the gallery and try again.');
          return;
        }
        nativeFoldersSelect.value = chosenFolder;
        nativeFolderGoButton.click();
      });
    }

    // Create Description Editor Drawer
    descEditorPanel = document.createElement('div');
    descEditorPanel.className = 'pf-gallery-editor-panel pf-gallery-desc-editor';
    descEditorPanel.style.display = 'none';

    var nativeGdesc = document.getElementById('gdesc_text');
    var currentDescVal = nativeGdesc ? nativeGdesc.value : '';
    if (!currentDescVal) {
      var cDesc = document.getElementById('cnt_description');
      if (cDesc) currentDescVal = (cDesc.textContent || '').trim();
    }

    descEditorPanel.innerHTML = `
      <div class="pf-gallery-editor-header">
        <div class="pf-gallery-editor-title">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          <span>Edit Gallery Description</span>
        </div>
        <button type="button" class="pf-gallery-editor-close" title="Close">✕</button>
      </div>
      <p class="pf-gallery-editor-help">Add a description of the contents of your gallery so it will be more visible for other users.</p>
      <textarea id="pf-custom-gdesc-text" rows="4" placeholder="Enter gallery description...">${currentDescVal}</textarea>
      <div class="pf-gallery-editor-actions">
        <button type="button" class="pf-gallery-editor-save-btn" id="pf-custom-save-desc">Save Description</button>
        <span class="pf-gallery-editor-status" id="pf-custom-desc-status"></span>
      </div>
    `;

    // Create Tags Editor Drawer
    tagsEditorPanel = document.createElement('div');
    tagsEditorPanel.className = 'pf-gallery-editor-panel pf-gallery-tags-editor';
    tagsEditorPanel.style.display = 'none';

    var nativeTags = document.getElementById('tags_text');
    var currentTagsVal = nativeTags ? nativeTags.value : '';

    tagsEditorPanel.innerHTML = `
      <div class="pf-gallery-editor-header">
        <div class="pf-gallery-editor-title">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
          <span>Edit Gallery Tags</span>
        </div>
        <button type="button" class="pf-gallery-editor-close" title="Close">✕</button>
      </div>
      <p class="pf-gallery-editor-help">Add up to 10 tags (one tag per line, maximum 32 characters each).</p>
      <textarea id="pf-custom-tags-text" rows="4" placeholder="Add one tag per line...">${currentTagsVal}</textarea>
      <div class="pf-gallery-editor-actions">
        <button type="button" class="pf-gallery-editor-save-btn" id="pf-custom-save-tags">Save Tags</button>
        <span class="pf-gallery-editor-status" id="pf-custom-tags-status"></span>
      </div>
    `;

    // Toggle logic for Description
    var descToggleBtn = ownerBar.querySelector('.pf-gallery-btn-toggle-desc');
    var descCloseBtn = descEditorPanel.querySelector('.pf-gallery-editor-close');
    var descSaveBtn = descEditorPanel.querySelector('#pf-custom-save-desc');
    var descStatus = descEditorPanel.querySelector('#pf-custom-desc-status');
    var customDescText = descEditorPanel.querySelector('#pf-custom-gdesc-text');

    if (descToggleBtn) {
      descToggleBtn.addEventListener('click', function () {
        var isHidden = descEditorPanel.style.display === 'none';
        descEditorPanel.style.display = isHidden ? 'flex' : 'none';
        descToggleBtn.classList.toggle('active', isHidden);
        if (tagsEditorPanel) {
          tagsEditorPanel.style.display = 'none';
          var tagsToggle = ownerBar.querySelector('.pf-gallery-btn-toggle-tags');
          if (tagsToggle) tagsToggle.classList.remove('active');
        }
      });
    }
    if (descCloseBtn) {
      descCloseBtn.addEventListener('click', function () {
        descEditorPanel.style.display = 'none';
        if (descToggleBtn) descToggleBtn.classList.remove('active');
      });
    }
    if (descSaveBtn) {
      descSaveBtn.addEventListener('click', function () {
        var val = customDescText ? customDescText.value : '';
        var nativeTextarea = document.getElementById('gdesc_text');
        if (nativeTextarea) nativeTextarea.value = val;
        descStatus.textContent = 'Saving...';

        var nativeSave = document.querySelector('#gal_desc input[onclick*="gman.description.save"]');
        if (nativeSave) {
          nativeSave.click();
        } else if (window.gman && window.gman.description && typeof window.gman.description.save === 'function') {
          window.gman.description.save();
        }

        setTimeout(function () {
          descStatus.textContent = '✓ Description saved';
          setTimeout(function () { descStatus.textContent = ''; }, 3000);
        }, 1200);
      });
    }

    // Toggle logic for Tags
    var tagsToggleBtn = ownerBar.querySelector('.pf-gallery-btn-toggle-tags');
    var tagsCloseBtn = tagsEditorPanel.querySelector('.pf-gallery-editor-close');
    var tagsSaveBtn = tagsEditorPanel.querySelector('#pf-custom-save-tags');
    var tagsStatus = tagsEditorPanel.querySelector('#pf-custom-tags-status');
    var customTagsText = tagsEditorPanel.querySelector('#pf-custom-tags-text');

    if (tagsToggleBtn) {
      tagsToggleBtn.addEventListener('click', function () {
        var isHidden = tagsEditorPanel.style.display === 'none';
        tagsEditorPanel.style.display = isHidden ? 'flex' : 'none';
        tagsToggleBtn.classList.toggle('active', isHidden);
        if (descEditorPanel) {
          descEditorPanel.style.display = 'none';
          if (descToggleBtn) descToggleBtn.classList.remove('active');
        }
      });
    }
    if (tagsCloseBtn) {
      tagsCloseBtn.addEventListener('click', function () {
        tagsEditorPanel.style.display = 'none';
        if (tagsToggleBtn) tagsToggleBtn.classList.remove('active');
      });
    }
    if (tagsSaveBtn) {
      tagsSaveBtn.addEventListener('click', function () {
        var val = customTagsText ? customTagsText.value : '';
        var nativeTextarea = document.getElementById('tags_text');
        if (nativeTextarea) nativeTextarea.value = val;
        tagsStatus.textContent = 'Saving...';

        var nativeSave = document.querySelector('#gal_tags input[onclick*="gman.tags.save"]');
        if (nativeSave) {
          nativeSave.click();
        } else if (window.gman && window.gman.tags && typeof window.gman.tags.save === 'function') {
          window.gman.tags.save();
        }

        setTimeout(function () {
          tagsStatus.textContent = '✓ Tags saved';
          setTimeout(function () { tagsStatus.textContent = ''; }, 3000);
        }, 1200);
      });
    }
  }

  var card = document.createElement('div');
  card.className = 'pf-gallery-header-card';
  card.innerHTML = `
    <!-- Column 1: 170x118px Hero Thumbnail -->
    <div class="pf-gallery-header-col-thumb">
      ${
        avatarSrc ?
          `
        <a href="${uploaderHref}" class="pf-gallery-avatar-link-1x1">
          <img class="pf-gallery-avatar-1x1" src="${avatarSrc}" alt="${uploaderName || galleryTitle}" loading="lazy" onerror="this.onerror=null; this.style.opacity='0.4';">
        </a>`
        : `
        <div class="pf-gallery-avatar-fallback">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        </div>`
      }
    </div>

    <!-- Main Content Column -->
    <div class="pf-gallery-header-main-col">
      <div class="pf-gallery-header-top-row">
        <h1 class="pf-gallery-title">${galleryTitle || 'Gallery'}</h1>
        ${
          uploaderName ?
            `
        <a href="${uploaderHref}" class="pf-gallery-uploader-badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span>${uploaderName}</span>
        </a>`
            : ''
        }
      </div>

      ${
        categoriesHtml || ratingLikesHtml.trim()
          ? `<div class="pf-gallery-category-actions">
              ${categoriesHtml ? `<div class="pf-gallery-categories-row">${categoriesHtml}</div>` : ''}
              ${ratingLikesHtml.trim() ? `<div class="pf-gallery-category-metrics pf-gallery-header-bottom-right">${ratingLikesHtml}</div>` : ''}
            </div>`
          : ''
      }

      <div class="pf-gallery-header-bottom-row">
        <div class="pf-gallery-header-bottom-left">
          ${tagsHtml ? `<div class="pf-gallery-tags-row">${tagsHtml}</div>` : ''}
        </div>
        <div class="pf-gallery-header-bottom-right">
          ${nativeFavoriteContainer ? `<div class="pf-gallery-header-favorites pf-gallery-toolbar"></div>` : ''}
        </div>
      </div>
    </div>
  `;

  // Preserve ImageFap's native Favorites control and place it beside tags.
  // It intentionally remains source-DOM backed so its existing popup/form behavior continues to work.
  var headerFavoritesSlot = card.querySelector('.pf-gallery-header-favorites');
  if (nativeFavoriteContainer && headerFavoritesSlot) {
    headerFavoritesSlot.appendChild(nativeFavoriteContainer);
    nativeFavoriteContainer.style.display = '';
    nativeFavoriteContainer.setAttribute('data-pf-moved', 'true');
  }

  // Replace the native edit-name link with an inline editor in the redesigned header.
  if (hasEditName && ownerBar) {
    if (nativeEditNameLink) nativeEditNameLink.style.display = 'none';
    var titleEditBtn = ownerBar.querySelector('.pf-gallery-btn-toggle-title');
    var titleHeading = card.querySelector('.pf-gallery-title');
    var titleRow = card.querySelector('.pf-gallery-header-top-row');
    if (titleEditBtn && titleHeading && titleRow) {
      titleEditBtn.addEventListener('click', function () {
        var sourceInput = document.getElementById('title_text');
        if (!sourceInput && nativeEditNameLink) {
          nativeEditNameLink.click();
          sourceInput = document.getElementById('title_text');
        }
        if (!sourceInput || titleRow.querySelector('.pf-gallery-title-input-wrap')) return;

        var inputWrap = document.createElement('div');
        inputWrap.className = 'pf-gallery-title-input-wrap';
        var input = document.createElement('input');
        input.type = 'text';
        input.maxLength = 64;
        input.value = sourceInput.value || titleHeading.textContent.trim();
        var saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'pf-gallery-editor-save-btn';
        saveBtn.textContent = 'Save';
        var cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'pf-gallery-editor-close';
        cancelBtn.textContent = 'Cancel';

        function closeTitleEditor() {
          inputWrap.remove();
          titleHeading.style.display = '';
          titleEditBtn.classList.remove('active');
        }
        saveBtn.addEventListener('click', function () {
          var value = input.value.trim();
          if (!value) return;
          sourceInput.value = value;
          var nativeSave = document.querySelector('#title_edit input[onclick*="gman.title.save"]');
          if (nativeSave) nativeSave.click();
          else if (window.gman && window.gman.title && typeof window.gman.title.save === 'function') window.gman.title.save();
          titleHeading.textContent = value;
          closeTitleEditor();
        });
        cancelBtn.addEventListener('click', closeTitleEditor);
        input.addEventListener('keydown', function (event) {
          if (event.key === 'Enter') saveBtn.click();
          if (event.key === 'Escape') closeTitleEditor();
        });
        inputWrap.append(input, saveBtn, cancelBtn);
        titleHeading.style.display = 'none';
        titleRow.insertBefore(inputWrap, titleHeading.nextSibling);
        titleEditBtn.classList.add('active');
        input.focus();
        input.select();
      });
    }
  }
  if (nativeTagsLink) nativeTagsLink.style.display = 'none';
  nativeImageDescriptionLinks.forEach(function (link) { link.style.display = 'none'; });
  nativeImageDeleteLinks.forEach(function (link) { link.style.display = 'none'; });

  // Hide old elements explicitly
  if (menubarEl) menubarEl.style.display = 'none';
  if (headerCard && headerCard !== card && !headerCard.contains(card)) headerCard.style.display = 'none';
  var galDesc = document.getElementById('gal_desc');
  if (galDesc) galDesc.style.display = 'none';
  if (cntCats) cntCats.style.display = 'none';
  var cntTags = document.getElementById('cnt_tags');
  if (cntTags) cntTags.style.display = 'none';

  // Hide legacy rating table specifically
  var ratingLink = document.querySelector('a[href*="view=2"]');
  if (ratingLink) {
    var ratingTable = ratingLink.closest('table[cellpadding="20"]') || ratingLink.closest('table');
    if (ratingTable && ratingTable !== headerCard && ratingTable.getAttribute('width') !== '745' && !ratingTable.contains(document.getElementById('gallery'))) {
      ratingTable.style.display = 'none';
    }
  }
  document.querySelectorAll('table[cellpadding="20"]:not(:has(#gallery))').forEach(function (t) {
    t.style.display = 'none';
  });

  // Mount directly under #gallery as first children
  try {
    var galleryCont =
      document.getElementById('gallery') ||
      document.querySelector('div.expp-container#gallery') ||
      document.querySelector('.expp-container#gallery');

    if (galleryCont) {
      galleryCont.classList.add('profilegallery');
      galleryCont.insertBefore(card, galleryCont.firstChild);
      galleryCont.insertBefore(navRow, card);
      if (ownerBar) {
        galleryCont.insertBefore(ownerBar, card.nextSibling);
        if (descEditorPanel) galleryCont.insertBefore(descEditorPanel, ownerBar.nextSibling);
        if (tagsEditorPanel) galleryCont.insertBefore(tagsEditorPanel, descEditorPanel ? descEditorPanel.nextSibling : ownerBar.nextSibling);
      }
    } else if (headerCard) {
      if (headerCard.parentNode) {
        headerCard.parentNode.insertBefore(card, headerCard);
        headerCard.parentNode.insertBefore(navRow, card);
        if (ownerBar) {
          headerCard.parentNode.insertBefore(ownerBar, headerCard);
          if (descEditorPanel) headerCard.parentNode.insertBefore(descEditorPanel, headerCard);
          if (tagsEditorPanel) headerCard.parentNode.insertBefore(tagsEditorPanel, headerCard);
        }
      } else {
        headerCard.insertBefore(card, headerCard.firstChild);
        headerCard.insertBefore(navRow, card);
      }
    }
  } catch (e) {
    if (headerCard && headerCard.parentNode) {
      headerCard.parentNode.insertBefore(card, headerCard);
      headerCard.parentNode.insertBefore(navRow, card);
    }
  }

  cleanGalleryPageGridDOM();
}

function buildHeroCard(config) {
  var heroCard = document.createElement('div');
  heroCard.className = 'pf-profile-hero-card';

  var heroContent = document.createElement('div');
  heroContent.className = 'pf-hero-content';

  if (config.avatar) {
    var avatarWrap = document.createElement('div');
    avatarWrap.className = 'pf-hero-avatar-wrap';
    avatarWrap.innerHTML =
      '<img class="pf-hero-avatar pf-hero-avatar-img" src="' +
      config.avatar.src +
      '" alt="' +
      (config.avatar.alt || '') +
      '">';
    heroContent.appendChild(avatarWrap);
  }

  var heroInfo = document.createElement('div');
  heroInfo.className = 'pf-hero-info';

  if (config.title) {
    var titleWrap = document.createElement('div');
    titleWrap.className = 'pf-hero-title-wrap';

    var titleLeft = document.createElement('div');
    titleLeft.className = 'pf-hero-title-left';

    var nameH1 = document.createElement('h1');
    nameH1.className = 'pf-hero-username';
    nameH1.textContent = config.title.text;
    titleLeft.appendChild(nameH1);

    if (config.title.subtext) {
      var subWrap = document.createElement('div');
      subWrap.className = 'pf-hero-status-pill';
      subWrap.textContent = config.title.subtext;
      titleLeft.appendChild(subWrap);
    }

    if (config.title.badges) {
      config.title.badges.forEach(function (badge) {
        var badgeEl = document.createElement('a');
        badgeEl.className = 'pf-hero-fan-badge';
        badgeEl.href = badge.href || '#';
        badgeEl.innerHTML = (badge.icon || '') + ' ' + badge.text;
        titleLeft.appendChild(badgeEl);
      });
    }

    titleWrap.appendChild(titleLeft);
    heroInfo.appendChild(titleWrap);
  }

  if (config.metaTags && config.metaTags.length > 0) {
    var metaRow = document.createElement('div');
    metaRow.className = 'pf-hero-meta-row';
    config.metaTags.forEach(function (tag) {
      metaRow.innerHTML += '<div class="pf-hero-meta-tag">' + tag + '</div>';
    });
    heroInfo.appendChild(metaRow);
  }

  if (config.actions && config.actions.length > 0) {
    var actionsRow = document.createElement('div');
    actionsRow.className = 'pf-hero-actions-row';
    config.actions.forEach(function (act) {
      var actBtn = document.createElement('a');
      actBtn.className = 'pf-hero-action-btn';
      actBtn.href = act.href || '#';
      actBtn.innerHTML = (act.icon || '') + ' ' + act.label;
      actionsRow.appendChild(actBtn);
    });
    heroInfo.appendChild(actionsRow);
  }

  heroContent.appendChild(heroInfo);
  heroCard.appendChild(heroContent);

  if (config.stats && config.stats.length > 0) {
    var statsGrid = document.createElement('div');
    statsGrid.className = 'pf-hero-stats-grid';
    config.stats.forEach(function (st) {
      var p = document.createElement('div');
      p.className = 'pf-hero-stat-pill';
      p.innerHTML =
        '<span class="pf-hero-stat-label">' +
        st.label +
        '</span><span class="pf-hero-stat-value">' +
        st.val +
        '</span>';
      statsGrid.appendChild(p);
    });
    heroCard.appendChild(statsGrid);
  }

  return heroCard;
}

/* =========================================================
   #31 JS: cleanGalleryFilterHUD() — Single Gallery (unused on this page)
   URL: https://www.imagefap.com/pictures/{galleryID}/{title}
   ========================================================= */
function cleanGalleryFilterHUD() {
  var path = window.location.pathname.toLowerCase();
  var isGalleryPage =
    (path.includes('gallery.php') && !path.includes('usergallery.php')) ||
    (path.includes('gallery.html') && !path.includes('profile.gallery')) ||
    path.includes('maingallerypage.html');
  if (!isGalleryPage) return;

  var galleryContent = document.querySelector(
    '.gallerylist, #gallery, .expp-container, form:has(a[href*="/photo/"]), td:has(a[href*="/photo/"]), table:has(a[href*="/photo/"])',
  );
  var legacySearchForm = document.querySelector(
    'form[action*="gallery.php"], form:has(input[name="search"]), form[name="form"], table:has(select[name="perpage"]):has(select[name="filter_size"])',
  );
  if (!legacySearchForm || legacySearchForm.getAttribute('data-pf-hud-cleaned') === 'true') return;
  legacySearchForm.setAttribute('data-pf-hud-cleaned', 'true');

  // Extract search query
  var searchInput = legacySearchForm.querySelector('input[name="search"], input#search_val');
  var currentSearch = searchInput ? searchInput.value || '' : '';

  // Extract perpage
  var perPageSelect = legacySearchForm.querySelector('select[name="perpage"]');
  var currentPerPage = perPageSelect ? perPageSelect.value : '25';

  // Extract filter_size
  var filterSizeSelect = legacySearchForm.querySelector('select[name="filter_size"]');
  var currentFilterSize = filterSizeSelect ? filterSizeSelect.value : '';

  // Extract filter_date
  var filterDateSelect = legacySearchForm.querySelector('select[name="filter_date"]');
  var currentFilterDate = filterDateSelect ? filterDateSelect.value : '';

  var formAction = legacySearchForm.getAttribute('action') || '/gallery.php';

  var hud = document.createElement('div');
  hud.className = 'pf-gallery-hud';

  var form = document.createElement('form');
  form.className = 'pf-gallery-hud-form';
  form.action = formAction;
  form.method = 'GET';

  // Build top row (Search + Controls)
  var topRow = document.createElement('div');
  topRow.className = 'pf-gallery-hud-top';

  var searchWrap = document.createElement('div');
  searchWrap.className = 'pf-gallery-hud-search-wrap';
  searchWrap.innerHTML = `
    <span class="pf-gallery-hud-term" aria-hidden="true">❯</span>
    <div class="pf-gallery-hud-term-field">
      <input type="text" name="search" class="pf-gallery-hud-input" placeholder="Search #galleries #tags #models" value="${currentSearch}" autocomplete="off">
      <span class="pf-gallery-hud-sweep" aria-hidden="true"></span>
      <button type="button" class="pf-gallery-hud-clear" aria-label="Clear search">✕</button>
    </div>
    <button type="submit" class="pf-gallery-hud-arrow" aria-label="Search" title="Search">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 6 15 12 9 18"/></svg>
    </button>
  `;
  var hudClearBtn = searchWrap.querySelector('.pf-gallery-hud-clear');
  if (hudClearBtn) {
    hudClearBtn.addEventListener('click', function () {
      var inp = searchWrap.querySelector('.pf-gallery-hud-input');
      if (inp) {
        inp.value = '';
        inp.focus();
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }
  topRow.appendChild(searchWrap);

  var controls = document.createElement('div');
  controls.className = 'pf-gallery-hud-controls';

  // Per Page
  var perPageItem = document.createElement('div');
  perPageItem.className = 'pf-gallery-hud-item';
  perPageItem.innerHTML = `
    <span class="pf-gallery-hud-label">Per Page:</span>
    <select name="perpage" class="pf-gallery-hud-select" onchange="this.form.submit()">
      <option value="10" ${currentPerPage === '10' ? 'selected' : ''}>10</option>
      <option value="25" ${currentPerPage === '25' || !currentPerPage ? 'selected' : ''}>25</option>
      <option value="50" ${currentPerPage === '50' ? 'selected' : ''}>50</option>
      <option value="100" ${currentPerPage === '100' ? 'selected' : ''}>100</option>
      <option value="150" ${currentPerPage === '150' ? 'selected' : ''}>150</option>
    </select>
  `;
  controls.appendChild(perPageItem);

  // Size Filter
  var sizeItem = document.createElement('div');
  sizeItem.className = 'pf-gallery-hud-item';
  sizeItem.innerHTML = `
    <span class="pf-gallery-hud-label">Size:</span>
    <select name="filter_size" class="pf-gallery-hud-select" onchange="this.form.submit()">
      <option value="" ${!currentFilterSize ? 'selected' : ''}>Any Size</option>
      <option value="small" ${currentFilterSize === 'small' ? 'selected' : ''}>Small</option>
      <option value="medium" ${currentFilterSize === 'medium' ? 'selected' : ''}>Medium</option>
      <option value="large" ${currentFilterSize === 'large' ? 'selected' : ''}>Large</option>
      <option value="huge" ${currentFilterSize === 'huge' ? 'selected' : ''}>Huge</option>
    </select>
  `;
  controls.appendChild(sizeItem);

  // Date Filter
  var dateItem = document.createElement('div');
  dateItem.className = 'pf-gallery-hud-item';
  dateItem.innerHTML = `
    <span class="pf-gallery-hud-label">Date:</span>
    <select name="filter_date" class="pf-gallery-hud-select" onchange="this.form.submit()">
      <option value="" ${!currentFilterDate ? 'selected' : ''}>Anytime</option>
      <option value="today" ${currentFilterDate === 'today' ? 'selected' : ''}>Today</option>
      <option value="week" ${currentFilterDate === 'week' ? 'selected' : ''}>This Week</option>
      <option value="month" ${currentFilterDate === 'month' ? 'selected' : ''}>This Month</option>
    </select>
  `;
  controls.appendChild(dateItem);

  // Reset link
  var resetBtn = document.createElement('a');
  resetBtn.className = 'pf-gallery-hud-reset-btn';
  resetBtn.href = '/gallery.php';
  resetBtn.innerHTML = `
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
    <span>Reset</span>
  `;
  controls.appendChild(resetBtn);

  topRow.appendChild(controls);
  form.appendChild(topRow);
  hud.appendChild(form);

  // Hide the legacy blue search tables non-destructively
  var legacyTables = legacySearchForm.querySelectorAll('table');
  legacyTables.forEach(function (t) {
    if (
      !t.querySelector('.gallerylist') &&
      (!galleryContent || !t.contains(galleryContent)) &&
      !t.querySelector('a[href*="/photo/"]')
    ) {
      t.style.display = 'none';
    }
  });

  // Non-destructively mount HUD right above the gallery content container
  if (galleryContent && galleryContent.parentNode) {
    galleryContent.parentNode.insertBefore(hud, galleryContent);
  } else if (legacySearchForm.parentNode) {
    legacySearchForm.parentNode.insertBefore(hud, legacySearchForm);
  }
}

// =========================================================
// THUMB SHARPEN ENHANCER — rendered ImageFap content only
// Fetches small native thumbnails via GM_xmlhttpRequest, upscales with
// high-quality smoothing, applies a 3x3 sharpen kernel, then lazily swaps in
// the result. Work is visibility-gated, deduplicated, and capped per page.
// =========================================================
var pfThumbEnhancer = (function () {
  var CACHE = {};
  var QUEUE = [];
  var ACTIVE = 0;
  var MAX_CONCURRENT = 2;
  var PAGE_JOB_LIMIT = 160;
  var JOBS_STARTED = 0;
  var io = null;
  var mo = null;
  var IMG_SELECTOR = [
    '.pf-gallery-photo-img',
    '.pf-gallery-avatar-1x1',
    '.pf-niche-creator-avatar',
    '.pf-niche-thumb-img',
    '.pf-gallery-thumb-img',
    '.pf-fav-gallery-thumb-img',
    '.pf-fav-cover-img',
    '.pf-fav-hero-thumb',
    '.pf-fav-thumb-img',
    '.pf-feed-thumb-img',
    '.pf-feed-comment-photo',
    '.pf-video-thumb',
    '.pf-stream-img',
    '.pf-member-avatar-img',
    '.pf-club-avatar-img',
    '.pf-fan-avatar-img',
    '.pf-profile-hero-avatar',
    '.pf-profile-hero-cover',
    '#galleryUsersFavorites img',
    '.pf-category-img-wrap img',
    '.pf-member-card-img-wrap img',
    '.pf-blog-post-thumb img',
    '.pf-glider-item img',
    '.msnrRandom img',
  ].join(', ');
  var WRAP_SELECTOR = [
    '.pf-gallery-thumb-wrap',
    '.pf-gallery-avatar-link-1x1',
    '.pf-gallery-thumb-item',
    '.pf-niche-thumb-wrap',
    '.pf-fav-gallery-thumb-link',
    '.pf-fav-cover-wrap',
    '.pf-fav-hero-thumb-wrap',
    '.pf-feed-thumb-link',
    '.pf-video-thumb-wrap',
    '.pf-category-img-wrap',
    '.pf-member-card-img-wrap',
    '.pf-blog-post-thumb',
    '.pf-glider-item',
  ].join(', ');

  function isSharpenableSrc(src) {
    if (!isImageFapMediaUrl(src)) return false;
    return (
      !!src &&
      src.indexOf('data:') !== 0 &&
      src.indexOf('blob:') !== 0 &&
      /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(src) &&
      !/(logo|banner|badge|icon|arrow|online\.png|pm\.gif|flag|unknown\.jpg)/i.test(src)
    );
  }

  // The sharpen enhancer may use GM_xmlhttpRequest for a CORS-safe image decode.
  // Keep that privileged request strictly within ImageFap-owned media hosts.
  function isImageFapMediaUrl(src) {
    try {
      var parsed = new URL(src, window.location.href);
      var host = (parsed.hostname || '').toLowerCase();
      return parsed.protocol === 'https:' && (host === 'imagefap.com' || host.endsWith('.imagefap.com'));
    } catch (e) {
      return false;
    }
  }

  function fetchBlobGM(url, done) {
    if (!isImageFapMediaUrl(url)) {
      done(null);
      return;
    }
    GM_xmlhttpRequest({
      method: 'GET',
      url: url,
      headers: {
        Referer: window.location.href,
        'Cache-Control': 'no-cache, no-store',
        Pragma: 'no-cache',
      },
      responseType: 'arraybuffer',
      timeout: 15000,
      onload: function (r) {
        if (r.status >= 200 && r.status < 300 && r.response) {
          var mime =
            /\.png/i.test(url) ? 'image/png'
            : /\.webp/i.test(url) ? 'image/webp'
            : 'image/jpeg';
          try {
            done(new Blob([r.response], { type: mime }));
            return;
          } catch (e) {}
        }
        done(null);
      },
      onerror: function () {
        done(null);
      },
      ontimeout: function () {
        done(null);
      },
    });
  }

  function buildVariants(src) {
    return [src];
  }

  function loadProbe(src, done) {
    var variants = buildVariants(src);
    var gIdx = 0;
    function nextGM() {
      if (gIdx >= variants.length) {
        done(null);
        return;
      }
      fetchBlobGM(variants[gIdx], function (blob) {
        if (!blob) {
          gIdx++;
          nextGM();
          return;
        }
        var url = URL.createObjectURL(blob);
        var im = new Image();
        im.onload = function () {
          done(im, function () {
            URL.revokeObjectURL(url);
          });
        };
        im.onerror = function () {
          URL.revokeObjectURL(url);
          gIdx++;
          nextGM();
        };
        im.src = url;
      });
    }
    nextGM();
  }

  function fetchBufferGM(url, done) {
    if (!isImageFapMediaUrl(url)) {
      done(null);
      return;
    }
    GM_xmlhttpRequest({
      method: 'GET',
      url: url,
      headers: {
        Referer: window.location.href,
        'Cache-Control': 'no-cache, no-store',
        Pragma: 'no-cache',
      },
      responseType: 'arraybuffer',
      timeout: 15000,
      onload: function (r) {
        if (r.status >= 200 && r.status < 300 && r.response) done(r.response);
        else done(null);
      },
      onerror: function () {
        done(null);
      },
      ontimeout: function () {
        done(null);
      },
    });
  }

  function isAnimatedGif(buffer) {
    try {
      var b = new Uint8Array(buffer);
      if (b.length < 13) return false;
      if (b[0] !== 0x47 || b[1] !== 0x49 || b[2] !== 0x46) return true;
      var off = 6;
      var packed = b[off + 4];
      off += 7;
      if (packed & 0x80) off += (2 << (packed & 0x07)) * 3;
      var frames = 0;
      while (off < b.length - 1) {
        var block = b[off++];
        if (block === 0x3b) break;
        if (block === 0x2c) {
          frames++;
          if (frames > 1) return true;
          if (off + 9 >= b.length) return true;
          var packed2 = b[off + 9];
          off += 10;
          if (packed2 & 0x80) off += (2 << (packed2 & 0x07)) * 3;
          off += 1;
          var sz;
          do {
            if (off >= b.length) break;
            sz = b[off++];
            off += sz;
          } while (sz > 0 && off < b.length);
          if (off >= b.length) break;
        } else if (block === 0x21) {
          off++;
          var es;
          do {
            if (off >= b.length) break;
            es = b[off++];
            off += es;
          } while (es > 0 && off < b.length);
        } else {
          return true;
        }
      }
      return frames > 1;
    } catch (e) {
      return true;
    }
  }

  function sharpenCanvas(ctx, w, h) {
    try {
      var imgData = ctx.getImageData(0, 0, w, h);
      var d = imgData.data;
      var out = new Uint8ClampedArray(d);
      var stride = w * 4;
      var amount = 0.75;
      var sat = 1.05;
      var con = 1.05;
      for (var y = 1; y < h - 1; y++) {
        for (var x = 1; x < w - 1; x++) {
          var i = y * stride + x * 4;
          var r = (1 + 4 * amount) * d[i] - amount * (d[i - stride] + d[i + stride] + d[i - 4] + d[i + 4]);
          var g =
            (1 + 4 * amount) * d[i + 1] -
            amount * (d[i - stride + 1] + d[i + stride + 1] + d[i - 4 + 1] + d[i + 4 + 1]);
          var b =
            (1 + 4 * amount) * d[i + 2] -
            amount * (d[i - stride + 2] + d[i + stride + 2] + d[i - 4 + 2] + d[i + 4 + 2]);
          r = con * (r - 128) + 128;
          g = con * (g - 128) + 128;
          b = con * (b - 128) + 128;
          var gray = 0.299 * r + 0.587 * g + 0.114 * b;
          r = gray + (r - gray) * sat;
          g = gray + (g - gray) * sat;
          b = gray + (b - gray) * sat;
          out[i] =
            r < 0 ? 0
            : r > 255 ? 255
            : r;
          out[i + 1] =
            g < 0 ? 0
            : g > 255 ? 255
            : g;
          out[i + 2] =
            b < 0 ? 0
            : b > 255 ? 255
            : b;
        }
      }
      imgData.data.set(out);
      ctx.putImageData(imgData, 0, 0);
      return true;
    } catch (e) {
      return false;
    }
  }

  function cacheStore(src, url) {
    var keys = Object.keys(CACHE);
    if (keys.length >= 300) {
      var oldest = keys[0];
      try {
        URL.revokeObjectURL(CACHE[oldest]);
      } catch (e) {}
      delete CACHE[oldest];
    }
    CACHE[src] = url;
  }

  function finish(canvas, src, img, done) {
    canvas.toBlob(
      function (outBlob) {
        if (outBlob) {
          var outUrl = URL.createObjectURL(outBlob);
          cacheStore(src, outUrl);
          if (img && img.isConnected) {
            img.dataset.pfEnhanced = '1';
            img.src = outUrl;
          }
        }
        done();
      },
      'image/jpeg',
      0.88,
    );
  }

  function renderFromProbe(probe, img, src, done, cleanupProbe) {
    cleanupProbe = cleanupProbe || function () {};
    var wrap = img.closest(WRAP_SELECTOR);
    var targetW = Math.max(wrap && wrap.clientWidth ? wrap.clientWidth : img.clientWidth || 0, 200);
    var targetH = Math.max(
      wrap && wrap.clientHeight ? wrap.clientHeight : img.clientHeight || 0,
      Math.round(targetW * 1.25),
    );
    var nw = probe.naturalWidth || 1;
    var nh = probe.naturalHeight || 1;
    if (nw < 2 || nh < 2 || nw >= 400 || nh >= 400) {
      cleanupProbe();
      done();
      return;
    }
    var scale = Math.max(targetW / nw, targetH / nh);
    if (scale < 1) scale = 1;
    var cw = Math.max(1, Math.round(nw * scale));
    var ch = Math.max(1, Math.round(nh * scale));
    var cap = 640;
    if (cw > cap) {
      ch = Math.max(1, Math.round(ch * (cap / cw)));
      cw = cap;
    }
    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(probe, 0, 0, cw, ch);
    if (sharpenCanvas(ctx, cw, ch)) {
      finish(canvas, src, img, function () {
        cleanupProbe();
        done();
      });
      return;
    }
    // CORS-tainted canvas -> retry via GM fetch (bypasses page CORS)
    fetchBlobGM(src, function (blob) {
      if (!blob) {
        cleanupProbe();
        done();
        return;
      }
      var url = URL.createObjectURL(blob);
      var im2 = new Image();
      im2.onload = function () {
        URL.revokeObjectURL(url);
        var c2 = document.createElement('canvas');
        c2.width = cw;
        c2.height = ch;
        var ctx2 = c2.getContext('2d');
        ctx2.imageSmoothingEnabled = true;
        ctx2.imageSmoothingQuality = 'high';
        ctx2.drawImage(im2, 0, 0, cw, ch);
        if (sharpenCanvas(ctx2, cw, ch)) {
          finish(c2, src, img, function () {
            cleanupProbe();
            done();
          });
        } else {
          cleanupProbe();
          done();
        }
      };
      im2.onerror = function () {
        URL.revokeObjectURL(url);
        cleanupProbe();
        done();
      };
      im2.src = url;
    });
  }

  function processJob(img, src, done) {
    if (/\.gif(\?|$)/i.test(src)) {
      var gVariants = buildVariants(src);
      var gIdx = 0;
      function nextGif() {
        if (gIdx >= gVariants.length) {
          done();
          return;
        }
        fetchBufferGM(gVariants[gIdx], function (buf) {
          if (!buf) {
            gIdx++;
            nextGif();
            return;
          }
          if (isAnimatedGif(buf)) {
            done();
            return;
          }
          var blob = new Blob([buf], { type: 'image/gif' });
          var url = URL.createObjectURL(blob);
          var im = new Image();
          im.onload = function () {
            URL.revokeObjectURL(url);
            renderFromProbe(im, img, src, done);
          };
          im.onerror = function () {
            URL.revokeObjectURL(url);
            gIdx++;
            nextGif();
          };
          im.src = url;
        });
      }
      nextGif();
      return;
    }
    loadProbe(src, function (probe, cleanupProbe) {
      if (!probe) {
        done();
        return;
      }
      renderFromProbe(probe, img, src, done, cleanupProbe);
    });
  }

  function getSource(img) {
    return (
      img.getAttribute('data-pf-enhance-source') ||
      img.getAttribute('data-orig-src') ||
      img.getAttribute('data-src') ||
      img.currentSrc ||
      img.src ||
      ''
    );
  }

  function pump() {
    if (document.hidden) return;
    while (ACTIVE < MAX_CONCURRENT && QUEUE.length > 0) {
      var job = QUEUE.shift();
      if (!job.img.isConnected || job.img.dataset.pfEnhanceState !== 'queued') continue;
      ACTIVE++;
      JOBS_STARTED++;
      var finished = false;
      processJob(job.img, job.src, function () {
        if (finished) return;
        finished = true;
        if (job.img.isConnected) {
          job.img.dataset.pfEnhanceState = 'complete';
        }
        ACTIVE--;
        pump();
      });
    }
  }

  function enqueue(img) {
    if (!img || img.dataset.pfEnhanced === '1' || img.dataset.pfEnhanceState) return;
    if (img.complete && img.naturalWidth === 0) return;
    var src = getSource(img);
    if (!isSharpenableSrc(src)) return;
    img.dataset.pfEnhanceSource = src;
    if (CACHE[src]) {
      img.dataset.pfEnhanced = '1';
      img.dataset.pfEnhanceState = 'complete';
      img.src = CACHE[src];
      return;
    }
    if (JOBS_STARTED + QUEUE.length >= PAGE_JOB_LIMIT) return;
    img.dataset.pfEnhanceState = 'queued';
    QUEUE.push({ img: img, src: src });
    pump();
  }

  function observeImage(img) {
    if (!io || !img || img.dataset.pfEnhanced === '1' || img.dataset.pfEnhanceState) return;
    io.observe(img);
  }

  function observeWithin(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches && root.matches(IMG_SELECTOR)) observeImage(root);
    if (!root.querySelectorAll) return;
    root.querySelectorAll(IMG_SELECTOR).forEach(function (img) {
      observeImage(img);
    });
  }

  function observeInitialImages() {
    document.querySelectorAll(IMG_SELECTOR).forEach(function (img) {
      observeImage(img);
    });
  }

  function init() {
    if (io || mo) return;
    io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            io.unobserve(entry.target);
            enqueue(entry.target);
          }
        });
      },
      { rootMargin: '250px 0px' },
    );
    mo = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          observeWithin(node);
        });
      });
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) pump();
    });
    observeInitialImages();
  }

  return { init: init };
})();

pfThumbEnhancer.init();

/* =========================================================
   #32 JS: cleanGalleryPageGridDOM() — #4 + #7 R3-R4
   URL: https://www.imagefap.com/gallery/{galleryID}
   ========================================================= */
function cleanGalleryPageGridDOM() {
  var path = window.location.pathname.toLowerCase();
  if (
    path.includes('profile') ||
    path.includes('showfavorites') ||
    path.includes('usergallery') ||
    path.includes('fav.page')
  ) {
    return;
  }

  var isGalleryPage =
    path.includes('/pictures/') ||
    path.includes('/gallery/') ||
    path.includes('grandchild.fav.html') ||
    path.includes('picture.gallery.html') ||
    (path.includes('gallery.php') && window.location.search.includes('gid=')) ||
    (path.includes('gallery.html') && !path.includes('profile.gallery'));

  if (!isGalleryPage) return;

  var galleryEl =
    document.getElementById('gallery') ||
    document.querySelector(
      'div#gallery, center.expp-container:has(td[id]), .expp-container:has(a[href*="/photo/"]), .expp-container:has(img[src*="thumb"]), form:has(td[id]), .gallerylist',
    );

  var photoLinks = Array.from(
    (galleryEl || document).querySelectorAll(
      'a[href*="/photo/"], a[href*="/pictures/"]:has(img), a[href*="/image/"]:has(img), a[name]:has(img), td[id] a',
    ),
  ).filter(function (a) {
    return a.querySelector('img') !== null;
  });

  if (!galleryEl && photoLinks.length > 0) {
    galleryEl =
      photoLinks[0].closest('#gallery') ||
      photoLinks[0].closest('.expp-container') ||
      photoLinks[0].closest('form') ||
      photoLinks[0].closest('table') ||
      photoLinks[0].closest('center');
  }

  if (!galleryEl || galleryEl.getAttribute('data-pf-gallery-grid-cleaned') === 'true') return;

  // Extract Back / Close link
  var closeLink =
    (galleryEl || document).querySelector('a[href*="showfavorites.php"], a[href*="usergallery.php"]') ||
    (galleryEl || document).querySelector('a[style*="color:red"], a[style*="color: red"]');
  var closeHref = closeLink ? closeLink.getAttribute('href') : 'javascript:history.back()';
  var closeText = closeLink ? closeLink.textContent.trim() : 'Back to Folder';
  if (closeText.toLowerCase().includes('close')) closeText = 'Gallery';

  // Extract Photo Items
  var seenIds = new Set();
  var photoList = [];

  photoLinks.forEach(function (pLink) {
    var pImg = pLink.querySelector('img');
    if (!pImg) return;

    var tdContainer = pLink.closest('td[id]') || pLink.closest('td');
    var pId = tdContainer && tdContainer.id ? tdContainer.id : pLink.getAttribute('name') || '';
    if (!pId) {
      var match = (pLink.getAttribute('href') || '').match(/\/photo\/(\d+)/);
      if (match) pId = match[1];
    }
    if (pId && seenIds.has(pId)) return;
    if (pId) seenIds.add(pId);

    var pHref = pLink.getAttribute('href') || '#';
    var pSrc =
      pImg.getAttribute('src') || pImg.getAttribute('data-src') || pImg.getAttribute('data-original') || pImg.src || '';
    if (!pSrc) return;

    var origSrc = pSrc;
    var upgradedSrc = upgradeThumbUrl(pSrc);
    var fullResSrc = upgradedSrc
      .replace(/\/images\/grid\//i, '/images/full/')
      .replace(/\/images\/thumb\//i, '/images/full/');
    var altText = pImg.getAttribute('alt') || '';

    var filenameEl = tdContainer ? tdContainer.querySelector('i') : null;
    var filename = filenameEl ? filenameEl.textContent.trim() : '';
    if (!filename && tdContainer) {
      var fileMatch = tdContainer.textContent.match(/([a-zA-Z0-9_\-.]+\.(?:jpg|jpeg|png|gif|webp))/i);
      if (fileMatch) filename = fileMatch[1];
    }

    var dimMatch = tdContainer ? tdContainer.textContent.match(/(\d+)\s*[x×]\s*(\d+)/) : null;
    var dimensions = dimMatch ? dimMatch[1] + ' × ' + dimMatch[2] : '';

    var viewsMatch = tdContainer ? tdContainer.textContent.match(/(\d+[\d,.]*)\s*Views/i) : null;
    var views = viewsMatch ? viewsMatch[1] : '';

    var nativeDeleteLink = tdContainer ? tdContainer.querySelector('a[href*="imgdelete="]') : null;
    var deleteHref = nativeDeleteLink ? (nativeDeleteLink.getAttribute('href') || '') : '';

    photoList.push({
      id: pId || 'photo_' + photoList.length,
      href: pHref,
      src: upgradedSrc,
      fullResSrc: fullResSrc,
      origSrc: origSrc,
      alt: altText,
      filename: filename,
      dimensions: dimensions,
      views: views,
      deleteHref: deleteHref,
    });
  });

  if (photoList.length === 0) return;

  // Mark as cleaned only after confirming photoList has items
  galleryEl.setAttribute('data-pf-gallery-grid-cleaned', 'true');

  // Extract Pagination
  var paginationHtml = '';
  var fontSpan =
    (galleryEl || document).querySelector('font span:has(a.link3), font span:has(a[href*="page="])') ||
    (galleryEl ? galleryEl.querySelector('font span') : null);
  if (fontSpan) {
    var pagLinks = Array.from(fontSpan.childNodes);
    var pagItems = [];
    pagLinks.forEach(function (node) {
      if (node.nodeType === Node.TEXT_NODE) {
        var txt = node.textContent.replace(/[|\s:]+/g, '').trim();
        if (txt) {
          pagItems.push('<span class="pf-pag-text">' + txt + '</span>');
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.tagName === 'B') {
          pagItems.push('<b>' + node.textContent.trim() + '</b>');
        } else if (node.tagName === 'A') {
          var aText = node.textContent.replace(/::/g, '').trim();
          pagItems.push('<a href="' + node.getAttribute('href') + '">' + aText + '</a>');
        }
      }
    });
    if (pagItems.length > 0) {
      paginationHtml = pagItems.join('');
    }
  }

  // Build Modern Container
  var gridContainer = document.createElement('div');
  gridContainer.className = 'pf-gallery-grid-container';

  // Top Pagination (first child per spec 2.1)
  if (paginationHtml) {
    var topPag = document.createElement('div');
    topPag.className = 'pf-gallery-pagination-row';
    topPag.innerHTML = paginationHtml;
    gridContainer.appendChild(topPag);
  }



  // Extract Gallery Description
  var descEl =
    document.querySelector('#cnt_description td > font > span') ||
    document.querySelector('#cnt_description span') ||
    document.querySelector('#gdesc_text');
  var galleryDesc = descEl ? (descEl.value || descEl.textContent || '').trim() : '';

  // Toolbar (second child 2.2)
  var toolbar = document.createElement('div');
  toolbar.className = 'pf-gallery-toolbar-wrap';
  toolbar.innerHTML = `
    ${galleryDesc ? `<div class="pf-gallery-desc-banner"><span class="pf-gallery-desc-quote">“</span>${galleryDesc}<span class="pf-gallery-desc-quote">”</span></div>` : ''}
    <div class="pf-gallery-toolbar">
      <a href="${closeHref}" class="pf-gallery-back-btn expp-extended">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        <span>${closeText}</span>
      </a>
      <div class="pf-toolbar-grid-wrap">
        <a href="javascript:void(0)" class="pf-toolbar-grid-btn expp-extended">
          <span>GRID</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
        </a>
      </div>
    </div>
  `;
  var gridBtn = toolbar.querySelector('.pf-toolbar-grid-btn');
  if (gridBtn) {
    gridBtn.addEventListener('click', function (e) {
      e.preventDefault();
      var nativeGallery = document.getElementById('galleryid_input') || document.getElementById('gal_gid');
      var pathGallery = window.location.pathname.match(/\/(?:gallery|pictures)\/(\d+)/);
      var gid = new URLSearchParams(window.location.search).get('gid') || pathGallery?.[1] || nativeGallery?.value;
      var title = document.querySelector('.pf-gallery-title')?.textContent.trim();
      openGalleryGrid(gid, title);
    });
  }

  // Insert the view toggle. Favorites stays in the redesigned header when that slot exists.
  var isOnePage = false;
  try {
    var curUrl = new URL(window.location.href);
    isOnePage = curUrl.searchParams.get('view') === '2';

    var detailedUrl = new URL(window.location.href);
    detailedUrl.searchParams.set('view', '0');
    detailedUrl.searchParams.delete('page');

    var onePageUrl = new URL(window.location.href);
    onePageUrl.searchParams.set('view', '2');
    onePageUrl.searchParams.delete('page');

    var viewToggle = document.createElement('div');
    viewToggle.className = 'pf-view-toggle-wrap';
    viewToggle.innerHTML = `
      <a href="${detailedUrl.toString()}" class="pf-view-toggle-btn ${!isOnePage ? 'active' : ''}">Detailed Page</a>
      <a href="${onePageUrl.toString()}" class="pf-view-toggle-btn ${isOnePage ? 'active' : ''}">One page</a>
    `;

    var favContainer =
      document.getElementById('favorites_container') ||
      document.querySelector('[id*="favorites_container"]') ||
      document.querySelector('[id*="favorites"]');
    var tbEl = toolbar.querySelector('.pf-gallery-toolbar');
    var tbGridWrap = toolbar.querySelector('.pf-toolbar-grid-wrap');

    var favoriteIsInHeader = !!(favContainer && favContainer.closest('.pf-gallery-header-favorites'));
    if (tbEl && tbGridWrap) {
      tbEl.insertBefore(viewToggle, tbGridWrap);
      if (favContainer && !favoriteIsInHeader) {
        tbEl.insertBefore(favContainer, tbGridWrap);
        favContainer.style.display = '';
        favContainer.setAttribute('data-pf-moved', 'true');
      }
    } else if (tbEl) {
      tbEl.appendChild(viewToggle);
      if (favContainer && !favoriteIsInHeader) {
        tbEl.appendChild(favContainer);
        favContainer.style.display = '';
        favContainer.setAttribute('data-pf-moved', 'true');
      }
    }
  } catch (e) {
    console.warn('[GOD Mode] favorites_container / view toggle relocate failed', e);
  }

  // Relabel the native Favorites control and keep its source behavior intact.
  try {
    var favLink = favContainer ? favContainer.querySelector('a') : null;
    if (!favLink) favLink = toolbar.querySelector('#favorites_container a');
    if (favLink) favLink.textContent = 'Add to your Favorites';

    if (favContainer) {
      // Keep the original node, not a clone, so native click listeners survive closing the popup.
      var favoriteLauncher = favLink || null;
      var refreshFavoritesControl = function () {
        var innerTxt = favContainer.textContent || '';
        var fLink = favContainer.querySelector('a');
        if (fLink && !fLink.closest('table')) {
          favoriteLauncher = fLink;
          if (!/added to/i.test(innerTxt)) fLink.textContent = 'Add to your Favorites';
        }
        if (innerTxt.includes('added to') && fLink && !fLink.classList.contains('pf-fav-unified-btn')) {
          fLink.classList.add('pf-fav-unified-btn');
          fLink.innerHTML = 'Gallery added to <span class="pf-gallery-toolbar-name">your favorites</span> &rarr;';
          Array.from(favContainer.childNodes).forEach(function (node) {
            if (node !== fLink) node.remove();
          });
        }
        // ImageFap's native open state is a direct table, not a form.
        var favPopover = favContainer.querySelector(':scope > table');
        if (favPopover) {
          var submitBtn = favPopover.querySelector('input[type="button"], input[type="submit"]');
          if (submitBtn) submitBtn.classList.add('pf-fav-styled-submit');
          var textInput = favPopover.querySelector('input[type="text"]');
          if (textInput) {
            textInput.classList.add('pf-fav-styled-input');
            textInput.placeholder = 'Or new folder...';
          }
          var selectEl = favPopover.querySelector('select');
          if (selectEl) selectEl.classList.add('pf-fav-styled-select');

          // Native ImageFap swaps the launcher for the form. Put the same node back
          // beside the open form so the control stays visible and remains natively wired.
          if (favoriteLauncher && !favContainer.contains(favoriteLauncher)) {
            favoriteLauncher.classList.add('pf-fav-open-launcher');
            favoriteLauncher.textContent = 'Add to your Favorites';
            favContainer.insertBefore(favoriteLauncher, favContainer.firstChild);
          }
          if (!favPopover.querySelector('.pf-fav-popover-header')) {
            var popoverHeaderRow = document.createElement('tr');
            popoverHeaderRow.className = 'pf-fav-popover-header-row';
            popoverHeaderRow.innerHTML = '<td><div class="pf-fav-popover-header"><span>Add to your Favorites</span><button type="button" class="pf-fav-close-btn" aria-label="Close favorites">&#215;</button></div></td>';
            var popoverBody = favPopover.querySelector('tbody') || favPopover;
            popoverBody.insertBefore(popoverHeaderRow, popoverBody.firstChild);
            var popoverHeader = popoverHeaderRow.querySelector('.pf-fav-popover-header');
            var closeFavoritesBtn = popoverHeader.querySelector('.pf-fav-close-btn');
            if (closeFavoritesBtn) {
              closeFavoritesBtn.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                favPopover.remove();
                if (!favContainer.querySelector(':scope > a') && favoriteLauncher) {
                  var reopenFavoritesBtn = favoriteLauncher;
                  reopenFavoritesBtn.classList.add('pf-fav-reopen-btn');
                  reopenFavoritesBtn.textContent = 'Add to your Favorites';
                  favContainer.appendChild(reopenFavoritesBtn);
                }
              });
            }
          }
        }
      };
      var favObserver = new MutationObserver(refreshFavoritesControl);
      favObserver.observe(favContainer, { childList: true, subtree: true, characterData: true });
      refreshFavoritesControl();
    }
  } catch (e) {}

  // Photos Grid (third child 2.3)
  var photosGrid = document.createElement('div');
  photosGrid.className = 'pf-gallery-photos-grid';

  var isEditMode = new URLSearchParams(window.location.search).get('edit') === '1';

  photoList.forEach(function (photo) {
    var card = document.createElement('div');
    card.className = 'pf-gallery-photo-card';
    card.id = 'photo-card-' + photo.id;
    card.innerHTML = `
      <a href="${photo.href}" class="pf-gallery-photo-link" data-pf-dedup="true">
        <div class="pf-gallery-thumb-wrap">
          <img class="pf-gallery-photo-img" src="${photo.src}" data-orig-src="${photo.origSrc}" alt="${photo.alt}" loading="lazy" onerror="this.onerror=null; if(this.getAttribute('data-orig-src')){ this.src=this.getAttribute('data-orig-src'); } else { this.style.opacity='0.4'; }">
          ${photo.href ? `<a href="${photo.href}" class="pf-gallery-meta-badge pf-meta-dim pf-open-image-btn" onclick="event.stopPropagation()">Open Image</a>` : ''}
          ${photo.views ? `<span class="pf-gallery-meta-badge pf-meta-views"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> ${photo.views}</span>` : ''}
        </div>
      </a>
      <div class="pf-gallery-photo-meta-bar">
        <span class="pf-gallery-photo-name" title="${photo.filename || 'Image'}">${photo.filename || 'Image'}</span>
        ${isEditMode && photo.deleteHref ? `<a href="${photo.deleteHref}" class="pf-card-delete-btn" title="Delete this image">Delete</a>` : ''}
      </div>
    `;

    photosGrid.appendChild(card);
  });
  gridContainer.appendChild(photosGrid);

  // Pagination Row
  if (paginationHtml) {
    var pagContainer = document.createElement('div');
    pagContainer.className = 'pf-gallery-pagination-row';
    pagContainer.innerHTML = paginationHtml;
    gridContainer.appendChild(pagContainer);
  }

  // Add profilegallery class to #gallery
  galleryEl.classList.add('profilegallery');

  // Preserve header card, nav row, owner bar, and editor drawers (nested under #gallery)
  var existingNavRow =
    galleryEl.querySelector(':scope > .pf-profile-nav-row') ||
    galleryEl.querySelector('.pf-profile-nav-row') ||
    document.querySelector('.pf-profile-nav-row');
  var existingHeader =
    galleryEl.querySelector(':scope > .pf-gallery-header-card') ||
    galleryEl.querySelector('.pf-gallery-header-card') ||
    document.querySelector('.pf-gallery-header-card');
  var existingOwnerBar =
    galleryEl.querySelector(':scope > .pf-gallery-owner-bar') ||
    galleryEl.querySelector('.pf-gallery-owner-bar') ||
    document.querySelector('.pf-gallery-owner-bar');
  var existingDescPanel =
    galleryEl.querySelector(':scope > .pf-gallery-desc-editor') ||
    galleryEl.querySelector('.pf-gallery-desc-editor') ||
    document.querySelector('.pf-gallery-desc-editor');
  var existingTagsPanel =
    galleryEl.querySelector(':scope > .pf-gallery-tags-editor') ||
    galleryEl.querySelector('.pf-gallery-tags-editor') ||
    document.querySelector('.pf-gallery-tags-editor');

  var bottomTable = document.querySelector('table[cellpadding="0"][style*="text-align:left"]');
  var bottomWrap = null;
  if (bottomTable) {
    bottomWrap = document.createElement('div');
    bottomWrap.className = 'pf-gallery-users-wrap';
    bottomWrap.style.width = '100%';
    bottomWrap.style.boxSizing = 'border-box';
  }
  galleryEl.innerHTML = '';
  if (existingNavRow) galleryEl.appendChild(existingNavRow); // Nav row is first child under #gallery
  if (existingHeader) galleryEl.appendChild(existingHeader); // Header card is second child
  if (existingOwnerBar) galleryEl.appendChild(existingOwnerBar); // Owner bar is third child
  if (existingDescPanel) galleryEl.appendChild(existingDescPanel); // Description editor drawer
  if (existingTagsPanel) galleryEl.appendChild(existingTagsPanel); // Tags editor drawer
  // C2: toolbar as direct child of #gallery (per spec)
  galleryEl.appendChild(toolbar);
  // C3: grid container with 3 children (pagination, photos, pagination)
  galleryEl.appendChild(gridContainer);
  if (bottomWrap && bottomTable) {
    try {
      bottomTable.querySelectorAll('img').forEach(function (im) {
        var s = im.getAttribute('src') || '';
        if (s && !s.includes('unknown.jpg')) {
          im.setAttribute('data-orig-src', s);
          im.src = upgradeThumbUrl(s);
        }
      });
    } catch (e) {}
    bottomWrap.appendChild(bottomTable);
    galleryEl.appendChild(bottomWrap);
  }

  // Bottom Utility Bar (Permalink / BBCode / Share / Report)
  try {
    var currentGidMatch =
      window.location.href.match(/gid=(\d+)/) || window.location.pathname.match(/\/(?:gallery|pictures)\/(\d+)/);
    var currentGid = currentGidMatch ? currentGidMatch[1] : (photoList[0] ? photoList[0].id : '');

    var bottomActions = document.createElement('div');
    bottomActions.className = 'pf-gallery-bottom-actions';
    bottomActions.innerHTML = `
      <a href="javascript:void(0)" class="pf-bottom-action-btn pf-copy-link-btn" title="Copy gallery permalink">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        <span>Copy Link</span>
      </a>
      <a href="javascript:void(0)" class="pf-bottom-action-btn pf-bbcode-btn" title="Generate HTML / BBCode">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
        <span>BBCode</span>
      </a>
      <a href="javascript:void(0)" class="pf-bottom-action-btn pf-share-btn" title="Share with a friend">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
        <span>Share</span>
      </a>
      <a href="/contact.php?abuse=2&gid=${currentGid}" class="pf-bottom-action-btn pf-report-btn" title="Report this gallery">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        <span>Report</span>
      </a>
    `;

    var copyBtn = bottomActions.querySelector('.pf-copy-link-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', function (e) {
        e.preventDefault();
        var linkUrl = currentGid ? 'https://www.imagefap.com/gallery/' + currentGid : window.location.href;
        navigator.clipboard.writeText(linkUrl).then(function () {
          var span = copyBtn.querySelector('span');
          if (span) {
            var orig = span.textContent;
            span.textContent = 'Copied!';
            setTimeout(function () { span.textContent = orig; }, 2000);
          }
        });
      });
    }
    var bbcodeBtn = bottomActions.querySelector('.pf-bbcode-btn');
    if (bbcodeBtn) {
      bbcodeBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (currentGid) {
          window.open('/links.php?gid=' + currentGid, 'links', 'status=0,toolbar=0,menubar=0,width=680,height=720');
        }
      });
    }
    var shareBtn = bottomActions.querySelector('.pf-share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', function (e) {
        e.preventDefault();
        var nativeShare = document.getElementById('share_lnk');
        if (nativeShare) {
          nativeShare.click();
        } else if (window.share && typeof window.share.show === 'function') {
          window.share.show();
        }
      });
    }

    galleryEl.appendChild(bottomActions);

    // Ensure gallery and all ancestor elements are visible (defensive against legacy wrapper hiding)
    var cur = galleryEl;
    while (cur && cur !== document.body) {
      if (cur.style && cur.style.display === 'none') {
        cur.style.display = '';
      }
      cur = cur.parentElement;
    }

    // Hide raw unstyled native footer links that are siblings after #gallery
    try {
      var nextSib = galleryEl.nextElementSibling;
      while (nextSib) {
        var toHide = nextSib;
        nextSib = nextSib.nextElementSibling;
        if (toHide && !toHide.contains(galleryEl)) {
          toHide.style.display = 'none';
        }
      }
      var shareLnk = document.getElementById('share_lnk');
      if (shareLnk) {
        var shareFont = shareLnk.closest('font') || shareLnk;
        if (shareFont && !shareFont.contains(galleryEl)) shareFont.style.display = 'none';
      }
      var abuseLink = document.querySelector('a[href*="contact.php?abuse="]:not(.pf-bottom-action-btn)');
      if (abuseLink && !abuseLink.contains(galleryEl)) {
        var abuseCenter = abuseLink.closest('center');
        if (abuseCenter && !abuseCenter.contains(galleryEl)) {
          abuseCenter.style.display = 'none';
        } else {
          abuseLink.style.display = 'none';
        }
      }
    } catch (err) {
      console.warn('[GOD Mode] footer cleanup error', err);
    }
  } catch (e) {
    console.warn('[GOD Mode] bottom utility bar mount failed', e);
  }

  // Hide ad-provider divs (task 4) — immediate child script
  try {
    document.querySelectorAll('div > script[src*="a.magsrv.com/ad-provider.js"]').forEach(function (s) {
      if (s.parentElement) s.parentElement.style.setProperty('display', 'none', 'important');
    });
  } catch (e) {}
}

/* =========================================================
   #33 JS: cleanVideoBrowseDOM() — #9 R1-R4
   URL: https://www.imagefap.com/browse-video.php
   ========================================================= */
function cleanVideoBrowseDOM() {
  var browseVideosContainer = document.querySelector('.browse_videos');
  var leftSide = document.querySelector('.left_side');
  var rightSide = document.querySelector('.right_side');

  if (!browseVideosContainer && !leftSide && !rightSide) return;

  // 1. Extract Niches & Populate Header Dropdown + Kinetic Marquee
  var niches = [];
  if (leftSide) {
    var catElements = leftSide.querySelectorAll('.changeCat');
    catElements.forEach(function (cat) {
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
    }
  }

  var cachedNiches = niches;
  if (!cachedNiches || cachedNiches.length === 0) {
    try {
      var raw = GM_getValue('pf_cached_niches', '');
      if (raw) cachedNiches = JSON.parse(raw);
    } catch (e) {}
  }

  if (cachedNiches && cachedNiches.length > 0) {
    setupNichesNavbarTab(cachedNiches);
    var existingTicker = document.querySelector('.pf-niches-wrapper');
    if (!existingTicker) {
      var ticker = buildNichesTicker(cachedNiches);
      var rightSideTop = document.querySelector('.right_side_top');
      if (rightSideTop && rightSideTop.parentElement) {
        rightSideTop.parentElement.insertBefore(ticker, rightSideTop);
      } else {
        var mainEl = document.getElementById('main') || document.querySelector('body > center');
        if (mainEl && mainEl.parentElement) {
          mainEl.parentElement.insertBefore(ticker, mainEl);
        }
      }
    }
  }

  // 2. Hide left sidebar and expand right container to full width
  if (leftSide) {
    leftSide.innerHTML = '';
    leftSide.style.setProperty('display', 'none', 'important');
    leftSide.style.setProperty('width', '0px', 'important');
    leftSide.style.setProperty('height', '0px', 'important');
    leftSide.style.setProperty('padding', '0px', 'important');
    leftSide.style.setProperty('margin', '0px', 'important');
    leftSide.remove();
  }
  if (rightSide) {
    rightSide.style.setProperty('float', 'none', 'important');
  }

  // 3. Move .browse_videos_text outside .right_side_top directly below niches
  var browseVideosText = document.querySelector('.browse_videos_text');
  var rightSideTop = document.querySelector('.right_side_top');
  if (browseVideosText && rightSideTop && rightSideTop.contains(browseVideosText)) {
    rightSideTop.parentElement.insertBefore(browseVideosText, rightSideTop);
  }

  // 4. Inject "COLUMNS PER ROW" Dropdown Toolbar Control
  if (rightSideTop && !rightSideTop.querySelector('#pf-select-video-cols')) {
    var savedCols = GM_getValue('pf_video_cols', '4');

    var colGroup = document.createElement('div');
    colGroup.className = 'pf-toolbar-group';

    var colLabel = document.createElement('span');
    colLabel.className = 'pf-toolbar-label';
    colLabel.textContent = 'COLUMNS PER ROW';
    colGroup.appendChild(colLabel);

    var colSelect = document.createElement('select');
    colSelect.id = 'pf-select-video-cols';
    colSelect.className = 'pf-toolbar-select';

    var options = [
      { val: '1', label: '1 Column' },
      { val: '2', label: '2 Columns' },
      { val: '3', label: '3 Columns' },
      { val: '4', label: '4 Columns' },
      { val: '5', label: '5 Columns' },
    ];

    options.forEach(function (opt) {
      var optEl = document.createElement('option');
      optEl.value = opt.val;
      optEl.textContent = opt.label;
      if (opt.val === savedCols) optEl.selected = true;
      colSelect.appendChild(optEl);
    });

    colSelect.addEventListener('change', function () {
      var chosen = colSelect.value;
      GM_setValue('pf_video_cols', chosen);
      var gridEl = document.querySelector('.browse_videos') || document.querySelector('.pf-videos-grid');
      if (gridEl) {
        gridEl.classList.remove(
          'pf-videos-cols-1',
          'pf-videos-cols-2',
          'pf-videos-cols-3',
          'pf-videos-cols-4',
          'pf-videos-cols-5',
        );
        gridEl.classList.add('pf-videos-cols-' + chosen);
      }
    });

    colGroup.appendChild(colSelect);
    rightSideTop.insertBefore(colGroup, rightSideTop.firstChild);

    // Bundle results_per_page_text + select[name="videos_per_page"] into a single right group
    var rppText = rightSideTop.querySelector('.results_per_page_text');
    var rppSelect = rightSideTop.querySelector('select[name="videos_per_page"]');
    var clearDiv = rightSideTop.querySelector('.clear');
    if (clearDiv) clearDiv.remove();

    if (rppText && rppSelect && !rightSideTop.querySelector('.pf-toolbar-right')) {
      var rppGroup = document.createElement('div');
      rppGroup.className = 'pf-toolbar-group pf-toolbar-right';
      rightSideTop.appendChild(rppGroup);
      rppGroup.appendChild(rppText);
      rppGroup.appendChild(rppSelect);
    }
  }

  // 5. Transform Video Items into .pf-videos-grid
  if (browseVideosContainer && browseVideosContainer.getAttribute('data-pf-cleaned') !== 'true') {
    var videoItems = browseVideosContainer.querySelectorAll('.video_item');
    var cards = [];

    videoItems.forEach(function (item) {
      var img = item.querySelector('img');
      var titleLink = null;
      var imgLink = null;

      var allLinks = item.querySelectorAll('a[href*="video.php?vid="]');
      allLinks.forEach(function (a) {
        if (a.querySelector('img')) {
          imgLink = a;
        } else if (!titleLink && (a.textContent || '').trim().length > 0) {
          titleLink = a;
        }
      });

      if (!titleLink && allLinks.length > 0) titleLink = allLinks[0];
      if (!imgLink && img && img.closest('a')) imgLink = img.closest('a');

      var videoUrl = (titleLink ? titleLink.href : '') || (imgLink ? imgLink.href : '');
      var titleText = titleLink ? (titleLink.textContent || '').replace(/[\r\n\t]+/g, ' ').trim() : 'Video';
      var imgSrc = img ? img.getAttribute('src') || '' : '';

      var duration = '';
      var dateText = '';
      var innerTdList = item.querySelectorAll('table td.blk_videos');
      if (innerTdList.length >= 2) {
        duration = (innerTdList[0].textContent || '').trim();
        dateText = (innerTdList[1].textContent || '').trim();
      } else if (innerTdList.length === 1) {
        duration = (innerTdList[0].textContent || '').trim();
      }

      if (imgSrc && videoUrl) {
        var card = document.createElement('div');
        card.className = 'pf-video-card';

        var thumbWrap = document.createElement('div');
        thumbWrap.className = 'pf-video-thumb-wrap';

        var thumbAnchor = document.createElement('a');
        thumbAnchor.className = 'pf-video-thumb-link';
        thumbAnchor.href = videoUrl;

        var thumbImg = document.createElement('img');
        thumbImg.className = 'pf-video-thumb';
        thumbImg.src = imgSrc;
        thumbImg.alt = titleText;
        thumbImg.loading = 'lazy';

        if (img && img.getAttribute('onmouseover')) {
          thumbImg.setAttribute('onmouseover', img.getAttribute('onmouseover'));
        }
        if (img && img.getAttribute('onmouseout')) {
          thumbImg.setAttribute('onmouseout', img.getAttribute('onmouseout'));
        }

        thumbAnchor.appendChild(thumbImg);
        thumbWrap.appendChild(thumbAnchor);

        if (duration) {
          var durBadge = document.createElement('span');
          durBadge.className = 'pf-video-duration';
          durBadge.textContent = duration;
          thumbWrap.appendChild(durBadge);
        }

        card.appendChild(thumbWrap);

        var infoDiv = document.createElement('div');
        infoDiv.className = 'pf-video-info';

        var titleAnchor = document.createElement('a');
        titleAnchor.className = 'pf-video-title';
        titleAnchor.href = videoUrl;
        titleAnchor.textContent = titleText;
        titleAnchor.title = titleText;
        infoDiv.appendChild(titleAnchor);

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
      }
    });

    if (cards.length > 0) {
      var currentCols = GM_getValue('pf_video_cols', '4');
      browseVideosContainer.setAttribute('data-pf-cleaned', 'true');
      browseVideosContainer.innerHTML = '';
      browseVideosContainer.className = 'pf-videos-grid pf-videos-cols-' + currentCols;
      cards.forEach(function (c) {
        browseVideosContainer.appendChild(c);
      });
    }
  }

  // 4. Modernize Pagination Area
  var paginationArea = document.querySelector('.pagination_area');
  if (paginationArea && paginationArea.getAttribute('data-pf-cleaned') !== 'true') {
    paginationArea.setAttribute('data-pf-cleaned', 'true');
    var pageDiv = paginationArea.querySelector('div');
    if (pageDiv) {
      var childNodes = Array.from(pageDiv.childNodes);
      childNodes.forEach(function (node) {
        if (node.nodeType === Node.TEXT_NODE && node.textContent.includes('|')) {
          node.remove();
        }
      });
      pageDiv.querySelectorAll('a.link3').forEach(function (a) {
        var txt = (a.textContent || '').trim();
        if (txt.includes('next')) {
          a.textContent = 'Next →';
        } else if (txt.includes('prev')) {
          a.textContent = '← Prev';
        }
      });
    }
  }
}

/* =========================================================
   #34 JS: cleanRandomImagesDOM() — #12 R1-R4
   URL: https://www.imagefap.com/random.php
   ========================================================= */
// =========================================================
// RANDOM IMAGES PAGE ENHANCEMENT
// =========================================================
function cleanRandomImagesDOM() {
  if (!window.location.pathname.toLowerCase().includes('random.php')) return;

  // 1. Convert Legacy Blue Title to ImageFap H2 Heading
  var titleTd = document.querySelector('td[style*="background: url(img/win-fff.gif) #3366cc"], td[style*="#3366cc"]');
  if (
    titleTd &&
    titleTd.textContent.includes('Search for random images') &&
    !document.querySelector('.pf-random-heading')
  ) {
    var h2 = document.createElement('h2');
    h2.className = 'pf-random-heading';
    h2.textContent = 'Search for Random Images';
    var topTable = titleTd.closest('table');
    if (topTable && topTable.parentElement) {
      topTable.parentElement.insertBefore(h2, topTable);
      titleTd.parentElement.remove();
    }
  }

  // 2. Wrap Facets into modern Sticky Card Container (preserving nested #facets)
  var facetsUl = document.getElementById('facets');
  if (facetsUl && !facetsUl.closest('.pf-random-facets-card')) {
    var facetTable = facetsUl.closest('table[width="150"]');
    if (facetTable) {
      facetTable.classList.add('pf-random-facets-card');
      var titleFont = facetTable.querySelector('font[color="white"] b');
      if (titleFont && !facetTable.querySelector('.pf-random-facets-title')) {
        var titleDiv = document.createElement('div');
        titleDiv.className = 'pf-random-facets-title';
        titleDiv.textContent = 'Narrow Selection';
        var fontEl = titleFont.closest('font');
        if (fontEl && fontEl.parentElement) {
          fontEl.parentElement.insertBefore(titleDiv, fontEl);
          fontEl.remove();
        }
      }
      var facetBrs = facetTable.querySelectorAll('br');
      facetBrs.forEach(function (br) {
        br.remove();
      });
      var pre = facetTable.querySelector('pre');
      if (pre) pre.remove();
    }
  }

  // 3. Setup LightGallery on Random Images
  var randomContainer = document.querySelector('.msnrRandom');
  if (randomContainer && randomContainer.getAttribute('data-pf-lg-setup') !== 'true') {
    randomContainer.setAttribute('data-pf-lg-setup', 'true');
    var photoAnchors = randomContainer.querySelectorAll('a[href*="/photo/"]');

    photoAnchors.forEach(function (a, index) {
      var img = a.querySelector('img');
      if (img) {
        var thumbSrc = img.getAttribute('src') || '';
        var fullSrc = thumbSrc.replace(/\/thumb\//i, '/full/');
        a.setAttribute('data-src', fullSrc);
        a.setAttribute('data-sub-html', '<h4>Random Photo #' + (index + 1) + '</h4>');
      }
    });

    if (typeof lightGallery === 'function') {
      try {
        lightGallery(randomContainer, {
          selector: 'a[data-src]',
          download: true,
          counter: true,
          enableDrag: true,
          enableSwipe: true,
          mode: 'lg-fade',
        });
      } catch (e) {}
    }
  }

  // 4. Trigger Masonry Recalibration via standard resize event & layout call
  setTimeout(function () {
    window.dispatchEvent(new Event('resize'));
    try {
      if (typeof $ !== 'undefined' && $.fn && $.fn.masonry) {
        $('.msnrRandom').masonry('layout');
      }
    } catch (e) {}
  }, 100);
  setTimeout(function () {
    window.dispatchEvent(new Event('resize'));
    try {
      if (typeof $ !== 'undefined' && $.fn && $.fn.masonry) {
        $('.msnrRandom').masonry('layout');
      }
    } catch (e) {}
  }, 500);
}

var creatorColorMap = new Map();
var creatorColorPalette = [
  { name: 'Froly', bg: '#FD7C86', text: '#1e222a' },
  { name: 'Eastern Blue', bg: '#17A6BA', text: '#ffffff' },
  { name: 'Tulip Tree', bg: '#E2A63D', text: '#1e222a' },
  { name: 'Fuchsia Blue', bg: '#803CEF', text: '#ffffff' },
  { name: 'Algae Green', bg: '#8FE5C1', text: '#1e222a' },
  { name: 'Picton Blue', bg: '#44AFE1', text: '#ffffff' },
  { name: 'Mona Lisa', bg: '#FEA19A', text: '#1e222a' },
  { name: 'Blumine', bg: '#0E5D7D', text: '#ffffff' },
  { name: 'Caper', bg: '#D2EBAB', text: '#1e222a' },
  { name: 'Apricot Peach', bg: '#FBCEB1', text: '#1e222a' },
];

function getCreatorColor(name) {
  if (!name) return creatorColorPalette[0];
  var normalized = name.trim().toLowerCase();
  if (!creatorColorMap.has(normalized)) {
    var nextIndex = creatorColorMap.size % creatorColorPalette.length;
    creatorColorMap.set(normalized, creatorColorPalette[nextIndex]);
  }
  return creatorColorMap.get(normalized);
}

function cleanHottestGalleriesDOM() {
  var tables = document.querySelectorAll('table[width="750"]');
  tables.forEach(function (table) {
    if (table.getAttribute('data-pf-cleaned') === 'true') return;

    var rows = table.querySelectorAll('tr');
    if (rows.length < 2) return;

    var tiles = [];
    var dateGroups = [];
    var currentGroup = { date: 'Recent Galleries', items: [] };

    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var bgcolor = row.getAttribute('bgcolor');

      // 1. Date Header Detection
      var h2 = row.querySelector('h2');
      if (h2) {
        var dateText = (h2.textContent || '').trim();
        if (dateText) {
          if (currentGroup.items.length > 0) {
            dateGroups.push(currentGroup);
          }
          currentGroup = { date: dateText, items: [] };
        }
        continue;
      }

      // 2. Featured Thumbnail Galleries (Header row + Thumb row)
      if (bgcolor === '#E5E5E5' && row.id) {
        var headerRow = row;
        var thumbRow = rows[i + 1];

        var galleryLink = headerRow.querySelector('a.link3') || headerRow.querySelector('a[href*="/gallery/"]');
        var galleryUrl = galleryLink ? galleryLink.href : '';

        var titleText = '';
        var authorText = '';
        var fontSpan = headerRow.querySelector('font span');
        if (fontSpan) {
          var boldTitle = fontSpan.querySelector('b');
          if (boldTitle) {
            titleText = (boldTitle.textContent || '').trim();
          }
          var spanText = (fontSpan.textContent || '')
            .replace(/[\r\n\t]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          var byMatch = spanText.match(/by\s+([A-Za-z0-9_\-\.]+)/i);
          if (byMatch && byMatch[1]) {
            authorText = byMatch[1].trim();
          }
        }
        if (!titleText && galleryLink) {
          titleText = (galleryLink.getAttribute('title') || galleryLink.textContent || '')
            .replace(/^View\s+/i, '')
            .trim();
        }
        if (!titleText) titleText = 'Gallery ' + headerRow.id;

        var isHD = !!headerRow.querySelector('img[src*="huge_img.gif"], img[alt*="High Definition"]');

        var dateText = '';
        var tdList = headerRow.querySelectorAll('td');
        if (tdList.length >= 3) {
          dateText = (tdList[2].textContent || '').replace(/[\r\n\t\s]+/g, ' ').trim();
        }

        if (thumbRow) {
          var photoLinks = thumbRow.querySelectorAll('a[href*="/photo/"]');
          photoLinks.forEach(function (a, photoIndex) {
            var img = a.querySelector('img');
            if (img) {
              var src = img.getAttribute('src') || '';
              var alt = img.getAttribute('alt') || '';
              if (src) {
                var isGif = src.toLowerCase().includes('.gif') || alt.toLowerCase().includes('.gif');

                var tile = document.createElement('div');
                tile.className = 'pf-stream-tile';

                // 1. Media Frame
                var mediaFrame = document.createElement('a');
                mediaFrame.className = 'pf-stream-media-frame';
                mediaFrame.href = a.href;

                var streamImg = document.createElement('img');
                streamImg.className = 'pf-stream-img';
                streamImg.src = src;
                streamImg.alt = alt || titleText;
                streamImg.loading = 'lazy';
                mediaFrame.appendChild(streamImg);

                tile.appendChild(mediaFrame);

                // 2. Top Floating Scrim: Centered Gallery Title
                var topScrim = document.createElement('div');
                topScrim.className = 'pf-stream-top-scrim';

                var titleAnchor = document.createElement('a');
                titleAnchor.className = 'pf-stream-top-title';
                titleAnchor.href = galleryUrl || '#';
                titleAnchor.textContent = titleText;
                titleAnchor.title = 'Open ' + titleText;
                topScrim.appendChild(titleAnchor);

                tile.appendChild(topScrim);

                // 3. Bottom Floating Scrim: Centered Creator & Date
                if (authorText || dateText) {
                  var bottomScrim = document.createElement('div');
                  bottomScrim.className = 'pf-stream-bottom-scrim';

                  if (authorText) {
                    var creatorBadge = document.createElement('div');
                    creatorBadge.className = 'pf-stream-creator-badge';
                    var badgeColor = getCreatorColor(authorText);
                    creatorBadge.style.setProperty('background-color', badgeColor.bg, 'important');
                    creatorBadge.style.setProperty('color', badgeColor.text, 'important');

                    var seqIndex = photoIndex + 1;
                    var altMatch = alt.match(/(\d+)\s+of\s+\d+/i);
                    if (altMatch && altMatch[1]) {
                      seqIndex = altMatch[1];
                    }

                    var numSpan = document.createElement('span');
                    numSpan.className = 'pf-badge-num';
                    numSpan.textContent = seqIndex;
                    creatorBadge.appendChild(numSpan);

                    var sepSpan = document.createElement('span');
                    sepSpan.className = 'pf-badge-sep';
                    creatorBadge.appendChild(sepSpan);

                    var userLink = document.createElement('a');
                    userLink.className = 'pf-badge-user';
                    userLink.href = 'https://www.imagefap.com/profile.php?user=' + encodeURIComponent(authorText);
                    userLink.title = 'View ' + authorText + "'s Profile";
                    userLink.target = '_blank';
                    userLink.textContent = authorText;
                    creatorBadge.appendChild(userLink);

                    bottomScrim.appendChild(creatorBadge);
                  }

                  if (dateText) {
                    var dateSpan = document.createElement('span');
                    dateSpan.className = 'pf-stream-date';
                    dateSpan.textContent = dateText;
                    bottomScrim.appendChild(dateSpan);
                  }

                  tile.appendChild(bottomScrim);
                }

                tiles.push(tile);
              }
            }
          });
        }
        continue;
      }

      // 3. Dynamic Text Gallery Archive Links
      var archiveLink = row.querySelector('a.link3, a[href*="/gallery/"]');
      if (archiveLink && row.id && !row.querySelector('a[href*="/photo/"]')) {
        var aUrl = archiveLink.href || '';
        var catEl = row.querySelector('font[color="#FF6600"], b font');
        var aCat = catEl ? (catEl.textContent || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim() : '';

        var titleSpan = row.querySelector('font > span > span') || row.querySelector('span[style*="font-size:11px"]');
        var aTitle = titleSpan ? (titleSpan.textContent || '').trim() : '';
        if (!aTitle) {
          aTitle = (archiveLink.getAttribute('title') || archiveLink.textContent || '')
            .replace(/^View\s+/i, '')
            .trim();
        }
        aTitle = aTitle.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();

        var rightTd = row.querySelector('td[align="right"]') || row.children[row.children.length - 1];
        var aCountText = rightTd ? (rightTd.textContent || '').trim() : '';
        var numMatch = aCountText.match(/(\d+)/);
        var aPicsCount = numMatch ? numMatch[1] : aCountText;

        currentGroup.items.push({
          id: row.id,
          url: aUrl,
          title: aTitle,
          category: aCat,
          picsCount: aPicsCount
        });
      }
    }

    if (currentGroup.items.length > 0) {
      dateGroups.push(currentGroup);
    }

    if (tiles.length > 0 || dateGroups.length > 0) {
      table.setAttribute('data-pf-cleaned', 'true');
      var fragment = document.createDocumentFragment();

      // 1. Featured Masonry Stream
      if (tiles.length > 0) {
        var container = document.createElement('div');
        container.className = 'pf-master-masonry-stream';
        tiles.forEach(function (t) {
          container.appendChild(t);
        });
        fragment.appendChild(container);
      }

      // 2. Recent Galleries Archive (3-Column Grid)
      if (dateGroups.length > 0) {
        var archiveContainer = document.createElement('div');
        archiveContainer.className = 'pf-home-archive-container';

        dateGroups.forEach(function (group) {
          if (!group.items.length) return;

          var sectionWrap = document.createElement('div');
          sectionWrap.className = 'pf-home-archive-section';

          var header = document.createElement('div');
          header.className = 'pf-home-archive-header';

          var dateTitle = document.createElement('span');
          dateTitle.className = 'pf-home-archive-date-title';
          dateTitle.textContent = group.date;

          var totalBadge = document.createElement('span');
          totalBadge.className = 'pf-home-archive-total-count';
          totalBadge.textContent = group.items.length + (group.items.length === 1 ? ' Gallery' : ' Galleries');

          header.appendChild(dateTitle);
          header.appendChild(totalBadge);
          sectionWrap.appendChild(header);

          var grid = document.createElement('div');
          grid.className = 'pf-home-archive-grid';

          group.items.forEach(function (item) {
            var card = document.createElement('a');
            card.className = 'pf-home-archive-card';
            card.href = item.url;
            card.title = item.title;

            var info = document.createElement('div');
            info.className = 'pf-home-archive-info';

            var titleEl = document.createElement('span');
            titleEl.className = 'pf-home-archive-title';
            titleEl.textContent = item.title;
            info.appendChild(titleEl);

            if (item.category) {
              var sepEl = document.createElement('span');
              sepEl.className = 'pf-home-archive-sep';
              sepEl.textContent = '·';
              info.appendChild(sepEl);

              var catEl = document.createElement('span');
              catEl.className = 'pf-home-archive-category';
              catEl.textContent = item.category;
              info.appendChild(catEl);
            }

            card.appendChild(info);

            if (item.picsCount) {
              var countEl = document.createElement('span');
              countEl.className = 'pf-home-archive-count';
              countEl.textContent = item.picsCount + ' pics';
              card.appendChild(countEl);
            }

            grid.appendChild(card);
          });

          sectionWrap.appendChild(grid);
          archiveContainer.appendChild(sectionWrap);
        });

        fragment.appendChild(archiveContainer);
      }

      table.parentNode.insertBefore(fragment, table);
      table.remove();
    }
  });
}

function cleanCategoriesDOM() {
  var catCells = document.querySelectorAll('td#cat, [id="cat"]');
  if (!catCells || catCells.length === 0) return;
  if (document.querySelector('.pf-categories-grid, .pf-category-grid')) return;

  var grid = document.createElement('div');
  grid.className = 'pf-categories-grid pf-category-grid';

  catCells.forEach(function (catCell) {
    var bEl = catCell.querySelector('b');
    var titleText = bEl ? bEl.textContent.trim() : '';
    if (!titleText) return;

    var linkEl = catCell.querySelector('a[href*="/pics/"]') || catCell.querySelector('a');
    var href = linkEl ? linkEl.getAttribute('href') : '';
    var img = catCell.querySelector('img');
    var imgSrc = img ? img.getAttribute('src') || '' : '';
    var altText = img ? img.getAttribute('alt') || '' : titleText;

    var iEl = catCell.querySelector('i');
    var countText = iEl ? iEl.textContent.trim() : '';

    var isNew =
      !!catCell.querySelector('span[style*="color:red"], span[style*="color: red"]') ||
      titleText.toLowerCase().includes('*new*');
    titleText = titleText.replace(/\*NEW\*/gi, '').trim();

    var card = document.createElement('a');
    card.className = 'pf-category-card';
    card.href = href ? toAbsoluteUrl(href) : '#';

    // 1. Image Thumbnail
    var imgWrap = document.createElement('div');
    imgWrap.className = 'pf-category-img-wrap';
    var imgEl = document.createElement('img');
    imgEl.src = imgSrc ? toAbsoluteUrl(imgSrc) : '';
    imgEl.alt = altText;
    imgEl.loading = 'lazy';
    imgWrap.appendChild(imgEl);
    card.appendChild(imgWrap);

    // 2. Optional *NEW* Badge
    if (isNew) {
      var badge = document.createElement('span');
      badge.className = 'pf-category-badge-new';
      badge.textContent = 'NEW';
      card.appendChild(badge);
    }

    // 3. Bottom Frosted Glass Scrim
    var scrim = document.createElement('div');
    scrim.className = 'pf-category-scrim';

    var titleSpan = document.createElement('span');
    titleSpan.className = 'pf-category-title';
    titleSpan.textContent = titleText;
    scrim.appendChild(titleSpan);

    if (countText) {
      var countSpan = document.createElement('span');
      countSpan.className = 'pf-category-count';
      countSpan.textContent = countText;
      scrim.appendChild(countSpan);
    }

    card.appendChild(scrim);
    grid.appendChild(card);
  });

  // Find the true outermost table containing all category cells
  var firstCell = catCells[0];
  var innerTable = firstCell.closest('table');
  var outerTable = innerTable && innerTable.parentElement ? innerTable.parentElement.closest('table') : null;
  if (!outerTable) {
    outerTable =
      firstCell.closest('center.expp-container > table') ||
      document.querySelector('center.expp-container > table') ||
      innerTable;
  }

  if (outerTable && outerTable.parentNode) {
    outerTable.parentNode.replaceChild(grid, outerTable);
  }
}

function upgradeThumbUrl(src) {
  if (!src) return '';
  if (src.includes('?secure=') || src.includes('&secure=')) {
    return src;
  }
  return src.replace(/\/images\/thumb\//i, '/images/grid/').replace(/\/images\/mini\//i, '/images/grid/');
}

/* =========================================================
   #35 CSS: Section 5L (line 5226–6399)
   URL: https://www.imagefap.com/profile.php?user={username}
   ========================================================= */
