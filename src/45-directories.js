function cleanMembersDirectoryDOM() {
  var path = window.location.pathname.toLowerCase();
  var isProfilesPage =
    path.includes('members.php') ||
    path.includes('profiles.php') ||
    path.includes('community.php') ||
    path.includes('memberspage.html') ||
    path === '/members' ||
    path.endsWith('/members');
  if (!isProfilesPage) return;

  // Read URL Search Parameters for State Persistence
  var urlParams = new URLSearchParams(window.location.search);
  var stagedCountryId = urlParams.get('countryid') || '';
  var stagedCountryName = '';
  var isFansDescending = true;
  var gridElement = null;

  // Staged Hidden Input Reference for the Form
  var hiddenCountryInput = document.createElement('input');
  hiddenCountryInput.type = 'hidden';
  hiddenCountryInput.name = 'countryid';
  hiddenCountryInput.value = stagedCountryId;

  var hiddenSubmitInput = document.createElement('input');
  hiddenSubmitInput.type = 'hidden';
  hiddenSubmitInput.name = 'submit';
  hiddenSubmitInput.value = '1';

  var hiddenViewInput = document.createElement('input');
  hiddenViewInput.type = 'hidden';
  hiddenViewInput.name = 'view';
  hiddenViewInput.value = '0';

  // HUD Elements Map
  var hudCountry = null;
  var hudGender = null;
  var hudAvatar = null;
  var hudOrient = null;
  var hudVerified = null;
  var hudAbout = null;
  var hudSort = null;
  var hudSearch = null;

  function createHudItem(key, initialVal) {
    var item = document.createElement('div');
    item.className = 'pf-hud-item';
    var keySpan = document.createElement('span');
    keySpan.className = 'pf-hud-key';
    keySpan.textContent = key + ':';
    var valSpan = document.createElement('span');
    valSpan.className = 'pf-hud-val';
    valSpan.textContent = initialVal;
    item.appendChild(keySpan);
    item.appendChild(valSpan);
    return item;
  }

  function setHudItem(hudItem, val, isActive) {
    if (!hudItem) return;
    var valSpan = hudItem.querySelector('.pf-hud-val');
    if (valSpan) valSpan.textContent = val;
    if (isActive) {
      hudItem.classList.add('active');
    } else {
      hudItem.classList.remove('active');
    }
  }

  function updateHUD() {
    // 1. Country: Default None (Dull gray). Primed in pink only when a country is selected.
    var hasCountry = Boolean(stagedCountryId && stagedCountryId !== '0');
    if (hasCountry) {
      var cName = stagedCountryName;
      if (!cName && countrySelectClone) {
        var opt = countrySelectClone.querySelector('option[value="' + stagedCountryId + '"]');
        if (opt) cName = opt.textContent.replace(/\s*\(\d+\)/, '').trim();
      }
      setHudItem(hudCountry, cName || 'ID ' + stagedCountryId, true);
    } else {
      setHudItem(hudCountry, 'None', false);
    }

    // 2. Gender: Default All (Always primed in pink).
    var gText = 'All';
    if (genderClone && genderClone.selectedIndex >= 0) {
      gText = (genderClone.options[genderClone.selectedIndex] || {}).textContent || 'All';
    }
    setHudItem(hudGender, gText, true);

    // 3. Avatar: Default Off (Dull gray). Primed in pink only when toggled On.
    var isAvatarOn = Boolean(chkAvatarEl && chkAvatarEl.checked);
    setHudItem(hudAvatar, isAvatarOn ? 'On' : 'Off', isAvatarOn);

    // 4. Orientation: Default All (Always primed in pink).
    var oText = 'All';
    if (orientClone && orientClone.selectedIndex >= 0) {
      oText = (orientClone.options[orientClone.selectedIndex] || {}).textContent || 'All';
    }
    setHudItem(hudOrient, oText, true);

    // 5. Verified: Default Off (Dull gray). Primed in pink only when toggled On.
    var isVerifiedOn = Boolean(chkVerifiedEl && chkVerifiedEl.checked);
    setHudItem(hudVerified, isVerifiedOn ? 'On' : 'Off', isVerifiedOn);

    // 6. About Me: Default Off (Dull gray). Primed in pink only when toggled On.
    var isAboutOn = Boolean(chkAboutEl && chkAboutEl.checked);
    setHudItem(hudAbout, isAboutOn ? 'On' : 'Off', isAboutOn);

    // 7. Sort: Default High -> Low (Always primed in pink).
    setHudItem(hudSort, isFansDescending ? 'Fans (High → Low)' : 'Fans (Low → High)', true);

    // 8. Search: Show active search filters.
    var searchParts = [];
    if (searchInput && searchInput.value.trim()) searchParts.push(searchInput.value.trim());
    if (interestInput && interestInput.value.trim()) searchParts.push(interestInput.value.trim());
    if (townInput && townInput.value.trim()) searchParts.push(townInput.value.trim());
    var searchSummary = searchParts.length > 0 ? searchParts.join(', ') : 'None';
    setHudItem(hudSearch, searchSummary, searchParts.length > 0);
  }

  function sortGridCards(descending) {
    if (!gridElement) return;
    var cards = Array.from(gridElement.querySelectorAll('.pf-directory-member-card'));
    cards.sort(function (a, b) {
      var aFans = parseInt(a.dataset.fans || '0', 10);
      var bFans = parseInt(b.dataset.fans || '0', 10);
      return descending ? bFans - aFans : aFans - bFans;
    });
    cards.forEach(function (c) {
      gridElement.appendChild(c);
    });
  }

  // PARENT WRAPPER
  var profileWrapper = document.createElement('div');
  profileWrapper.className = 'pf-members-profile-wrapper';

  // 1. TOP COUNTRIES SECTION (Staged Country Selection)
  var countrySelect = document.querySelector('#main select#countryid, select#countryid');
  var topCountriesTable =
    countrySelect ?
      countrySelect.closest('table[cellpadding="3"]') ||
      countrySelect.closest('table[width="680"]') ||
      countrySelect.closest('table')
    : null;

  var countrySelectClone = null;
  var stripContainer = null;

  if (topCountriesTable && topCountriesTable.getAttribute('data-pf-cleaned') !== 'true') {
    topCountriesTable.setAttribute('data-pf-cleaned', 'true');
    var countryLinks = topCountriesTable.querySelectorAll('td[width="170"] a, td a[href*="countryid="]');

    stripContainer = document.createElement('div');
    stripContainer.className = 'pf-countries-strip-container';

    var stripLabel = document.createElement('span');
    stripLabel.className = 'pf-countries-strip-label';
    stripLabel.textContent = 'Top Countries:';
    stripContainer.appendChild(stripLabel);

    countryLinks.forEach(function (a) {
      var rawTxt = (a.textContent || '').trim();
      var match = rawTxt.match(/^(.*?)\s*\((\d+)\)$/);
      var name = match ? match[1].trim() : rawTxt;
      var count = match ? parseInt(match[2], 10) : 0;

      var cMatch = (a.href || '').match(/countryid=(\d+)/);
      var cId = cMatch ? cMatch[1] : '';

      var pill = document.createElement('a');
      pill.className = 'pf-country-pill';
      pill.href = '#';
      pill.setAttribute('data-country-id', cId);
      pill.setAttribute('data-country-name', name);

      if (stagedCountryId && cId === stagedCountryId) {
        pill.classList.add('active');
        stagedCountryName = name;
      }

      var nameSpan = document.createElement('span');
      nameSpan.textContent = name;
      pill.appendChild(nameSpan);

      if (count > 0) {
        var countSpan = document.createElement('span');
        countSpan.className = 'pf-country-pill-count';
        countSpan.textContent = formatCount(count);
        pill.appendChild(countSpan);
      }

      pill.addEventListener('click', function (e) {
        e.preventDefault();
        if (stagedCountryId === cId) {
          stagedCountryId = '';
          stagedCountryName = '';
        } else {
          stagedCountryId = cId;
          stagedCountryName = name;
        }
        hiddenCountryInput.value = stagedCountryId;
        if (countrySelectClone) {
          countrySelectClone.value = stagedCountryId || '0';
        }
        stripContainer.querySelectorAll('.pf-country-pill').forEach(function (p) {
          p.classList.toggle('active', p.getAttribute('data-country-id') === stagedCountryId);
        });
        updateHUD();
      });

      stripContainer.appendChild(pill);
    });

    if (countrySelect) {
      var dropdownWrap = document.createElement('div');
      dropdownWrap.className = 'pf-country-dropdown-wrap';

      countrySelectClone = countrySelect.cloneNode(true);
      countrySelectClone.className = 'pf-country-select';
      if (stagedCountryId) {
        countrySelectClone.value = stagedCountryId;
      }

      countrySelectClone.addEventListener('change', function () {
        stagedCountryId = countrySelectClone.value && countrySelectClone.value !== '0' ? countrySelectClone.value : '';
        var selectedOpt = countrySelectClone.options[countrySelectClone.selectedIndex];
        stagedCountryName = selectedOpt ? selectedOpt.textContent.replace(/\s*\(\d+\)/, '').trim() : '';
        hiddenCountryInput.value = stagedCountryId;
        if (stripContainer) {
          stripContainer.querySelectorAll('.pf-country-pill').forEach(function (p) {
            p.classList.toggle('active', p.getAttribute('data-country-id') === stagedCountryId);
          });
        }
        updateHUD();
      });

      dropdownWrap.appendChild(countrySelectClone);
      stripContainer.appendChild(dropdownWrap);
    }

    if (topCountriesTable.parentElement) {
      profileWrapper.appendChild(stripContainer);
      topCountriesTable.remove();
    }
  }

  // 2. SEARCH & FILTER COMMAND BAR & CONCEPT 1 STATUS HUD
  var genderSel = document.querySelector('#main select[name="gender"]');
  var searchFilterTable =
    genderSel ?
      genderSel.closest('table[width="680"]') || genderSel.closest('table')
    : document.querySelector('#main table:has(input[name="interest"])');

  var genderClone = null;
  var orientClone = null;
  var chkAvatarEl = null;
  var chkVerifiedEl = null;
  var chkAboutEl = null;

  if (searchFilterTable && searchFilterTable.getAttribute('data-pf-cleaned') !== 'true') {
    searchFilterTable.setAttribute('data-pf-cleaned', 'true');

    var formAction = 'https://www.imagefap.com/profiles.php';
    var origForm = searchFilterTable.closest('form') || searchFilterTable.querySelector('form');
    if (origForm && origForm.getAttribute('action')) {
      formAction = origForm.getAttribute('action');
    }

    var orientSel = searchFilterTable.querySelector('select[name="orientation"]');
    var sortSel = searchFilterTable.querySelector('select[name="sort"]');

    var chkAvatar = searchFilterTable.querySelector('input[name="avatar"]');
    var chkAbout = searchFilterTable.querySelector('input[name="aboutme"]');
    var chkVerified = searchFilterTable.querySelector('input[name="verified"]');

    var txtUser = searchFilterTable.querySelector('input[name="search"]');
    var txtInterest = searchFilterTable.querySelector('input[name="interest"]');
    var txtTown = searchFilterTable.querySelector('input[name="town"]');

    var commandForm = document.createElement('form');
    commandForm.action = formAction;
    commandForm.method = 'GET';
    commandForm.className = 'pf-members-command-container';

    // Append unified hidden inputs
    commandForm.appendChild(hiddenCountryInput);
    commandForm.appendChild(hiddenSubmitInput);
    commandForm.appendChild(hiddenViewInput);

    var commandBar = document.createElement('div');
    commandBar.className = 'pf-members-command-bar';

    // Search Inputs (3 separate fields: search, interest, town)
    var searchWrap = document.createElement('div');
    searchWrap.className = 'pf-members-search-wrap';

    var searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.name = 'search';
    searchInput.className = 'pf-members-search-input';
    searchInput.placeholder = 'Find user...';
    searchInput.value = urlParams.get('search') || (txtUser ? txtUser.value : '');
    searchInput.addEventListener('input', updateHUD);
    searchInput.setAttribute('autocomplete', 'off');
    searchWrap.appendChild(searchInput);

    var orSpan1 = document.createElement('span');
    orSpan1.className = 'pf-search-or';
    orSpan1.textContent = '— or —';
    searchWrap.appendChild(orSpan1);

    var interestInput = document.createElement('input');
    interestInput.type = 'text';
    interestInput.name = 'interest';
    interestInput.className = 'pf-members-search-input';
    interestInput.placeholder = 'Search interest...';
    interestInput.value = urlParams.get('interest') || (txtInterest ? txtInterest.value : '');
    interestInput.addEventListener('input', updateHUD);
    interestInput.setAttribute('autocomplete', 'off');
    searchWrap.appendChild(interestInput);

    var orSpan2 = document.createElement('span');
    orSpan2.className = 'pf-search-or';
    orSpan2.textContent = '— or —';
    searchWrap.appendChild(orSpan2);

    var townInput = document.createElement('input');
    townInput.type = 'text';
    townInput.name = 'town';
    townInput.className = 'pf-members-search-input';
    townInput.placeholder = 'Search city...';
    townInput.value = urlParams.get('town') || (txtTown ? txtTown.value : '');
    townInput.addEventListener('input', updateHUD);
    townInput.setAttribute('autocomplete', 'off');
    searchWrap.appendChild(townInput);

    var dotsEl = document.createElement('span');
    dotsEl.className = 'pf-search-dots';
    dotsEl.innerHTML = '<span></span><span></span><span></span>';
    var clearEl = document.createElement('button');
    clearEl.type = 'button';
    clearEl.className = 'pf-search-clear';
    clearEl.setAttribute('aria-label', 'Clear search');
    clearEl.innerHTML = '✕';
    clearEl.addEventListener('click', function () {
      searchInput.value = '';
      interestInput.value = '';
      townInput.value = '';
      searchInput.focus();
      updateHUD();
    });
    searchWrap.appendChild(dotsEl);
    searchWrap.appendChild(clearEl);
    commandBar.appendChild(searchWrap);

    // Mobile Filter Toggle — exposes the same existing drawer without changing form fields.
    var filterToggle = document.createElement('button');
    filterToggle.type = 'button';
    filterToggle.className = 'pf-members-filter-toggle';
    filterToggle.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/></svg> Filters';
    commandBar.appendChild(filterToggle);

    commandForm.appendChild(commandBar);

    // Filter Drawer — always visible on desktop and disclosure-controlled on narrow screens.
    var drawer = document.createElement('div');
    drawer.className = 'pf-members-filter-drawer';
    drawer.id = 'pf-members-filter-drawer';
    filterToggle.setAttribute('aria-controls', drawer.id);

    function syncMembersFilterDisclosure() {
      var isNarrow = window.matchMedia('(max-width: 760px)').matches;
      if (!isNarrow) {
        drawer.classList.remove('is-open');
        filterToggle.setAttribute('aria-expanded', 'true');
        return;
      }
      filterToggle.setAttribute('aria-expanded', drawer.classList.contains('is-open') ? 'true' : 'false');
    }

    filterToggle.addEventListener('click', function () {
      if (!window.matchMedia('(max-width: 760px)').matches) return;
      drawer.classList.toggle('is-open');
      filterToggle.setAttribute('aria-expanded', drawer.classList.contains('is-open') ? 'true' : 'false');
    });

    window.addEventListener('resize', syncMembersFilterDisclosure);
    syncMembersFilterDisclosure();

    var drawerLabel = document.createElement('span');
    drawerLabel.className = 'pf-drawer-label';
    drawerLabel.textContent = 'Filters:';
    drawer.appendChild(drawerLabel);

    // Orientation Dropdown (Guaranteed creation with fallback)
    if (orientSel) {
      orientClone = orientSel.cloneNode(true);
    } else {
      orientClone = document.createElement('select');
      orientClone.name = 'orientation';
      var oOpts = [
        { val: '0', text: 'All' },
        { val: '1', text: 'Straight' },
        { val: '2', text: 'Bisexual' },
        { val: '3', text: 'Gay/Lesbian' },
      ];
      oOpts.forEach(function (opt) {
        var oEl = document.createElement('option');
        oEl.value = opt.val;
        oEl.textContent = opt.text;
        orientClone.appendChild(oEl);
      });
    }
    orientClone.className = 'pf-members-select';
    if (urlParams.get('orientation')) {
      orientClone.value = urlParams.get('orientation');
    }
    orientClone.addEventListener('change', updateHUD);
    var oWrap = document.createElement('div');
    oWrap.className = 'pf-members-orientation-control';
    var oLabel = document.createElement('span');
    oLabel.textContent = 'Orientation:';
    oLabel.style.fontSize = '12px';
    oWrap.appendChild(oLabel);
    oWrap.appendChild(orientClone);
    drawer.appendChild(oWrap);

    // Avatar Checkbox
    var lblAvatar = document.createElement('label');
    lblAvatar.className = 'pf-filter-checkbox-label';
    chkAvatarEl = document.createElement('input');
    chkAvatarEl.type = 'checkbox';
    chkAvatarEl.name = 'avatar';
    chkAvatarEl.value = '1';
    chkAvatarEl.checked = urlParams.has('avatar') ? urlParams.get('avatar') === '1' : chkAvatar && chkAvatar.checked;
    chkAvatarEl.addEventListener('change', updateHUD);
    lblAvatar.appendChild(chkAvatarEl);
    lblAvatar.appendChild(document.createTextNode('Only with Avatar'));
    drawer.appendChild(lblAvatar);

    // Verified Checkbox
    var lblVerified = document.createElement('label');
    lblVerified.className = 'pf-filter-checkbox-label';
    chkVerifiedEl = document.createElement('input');
    chkVerifiedEl.type = 'checkbox';
    chkVerifiedEl.name = 'verified';
    chkVerifiedEl.value = '1';
    chkVerifiedEl.checked =
      urlParams.has('verified') ? urlParams.get('verified') === '1' : chkVerified && chkVerified.checked;
    chkVerifiedEl.addEventListener('change', updateHUD);
    lblVerified.appendChild(chkVerifiedEl);
    lblVerified.appendChild(document.createTextNode('Verified Only'));
    drawer.appendChild(lblVerified);

    // About Me Checkbox
    var lblAbout = document.createElement('label');
    lblAbout.className = 'pf-filter-checkbox-label';
    chkAboutEl = document.createElement('input');
    chkAboutEl.type = 'checkbox';
    chkAboutEl.name = 'aboutme';
    chkAboutEl.value = '1';
    chkAboutEl.checked = urlParams.has('aboutme') ? urlParams.get('aboutme') === '1' : chkAbout && chkAbout.checked;
    chkAboutEl.addEventListener('change', updateHUD);
    lblAbout.appendChild(chkAboutEl);
    lblAbout.appendChild(document.createTextNode('Has "About Me"'));
    drawer.appendChild(lblAbout);

    // Detailed View Checkbox
    var lblDetailed = document.createElement('label');
    lblDetailed.className = 'pf-filter-checkbox-label';
    var chkDetailedEl = document.createElement('input');
    chkDetailedEl.type = 'checkbox';
    chkDetailedEl.name = 'view';
    chkDetailedEl.value = '1';
    chkDetailedEl.checked = urlParams.has('view') ? urlParams.get('view') === '1' : false;
    lblDetailed.appendChild(chkDetailedEl);
    lblDetailed.appendChild(document.createTextNode('Detailed View'));
    drawer.appendChild(lblDetailed);

    // Sex/Gender Dropdown
    var sxWrap = document.createElement('div');
    sxWrap.className = 'pf-members-sx';
    var sxLabel = document.createElement('span');
    sxLabel.textContent = 'Sex:';
    sxLabel.style.fontSize = '12px';
    sxWrap.appendChild(sxLabel);
    if (genderSel) {
      genderClone = genderSel.cloneNode(true);
    } else {
      genderClone = document.createElement('select');
      genderClone.name = 'gender';
      var gOpts = [
        { val: '0', text: 'All' },
        { val: '1', text: 'Male' },
        { val: '2', text: 'Female' },
        { val: '3', text: 'TS/TV' },
        { val: '4', text: 'Couple' },
      ];
      gOpts.forEach(function (opt) {
        var oEl = document.createElement('option');
        oEl.value = opt.val;
        oEl.textContent = opt.text;
        genderClone.appendChild(oEl);
      });
    }
    genderClone.className = 'pf-members-select';
    if (urlParams.get('gender')) {
      genderClone.value = urlParams.get('gender');
    }
    genderClone.addEventListener('change', updateHUD);
    sxWrap.appendChild(genderClone);
    drawer.appendChild(sxWrap);

    // Fans Sort Button
    var fansSortBtn = document.createElement('button');
    fansSortBtn.type = 'button';
    fansSortBtn.className = 'pf-fans-sort-btn active';
    fansSortBtn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M19 12l-7 7-7-7"/></svg> Fans (High → Low)';
    fansSortBtn.addEventListener('click', function (e) {
      e.preventDefault();
      isFansDescending = !isFansDescending;
      if (isFansDescending) {
        fansSortBtn.innerHTML =
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M19 12l-7 7-7-7"/></svg> Fans (High → Low)';
        fansSortBtn.classList.add('active');
      } else {
        fansSortBtn.innerHTML =
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg> Fans (Low → High)';
        fansSortBtn.classList.remove('active');
      }
      sortGridCards(isFansDescending);
      updateHUD();
    });
    drawer.appendChild(fansSortBtn);

    // Submit Button
    var submitBtn = document.createElement('input');
    submitBtn.type = 'submit';
    submitBtn.value = 'Filter';
    submitBtn.className = 'pf-members-btn-submit';
    drawer.appendChild(submitBtn);

    commandForm.appendChild(drawer);

    // Concept 1: Live Filter Status HUD Ribbon
    var hudContainer = document.createElement('div');
    hudContainer.className = 'pf-filter-hud-container';

    var hudGroup = document.createElement('div');
    hudGroup.className = 'pf-hud-items-group';

    hudCountry = createHudItem('Country', 'None');
    hudGender = createHudItem('Gender', 'All');
    hudAvatar = createHudItem('Avatar', 'Off');
    hudOrient = createHudItem('Orientation', 'All');
    hudVerified = createHudItem('Verified', 'Off');
    hudAbout = createHudItem('About Me', 'Off');
    hudSort = createHudItem('Sort', 'Fans (High → Low)');
    hudSearch = createHudItem('Search', 'None');

    hudGroup.appendChild(hudCountry);
    hudGroup.appendChild(hudGender);
    hudGroup.appendChild(hudAvatar);
    hudGroup.appendChild(hudOrient);
    hudGroup.appendChild(hudVerified);
    hudGroup.appendChild(hudAbout);
    hudGroup.appendChild(hudSort);
    hudGroup.appendChild(hudSearch);
    hudContainer.appendChild(hudGroup);

    // Clear All Button
    var clearBtn = document.createElement('a');
    clearBtn.className = 'pf-hud-btn-clear';
    clearBtn.href = 'https://www.imagefap.com/profiles.php';
    clearBtn.innerHTML =
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg> Clear All';
    clearBtn.addEventListener('click', function (e) {
      e.preventDefault();
      window.location.href = 'https://www.imagefap.com/profiles.php';
    });
    hudContainer.appendChild(clearBtn);

    commandForm.appendChild(hudContainer);

    if (searchFilterTable.parentElement) {
      profileWrapper.appendChild(commandForm);
      searchFilterTable.remove();
    }

    // Initial HUD update
    updateHUD();
  }

  // 3. MEMBERS DIRECTORY GRID (Auto Fan-Descending Sorting)
  var firstAvatar = document.querySelector('#main .avatar') || document.querySelector('.avatar');
  var membersTable =
    firstAvatar ?
      firstAvatar.closest('table.expp-container') || firstAvatar.closest('table')
    : document.querySelector('#main table.expp-container') ||
      document.querySelector('#main table[cellspacing="10"]') ||
      document.querySelector('#main table:has(a[href*="profile"])');

  if (membersTable && membersTable.getAttribute('data-pf-cleaned') !== 'true') {
    membersTable.setAttribute('data-pf-cleaned', 'true');
    var avatarDivs = membersTable.querySelectorAll('.avatar');
    var memberCells = avatarDivs.length > 0 ? avatarDivs : membersTable.querySelectorAll('td');

    gridElement = document.createElement('div');
    gridElement.className = 'pf-members-directory-grid';

    var memberCardNodes = [];

    memberCells.forEach(function (cell) {
      var userLink =
        cell.querySelector('a.gal_title') ||
        cell.querySelector('a[href*="profile.php?user="]') ||
        cell.querySelector('a[href*="profile.php?uid="]') ||
        cell.querySelector('a[href*="/profile/"]') ||
        cell.querySelector('a[href*="profile.php"]') ||
        cell.querySelector('a[href*="/profile"]') ||
        (cell.tagName === 'A' ? cell : null);
      if (!userLink) return;
      var username = (userLink.textContent || '').trim();
      if (!username) return;
      var profileHref = userLink.getAttribute('href') || '#';

      var avatarImg =
        cell.querySelector('img:not(.uonline):not([src*="country"]):not([src*="pm.gif"])') ||
        cell.querySelector('img[src*="imagefap.com"], img.link3, img');
      var avatarSrc = avatarImg ? avatarImg.getAttribute('src') || '' : '';
      if (!avatarSrc || avatarSrc.includes('Image not found')) {
        avatarSrc = ifFallBackImage;
      }

      var isOnline =
        cell.querySelector('.uonline') ||
        (cell.innerHTML && cell.innerHTML.includes('is online!')) ||
        cell.querySelector('img[title*="online"]');

      var countryDiv = cell.querySelector('.iconCountry, .country, img[src*="/country/"]');
      var countryFlagUrl = '';
      if (countryDiv) {
        if (countryDiv.tagName === 'IMG' && countryDiv.src) {
          countryFlagUrl = countryDiv.src;
        } else {
          var styleBg = countryDiv.getAttribute('style') || '';
          var flagMatch = styleBg.match(/url\((.*?)\)/);
          if (flagMatch) countryFlagUrl = flagMatch[1].replace(/['"]/g, '');
        }
      }
      if (countryFlagUrl) {
        if (countryFlagUrl.startsWith('//')) {
          countryFlagUrl = 'https:' + countryFlagUrl;
        } else if (!countryFlagUrl.startsWith('http')) {
          countryFlagUrl = 'https://www.imagefap.com' + (countryFlagUrl.startsWith('/') ? '' : '/') + countryFlagUrl;
        }
      }

      var sexDiv = cell.querySelector('.iconSex, .sex');
      var sexType = '';
      if (sexDiv) {
        var sClass = sexDiv.className || '';
        if (sClass.includes('sexM')) sexType = 'M';
        else if (sClass.includes('sexW') || sClass.includes('sexF')) sexType = 'W';
        else if (sClass.includes('sexC')) sexType = 'C';
        else if (sClass.includes('sexT')) sexType = 'T';
      }

      var fansEl = cell.querySelector('.subscribers');
      var fansText = fansEl ? (fansEl.textContent || '').replace(/[<>]/g, '').trim() : '';
      var fansMatch = fansText.match(/([\d,]+)\s*fans/i);
      var fanCountNumber = 0;
      var fansFormatted = '0 Fans';
      if (fansMatch) {
        fanCountNumber = parseInt(fansMatch[1].replace(/,/g, ''), 10);
        fansFormatted = formatCount(fanCountNumber) + ' Fans';
      }

      var pmLink = cell.querySelector('.sendmail a, a[href*="message.php"], a[href*="mailbox.php"]');
      var pmHref = pmLink ? pmLink.getAttribute('href') || '' : '';

      var card = document.createElement('div');
      card.className = 'pf-directory-member-card';
      card.dataset.fans = fanCountNumber.toString();

      var mediaWrap = document.createElement('div');
      mediaWrap.className = 'pf-member-card-media';

      var linkAnchor = document.createElement('a');
      linkAnchor.href = profileHref;
      linkAnchor.style.display = 'block';
      linkAnchor.style.width = '100%';
      linkAnchor.style.height = '100%';

      var imgEl = document.createElement('img');
      imgEl.className = 'pf-member-avatar-img';
      imgEl.src = avatarSrc;
      imgEl.alt = username;
      imgEl.loading = 'lazy';
      linkAnchor.appendChild(imgEl);
      mediaWrap.appendChild(linkAnchor);

      // Frosted Glass Info Bar at the Bottom (Layout 1)
      var bottomInfo = document.createElement('div');
      bottomInfo.className = 'pf-member-bottom-info';

      // Row 1: Online Dot + Username + Country Flag Chip
      var headerRow = document.createElement('div');
      headerRow.className = 'pf-member-header-row';

      if (isOnline) {
        var onlineDot = document.createElement('span');
        onlineDot.className = 'pf-member-online-dot';
        onlineDot.title = username + ' is online!';
        headerRow.appendChild(onlineDot);
      } else {
        var onlineSpacer = document.createElement('span');
        onlineSpacer.className = 'pf-member-online-placeholder';
        headerRow.appendChild(onlineSpacer);
      }

      var nameLink = document.createElement('a');
      nameLink.className = 'pf-member-title-link';
      nameLink.href = profileHref;
      nameLink.textContent = username;
      nameLink.title = username;
      headerRow.appendChild(nameLink);

      if (countryFlagUrl) {
        var flagChip = document.createElement('span');
        flagChip.className = 'pf-member-flag-chip';
        flagChip.style.backgroundImage = 'url("' + countryFlagUrl + '")';
        flagChip.title = 'Country Flag';
        headerRow.appendChild(flagChip);
      }

      bottomInfo.appendChild(headerRow);

      // Row 2: Gender + Fans Badge + PM Button
      var metaRow = document.createElement('div');
      metaRow.className = 'pf-member-meta-row';

      var metaLeft = document.createElement('div');
      metaLeft.className = 'pf-member-meta-left';

      if (sexType === 'M') {
        var gSpan = document.createElement('span');
        gSpan.className = 'pf-member-gender pf-sex-m';
        gSpan.textContent = '♂ Male';
        metaLeft.appendChild(gSpan);
      } else if (sexType === 'W') {
        var gSpan = document.createElement('span');
        gSpan.className = 'pf-member-gender pf-sex-w';
        gSpan.textContent = '♀ Female';
        metaLeft.appendChild(gSpan);
      } else if (sexType === 'C') {
        var gSpan = document.createElement('span');
        gSpan.className = 'pf-member-gender pf-sex-c';
        gSpan.textContent = '👥 Couple';
        metaLeft.appendChild(gSpan);
      } else if (sexType === 'T') {
        var gSpan = document.createElement('span');
        gSpan.className = 'pf-member-gender pf-sex-t';
        gSpan.textContent = '⚧ TS/TV';
        metaLeft.appendChild(gSpan);
      }

      var fansSpan = document.createElement('span');
      fansSpan.className = 'pf-member-fans-badge';
      fansSpan.textContent = fansFormatted;
      metaLeft.appendChild(fansSpan);

      metaRow.appendChild(metaLeft);

      if (pmHref) {
        var pmBtn = document.createElement('a');
        pmBtn.className = 'pf-member-pm-btn';
        pmBtn.href = pmHref;
        pmBtn.title = 'Send PM to ' + username;
        pmBtn.innerHTML =
          '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>';
        metaRow.appendChild(pmBtn);
      }

      bottomInfo.appendChild(metaRow);
      mediaWrap.appendChild(bottomInfo);

      card.appendChild(mediaWrap);
      memberCardNodes.push(card);
    });

    // Auto-Sort Cards by Fans Descending (Highest to Lowest)
    memberCardNodes.sort(function (a, b) {
      return parseInt(b.dataset.fans || '0', 10) - parseInt(a.dataset.fans || '0', 10);
    });

    memberCardNodes.forEach(function (card) {
      gridElement.appendChild(card);
    });

    if (membersTable.parentElement) {
      profileWrapper.appendChild(gridElement);
      membersTable.remove();
    }
  }

  // 4. PAGINATION AREA
  var pageFont =
    document.querySelector('#main center font[face="verdana"]') ||
    document.querySelector('#main font[face="verdana"]:has(b)') ||
    document.querySelector('font[face="verdana"]:has(b)');
  if (pageFont && pageFont.getAttribute('data-pf-cleaned') !== 'true') {
    var rawText = pageFont.textContent || '';
    if (rawText.includes('|') && (pageFont.querySelector('a[href*="page="]') || pageFont.querySelector('b'))) {
      pageFont.setAttribute('data-pf-cleaned', 'true');
      var paginationWrap = document.createElement('div');
      paginationWrap.className = 'pagination_area pf-members-pagination-area';
      var pfPag = document.createElement('div');
      pfPag.className = 'pf-pagination pf-members-pagination';

      var pageElements = pageFont.querySelectorAll('b, a');
      pageElements.forEach(function (el) {
        if (el.tagName === 'B') {
          var bEl = document.createElement('b');
          bEl.textContent = el.textContent.trim();
          pfPag.appendChild(bEl);
        } else if (el.tagName === 'A') {
          var aEl = document.createElement('a');
          aEl.className = 'link3';
          aEl.href = el.getAttribute('href');
          var txt = el.textContent.trim().replace(/^::\s*|\s*::$/g, '');
          aEl.textContent = txt;
          pfPag.appendChild(aEl);
        }
      });

      paginationWrap.appendChild(pfPag);
      profileWrapper.appendChild(paginationWrap);
      pageFont.remove();
    }
  }

  // 5. MOUNT WRAPPER TO DOM
  if (profileWrapper.children.length > 0) {
    var targetMain = document.getElementById('main') || document.body;
    var centerEl = targetMain.querySelector('center');
    if (centerEl && centerEl.parentNode === targetMain) {
      targetMain.insertBefore(profileWrapper, centerEl);
      centerEl.style.setProperty('display', 'none', 'important');
    } else {
      targetMain.prepend(profileWrapper);
    }
  }
}

/* =========================================================
   #45 CSS: Section 5P (line 7844–8250)
   URL: https://www.imagefap.com/clubs.php
   ========================================================= */
// ===================== [CLUBS DIRECTORY (clubs.php / clubsPage.html)] =====================
function cleanClubsDirectoryDOM() {
  var path = window.location.pathname.toLowerCase();
  var isClubsCatalog =
    (path.includes('clubs.php') ||
      path.includes('clubspage.html') ||
      path.includes('testpagesnew') ||
      document.querySelector('select[name="filter_category"], form[action*="clubs.php"]') !== null) &&
    !path.includes('showclubs.php');
  if (!isClubsCatalog) return;
  if (document.querySelector('.pf-clubs-directory-list')) return;

  document.body.classList.add('pf-clubs-catalog-active');

  // Hide legacy immediate sidebar column if present
  var sideTable = document.querySelector('table[width="150"]:has(.changeCat), table[width="150"]');
  if (sideTable && sideTable.parentElement) {
    var directTd = sideTable.closest('td');
    if (directTd && !directTd.classList.contains('outer') && !directTd.classList.contains('mainouter')) {
      directTd.style.setProperty('display', 'none', 'important');
    }
  }

  // Locate the legacy clubs table / container
  var galleryList = document.querySelector('.gallerylist');
  var formEl = document.querySelector('form[name="form"]') || document.querySelector('form[action*="clubs.php"]');
  if (!galleryList && !formEl) return;

  var legacyContainer = formEl ? formEl.closest('table') || formEl : galleryList;
  if (legacyContainer) {
    legacyContainer.classList.add('pf-legacy-clubs-table');
  }

  // Parse URL search parameters for state
  var urlParams = new URLSearchParams(window.location.search);
  var currentSearch = urlParams.get('search') || '';
  var currentSort = urlParams.get('sort') || '';
  var currentPerPage = urlParams.get('perpage') || '25';
  var currentCat = urlParams.get('filter_category') || '0';
  var currentAvatar = urlParams.get('avatar') === '1';
  var currentNames = urlParams.get('names') !== '0';
  var currentThemes = urlParams.get('themes') !== '0';
  var currentDescriptions = urlParams.get('descriptions') !== '0';

  var DEFAULT_CLUB_LOGO = ifFallBackImage;

  // Extract categories options from original select if available
  var originalCatSelect = document.querySelector('select[name="filter_category"]');
  var catOptions = [];
  if (originalCatSelect) {
    originalCatSelect.querySelectorAll('option').forEach(function (opt) {
      catOptions.push({
        value: opt.value,
        text: opt.textContent.trim(),
        selected: opt.value === currentCat,
      });
    });
  }

  // Helper number formatter (e.g. 669992 -> 670K or formatted string)
  function formatStatNumber(val) {
    if (!val) return '0';
    var clean = val.replace(/,/g, '').trim();
    var num = parseInt(clean, 10);
    if (isNaN(num)) return val;
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    }
    return num.toLocaleString();
  }

  // Extract Club Rows
  var clubRows = document.querySelectorAll('.gallerylist tbody.expp-container tr, .gallerylist tr');
  var clubsData = [];

  clubRows.forEach(function (row) {
    if (row.classList.contains('head')) return;
    var cells = row.querySelectorAll('td');
    if (cells.length < 5) return;

    // Avatar & Link
    var imgEl = cells[0].querySelector('img');
    var rawAvatar = imgEl ? imgEl.getAttribute('src') : '';
    var avatarSrc = !rawAvatar || rawAvatar.includes('club_logo') ? DEFAULT_CLUB_LOGO : rawAvatar;
    var linkEl = cells[0].querySelector('a') || (cells[1] ? cells[1].querySelector('a') : null);
    var clubUrl = linkEl ? linkEl.getAttribute('href') : '#';

    // Title
    var titleEl = cells[1] ? cells[1].querySelector('a') : null;
    var clubTitle = titleEl ? titleEl.textContent.trim() : 'Club';

    // Description & Categories
    var descCell = cells[2];
    var descHtml = descCell ? descCell.innerHTML : '';
    var descText = descCell ? descCell.textContent.trim() : '';

    var categories = [];
    var catMatch = descHtml.match(/Categories:\s*<b>(.*?)<\/b>/i);
    if (catMatch && catMatch[1]) {
      categories = catMatch[1]
        .split(',')
        .map(function (c) {
          return c.trim();
        })
        .filter(Boolean);
    }
    if (categories.length === 0) {
      categories = ['General'];
    }

    var cleanDesc = descText.replace(/Categories:.*$/i, '').trim();
    if (!cleanDesc) cleanDesc = 'No description provided for this club.';

    // Stats
    var galleriesCount = cells[3] ? cells[3].textContent.trim() : '0';
    var membersCount = cells[4] ? cells[4].textContent.trim() : '0';
    var postsCount = cells[5] ? cells[5].textContent.trim() : '0';
    var createdDate = cells[6] ? cells[6].textContent.trim() : '';

    clubsData.push({
      avatar: avatarSrc,
      url: clubUrl,
      title: clubTitle,
      categories: categories,
      description: cleanDesc,
      galleries: galleriesCount,
      members: membersCount,
      posts: postsCount,
      created: createdDate,
    });
  });

  // Preserve ImageFap's exact sort URLs, including its current filter and order state.
  var nativeSortOptions = galleryList
    ? Array.from(galleryList.querySelectorAll('thead tr.head a[href*="sort="]')).map(function (link) {
        var href = link.getAttribute('href') || '#';
        var sortMatch = href.match(/[?&]sort=([^&]+)/i);
        return {
          key: sortMatch ? decodeURIComponent(sortMatch[1]) : '',
          label: (link.textContent || '').trim(),
          href: href,
        };
      })
    : [];

  // Extract Pagination Links
  var paginationContainer = document.querySelector(
    'font[color="black"] span, .gallerylist + font span, center > font span',
  );
  var pageItems = [];
  if (paginationContainer) {
    var pLinks = paginationContainer.querySelectorAll('a');
    var activeBold = paginationContainer.querySelector('b');
    var activePageNum = activeBold ? activeBold.textContent.trim() : '1';

    // Add current active page if not in links
    var hasActiveInList = false;
    pLinks.forEach(function (a) {
      var txt = a.textContent.trim().replace(/^::\s*|\s*::$/g, '');
      var href = a.getAttribute('href') || '#';
      if (txt === activePageNum) hasActiveInList = true;
      pageItems.push({
        text: txt,
        href: href,
        isCurrent: txt === activePageNum,
      });
    });
    if (!hasActiveInList && activePageNum) {
      pageItems.unshift({
        text: activePageNum,
        href: '#',
        isCurrent: true,
      });
    }
  }

  // Create Modern Directory Container
  var dirContainer = document.createElement('div');
  dirContainer.className = 'pf-clubs-directory-container';

  // 1. Header Banner
  var headerDiv = document.createElement('div');
  headerDiv.className = 'pf-clubs-directory-titlebar';
  var headerB = document.createElement('h1');
  headerB.textContent = 'Clubs';
  var clubCount = document.createElement('span');
  clubCount.className = 'pf-clubs-directory-count';
  clubCount.textContent = clubsData.length + ' clubs';
  headerDiv.appendChild(headerB);
  headerDiv.appendChild(clubCount);
  dirContainer.appendChild(headerDiv);

  // 2. Control HUD
  var hud = document.createElement('div');
  hud.className = 'pf-clubs-hud';

  // HUD Top Row (Search + Category + Per Page + Search Action)
  var hudTop = document.createElement('div');
  hudTop.className = 'pf-clubs-hud-top';

  var searchWrap = document.createElement('div');
  searchWrap.className = 'pf-clubs-search-wrap';

  var searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.className = 'pf-clubs-search-input';
  searchInput.placeholder = 'Search clubs by keyword...';
  searchInput.value = currentSearch;
  searchInput.setAttribute('autocomplete', 'off');

  var searchField = document.createElement('div');
  searchField.className = 'pf-search-field';
  searchField.appendChild(searchInput);

  var dotsEl = document.createElement('span');
  dotsEl.className = 'pf-search-dots';
  dotsEl.innerHTML = '<span></span><span></span><span></span>';
  var clearEl = document.createElement('button');
  clearEl.type = 'button';
  clearEl.className = 'pf-search-clear';
  clearEl.setAttribute('aria-label', 'Clear search');
  clearEl.innerHTML = '✕';
  clearEl.addEventListener('click', function () {
    searchInput.value = '';
    searchInput.focus();
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
  });
  searchField.appendChild(dotsEl);
  searchField.appendChild(clearEl);
  searchWrap.appendChild(searchField);

  var searchBtn = document.createElement('button');
  searchBtn.type = 'button';
  searchBtn.className = 'pf-clubs-search-btn';
  searchBtn.innerHTML =
    '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg> Search';

  searchWrap.appendChild(searchBtn);
  hudTop.appendChild(searchWrap);

  var filtersWrap = document.createElement('div');
  filtersWrap.className = 'pf-clubs-filters-wrap';

  // Category select
  var catSelect = null;
  if (catOptions.length > 0) {
    var catGroup = document.createElement('div');
    catGroup.className = 'pf-clubs-select-group';
    var catLabel = document.createElement('span');
    catLabel.className = 'pf-clubs-select-label';
    catLabel.textContent = 'Category:';
    catSelect = document.createElement('select');
    catSelect.className = 'pf-clubs-select';
    catOptions.forEach(function (opt) {
      var optionEl = document.createElement('option');
      optionEl.value = opt.value;
      optionEl.textContent = opt.text;
      if (opt.selected) optionEl.selected = true;
      catSelect.appendChild(optionEl);
    });
    catGroup.appendChild(catLabel);
    catGroup.appendChild(catSelect);
    filtersWrap.appendChild(catGroup);
  }

  // Results per page select
  var perPageGroup = document.createElement('div');
  perPageGroup.className = 'pf-clubs-select-group';
  var perPageLabel = document.createElement('span');
  perPageLabel.className = 'pf-clubs-select-label';
  perPageLabel.textContent = 'Per Page:';
  var perPageSelect = document.createElement('select');
  perPageSelect.className = 'pf-clubs-select';
  ['10', '25', '50', '100', '150'].forEach(function (num) {
    var opt = document.createElement('option');
    opt.value = num;
    opt.textContent = num;
    if (num === currentPerPage) opt.selected = true;
    perPageSelect.appendChild(opt);
  });
  perPageGroup.appendChild(perPageLabel);
  perPageGroup.appendChild(perPageSelect);
  filtersWrap.appendChild(perPageGroup);

  hudTop.appendChild(filtersWrap);
  hud.appendChild(hudTop);

  // HUD Bottom Row (Sort Tabs + Checkboxes)
  var hudBottom = document.createElement('div');
  hudBottom.className = 'pf-clubs-hud-bottom';

  var sortGroup = document.createElement('div');
  sortGroup.className = 'pf-clubs-sort-group';
  var sortLabel = document.createElement('span');
  sortLabel.className = 'pf-clubs-sort-label';
  sortLabel.textContent = 'Sort:';
  sortGroup.appendChild(sortLabel);

  var sortPills = document.createElement('div');
  sortPills.className = 'pf-clubs-sort-pills';

  function createCheckbox(name, labelText, isChecked) {
    var label = document.createElement('label');
    label.className = 'pf-clubs-checkbox-label';
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.name = name;
    cb.value = '1';
    cb.checked = isChecked;
    label.appendChild(cb);
    label.appendChild(document.createTextNode(' ' + labelText));
    return { label: label, input: cb };
  }

  var cbNames = createCheckbox('names', 'Names', currentNames);
  var cbThemes = createCheckbox('themes', 'Themes', currentThemes);
  var cbDesc = createCheckbox('descriptions', 'Descriptions', currentDescriptions);
  var cbAvatar = createCheckbox('avatar', 'With Logo', currentAvatar);

  function buildUrlWithParams(overrides) {
    var params = new URLSearchParams(window.location.search);
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    else params.delete('search');

    params.set('names', cbNames.input.checked ? '1' : '0');
    params.set('themes', cbThemes.input.checked ? '1' : '0');
    params.set('descriptions', cbDesc.input.checked ? '1' : '0');
    params.set('avatar', cbAvatar.input.checked ? '1' : '0');

    if (catSelect) params.set('filter_category', catSelect.value);
    params.set('perpage', perPageSelect.value);

    for (var k in overrides) {
      if (overrides[k] !== null && overrides[k] !== undefined) {
        params.set(k, overrides[k]);
      } else {
        params.delete(k);
      }
    }
    return '/clubs.php?' + params.toString();
  }

  var sortOptions = nativeSortOptions.length > 0
    ? nativeSortOptions
    : [
        { key: 'name', label: 'Club Name', href: buildUrlWithParams({ sort: 'name', page: '0' }) },
        { key: 'description', label: 'Description', href: buildUrlWithParams({ sort: 'description', page: '0' }) },
        { key: 'galleries', label: 'Galleries', href: buildUrlWithParams({ sort: 'galleries', page: '0' }) },
        { key: 'members', label: 'Members', href: buildUrlWithParams({ sort: 'members', page: '0' }) },
        { key: 'posts', label: 'Posts', href: buildUrlWithParams({ sort: 'posts', page: '0' }) },
        { key: 'created', label: 'Created', href: buildUrlWithParams({ sort: 'created', page: '0' }) },
      ];

  sortOptions.forEach(function (opt) {
    var pill = document.createElement('a');
    pill.className = 'pf-clubs-sort-pill' + (currentSort === opt.key ? ' active' : '');
    pill.href = opt.href;
    pill.textContent = opt.label;
    sortPills.appendChild(pill);
  });
  sortGroup.appendChild(sortPills);
  hudBottom.appendChild(sortGroup);

  var cbWrap = document.createElement('div');
  cbWrap.className = 'pf-clubs-checkboxes-wrap';
  cbWrap.appendChild(cbNames.label);
  cbWrap.appendChild(cbThemes.label);
  cbWrap.appendChild(cbDesc.label);
  cbWrap.appendChild(cbAvatar.label);
  hudBottom.appendChild(cbWrap);

  hud.appendChild(hudBottom);

  // Search & Filter event handlers
  function triggerNavigation() {
    window.location.href = buildUrlWithParams({ page: '0' });
  }

  searchBtn.addEventListener('click', triggerNavigation);
  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') triggerNavigation();
  });
  if (catSelect) {
    catSelect.addEventListener('change', triggerNavigation);
  }
  perPageSelect.addEventListener('change', triggerNavigation);

  // The directory uses a single full-width source-backed results column.
  var directoryLayout = document.createElement('div');
  directoryLayout.className = 'pf-clubs-directory-layout pf-clubs-directory-layout-no-sidebar';
  var directoryMain = document.createElement('section');
  directoryMain.className = 'pf-clubs-directory-main';
  directoryMain.appendChild(hud);
  directoryLayout.appendChild(directoryMain);
  dirContainer.appendChild(directoryLayout);

  // 3. Club Cards Grid
  var grid = document.createElement('div');
  grid.className = 'pf-clubs-directory-list';
  var listHeader = document.createElement('div');
  listHeader.className = 'pf-clubs-directory-list-header';
  ['Club', 'Members', 'Galleries', 'Created', 'Category', ''].forEach(function (label) {
    var headerCell = document.createElement('span');
    headerCell.textContent = label;
    listHeader.appendChild(headerCell);
  });
  grid.appendChild(listHeader);

  var galSvg =
    '<svg class="pf-club-stat-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>';
  var memSvg =
    '<svg class="pf-club-stat-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>';
  var postSvg =
    '<svg class="pf-club-stat-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
  var dateSvg =
    '<svg class="pf-club-stat-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';

  clubsData.forEach(function (club) {
    var card = document.createElement('article');
    card.className = 'pf-club-directory-row';

    var primary = document.createElement('div');
    primary.className = 'pf-club-directory-primary';
    var avLink = document.createElement('a');
    avLink.href = club.url;
    avLink.className = 'pf-club-directory-logo-link';
    var avImg = document.createElement('img');
    avImg.src = club.avatar;
    avImg.alt = club.title;
    avImg.className = 'pf-club-directory-logo';
    avImg.onerror = function () {
      this.src = DEFAULT_CLUB_LOGO;
    };
    avLink.appendChild(avImg);
    primary.appendChild(avLink);
    var bodyCol = document.createElement('div');
    bodyCol.className = 'pf-club-directory-copy';

    var titleA = document.createElement('a');
    titleA.href = club.url;
    titleA.className = 'pf-club-directory-name';
    titleA.title = club.title;
    titleA.textContent = club.title;
    bodyCol.appendChild(titleA);

    var descEl = document.createElement('div');
    descEl.className = 'pf-club-directory-description';
    descEl.title = club.description;
    descEl.textContent = club.description;
    bodyCol.appendChild(descEl);

    primary.appendChild(bodyCol);
    card.appendChild(primary);

    function createStat(value) {
      var stat = document.createElement('span');
      stat.className = 'pf-club-directory-stat';
      stat.textContent = formatStatNumber(value);
      return stat;
    }
    card.appendChild(createStat(club.members));
    card.appendChild(createStat(club.galleries));
    var created = document.createElement('span');
    created.className = 'pf-club-directory-date';
    created.textContent = club.created || '—';
    card.appendChild(created);
    var catRow = document.createElement('div');
    catRow.className = 'pf-club-directory-categories';
    club.categories.forEach(function (cat) {
      var cp = document.createElement('span');
      cp.className = 'pf-club-directory-category';
      cp.textContent = cat;
      catRow.appendChild(cp);
    });
    card.appendChild(catRow);
    var openButton = document.createElement('a');
    openButton.className = 'pf-club-directory-open-btn';
    openButton.href = club.url;
    openButton.innerHTML =
      '<span>Join now</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"></path><path d="m13 6 6 6-6 6"></path></svg>';
    card.appendChild(openButton);

    grid.appendChild(card);
  });

  directoryMain.appendChild(grid);

  // 4. Modern Pagination
  if (pageItems.length > 0) {
    var pagNav = document.createElement('div');
    pagNav.className = 'pf-clubs-pagination';

    pageItems.forEach(function (item) {
      var pBtn = document.createElement('a');
      pBtn.className = 'pf-clubs-page-btn' + (item.isCurrent ? ' active' : '');
      pBtn.href = item.href;
      pBtn.textContent = item.text;
      pagNav.appendChild(pBtn);
    });

    directoryMain.appendChild(pagNav);
  }

  // Insert into DOM
  if (legacyContainer && legacyContainer.parentNode) {
    legacyContainer.parentNode.insertBefore(dirContainer, legacyContainer);
    legacyContainer.style.setProperty('display', 'none', 'important');
  } else {
    var mainEl = document.querySelector('#main') || document.body;
    mainEl.appendChild(dirContainer);
  }
}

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
   #47 JS: cleanNichePicturesDOM() — Galleries R2-R5
   URL: https://www.imagefap.com/gallery.php
   ========================================================= */
function cleanNichePicturesDOM() {
  var path = window.location.pathname.toLowerCase();
  var isGalleryCatalog =
    path.includes('/pics/') ||
    path.includes('picture.niches.html') ||
    path.includes('gallery.html') ||
    path.includes('maingallerypage.html') ||
    path.includes('niche.php') ||
    (path.includes('gallery.php') && !window.location.search.includes('gid=')) ||
    window.location.search.includes('tagid=') ||
    window.location.search.includes('search=');
  if (!isGalleryCatalog) return;
  if (document.querySelector('.pf-niche-cards-feed')) return;

  var contentContainer = document.querySelector(
    '.gallerylist.expp-container, .gallerylist, form[name="form"], table[width="745"], table:has(a.gal_title), table:has(a[href*="gallery.php?gid="])',
  );
  if (!contentContainer) {
    contentContainer = document.getElementById('main') || document.body;
  }

  // 1. Extract Niche / Search Title
  var rawTitle = '';
  var h1 = document.querySelector('h1 font, h1');
  if (h1) {
    rawTitle = h1.textContent.trim();
  }

  // 2. Extract Search and Filters
  var searchVal = '';
  try {
    searchVal = (new URLSearchParams(window.location.search)).get('search') || '';
  } catch (e) {}
  if (!searchVal) {
    var searchInput =
      document.querySelector('input#search_val') ||
      document.querySelector('form[name="form"] input[name="search"]') ||
      document.querySelector('input[name="search"]:not([value=""])') ||
      document.querySelector('input[name="search"]');
    if (searchInput) searchVal = searchInput.value || '';
  }

  if (searchVal && searchVal.toLowerCase().startsWith('tag:')) {
    rawTitle = 'TAG: ' + searchVal.replace(/^tag:\s*/i, '').toUpperCase();
  } else if (!rawTitle || rawTitle.toLowerCase().includes('free porn pictures')) {
    if (searchVal) {
      rawTitle = 'SEARCH: ' + searchVal;
    } else if (window.location.search.includes('tagid=')) {
      rawTitle = 'TAG GALLERIES';
    } else {
      rawTitle = 'PICTURE GALLERIES';
    }
  }

  var genVal = '';
  var genInput = document.querySelector('input[name="gen"]');
  if (genInput) genVal = genInput.value || '';

  var sizeOptions = [];
  var currentSize = '';
  var sizeSelect = document.querySelector('select[name="filter_size"]');
  if (sizeSelect) {
    currentSize = sizeSelect.value || '';
    sizeSelect.querySelectorAll('option').forEach(function (opt) {
      sizeOptions.push({ value: opt.value, text: opt.textContent.trim(), selected: opt.value === currentSize });
    });
  }

  var dateOptions = [];
  var currentDate = '';
  var dateSelect = document.querySelector('select[name="filter_date"]');
  if (dateSelect) {
    currentDate = dateSelect.value || '';
    dateSelect.querySelectorAll('option').forEach(function (opt) {
      dateOptions.push({ value: opt.value, text: opt.textContent.trim(), selected: opt.value === currentDate });
    });
  }

  var perPageOptions = [];
  var currentPerPage = '25';
  var perPageSelect = document.querySelector('select[name="perpage"]');
  if (perPageSelect) {
    currentPerPage = perPageSelect.value || '25';
    perPageSelect.querySelectorAll('option').forEach(function (opt) {
      perPageOptions.push({ value: opt.value, text: opt.textContent.trim(), selected: opt.value === currentPerPage });
    });
  }

  // 3. Extract Category Facets ("Narrow selection") & Related Video Link
  var facets = [];
  var facetItems = document.querySelectorAll('ul#facets li');
  facetItems.forEach(function (item) {
    var links = Array.from(item.querySelectorAll('a'));
    var primaryLink = links[0];
    if (!primaryLink) return;
    var txt = primaryLink.textContent.replace(/\s+/g, ' ').trim();
    var href = primaryLink.getAttribute('href') || '';
    if (!txt || txt.length < 2 || txt.toLowerCase().includes('show more') || !href) return;
    var removeLink = links.slice(1).find(function (link) {
      return /^(?:x|×)$/i.test((link.textContent || '').trim());
    });
    if (!facets.some(function (f) { return f.text.toLowerCase() === txt.toLowerCase(); })) {
      facets.push({
        text: txt,
        href: href,
        isSelected: item.classList.contains('selected'),
        removeHref: removeLink ? (removeLink.getAttribute('href') || '') : ''
      });
    }
  });

  var videoUrl = '';
  var videoA = document.querySelector('a[href*="wankspider.com"], a[href*="moviefap.com"]');
  if (videoA) {
    videoUrl = videoA.getAttribute('href') || '';
  }

  // 4. Extract Sort Options (Strictly actual sort parameters, exclude niches & pagination)
  var sortLinks = [];
  var currentSortParam = '';
  try {
    currentSortParam = (new URLSearchParams(window.location.search)).get('sort') || '';
  } catch (e) {}
  var allSortA = (contentContainer || document).querySelectorAll('a[href*="sort="], a[href*="order="]');
  allSortA.forEach(function (a) {
    var href = a.getAttribute('href') || '';
    if (
      !href.includes('/pics/') &&
      !href.includes('?gen=') &&
      !href.includes('niche.php') &&
      !href.includes('category')
    ) {
      var txt = a.textContent.trim();
      // Never treat pagination numbers/prev-next as sort pills (fixes Quality sort leak into .pf-niche-hud-bottom)
      if (/^\d+$/.test(txt) || txt.includes('::') || /prev|next/i.test(txt)) return;
      if (href.includes('page=') && (/^\d+$/.test(txt) || txt.includes('::'))) return;
      if (a.closest && (a.closest('.pf-niche-pagination') || a.closest('.pagination_area'))) return;
      if (txt && txt.length < 25 && !txt.toLowerCase().includes('search')) {
        var linkSort = '';
        var sortMatch = href.match(/[?&]sort=([^&]+)/i);
        if (sortMatch) linkSort = sortMatch[1].toLowerCase();
        var isActive = false;
        if (currentSortParam) {
          isActive = (linkSort === currentSortParam.toLowerCase());
        } else {
          // If no sort param in URL, default is date or whichever link is bold in native DOM
          isActive = (linkSort === 'date' || a.querySelector('b') !== null || (a.parentNode && a.parentNode.tagName === 'B'));
        }
        sortLinks.push({ text: txt, href: href, isActive: isActive });
      }
    }
  });

  // 4. Extract Galleries (Strictly actual gallery links, excluding profile/avatar links)
  var galleries = [];
  var seenGids = new Set();
  var titleAnchors = Array.from(
    (contentContainer || document).querySelectorAll('a.gal_title, a[href*="gallery.php?gid="], a[href*="/gallery/"]'),
  ).filter(function (a) {
    var href = a.getAttribute('href') || '';
    if (
      href.includes('/profile/') ||
      href.includes('profile.php') ||
      href.includes('/user/') ||
      a.closest('.avatar') ||
      a.closest('div.avatar') ||
      a.closest('.pf-niche-pics-container') ||
      a.closest('.pf-gallery-hud')
    ) {
      return false;
    }
    var isGidLink = href.includes('gid=') || href.includes('/gallery/') || href.includes('/pictures/');
    var isGalTitleInHeader =
      a.classList.contains('gal_title') && !a.closest('td:has(.avatar)') && !a.closest('div.avatar');
    return isGidLink || isGalTitleInHeader;
  });

  titleAnchors.forEach(function (galTitleA) {
    var href = galTitleA.getAttribute('href') || '';
    var gidMatch = href.match(/gid=(\d+)/i) || href.match(/\/gallery\/(\d+)/i) || href.match(/\/pictures\/(\d+)/i);
    var gid = gidMatch ? gidMatch[1] : '';
    if (gid && seenGids.has(gid)) return;
    if (gid) seenGids.add(gid);

    var title = galTitleA.textContent.trim();
    if (!title || title.length > 200) return;

    var hRow = galTitleA.closest('tr');
    if (!hRow) return;

    var cells = Array.from(hRow.children).filter(function (c) {
      return c.tagName === 'TD' || c.tagName === 'TH';
    });
    var imgCount = '';
    var qualityText = '';
    var dateText = '';

    if (cells.length >= 2) {
      imgCount = cells[1].textContent.trim();
    }
    if (cells.length >= 3) {
      var qImg = cells[2].querySelector('img');
      qualityText = qImg ? qImg.getAttribute('alt') || 'High Quality' : cells[2].textContent.trim();
    }
    if (cells.length >= 4) {
      dateText = cells[3].textContent.trim();
    }

    if (imgCount && isNaN(parseInt(imgCount, 10))) imgCount = '';
    if (qualityText && qualityText.length > 20) qualityText = 'High Quality';
    if (dateText && dateText.length > 30) dateText = '';

    var galObj = {
      gid: gid,
      title: title,
      url: href || (gid ? '/gallery.php?gid=' + gid : '#'),
      imageCount: imgCount,
      quality: qualityText,
      date: dateText,
      thumbs: [],
      uploader: null,
    };

    // Find thumbnail row directly following this header row
    var nextRow = hRow.nextElementSibling;
    if (nextRow) {
      // 1. Extract Preview Thumbnails (querying specific thumbnail containers)
      var thumbLinks = nextRow.querySelectorAll(
        'td[width="148"] a[href*="/photo/"], td:not(:has(.avatar)):not(:has(a[href*="/profile/"])) a[href*="/photo/"]',
      );
      if (thumbLinks.length === 0) {
        thumbLinks = nextRow.querySelectorAll('a[href*="/photo/"]');
      }
      thumbLinks.forEach(function (a) {
        if (galObj.thumbs.length >= 4) return;
        var img = a.querySelector('img');
        if (!img) return;
        var src =
          img.getAttribute('data-original') ||
          img.getAttribute('data-src') ||
          img.getAttribute('data-pf-src') ||
          img.getAttribute('src') ||
          '';
        if (
          src &&
          !src.includes('flag') &&
          !src.includes('gender') &&
          !src.includes('email') &&
          !src.includes('arrow') &&
          !src.includes('online')
        ) {
          var upSrc = upgradeThumbUrl(src);
          galObj.thumbs.push({
            photoUrl: a.getAttribute('href') || '#',
            thumbSrc: upSrc,
            origSrc: src,
            alt: img.getAttribute('alt') || galObj.title,
          });
        }
      });

      // 2. Extract Uploader Details
      var avatarContainer = nextRow.querySelector(
        'div.avatar, td:has(a[href*="/profile/"]), td:has(a[href*="profile.php"]), td.avatar',
      );
      if (avatarContainer) {
        var uLink = avatarContainer.querySelector('a[href*="/profile/"], a[href*="profile.php"], a.gal_title');
        // Look specifically for avatar in a.link3 img, img[alt*="profile"], or img[src*="/thumb/"]
        var uImg = avatarContainer.querySelector(
          'a.link3 img, img[alt*="profile"], img[src*="/images/thumb/"], img[src*="/thumb/"]',
        );
        if (!uImg) {
          uImg = avatarContainer.querySelector(
            'img:not([src*="online"]):not([src*="pm"]):not([src*="flag"]):not([src*="country"]):not([src*="gender"]):not([src*="blank"])',
          );
        }

        var uAvatarSrc = uImg ? uImg.getAttribute('src') || '' : '';
        if (uAvatarSrc) uAvatarSrc = upgradeThumbUrl(uAvatarSrc);

        // Country flag (from style background or img)
        var countryEl = avatarContainer.querySelector('.country, [class*="iconCountry"], [style*="country"]');
        var countryFlagUrl = '';
        if (countryEl) {
          var bgMatch = (countryEl.getAttribute('style') || '').match(/url\(['"]?([^'")]+)['"]?\)/i);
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
          }
        }

        // Fans count
        var fansEl = avatarContainer.querySelector('.fans, [class*="fans"]');
        var fansCount = fansEl ? fansEl.textContent.trim() : '';

        // Message URL
        var pmLink = avatarContainer.querySelector('.sendmail a, a[href*="message.php"], a[href*="inbox.php"]');
        var pmUrl = pmLink ? pmLink.getAttribute('href') : '';
        if (!pmUrl && uLink && uLink.textContent.trim()) {
          pmUrl =
            'https://www.imagefap.com/inbox.php?action=compose&to=' + encodeURIComponent(uLink.textContent.trim());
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

        if (uLink && uLink.textContent.trim()) {
          galObj.uploader = {
            name: uLink.textContent.trim(),
            url: uLink.getAttribute('href') || '#',
            avatar: uImg ? uImg.getAttribute('src') || '' : '',
            flag: countryFlagUrl,
            genderClass: genderClass,
            genderSymbol: genderSymbol,
            genderTitle: genderTitle,
            pmUrl: pmUrl,
            fans: fansText,
          };
        }
      }

      // 3. Extract Gallery Description / Caption Note (if present)
      var descEl = nextRow.querySelector(
        'div[style*="#FCFFE0"], div[style*="background-color:#FCFFE0"], div[style*="background-color: #FCFFE0"]'
      );
      var descText = descEl ? descEl.textContent.trim() : '';
      if (descText) {
        galObj.description = descText;
      }
    }

    galleries.push(galObj);
  });

  // 5. Extract Pagination
  var pageItems = [];
  var paginationContainer = document.querySelector(
    'center[style*="font-size: 16px"] div, center > div[style*="text-align:center"]',
  );
  if (paginationContainer) {
    paginationContainer.childNodes.forEach(function (node) {
      if (node.nodeType === 3) {
        // text node
        var txt = node.textContent.replace(/\s+/g, ' ').replace(/^::\s*/, '').replace(/\s*::$/, '').trim();
        if (txt && txt !== '|' && !isNaN(txt)) {
          pageItems.push({ text: txt, href: '#', isCurrent: true });
        }
      } else if (node.nodeType === 1) {
        // element
        var txt = node.textContent.replace(/\s+/g, ' ').replace(/^::\s*/, '').replace(/\s*::$/, '').trim();
        if (/^next$/i.test(txt)) txt = 'Next →';
        if (/^prev(ious)?$/i.test(txt)) txt = '← Prev';
        if (node.tagName === 'B') {
          pageItems.push({ text: txt, href: '#', isCurrent: true });
        } else if (node.tagName === 'A') {
          pageItems.push({
            text: txt,
            href: node.getAttribute('href') || '#',
            isCurrent: false,
          });
        }
      }
    });
  }

  // 6. Build Modern Container
  var container = document.createElement('div');
  container.className = 'pf-niche-pics-container';

  // Prepend Kinetic Niches Marquee Ticker from Cache
  var cachedNiches = [];
  try {
    var raw = GM_getValue('pf_cached_niches', '');
    if (raw) cachedNiches = JSON.parse(raw);
  } catch (e) {}

  if (cachedNiches && cachedNiches.length > 0) {
    setupNichesNavbarTab(cachedNiches);
    var ticker = buildNichesTicker(cachedNiches);
    if (ticker) {
      container.appendChild(ticker);
    }
  }

  // Hero Banner
  var banner = document.createElement('div');
  banner.className = 'pf-niche-hero-banner';
  var hTitle = document.createElement('h1');
  hTitle.className = 'pf-niche-hero-title';
  hTitle.textContent = rawTitle.toUpperCase();
  banner.appendChild(hTitle);
  container.appendChild(banner);

  // Control HUD — Command Deck (Concept 1)
  var hud = document.createElement('div');
  hud.className = 'pf-niche-hud';

  // Zone 1: Left Deck (Telemetry badge + Search input)
  var deckLeft = document.createElement('div');
  deckLeft.className = 'pf-niche-deck-left';

  var telemetryBadge = document.createElement('div');
  telemetryBadge.className = 'pf-niche-telemetry-badge';
  var displayCount = galleries.length > 0 ? galleries.length : (currentPerPage || '25');
  telemetryBadge.innerHTML = '<span class="pf-telemetry-spark">✦</span> <span>' + displayCount + ' GALLERIES</span>';
  deckLeft.appendChild(telemetryBadge);

  var searchWrap = document.createElement('form');
  searchWrap.action = '/gallery.php';
  searchWrap.method = 'GET';
  searchWrap.className = 'pf-niche-search-wrap';

  var searchInputEl = document.createElement('input');
  searchInputEl.type = 'text';
  searchInputEl.name = 'search';
  searchInputEl.value = searchVal;
  searchInputEl.placeholder = 'Search galleries...';
  searchInputEl.className = 'pf-niche-search-input';
  searchInputEl.setAttribute('autocomplete', 'off');

  var searchField = document.createElement('div');
  searchField.className = 'pf-search-field';
  searchField.appendChild(searchInputEl);

  var dotsEl = document.createElement('span');
  dotsEl.className = 'pf-search-dots';
  dotsEl.innerHTML = '<span></span><span></span><span></span>';
  var clearEl = document.createElement('button');
  clearEl.type = 'button';
  clearEl.className = 'pf-search-clear';
  clearEl.setAttribute('aria-label', 'Clear search');
  clearEl.innerHTML = '✕';
  clearEl.addEventListener('click', function () {
    searchInputEl.value = '';
    searchInputEl.focus();
  });
  searchField.appendChild(dotsEl);
  searchField.appendChild(clearEl);

  var genHidden = document.createElement('input');
  genHidden.type = 'hidden';
  genHidden.name = 'gen';
  genHidden.value = genVal;

  var searchSubmit = document.createElement('button');
  searchSubmit.type = 'submit';
  searchSubmit.className = 'pf-niche-search-btn';
  searchSubmit.setAttribute('aria-label', 'Search');
  searchSubmit.innerHTML =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';

  searchWrap.appendChild(searchField);
  searchWrap.appendChild(genHidden);
  searchWrap.appendChild(searchSubmit);
  deckLeft.appendChild(searchWrap);

  if (videoUrl) {
    var vidLink = document.createElement('a');
    vidLink.href = videoUrl;
    vidLink.target = '_blank';
    vidLink.rel = 'noopener noreferrer';
    vidLink.className = 'pf-niche-video-pill';
    vidLink.title = 'View related videos on WankSpider';
    vidLink.innerHTML = '<span>🎬</span> <span>Videos ↗</span>';
    deckLeft.appendChild(vidLink);
  }

  hud.appendChild(deckLeft);

  // Hairline Divider 1
  var div1 = document.createElement('div');
  div1.className = 'pf-niche-deck-divider';
  hud.appendChild(div1);

  // Zone 2: Middle Deck (Filter Chips with Differentiated Labels & Values)
  var filterGroup = document.createElement('div');
  filterGroup.className = 'pf-niche-deck-filters';

  if (sizeOptions.length > 0) {
    var sizeChip = document.createElement('div');
    sizeChip.className = 'pf-niche-chip';
    var activeSizeText = 'Any size';
    sizeOptions.forEach(function (opt) {
      if (opt.selected) activeSizeText = opt.text;
    });
    sizeChip.innerHTML =
      '<span class="pf-niche-chip-label">SIZE</span><span class="pf-niche-chip-val">' +
      activeSizeText +
      '</span><span class="pf-niche-chip-arrow">▾</span>';

    var sizeSel = document.createElement('select');
    sizeSel.className = 'pf-niche-native-select';
    sizeOptions.forEach(function (opt) {
      var optEl = document.createElement('option');
      optEl.value = opt.value;
      optEl.textContent = 'Size: ' + opt.text;
      if (opt.selected) optEl.selected = true;
      sizeSel.appendChild(optEl);
    });
    sizeSel.addEventListener('change', function () {
      var url = new URL(window.location.href);
      url.searchParams.set('filter_size', sizeSel.value);
      window.location.href = url.toString();
    });
    sizeChip.appendChild(sizeSel);
    filterGroup.appendChild(sizeChip);
  }

  if (dateOptions.length > 0) {
    var dateChip = document.createElement('div');
    dateChip.className = 'pf-niche-chip';
    var activeDateText = 'Anytime';
    dateOptions.forEach(function (opt) {
      if (opt.selected) activeDateText = opt.text;
    });
    dateChip.innerHTML =
      '<span class="pf-niche-chip-label">DATE</span><span class="pf-niche-chip-val">' +
      activeDateText +
      '</span><span class="pf-niche-chip-arrow">▾</span>';

    var dateSel = document.createElement('select');
    dateSel.className = 'pf-niche-native-select';
    dateOptions.forEach(function (opt) {
      var optEl = document.createElement('option');
      optEl.value = opt.value;
      optEl.textContent = 'Date: ' + opt.text;
      if (opt.selected) optEl.selected = true;
      dateSel.appendChild(optEl);
    });
    dateSel.addEventListener('change', function () {
      var url = new URL(window.location.href);
      url.searchParams.set('filter_date', dateSel.value);
      window.location.href = url.toString();
    });
    dateChip.appendChild(dateSel);
    filterGroup.appendChild(dateChip);
  }

  if (perPageOptions.length > 0) {
    var perChip = document.createElement('div');
    perChip.className = 'pf-niche-chip';
    var activePerText = '25';
    perPageOptions.forEach(function (opt) {
      if (opt.selected) activePerText = opt.text;
    });
    perChip.innerHTML =
      '<span class="pf-niche-chip-label">PER PAGE</span><span class="pf-niche-chip-val">' +
      activePerText +
      '</span><span class="pf-niche-chip-arrow">▾</span>';

    var perSel = document.createElement('select');
    perSel.className = 'pf-niche-native-select';
    perPageOptions.forEach(function (opt) {
      var optEl = document.createElement('option');
      optEl.value = opt.value;
      optEl.textContent = opt.text + ' / page';
      if (opt.selected) optEl.selected = true;
      perSel.appendChild(optEl);
    });
    perSel.addEventListener('change', function () {
      var url = new URL(window.location.href);
      url.searchParams.set('perpage', perSel.value);
      window.location.href = url.toString();
    });
    perChip.appendChild(perSel);
    filterGroup.appendChild(perChip);
  }

  hud.appendChild(filterGroup);

  // Hairline Divider 2 & Zone 3: Right Deck (Segmented Sort Deck)
  if (sortLinks.length > 0) {
    var div2 = document.createElement('div');
    div2.className = 'pf-niche-deck-divider';
    hud.appendChild(div2);

    var sortDeck = document.createElement('div');
    sortDeck.className = 'pf-niche-deck-sort';

    var sortLabel = document.createElement('span');
    sortLabel.className = 'pf-niche-sort-label';
    sortLabel.textContent = 'Sort:';
    sortDeck.appendChild(sortLabel);

    var sortGroup = document.createElement('div');
    sortGroup.className = 'pf-niche-sort-group';

    sortLinks.forEach(function (sl) {
      // Defensive: never render pagination inside sort deck
      if (/^\d+$/.test(sl.text) || sl.text.includes('::') || /prev|next/i.test(sl.text)) return;
      if (sl.href && sl.href.includes('page=') && (/^\d+$/.test(sl.text) || sl.text.includes('::'))) return;
      var btn = document.createElement('a');
      btn.href = sl.href;
      btn.className = 'pf-niche-sort-btn' + (sl.isActive ? ' active' : '');
      btn.textContent = sl.text;
      sortGroup.appendChild(btn);
    });

    sortDeck.appendChild(sortGroup);
    hud.appendChild(sortDeck);
  }

  container.appendChild(hud);

  // Narrow Selection / Category Facets Strip (Option A)
  if (facets.length > 0) {
    var facetsBar = document.createElement('div');
    facetsBar.className = 'pf-niche-facets-bar';

    var fLabel = document.createElement('span');
    fLabel.className = 'pf-niche-facets-label';
    fLabel.textContent = 'Narrow Selection:';
    facetsBar.appendChild(fLabel);

    var INITIAL_FACETS = 14;
    facets.forEach(function (f, idx) {
      var pill = document.createElement(f.isSelected ? 'div' : 'a');
      pill.className =
        'pf-niche-facet-pill' +
        (f.isSelected ? ' pf-niche-facet-selected' : '') +
        (idx >= INITIAL_FACETS ? ' pf-facet-hidden' : '');
      if (f.isSelected) {
        pill.setAttribute('aria-current', 'true');
        var selectedLink = document.createElement('a');
        selectedLink.href = f.href;
        selectedLink.className = 'pf-niche-facet-selected-link';
        selectedLink.textContent = f.text;
        pill.appendChild(selectedLink);
        if (f.removeHref) {
          var removeFacet = document.createElement('a');
          removeFacet.href = f.removeHref;
          removeFacet.className = 'pf-niche-facet-remove';
          removeFacet.setAttribute('aria-label', 'Remove ' + f.text + ' filter');
          removeFacet.title = 'Remove filter';
          removeFacet.textContent = '×';
          pill.appendChild(removeFacet);
        }
      } else {
        pill.href = f.href;
        pill.textContent = f.text;
      }
      facetsBar.appendChild(pill);
    });

    if (facets.length > INITIAL_FACETS) {
      var moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'pf-niche-facet-more-btn';
      var remaining = facets.length - INITIAL_FACETS;
      moreBtn.textContent = '+ ' + remaining + ' more ▾';
      moreBtn.addEventListener('click', function () {
        var isExpanded = moreBtn.getAttribute('data-expanded') === 'true';
        if (isExpanded) {
          facetsBar.querySelectorAll('.pf-niche-facet-pill').forEach(function (p, idx) {
            if (idx >= INITIAL_FACETS) p.classList.add('pf-facet-hidden');
          });
          moreBtn.textContent = '+ ' + remaining + ' more ▾';
          moreBtn.setAttribute('data-expanded', 'false');
        } else {
          facetsBar.querySelectorAll('.pf-niche-facet-pill.pf-facet-hidden').forEach(function (p) {
            p.classList.remove('pf-facet-hidden');
          });
          moreBtn.textContent = '− Show less ▴';
          moreBtn.setAttribute('data-expanded', 'true');
        }
      });
      facetsBar.appendChild(moreBtn);
    }

    container.appendChild(facetsBar);
  }

  // Duplicate Top Pagination — never inside .pf-niche-hud / .pf-niche-hud-bottom (pagination stays outside hud)
  if (pageItems.length > 0) {
    var topPNav = document.createElement('div');
    topPNav.className = 'pf-niche-pagination pf-niche-pagination-top';
    pageItems.forEach(function (pi) {
      var pBtn = document.createElement('a');
      pBtn.href = pi.href;
      pBtn.className = 'pf-niche-page-btn' + (pi.isCurrent ? ' active' : '');
      pBtn.textContent = pi.text;
      topPNav.appendChild(pBtn);
    });
    container.appendChild(topPNav);
  }

  // Feed of Gallery Cards
  var feed = document.createElement('div');
  feed.className = 'pf-niche-cards-feed';

  if (galleries.length === 0) {
    var legacyNoRes = document.querySelector('.gallerylist.expp-container h2, table[width="745"] h2, center h2');
    var noResText = legacyNoRes ? legacyNoRes.textContent.trim() : '';
    if (!noResText || !/no results/i.test(noResText)) noResText = 'No results';
    var noRes = document.createElement('div');
    noRes.className = 'pf-niche-no-results';
    noRes.innerHTML =
      '<h2>' +
      noResText +
      '</h2><p>Try adjusting Size, Date, or Search in the filters above — or clear the search to see all galleries.</p>';
    feed.appendChild(noRes);
  } else {
    galleries.forEach(function (gal, cardIndex) {
      var card = document.createElement('div');
      card.className = 'pf-niche-gallery-card';
      card.dataset.galleryId = gal.gid;
      card.dataset.imageCount = gal.imageCount || '';

      var cardHeader = document.createElement('div');
      cardHeader.className = 'pf-niche-card-header';

      // Left Zone: Creator Cluster (Avatar, Name, Gender, Flag, Message Icon) + Divider + Gallery Title
      var headerLeft = document.createElement('div');
      headerLeft.className = 'pf-niche-card-header-left';

      if (gal.uploader) {
        var uploaderGroup = document.createElement('div');
        uploaderGroup.className = 'pf-niche-creator-inline';

        // Creator Avatar
        if (gal.uploader.avatar) {
          var avLink = document.createElement('a');
          avLink.href = gal.uploader.url || '#';
          avLink.className = 'pf-niche-creator-avatar-link';
          avLink.title = gal.uploader.name || 'View Profile';
          var avImg = document.createElement('img');
          avImg.src = gal.uploader.avatar;
          avImg.alt = gal.uploader.name || '';
          avImg.className = 'pf-niche-creator-avatar';
          avImg.onerror = function () {
            this.style.display = 'none';
          };
          avLink.appendChild(avImg);
          uploaderGroup.appendChild(avLink);
        }

        // Creator Name
        var nameLink = document.createElement('a');
        nameLink.href = gal.uploader.url || '#';
        nameLink.className = 'pf-niche-creator-name';
        nameLink.textContent = gal.uploader.name;
        uploaderGroup.appendChild(nameLink);

        // Gender Symbol
        if (gal.uploader.genderSymbol) {
          var gSpan = document.createElement('span');
          gSpan.className = 'pf-niche-gender-badge ' + (gal.uploader.genderClass || '');
          gSpan.title = gal.uploader.genderTitle || '';
          gSpan.textContent = gal.uploader.genderSymbol;
          uploaderGroup.appendChild(gSpan);
        }

        // Country Flag
        if (gal.uploader.flag) {
          var flagImg = document.createElement('img');
          flagImg.src = gal.uploader.flag;
          flagImg.alt = 'flag';
          flagImg.className = 'pf-niche-creator-flag';
          uploaderGroup.appendChild(flagImg);
        }

        // Fans Count Badge
        if (gal.uploader.fans) {
          var fansBadge = document.createElement('span');
          fansBadge.className = 'pf-niche-creator-fans';
          fansBadge.title = gal.uploader.fans;
          fansBadge.textContent = gal.uploader.fans;
          uploaderGroup.appendChild(fansBadge);
        }

        // Message Icon Button (placed directly with country flag and name)
        if (gal.uploader.pmUrl) {
          var msgBtn = document.createElement('a');
          msgBtn.href = gal.uploader.pmUrl;
          msgBtn.className = 'pf-niche-inline-msg-btn';
          msgBtn.title = 'Send Message to ' + (gal.uploader.name || 'user');
          msgBtn.innerHTML =
            '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>';
          uploaderGroup.appendChild(msgBtn);
        }

        headerLeft.appendChild(uploaderGroup);

        var divider = document.createElement('span');
        divider.className = 'pf-niche-header-divider';
        headerLeft.appendChild(divider);
      }

      // Gallery Title Link
      var tLink = document.createElement('a');
      tLink.href = gal.url;
      tLink.className = 'pf-niche-card-title';
      tLink.textContent = gal.title;
      headerLeft.appendChild(tLink);

      cardHeader.appendChild(headerLeft);

      // Right Zone: Micro-Badges + Actions
      var metaWrap = document.createElement('div');
      metaWrap.className = 'pf-niche-card-meta';

      if (gal.imageCount) {
        var imgBadge = document.createElement('span');
        imgBadge.className = 'pf-niche-meta-badge';
        imgBadge.title = gal.imageCount + ' Images';
        imgBadge.innerHTML =
          '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg> ' +
          gal.imageCount;
        metaWrap.appendChild(imgBadge);
      }

      if (gal.quality) {
        var qBadge = document.createElement('span');
        qBadge.className = 'pf-niche-meta-badge pf-niche-hd-badge';
        qBadge.title = gal.quality;
        var qText = /high/i.test(gal.quality) ? 'HD' : gal.quality;
        qBadge.innerHTML =
          '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg> ' +
          qText;
        metaWrap.appendChild(qBadge);
      }

      if (gal.date) {
        var dateBadge = document.createElement('span');
        dateBadge.className = 'pf-niche-meta-badge';
        dateBadge.title = gal.date;
        dateBadge.innerHTML =
          '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> ' +
          formatRelativeDate(gal.date);
        metaWrap.appendChild(dateBadge);
      }

      // [ Grid → ] Button
      var gridBtn = document.createElement('a');
      gridBtn.href = 'javascript:void(0)';
      gridBtn.className = 'pf-niche-open-btn pf-niche-grid-btn';
      gridBtn.innerHTML = '<span>Grid →</span>';
      gridBtn.title = 'Open Grid view';
      gridBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        openGalleryGrid(gal.gid, gal.title, readCatalogDownloadAlbum(card));
      });

      // [ Gallery ➔ ] Button
      var openBtn = document.createElement('a');
      openBtn.href = gal.url;
      openBtn.className = 'pf-niche-open-btn';
      openBtn.innerHTML = '<span>Gallery ➔</span>';
      openBtn.title = 'Open Gallery';

      metaWrap.appendChild(gridBtn);
      metaWrap.appendChild(openBtn);

      cardHeader.appendChild(metaWrap);
      card.appendChild(cardHeader);

      // 2. 4-Thumbnail Preview Strip
      if (gal.thumbs.length > 0) {
        var strip = document.createElement('div');
        strip.className = 'pf-niche-preview-strip';
        gal.thumbs.forEach(function (th) {
          var tWrap = document.createElement('a');
          tWrap.href = th.photoUrl;
          tWrap.className = 'pf-niche-thumb-wrap';
          var tImg = document.createElement('img');
          tImg.src = th.thumbSrc;
          tImg.alt = th.alt || gal.title;
          tImg.className = 'pf-niche-thumb-img';

          // Eager Priority for 4-5 Above-the-Fold Cards
          if (cardIndex < 5) {
            tImg.loading = 'eager';
            tImg.setAttribute('fetchpriority', 'high');
          } else {
            tImg.loading = 'lazy';
            tImg.setAttribute('fetchpriority', 'auto');
          }

          // Smooth Fade-in on load (prevents progressive JPEG blur flash)
          if (tImg.complete) {
            tImg.classList.add('pf-loaded');
          } else {
            tImg.addEventListener('load', function () {
              tImg.classList.add('pf-loaded');
            });
            tImg.addEventListener('error', function () {
              tImg.classList.add('pf-loaded');
            });
          }

          tWrap.appendChild(tImg);
          strip.appendChild(tWrap);
        });
        card.appendChild(strip);
      }

      // 3. Gallery Description Note (if present)
      if (gal.description) {
        var descWrap = document.createElement('div');
        descWrap.className = 'pf-niche-card-desc';
        var dIcon = document.createElement('span');
        dIcon.className = 'pf-niche-desc-icon';
        dIcon.textContent = '💬';
        var dText = document.createElement('span');
        dText.className = 'pf-niche-desc-text';
        dText.textContent = gal.description;
        descWrap.appendChild(dIcon);
        descWrap.appendChild(dText);
        card.appendChild(descWrap);
      }

      feed.appendChild(card);
    });
  }

  container.appendChild(feed);

  // Pagination
  if (pageItems.length > 0) {
    var pNav = document.createElement('div');
    pNav.className = 'pf-niche-pagination';
    pageItems.forEach(function (pi) {
      var pBtn = document.createElement('a');
      pBtn.href = pi.href;
      pBtn.className = 'pf-niche-page-btn' + (pi.isCurrent ? ' active' : '');
      pBtn.textContent = pi.text;
      pNav.appendChild(pBtn);
    });
    container.appendChild(pNav);
  }

  // Hide legacy content and mount container
  var legacy1000Table = document.querySelector(
    'table[width="1000"]:has(form[name="form"]), table[width="1000"]:has(a.gal_title), table[width="1000"]:has(.gallerylist)',
  );
  var legacyForm = document.querySelector('form[name="form"]');
  var legacy745 = document.querySelector('table[width="745"]');

  if (legacy1000Table && legacy1000Table.parentNode) {
    legacy1000Table.style.setProperty('display', 'none', 'important');
    legacy1000Table.parentNode.insertBefore(container, legacy1000Table);
  } else if (legacyForm && legacyForm.parentNode) {
    legacyForm.style.setProperty('display', 'none', 'important');
    legacyForm.parentNode.insertBefore(container, legacyForm);
  } else if (legacy745 && legacy745.parentNode) {
    legacy745.style.setProperty('display', 'none', 'important');
    legacy745.parentNode.insertBefore(container, legacy745);
  } else if (contentContainer && contentContainer.parentNode) {
    contentContainer.style.setProperty('display', 'none', 'important');
    contentContainer.parentNode.insertBefore(container, contentContainer);
  } else {
    var mainEl = document.getElementById('main') || document.body;
    mainEl.appendChild(container);
  }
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
function cleanProfileBlogDOM() {
  var path = window.location.pathname.toLowerCase();
  var isBlog =
    path.includes('profile.blog.html') ||
    path.includes('profile.blog') ||
    (path.includes('blog.php') &&
      (window.location.search.includes('userid=') || window.location.search.includes('uid='))) ||
    /\/profile\/[^\/]+\/blog/i.test(path) ||
    path.endsWith('/blog');
  if (!isBlog) return;

  var mainEl = document.getElementById('main') || document.body;
  if (!mainEl || mainEl.getAttribute('data-pf-profile-blog-cleaned') === 'true') return;
  mainEl.setAttribute('data-pf-profile-blog-cleaned', 'true');
  document.body.classList.add('pf-profile-blog-active');

  // Query all comment links to extract 100% of blog posts from legacy single-table DOM
  var commentLinks = Array.from(document.querySelectorAll('a[href*="blogcomments.php"]'));
  var blogEntries = [];

  if (commentLinks.length > 0) {
    commentLinks.forEach(function (commentLink) {
      var topicUrl = commentLink.getAttribute('href') || '#';
      var commentMatch = commentLink.textContent.match(/Comments\s*\((\d+)\)/i);
      var commentsCount = commentMatch ? commentMatch[1] : '0';

      var footerRow = commentLink.closest('tr');
      var dateText = '';
      if (footerRow) {
        var dMatch = footerRow.textContent.match(/Posted on\s*:\s*([^|\n\r]+)/i);
        if (dMatch) dateText = dMatch[1].trim();
      }

      // Walk backwards through previous sibling rows belonging to this post chunk
      var title = '';
      var thumbSrc = '';
      var textParts = [];

      var currRow = footerRow ? footerRow.previousElementSibling : null;
      while (currRow) {
        // Stop walking back if we hit another post's footer
        if (currRow.querySelector('a[href*="blogcomments.php"]') || /Posted on\s*:/i.test(currRow.textContent)) {
          break;
        }

        // Check for attached thumbnail
        var img = currRow.querySelector(
          'img[src*="cdnc.imagefap.com"], img[src*="/thumb/"], td[rowspan] img, img:not([src*="arrow"]):not([src*="pm.gif"])',
        );
        if (img && !thumbSrc) {
          thumbSrc = img.getAttribute('src') || '';
        }

        // Check for post title <b>
        var boldEl = currRow.querySelector('b');
        if (boldEl && !title && boldEl.textContent.trim()) {
          title = boldEl.textContent.trim();
        }

        // Check for story text paragraphs
        var textCells = currRow.querySelectorAll('td.blk_comments');
        textCells.forEach(function (cell) {
          var clone = cell.cloneNode(true);
          var boldInClone = clone.querySelector('b');
          if (boldInClone) boldInClone.remove();
          var imgInClone = clone.querySelector('img');
          if (imgInClone) imgInClone.remove();

          var cellText = clone.textContent.replace(/\s+/g, ' ').trim();
          if (cellText && cellText !== '&nbsp;' && cellText !== '\u00a0') {
            textParts.unshift(cellText);
          }
        });

        currRow = currRow.previousElementSibling;
      }

      var postText = textParts.join(' ').trim();
      if (!title) title = 'Personal Blog Entry';

      blogEntries.push({
        title: title,
        topicUrl: topicUrl,
        commentsCount: commentsCount,
        date: dateText,
        thumbSrc: thumbSrc,
        text: postText,
      });
    });
  }

  // Construct Modern Multi-Column Grid Container
  var container = document.createElement('div');
  container.className = 'pf-blog-feed-container';
  container.style.marginTop = '20px';

  var contentWrap = document.createElement('div');
  contentWrap.className = 'pf-blog-post-content-wrap';

  if (blogEntries.length === 0) {
    var emptyDiv = document.createElement('div');
    emptyDiv.className = 'pf-blog-empty-state';
    emptyDiv.innerHTML =
      '<div style="text-align:center; padding: 40px 20px; color: var(--if-text-main);"><div style="font-size: 15px; font-weight: 600;">No blog entries published yet.</div></div>';
    container.appendChild(emptyDiv);
  } else {
    blogEntries.forEach(function (entry, index) {
      var card = document.createElement('div');
      card.className = 'pf-blog-card-excerpt';

      // 1. Top Attached Photo Frame (Float Left)
      if (entry.thumbSrc) {
        var thumbDiv = document.createElement('div');
        thumbDiv.className = 'pf-blog-post-thumb';
        thumbDiv.innerHTML = `<a href="${entry.topicUrl}"><img src="${entry.thumbSrc}" alt="Blog Image" data-pf-enhanced="1"></a>`;
        card.appendChild(thumbDiv);
      }

      // 2. Header (Title Line with Numbering Badge & Date Badge)
      var cHeader = document.createElement('div');
      cHeader.className = 'pf-blog-card-header';

      var titleLine = document.createElement('div');
      titleLine.className = 'pf-blog-card-title-line';

      var numBadge = document.createElement('span');
      numBadge.className = 'pf-blog-index-badge';
      numBadge.textContent = '#' + String(index + 1).padStart(2, '0');
      titleLine.appendChild(numBadge);

      var titleLink = document.createElement('a');
      titleLink.href = entry.topicUrl;
      titleLink.className = 'pf-blog-card-title';
      titleLink.textContent = entry.title;
      titleLine.appendChild(titleLink);

      cHeader.appendChild(titleLine);

      if (entry.date) {
        var dateBadge = document.createElement('div');
        dateBadge.className = 'pf-blog-date-badge';
        dateBadge.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> ${entry.date}`;
        cHeader.appendChild(dateBadge);
      }
      card.appendChild(cHeader);

      // 3. Middle Story Text
      if (entry.text) {
        var storyText = document.createElement('div');
        storyText.className = 'bloggallerytext';
        storyText.textContent = entry.text;
        card.appendChild(storyText);
      }

      // 4. Bottom Action Button
      var cFooter = document.createElement('div');
      cFooter.className = 'pf-blog-card-footer';

      var readBtn = document.createElement('a');
      readBtn.href = entry.topicUrl;
      readBtn.className = 'pf-blog-read-btn';
      readBtn.innerHTML = `<span>Read Full Blog & Comments (${entry.commentsCount})</span> <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>`;
      cFooter.appendChild(readBtn);

      card.appendChild(cFooter);
      contentWrap.appendChild(card);
    });

    container.appendChild(contentWrap);
  }

  // Unified Profile Gallery Wrapper & Mount
  var pWrap = createProfileGalleryWrapper('Blog', 'blog-gallery');
  pWrap.wrapper.appendChild(container);
  pWrap.mount(mainEl);
}

/* =========================================================
   #49 JS: cleanSinglePhotoPageDOM() — #8 R1-R4
   URL: https://www.imagefap.com/photo/{photoID}/
   ========================================================= */
// ===================== [SINGLE PHOTO VIEWER CLEANER] =====================
