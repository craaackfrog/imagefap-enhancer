function cleanUserProfileDOM() {
  var path = window.location.pathname.toLowerCase();
  var isProfile =
    (path.includes('profile.php') || path.includes('profile.user.html') || /\/profile\/[a-z0-9_-]+$/i.test(path)) &&
    !path.includes('profile.gallery') &&
    !path.includes('profile.video') &&
    !path.includes('profilelinks') &&
    !path.includes('fav.page') &&
    !path.includes('showfavorites') &&
    !path.includes('usergallery');
  if (!isProfile) return;

  var exppContainer = document.querySelector(
    'table.expp-container, #main table:has(div.blk_profile_hdr), #main table:has(td.blk_profile)',
  );
  if (!exppContainer || exppContainer.getAttribute('data-pf-profile-cleaned') === 'true') return;
  exppContainer.setAttribute('data-pf-profile-cleaned', 'true');
  document.body.classList.add('pf-profile-active');

  // 1. EXTRACT SUB-NAVIGATION TABS
  var subnavLinks = [];
  var allSubnavAs = Array.from(
    document.querySelectorAll('div.blk_header a, table.blk_header a, div.blk_profile_hdr a, table.blk_profile_hdr a'),
  );
  if (allSubnavAs.length > 0) {
    allSubnavAs.forEach(function (a) {
      var txt = a.textContent.trim();
      if (!txt || txt === '|') return;
      var isCurrent =
        !a.hasAttribute('href') ||
        a.getAttribute('href') === '#' ||
        a.classList.contains('active') ||
        a.querySelector('u') !== null;
      if (
        !subnavLinks.some(function (x) {
          return x.text === txt;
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

  // 2. EXTRACT HERO STATS & USERNAME
  var username = 'User';
  // Check URL first
  var userParam = new URLSearchParams(window.location.search).get('user');
  if (userParam) {
    username = userParam.trim();
  } else {
    var pathParts = window.location.pathname.split('/');
    var lastPart = pathParts[pathParts.length - 1] || pathParts[pathParts.length - 2];
    if (
      lastPart &&
      !lastPart.includes('profile.php') &&
      !lastPart.includes('profile.user.html') &&
      lastPart !== 'profile'
    ) {
      username = decodeURIComponent(lastPart).trim();
    }
  }

  // Check document header nodes
  var headerHdr = document.querySelector(
    'div.blk_header_hdr b, td.blk_header_hdr b, div.blk_profile_hdr td, td.blk_profile_hdr',
  );
  if (headerHdr) {
    var rawText = headerHdr.innerText || headerHdr.textContent || '';
    var match = rawText.match(/([^'\n\r]+)(?:'s profile|\s+Profile)/i);
    if (match && match[1].trim()) {
      username = match[1].trim();
    }
  }

  var avatarUrl = ifFallBackImage;
  var avatarImg = exppContainer.querySelector(
    'td.blk_profile img[src*="imagefap.com/images/"], td.blk_profile img[src*="/img/"]',
  );
  if (avatarImg && avatarImg.src) {
    avatarUrl = avatarImg.src;
  }

  // Extract Full-Resolution Avatar Link
  var fullAvatarHref = null;
  var fullAvLink = exppContainer.querySelector('a[href*="/images/full/"], a:has(img[src*="icon_fullscreen"])');
  if (fullAvLink) {
    fullAvatarHref = fullAvLink.getAttribute('href');
  }

  // Extract Certified TS/TV Badge
  var certBadgeEl = exppContainer.querySelector(
    'img[src*="real_tstv"], img[title*="certified" i], img[title*="Certified" i]',
  );
  var isCertified = !!certBadgeEl;
  var certTitle = certBadgeEl ? certBadgeEl.getAttribute('title') || 'Certified TS/TV' : 'Certified TS/TV';

  var fanbaseCount = '0';
  var fanbaseHref = '#';
  var fanbaseLink = exppContainer.querySelector('a[href*="fanbase.php"]');
  if (fanbaseLink) {
    var fMatch = fanbaseLink.innerText.match(/\d+/);
    if (fMatch) fanbaseCount = fMatch[0];
    fanbaseHref = fanbaseLink.getAttribute('href') || '#';
  }

  var allProfileText =
    exppContainer.querySelector('td.blk_profile') ? exppContainer.querySelector('td.blk_profile').innerText : '';

  var allKeywords = [
    'Profile views',
    'Images uploaded',
    'Images viewed',
    'Fanbase',
    'Signed up',
    'Gender',
    'Sexual orientation',
    'Orientation',
    'Birth',
    'Location',
    'Last Online',
    'About Me',
    'Interests',
    'Send Message',
    'Add Comment',
    'Become a Fan',
    'Add to Relations',
  ];

  function getBoundedStat(labelPattern, lookaheads) {
    var lookaheadGroup = lookaheads
      .map(function (k) {
        return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('|');
    var re = new RegExp(labelPattern + ':\\s*([\\s\\S]*?)(?=(?:' + lookaheadGroup + '|$))', 'i');
    var m = allProfileText.match(re);
    if (m && m[1]) {
      var clean = m[1]
        .replace(/[\r\n\t]+/g, ' ')
        .replace(/\s{2,}/g, ' ')
        .trim();
      clean = clean.replace(/[,;:]+$/, '').trim();
      return clean.length > 0 ? clean : null;
    }
    return null;
  }

  var statsData = {
    profileViews: getBoundedStat('Profile views', allKeywords) || '0',
    imagesUploaded: getBoundedStat('Images uploaded', allKeywords) || '0',
    imagesViewed: getBoundedStat('Images viewed', allKeywords) || '0',
    signedUp: getBoundedStat('Signed up', allKeywords) || 'N/A',
    gender: getBoundedStat('Gender', allKeywords) || '',
    orientation: getBoundedStat('(?:Sexual orientation|Orientation)', allKeywords) || '',
    birth: getBoundedStat('Birth', allKeywords) || '',
    location: getBoundedStat('Location', allKeywords) || '',
    lastOnline: getBoundedStat('Last Online', allKeywords) || '',
  };

  // Self Profile Detection & Verification Checks
  var isSelfProfile = Boolean(
    exppContainer.querySelector(
      'a[href*="myprofile.php"], a[href*="blogedit.php?action=add"], .blk_fanbase_hdr.fanbase_block_ext, input[name="shout"], a[href*="verify_account.php"]',
    ) ||
    document.querySelector(
      'a[href*="myprofile.php"], a[href*="blogedit.php?action=add"], .blk_fanbase_hdr.fanbase_block_ext, input[name="shout"], a[href*="verify_account.php"]',
    ) ||
    (allProfileText &&
      (allProfileText.includes('(No one can see this)') || allProfileText.includes('(Only you can see this)'))),
  );

  var verifyLink =
    exppContainer.querySelector('a[href*="verify_account.php"]') ||
    document.querySelector('a[href*="verify_account.php"]');
  var isUnverified = Boolean(verifyLink);
  var verifyHref = verifyLink ? verifyLink.getAttribute('href') : 'https://www.imagefap.com/verify_account.php';
  var nativeOwnerActions = [];
  if (isSelfProfile) {
    [
      { selector: 'a[href*="myprofile.php?tab=account"]', fallback: 'Edit Profile' },
      { selector: 'a[href*="myprofile.php?tab=interests"]', fallback: 'Edit Interests' },
      { selector: 'a[href*="blogedit.php"]', fallback: 'Add Blog Post' },
      { selector: 'a[href*="newsfeed.php"]', fallback: 'Open Newsfeed' },
      { selector: 'a[href*="myfanlist.php"]', fallback: 'Manage Following' },
    ].forEach(function (sourceAction) {
      var sourceLink = exppContainer.querySelector(sourceAction.selector);
      if (!sourceLink) return;
      var href = sourceLink.getAttribute('href');
      if (!href || nativeOwnerActions.some(function (action) { return action.href === href; })) return;
      nativeOwnerActions.push({
        href: href,
        label: sourceAction.fallback,
        title: (sourceLink.textContent || '').replace(/\s+/g, ' ').trim(),
      });
    });
  }

  // 3. EXTRACT BIO / ABOUT ME
  var bioText = '';
  if (allProfileText.includes('About Me')) {
    var afterAbout = allProfileText.split(/About Me/i)[1] || '';
    var bioSegment = afterAbout.split(/Interests|Signed up:|Gender:|Profile views:/i)[0] || '';
    bioText = bioSegment
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (/write your ['"]?about me['"]?/i.test(bioText)) {
      bioText = '';
    }
  }

  // Extract Interests
  var interests = [];
  var interestLinks = exppContainer.querySelectorAll(
    'td.blk_profile a[href*="profiles.php?interest="], td.blk_profile a[href*="search.php?inter="], a.blk_profile[href*="profiles.php?interest="], a[href*="profiles.php?interest="]',
  );
  interestLinks.forEach(function (a) {
    var iText = a.textContent.trim();
    if (
      iText &&
      iText !== ',' &&
      !/click here to set your interests/i.test(iText) &&
      !interests.some(function (x) {
        return x.name === iText;
      })
    ) {
      interests.push({
        name: iText,
        href: a.getAttribute('href') || '#',
      });
    }
  });

  // 4. EXTRACT CONNECT ACTIONS
  var connectActions = [];
  var blockUserHref = null;

  var contactLinks = exppContainer.querySelectorAll(
    'div.blk_contact a, td.blk_contact a, td.blk_profile a, td.blk_profile_hdr a, table.blk_contact a, #userblockwidget a, .blockwidget a, a[href*="message.php"], a[href*="addcomment"], a[href*="fan="], a[href*="add_relation"], a[href*="block.php"]',
  );

  contactLinks.forEach(function (a) {
    var href = a.getAttribute('href');
    if (!href || href === '#' || href.startsWith('javascript:')) return;
    var text = (a.textContent || '').replace(/\u00a0/g, ' ').trim();
    var img = a.querySelector('img');
    var imgAlt = img ? img.getAttribute('alt') || img.getAttribute('title') || '' : '';
    var label = text || imgAlt;

    // Send Message
    if (href.includes('message.php') || /send\s*message/i.test(label)) {
      if (
        !connectActions.some(function (x) {
          return x.type === 'msg';
        })
      ) {
        connectActions.push({
          type: 'msg',
          label: label || 'Send Message',
          href: href,
          icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/></svg>',
          isHero: true,
          isPrimary: true,
        });
      }
    }
    // Become a Fan
    else if (href.includes('fan=') || href.includes('fanbase.php?action=add') || /become\s*a?\s*fan/i.test(label)) {
      if (
        !connectActions.some(function (x) {
          return x.type === 'fan';
        })
      ) {
        connectActions.push({
          type: 'fan',
          label: label || 'Become a Fan',
          href: href,
          icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
          isHero: true,
          isPrimary: false,
        });
      }
    }
    // Add Comment
    else if (href.includes('addcomment') || href.includes('comments.php?action=add') || /add\s*comment/i.test(label)) {
      if (
        !connectActions.some(function (x) {
          return x.type === 'cmt';
        })
      ) {
        connectActions.push({
          type: 'cmt',
          label: label || 'Add Comment',
          href: href,
          icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
          isHero: false,
        });
      }
    }
    // Add to Relations
    else if (
      href.includes('add_relation') ||
      href.includes('relations.php?action=add') ||
      /add\s*to\s*relations/i.test(label)
    ) {
      if (
        !connectActions.some(function (x) {
          return x.type === 'rel';
        })
      ) {
        connectActions.push({
          type: 'rel',
          label: label || 'Add to Relations',
          href: href,
          icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>',
          isHero: false,
        });
      }
    }
    // Block User
    else if (
      href.includes('block.php') ||
      href.includes('action=block') ||
      /block\s*this\s*user/i.test(label) ||
      a.closest('#userblockwidget, .blockwidget')
    ) {
      if (!blockUserHref) {
        blockUserHref = href;
      }
    }
  });

  // Extract Block User widget from DOM
  var blockWidget = exppContainer.querySelector('#userblockwidget, .blockwidget');
  // ImageFap owns this widget's AJAX state and confirmation popup.  Move the
  // live element later instead of replacing its href="#" action with a clone.
  var isBlocked = blockWidget ? blockWidget.classList.contains('isblocked') : false;
  if (blockWidget && !blockUserHref) {
    var bA = blockWidget.querySelector('a');
    if (bA) {
      blockUserHref = bA.getAttribute('href') || '#';
    }
  }

  // 5. EXTRACT STATUS UPDATES
  var statusUpdates = [];
  var allCommentHdrs = exppContainer.querySelectorAll('.blk_comments_hdr');

  function getNativePrivacyLabel(section) {
    var match = (section && section.textContent ? section.textContent : '').match(
      /\((Everyone|No one|Only you)\s+can\s+see\s+this\)/i,
    );
    return match ? '(' + match[1] + ' can see this)' : '';
  }
  allCommentHdrs.forEach(function (hdr) {
    if ((hdr.textContent || '').toLowerCase().includes('status update')) {
      var cur = hdr.nextElementSibling;
      while (cur && cur.tagName === 'BR') cur = cur.nextElementSibling;
      if (cur) {
        var statusRows = cur.querySelectorAll(':scope > tbody > tr, :scope > tr');
        statusRows.forEach(function (sRow) {
          var statusCells = sRow.querySelectorAll(':scope > td');
          var statusContent = statusCells.length ? statusCells[statusCells.length - 1] : sRow;
          var statusBodyNode = Array.from(statusContent.querySelectorAll('div')).find(function (node) {
            return /margin-bottom/i.test(node.getAttribute('style') || '');
          });
          var statusBody = (statusBodyNode ? statusBodyNode.textContent : statusContent.textContent || '').replace(/\s+/g, ' ').trim();
          var statusDelete = statusContent.querySelector('a[href*="delshout="]');
          var statusReplyForm = statusContent.querySelector('form[id^="comments"]');
          var statusDateMatch = (statusContent.textContent || '').match(/([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})/);
          var statusAuthorLink = statusCells[0] ? statusCells[0].querySelector('a[href*="/profile/"]') : null;
          var statusAuthorImage = statusCells[0] ? statusCells[0].querySelector('img:not([src*="online.png"])') : null;
          var statusAuthorHref = statusAuthorLink ? statusAuthorLink.getAttribute('href') || '' : '';
          var statusAuthorName = statusAuthorImage ? (statusAuthorImage.getAttribute('alt') || '').replace(/'s profile$/i, '').trim() : '';
          if (!statusAuthorName && statusAuthorHref) statusAuthorName = statusAuthorHref.split('/').filter(Boolean).pop() || '';
          var statusReplyId = statusReplyForm ? statusReplyForm.id.replace(/^comments/, '') : '';
          if (statusBody && !statusUpdates.some(function (entry) { return entry.body === statusBody; })) {
            statusUpdates.push({
              body: statusBody,
              date: statusDateMatch ? statusDateMatch[1] : '',
              author: statusAuthorName,
              authorHref: statusAuthorHref,
              authorAvatar: statusAuthorImage ? statusAuthorImage.src : '',
              deleteHref: statusDelete ? statusDelete.getAttribute('href') : '',
              deleteLabel: statusDelete ? statusDelete.textContent.trim() : '',
              replyFormId: statusReplyForm ? statusReplyForm.id : '',
              replyHistoryId: statusReplyId ? 'shoutsReply-' + statusReplyId : '',
            });
          }
        });
      }
    }
  });

  // 6. EXTRACT RELATIONS
  var relationsList = [];
  var relationsContainer = document.querySelector('div.blk_relations');
  var seeAllRelationsLink = document.querySelector('div.blk_relations_hdr a[href*="relations.php"]');
  var seeAllRelationsHref = seeAllRelationsLink ? seeAllRelationsLink.getAttribute('href') : '#';

  if (relationsContainer) {
    var relCells = relationsContainer.querySelectorAll('td.blk_relations');
    relCells.forEach(function (cell) {
      var rImg = cell.querySelector('img:not([src*="online.png"]):not([src*="pm.gif"])');
      var rLinks = Array.from(cell.querySelectorAll('a'));
      var rTextLink = rLinks.find(function (a) {
        var t = (a.textContent || '').trim();
        return t.length > 0 && !a.querySelector('img') && !a.href.includes('message.php');
      });
      if (!rTextLink) return;
      var rName = rTextLink.textContent.trim();
      var rHref = rTextLink.getAttribute('href') || '#';
      var rAvatar = rImg ? rImg.src : ifFallBackImage;
      var cellText = cell.innerText || '';
      var rGender = '';
      var rOrient = '';
      var gM = cellText.match(/Gender:\s*([^\n\r<]+)/i);
      if (gM) rGender = gM[1].trim();
      var oM = cellText.match(/Orientation:\s*([^\n\r<]+)/i);
      if (oM) rOrient = oM[1].trim();

      if (
        !relationsList.some(function (x) {
          return x.name === rName;
        })
      ) {
        relationsList.push({
          name: rName,
          href: rHref,
          avatar: rAvatar,
          gender: rGender,
          orientation: rOrient,
        });
      }
    });
  }

  // 7. EXTRACT RECENT COMMENTS
  var commentsList = [];
  var commentsHdr = null;
  var commentsContainer = null;
  allCommentHdrs.forEach(function (hdr) {
    var hText = (hdr.textContent || '').toLowerCase();
    if (hText.includes('comment') && !hText.includes('status')) {
      commentsHdr = hdr;
      var cur = hdr.nextElementSibling;
      while (cur && cur.tagName === 'BR') cur = cur.nextElementSibling;
      if (cur) commentsContainer = cur;
    }
  });
  var seeAllCommentsLink =
    commentsHdr ?
      commentsHdr.querySelector('a[href*="comments.php"]')
    : document.querySelector('a[href*="comments.php"]');
  var seeAllCommentsHref = seeAllCommentsLink ? seeAllCommentsLink.getAttribute('href') : '#';

  // Status and photo-comments use the same legacy class.  A delete-photo-comment
  // link is the reliable native discriminator for the actual Comments section.
  if (!commentsContainer || !commentsContainer.querySelector('a[href*="delimgcomment"]')) {
    commentsContainer = Array.from(exppContainer.querySelectorAll('table.blk_comments')).find(function (table) {
      return Boolean(table.querySelector('a[href*="delimgcomment"]')) || /Commented on/i.test(table.textContent || '');
    }) || commentsContainer;
  }
  if (commentsContainer && seeAllCommentsHref === '#') {
    var sourceSeeAllComments = commentsContainer.querySelector('a[href*="comments.php"]');
    if (sourceSeeAllComments) seeAllCommentsHref = sourceSeeAllComments.getAttribute('href') || '#';
  }

  if (commentsContainer) {
    var cRows = commentsContainer.querySelectorAll('tr');
    cRows.forEach(function (cRow) {
      var avatarDiv = cRow.querySelector('div.avatar') || cRow.querySelector('td:first-child');
      var bodyTd = cRow.querySelector('td:last-child');
      if (avatarDiv && bodyTd && avatarDiv !== bodyTd) {
        var aUserLink = avatarDiv.querySelector('a.gal_title, a[href*="/profile/"], a');
        var aUserImg = avatarDiv.querySelector('img:not([src*="pm.gif"]):not([src*="online.png"])');
        var cAuthor = aUserLink ? aUserLink.textContent.trim() : 'User';
        var cAuthorHref = aUserLink ? aUserLink.getAttribute('href') : '#';
        var cAuthorAvatar = aUserImg ? aUserImg.src : ifFallBackImage;

        var commentMeta = bodyTd.querySelector('div.blk_comments[style*="font-weight"]');
        var dateMatch = (commentMeta ? commentMeta.textContent : bodyTd.textContent || '').match(/(?:Wrote on|Commented on)\s+([A-Z][a-z]{2}\s+\d{1,2},\s+\d{4})/i);
        var cDate = dateMatch ? dateMatch[0].replace(/\s+/g, ' ').trim() : '';
        var photoAnchor = bodyTd.querySelector('a[href*="/photo/"]');
        var pImg = photoAnchor ? photoAnchor.querySelector('img') : null;
        var cPhotoThumb = pImg ? pImg.src : '';
        var commentBodyNode = Array.from(bodyTd.querySelectorAll('div')).find(function (node) {
          return /margin-bottom\s*:\s*10px/i.test(node.getAttribute('style') || '');
        });
        var iQuote = bodyTd.querySelector('i');
        var cText = commentBodyNode ? commentBodyNode.textContent.trim() : iQuote ? iQuote.textContent.trim() : '';
        var cDelete = bodyTd.querySelector('a[href*="delimgcomment"], a[href*="delcomment="]');
        var cEdit = bodyTd.querySelector('a.edit-comment[href]');
        var cReplyForm = bodyTd.querySelector('form[id^="comments"]');

        if (cAuthor && (cText || cPhotoThumb || cDate)) {
          commentsList.push({
            author: cAuthor,
            authorHref: cAuthorHref,
            authorAvatar: cAuthorAvatar,
            date: cDate,
            photoThumb: cPhotoThumb,
            text: cText,
            deleteHref: cDelete ? cDelete.getAttribute('href') : '',
            deleteLabel: cDelete ? cDelete.textContent.trim() : '',
            deleteElement: cDelete,
            editElement: cEdit,
            replyFormId: cReplyForm ? cReplyForm.id : '',
          });
        }
      }
    });
  }

  // 8. EXTRACT GALLERIES & FAVORITES
  function extractGallerySection(hdrSelector, containerSelector) {
    var hdr = exppContainer.querySelector(hdrSelector);
    var body = exppContainer.querySelector(containerSelector);
    if (!hdr || !body) return null;

    var countText = (hdr.textContent || '').match(/\((\d+)\)/);
    var totalCount = countText ? countText[1] : '';
    var seeAll = hdr.querySelector('a');
    var seeAllHref = seeAll ? seeAll.getAttribute('href') : '#';

    var galleries = [];
    var rowHeaders = body.querySelectorAll('tr[bgcolor="#E5E5E5"]');
    rowHeaders.forEach(function (trHdr) {
      var titleLink = trHdr.querySelector('a');
      if (!titleLink) return;
      var gTitle = titleLink.textContent.trim();
      var gHref = titleLink.getAttribute('href') || '#';

      var fonts = trHdr.querySelectorAll('font');
      var pCount = '';
      var pDate = '';
      fonts.forEach(function (f) {
        var t = f.textContent.trim();
        if (/^\d+$/.test(t)) pCount = t;
        else if (/\d{4}-\d{2}-\d{2}/.test(t)) pDate = t;
      });

      var thumbs = [];
      var nextTr = trHdr.nextElementSibling;
      if (nextTr) {
        nextTr.querySelectorAll('img[src*="/images/"]').forEach(function (img) {
          var parentA = img.closest('a');
          thumbs.push({
            src: img.src,
            href: parentA ? parentA.getAttribute('href') : gHref,
          });
        });
      }

      galleries.push({
        title: gTitle,
        href: gHref,
        count: pCount,
        date: pDate,
        thumbs: thumbs,
      });
    });

    return {
      count: totalCount,
      seeAllHref: seeAllHref,
      privacy: getNativePrivacyLabel(hdr),
      galleries: galleries,
    };
  }

  var galleriesData = extractGallerySection('.blk_galleries_hdr', '.blk_galleries');
  var favoritesData = extractGallerySection('.blk_favorites_hdr', '.blk_favorites');

  // 9. EXTRACT CLUBS
  var clubsData = null;
  var clubsHdr = exppContainer.querySelector('.blk_clubs_hdr');
  var clubsBody = exppContainer.querySelector('.blk_clubs');
  if (clubsHdr || clubsBody) {
    var cCountMatch = (clubsHdr ? clubsHdr.textContent : '').match(/\((\d+)\)/);
    var cTotalCount = cCountMatch ? cCountMatch[1] : '';
    var cSeeAll = clubsHdr ? clubsHdr.querySelector('a') : null;
    var cSeeAllHref = cSeeAll ? cSeeAll.getAttribute('href') : '#';

    var clubsList = [];
    var clubCells = (clubsBody || exppContainer).querySelectorAll('td.blk_clubs');
    clubCells.forEach(function (cell) {
      var cImg = cell.querySelector('img:not([src*="online.png"]):not([src*="pm.gif"])');
      var cLinks = Array.from(cell.querySelectorAll('a'));
      var cTextLink = cLinks.find(function (a) {
        var t = (a.textContent || '').trim();
        return t.length > 0 && !a.querySelector('img');
      });
      if (!cTextLink) return;
      var cName = cTextLink.textContent.trim();
      var cHref = cTextLink.getAttribute('href') || '#';
      var cAvatar = cImg ? cImg.src : ifFallBackImage;
      if (cAvatar.includes('club_logo.jpg') || cAvatar.includes('z.gif')) {
        cAvatar = ifFallBackImage;
      }

      if (
        !clubsList.some(function (x) {
          return x.name === cName;
        })
      ) {
        clubsList.push({
          name: cName,
          href: cHref,
          avatar: cAvatar,
        });
      }
    });

    clubsData = {
      count: cTotalCount,
      seeAllHref: cSeeAllHref,
      privacy: getNativePrivacyLabel(clubsHdr),
      clubs: clubsList,
    };
  }

  // 10. EXTRACT FANBASE
  var fanbaseData = null;
  var fanbaseHdr = exppContainer.querySelector('.blk_fanbase_hdr.subscriber_extra_block, .blk_fanbase_hdr');
  var fanbaseBody = exppContainer.querySelector(
    '.blk_fanbase.subscriber_extra_block, table.subscriber_block, .blk_fanbase',
  );
  if (fanbaseHdr || fanbaseBody || fanbaseCount !== '0') {
    var fCountMatch = (fanbaseHdr ? fanbaseHdr.textContent : '').match(/\((\d+)\)/);
    var fTotalCount =
      fCountMatch ? fCountMatch[1]
      : fanbaseCount !== '0' ? fanbaseCount
      : '';
    var fSeeAll = fanbaseHdr ? fanbaseHdr.querySelector('a') : null;
    var fSeeAllHref = fSeeAll ? fSeeAll.getAttribute('href') : fanbaseHref;

    var fansList = [];

    function parseFanBox(box) {
      var fImg = box.querySelector('img:not([src*="online.png"]):not([src*="pm.gif"])');
      var fNameLink =
        box.querySelector('a.gal_title') ||
        Array.from(box.querySelectorAll('a')).find(function (a) {
          var t = (a.textContent || '').trim();
          return t.length > 0 && !a.querySelector('img');
        });
      if (!fNameLink) return null;
      var fName = fNameLink.textContent.trim();
      var fHref = fNameLink.getAttribute('href') || '#';
      var fAvatar = fImg ? fImg.src : ifFallBackImage;
      return {
        name: fName,
        href: fHref,
        avatar: fAvatar,
      };
    }

    if (fanbaseBody) {
      var fanAvatars = fanbaseBody.querySelectorAll('div.avatar, td.blk_fanbase');
      if (fanAvatars.length === 0) {
        fanAvatars = fanbaseBody.querySelectorAll('td');
      }
      fanAvatars.forEach(function (box) {
        var fObj = parseFanBox(box);
        if (
          fObj &&
          !fansList.some(function (x) {
            return x.name === fObj.name;
          })
        ) {
          fansList.push(fObj);
        }
      });
    }

    fanbaseData = {
      count: fTotalCount,
      seeAllHref: fSeeAllHref,
      privacy: getNativePrivacyLabel(fanbaseHdr),
      fans: fansList,
    };
  }

  // 10B. EXTRACT FOLLOWING (People I'm Following / My Fanlist - Self Only)
  var followingData = null;
  var followingHdr = exppContainer.querySelector(
    '.blk_fanbase_hdr.fanbase_block_ext, .blk_fanbase_hdr:has(a[href*="myfanlist.php"])',
  );
  var followingBody = exppContainer.querySelector('table.fanbase_block, .blk_fanbase:has(.fanbase_block)');
  if (followingHdr || followingBody || isSelfProfile) {
    var fTotalSpan = followingHdr ? followingHdr.querySelector('#fanlist_total') : null;
    var folCountMatch = followingHdr ? (followingHdr.textContent || '').match(/\((\d+)\)/) : null;
    var folCount =
      fTotalSpan ? fTotalSpan.textContent.trim()
      : folCountMatch ? folCountMatch[1]
      : '';
    var folSeeAll = followingHdr ? followingHdr.querySelector('a[href*="myfanlist.php"]') : null;
    var folSeeAllHref = folSeeAll ? folSeeAll.getAttribute('href') : 'https://www.imagefap.com/myfanlist.php';

    var followingList = [];
    if (followingBody) {
      var folCells = followingBody.querySelectorAll('div.avatar, td.blk_fanbase');
      folCells.forEach(function (box) {
        var fObj = parseFanBox(box);
        if (
          fObj &&
          !followingList.some(function (x) {
            return x.name === fObj.name;
          })
        ) {
          var sexDiv = box.querySelector('.iconSex');
          var countryDiv = box.querySelector('.iconCountry');
          var sexClass = sexDiv ? (sexDiv.className.match(/sex[MWC]/i) || [''])[0] : '';
          var countryStyle = countryDiv ? countryDiv.getAttribute('style') || '' : '';
          var cMatch = countryStyle.match(/country\/([A-Z]{2})\.gif/i);
          fObj.gender =
            sexClass === 'sexM' ? 'Male'
            : sexClass === 'sexW' ? 'Female'
            : sexClass === 'sexC' ? 'Couple'
            : '';
          fObj.country = cMatch ? cMatch[1] : '';
          followingList.push(fObj);
        }
      });
    }

    followingData = {
      count: folCount || (followingList.length > 0 ? followingList.length.toString() : ''),
      seeAllHref: folSeeAllHref,
      privacy: getNativePrivacyLabel(followingHdr),
      following: followingList,
    };
  }

  // 11. BUILD MODERN PROFILE DASHBOARD
  var dashboard = document.createElement('div');
  dashboard.className = 'pf-profile-dashboard';
  // Verification Alert Banner
  if (isUnverified) {
    var verAlert = document.createElement('div');
    verAlert.className = 'pf-verification-alert';
    verAlert.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg><span>Your account is not yet verified. <a href="' +
      verifyHref +
      '" class="pf-verify-link">Click here to learn more →</a></span>';
    dashboard.appendChild(verAlert);
  }

  // Sub-Navigation Bar
  if (subnavLinks.length > 0) {
    var subnavRow = document.createElement('div');
    subnavRow.className = 'pf-profile-nav-row';
    subnavLinks.forEach(function (nav) {
      var a = document.createElement('a');
      a.className = 'pf-profile-nav-btn pf-profile-nav-tab' + (nav.isActive ? ' pf-nav-active active' : '');
      a.href = nav.href;
      a.textContent = nav.text;
      subnavRow.appendChild(a);
    });
    dashboard.appendChild(subnavRow);
  }

  // Hero Card
  var heroCard = document.createElement('div');
  heroCard.className = 'pf-profile-hero-card';

  var heroContent = document.createElement('div');
  heroContent.className = 'pf-hero-content';

  var avatarWrap = document.createElement('div');
  avatarWrap.className = 'pf-hero-avatar-wrap';

  if (isCertified) {
    var certBadge = document.createElement('div');
    certBadge.className = 'pf-hero-certified-badge';
    certBadge.title = certTitle;
    certBadge.innerHTML =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> ' +
      certTitle +
      ' <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
    avatarWrap.appendChild(certBadge);
  }

  var avImg = document.createElement('img');
  avImg.className = 'pf-hero-avatar pf-hero-avatar-img';
  avImg.src = avatarUrl;
  avImg.alt = username;
  avatarWrap.appendChild(avImg);

  if (fullAvatarHref) {
    var expBtn = document.createElement('a');
    expBtn.className = 'pf-avatar-expand-btn';
    expBtn.href = fullAvatarHref;
    expBtn.target = '_blank';
    expBtn.title = 'View Full Resolution Avatar';
    expBtn.innerHTML =
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
    avatarWrap.appendChild(expBtn);
  }
  heroContent.appendChild(avatarWrap);

  var heroInfo = document.createElement('div');
  heroInfo.className = 'pf-hero-info';

  var titleWrap = document.createElement('div');
  titleWrap.className = 'pf-hero-title-wrap';

  var titleLeft = document.createElement('div');
  titleLeft.className = 'pf-hero-title-left';

  var nameH1 = document.createElement('h1');
  nameH1.className = 'pf-hero-username';
  nameH1.textContent = username;
  titleLeft.appendChild(nameH1);

  if (statsData.lastOnline) {
    var onlineDot = document.createElement('div');
    onlineDot.className = 'pf-hero-status-pill';
    onlineDot.innerHTML =
      '<div class="pf-online-dot"></div> ' +
      statsData.lastOnline;
    titleLeft.appendChild(onlineDot);
  }
  titleWrap.appendChild(titleLeft);

  if (fanbaseCount !== '0') {
    var fanBadge = document.createElement('a');
    fanBadge.className = 'pf-hero-fan-badge';
    fanBadge.href = fanbaseHref;
    fanBadge.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> ' +
      fanbaseCount +
      ' FANS';
    titleWrap.appendChild(fanBadge);
  }
  heroInfo.appendChild(titleWrap);

  // Meta Tags Row
  var metaRow = document.createElement('div');
  metaRow.className = 'pf-hero-meta-row';
  if (statsData.gender) {
    metaRow.innerHTML += '<div class="pf-hero-meta-tag">' + statsData.gender + '</div>';
  }
  if (statsData.orientation) {
    metaRow.innerHTML += '<div class="pf-hero-meta-tag">' + statsData.orientation + '</div>';
  }
  if (statsData.location) {
    metaRow.innerHTML += '<div class="pf-hero-meta-tag">' + statsData.location + '</div>';
  }
  if (statsData.birth) {
    metaRow.innerHTML += '<div class="pf-hero-meta-tag">' + statsData.birth + '</div>';
  }
  if (metaRow.children.length > 0) {
    heroInfo.appendChild(metaRow);
  }

  heroContent.appendChild(heroInfo);
  heroCard.appendChild(heroContent);

  // Quick Stats Grid
  var statsGrid = document.createElement('div');
  statsGrid.className = 'pf-hero-stats-grid';
  var statItems = [
    { label: 'Profile views', val: statsData.profileViews },
    { label: 'Images uploaded', val: statsData.imagesUploaded },
    { label: 'Images viewed', val: statsData.imagesViewed },
    { label: 'Signed up', val: statsData.signedUp },
  ];
  statItems.forEach(function (st) {
    var p = document.createElement('div');
    p.className = 'pf-hero-stat-pill';
    p.innerHTML =
      '<span class="pf-hero-stat-label">' + st.label + '</span><span class="pf-hero-stat-value">' + st.val + '</span>';
    statsGrid.appendChild(p);
  });
  heroCard.appendChild(statsGrid);

  // Owner Quick-Action Hub Bar
  if (isSelfProfile) {
    var ownerBar = document.createElement('div');
    ownerBar.className = 'pf-owner-actions-bar';
    nativeOwnerActions.forEach(function (action) {
      var actionLink = document.createElement('a');
      actionLink.className = 'pf-owner-btn';
      actionLink.href = action.href;
      actionLink.title = action.title || action.label;
      actionLink.textContent = action.label;
      ownerBar.appendChild(actionLink);
    });
    if (ownerBar.children.length > 0) heroCard.appendChild(ownerBar);
  }

  dashboard.appendChild(heroCard);

  // Full-Width Interests Cloud Bar / Empty Setup Prompt
  if (interests.length > 0) {
    var interestsBar = document.createElement('div');
    interestsBar.className = 'pf-profile-interests-bar';
    interestsBar.innerHTML =
      '<div class="pf-interests-bar-header"><div class="pf-interests-bar-title"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><g stroke-dasharray="20"><path d="M4 9h17"><animate fill="freeze" attributeName="stroke-dashoffset" dur="0.3s" values="20;0"/></path><path stroke-dashoffset="20" d="M3 15h17"><animate fill="freeze" attributeName="stroke-dashoffset" begin="0.3s" dur="0.3s" to="0"/></path></g><g stroke-dasharray="22" stroke-dashoffset="22"><path d="M10 3l-2 18"><animate fill="freeze" attributeName="stroke-dashoffset" begin="0.7s" dur="0.3s" to="0"/></path><path d="M16 3l-2 18"><animate fill="freeze" attributeName="stroke-dashoffset" begin="1s" dur="0.3s" to="0"/></path></g></g></svg> Interests (' +
      interests.length +
      ')' +
      '</div>' +
      (isSelfProfile ?
        '<a href="https://www.imagefap.com/myprofile.php?tab=interests" class="pf-profile-card-action">Edit ✏️</a>'
      : '') +
      '</div>';

    var intWrap = document.createElement('div');
    intWrap.className = 'pf-interests-bar-wrap';
    interests.forEach(function (iObj) {
      var pill = document.createElement('a');
      pill.className = 'pf-interest-pill';
      pill.href = iObj.href;
      pill.textContent = iObj.name;
      intWrap.appendChild(pill);
    });
    interestsBar.appendChild(intWrap);
    dashboard.appendChild(interestsBar);
  } else if (isSelfProfile) {
    var intEmptyBar = document.createElement('div');
    intEmptyBar.className = 'pf-profile-interests-bar';
    intEmptyBar.innerHTML =
      '<div class="pf-interests-bar-header"><div class="pf-interests-bar-title"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg> Interests</div></div><div class="pf-empty-cta-box"><span>You haven\'t set your interests yet.</span><a href="https://www.imagefap.com/myprofile.php?tab=interests" class="pf-empty-cta-link"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg> Click here to set your interests</a></div>';
    dashboard.appendChild(intEmptyBar);
  }

  // 12. TWO-COLUMN MAIN GRID LAYOUT
  var gridLayout = document.createElement('div');
  gridLayout.className = 'pf-profile-grid-layout';

  // LEFT COLUMN
  var leftCol = document.createElement('div');
  leftCol.className = 'pf-profile-left-col';

  function addCollapseControl(content, threshold) {
    if (!content || (content.textContent || '').trim().length <= threshold) return;
    content.classList.add('pf-collapsible-content', 'is-collapsed');
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'pf-content-toggle';
    toggle.textContent = 'Show more';
    toggle.addEventListener('click', function () {
      var isCollapsed = content.classList.toggle('is-collapsed');
      toggle.textContent = isCollapsed ? 'Show more' : 'Show less';
    });
    content.insertAdjacentElement('afterend', toggle);
  }

  // Bio / About Me Card
  if (bioText) {
    var bioCard = document.createElement('div');
    bioCard.className = 'pf-profile-card';
    bioCard.innerHTML =
      '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> About Me</div>' +
      (isSelfProfile ?
        '<a href="https://www.imagefap.com/myprofile.php?tab=account" class="pf-profile-card-action">Edit ✏️</a>'
      : '') +
      '</div>';

    var bioP = document.createElement('div');
    bioP.className = 'pf-bio-text';
    bioP.textContent = bioText;
    bioCard.appendChild(bioP);
    addCollapseControl(bioP, 420);
    leftCol.appendChild(bioCard);
  } else if (isSelfProfile) {
    var bioEmptyCard = document.createElement('div');
    bioEmptyCard.className = 'pf-profile-card';
    bioEmptyCard.innerHTML =
      '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> About Me</div></div><div class="pf-empty-cta-box"><span>Write a brief introduction so others know what you\'re about.</span><a href="https://www.imagefap.com/myprofile.php?tab=account" class="pf-empty-cta-link"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg> Write your \'about me\'</a></div>';
    leftCol.appendChild(bioEmptyCard);
  }

  // Render only native capabilities ImageFap actually supplied.  Ownership is
  // not a visibility rule: self profiles can expose actions such as Add Comment.
  var hasNativeBlockAction = Boolean(blockWidget && blockWidget.querySelector('a'));
  if (connectActions.length > 0 || hasNativeBlockAction) {
    var connCard = document.createElement('div');
    connCard.className = 'pf-profile-card';
    connCard.innerHTML =
      '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg> Connect & Actions</div></div>';

    if (connectActions.length > 0) {
      var btnGrid = document.createElement('div');
      btnGrid.className = 'pf-connect-actions-grid';
      connectActions.forEach(function (act) {
        var b = document.createElement('a');
        b.className = 'pf-connect-btn' + (act.isPrimary ? ' primary' : '');
        b.href = act.href;
        b.innerHTML = (act.icon || '') + ' ' + act.label;
        btnGrid.appendChild(b);
      });
      connCard.appendChild(btnGrid);
    }

    if (hasNativeBlockAction) {
      var blkRow = document.createElement('div');
      blkRow.className = 'pf-block-action-row';
      blockWidget.classList.add('pf-native-block-widget', isBlocked ? 'pf-native-is-blocked' : 'pf-native-not-blocked');
      blkRow.appendChild(blockWidget);
      connCard.appendChild(blkRow);
    }
    leftCol.appendChild(connCard);
  }

  // Status Updates Card (mount the native composer when ImageFap provides it)
  var statCard = document.createElement('div');
  statCard.className = 'pf-profile-card';
  statCard.innerHTML =
    '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Status Updates' +
    '</div></div>';

  var nativeStatusForm = Array.from(document.querySelectorAll('form')).find(function (form) {
    return form.querySelector('textarea[name="shout"]') && !form.classList.contains('pf-status-composer');
  });
  if (isSelfProfile && nativeStatusForm) {
    nativeStatusForm.classList.add('pf-status-composer', 'pf-status-composer-native');
    var nativeStatusTextarea = nativeStatusForm.querySelector('textarea[name="shout"]');
    if (nativeStatusTextarea) nativeStatusTextarea.classList.add('pf-status-textarea');
    var nativeStatusSubmit = nativeStatusForm.querySelector('input[type="submit"], button[type="submit"]');
    if (nativeStatusSubmit) {
      nativeStatusSubmit.classList.add('pf-status-submit-btn');
      if (!nativeStatusSubmit.closest('.pf-status-submit-row')) {
        var nativeStatusSubmitRow = document.createElement('div');
        nativeStatusSubmitRow.className = 'pf-status-submit-row';
        nativeStatusSubmit.parentNode.insertBefore(nativeStatusSubmitRow, nativeStatusSubmit);
        nativeStatusSubmitRow.appendChild(nativeStatusSubmit);
      }
    }
    statCard.appendChild(nativeStatusForm);
  }

  if (statusUpdates.length > 0) {
    statusUpdates.forEach(function (statusUpdate) {
      var stItem = document.createElement('div');
      stItem.className = 'pf-status-item';
      var stMeta = document.createElement('div');
      stMeta.className = 'pf-status-item-meta';
      if (statusUpdate.author) {
        var stIdentity = document.createElement(statusUpdate.authorHref ? 'a' : 'span');
        stIdentity.className = 'pf-status-author';
        if (statusUpdate.authorHref) stIdentity.href = statusUpdate.authorHref;
        if (statusUpdate.authorAvatar) {
          var stAvatar = document.createElement('img');
          stAvatar.src = statusUpdate.authorAvatar;
          stAvatar.alt = '';
          stIdentity.appendChild(stAvatar);
        }
        var stAuthorName = document.createElement('span');
        stAuthorName.textContent = statusUpdate.author;
        stIdentity.appendChild(stAuthorName);
        stMeta.appendChild(stIdentity);
      }
      if (statusUpdate.date) {
        var stDate = document.createElement('span');
        stDate.textContent = statusUpdate.date;
        stMeta.appendChild(stDate);
      }
      if (statusUpdate.deleteHref) {
        var stDelete = document.createElement('a');
        stDelete.className = 'pf-status-delete';
        stDelete.href = statusUpdate.deleteHref;
        stDelete.textContent = statusUpdate.deleteLabel || 'Delete';
        stMeta.appendChild(stDelete);
      }
      if (stMeta.children.length > 0) stItem.appendChild(stMeta);
      var stBody = document.createElement('div');
      stBody.className = 'pf-status-item-body';
      stBody.textContent = statusUpdate.body;
      stItem.appendChild(stBody);
      if (statusUpdate.replyFormId) {
        var sourceReplyForm = document.getElementById(statusUpdate.replyFormId);
        if (sourceReplyForm) {
          sourceReplyForm.classList.add('pf-status-reply-native');
          var sourceReplyTextarea = sourceReplyForm.querySelector('textarea');
          var sourceReplySubmit = sourceReplyForm.querySelector('input[type="button"], input[type="submit"], button');
          if (sourceReplyTextarea) sourceReplyTextarea.classList.add('pf-status-reply-textarea');
          if (sourceReplySubmit) sourceReplySubmit.classList.add('pf-status-reply-submit');
          stItem.appendChild(sourceReplyForm);
        }
      }
      if (statusUpdate.replyHistoryId) {
        var sourceReplyHistory = document.getElementById(statusUpdate.replyHistoryId);
        if (sourceReplyHistory) {
          sourceReplyHistory.classList.add('pf-status-reply-history-native');
          stItem.appendChild(sourceReplyHistory);
        }
      }
      statCard.appendChild(stItem);
      addCollapseControl(stBody, 320);
    });
  } else {
    var stEmpty = document.createElement('div');
    stEmpty.style.cssText = 'color: color-mix(in oklch, var(--if-text-main) 56%, var(--if-bg-base)); font-size: 13px; padding: 6px 0;';
    stEmpty.textContent = 'No status updates yet.';
    statCard.appendChild(stEmpty);
  }
  leftCol.appendChild(statCard);

  // Relations Card
  var relCard = document.createElement('div');
  relCard.className = 'pf-profile-card';
  relCard.innerHTML =
    '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> Relations (' +
    relationsList.length +
    ')</div><a href="' +
    seeAllRelationsHref +
    '" class="pf-profile-card-action">See All →</a></div>';

  if (relationsList.length > 0) {
    var relListEl = document.createElement('div');
    relListEl.className = 'pf-relations-list';
    relationsList.forEach(function (rel) {
      var relItem = document.createElement('a');
      relItem.className = 'pf-relation-item';
      relItem.href = rel.href;
      var upAvatar = upgradeThumbUrl(rel.avatar);
      relItem.innerHTML =
        '<img class="pf-relation-avatar" src="' +
        upAvatar +
        '" data-orig-src="' +
        rel.avatar +
        '" alt="' +
        rel.name +
        '" onerror="this.onerror=null; if(this.getAttribute(\'data-orig-src\')){ this.src = this.getAttribute(\'data-orig-src\'); } else { this.style.opacity=\'0.4\'; }"><div class="pf-relation-info"><div class="pf-relation-name">' +
        rel.name +
        '</div><div class="pf-relation-meta">' +
        (rel.gender || '') +
        (rel.gender && rel.orientation ? ' • ' : '') +
        (rel.orientation || '') +
        '</div></div>';
      relListEl.appendChild(relItem);
    });
    relCard.appendChild(relListEl);
  } else {
    var relEmpty = document.createElement('div');
    relEmpty.style.cssText = 'color: color-mix(in oklch, var(--if-text-main) 56%, var(--if-bg-base)); font-size: 13px; padding: 6px 0;';
    relEmpty.textContent = 'No relations listed.';
    relCard.appendChild(relEmpty);
  }
  leftCol.appendChild(relCard);

  // Recent Comments Card
  var cmtCard = document.createElement('div');
  cmtCard.className = 'pf-profile-card';
  cmtCard.innerHTML =
    '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg> Recent Comments (' +
    commentsList.length +
    ')' +
    (getNativePrivacyLabel(commentsHdr) ? ' <span class="pf-privacy-badge">' + getNativePrivacyLabel(commentsHdr) + '</span>' : '') +
    '</div><a href="' +
    seeAllCommentsHref +
    '" class="pf-profile-card-action">See All →</a></div>';

  if (commentsList.length > 0) {
    var cmtListEl = document.createElement('div');
    cmtListEl.className = 'pf-comments-list';

    // ImageFap creates the edit form asynchronously inside #edit-overlay.  Keep
    // that exact form and its hidden native fields, but mount it in the comment
    // card instead of leaving it in the legacy modal layer.
    function mountNativeCommentEditor(editLink, commentItem) {
      var attempts = 0;
      function findAndMountEditor() {
        // The legacy editor uses this full-page mask for a modal. The real
        // form is now mounted inline, so remove only this obsolete blocker.
        var nativeEditMask = document.getElementById('exposeMask');
        if (nativeEditMask) nativeEditMask.remove();
        var nativeEditor = document.getElementById('edit-overlay');
        var nativeForm = nativeEditor ? nativeEditor.querySelector('form[action*="ajax_comment.php"]') : null;
        if (!nativeEditor || !nativeForm) {
          if (attempts++ < 24) window.setTimeout(findAndMountEditor, 50);
          return;
        }
        var commentBody = commentItem.querySelector('.pf-comment-body');
        if (!commentBody || nativeEditor.dataset.pfInlineMounted === 'true') return;

        var originalNodes = Array.prototype.slice.call(commentBody.childNodes);
        var restoreCommentBody = function () {
          if (nativeEditor.parentNode === commentBody) nativeEditor.remove();
          originalNodes.forEach(function (node) {
            commentBody.appendChild(node);
          });
          commentItem.classList.remove('is-editing');
          delete nativeEditor.dataset.pfInlineMounted;
        };

        nativeEditor.dataset.pfInlineMounted = 'true';
        nativeEditor.classList.add('pf-comment-inline-editor');
        nativeEditor.style.removeProperty('position');
        nativeEditor.style.removeProperty('z-index');
        nativeEditor.style.removeProperty('top');
        nativeEditor.style.removeProperty('left');
        commentBody.replaceChildren(nativeEditor);
        commentItem.classList.add('is-editing');

        var cancelButton = Array.from(nativeForm.querySelectorAll('input[type="button"], button[type="button"]')).find(function (button) {
          return /cancel/i.test(button.value || button.textContent || '');
        });
        if (cancelButton) {
          cancelButton.addEventListener('click', function (event) {
            event.preventDefault();
            event.stopImmediatePropagation();
            restoreCommentBody();
          }, true);
        }
      }
      window.setTimeout(findAndMountEditor, 0);
    }

    commentsList.slice(0, 6).forEach(function (cmt) {
      var cItem = document.createElement('div');
      cItem.className = 'pf-comment-item';
      var photoHtml = '';
      if (cmt.photoThumb) {
        var upPhoto = upgradeThumbUrl(cmt.photoThumb);
        photoHtml =
          '<img class="pf-comment-photo-thumb" src="' +
          upPhoto +
          '" data-orig-src="' +
          cmt.photoThumb +
          '" loading="lazy" alt="" onerror="this.onerror=null; if(this.getAttribute(\'data-orig-src\')){ this.src = this.getAttribute(\'data-orig-src\'); } else { this.style.opacity=\'0.4\'; }">';
      }
      cItem.innerHTML =
        '<div class="pf-comment-header"><img class="pf-comment-author-avatar" src="' +
        cmt.authorAvatar +
        '" alt="' +
        cmt.author +
        '"><a href="' +
        cmt.authorHref +
        '" class="pf-comment-author-name">' +
        cmt.author +
        '</a><div class="pf-comment-date">' +
        cmt.date +
        '</div></div><div class="pf-comment-body">' +
        photoHtml +
        '<div class="pf-comment-text">' +
        cmt.text +
        '</div></div>';
      if (cmt.deleteElement || cmt.editElement || cmt.deleteHref) {
        var cmtActions = document.createElement('div');
        cmtActions.className = 'pf-comment-actions';
        if (cmt.deleteElement) {
          cmt.deleteElement.classList.add('pf-comment-delete', 'pf-native-comment-action');
          cmt.deleteElement.textContent = 'Delete';
          cmtActions.appendChild(cmt.deleteElement);
        } else if (cmt.deleteHref) {
          var fallbackDelete = document.createElement('a');
          fallbackDelete.className = 'pf-comment-delete';
          fallbackDelete.href = cmt.deleteHref;
          fallbackDelete.textContent = 'Delete';
          cmtActions.appendChild(fallbackDelete);
        }
        if (cmt.editElement) {
          cmt.editElement.classList.add('pf-comment-edit', 'pf-native-comment-action');
          cmt.editElement.textContent = 'Edit';
          cmt.editElement.addEventListener('click', function () {
            mountNativeCommentEditor(cmt.editElement, cItem);
          });
          cmtActions.appendChild(cmt.editElement);
        }
        cItem.appendChild(cmtActions);
      }
      if (cmt.replyFormId) {
        var sourceCommentReplyForm = document.getElementById(cmt.replyFormId);
        if (sourceCommentReplyForm) {
          sourceCommentReplyForm.classList.add('pf-comment-reply-native');
          var commentReplyTextarea = sourceCommentReplyForm.querySelector('textarea');
          var commentReplySubmit = sourceCommentReplyForm.querySelector('input[type="button"], input[type="submit"], button');
          if (commentReplyTextarea) commentReplyTextarea.classList.add('pf-comment-reply-textarea');
          if (commentReplySubmit) commentReplySubmit.classList.add('pf-comment-reply-submit');
          cItem.appendChild(sourceCommentReplyForm);
        }
      }
      cmtListEl.appendChild(cItem);
    });
    cmtCard.appendChild(cmtListEl);
  } else {
    var cmtEmpty = document.createElement('div');
    cmtEmpty.style.cssText = 'color: color-mix(in oklch, var(--if-text-main) 56%, var(--if-bg-base)); font-size: 13px; padding: 6px 0;';
    cmtEmpty.textContent = 'No comments yet.';
    cmtCard.appendChild(cmtEmpty);
  }
  var nativeCommentForm = Array.from(exppContainer.querySelectorAll('form')).find(function (form) {
    return form.querySelector('textarea[name="message"]');
  });
  if (nativeCommentForm) {
    var nativeCommentError = nativeCommentForm.parentElement ? nativeCommentForm.parentElement.querySelector('font[color="red"], .error, .form-error') : null;
    nativeCommentForm.classList.add('pf-native-comment-form');
    var nativeCommentTextarea = nativeCommentForm.querySelector('textarea[name="message"]');
    var nativeCommentSubmit = nativeCommentForm.querySelector('input[type="submit"], button[type="submit"]');
    var nativeCaptchaReload = Array.from(nativeCommentForm.querySelectorAll('a')).find(function (link) {
      return /reload image/i.test(link.textContent || '');
    });
    if (nativeCommentTextarea) nativeCommentTextarea.classList.add('pf-native-comment-textarea');
    if (nativeCommentSubmit) nativeCommentSubmit.classList.add('pf-native-comment-submit');
    if (nativeCaptchaReload) nativeCaptchaReload.classList.add('pf-native-captcha-reload');
    cmtCard.appendChild(nativeCommentForm);
    if (nativeCommentError) {
      nativeCommentError.classList.add('pf-native-comment-error');
      cmtCard.appendChild(nativeCommentError);
    }
  }
  leftCol.appendChild(cmtCard);
  gridLayout.appendChild(leftCol);

  // RIGHT COLUMN
  var rightCol = document.createElement('div');
  rightCol.className = 'pf-profile-right-col';

  // Helper to build gallery/favorite preview cards
  function buildGalleryPreviewCard(title, data, iconSvg) {
    if (!data || !data.galleries || data.galleries.length === 0) return null;
    var card = document.createElement('div');
    card.className = 'pf-profile-card';
    card.innerHTML =
      '<div class="pf-profile-card-header"><div class="pf-profile-card-title">' +
      iconSvg +
      ' ' +
      title +
      (data.count ? ' (' + data.count + ')' : '') +
      (data.privacy ? ' <span class="pf-privacy-badge">' + data.privacy + '</span>' : '') +
      '</div><a href="' +
      data.seeAllHref +
      '" class="pf-profile-card-action">See All ' +
      title +
      ' →</a></div>';

    var gCardsWrap = document.createElement('div');
    gCardsWrap.className = 'pf-gallery-preview-cards';

    data.galleries.forEach(function (gal) {
      var gRow = document.createElement('div');
      gRow.className = 'pf-gallery-card-row';

      var gHdr = document.createElement('div');
      gHdr.className = 'pf-gallery-card-header';
      gHdr.innerHTML =
        '<a href="' +
        gal.href +
        '" class="pf-gallery-card-title">' +
        gal.title +
        '</a><div class="pf-gallery-card-meta">' +
        (gal.count ? '<span class="pf-gallery-count-badge">' + gal.count + ' Photos</span>' : '') +
        (gal.date ? '<span class="pf-gallery-date">' + gal.date + '</span>' : '') +
        '</div>';
      gRow.appendChild(gHdr);

      if (gal.thumbs && gal.thumbs.length > 0) {
        var tStrip = document.createElement('div');
        tStrip.className = 'pf-gallery-thumb-strip';
        gal.thumbs.slice(0, 5).forEach(function (th) {
          var tLink = document.createElement('a');
          tLink.className = 'pf-gallery-thumb-item';
          tLink.href = th.href;
          var upSrc = upgradeThumbUrl(th.src);
          tLink.innerHTML =
            '<img class="pf-gallery-thumb-img" src="' +
            upSrc +
            '" data-orig-src="' +
            th.src +
            '" loading="lazy" alt="" onerror="this.onerror=null; if(this.getAttribute(\'data-orig-src\')){ this.src = this.getAttribute(\'data-orig-src\'); } else { this.style.opacity=\'0.4\'; }">';
          tStrip.appendChild(tLink);
        });
        gRow.appendChild(tStrip);
      }
      gCardsWrap.appendChild(gRow);
    });
    card.appendChild(gCardsWrap);
    return card;
  }

  // Galleries Card
  var galleriesCard = buildGalleryPreviewCard(
    'Galleries',
    galleriesData,
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
  );
  if (galleriesCard) rightCol.appendChild(galleriesCard);

  // Favorites Card
  var favoritesCard = buildGalleryPreviewCard(
    'Favorites',
    favoritesData,
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  );
  if (favoritesCard) rightCol.appendChild(favoritesCard);

  // Clubs Card
  if (clubsData && clubsData.clubs && clubsData.clubs.length > 0) {
    var clubsCard = document.createElement('div');
    clubsCard.className = 'pf-profile-card';
    clubsCard.innerHTML =
      '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> Clubs (' +
      (clubsData.count || clubsData.clubs.length) +
      ')' +
      (clubsData.privacy ? ' <span class="pf-privacy-badge">' + clubsData.privacy + '</span>' : '') +
      '</div><a href="' +
      clubsData.seeAllHref +
      '" class="pf-profile-card-action">See All Clubs →</a></div>';

    var cGrid = document.createElement('div');
    cGrid.className = 'pf-clubs-grid';
    clubsData.clubs.slice(0, 12).forEach(function (cl) {
      var cCard = document.createElement('a');
      cCard.className = 'pf-club-card';
      cCard.href = cl.href;
      var upAvatar = upgradeThumbUrl(cl.avatar);
      cCard.innerHTML =
        '<img class="pf-club-avatar" src="' +
        upAvatar +
        '" data-orig-src="' +
        cl.avatar +
        '" alt="' +
        cl.name +
        "\" loading=\"lazy\" onerror=\"this.onerror=null; if(this.getAttribute('data-orig-src')){ this.src = this.getAttribute('data-orig-src'); }\"><div class=\"pf-club-name\">" +
        cl.name +
        '</div>';
      cGrid.appendChild(cCard);
    });
    clubsCard.appendChild(cGrid);
    rightCol.appendChild(clubsCard);
  }

  // Fanbase Card
  if (fanbaseData) {
    var fansCard = document.createElement('div');
    fansCard.className = 'pf-profile-card';
    fansCard.innerHTML =
      '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> Fanbase ' +
      (fanbaseData.count ? '(' + fanbaseData.count + ')' : '') +
      (fanbaseData.privacy ? ' <span class="pf-privacy-badge">' + fanbaseData.privacy + '</span>' : '') +
      '</div><a href="' +
      fanbaseData.seeAllHref +
      '" class="pf-profile-card-action">See All Fans →</a></div>';

    var fGrid = document.createElement('div');
    fGrid.className = 'pf-fanbase-grid';

    function renderFanList(list) {
      fGrid.innerHTML = '';
      list.slice(0, 18).forEach(function (fn) {
        var fCard = document.createElement('a');
        fCard.className = 'pf-fan-card';
        fCard.href = fn.href;
        var upAvatar = upgradeThumbUrl(fn.avatar);
        fCard.innerHTML =
          '<img class="pf-fan-avatar" src="' +
          upAvatar +
          '" data-orig-src="' +
          fn.avatar +
          '" alt="' +
          fn.name +
          "\" loading=\"lazy\" onerror=\"this.onerror=null; if(this.getAttribute('data-orig-src')){ this.src = this.getAttribute('data-orig-src'); }\"><div class=\"pf-fan-name\">" +
          fn.name +
          '</div>';
        fGrid.appendChild(fCard);
      });
    }

    var fanRefreshButton = document.createElement('button');
    fanRefreshButton.type = 'button';
    fanRefreshButton.className = 'pf-profile-card-action pf-profile-card-refresh';
    fanRefreshButton.textContent = 'Refresh';
    var fanHeader = fansCard.querySelector('.pf-profile-card-header');
    if (fanHeader) fanHeader.insertBefore(fanRefreshButton, fanHeader.querySelector('.pf-profile-card-action'));

    if (fanbaseData.fans && fanbaseData.fans.length > 0) {
      renderFanList(fanbaseData.fans);
      fansCard.appendChild(fGrid);
    } else {
      var fLoadingOrEmpty = document.createElement('div');
      fLoadingOrEmpty.className = 'pf-fanbase-status-msg';
      fLoadingOrEmpty.style.cssText = 'width: 100%; padding: 6px 0; text-align: center;';
      var fLoaderBar = document.createElement('div');
      fLoaderBar.className = 'pf-loader-bar-inline';
      fLoadingOrEmpty.appendChild(fLoaderBar);
      fansCard.appendChild(fLoadingOrEmpty);
      fansCard.appendChild(fGrid);
      var topBarFans = document.querySelector('.pf-loader-skeleton');
      if (topBarFans) {
        topBarFans.classList.add('active');
        topBarFans.classList.add('visible');
      }

      function hideFanbaseTopBar() {
        var tb = document.querySelector('.pf-loader-skeleton');
        if (tb) {
          tb.classList.remove('active');
          tb.classList.remove('visible');
        }
      }

      // Asynchronous fetch
      if (username && username !== 'User') {
        fetch('/ajax_profile.php?action=subscribers&user=' + encodeURIComponent(username))
          .then(function (res) {
            return res.json();
          })
          .then(function (subItems) {
            if (Array.isArray(subItems) && subItems.length > 0) {
              var dynamicFans = [];
              var tempDiv = document.createElement('div');
              subItems.forEach(function (htmlStr) {
                tempDiv.innerHTML = htmlStr;
                var fObj = parseFanBox(tempDiv);
                if (
                  fObj &&
                  !dynamicFans.some(function (x) {
                    return x.name === fObj.name;
                  })
                ) {
                  dynamicFans.push(fObj);
                }
              });
              if (dynamicFans.length > 0) {
                hideFanbaseTopBar();
                if (fLoadingOrEmpty.parentNode) fLoadingOrEmpty.parentNode.removeChild(fLoadingOrEmpty);
                renderFanList(dynamicFans);
              } else {
                hideFanbaseTopBar();
                fLoadingOrEmpty.textContent = 'No fans listed.';
              }
            } else {
              hideFanbaseTopBar();
              fLoadingOrEmpty.textContent = 'No fans listed.';
            }
          })
          .catch(function () {
            hideFanbaseTopBar();
            fLoadingOrEmpty.textContent = 'No fanbase entries found.';
          });
      } else {
        hideFanbaseTopBar();
        fLoadingOrEmpty.textContent = 'No fanbase entries found.';
      }
    }
    fanRefreshButton.addEventListener('click', function () {
      if (!username || username === 'User') return;
      fanRefreshButton.disabled = true;
      fanRefreshButton.textContent = 'Refreshing…';
      fetch('/ajax_profile.php?action=subscribers&user=' + encodeURIComponent(username))
        .then(function (res) { return res.json(); })
        .then(function (subItems) {
          var refreshedFans = [];
          var tempDiv = document.createElement('div');
          (Array.isArray(subItems) ? subItems : []).forEach(function (htmlStr) {
            tempDiv.innerHTML = htmlStr;
            var fan = parseFanBox(tempDiv);
            if (fan && !refreshedFans.some(function (item) { return item.name === fan.name; })) refreshedFans.push(fan);
          });
          if (refreshedFans.length > 0) renderFanList(refreshedFans);
        })
        .catch(function () { showToast('Could not refresh Fanbase right now.'); })
        .finally(function () {
          fanRefreshButton.disabled = false;
          fanRefreshButton.textContent = 'Refresh';
        });
    });
    rightCol.appendChild(fansCard);
  }

  // People I'm Following Card (Self Profile Only)
  if (isSelfProfile || followingData) {
    var folCard = document.createElement('div');
    folCard.className = 'pf-profile-card';
    folCard.innerHTML =
      '<div class="pf-profile-card-header"><div class="pf-profile-card-title"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> People I\'m Following ' +
      (followingData && followingData.count ? '(' + followingData.count + ')' : '') +
      (followingData && followingData.privacy ? ' <span class="pf-privacy-badge">' + followingData.privacy + '</span>' : '') +
      '</div><a href="' +
      (followingData ? followingData.seeAllHref : 'https://www.imagefap.com/myfanlist.php') +
      '" class="pf-profile-card-action">See All Following →</a></div>';

    var folGrid = document.createElement('div');
    folGrid.className = 'pf-following-grid';

    function renderFollowingList(list) {
      folGrid.innerHTML = '';
      list.slice(0, 18).forEach(function (fn) {
        var fCard = document.createElement('a');
        fCard.className = 'pf-following-card';
        fCard.href = fn.href;
        var upAvatar = upgradeThumbUrl(fn.avatar);
        fCard.innerHTML =
          '<img class="pf-following-avatar" src="' +
          upAvatar +
          '" data-orig-src="' +
          fn.avatar +
          '" alt="' +
          fn.name +
          "\" loading=\"lazy\" onerror=\"this.onerror=null; if(this.getAttribute('data-orig-src')){ this.src = this.getAttribute('data-orig-src'); }\"><div class=\"pf-following-name\">" +
          fn.name +
          '</div>' +
          (fn.gender || fn.country ?
            '<div class="pf-following-meta">' +
            (fn.gender || '') +
            (fn.gender && fn.country ? ' • ' : '') +
            (fn.country || '') +
            '</div>'
          : '');
        folGrid.appendChild(fCard);
      });
    }

    var followingRefreshButton = document.createElement('button');
    followingRefreshButton.type = 'button';
    followingRefreshButton.className = 'pf-profile-card-action pf-profile-card-refresh';
    followingRefreshButton.textContent = 'Refresh';
    var followingHeader = folCard.querySelector('.pf-profile-card-header');
    if (followingHeader) followingHeader.insertBefore(followingRefreshButton, followingHeader.querySelector('.pf-profile-card-action'));

    if (followingData && followingData.following && followingData.following.length > 0) {
      renderFollowingList(followingData.following);
      folCard.appendChild(folGrid);
    } else {
      var folLoadingOrEmpty = document.createElement('div');
      folLoadingOrEmpty.className = 'pf-fanbase-status-msg';
      folLoadingOrEmpty.style.cssText = 'width: 100%; padding: 6px 0; text-align: center;';
      var folLoaderBar = document.createElement('div');
      folLoaderBar.className = 'pf-loader-bar-inline';
      folLoadingOrEmpty.appendChild(folLoaderBar);
      folCard.appendChild(folLoadingOrEmpty);
      folCard.appendChild(folGrid);
      var topBarFollow = document.querySelector('.pf-loader-skeleton');
      if (topBarFollow) {
        topBarFollow.classList.add('active');
        topBarFollow.classList.add('visible');
      }

      function hideFollowTopBar() {
        var tb = document.querySelector('.pf-loader-skeleton');
        if (tb) {
          tb.classList.remove('active');
          tb.classList.remove('visible');
        }
      }

      if (username && username !== 'User') {
        fetch('/ajax_profile.php?action=fanlist&user=' + encodeURIComponent(username))
          .then(function (res) {
            return res.json();
          })
          .then(function (data) {
            if (data && data.items && Array.isArray(data.items) && data.items.length > 0) {
              var dynamicFollowing = [];
              var tempDiv = document.createElement('div');
              data.items.forEach(function (htmlStr) {
                tempDiv.innerHTML = htmlStr;
                var fObj = parseFanBox(tempDiv);
                if (
                  fObj &&
                  !dynamicFollowing.some(function (x) {
                    return x.name === fObj.name;
                  })
                ) {
                  var sexDiv = tempDiv.querySelector('.iconSex');
                  var countryDiv = tempDiv.querySelector('.iconCountry');
                  var sexClass = sexDiv ? (sexDiv.className.match(/sex[MWC]/i) || [''])[0] : '';
                  var countryStyle = countryDiv ? countryDiv.getAttribute('style') || '' : '';
                  var cMatch = countryStyle.match(/country\/([A-Z]{2})\.gif/i);
                  fObj.gender =
                    sexClass === 'sexM' ? 'Male'
                    : sexClass === 'sexW' ? 'Female'
                    : sexClass === 'sexC' ? 'Couple'
                    : '';
                  fObj.country = cMatch ? cMatch[1] : '';
                  dynamicFollowing.push(fObj);
                }
              });
              if (dynamicFollowing.length > 0) {
                hideFollowTopBar();
                if (folLoadingOrEmpty.parentNode) folLoadingOrEmpty.parentNode.removeChild(folLoadingOrEmpty);
                renderFollowingList(dynamicFollowing);
              } else {
                hideFollowTopBar();
                folLoadingOrEmpty.textContent = 'Not following anyone yet.';
              }
            } else {
              hideFollowTopBar();
              folLoadingOrEmpty.textContent = 'Not following anyone yet.';
            }
          })
          .catch(function () {
            hideFollowTopBar();
            folLoadingOrEmpty.textContent = 'Not following anyone yet.';
          });
      } else {
        hideFollowTopBar();
        folLoadingOrEmpty.textContent = 'Not following anyone yet.';
      }
    }
    followingRefreshButton.addEventListener('click', function () {
      if (!username || username === 'User') return;
      followingRefreshButton.disabled = true;
      followingRefreshButton.textContent = 'Refreshing…';
      fetch('/ajax_profile.php?action=fanlist&user=' + encodeURIComponent(username))
        .then(function (res) { return res.json(); })
        .then(function (data) {
          var refreshedFollowing = [];
          var tempDiv = document.createElement('div');
          var items = data && Array.isArray(data.items) ? data.items : [];
          items.forEach(function (htmlStr) {
            tempDiv.innerHTML = htmlStr;
            var follow = parseFanBox(tempDiv);
            if (!follow || refreshedFollowing.some(function (item) { return item.name === follow.name; })) return;
            var sexDiv = tempDiv.querySelector('.iconSex');
            var countryDiv = tempDiv.querySelector('.iconCountry');
            var sexClass = sexDiv ? (sexDiv.className.match(/sex[MWC]/i) || [''])[0] : '';
            var countryStyle = countryDiv ? countryDiv.getAttribute('style') || '' : '';
            var countryMatch = countryStyle.match(/country\/([A-Z]{2})\.gif/i);
            follow.gender = sexClass === 'sexM' ? 'Male' : sexClass === 'sexW' ? 'Female' : sexClass === 'sexC' ? 'Couple' : '';
            follow.country = countryMatch ? countryMatch[1] : '';
            refreshedFollowing.push(follow);
          });
          if (refreshedFollowing.length > 0) renderFollowingList(refreshedFollowing);
        })
        .catch(function () { showToast('Could not refresh Following right now.'); })
        .finally(function () {
          followingRefreshButton.disabled = false;
          followingRefreshButton.textContent = 'Refresh';
        });
    });
    rightCol.appendChild(folCard);
  }

  gridLayout.appendChild(rightCol);
  dashboard.appendChild(gridLayout);

  // Cleanly replace legacy layout inside #main or parent
  var mainDiv = document.querySelector('#main') || exppContainer.parentElement;
  if (mainDiv) {
    Array.from(mainDiv.children).forEach(function (child) {
      if (!child.classList.contains('pf-profile-dashboard')) {
        child.style.display = 'none';
      }
    });
    var centerEl = mainDiv.querySelector('center');
    if (centerEl) {
      Array.from(centerEl.children).forEach(function (child) {
        if (!child.classList.contains('pf-profile-dashboard')) {
          child.style.display = 'none';
        }
      });
    }
    mainDiv.prepend(dashboard);
  } else if (exppContainer.parentElement) {
    exppContainer.parentElement.replaceChild(dashboard, exppContainer);
  }
}

function buildProfileSubnav(activeTabOverride) {
  var blkHeader = document.querySelector('div.blk_header');
  var blkHeaderHdr = document.querySelector('div.blk_header_hdr');

  // Guard against duplicate creation
  var existingNav = document.querySelector('.pf-profile-nav-row[data-pf-nav-built="true"]');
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

  // 2. Build .pf-profile-nav-row component
  var subnavRow = document.createElement('div');
  subnavRow.className = 'pf-profile-nav-row';
  subnavRow.setAttribute('data-pf-nav-built', 'true');

  subnavLinks.forEach(function (nav) {
    var a = document.createElement('a');
    a.className = 'pf-profile-nav-btn pf-profile-nav-tab' + (nav.isActive ? ' pf-nav-active active' : '');
    a.href = nav.href;
    a.textContent = nav.text;
    subnavRow.appendChild(a);
  });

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
