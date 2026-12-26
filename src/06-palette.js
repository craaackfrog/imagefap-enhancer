
// ===================== [COMMAND PALETTE] =====================
// Shift+Space. The home of every setting and shortcut: changes apply and save at once.

const PALETTE = { open: false, items: [], index: 0, armed: null, returnFocus: null };
var pfDebugBlur = GM_getValue('pfDebugBlur', false) === true;
var pfDebugBlurPx = Number(GM_getValue('pfDebugBlurPx', 16)) || 16;
var downloadStatusLabel = '';

function applyDebugBlur() {
  document.documentElement.classList.toggle('ife-debug-blur', pfDebugBlur);
  document.documentElement.style.setProperty('--ife-debug-blur', pfDebugBlurPx + 'px');
}

function goTo(url) {
  window.location.href = url;
}

function searchImageFap(query) {
  var input = document.querySelector(HEADER_TABLE + ' form input[name="search"]');
  if (input) {
    input.value = query;
    input.form.submit();
  } else {
    goTo('https://www.imagefap.com/gallery.php?search=' + encodeURIComponent(query));
  }
}

function resetPreferences() {
  pfSiteTheme = 'orange';
  pfDensity = 'comfortable';
  pfGutterGap = 8;
  triggerMode = 'thumb_only';
  pfDownloadSubfolder = false;
  pfMaskProfileWallpaper = false;
  pfDebugBlur = false;
  pfDebugBlurPx = 16;
  pfFont = 'system-ui';
  pfLogoFont = 'interface';
  ['pfFont', 'pfLogoFont', 'pfSiteTheme', 'pfDensity', 'pfGutterGap', 'triggerMode', 'pfDownloadSubfolder', 'pfMaskProfileWallpaper', 'pfDebugBlur', 'pfDebugBlurPx'].forEach(function (key) {
    GM_deleteValue(key);
  });
  applySiteTheme();
  applyDensity();
  applyGutterGap();
  applyProfileWallpaperMaskPreference();
  applyDebugBlur();
  applyFonts();
  [['pfSlideshowSpeed', 3], ['pfLightboxFilmstripView', 'expanded'], ['pfLightboxFilmstripVisibility', 'auto'], ['pfLightboxFilmstripPosition', 'bottom'], ['pfLightboxFilmstripSize', 'regular']]
    .forEach(function (item) { setViewerSetting(item[0], item[1]); });
}

// Items: `options` makes a segment (Enter picks the next one), `on` makes a switch, `run` does something.
function readPaletteGroups() {
  var signedIn = Boolean(document.querySelector(HEADER_TABLE + ' a[href*="logout.php"]'));
  var link = function (icon, title, path, words) {
    var url = path.startsWith('http') ? path : 'https://www.imagefap.com' + path;
    return { icon: icon, title: title, sub: url.replace('https://www.', ''), words: words, run: function () { goTo(url); } };
  };
  return [
    ['Go to', [
      link('home', 'Home', '/'),
      link('images', 'Galleries', '/gallery.php', 'pictures browse'),
      link('video', 'Videos', '/browse-video.php', 'clips movies'),
      link('shuffle', 'Random images', '/random.php'),
      link('users', 'Members', '/profiles.php', 'people users'),
      link('users', 'Clubs', '/clubs.php', 'groups'),
    ].concat(signedIn ? [
      link('user', 'Your profile', '/profile.php', 'account'),
      link('folder', 'Your galleries', '/organizer/', 'organizer uploads'),
      link('mail', 'Messages', '/mailbox.php', 'inbox mail'),
      link('bell', 'Alerts', '/myalerts.php', 'notifications'),
      link('logout', 'Log out', '/logout.php', 'sign out'),
    ] : [
      link('login', 'Log in', '/login.php', 'sign in account'),
    ])],
    ['Appearance', [
      {
        icon: 'palette', title: 'Accent color', words: 'theme colour', value: pfSiteTheme,
        options: Object.keys(PF_THEMES).map(function (key) { return [key, PF_THEMES[key].name, PF_THEMES[key].color]; }),
        set: function (v) { pfSiteTheme = v; GM_setValue('pfSiteTheme', v); applySiteTheme(); },
      },
      {
        icon: 'rows', title: 'Density', words: 'compact spacing size', value: pfDensity,
        options: [['comfortable', 'Normal'], ['compact', 'Compact'], ['cozy', 'Tiny']],
        set: function (v) { pfDensity = v; GM_setValue('pfDensity', v); applyDensity(); },
      },
      {
        icon: 'gap', title: 'Grid gap', words: 'gutter spacing', value: pfGutterGap,
        options: [[4, '4'], [8, '8'], [12, '12'], [16, '16'], [20, '20']],
        set: function (v) { pfGutterGap = v; GM_setValue('pfGutterGap', v); applyGutterGap(); },
      },
      {
        icon: 'wallpaper', title: 'Hide profile wallpapers', words: 'mask custom background', on: pfMaskProfileWallpaper,
        set: function (v) { pfMaskProfileWallpaper = v; GM_setValue('pfMaskProfileWallpaper', v); applyProfileWallpaperMaskPreference(); },
      },
    ]],
    ['Typography', [
      { icon: 'type', title: 'Font', words: 'typeface typography interface text', value: pfFont, options: getFontOptions(FONTS), set: setFont },
      { icon: 'type', title: 'Logo font', words: 'typeface typography wordmark header', value: pfLogoFont, options: getFontOptions(LOGO_FONTS), set: setLogoFont },
      { icon: 'plus', title: 'Add custom font', sub: 'Name and stylesheet address', words: 'typeface typography google fonts', isForm: true, run: focusFontForm },
    ].concat(customFonts.map(function (font) {
      return { icon: 'x', title: 'Remove ' + font.name, sub: 'Custom font', words: 'typeface typography delete', set: function () { removeCustomFont(font.name); }, action: 'Remove' };
    }))],
    ['Viewer and downloads', [
      {
        icon: 'pointer', title: 'Open the viewer from', words: 'click trigger thumbnail title lightbox', value: triggerMode,
        options: [['thumb_only', 'Image'], ['thumb_title', 'Image and title']],
        set: function (v) { triggerMode = v; GM_setValue('triggerMode', v); },
      },
      {
        icon: 'folder', title: 'Save to', words: 'download location directory', value: pfDownloadSubfolder ? 'folder' : 'direct',
        options: [['direct', 'Downloads'], ['folder', 'Gallery folder']],
        set: function (v) { pfDownloadSubfolder = v === 'folder'; GM_setValue('pfDownloadSubfolder', pfDownloadSubfolder); },
      },
      {
        icon: 'play', title: 'Slideshow speed', sub: pfSlideshowSpeed + (pfSlideshowSpeed === 1 ? ' second' : ' seconds') + ' per photo', words: 'viewer autoplay interval', value: pfSlideshowSpeed,
        options: [[1, '1'], [2, '2'], [3, '3'], [5, '5'], [8, '8'], [10, '10']],
        set: function (v) { setViewerSetting('pfSlideshowSpeed', v); },
      },
      {
        icon: 'filmstrip', title: 'Filmstrip', words: 'viewer thumbnails strip slider scrubber', value: pfLightboxFilmstripView,
        options: [['expanded', 'Thumbnails'], ['scrubber', 'Slider']],
        set: function (v) { setViewerSetting('pfLightboxFilmstripView', v); },
      },
      {
        icon: 'filmstrip', title: 'Filmstrip visibility', words: 'viewer thumbnails strip hide show', value: pfLightboxFilmstripVisibility,
        options: [['auto', 'With controls'], ['show', 'Always'], ['hide', 'Never']],
        set: function (v) { setViewerSetting('pfLightboxFilmstripVisibility', v); },
      },
      {
        icon: 'filmstrip', title: 'Filmstrip position', words: 'viewer thumbnails strip side', value: pfLightboxFilmstripPosition,
        options: [['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right']],
        set: function (v) { setViewerSetting('pfLightboxFilmstripPosition', v); },
      },
      {
        icon: 'filmstrip', title: 'Filmstrip size', words: 'viewer thumbnails strip', value: pfLightboxFilmstripSize,
        options: [['compact', 'Small'], ['regular', 'Medium'], ['large', 'Large']],
        set: function (v) { setViewerSetting('pfLightboxFilmstripSize', v); },
      },
      { icon: 'save', title: 'Download queue', sub: downloadStatusLabel || 'Queue and history', words: 'downloads history', run: openDownloadDialog },
    ]],
    ['Developer', [
      {
        icon: 'blur', title: 'Debug blur', sub: pfDebugBlur ? 'Images and videos are blurred' : 'For screenshots', words: 'screenshot censor hide privacy', on: pfDebugBlur,
        set: function (v) { pfDebugBlur = v; GM_setValue('pfDebugBlur', v); applyDebugBlur(); },
      },
      {
        icon: 'blur', title: 'Debug blur strength', words: 'screenshot px', value: pfDebugBlurPx,
        options: [[4, '4'], [8, '8'], [16, '16'], [24, '24'], [40, '40']],
        set: function (v) { pfDebugBlurPx = v; GM_setValue('pfDebugBlurPx', v); applyDebugBlur(); },
      },
      {
        icon: 'reset', title: PALETTE.armed === 'reset' ? 'Reset all settings?' : 'Reset settings', sub: PALETTE.armed === 'reset' ? 'Press again to confirm' : 'Back to the defaults',
        words: 'defaults', id: 'reset', danger: true,
        set: resetPreferences,
      },
    ]],
  ];
}

function buildPalette() {
  if (document.getElementById('ife-palette')) return;
  var root = document.createElement('div');
  root.id = 'ife-palette';
  root.innerHTML = `
    <div class="ife-pal" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="ife-pal-head">${ifeIcon('command', 18)}
        <input type="text" id="ife-pal-input" placeholder="Search, or type &gt; to pick a mode" aria-label="Search or run a command" aria-controls="ife-pal-list" autocomplete="off" spellcheck="false">
        <button type="button" class="ife-icon-btn ife-pal-close" aria-label="Close">${ifeIcon('x')}</button>
      </div>
      <div class="ife-pal-body">
        <div class="ife-pal-list" id="ife-pal-list" role="listbox"></div>
        <div class="ife-pal-detail"></div>
      </div>
      <div class="ife-pal-foot">
        <span><kbd class="ife-kbd">&uarr;</kbd> <kbd class="ife-kbd">&darr;</kbd> Move <kbd class="ife-kbd">Enter</kbd> Open or change</span>
        <span><kbd class="ife-kbd">Esc</kbd> Close</span>
      </div>
    </div>`;
  document.documentElement.appendChild(root);

  root.addEventListener('mousedown', function (e) { if (e.target === root) closePalette(); });
  root.querySelector('.ife-pal-close').addEventListener('click', closePalette);
  root.querySelector('#ife-pal-input').addEventListener('input', function () {
    PALETTE.index = 0;
    PALETTE.armed = null;
    renderPalette();
  });
  root.addEventListener('click', function (e) {
    var option = e.target.closest('[data-option]');
    var row = e.target.closest('.ife-row');
    if (row) movePalette(Number(row.dataset.index));
    var item = PALETTE.items[PALETTE.index];
    if (option) {
      item.set(item.options[Number(option.dataset.option)][0]);
      renderPalette();
    } else if (row || e.target.closest('[data-run]')) {
      runPaletteItem(item);
    }
    if (e.target.closest('.ife-font-form')) return;
    if (PALETTE.open && !window.matchMedia('(hover: none)').matches) root.querySelector('#ife-pal-input').focus();
  });
  root.addEventListener('submit', function (e) {
    e.preventDefault();
    var problem = addCustomFont(e.target.elements.name.value.trim(), e.target.elements.url.value.trim());
    if (problem) {
      e.target.querySelector('[role="alert"]').textContent = problem;
      return;
    }
    renderPalette();
    root.querySelector('#ife-pal-input').focus();
  });
  // The first pointermove after a render comes from the list moving under a still pointer.
  root.querySelector('.ife-pal-list').addEventListener('pointermove', function (e) {
    if (!e.movementX && !e.movementY) return;
    var row = e.target.closest('.ife-row');
    if (row && Number(row.dataset.index) !== PALETTE.index) movePalette(Number(row.dataset.index), true);
  });
}

function runPaletteItem(item) {
  if (!item) return;
  if (item.danger && PALETTE.armed !== item.id) {
    PALETTE.armed = item.id;
    renderPalette();
    return;
  }
  PALETTE.armed = null;
  if (item.isForm) return item.run();
  if (item.run) {
    closePalette();
    item.run();
    return;
  }
  if (item.options) {
    var at = item.options.findIndex(function (option) { return option[0] === item.value; });
    item.set(item.options[(at + 1) % item.options.length][0]);
  } else {
    item.set(!item.on);
    if (item.danger) showToast('Settings are back to the defaults.');
  }
  renderPalette();
}

function escapeIfeHtml(text) {
  return String(text).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}

function renderPaletteOptions(item) {
  return '<span class="ife-seg" style="--n:' + item.options.length + '"><i></i>' + item.options.map(function (option, i) {
    return '<button type="button" tabindex="-1" data-option="' + i + '" aria-pressed="' + (option[0] === item.value) + '">' + escapeIfeHtml(option[1]) + '</button>';
  }).join('') + '</span>';
}

function renderPalette() {
  var root = document.getElementById('ife-palette');
  var list = root.querySelector('.ife-pal-list');
  var raw = root.querySelector('#ife-pal-input').value;
  var commandsOnly = raw.startsWith('>');
  var query = raw.replace(/^>/, '').trim();
  var words = query.toLowerCase().split(/\s+/).filter(Boolean);
  var groups = readPaletteGroups().map(function (group) {
    return [group[0], group[1].filter(function (item) {
      var text = (item.title + ' ' + (item.words || '') + ' ' + group[0]).toLowerCase();
      return words.every(function (word) { return text.includes(word); });
    })];
  });
  if (query && !commandsOnly) {
    groups.push(['Search', [{ icon: 'search', title: 'Search ImageFap for "' + query + '"', sub: 'Galleries', run: function () { searchImageFap(query); } }]]);
  }
  groups = groups.filter(function (group) { return group[1].length; });
  PALETTE.items = groups.flatMap(function (group) { return group[1]; });
  PALETTE.index = Math.min(PALETTE.index, Math.max(0, PALETTE.items.length - 1));

  var i = 0;
  var scroll = list.scrollTop;
  list.innerHTML = '<div class="ife-pal-hl"></div>' + groups.map(function (group) {
    return '<div class="ife-section">' + group[0] + '</div>' + group[1].map(function (item) {
      var current = item.options?.find(function (option) { return option[0] === item.value; });
      var sub = item.sub || (current ? current[1] : item.on === undefined ? '' : item.on ? 'On' : 'Off');
      var end = item.on !== undefined ? '<span class="ife-switch" role="switch" aria-checked="' + item.on + '"><i></i></span>' : ifeIcon('right', 14);
      return '<div class="ife-row' + (item.danger && PALETTE.armed === item.id ? ' armed' : '') + '" role="option" id="ife-row-' + i + '" data-index="' + (i++) + '">' +
        '<span class="ife-row-ico">' + ifeIcon(item.icon) + '</span>' +
        '<span class="ife-row-txt"><span class="ife-row-title">' + escapeIfeHtml(item.title) + '</span><span class="ife-row-sub">' + escapeIfeHtml(sub) + '</span></span>' +
        end + '</div>';
    }).join('');
  }).join('') + (PALETTE.items.length ? '' : '<div class="ife-pal-empty">Nothing by that name.</div>');
  list.scrollTop = scroll;
  movePalette(PALETTE.index, true);
}

function movePalette(index, keepScroll) {
  var root = document.getElementById('ife-palette');
  var detail = root.querySelector('.ife-pal-detail');
  PALETTE.index = index;
  root.querySelectorAll('.ife-row').forEach(function (row, i) {
    row.classList.toggle('sel', i === index);
    row.setAttribute('aria-selected', String(i === index));
  });
  var selected = root.querySelector('.ife-row.sel');
  var highlight = root.querySelector('.ife-pal-hl');
  root.querySelector('#ife-pal-input').setAttribute('aria-activedescendant', selected?.id || '');
  highlight.hidden = !selected;
  if (!selected) {
    detail.innerHTML = '';
    return;
  }
  highlight.style.transform = 'translateY(' + selected.offsetTop + 'px)';
  if (!keepScroll) selected.scrollIntoView({ block: 'nearest' });

  var item = PALETTE.items[index];
  var body = '';
  if (item.options?.[0][2]) {
    body = item.options.map(function (option, i) {
      return '<button type="button" class="ife-chip" tabindex="-1" data-option="' + i + '" aria-pressed="' + (option[0] === item.value) + '"><i style="background:' + option[2] + ' !important"></i>' + option[1] + '</button>';
    }).join('');
  } else if (item.options?.[0][3]) {
    body = item.options.map(function (option, i) {
      loadFont(option[3]);
      return '<button type="button" class="ife-chip" tabindex="-1" data-option="' + i + '" aria-pressed="' + (option[0] === item.value) + '" style="font-family: ' + escapeIfeHtml(option[3].stack) + ' !important">' + escapeIfeHtml(option[1]) + '</button>';
    }).join('');
  } else if (item.options) {
    body = renderPaletteOptions(item);
  } else if (item.isForm) {
    body = '<form class="ife-font-form"><label>Name<input name="name" type="text" maxlength="40" autocomplete="off" spellcheck="false"></label>' +
      '<label>Stylesheet address<input name="url" type="url" placeholder="https://" autocomplete="off" spellcheck="false"></label>' +
      '<p role="alert"></p><button type="submit" class="ife-btn">Add font</button></form>';
  } else {
    var armed = item.danger && PALETTE.armed === item.id;
    var label = item.on !== undefined ? (item.on ? 'Turn off' : 'Turn on') : item.danger ? (armed ? 'Yes, reset' : 'Reset') : item.action || (item.icon === 'search' ? 'Search' : 'Open');
    body = '<button type="button" class="ife-btn' + (armed ? ' danger' : '') + '" tabindex="-1" data-run>' + label + '</button>';
  }
  detail.innerHTML = '<div class="ife-pal-title">' + escapeIfeHtml(item.title) + '</div>' + (item.sub ? '<p>' + escapeIfeHtml(item.sub) + '</p>' : '') + '<div class="ife-pal-controls">' + body + '</div>';
}

function focusFontForm() {
  document.querySelector('#ife-palette .ife-font-form input')?.focus();
}

function openPalette() {
  if (PALETTE.open || document.querySelector('dialog[open]')) return;
  buildPalette();
  var root = document.getElementById('ife-palette');
  PALETTE.open = true;
  PALETTE.index = 0;
  PALETTE.armed = null;
  PALETTE.returnFocus = document.activeElement;
  root.querySelector('#ife-pal-input').value = '';
  root.querySelector('.ife-pal-list').scrollTop = 0;
  renderPalette();
  document.documentElement.classList.add('ife-pal-open');
  if (!window.matchMedia('(hover: none)').matches) root.querySelector('#ife-pal-input').focus();
}

function closePalette() {
  if (!PALETTE.open) return;
  PALETTE.open = false;
  document.documentElement.classList.remove('ife-pal-open');
  document.getElementById('ife-pal-input').blur();
  if (PALETTE.returnFocus?.isConnected) PALETTE.returnFocus.focus({ preventScroll: true });
}

function setupPalette() {
  setupIfeTips();

  // On window, in the capture phase, so an open palette keeps every key from the page below it.
  window.addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    var toggle = e.shiftKey && e.code === 'Space' && !e.ctrlKey && !e.altKey && !e.metaKey;
    if (!PALETTE.open) {
      if (!toggle || e.target.closest?.('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      openPalette();
      return;
    }
    e.stopImmediatePropagation();
    var count = PALETTE.items.length;
    if (e.target.closest?.('.ife-font-form') && e.key !== 'Escape') return;
    if (toggle || e.key === 'Escape') {
      e.preventDefault();
      closePalette();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && count) {
      e.preventDefault();
      movePalette((PALETTE.index + (e.key === 'ArrowDown' ? 1 : -1) + count) % count);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) runPaletteItem(PALETTE.items[PALETTE.index]);
    } else if (e.key === 'Tab') {
      e.preventDefault();
    }
  }, true);
}
