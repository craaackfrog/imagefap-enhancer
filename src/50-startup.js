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
    applyFonts();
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
      cleanPhotoPageDOM();
      return;
    }

    // 1. Main Picture Galleries Directory & Niche Pages (/gallery.php without gid, /pics/*, niche.php, tag searches)
    var isMainGalleryCatalogOrNiche =
      (path.endsWith('/gallery.php') && !window.location.search.includes('gid=')) ||
      path.includes('maingallerypage.html') ||
      path.includes('/pics/') ||
      path.includes('picture.niches.html') ||
      path.includes('niche.php') ||
      path.includes('niche.html') ||
      window.location.search.includes('tagid=');

    if (isMainGalleryCatalogOrNiche) {
      cleanOurNichesDOM();
      buildSearchPage();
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
      cleanGalleryPageDOM();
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

    // Someone else's gallery folder also opens under /organizer/. Only the owner's page has edit tools.
    var hasOrganizerTools = document.querySelector('.expp-container :is(a[href*="act="], form[action*="act="], [onclick*="act="])');
    if (isOrganizer && (hasOrganizerTools || !document.querySelector('.expp-container a[onclick*="ugallery.toggle"]'))) {
      cleanOrganizerPageDOM();
      return;
    }

    if (isOrganizer || isFavorites || isUserGallery) {
      cleanFoldersPageDOM(isFavorites);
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
    cleanVideoDOM();
    cleanNewsfeedDOM();
    cleanRandomImagesDOM();
    cleanHottestGalleriesDOM();
    cleanCategoriesDOM();
    buildHomePage();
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

    if (img.matches('.pf-stream-img, .pf-hero-avatar-img, .pf-gallery-thumb-img, .pf-fav-gallery-thumb-img, .pf-fav-cover-img, .pf-fav-hero-thumb, .pf-feed-thumb-img, .pf-feed-comment-photo, .pf-video-thumb, .pf-member-avatar-img, .pf-club-avatar-img, .pf-club-avatar, .pf-fan-avatar-img, .pf-fan-avatar, .pf-following-avatar, .pf-comment-author-avatar, .pf-profile-hero-avatar, .pf-profile-hero-cover, .pf-category-img-wrap img, .pf-member-card-img-wrap img, .pf-blog-post-thumb img, .pf-grid-card img, .pf-glider-item img, .msnrRandom img')) return true;
    if (img.closest('a[href*="/photo/"], a[href*="/gallery/"], a[href*="/pictures/"], .pf-fav-gallery-card, .pf-club-card, .pf-member-card, .pf-category-card')) return true;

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

    if (!document.getElementById('overlay')) document.body.insertAdjacentHTML('beforeend', body_inject);
    // Each step runs alone: a page that ImageFap changed must not take the header or the palette away.
    [
      applySiteTheme, applyDensity, applyGutterGap, applyProfileWallpaperMaskPreference,
      // Base64 fallbacks are local, so this never requests an external fallback asset.
      initPFGulabooImageFallbacks,
      dispatchPageCleaners, buildHeader, initGalleryListeners, setupMenuCommands, buildGridModalDOM, setupDownloadDialog, setupPalette,
      setupGridDownloadEvents, restoreDownloadRecovery, watchDownloadHistory, initDOMDeduplicator, updateGalleryColspan,
      cleanGalleryTitles, rearrangeGalleryLayout,
    ].forEach(function (step) {
      try {
        step();
      } catch (err) {
        console.warn('[Imagefap Enhancer] ' + step.name + ' failed:', err);
      }
    });
  }

  function watchDownloadHistory() {
    document.getElementById('pf-dl-history-search')?.addEventListener('input', function () {
      shownDownloadHistoryCount = downloadHistoryPageSize;
      renderDownloadHistory();
    });
    window.addEventListener('focus', function () {
      if (activeBatchDownload) return;
      restorePersistentDownloadHistory();
      updateGridDownloadBar();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGODModeDOM);
  } else {
    // Going back can start the script on a page that is already loaded. The files after this one must run first.
    queueMicrotask(initGODModeDOM);
  }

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
    var card = el && el.closest ? el.closest('.ife-gallery') : null;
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
      var galleryCard = target.closest && target.closest('.ife-gallery');
      // Creator avatars also use image URLs. Keep their native profile links.
      if (galleryCard && !link) return;

      // 2. Never intercept pagination links
      if (isPaginationLink(a, href)) return;

      // 3. Enforce user-selected triggerMode
      if (triggerMode === 'thumb_only') {
        var isImageClick = galThumb || (a && a.querySelector('img'));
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

      var albumCard = target.closest && target.closest('.ife-photo');
      var organizerRow = target.closest?.('.pf-organizer-gallery-preview-row')?.previousElementSibling ||
        target.closest?.('.pf-organizer-gallery-table tbody tr');
      var catalogCard = galleryCard || organizerRow;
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

      // A folder of single photos opens as an album of its own.
      if (albumCard && photoId && albumCard.closest('.ife-folders-page')) {
        e.preventDefault();
        openFolderAlbum(photoId);
        return;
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
      var titleHint = downloadAlbum?.title || (albumCard && galleryInfos[galId]?.title) || extractPageTitleForElement(galThumb || target);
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
  var title = card.querySelector('.ife-tile-title, .pf-organizer-gallery-name')?.textContent.trim() || '';
  // Folder pages belong to one profile. Its favorites are saved under its name, whoever uploaded them.
  var page = card.closest('.ife-folders-page');
  if (page && 'favorites' in page.dataset) return { title: title, owner: page.dataset.owner, fromFavorites: true };
  return { title: title, owner: card.querySelector('.ife-tile-author')?.textContent.trim() || page?.dataset.owner || '' };
}

function extractPageTitleForElement(el) {
  if (!el) return '';

  var isJunk = function (text) {
    if (!text) return true;
    var t = text.trim().toLowerCase();
    return t === 'detailed view' || t === 'archive' || t === 'view as slideshow' || t === 'one page' || t === '';
  };

  var tileTitle = el.closest?.('.ife-tile')?.querySelector('.ife-tile-title');
  if (tileTitle) return tileTitle.textContent;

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

