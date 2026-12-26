function cleanSinglePhotoPageDOM() {
  if (document.querySelector('.pf-photo-master-wrapper')) return;

  var slideshow = document.querySelector('#slideshow');
  var naviCavi = document.querySelector('#_navi_cavi, ._navi_cavi');
  if (!slideshow && !naviCavi) return;

  document.body.classList.add('pf-photo-view-active');

  // 1. Scrape Static Data
  var galleryLink = document.querySelector('a[href*="gallery.php?gid="]');
  var galleryTitle = galleryLink ? (galleryLink.textContent || '').trim().replace(/\s+/g, ' ') : 'Gallery';
  var galleryUrl = galleryLink ? galleryLink.href : 'javascript:history.back()';

  var uploaderLink = document.querySelector('a[href*="profile.php?user="]');
  var uploaderName = 'Uploader';
  if (uploaderLink) {
    var uMatch = uploaderLink.href.match(/[?&]user=([^&#]+)/i);
    if (uMatch && uMatch[1]) {
      uploaderName = decodeURIComponent(uMatch[1]);
    } else {
      var rawText = (uploaderLink.textContent || '').trim();
      if (rawText && rawText.toLowerCase() !== 'profile') {
        uploaderName = rawText;
      }
    }
  }
  var uploaderProfileUrl = uploaderLink ? uploaderLink.href : '#';

  var uploaderAvatar = document.querySelector(
    'table[height="60"] td[rowspan] > img, table[height="60"] td[rowspan] img, table[width="200"][height="60"] td[rowspan] img',
  );
  var uploaderAvatarSrc =
    uploaderAvatar ? uploaderAvatar.src : ifFallBackImage;

  var subnavLinks = [];
  var rawSubnavs = document.querySelectorAll(
    'table[height="60"] td.mnu0 a, table[width="200"] td.mnu0 a, table.blk_header a, div.blk_header a, div.blk_profile_hdr a',
  );
  rawSubnavs.forEach(function (a) {
    var text = (a.textContent || '').replace(/[<>]/g, '').trim();
    var href = a.href || '';
    if (text && href && !href.startsWith('javascript:') && text !== '|') {
      if (
        !subnavLinks.some(function (x) {
          return x.text.toLowerCase() === text.toLowerCase();
        })
      ) {
        subnavLinks.push({ text: text, href: href });
      }
    }
  });

  var mainImg = document.querySelector('#slideshow img, .image-wrapper img, #mainPhoto');
  var fullImgSrc = mainImg ? mainImg.getAttribute('data-src') || mainImg.src : '';

  var totalPics = naviCavi ? naviCavi.getAttribute('data-total') || '' : '';
  var currentIdx = naviCavi ? parseInt(naviCavi.getAttribute('data-idx') || '0', 10) + 1 : '1';

  var dimEl = document.querySelector('#img_dimension');
  var dimension = dimEl ? dimEl.textContent.trim() : '';

  var viewsEl = document.querySelector('#img_views');
  var views = viewsEl ? viewsEl.textContent.trim() : '';

  var addedEl = document.querySelector('#img_added');
  var dateAdded = addedEl ? addedEl.textContent.trim() : '';

  var catLinks = Array.from(document.querySelectorAll('.image_info a[href*="/pics/"]')).map(function (a) {
    return { text: a.textContent.trim(), href: a.href };
  });

  var rawReportLink = document.querySelector('#img_report a, a[href*="contact.php?abuse="]');
  var reportHref = rawReportLink ? rawReportLink.href : '';

  // 2. Active Interactive Elements for Slot Reparenting
  var addToSelect = document.querySelector('#addTo');
  var ratingVotes = document.querySelector('#img_votes');
  var ratingVoted = document.querySelector('#img_voted');
  var commentsForm = document.querySelector('#comments, form[name="comments"]');
  var cntComments = document.querySelector('#cntComments');

  // 3. Render HTML via Template
  var masterWrap = document.createElement('div');
  masterWrap.className = 'pf-photo-master-wrapper';

  masterWrap.innerHTML = `
    <!-- Card 1: Unified Header & Uploader Hub (3 Rows) -->
    <div class="pf-photo-header-card">
      <!-- Row 1: Album Name in div.album-name-title > h2 -->
      <div class="album-name-title">
        <h2><a href="${galleryUrl}">${galleryTitle}</a></h2>
      </div>

      <!-- Row 2: Profile Navigation Tabs -->
      <div class="pf-profile-nav-row">
        ${subnavLinks
          .map(function (l) {
            return `<a class="pf-profile-nav-btn pf-profile-nav-tab" href="${l.href}">${l.text}</a>`;
          })
          .join('')}
      </div>

      <!-- Row 3: 3-Item Action Bar (Back to Gallery, Album Cover, Full Res) -->
      <div class="pf-photo-action-bar-row">
        <a href="${galleryUrl}" class="pf-photo-back-btn">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
          <span>Back to Gallery</span>
        </a>
        <a class="pf-photo-album-cover" href="${uploaderProfileUrl}" title="View ${uploaderName}'s profile">
          <img src="${uploaderAvatarSrc}" class="pf-photo-album-cover-img" alt="${uploaderName}">
          <span class="pf-photo-album-cover-label"><span>Uploaded by</span><strong>${uploaderName}</strong></span>
        </a>
        ${
          fullImgSrc ?
            `
        <a href="${fullImgSrc}" target="_blank" class="pf-photo-action-btn" title="Open Full Original Resolution">
          <span>Full Res</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
        </a>`
          : '<div></div>'
        }
      </div>
    </div>

    <!-- Card 2: Streamlined 2-Row Filmstrip -->
    <div class="pf-photo-filmstrip-card">
      <div class="pf-photo-filmstrip-glider-row">
        <a id="pf-glider-prev" class="pf-glider-arrow prev" href="#" title="Previous Thumbnails">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        </a>
        <div id="pf-slot-filmstrip"></div>
        <a id="pf-glider-next" class="pf-glider-arrow next" href="#" title="Next Thumbnails">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
        </a>
      </div>
      <div class="pf-photo-counter-badge" id="pf-filmstrip-counter">
        ${currentIdx}${totalPics ? ' out of ' + totalPics : ''}
      </div>
    </div>

    <!-- Card 3: Hero Photo Stage -->
    <div class="pf-photo-stage-card">
      <a id="pf-btn-prev" class="pf-photo-nav-btn prev-btn" href="#" title="Previous Photo (Left Arrow / H)">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
      </a>
      <div id="pf-slot-slideshow"></div>
      <a id="pf-btn-next" class="pf-photo-nav-btn next-btn" href="#" title="Next Photo (Right Arrow / Space / L)">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
      </a>
    </div>

    <!-- Card 4: Metadata, Category Tags & Comments Hub -->
    <div class="pf-photo-meta-card">
      <div class="pf-photo-meta-badges">
        ${
          dimension ?
            `<div class="pf-photo-badge pf-photo-dimension-badge"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg><span>${dimension}</span></div>`
          : ''
        }
        ${
          views ?
            `<div class="pf-photo-badge pf-photo-views-badge"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><span>${views} Views</span></div>`
          : ''
        }
        ${
          dateAdded ?
            `<div class="pf-photo-badge pf-photo-date-badge"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg><span>${dateAdded}</span></div>`
          : ''
        }
        <div id="pf-slot-addto" class="pf-photo-badge pf-photo-addto-control"></div>
        <div id="pf-slot-votes" class="pf-photo-badge pf-photo-rating-wrap"></div>
        <a href="#" id="pf-btn-share" class="pf-photo-badge pf-photo-clickable"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg><span>Share</span></a>
        ${
          reportHref ?
            `<a href="${reportHref}" class="pf-photo-badge pf-photo-clickable pf-photo-report-btn" target="_blank"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg><span>Report</span></a>`
          : ''
        }
      </div>
      ${
        catLinks.length > 0 ?
          `
      <div class="pf-photo-tags-row">
        ${catLinks
          .map(function (c) {
            return `<a class="pf-photo-tag-pill" href="${c.href}">#${c.text}</a>`;
          })
          .join('')}
      </div>`
        : ''
      }
      <div class="pf-photo-divider"></div>
      <div class="pf-photo-comments-section">
        <h3 class="pf-photo-comments-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <span>Comments & Discussions</span>
        </h3>
        <div id="pf-slot-comments"></div>
      </div>
    </div>
  `;

  // 4. Slot Reparenting & Event Hooking
  function mountFilmstripNode(node) {
    if (!node) return;
    var slotFilmstrip = masterWrap.querySelector('#pf-slot-filmstrip');
    if (!slotFilmstrip) return;
    if (slotFilmstrip.contains(node)) return;
    node.style.removeProperty('display');
    node.style.removeProperty('visibility');
    node.style.removeProperty('opacity');
    slotFilmstrip.innerHTML = '';
    slotFilmstrip.appendChild(node);

    var total = node.getAttribute('data-total');
    var idx = node.getAttribute('data-idx');
    if (total || idx) {
      var badge = masterWrap.querySelector('#pf-filmstrip-counter');
      if (badge) {
        var numIdx = parseInt(idx || '0', 10) + 1;
        badge.textContent = numIdx + (total ? ' out of ' + total : '');
      }
    }
  }

  function getNativePhotoControl(direction) {
    return document.querySelector('#controls .nav-controls > a.' + direction);
  }

  function getPhotoNavigationBounds() {
    var activeNavi = masterWrap.querySelector('#_navi_cavi, ._navi_cavi');
    if (!activeNavi) return null;

    var index = parseInt(activeNavi.getAttribute('data-idx') || '', 10);
    var total = parseInt(activeNavi.getAttribute('data-total') || '', 10);
    if (!Number.isFinite(index) || !Number.isFinite(total) || total < 1) return null;

    return { index: index, total: total, navi: activeNavi };
  }

  function hasPhotoNavigation(direction) {
    var bounds = getPhotoNavigationBounds();
    if (!bounds) return false;
    return direction === 'prev' ? bounds.index > 0 : bounds.index < bounds.total - 1;
  }

  function getFilmstripNavigationTarget(direction) {
    var bounds = getPhotoNavigationBounds();
    if (!bounds) return null;

    var selected = bounds.navi.querySelector('ul.thumbs > li.selected');
    var sibling = selected && (direction === 'prev' ? selected.previousElementSibling : selected.nextElementSibling);
    return sibling ? sibling.querySelector('a[rel="history"], a[href^="#"]') : null;
  }

  function getFilmstripPaginationTarget(direction) {
    var bounds = getPhotoNavigationBounds();
    if (!bounds) return null;
    return bounds.navi.querySelector('.top.pagination a.' + direction + '[rel="history"]');
  }

  function syncPhotoNavigationState() {
    ['prev', 'next'].forEach(function (direction) {
      var available = hasPhotoNavigation(direction);
      var controls = direction === 'prev'
        ? [masterWrap.querySelector('#pf-glider-prev'), masterWrap.querySelector('#pf-btn-prev')]
        : [masterWrap.querySelector('#pf-glider-next'), masterWrap.querySelector('#pf-btn-next')];
      controls.forEach(function (control) {
        if (!control) return;
        control.classList.toggle('pf-photo-nav-unavailable', !available);
        control.setAttribute('aria-hidden', String(!available));
        control.tabIndex = available ? 0 : -1;
      });
    });

    var activeNavi = masterWrap.querySelector('#_navi_cavi, ._navi_cavi');
    var selectedThumb = activeNavi ? activeNavi.querySelector('ul.thumbs > li.selected') : null;
    var selectedIndex = selectedThumb ? Array.prototype.indexOf.call(selectedThumb.parentNode.children, selectedThumb) + 1 : 0;
    var total = activeNavi ? activeNavi.getAttribute('data-total') || '' : '';
    var counter = masterWrap.querySelector('#pf-filmstrip-counter');
    if (counter && selectedIndex) counter.textContent = selectedIndex + (total ? ' out of ' + total : '');

    var activeImage = document.querySelector('#slideshow img, .image-wrapper img');
    var fullRes = masterWrap.querySelector('.pf-photo-action-btn');
    if (activeImage && fullRes && activeImage.src) fullRes.href = activeImage.src;
  }

  function triggerNativePhotoNavigation(direction) {
    if (!hasPhotoNavigation(direction)) return;

    var nativeControl = getNativePhotoControl(direction);
    var nativeHref = nativeControl ? nativeControl.getAttribute('href') || '' : '';
    if (nativeControl && nativeHref && nativeHref !== '#') {
      nativeControl.click();
    } else {
      var filmstripTarget = getFilmstripNavigationTarget(direction);
      var paginationTarget = filmstripTarget ? null : getFilmstripPaginationTarget(direction);
      var fallbackTarget = filmstripTarget || paginationTarget;
      if (fallbackTarget) fallbackTarget.click();
    }
    window.setTimeout(syncPhotoNavigationState, 80);
  }

  var gliderPrev = masterWrap.querySelector('#pf-glider-prev');
  var gliderNext = masterWrap.querySelector('#pf-glider-next');
  if (gliderPrev) {
    gliderPrev.addEventListener('click', function (e) {
      e.preventDefault();
      triggerNativePhotoNavigation('prev');
    });
  }
  if (gliderNext) {
    gliderNext.addEventListener('click', function (e) {
      e.preventDefault();
      triggerNativePhotoNavigation('next');
    });
  }

  if (naviCavi) {
    mountFilmstripNode(naviCavi);
  }

  var filmstripPollCount = 0;
  var filmstripPoll = setInterval(function () {
    filmstripPollCount++;
    var activeNavi = document.querySelector('#_navi_cavi, ._navi_cavi');
    if (activeNavi) {
      mountFilmstripNode(activeNavi);
      var thumbs = activeNavi.querySelector('ul.thumbs');
      if (thumbs && thumbs.children.length > 0) {
        clearInterval(filmstripPoll);
      }
    }
    if (filmstripPollCount > 15) {
      clearInterval(filmstripPoll);
    }
  }, 200);

  if (slideshow) {
    var slotSlideshow = masterWrap.querySelector('#pf-slot-slideshow');
    if (slotSlideshow) slotSlideshow.appendChild(slideshow);
  }

  var prevBtn = masterWrap.querySelector('#pf-btn-prev');
  if (prevBtn) {
    prevBtn.addEventListener('click', function (e) {
      e.preventDefault();
      triggerNativePhotoNavigation('prev');
    });
  }

  var nextBtn = masterWrap.querySelector('#pf-btn-next');
  if (nextBtn) {
    nextBtn.addEventListener('click', function (e) {
      e.preventDefault();
      triggerNativePhotoNavigation('next');
    });
  }

  if (addToSelect) {
    var slotAddto = masterWrap.querySelector('#pf-slot-addto');
    if (slotAddto) {
      slotAddto.appendChild(addToSelect);
    }
  }

  if (ratingVotes) {
    var slotVotes = masterWrap.querySelector('#pf-slot-votes');
    if (slotVotes) {
      slotVotes.appendChild(ratingVotes);
      if (ratingVoted) slotVotes.appendChild(ratingVoted);
    }
  }

  var shareBtn = masterWrap.querySelector('#pf-btn-share');
  if (shareBtn) {
    shareBtn.addEventListener('click', function (e) {
      e.preventDefault();
      if (window.share && window.share.show) {
        window.share.show();
      } else {
        var nativeShare = document.querySelector('#share_lnk');
        if (nativeShare) nativeShare.click();
      }
    });
  }

  var slotComments = masterWrap.querySelector('#pf-slot-comments');
  if (slotComments) {
    if (commentsForm) {
      commentsForm.style.removeProperty('display');
      var textarea = commentsForm.querySelector('textarea');
      if (textarea) {
        textarea.setAttribute('placeholder', 'Leave a comment on this photo...');
      }
      slotComments.appendChild(commentsForm);
    }
    if (cntComments) {
      slotComments.appendChild(cntComments);
    }
  }

  // Native markup ships /img/z.gif until ImageFap's CAPTCHA controller is ready.
  // Retry readiness briefly so the real CAPTCHA is visible without a first click.
  function primePhotoCaptcha(attempt) {
    var captchaImage = document.querySelector('#comments #captcha');
    var captchaSource = captchaImage ? captchaImage.getAttribute('src') || '' : '';
    var captchaLoaded = captchaSource && !/\/img\/z\.gif(?:$|\?)/i.test(captchaSource);
    if (captchaLoaded || attempt >= 12) return;

    if (window.captch && typeof window.captch.refresh === 'function') {
      window.captch.refresh();
    }
    window.setTimeout(function () {
      primePhotoCaptcha(attempt + 1);
    }, 150);
  }
  window.setTimeout(function () {
    primePhotoCaptcha(0);
  }, 50);

  if (naviCavi) {
    naviCavi.addEventListener('click', function () {
      window.setTimeout(syncPhotoNavigationState, 60);
    });

    var photoNavigationObserver = new MutationObserver(function () {
      window.setTimeout(syncPhotoNavigationState, 0);
    });
    photoNavigationObserver.observe(naviCavi, {
      attributes: true,
      attributeFilter: ['data-idx', 'data-total', 'class'],
      childList: true,
      subtree: true,
    });
  }
  window.addEventListener('hashchange', function () {
    window.setTimeout(syncPhotoNavigationState, 60);
  });
  syncPhotoNavigationState();

  // 5. Hide legacy tables cleanly and mount masterWrap
  var legacyTables = document.querySelectorAll(
    '#main > center > table, table[width="750"], table[width="200"][height="60"], #main > center > div:not(.pf-photo-master-wrapper)',
  );
  legacyTables.forEach(function (t) {
    t.style.setProperty('display', 'none', 'important');
  });

  var mainEl = document.querySelector('#main') || document.body;
  mainEl.style.setProperty('display', 'block', 'important');
  mainEl.style.setProperty('visibility', 'visible', 'important');
  mainEl.style.setProperty('padding-left', '0', 'important');

  var centerEl = mainEl.querySelector('center') || mainEl;
  centerEl.style.setProperty('display', 'block', 'important');
  centerEl.style.setProperty('visibility', 'visible', 'important');
  centerEl.appendChild(masterWrap);

  // Auto-scroll to image on page load
  setTimeout(function () {
    var slideshowSlot = masterWrap.querySelector('#pf-slot-slideshow');
    if (slideshowSlot) {
      slideshowSlot.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, 300);
}

// ===================== [URL HELPER] =====================
function toAbsoluteUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('//')) return window.location.protocol + url;
  if (url.startsWith('/')) return window.location.origin + url;
  return window.location.origin + '/' + url;
}
(function () {
  'use strict';

  // 1. Immediate Style & Dark Canvas Injection at document-start to eliminate FOUC
  try {
    document.documentElement.lang = 'en';
    document.documentElement.setAttribute('xml:lang', 'en');
    document.documentElement.style.backgroundColor = '#0f0f0f';
    document.documentElement.style.colorScheme = 'dark';
    applyDebugBlur();
  } catch (e) {}

  // Purge any stale legacy localStorage cache
  try {
    if (window.localStorage && window.localStorage.getItem('cache')) {
      window.localStorage.removeItem('cache');
    }
  } catch (e) {}

  function injectStylesEarly() {
    var target = document.head || document.documentElement;
    if (target && !document.getElementById('pf-godmode-styles')) {
      target.insertAdjacentHTML('beforeend', head_inject);
      return true;
    }
    return false;
  }

  if (!injectStylesEarly()) {
    var styleObs = new MutationObserver(function () {
      if (injectStylesEarly()) styleObs.disconnect();
    });
    styleObs.observe(document, { childList: true, subtree: true });
  }
  function dispatchPageCleaners() {
    var path = window.location.pathname.toLowerCase();

    // 0. Single Photo Viewing Page (/photo/*, image.php, testpagesnew with #slideshow)
    var isSinglePhotoView =
      path.includes('/photo/') ||
      path.includes('image.php') ||
      path.includes('singlephoto') ||
      (document.querySelector('#slideshow') !== null && document.querySelector('#_navi_cavi') !== null);

    if (isSinglePhotoView) {
      cleanSinglePhotoPageDOM();
      return;
    }

    // 1. Main Picture Galleries Directory & Niche Pages (/gallery.php without gid, /pics/*, niche.php, tag searches)
    var isMainGalleryCatalogOrNiche =
      (path.includes('gallery.php') && !window.location.search.includes('gid=')) ||
      path.includes('maingallerypage.html') ||
      path.includes('/pics/') ||
      path.includes('picture.niches.html') ||
      path.includes('niche.php') ||
      path.includes('niche.html') ||
      window.location.search.includes('tagid=');

    if (isMainGalleryCatalogOrNiche) {
      cleanNichePicturesDOM();
      cleanOurNichesDOM();
      return;
    }

    // 2. Single Album Gallery Photo View Pages (Strictly single gallery view with photos)
    var isSingleAlbumView =
      (path.includes('/pictures/') ||
        (path.includes('/gallery/') && !path.includes('gallery.php')) ||
        path.includes('grandchild.fav.html') ||
        path.includes('picture.gallery.html') ||
        (path.includes('gallery.php') && window.location.search.includes('gid=')) ||
        (path.includes('gallery.html') && !path.includes('profile.gallery'))) &&
      !path.includes('profile') &&
      !path.includes('showfavorites') &&
      !path.includes('usergallery') &&
      !path.includes('fav.page');

    if (isSingleAlbumView) {
      if (new URLSearchParams(window.location.search).get('reorder') === '1') {
        cleanGalleryReorderDOM();
        return;
      }
      enhanceGalleryPageHeader();
      cleanGalleryPageGridDOM();
      return;
    }

    // 2. Favorites & User Galleries (showfavorites.php / usergallery.php / organizer / fav.page.html)
    var isFavorites =
      path.includes('showfavorites.php') ||
      path.includes('fav.page.html') ||
      path.includes('profile.favorite') ||
      /\/profile\/[^\/]+\/favorites/i.test(path) ||
      path.endsWith('/favorites');

    var isUserGallery =
      path.includes('usergallery.php') ||
      path.includes('profile.gallery.html') ||
      path.includes('profile.gallery') ||
      /\/profile\/[^\/]+\/galleries/i.test(path) ||
      path.endsWith('/galleries');

    var isOrganizer = path.includes('/organizer/') || path.startsWith('/organizer') || path.includes('organizer');

    if (isOrganizer) {
      cleanOrganizerPageDOM();
      return;
    }

    if (isFavorites || isUserGallery) {
      cleanFavoritesPageDOM();
      return;
    }

    // 3. User Profile Main Page (Root overview only)
    var isProfile =
      (/\/profile\/[^\/]+$/i.test(path) ||
        path.includes('profile.html') ||
        path.includes('profile.php') ||
        path.includes('profile.details.html')) &&
      !path.includes('profiles.php') &&
      !path.includes('usergallery') &&
      !path.includes('showfavorites') &&
      !path.includes('organizer') &&
      !path.endsWith('/galleries') &&
      !path.endsWith('/favorites') &&
      !path.endsWith('/videos') &&
      !path.endsWith('/fanbase') &&
      !path.endsWith('/clubs') &&
      !path.endsWith('/comments') &&
      !path.endsWith('/blog') &&
      !path.includes('newsfeed') &&
      !path.endsWith('/newsfeed');

    if (isProfile) {
      cleanUserProfileDOM();
      return;
    }

    // 3B. Profile Newsfeed (newsfeed.php / NewsFeedOG.html / NewsFeedNew.html)
    var isNewsfeed =
      path.includes('newsfeed.php') ||
      path.includes('newsfeed.html') ||
      path.includes('newsfeedog.html') ||
      path.includes('newsfeednew.html') ||
      /\/profile\/[^\/]+\/newsfeed/i.test(path) ||
      path.endsWith('/newsfeed');

    if (isNewsfeed) {
      cleanNewsfeedDOM();
      return;
    }

    // 4. Profile Videos (showvideos.php)
    var isProfileVideos =
      path.includes('showvideos.php') || path.includes('profile.video.html') || path.includes('profile.video');

    if (isProfileVideos) {
      document.body.classList.add('pf-videos-active');
      cleanProfileVideosDOM();
      return;
    }

    // 5. Video Watch Page
    var isVideoWatch =
      (path.includes('/video/') || path.includes('video.php') || path.includes('video-video.html')) &&
      !path.includes('showvideos') &&
      !path.includes('videos.php') &&
      !path.includes('browse-video') &&
      !path.includes('videobrowse') &&
      !path.includes('videopage');

    if (isVideoWatch) {
      cleanVideoDOM();
      enhanceVideoPageHeader();
      return;
    }

    // 6. Video Browse / Main Videos Page (videos.php / browse-video.php / videopage.html)
    var isVideoBrowse =
      path.includes('videos.php') ||
      path.includes('browse-video.php') ||
      path.includes('videobrowse.php') ||
      path.includes('videopage.html') ||
      path.includes('/videos/') ||
      path === '/videos' ||
      path.endsWith('/videos');

    if (isVideoBrowse) {
      document.body.classList.add('pf-videos-active');
      cleanVideoBrowseDOM();
      return;
    }

    // 7. Profile Fanbase & Comments (exclude control panel pages)
    var isControlPanel = path.includes('myfanbase.php') || path.includes('img_comments.php');
    var isFanbase =
      !isControlPanel &&
      (path.includes('fanbase.php') || path.includes('myfanlist.php') || path.includes('fanbase.html') || path.includes('profile.fanbase'));
    if (isFanbase) {
      cleanProfileFanbaseDOM();
      return;
    }

    var isComments =
      !isControlPanel &&
      (path.includes('comments.php') ||
        path.includes('comments.html') ||
        path.includes('profile.comments') ||
        path.includes('blogcomments.php'));
    if (isComments) {
      cleanProfileCommentsDOM();
      return;
    }

    // 8. Profile Clubs (showclubs.php)
    var isProfileClubs =
      path.includes('showclubs.php') ||
      path.includes('profile.clubs') ||
      (path.includes('clubs.html') && !path.includes('clubspage'));
    if (isProfileClubs) {
      cleanProfileClubsDOM();
      return;
    }

    // 8B. Profile Blog (blog.php?userid=... / Profile.Blog.html)
    var isProfileBlog =
      path.includes('profile.blog.html') ||
      path.includes('profile.blog') ||
      (path.includes('blog.php') &&
        (window.location.search.includes('userid=') || window.location.search.includes('uid='))) ||
      /\/profile\/[^\/]+\/blog/i.test(path) ||
      path.endsWith('/blog');

    if (isProfileBlog) {
      cleanProfileBlogDOM();
      return;
    }

    // 9. Clubs Directory (clubs.php / clubspage.html / /clubs/ / testPagesNew.html) & Club Details
    var isClubsDirectory =
      path.includes('clubs.php') ||
      path.includes('clubspage.html') ||
      path.includes('/clubs/') ||
      path.includes('club.php') ||
      path.endsWith('/clubs') ||
      path === '/clubs' ||
      path.includes('testpagesnew') ||
      document.querySelector('select[name="filter_category"], form[action*="clubs.php"]') !== null;

    if (isClubsDirectory) {
      var urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('cid')) {
        cleanClubDetailsDOM();
      } else {
        cleanClubsDirectoryDOM();
      }
      return;
    }

    // 11. Categories Directory
    var isCategories = path.includes('categories.php') || path.includes('category.html');
    if (isCategories) {
      cleanCategoriesDOM();
      return;
    }

    // 12. Members Directory (profiles.php / members.php / community.php)
    var isMembers =
      path.includes('members.php') ||
      path.includes('profiles.php') ||
      path.includes('community.php') ||
      path.includes('memberspage.html') ||
      path === '/members' ||
      path.endsWith('/members') ||
      path === '/profiles' ||
      path.endsWith('/profiles');

    if (isMembers) {
      cleanMembersDirectoryDOM();
      return;
    }

    // 13. Main Community Blog Directory (latest.php / mainblogpage.html / blog.php without userid/topicid)
    var isMainBlogDirectory =
      path.includes('latest.php') ||
      path.includes('mainblogpage.html') ||
      (path.includes('blog.php') &&
        !window.location.search.includes('userid=') &&
        !window.location.search.includes('topicid='));

    if (isMainBlogDirectory) {
      cleanBlogDirectoryDOM();
      return;
    }

    // 14. Homepage & Root Fallbacks
    cleanOurNichesDOM();
    cleanFeaturedMembersDOM();
    cleanMemberInterestsDOM();
    cleanVideoDOM();
    cleanNewsfeedDOM();
    cleanRandomImagesDOM();
    cleanHottestGalleriesDOM();
    cleanCategoriesDOM();
    rearrangeGalleryLayout();
  }

  // =========================================================
  // Gulaboo visual system
  // - Replaces failed native media only; icons, controls and ads are excluded.
  // - Uses a stable source hash so an image keeps the same fallback on reload.
  // =========================================================
  var PF_GULABOO_FALLBACK_IMAGES = [
    ifFallBackImage,
  ];

  function getPFGulabooAssetIndex(seed, length) {
    var value = 0;
    var normalized = String(seed || 'imagefap-gulaboo');
    for (var i = 0; i < normalized.length; i++) value = (value * 31 + normalized.charCodeAt(i)) >>> 0;
    return length ? value % length : 0;
  }

  function isPFGulabooFallbackCandidate(img) {
    if (!img || img.dataset.pfGulabooFallback === '1') return false;
    var src = img.currentSrc || img.getAttribute('src') || img.getAttribute('data-src') || '';
    if (!src || /^data:|^blob:/i.test(src)) return false;
    if (/cdn\.imgchest\.com\/files\/(?:03a882839bc6|5bfe76182df0|97854e2d0c63|8ad35790acc1|9a9404c21167|8046351a8078)\.png/i.test(src)) return false;
    if (/(?:logo|icon|arrow|flag|smiley|button|badge|captcha|pixel|spacer|ajax-loader|online\.png|pm\.gif)/i.test(src)) return false;
    if (img.closest('#ife-palette, .pf-lightbox, .pf-native-ad, iframe')) return false;

    if (img.matches('.pf-gallery-photo-img, .pf-stream-img, .pf-hero-avatar-img, .pf-gallery-thumb-img, .pf-fav-gallery-thumb-img, .pf-fav-cover-img, .pf-fav-hero-thumb, .pf-fav-thumb-img, .pf-feed-thumb-img, .pf-feed-comment-photo, .pf-video-thumb, .pf-member-avatar-img, .pf-club-avatar-img, .pf-club-avatar, .pf-fan-avatar-img, .pf-fan-avatar, .pf-following-avatar, .pf-comment-author-avatar, .pf-profile-hero-avatar, .pf-profile-hero-cover, .pf-category-img-wrap img, .pf-member-card-img-wrap img, .pf-blog-post-thumb img, .pf-grid-card img, .pf-glider-item img, .msnrRandom img')) return true;
    if (img.closest('a[href*="/photo/"], a[href*="/gallery/"], a[href*="/pictures/"], .pf-gallery-photo-card, .pf-fav-gallery-card, .pf-club-card, .pf-member-card, .pf-category-card')) return true;

    var declaredWidth = parseInt(img.getAttribute('width') || '0', 10);
    var declaredHeight = parseInt(img.getAttribute('height') || '0', 10);
    return declaredWidth >= 64 || declaredHeight >= 64;
  }

  function applyPFGulabooFallback(img) {
    if (!isPFGulabooFallbackCandidate(img)) return;
    var sourceKey = img.getAttribute('data-orig-src') || img.getAttribute('data-src') || img.currentSrc || img.src || window.location.href;
    var fallbackSrc = PF_GULABOO_FALLBACK_IMAGES[getPFGulabooAssetIndex(sourceKey, PF_GULABOO_FALLBACK_IMAGES.length)];
    img.dataset.pfGulabooFallback = '1';
    img.classList.add('pf-gulaboo-fallback');
    img.removeAttribute('srcset');
    img.onerror = null;
    img.src = fallbackSrc;
  }

  function initPFGulabooImageFallbacks() {
    if (document.documentElement.dataset.pfGulabooFallbacksReady === '1') return;
    document.documentElement.dataset.pfGulabooFallbacksReady = '1';

    document.addEventListener('error', function (event) {
      var img = event.target;
      if (!img || img.tagName !== 'IMG' || !isPFGulabooFallbackCandidate(img)) return;
      event.stopImmediatePropagation();
      applyPFGulabooFallback(img);
    }, true);

    window.setTimeout(function () {
      document.querySelectorAll('img').forEach(function (img) {
        if (img.complete && img.naturalWidth === 0) applyPFGulabooFallback(img);
      });
    }, 500);

  }

  function initGODModeDOM() {
    if (!document.body || document.body.dataset.pfGodModeInit === '1') return;
    document.body.dataset.pfGodModeInit = '1';

    try {
      if (!document.getElementById('pf-grid-modal')) document.body.insertAdjacentHTML('beforeend', body_inject);

      applySiteTheme();
      applyDensity();
      applyGutterGap();
      applyProfileWallpaperMaskPreference();
      injectModernLogo();
      // Base64 fallbacks are local, so this never requests an external fallback asset.
      initPFGulabooImageFallbacks();
      dispatchPageCleaners();
      setupDownloadInterceptor();
      initGalleryListeners();
      setupMenuCommands();
      setupGridModalEvents();
      setupDownloadDialog();
      setupPalette();
      setupGridDownloadEvents();
      restoreDownloadRecovery();
      document.getElementById('pf-dl-history-search')?.addEventListener('input', function () {
        shownDownloadHistoryCount = downloadHistoryPageSize;
        renderDownloadHistory();
      });
      window.addEventListener('focus', function () {
        if (activeBatchDownload) return;
        restorePersistentDownloadHistory();
        updateGridDownloadBar();
      });
      document.querySelectorAll('.pf-fav-container.pf-gallery, .pf-fav-container.pf-favorites')
        .forEach(setupCatalogDownloadSelection);
      initDOMDeduplicator();
      setupNichesNavbarTab();

      hideHookupsNavItem();
      cleanActiveNavLinks();
      injectModernHeaderIcons();
      enhanceNoPopunderSearch();
      restructureNoPopunderTopBar();
      injectAuthLabels();
      updateGalleryColspan();
      cleanGalleryTitles();
      rearrangeGalleryLayout();
    } catch (err) {
      console.warn('[GOD Mode] DOM initialization warning:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGODModeDOM);
  } else {
    initGODModeDOM();
  }

  // Hide Hookups Nav link and its separators
  function hideHookupsNavItem() {
    var allNav = document.querySelectorAll('table.no-popunder td.mnu0 a, #menubar td.mnu0 a, #menubar a');
    allNav.forEach(function (a) {
      var txt = (a.textContent || '').trim().toLowerCase();
      var href = (a.getAttribute('href') || '').toLowerCase();
      if (txt.includes('hookup') || href.includes('hookup') || href.includes('dating')) {
        var td = a.closest('td.mnu0') || a.parentElement;
        if (td) {
          td.style.display = 'none';
          var next = td.nextElementSibling;
          if (next && next.classList && next.classList.contains('mnusep2')) next.style.display = 'none';
          var prev = td.previousElementSibling;
          if (prev && prev.classList && prev.classList.contains('mnusep2')) prev.style.display = 'none';
        }
      }
    });
  }
  hideHookupsNavItem();

  // Smart URL Matching for Active Navigation Link
  function cleanActiveNavLinks() {
    hideHookupsNavItem();
    var currentPath = window.location.pathname.toLowerCase();
    var currentHost = window.location.hostname.toLowerCase();
    var navLinks = document.querySelectorAll('table.no-popunder td.mnu0 a');
    navLinks.forEach(function (link) {
      link.classList.remove('pf-active-nav');
      var href = link.getAttribute('href') || '';
      if (!href || href.startsWith('javascript:')) return;
      try {
        var linkUrl = new URL(href, window.location.origin);
        var linkPath = linkUrl.pathname.toLowerCase();
        var linkHost = linkUrl.hostname.toLowerCase();

        if (linkHost.includes('upload')) {
          if (currentHost.includes('upload')) {
            link.classList.add('pf-active-nav');
          }
        } else if (linkHost === currentHost) {
          if (linkPath === '/' || linkPath.includes('index.php')) {
            if (currentPath === '/' || currentPath.includes('index.php')) {
              link.classList.add('pf-active-nav');
            }
          } else if (linkPath.length > 1 && currentPath.includes(linkPath)) {
            link.classList.add('pf-active-nav');
          }
        }
      } catch (e) {}
    });
  }
  cleanActiveNavLinks();

  // Inject custom SVG icons for Auth and Dashboard
  function injectModernHeaderIcons() {
    var svgMap = {
      login:
        '<svg class="pf-header-svg" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M9 6c.047-1.093.185-1.79.597-2.326q.242-.313.555-.554c.81-.62 1.985-.62 4.335-.62h.501c2.834 0 4.251 0 5.132.879c.88.878.88 2.293.88 5.121v7c0 2.828 0 4.243-.88 5.121s-2.298.879-5.132.879h-.5c-2.351 0-3.526 0-4.336-.62a3 3 0 0 1-.554-.554C9.185 19.79 9.047 19.093 9 18" /><path d="M15 12H3m9.5 3.5S16 12.922 16 12s-3.5-3.5-3.5-3.5" /></g></svg>',
      register:
        '<svg class="pf-header-svg" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M12 13V7m3 3l-3 3l-3-3" /><rect width="20" height="14" x="2" y="3" rx="2" /><path d="M12 17v4m-4 0h8" /></g></svg>',
      messages:
        '<svg class="pf-header-svg" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" /><path d="M7.5 9.5c0 .687.265 1.383.697 1.844l3.009 3.264a1.14 1.14 0 0 0 .407.314a1 1 0 0 0 .783-.004a1.14 1.14 0 0 0 .398-.31l3.008-3.264A2.77 2.77 0 0 0 16.5 9.5A2.5 2.5 0 0 0 12 8a2.5 2.5 0 0 0-4.5 1.5" /></g></svg>',
      alert:
        '<svg class="pf-header-svg" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M13.925 21h-3.85c-4.63 0-6.945 0-7.799-1.506c-.853-1.506.331-3.503 2.7-7.495L6.9 8.753C9.176 4.918 10.313 3 12 3s2.824 1.918 5.1 5.753L19.023 12c2.369 3.992 3.553 5.989 2.7 7.495C20.87 21 18.555 21 13.924 21M12 9v4" /><path d="M12.125 16.75H12m.25 0a.25.25 0 1 1-.5 0a.25.25 0 0 1 .5 0" /></g></svg>',
      profile:
        '<svg class="pf-header-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      chat: '<svg class="pf-header-svg" viewBox="0 0 1024 1024"><path fill="currentColor" d="M1004.03 0c-6.096 0-13.52 1.73-22.096 5.361L27.278 410.45c-34.368 14.577-36.544 42.689-4.832 62.449l269.76 168.032c31.712 19.744 73.648 62.08 93.184 94.047l161.712 264.768c9.28 15.184 20.496 22.72 31.28 22.72c11.92 0 23.28-9.152 31.025-27.232L1017.663 41.49C1028.718 15.617 1022.415 0 1004.03 0M325.552 583.922L106.896 447.713l733.616-311.248L368.32 616.657c-14.432-12.8-29.088-24.224-42.768-32.735M572.72 915.265l-130.432-213.52c-7.696-12.609-17.856-26.05-29.185-39.393l474.384-482.384z" /></svg>',
      myfap:
        '<svg class="pf-header-svg" viewBox="0 0 512 512"><path fill="none" stroke="currentColor" stroke-miterlimit="10" stroke-width="32" d="M400 320c0 88.37-55.63 144-144 144s-144-55.63-144-144c0-94.83 103.23-222.85 134.89-259.88a12 12 0 0 1 18.23 0C296.77 97.15 400 225.17 400 320Z" /><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="32" d="M344 328a72 72 0 0 1-72 72" /></svg>',
    };

    // 1. Logged-out buttons (Square icon tiles with tooltips)
    var loginLink = document.querySelector('table.no-popunder a[href*="login.php"]');
    if (loginLink && loginLink.getAttribute('data-pf-svg') !== 'true') {
      loginLink.setAttribute('data-pf-svg', 'true');
      loginLink.title = 'Login';
      loginLink.innerHTML = svgMap.login;
    }

    var signupLink = document.querySelector('table.no-popunder a[href*="signup.php"]');
    if (signupLink && signupLink.getAttribute('data-pf-svg') !== 'true') {
      signupLink.setAttribute('data-pf-svg', 'true');
      signupLink.title = 'Register';
      signupLink.innerHTML = svgMap.register;
    }

    // 2. Remove bottom text row completely from DOM (preserving auth button rows)
    var textRows = document.querySelectorAll(
      'table.no-popunder td[rowspan="1"] > table > tbody > tr:not(:first-child)',
    );
    textRows.forEach(function (r) {
      if (!r.querySelector('a[href*="login.php"]') && !r.querySelector('a[href*="signup.php"]')) {
        r.remove();
      }
    });

    // 3. Logged-in Dashboard Tiles (Square tiles with tooltips & precise matching)
    var dashboardCells = document.querySelectorAll(
      'table.no-popunder td[rowspan="1"] > table > tbody > tr:first-child > td, table.no-popunder .pf-user-stack > table > tbody > tr:first-child > td',
    );
    dashboardCells.forEach(function (td, idx) {
      var anchor = td.querySelector('a');
      var actionAnchor = td.querySelector('a:not(.relCont a):not(.msgCont a)');
      var img = td.querySelector('img');
      var href = anchor ? anchor.href || '' : '';
      var pathname = '';
      try {
        if (href) pathname = new URL(href, window.location.origin).pathname.toLowerCase();
      } catch (e) {}

      var imgSrc = img ? (img.src || '').toLowerCase() : '';
      var imgAlt = img ? (img.alt || '').toLowerCase() : '';

      var matchedSvg = null;
      var titleText = '';

      // Match specifically by pathname, img attributes, class names, or fixed slot index
      if (
        idx === 0 ||
        td.querySelector('.msgHover') ||
        pathname.includes('mailbox') ||
        pathname.includes('msg') ||
        pathname.includes('message') ||
        imgSrc.includes('mail.gif') ||
        imgSrc.includes('msg')
      ) {
        matchedSvg = svgMap.messages;
        titleText = 'Messages';
      } else if (idx === 1 || td.querySelector('.relHover') || pathname.includes('alert') || imgSrc.includes('alert')) {
        matchedSvg = svgMap.alert;
        titleText = 'Alerts';
        if (actionAnchor) actionAnchor.href = 'https://www.imagefap.com/myalerts.php';
      } else if (
        idx === 2 ||
        pathname.includes('profile.php') ||
        imgSrc.includes('/thumb/') ||
        imgSrc.includes('secure=')
      ) {
        titleText = 'Profile';
        matchedSvg = svgMap.profile;
      } else if (
        idx === 3 ||
        href.includes('mm.imagefap.com') ||
        pathname.includes('chat') ||
        href.includes('sleazyfork.org')
      ) {
        matchedSvg = svgMap.chat;
        titleText = 'Chat';
        if (anchor) {
          anchor.href = 'https://sleazyfork.org/en/users/1606647-shawn-parker';
          anchor.target = '_blank';
        }
      } else if (
        idx === 4 ||
        pathname.includes('members.php') ||
        pathname.includes('myfap') ||
        imgSrc.includes('viewprofile.png')
      ) {
        matchedSvg = svgMap.myfap;
        titleText = 'My Fap';
      }

      if (titleText) {
        td.title = titleText;
        if (anchor) anchor.title = titleText;
        if (actionAnchor) actionAnchor.title = titleText;
      }

      // Preserve the authenticated Profile tile's native avatar before turning
      // that tile into an SVG. The preferences sidebar reads only this value.
      if (titleText === 'Profile' && img && img.src) {
        var headerTable = td.closest('table.no-popunder');
        if (headerTable) {
          headerTable.dataset.pfHeaderProfileAvatar = img.currentSrc || img.src;
        }
      }

      // Replace image with SVG tile if matched
      if (matchedSvg && img) {
        var tileDiv = document.createElement('div');
        tileDiv.className = 'pf-svg-tile';
        tileDiv.title = titleText;
        tileDiv.innerHTML = matchedSvg;
        img.replaceWith(tileDiv);
      }

      // Strip text nodes only from the button anchor, protecting .relCont / .msgCont
      var btnAnchor = actionAnchor;
      if (btnAnchor && !btnAnchor.closest('.relCont') && !btnAnchor.closest('.msgCont')) {
        Array.from(btnAnchor.childNodes).forEach(function (n) {
          if (n.nodeType === 3) n.remove();
          if (n.nodeName === 'BR') n.remove();
        });
      }
    });

    // 4. Direct foolproof swap for Messages mail.gif if still in DOM
    var mailImgs = document.querySelectorAll(
      'table.no-popunder a[href*="mailbox.php"] img, table.no-popunder .msgHover img, table.no-popunder img[src*="mail.gif"]',
    );
    mailImgs.forEach(function (mImg) {
      var tileDiv = document.createElement('div');
      tileDiv.className = 'pf-svg-tile';
      tileDiv.title = 'Messages';
      tileDiv.innerHTML = svgMap.messages;
      mImg.replaceWith(tileDiv);
    });
  }

  // Inject the new Two-Tone Pro logo & set placeholder on search
  function injectModernLogo() {
    var logoLink =
      document.querySelector('table.no-popunder a[title*="ImageFap"]') ||
      document.querySelector('table.no-popunder a:has(> img[src*="logo"])') ||
      document.querySelector('table.no-popunder td:first-child a') ||
      document.querySelector('table.no-popunder a[href="https://www.imagefap.com/"]') ||
      document.querySelector('table.no-popunder a[href="/"]');

    if (logoLink && !logoLink.querySelector('.pf-logo-container')) {
      logoLink.href = 'https://www.imagefap.com/profile.php';
      logoLink.innerHTML =
        '<div class="pf-logo-container"><img src="' + ifFallBackImage + '" style="height: calc(var(--fs-hero-fap) * 1.05); margin-right: 14px; align-self: center;"><span class="pf-logo-image">IMAGE</span><span class="pf-logo-fap">FAP</span><span class="pf-logo-pro">Pro</span></div>';
    }
    var searchInput = document.querySelector('table.no-popunder input[name="search"]');
    if (searchInput && !searchInput.placeholder) {
      searchInput.placeholder = 'Search #galleries #tags #models...';
    }
    injectModernHeaderIcons();
  }
  injectModernLogo();

  // Terminal-sweep enhancement for the native .no-popunder header search bar
  function enhanceNoPopunderSearch() {
    var form = document.querySelector('table.no-popunder form:has(input[name="search"])');
    if (!form || form.getAttribute('data-pf-terminal') === 'true') return;
    var input = form.querySelector('input[name="search"]');
    var submit = form.querySelector('input[type="submit"]');
    if (!input) return;
    form.setAttribute('data-pf-terminal', 'true');

    var td = input.closest('td') || input.parentNode;
    td.classList.add('pf-gallery-hud-search-wrap');

    var term = document.createElement('span');
    term.className = 'pf-gallery-hud-term';
    term.setAttribute('aria-hidden', 'true');
    term.textContent = '❯';

    var field = document.createElement('div');
    field.className = 'pf-gallery-hud-term-field';

    input.className = 'pf-gallery-hud-input';
    input.setAttribute('autocomplete', 'off');
    if (!input.placeholder) input.placeholder = 'Search galleries, tags, models...';

    var sweep = document.createElement('span');
    sweep.className = 'pf-gallery-hud-sweep';
    sweep.setAttribute('aria-hidden', 'true');

    var clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'pf-gallery-hud-clear';
    clearBtn.setAttribute('aria-label', 'Clear search');
    clearBtn.textContent = '✕';
    clearBtn.addEventListener('click', function () {
      input.value = '';
      input.focus();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });

    field.appendChild(sweep);
    field.appendChild(clearBtn);

    var arrow = document.createElement('button');
    arrow.type = 'submit';
    arrow.className = 'pf-gallery-hud-arrow';
    arrow.setAttribute('aria-label', 'Search');
    arrow.setAttribute('title', 'Search');
    arrow.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 6 15 12 9 18"/></svg>';

    td.insertBefore(term, input);
    td.insertBefore(field, input);
    field.appendChild(input);
    if (submit && submit.parentNode) {
      submit.parentNode.replaceChild(arrow, submit);
    } else {
      td.appendChild(arrow);
    }
  }
  enhanceNoPopunderSearch();

  // ── Restructure top bar: [LOGO] [SEARCH] [WELCOME/ICONS stacked] — logged-in only ──
  function restructureNoPopunderTopBar() {
    try {
      var table = document.querySelector('table.no-popunder');
      if (!table) return;
      if (table.dataset.pfTopRestructured === '1') {
        injectModernHeaderIcons();
        return;
      }
      // Only when logged-in: presence of logout link (your catch)
      var logoutLink = table.querySelector('a[href*="logout.php"]');
      if (!logoutLink) return;
      var topRow = table.querySelector(':scope > tbody > tr:first-child');
      if (!topRow) return;
      var tds = topRow.querySelectorAll(':scope > td');
      if (tds.length < 3) return;
      var searchTd = tds[1];
      var iconsTd = tds[2];
      var form = searchTd.querySelector('form');
      if (!form) return;
      // Welcome cell is the 3rd td inside form's inner table (contains logout)
      var welcomeTd = form.querySelector('td:has(a[href*="logout.php"])');
      if (!welcomeTd) {
        // Fallback: text contains Welcome
        var cands = form.querySelectorAll('td');
        for (var i = 0; i < cands.length; i++) {
          if (cands[i].textContent.indexOf('Welcome') !== -1 && cands[i].querySelector('a[href*="logout.php"]')) {
            welcomeTd = cands[i];
            break;
          }
        }
      }
      if (!welcomeTd) return;
      // Build welcome wrap and move nodes
      var innerTd = welcomeTd.querySelector('td') || welcomeTd;
      // If welcomeTd is already the inner td, use it; else find inner
      // For logged-in, welcomeTd is outer td containing table>tr>td with text; innerTd is that td
      var source = welcomeTd.querySelector('td') ? welcomeTd.querySelector('td') : welcomeTd;
      var welcomeWrap = document.createElement('div');
      welcomeWrap.className = 'pf-welcome-wrap';
      // Move all child nodes (Welcome text, logout link, br)
      while (source.firstChild) {
        welcomeWrap.appendChild(source.firstChild);
      }
      // Remove empty td from form row so search becomes solo
      // welcomeTd is the td to remove (outer)
      welcomeTd.remove();
      // Also ensure DATA cell stays hidden (already via CSS at 250)
      // Build stack in iconsTd if not exists
      var stack = iconsTd.querySelector('.pf-user-stack');
      if (!stack) {
        stack = document.createElement('div');
        stack.className = 'pf-user-stack';
        // Existing icons table
        var iconsTable = iconsTd.querySelector(':scope > table');
        // Insert stack at top of iconsTd
        iconsTd.insertBefore(stack, iconsTd.firstChild);
        if (iconsTable) {
          stack.appendChild(welcomeWrap);
          stack.appendChild(iconsTable);
        } else {
          stack.appendChild(welcomeWrap);
        }
      } else {
        if (!stack.querySelector('.pf-welcome-wrap')) stack.prepend(welcomeWrap);
      }
      table.dataset.pfTopRestructured = '1';
      // The icon table has now moved into .pf-user-stack, so convert its
      // native image controls only after this source-preserving restructure.
      injectModernHeaderIcons();
    } catch (e) {
      console.warn('[GOD Mode] restructureNoPopunderTopBar failed', e);
    }
  }
  restructureNoPopunderTopBar();

  // Reapply only while the native header is being created or replaced. Do not
  // observe the whole document: gallery feeds, lightboxes, and images should
  // never wake header-layout work.
  try {
    var pfObservedTopTable = null;
    var pfTopTableObserver = null;

    function watchNoPopunderTable(table) {
      if (!table || table === pfObservedTopTable) return;
      if (pfTopTableObserver) pfTopTableObserver.disconnect();
      pfObservedTopTable = table;

      restructureNoPopunderTopBar();
      injectModernHeaderIcons();

      var tableObserver = new MutationObserver(function () {
        restructureNoPopunderTopBar();
        injectModernHeaderIcons();
      });
      pfTopTableObserver = tableObserver;
      tableObserver.observe(table, { childList: true, subtree: true });
      setTimeout(function () {
        tableObserver.disconnect();
        if (pfTopTableObserver === tableObserver) pfTopTableObserver = null;
      }, 10000);
    }

    var topTable = document.querySelector('table.no-popunder');
    if (topTable) {
      watchNoPopunderTable(topTable);
      var topTableHost = topTable.parentElement;
      if (topTableHost) {
        var pfTopHostObserver = new MutationObserver(function () {
          var replacementTable = topTableHost.querySelector('table.no-popunder');
          if (replacementTable && replacementTable !== pfObservedTopTable) {
            watchNoPopunderTable(replacementTable);
          }
        });
        pfTopHostObserver.observe(topTableHost, { childList: true });
      }
    } else if (document.documentElement) {
      var pfTopBootstrapObserver = new MutationObserver(function () {
        var lateTopTable = document.querySelector('table.no-popunder');
        if (!lateTopTable) return;
        pfTopBootstrapObserver.disconnect();
        watchNoPopunderTable(lateTopTable);
      });
      pfTopBootstrapObserver.observe(document.documentElement, { childList: true, subtree: true });
      setTimeout(function () {
        pfTopBootstrapObserver.disconnect();
      }, 10000);
    }
  } catch (e) {}

  // ── Inject Login/Register labels (uppercase) for logged-out state ──
  function injectAuthLabels() {
    try {
      var table = document.querySelector('table.no-popunder');
      if (!table) return;
      var login = table.querySelector('a[href*="login.php"]');
      var signup = table.querySelector('a[href*="signup.php"]');
      if (login && !login.querySelector('.pf-login-label')) {
        var span = document.createElement('span');
        span.className = 'pf-login-label';
        span.textContent = 'LOGIN';
        login.appendChild(span);
        // Ensure flex column layout already via CSS
      }
      if (signup && !signup.querySelector('.pf-register-label')) {
        var span2 = document.createElement('span');
        span2.className = 'pf-register-label';
        span2.textContent = 'REGISTER';
        signup.appendChild(span2);
      }
    } catch (e) {
      console.warn('[GOD Mode] injectAuthLabels failed', e);
    }
  }
  injectAuthLabels();

  // Update colspan in gallery list
  function updateGalleryColspan() {
    var cols = document.querySelectorAll(
      'div.gallerylist.expp-container > table > tbody > tr[valign="top"] > td[colspan="3"]',
    );
    cols.forEach(function (td) {
      td.setAttribute('colspan', '4');
    });
  }
  updateGalleryColspan();

  // Remove arrow images and completely sanitize title alignment
  function cleanGalleryTitles() {
    // 1. Fix header alignment
    var headerTd = document.querySelector('div.gallerylist.expp-container tr[bgcolor="#3366cc"] td[width="70%"]');
    if (headerTd) {
      Array.from(headerTd.childNodes).forEach(function (node) {
        if (node.nodeType === 3) node.remove();
      });
      headerTd.style.paddingLeft = '5px';
    }

    // 2. Fix data rows alignment and remove arrows
    var titles = document.querySelectorAll('div.gallerylist.expp-container td[width="70%"] a.gal_title');
    titles.forEach(function (a) {
      var td = a.parentElement;
      var img = td.querySelector('img[src="/img/arrow-r.gif"]');
      if (img) img.remove();

      // Remove ALL floating text nodes (leading and trailing whitespace/nbsp)
      Array.from(td.childNodes).forEach(function (node) {
        if (node.nodeType === 3) node.remove();
      });

      // Use CSS padding for unbreakable alignment instead of space characters
      td.style.paddingLeft = '5px';
    });
  }
  cleanGalleryTitles();

  // Purge legacy persistent cache from storage
  try {
    if (typeof GM_deleteValue !== 'undefined') {
      GM_deleteValue('resultCache');
    } else if (typeof GM_setValue !== 'undefined') {
      GM_setValue('resultCache', '');
    }
  } catch (e) {}

  // ===================== [DOM DEDUPLICATOR (Pagination Drift Fix)] =====================

  function initDOMDeduplicator() {
    return; // Paused temporarily per user request to avoid removing expanded sidebar galleries
    var pfSeenIds = new Set();
    var pfDedupTimer = null;

    function deduplicateElements() {
      var duplicateCount = 0;

      // 1. Deduplicate Galleries
      var foundGals = new Map();
      var galLinks = document.querySelectorAll('a[href*="gid="], a[href*="/gallery/"], a[href*="/pictures/"]');
      galLinks.forEach(function (link) {
        if (link.closest('.lg-outer') || link.getAttribute('data-pf-dedup') === 'true') return;

        var galId = extractGalId(null, link, link.getAttribute('href'));
        if (galId) {
          if (!foundGals.has(galId)) foundGals.set(galId, []);
          foundGals.get(galId).push(link);
        }
      });

      foundGals.forEach(function (links, galId) {
        var uid = 'G_' + galId;
        if (pfSeenIds.has(uid)) {
          var containerRemoved = false;
          links.forEach(function (link) {
            if (containerRemoved || !document.body.contains(link)) return;

            var container = link;
            var curr = link.parentElement;
            while (curr && curr !== document.body) {
              var siblingLinks = curr.querySelectorAll('a[href*="gid="], a[href*="/gallery/"], a[href*="/pictures/"]');
              var hasOther = false;
              for (var i = 0; i < siblingLinks.length; i++) {
                var sId = extractGalId(null, siblingLinks[i], siblingLinks[i].getAttribute('href'));
                if (sId && sId !== galId) {
                  hasOther = true;
                  break;
                }
              }
              if (hasOther) break;
              container = curr;
              curr = curr.parentElement;
            }
            if (container.parentNode) {
              container.remove();
              containerRemoved = true;
              duplicateCount++;
            }
          });
        } else {
          pfSeenIds.add(uid);
          links.forEach(function (l) {
            l.setAttribute('data-pf-dedup', 'true');
          });
        }
      });

      // 2. Deduplicate Photos
      var foundPhotos = new Map();
      var photoLinks = document.querySelectorAll('a[href*="/photo/"]');
      photoLinks.forEach(function (link) {
        if (link.closest('.lg-outer') || link.getAttribute('data-pf-dedup') === 'true') return;

        var photoId = extractPhotoId(link.getAttribute('href'));
        if (photoId) {
          if (!foundPhotos.has(photoId)) foundPhotos.set(photoId, []);
          foundPhotos.get(photoId).push(link);
        }
      });

      foundPhotos.forEach(function (links, photoId) {
        var uid = 'P_' + photoId;
        if (pfSeenIds.has(uid)) {
          var containerRemoved = false;
          links.forEach(function (link) {
            if (containerRemoved || !document.body.contains(link)) return;

            var container = link;
            var curr = link.parentElement;
            while (curr && curr !== document.body) {
              var siblingLinks = curr.querySelectorAll('a[href*="/photo/"]');
              var hasOther = false;
              for (var i = 0; i < siblingLinks.length; i++) {
                var pId = extractPhotoId(siblingLinks[i].getAttribute('href'));
                if (pId && pId !== photoId) {
                  hasOther = true;
                  break;
                }
              }
              if (hasOther) break;
              container = curr;
              curr = curr.parentElement;
            }
            if (container.parentNode) {
              container.remove();
              containerRemoved = true;
              duplicateCount++;
            }
          });
        } else {
          pfSeenIds.add(uid);
          links.forEach(function (l) {
            l.setAttribute('data-pf-dedup', 'true');
          });
        }
      });

      if (duplicateCount > 0) {
        console.log(
          '[Imagefap Pro] Deduplicator: Filtered out ' + duplicateCount + ' drifted/duplicate items from the layout.',
        );
      }
    }

    // Run initially
    deduplicateElements();

    // Watch for infinite scroll or background DOM injections
    var observer = new MutationObserver(function (mutations) {
      var needsDedup = false;
      for (var i = 0; i < mutations.length; i++) {
        if (mutations[i].addedNodes.length > 0) {
          needsDedup = true;
          break;
        }
      }
      if (needsDedup) {
        clearTimeout(pfDedupTimer);
        pfDedupTimer = setTimeout(deduplicateElements, 50);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // ===================== [DOM REARRANGEMENT] =====================

  function rearrangeGalleryLayout() {
    var searchFormTable = document.querySelector('form[name="form"] > table > tbody');
    var displayingResultsCenter =
      document.querySelector('form[name="form"] + br + center') || document.querySelector('form[name="form"] + center');
    if (searchFormTable && displayingResultsCenter) {
      var newRow = document.createElement('tr');
      var newCell = document.createElement('td');
      newCell.colSpan = 2;
      newCell.style.textAlign = 'center';
      newCell.style.padding = '10px 0 0 0';
      newCell.appendChild(displayingResultsCenter);
      newRow.appendChild(newCell);
      searchFormTable.appendChild(newRow);
    }
  }

  // ===================== [CLICK HANDLERS (NATIVE DELEGATION)] =====================

  function isPaginationLink(a, href) {
    if (!a && !href) return false;
    var text = (a ? a.textContent || '' : '').trim();

    if (
      text.match(/^(next|prev|previous|first|last|page|\d+|next page >|<< prev|next >|< prev)$/i) ||
      text === '>' ||
      text === '<' ||
      text === '>>' ||
      text === '<<' ||
      text === 'Next »' ||
      text === '« Prev'
    ) {
      return true;
    }

    if (href && (href.indexOf('page=') !== -1 || href.indexOf('search=') !== -1) && !href.match(/\/photo\/\d+/)) {
      if (text.match(/^\d+$/) || text.match(/next|prev/i)) return true;
    }

    if (a && a.closest && a.closest("#pagination, .pagination, td[align='right'] font, div.paging")) {
      return true;
    }

    return false;
  }

  function extractPhotoId(href) {
    if (!href) return undefined;
    var match = galRegex.exec(href) || homeRegex.exec(href);
    return match ? match[1] : undefined;
  }

  function extractGalId(el, a, href) {
    var card = el && el.closest ? el.closest('.pf-niche-gallery-card') : null;
    var cardGalleryId = card ? card.dataset.galleryId : '';
    if (cardGalleryId && /^\d+$/.test(cardGalleryId) && cardGalleryId !== '0') return cardGalleryId;
    if (href) {
      var gidMatch = /[?&]gid=(\d+)/.exec(href) || /\/(gallery|pictures|organizer)\/(\d+)/.exec(href);
      if (gidMatch && gidMatch[gidMatch.length - 1] !== '0') {
        return gidMatch[gidMatch.length - 1];
      }
    }
    if (a) {
      var orgId = extractOrganizerGalId(a);
      if (orgId) return orgId;
    }
    if (el) {
      var currentTr = el.closest ? el.closest('tr') : null;
      while (currentTr) {
        var prevTr = currentTr.previousElementSibling;
        if (
          prevTr &&
          prevTr.id &&
          (prevTr.id.indexOf('gid-') === 0 || /^\d+$/.test(prevTr.id) || prevTr.id.length > 5)
        ) {
          var potentialId = prevTr.id.replace('gid-', '');
          if (/^\d+$/.test(potentialId)) {
            return potentialId;
          }
        }
        currentTr = currentTr.parentElement ? currentTr.parentElement.closest('tr') : null;
      }
    }
    return undefined;
  }

  document.addEventListener(
    'click',
    function (e) {
      // 1. Allow Ctrl / Cmd + Click to bypass Lightbox natively
      if (e.ctrlKey || e.metaKey) return;

      var target = e.target;
      if (!target) return;

      var galThumb = target.closest && target.closest("img.gal_thumb, img.gal_mini, img._lazy, img[src*='/images/']");
      var link =
        target.closest &&
        target.closest(
          'a[href*="image.php?id="], a[href*="/photo/"], a[href*="/gallery/"], a[href*="/pictures/"], a[href*="gid="]',
        );

      if (!galThumb && !link) return;

      var a = link || (galThumb ? galThumb.closest('a') : null);
      if (a?.closest('#pf-dl-history-list')) return;
      var href = a ? a.getAttribute('href') || '' : '';
      var galleryCard = target.closest && target.closest('.pf-niche-gallery-card');
      // Creator avatars also use image URLs. Keep their native profile links.
      if (galleryCard && !link) return;

      // 2. Never intercept pagination links
      if (isPaginationLink(a, href)) return;

      // 3. Enforce user-selected triggerMode
      if (triggerMode === 'thumb_only') {
        var isImageClick = galThumb || (a && a.querySelector('img:not(.pf-niche-creator-avatar)'));
        // Avatar inside title (pf-niche-card-title at 16999) must not count as image click
        if (a && a.classList.contains('pf-niche-card-title')) return;
        if (!isImageClick) return;
      } else if (triggerMode === 'thumb_title') {
        var isImage = galThumb || (a && a.querySelector('img'));
        var isTitle =
          a &&
          (a.classList.contains('blk_galleries') ||
            a.classList.contains('gal_title') ||
            a.classList.contains('blk_favorites') ||
            (a.parentElement && a.parentElement.tagName === 'B') ||
            a.closest("tr[id^='gid-']") ||
            href.match(/\/(gallery|pictures|organizer)\/\d+/) ||
            href.match(/[?&]gid=\d+/));
        if (!isImage && !isTitle) return;
      }

      var albumCard = target.closest && target.closest('.pf-gallery-photo-card');
      var organizerRow = target.closest?.('.pf-organizer-gallery-preview-row')?.previousElementSibling ||
        target.closest?.('.pf-organizer-gallery-table tbody tr');
      var favoriteGalleryLink = a?.matches('.pf-fav-container.pf-favorites .pf-fav-subitem') ? a : null;
      var catalogCard = galleryCard || target.closest?.('.pf-fav-gallery-card') || organizerRow || favoriteGalleryLink;
      var photoId = extractPhotoId(href);
      var galId = extractGalId(galThumb || target, a, href);
      var organizerGallery = organizerRow?.querySelector('.pf-organizer-gallery-name');
      if (!galId && organizerGallery) {
        galId = extractGalId(organizerGallery, organizerGallery, organizerGallery.getAttribute('href'));
      }
      if (albumCard && !galId) {
        var nativeGallery = document.getElementById('galleryid_input') || document.getElementById('gal_gid');
        if (nativeGallery && /^[1-9]\d*$/.test(nativeGallery.value)) galId = nativeGallery.value;
      }

      if (!photoId && !galId) return;

      var clickedImg = galThumb || (a ? a.querySelector('img') : null);
      var clickedThumb = clickedImg ? getImgSrc(clickedImg) : '';
      if (clickedThumb && clickedThumb.indexOf('/full/') !== -1) {
        clickedThumb = clickedThumb.replace('/full/', '/thumb/');
      }

      e.preventDefault();
      showOverlay();

      var expectedCount = 0;
      if (galleryCard) {
        expectedCount = parseInt((galleryCard.dataset.imageCount || '').replace(/,/g, ''), 10) || 0;
      }
      if (galId && !expectedCount) {
        var row = document.getElementById(galId) || document.querySelector('tr[id="' + galId + '"]');
        if (row) {
          var tds = row.querySelectorAll('td');
          if (tds.length >= 2) {
            var count = parseInt(tds[1].textContent.replace(/,/g, '').trim(), 10);
            if (!isNaN(count) && count > 0) expectedCount = count;
          }
        }
      }

      var downloadAlbum = galId && catalogCard ? readCatalogDownloadAlbum(catalogCard) : null;
      var titleHint = downloadAlbum?.title || extractPageTitleForElement(galThumb || target);
      preRun(photoId, galId, titleHint, expectedCount, {
        targetThumb: clickedThumb,
        targetHref: href,
        startFromFirst: Boolean(galleryCard && galId && !photoId),
        resolvePhotoPosition: Boolean((catalogCard || albumCard) && galId && photoId),
        requireTargetMatch: Boolean(photoId),
        loadAround: true,
        downloadAlbum: downloadAlbum,
      });
    },
    true,
  );
})();

// ===================== [TITLE EXTRACTION HELPER] =====================

function readCatalogDownloadAlbum(card) {
  var title = card.matches('.pf-fav-subitem') ? card.textContent.trim()
    : card.querySelector('.pf-fav-gallery-title, .pf-niche-card-title, .pf-organizer-gallery-name')?.textContent.trim() || '';
  var favorites = card.closest('.pf-fav-container.pf-favorites');
  if (favorites) {
    return { title: title, owner: readFavoritesProfileName(favorites), fromFavorites: true };
  }

  var owner = card.querySelector('.pf-niche-creator-name')?.textContent.trim() || '';
  if (!owner && card.classList.contains('pf-fav-gallery-card')) {
    var profile = window.location.pathname.match(/^\/profile\/([^/]+)\/galleries\/?$/i);
    if (profile) {
      try { owner = decodeURIComponent(profile[1]); } catch (error) { owner = profile[1]; }
    }
  }
  return { title: title, owner: owner };
}

function readFavoritesProfileName(favorites) {
  var profile = window.location.pathname.match(/^\/profile\/([^/]+)\/favorites\/?$/i);
  if (profile) {
    try { return decodeURIComponent(profile[1]); } catch (error) { return profile[1]; }
  }

  var wrapper = favorites.closest('#gallery');
  var profileLink = wrapper?.querySelector(':scope > .pf-profile-nav-row a[href*="profile.php?user="]');
  var owner = new URLSearchParams(profileLink?.search).get('user') ||
    new URLSearchParams(window.location.search).get('user');
  if (owner) return owner.trim();

  var heading = wrapper?.querySelector(':scope > .pf-profile-userhead .pf-profile-uh')?.textContent.trim() || '';
  return heading.match(/^(.+?)['’]s\s+profile$/i)?.[1] || '';
}

function extractPageTitleForElement(el) {
  if (!el) return '';

  var isJunk = function (text) {
    if (!text) return true;
    var t = text.trim().toLowerCase();
    return t === 'detailed view' || t === 'archive' || t === 'view as slideshow' || t === 'one page' || t === '';
  };

  // 1. Check anchor or image attributes
  var a = el.closest ? el.closest('a') : null;
  if (a) {
    var aTitle = a.getAttribute('title');
    if (!isJunk(aTitle)) return aTitle.trim();
    if (!isJunk(a.textContent)) return a.textContent.trim();
  }
  var img =
    el.tagName === 'IMG' ? el
    : el.querySelector ? el.querySelector('img')
    : null;
  if (img) {
    var imgAlt = img.getAttribute('alt') || img.getAttribute('title');
    if (!isJunk(imgAlt)) return imgAlt.trim();
  }

  // 2. Traverse up table/row for folder/gallery header title (showfavorites.php / organizer)
  var container = el.closest ? el.closest("td[colspan='5'], td.blk_favorites, table.blk_favorites, tr") : null;
  if (container) {
    var header = container.querySelector("a.blk_galleries, a.blk_favorites, a.gal_title, b, font[size='3']");
    if (header && !isJunk(header.textContent)) {
      return header.textContent.trim();
    }
    if (container.previousElementSibling && !isJunk(container.previousElementSibling.textContent)) {
      return container.previousElementSibling.textContent.trim();
    }
  }

  // 3. Main page heading
  var possibleTitles = document.querySelectorAll(
    "#menubar b font, #cnt_description font span, #cnt_description font[face='verdana'], h1, b font[size='4'], font[size='4'] b, .gal_title",
  );
  for (var i = 0; i < possibleTitles.length; i++) {
    var text = possibleTitles[i].textContent;
    if (!isJunk(text)) {
      return text.trim();
    }
  }

  // 4. Fallback: cleaned document title
  var docTitle = document.title || '';
  docTitle = docTitle.replace(/\s*-\s*ImageFap.*$/i, '').trim();
  if (isJunk(docTitle)) {
    return ''; // Fallback failed
  }
  return docTitle;
}

// ===================== [OVERLAY / PROGRESS UI] =====================

function showOverlay() {
  updateProgress(0);
  var el = document.getElementById('overlay');
  if (el) el.style.display = 'block';
  var topBar = document.querySelector('.pf-loader-skeleton');
  if (topBar) topBar.classList.add('visible');
}

function hideOverlay() {
  var el = document.getElementById('overlay');
  if (el) el.style.display = 'none';
  var topBar = document.querySelector('.pf-loader-skeleton');
  if (topBar) topBar.classList.remove('visible');
}

function updateProgress(loaded, total) {
  var el = document.getElementById('overlay-progress');
  if (!el) return;
  if (typeof total === 'number' && total > 0) {
    el.textContent = 'Loaded ' + loaded + '/' + total + ' images...';
  } else {
    el.textContent = 'Loaded ' + loaded + ' images...';
  }
}

