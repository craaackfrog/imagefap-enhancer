/* =========================================================
   #46 ⚠️ UNDER CONSTRUCTION — minimal placeholder design only
   URL: https://www.imagefap.com/clubs/forum.php?cid={cid}
   ========================================================= */
// ===================== [CLUB DETAILS SUBPAGES (/clubs/*.php?cid=*)] =====================
function cleanClubDetailsDOM() {
  var path = window.location.pathname.toLowerCase();
  var isClubIndex = path.includes('/clubs/index.php') && new URLSearchParams(window.location.search).has('cid');
  if (!isClubIndex || document.querySelector('.pf-club-index-page')) return;

  var mainEl = document.getElementById('main') || document.body;
  var headerTable = Array.from(mainEl.querySelectorAll('table')).find(function (table) {
    return table.querySelector('img[src*="/img/clubs.gif"]') && /Theme:|Access:|Members:/i.test(table.textContent || '');
  });
  if (!headerTable) return;

  document.body.classList.add('pf-club-index-active');

  function plainTextWithBreaks(element) {
    if (!element) return '';
    return (element.innerHTML || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s*\n\s*/g, '\n')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
  }

  function fieldValue(source, label, nextLabels) {
    var labels = (nextLabels || []).map(function (entry) { return entry.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|');
    var pattern = new RegExp(label + '\\s*:\\s*([\\s\\S]*?)(?=\\n(?:' + labels + ')\\s*:|$)', 'i');
    var match = source.match(pattern);
    return match ? match[1].trim() : '';
  }

  var headerText = plainTextWithBreaks(headerTable);
  var headerIcon = headerTable.querySelector('img[src*="/img/clubs.gif"]');
  var title = headerIcon && headerIcon.parentElement ? headerIcon.parentElement.textContent.trim() : 'Club';
  title = title.replace(/^\s*/, '').trim();
  var headerImages = Array.from(headerTable.querySelectorAll('img')).filter(function (image) {
    return !(image.getAttribute('src') || '').includes('/img/clubs.gif');
  });
  var clubLogo = headerImages[0] ? headerImages[0].getAttribute('src') : '';
  var descriptionCell = Array.from(headerTable.querySelectorAll('td')).find(function (cell) {
    return cell.getAttribute('width') === '68%';
  });
  var description = plainTextWithBreaks(descriptionCell);
  var theme = fieldValue(headerText, 'Theme', ['Access', 'Categories', 'Doors opened', 'Members']);
  var access = fieldValue(headerText, 'Access', ['Categories', 'Doors opened', 'Members']);
  var categories = fieldValue(headerText, 'Categories', ['Doors opened', 'Members']);
  var opened = fieldValue(headerText, 'Doors opened', ['Members']);
  var members = fieldValue(headerText, 'Members', []);
  var joinLink = headerTable.querySelector('a[href*="/clubs/apply.php"]');
  var navLinks = Array.from(headerTable.querySelectorAll('a[href*="/clubs/"]')).filter(function (link) {
    return !link.getAttribute('href').includes('/clubs/apply.php');
  });

  var managerCell = Array.from(headerTable.querySelectorAll('td')).find(function (cell) {
    return /Club Manager/i.test(cell.textContent || '');
  });
  var managerImage = managerCell ? managerCell.querySelector('img') : null;
  var managerLink = managerCell ? managerCell.querySelector('a[href*="profile"]') : null;

  var newsTable = Array.from(mainEl.querySelectorAll('table')).find(function (table) {
    return /Club news/i.test(table.textContent || '') && table !== headerTable;
  });
  var latestTable = mainEl.querySelector('table.expp-container');
  var latestViewAll = latestTable ? latestTable.querySelector('a[href*="/clubs/gallery.php"]') : null;
  var nativeContent = [headerTable, newsTable, latestTable].filter(Boolean);

  var page = document.createElement('div');
  page.className = 'pf-club-index-page';

  var hero = document.createElement('section');
  hero.className = 'pf-club-index-hero';
  var logoLink = document.createElement('a');
  logoLink.className = 'pf-club-index-logo-link';
  logoLink.href = navLinks[0] ? (navLinks[0].getAttribute('href') || '#') : '#';
  var logoImage = document.createElement('img');
  logoImage.className = 'pf-club-index-logo';
  logoImage.src = clubLogo || ifFallBackImage;
  logoImage.alt = title;
  logoLink.appendChild(logoImage);
  hero.appendChild(logoLink);

  var heroMain = document.createElement('div');
  heroMain.className = 'pf-club-index-main';
  var titleEl = document.createElement('h1');
  titleEl.className = 'pf-club-index-title';
  titleEl.textContent = title;
  heroMain.appendChild(titleEl);
  var facts = document.createElement('div');
  facts.className = 'pf-club-index-facts';
  [
    { label: 'Theme', value: theme },
    { label: 'Access', value: access },
    { label: 'Categories', value: categories },
    { label: 'Opened', value: opened },
    { label: 'Members', value: members }
  ].forEach(function (fact) {
    if (!fact.value) return;
    var item = document.createElement('span');
    item.className = 'pf-club-index-fact';
    var label = document.createElement('strong');
    label.textContent = fact.label + ': ';
    item.appendChild(label);
    item.appendChild(document.createTextNode(fact.value));
    facts.appendChild(item);
  });
  heroMain.appendChild(facts);
  if (description) {
    var descriptionEl = document.createElement('p');
    descriptionEl.className = 'pf-club-index-description';
    descriptionEl.textContent = description;
    heroMain.appendChild(descriptionEl);
  }
  if (joinLink) {
    var join = document.createElement('a');
    join.className = 'pf-club-index-join';
    join.href = joinLink.getAttribute('href') || '#';
    join.textContent = (joinLink.textContent || 'Join this club').trim();
    heroMain.appendChild(join);
  }
  var nav = document.createElement('nav');
  nav.className = 'pf-club-index-nav';
  navLinks.forEach(function (sourceLink) {
    var link = document.createElement('a');
    link.href = sourceLink.getAttribute('href') || '#';
    link.textContent = (sourceLink.textContent || '').trim();
    if (/club index/i.test(link.textContent)) link.classList.add('is-active');
    nav.appendChild(link);
  });
  heroMain.appendChild(nav);
  hero.appendChild(heroMain);

  if (managerCell) {
    var manager = document.createElement('aside');
    manager.className = 'pf-club-index-manager';
    if (managerImage) {
      var managerImageEl = document.createElement('img');
      managerImageEl.src = managerImage.getAttribute('src') || '';
      managerImageEl.alt = 'Club Manager';
      manager.appendChild(managerImageEl);
    }
    var managerLabel = document.createElement('span');
    managerLabel.className = 'pf-club-index-manager-label';
    managerLabel.textContent = 'Club Manager';
    manager.appendChild(managerLabel);
    if (managerLink) {
      var managerName = document.createElement('a');
      managerName.href = managerLink.getAttribute('href') || '#';
      managerName.textContent = (managerLink.textContent || '').trim();
      manager.appendChild(managerName);
    }
    hero.appendChild(manager);
  }
  page.appendChild(hero);

  if (newsTable) {
    var newsText = plainTextWithBreaks(newsTable).replace(/^Club news\s*/i, '').trim();
    if (newsText) {
      var newsSection = document.createElement('section');
      newsSection.className = 'pf-club-index-section';
      newsSection.innerHTML = '<div class="pf-club-index-section-head">Club news</div>';
      var newsBody = document.createElement('div');
      newsBody.className = 'pf-club-index-news';
      newsBody.textContent = newsText;
      newsSection.appendChild(newsBody);
      page.appendChild(newsSection);
    }
  }

  if (latestTable) {
    var galleriesSection = document.createElement('section');
    galleriesSection.className = 'pf-club-index-section';
    var galleriesHead = document.createElement('div');
    galleriesHead.className = 'pf-club-index-section-head';
    galleriesHead.textContent = 'Latest Galleries added to the Club';
    if (latestViewAll) {
      var viewAll = document.createElement('a');
      viewAll.href = latestViewAll.getAttribute('href') || '#';
      viewAll.textContent = 'View all';
      galleriesHead.appendChild(viewAll);
    }
    galleriesSection.appendChild(galleriesHead);
    var galleryList = document.createElement('div');
    galleryList.className = 'pf-club-index-gallery-list';
    Array.from(latestTable.querySelectorAll('tr')).forEach(function (row) {
      var cells = Array.from(row.children).filter(function (cell) { return cell.tagName === 'TD'; });
      var galleryLink = cells[0] ? cells[0].querySelector('a[href*="gallery"]') : null;
      if (!galleryLink || cells.length < 4) return;
      var uploaderLink = cells[2].querySelector('a[href*="profile"]');
      var item = document.createElement('div');
      item.className = 'pf-club-index-gallery-row';
      var name = document.createElement('a');
      name.className = 'pf-club-index-gallery-title';
      name.href = galleryLink.getAttribute('href') || '#';
      name.textContent = (galleryLink.textContent || '').trim();
      item.appendChild(name);
      var count = document.createElement('span');
      count.className = 'pf-club-index-gallery-meta';
      count.textContent = (cells[1].textContent || '').trim() + ' images';
      item.appendChild(count);
      var uploader = document.createElement('a');
      uploader.className = 'pf-club-index-gallery-uploader';
      uploader.href = uploaderLink ? (uploaderLink.getAttribute('href') || '#') : '#';
      uploader.textContent = uploaderLink ? (uploaderLink.textContent || '').trim() : (cells[2].textContent || '').trim();
      item.appendChild(uploader);
      var added = document.createElement('span');
      added.className = 'pf-club-index-gallery-meta pf-club-index-gallery-date';
      added.textContent = (cells[3].textContent || '').trim();
      item.appendChild(added);
      galleryList.appendChild(item);

      // The native follow-up row carries each gallery's original mini-image links.
      // Club pages use /image.php?id=… for these thumbnails, so preserve those
      // source-backed anchors instead of manufacturing photo-page URLs.
      var nativePreviewRow = row.nextElementSibling;
      var previews = nativePreviewRow
        ? Array.from(nativePreviewRow.querySelectorAll('a[href*="/image.php?id="]')).map(function (imageLink) {
            var previewImage = imageLink.querySelector('img[src]');
            return previewImage
              ? {
                  href: imageLink.getAttribute('href') || '#',
                  src: previewImage.getAttribute('src') || '',
                  alt: previewImage.getAttribute('alt') || ''
                }
              : null;
          }).filter(Boolean)
        : [];
      if (previews.length > 0) {
        var previewStrip = document.createElement('div');
        previewStrip.className = 'pf-club-index-gallery-preview-strip';
        previews.forEach(function (preview) {
          var previewLink = document.createElement('a');
          previewLink.className = 'pf-club-index-gallery-preview-link';
          previewLink.href = preview.href;
          var previewImage = document.createElement('img');
          previewImage.className = 'pf-club-index-gallery-preview-image';
          previewImage.src = preview.src;
          previewImage.alt = preview.alt;
          previewImage.loading = 'lazy';
          previewLink.appendChild(previewImage);
          previewStrip.appendChild(previewLink);
        });
        galleryList.appendChild(previewStrip);
      }
    });
    if (galleryList.children.length > 0) {
      galleriesSection.appendChild(galleryList);
      page.appendChild(galleriesSection);
    }
  }

  headerTable.parentNode.insertBefore(page, headerTable);
  nativeContent.forEach(function (element) {
    element.setAttribute('data-pf-club-index-raw', 'true');
    element.style.setProperty('display', 'none', 'important');
  });
}

// ===================== [NICHE & MAIN PICTURE GALLERIES (/pics/*, gallery.php, search)] =====================
function formatRelativeDate(rawDateStr) {
  if (!rawDateStr) return '';
  var str = rawDateStr.trim();

  // 1. Time string (e.g., "00:03:13" or "02:15:00" or "14:22") -> elapsed time uploaded today
  var timeMatch = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (timeMatch) {
    var hours = parseInt(timeMatch[1], 10);
    var minutes = parseInt(timeMatch[2], 10);
    if (hours === 0) {
      if (minutes < 1) return 'Just now';
      return minutes === 1 ? '1 min ago' : minutes + ' mins ago';
    } else if (hours === 1) {
      return '1 hour ago';
    } else if (hours < 24) {
      return hours + ' hours ago';
    } else {
      var days = Math.floor(hours / 24);
      return days === 1 ? 'Yesterday' : days + ' days ago';
    }
  }

  // 2. ISO/Calendar date string (e.g., "2026-08-19")
  // The home page writes it as "August 19, 2026", the video list as "19 Aug, 2026".
  var named = /^(?:[a-z]+ \d{1,2}|\d{1,2} [a-z]+), \d{4}$/i.test(str) ? new Date(str.replace(',', '')) : null;
  if (named && !isNaN(named)) str = [named.getFullYear(), named.getMonth() + 1, named.getDate()].join('-');
  var dateMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (dateMatch) {
    var year = parseInt(dateMatch[1], 10);
    var month = parseInt(dateMatch[2], 10) - 1;
    var day = parseInt(dateMatch[3], 10);
    var targetDate = new Date(year, month, day);
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    var diffMs = today.getTime() - targetDate.getTime();
    var diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return diffDays + ' days ago';
    } else if (diffDays < 30) {
      var weeks = Math.floor(diffDays / 7);
      return weeks === 1 ? '1 week ago' : weeks + ' weeks ago';
    } else if (diffDays < 365) {
      var months = Math.floor(diffDays / 30);
      return months === 1 ? '1 month ago' : months + ' months ago';
    } else {
      var years = Math.floor(diffDays / 365);
      return years === 1 ? '1 year ago' : years + ' years ago';
    }
  }

  return str;
}

/* =========================================================
   #48 ⚠️ NEEDS WORK — some undesigned elements
   URL: https://www.imagefap.com/latest.php
   ========================================================= */
/* [OLD — to be removed after cleanup] */
// =========================================================
// 5S. MAIN COMMUNITY BLOG DIRECTORY (latest.php / mainblogpage.html / blog.php)
// =========================================================
function cleanBlogDirectoryDOM() {
  if (document.body.getAttribute('data-pf-blog-cleaned') === 'true') return;
  document.body.setAttribute('data-pf-blog-cleaned', 'true');
  document.body.classList.add('pf-blog-directory-active');

  var blogTable = document.querySelector(
    'table.expp-container:has(tr[id]), table:has(tr[id][bgcolor]), table:has(a[href*="blogcomments.php"])',
  );
  if (!blogTable) {
    var rawRows = document.querySelectorAll('tr[id]');
    if (rawRows.length > 0) {
      blogTable = rawRows[0].closest('table');
    }
  }

  // Scrape raw blog rows
  var blogRows = document.querySelectorAll('tr[id]');
  var blogEntries = [];

  blogRows.forEach(function (row) {
    var topicId = row.id || '';
    if (!topicId) return;

    var cells = row.querySelectorAll(':scope > td');
    if (cells.length < 3) return;

    // Cell 0: Title, Reads, Snippet
    var topicCell = cells[0];
    var titleLink =
      topicCell.querySelector('a.link3') ||
      topicCell.querySelector('a[href*="blogcomments.php"]') ||
      topicCell.querySelector('a');
    var title = titleLink ? titleLink.textContent.trim() : 'Untitled Blog';
    var topicUrl =
      titleLink ?
        titleLink.getAttribute('href') || '/blogcomments.php?topicid=' + topicId
      : '/blogcomments.php?topicid=' + topicId;

    var readMatch =
      topicCell.textContent.match(/Read\s*<b>?(\d+)<?b>?\s*times/i) ||
      topicCell.textContent.match(/Read\s*(\d+)\s*times/i);
    var readsCount = readMatch ? readMatch[1] : '0';

    var innerTd = topicCell.querySelector('table td[valign="top"]') || topicCell;
    var rawInnerHtml = innerTd.innerHTML || '';
    var splitParts = rawInnerHtml.split(/<br\s*\/?>\s*<br\s*\/?>/i);
    var rawSnippet = splitParts.length > 1 ? splitParts.slice(1).join(' ') : '';
    var tempDiv = document.createElement('div');
    tempDiv.innerHTML = rawSnippet;
    var snippet = tempDiv.textContent.replace(/\s+/g, ' ').trim();

    // Cell 1: Comments
    var commentsCell = cells[1];
    var commentsText = commentsCell ? commentsCell.textContent.trim() : '0';
    var commentsCount = parseInt(commentsText, 10) || 0;

    // Cell 2: Poster (Avatar, Name, Gender, Flag, Fans, PM)
    var posterCell = cells[2];
    var avatarContainer = posterCell.querySelector('.avatar') || posterCell;

    var userLink =
      avatarContainer.querySelector('a.gal_title') ||
      avatarContainer.querySelector('a[href*="/profile/"]') ||
      avatarContainer.querySelector('a');
    var authorName = userLink ? userLink.textContent.trim() : 'Anonymous';
    var authorUrl = userLink ? userLink.getAttribute('href') || '#' : '#';

    var avatarImg =
      avatarContainer.querySelector('a.link3 img') ||
      avatarContainer.querySelector('img[src*="/thumb/"]') ||
      avatarContainer.querySelector('img');
    var avatarSrc = avatarImg ? avatarImg.getAttribute('src') || '' : '';

    // Country Flag
    var countryFlagUrl = '';
    var countryDiv = avatarContainer.querySelector('.country');
    if (countryDiv) {
      var bg = countryDiv.style.background || countryDiv.style.backgroundImage || '';
      var bgMatch = bg.match(/url\(['"]?([^'"]+)['"]?\)/i);
      if (bgMatch) countryFlagUrl = bgMatch[1];
    }
    if (!countryFlagUrl) {
      var flagImg = avatarContainer.querySelector('img[src*="country"], img[src*="flag"], img[src*="flags"]');
      if (flagImg) countryFlagUrl = flagImg.getAttribute('src') || '';
    }

    // Gender indicator
    var genderEl = avatarContainer.querySelector('.sex, [class*="iconSex"]');
    var genderClass = '';
    var genderSymbol = '';
    var genderTitle = '';
    if (genderEl) {
      var gCls = genderEl.className || '';
      if (gCls.includes('sexW')) {
        genderClass = 'female';
        genderSymbol = '♀';
        genderTitle = 'Female';
      } else if (gCls.includes('sexM')) {
        genderClass = 'male';
        genderSymbol = '♂';
        genderTitle = 'Male';
      } else if (gCls.includes('sexC')) {
        genderClass = 'couple';
        genderSymbol = '⚥';
        genderTitle = 'Couple';
      } else if (gCls.includes('sexT')) {
        genderClass = 'trans';
        genderSymbol = '⚧';
        genderTitle = 'Trans';
      } else if (gCls.includes('sexS')) {
        genderClass = 'shemale';
        genderSymbol = '⚧';
        genderTitle = 'Shemale';
      }
    }

    // PM Link
    var pmLink = avatarContainer.querySelector('.sendmail a, a[href*="message.php"], a[href*="inbox.php"]');
    var pmUrl = pmLink ? pmLink.getAttribute('href') : '';
    if (!pmUrl && authorName && authorName !== 'Anonymous') {
      pmUrl = 'https://www.imagefap.com/inbox.php?action=compose&to=' + encodeURIComponent(authorName);
    }

    // Subscribers / Fan count
    var fansEl = avatarContainer.querySelector('.subscribers');
    var fansText = fansEl ? fansEl.textContent.trim() : '';
    if (!fansText) {
      var fansMatch =
        avatarContainer.textContent.match(/<([\d,]+\s*fans)>/i) ||
        avatarContainer.textContent.match(/([\d,]+\s*fans)/i);
      if (fansMatch) fansText = fansMatch[1];
    }
    fansText = fansText.replace(/[<>]/g, '').trim();

    // Cell 3: Date
    var dateCell = cells.length > 3 ? cells[3] : null;
    var dateText = dateCell ? dateCell.textContent.trim() : '';

    blogEntries.push({
      topicId: topicId,
      title: title,
      topicUrl: topicUrl,
      readsCount: readsCount,
      snippet: snippet,
      commentsCount: commentsCount,
      author: {
        name: authorName,
        url: authorUrl,
        avatar: avatarSrc,
        flag: countryFlagUrl,
        genderClass: genderClass,
        genderSymbol: genderSymbol,
        genderTitle: genderTitle,
        fans: fansText,
        pmUrl: pmUrl,
      },
      date: dateText,
    });
  });

  // Extract Pagination
  var pageItems = [];
  var paginationDivs = document.querySelectorAll(
    'div[style*="font-size: 16px"], div:has(a[href*="latest.php?page="]), div:has(a[href*="page="])',
  );
  var targetPagDiv = paginationDivs.length > 0 ? paginationDivs[paginationDivs.length - 1] : null;

  if (targetPagDiv) {
    var rawText = targetPagDiv.innerHTML;
    var tokens = rawText.split('|');
    tokens.forEach(function (tok) {
      var trimmed = tok.trim();
      if (!trimmed) return;
      var aTag = trimmed.match(/<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)<\/a>/i);
      var bTag = trimmed.match(/<b[^>]*>(.*?)<\/b>/i);

      if (aTag) {
        pageItems.push({
          href: aTag[1],
          text: aTag[2].replace(/::/g, '').trim(),
          isCurrent: false,
        });
      } else if (bTag) {
        pageItems.push({
          href: '#',
          text: bTag[1].trim(),
          isCurrent: true,
        });
      }
    });
  }

  // Construct Modern Option A Feed
  var container = document.createElement('div');
  container.className = 'pf-blog-feed-container';

  // Feed Header
  var feedHeader = document.createElement('div');
  feedHeader.className = 'pf-blog-feed-header';
  var headerTitle = document.createElement('h1');
  headerTitle.textContent = 'Latest Blog Entries';
  feedHeader.appendChild(headerTitle);
  var headerSubtitle = document.createElement('p');
  headerSubtitle.className = 'pf-blog-feed-subtitle';
  headerSubtitle.textContent = 'Recent posts from the ImageFap community';
  feedHeader.appendChild(headerSubtitle);
  container.appendChild(feedHeader);

  // Top Pagination
  if (pageItems.length > 0) {
    var topPNav = document.createElement('div');
    topPNav.className = 'pf-blog-pagination';
    pageItems.forEach(function (pi) {
      var pBtn = document.createElement('a');
      pBtn.href = pi.href;
      pBtn.className = 'pf-blog-page-btn' + (pi.isCurrent ? ' active' : '');
      pBtn.textContent = pi.text;
      topPNav.appendChild(pBtn);
    });
    container.appendChild(topPNav);
  }

  // Blog Cards (Left Avatar spanning both rows + Right Content Stack)
  blogEntries.forEach(function (entry) {
    var card = document.createElement('div');
    card.className = 'pf-blog-card';

    // Left: Avatar (Spans both rows)
    var avLink = document.createElement('a');
    avLink.href = entry.author.url || '#';
    avLink.className = 'pf-blog-avatar-link';
    avLink.title = entry.author.name || 'View Profile';
    if (entry.author.avatar) {
      var avImg = document.createElement('img');
      avImg.src = entry.author.avatar;
      avImg.className = 'pf-blog-avatar';
      avImg.alt = entry.author.name || '';
      avImg.onerror = function () {
        this.style.display = 'none';
      };
      avLink.appendChild(avImg);
    } else {
      var placeholder = document.createElement('div');
      placeholder.className = 'pf-blog-avatar-placeholder';
      placeholder.innerHTML =
        '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
      avLink.appendChild(placeholder);
    }
    card.appendChild(avLink);

    // Right: Content Stack (Author → Title → Excerpt → Footer)
    var cardMain = document.createElement('div');
    cardMain.className = 'pf-blog-card-main';

    // 1. Author strip: profile, gender, country, fans, and native message URL.
    var authorRow = document.createElement('div');
    authorRow.className = 'pf-blog-card-author-row';

    var authorGroup = document.createElement('div');
    authorGroup.className = 'pf-blog-author-inline';

    // Author Name
    var nameLink = document.createElement('a');
    nameLink.href = entry.author.url || '#';
    nameLink.className = 'pf-blog-author-name';
    nameLink.textContent = entry.author.name;
    authorGroup.appendChild(nameLink);

    // Gender
    if (entry.author.genderSymbol) {
      var gSpan = document.createElement('span');
      gSpan.className = 'pf-blog-gender-badge ' + (entry.author.genderClass || '');
      gSpan.title = entry.author.genderTitle || '';
      gSpan.textContent = entry.author.genderSymbol;
      authorGroup.appendChild(gSpan);
    }

    // Flag
    if (entry.author.flag) {
      var flagImg = document.createElement('img');
      flagImg.src = entry.author.flag;
      flagImg.alt = 'flag';
      flagImg.className = 'pf-blog-flag';
      authorGroup.appendChild(flagImg);
    }

    if (entry.author.fans) {
      var fansBadge = document.createElement('span');
      fansBadge.className = 'pf-blog-fans-badge';
      fansBadge.title = entry.author.fans;
      fansBadge.textContent = entry.author.fans;
      authorGroup.appendChild(fansBadge);
    }

    // Message Icon Button (placed directly with country flag and name)
    if (entry.author.pmUrl) {
      var msgBtn = document.createElement('a');
      msgBtn.href = entry.author.pmUrl;
      msgBtn.className = 'pf-blog-inline-msg-btn';
      msgBtn.title = 'Send Message to ' + (entry.author.name || 'author');
      msgBtn.innerHTML =
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>';
      authorGroup.appendChild(msgBtn);
    }

    authorRow.appendChild(authorGroup);
    cardMain.appendChild(authorRow);

    // 2. Blog title keeps its native blogcomments.php destination.
    var titleLink = document.createElement('a');
    titleLink.href = entry.topicUrl;
    titleLink.className = 'pf-blog-card-title';
    titleLink.textContent = entry.title;
    titleLink.title = entry.title;
    cardMain.appendChild(titleLink);

    // 3. Excerpt remains source text, clamped visually rather than scrollable.
    if (entry.snippet) {
      var excerptBox = document.createElement('div');
      excerptBox.className = 'pf-blog-card-excerpt';
      excerptBox.textContent = entry.snippet;
      cardMain.appendChild(excerptBox);
    }

    // 4. Footer: passive metadata and the native destination action.
    var footer = document.createElement('div');
    footer.className = 'pf-blog-card-footer-row';
    var metadata = document.createElement('div');
    metadata.className = 'pf-blog-card-metadata';

    if (entry.date) {
      var dateBadge = document.createElement('span');
      dateBadge.className = 'pf-blog-stat-pill';
      dateBadge.title = 'Posted on ' + entry.date;
      dateBadge.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> ${entry.date}`;
      metadata.appendChild(dateBadge);
    }

    var readPill = document.createElement('span');
    readPill.className = 'pf-blog-stat-pill';
    readPill.title = 'Read ' + entry.readsCount + ' times';
    readPill.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> ${entry.readsCount}`;
    metadata.appendChild(readPill);

    var commentsPill = document.createElement('span');
    commentsPill.className = 'pf-blog-stat-pill comments-pill';
    commentsPill.title = entry.commentsCount + ' Comments';
    commentsPill.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg> ${entry.commentsCount}`;
    metadata.appendChild(commentsPill);

    footer.appendChild(metadata);

    // Primary [ Read Blog ➔ ] action preserves the native blog URL.
    var readBtn = document.createElement('a');
    readBtn.href = entry.topicUrl;
    readBtn.className = 'pf-blog-read-btn';
    readBtn.innerHTML = `<span>Read Blog ➔</span>`;
    readBtn.title = 'Read Full Blog';
    footer.appendChild(readBtn);
    cardMain.appendChild(footer);

    card.appendChild(cardMain);
    container.appendChild(card);
  });

  // Bottom Pagination
  if (pageItems.length > 0) {
    var btmPNav = document.createElement('div');
    btmPNav.className = 'pf-blog-pagination';
    pageItems.forEach(function (pi) {
      var pBtn = document.createElement('a');
      pBtn.href = pi.href;
      pBtn.className = 'pf-blog-page-btn' + (pi.isCurrent ? ' active' : '');
      pBtn.textContent = pi.text;
      btmPNav.appendChild(pBtn);
    });
    container.appendChild(btmPNav);
  }

  // Mount container and hide legacy table
  var legacyH1 = document.querySelector('h1:has(+ table.expp-container), #main h1');
  if (blogTable && blogTable.parentNode) {
    blogTable.style.setProperty('display', 'none', 'important');
    if (legacyH1 && legacyH1 !== headerTitle) {
      legacyH1.style.setProperty('display', 'none', 'important');
    }
    targetPagDiv && targetPagDiv.style.setProperty('display', 'none', 'important');
    blogTable.parentNode.insertBefore(container, blogTable);
  } else {
    var mainEl = document.getElementById('main') || document.body;
    mainEl.appendChild(container);
  }
}

// =========================================================

/* =========================================================
   #49 JS: cleanSinglePhotoPageDOM() — #8 R1-R4
   URL: https://www.imagefap.com/photo/{photoID}/
   ========================================================= */
// ===================== [SINGLE PHOTO VIEWER CLEANER] =====================
