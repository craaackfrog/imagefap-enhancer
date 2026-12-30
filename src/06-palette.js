
// ===================== [COMMAND PALETTE] =====================
// Shift+Space. The home of every setting and shortcut: changes apply and save at once.

const PALETTE = { open: false, view: null, items: [], index: 0, armed: '', dragging: false, pressed: false, target: '', returnTo: {}, returnFocus: null };
var pfDebugBlur = GM_getValue('pfDebugBlur', false) === true;
var pfDebugBlurPx = Number(GM_getValue('pfDebugBlurPx', 16)) || 16;
var downloadStatusLabel = '';
const PHONE_LAYOUT = window.matchMedia('(max-width: 760px)');

function applyDebugBlur() {
  document.documentElement.classList.toggle('ife-debug-blur', pfDebugBlur);
  document.documentElement.style.setProperty('--ife-debug-blur', pfDebugBlurPx + 'px');
}

function goTo(url) {
  window.location.href = url;
}

function searchImageFap(query) {
  goTo('https://www.imagefap.com/gallery.php?search=' + encodeURIComponent(query));
}

function resetPreferences() {
  pfSiteTheme = 'orange';
  pfDensity = 'comfortable';
  pfGutterGap = 8;
  triggerMode = 'thumb_only';
  pfDownloadSubfolder = false;
  pfDownloadZip = true;
  pfMaskProfileWallpaper = false;
  pfDebugBlur = false;
  pfDebugBlurPx = 16;
  pfFont = 'system-ui';
  pfLogoFont = 'interface';
  ['pfFont', 'pfLogoFont', 'pfSiteTheme', 'pfDensity', 'pfGutterGap', 'triggerMode', 'pfDownloadSubfolder', 'pfDownloadZip', 'pfMaskProfileWallpaper', 'pfDebugBlur', 'pfDebugBlurPx'].forEach(function (key) {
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

// ---------- Rows ----------
// A row has one control: `on` (switch), `min` (slider), `options` (segment), `colors` (swatches) or `view` (opens a page).
// Those with a value also have `set`. Any other row has `run`, and `leaves` closes the palette first.

const PALETTE_VIEWS = { settings: { title: 'Settings' }, font: { title: 'Font', parent: 'settings' }, logo: { title: 'Logo font', parent: 'settings' }, downloads: { title: 'Queue and history' }, download: { title: 'Download', parent: 'downloads' }, review: { title: 'Review' } };

function readRootGroups() {
  var signedIn = Boolean(document.querySelector(HEADER_TABLE + ' a[href*="logout.php"]'));
  var link = function (icon, title, path, words) {
    return { id: path, icon: icon, title: title, sub: 'imagefap.com' + path, words: words, leaves: true, action: 'Open', run: function () { goTo('https://www.imagefap.com' + path); } };
  };
  return [
    ['Commands', [
      { id: 'settings', icon: 'settings', title: 'Settings', sub: 'Appearance, viewer, downloads', detail: 'Every setting, by section. You can also type its name from here.', words: 'preferences options', view: 'settings' },
      { id: 'queue', icon: 'save', title: 'Queue and history', sub: downloadStatusLabel || 'Gallery downloads', detail: 'What is downloading, what waits and what is done. You can also type the name of a gallery from here.', words: 'waiting', view: 'downloads' },
      getDebugBlurRow(),
      Object.assign(getInfoRow(), { title: 'Info' }),
    ]],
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
  ];
}

function getDebugBlurRow() {
  return {
    id: 'blur', icon: 'blur', title: 'Debug blur', sub: 'For screenshots', detail: 'Blurs every image and video, so a screenshot can be shared.',
    words: 'screenshot censor hide privacy', preview: 'page', on: pfDebugBlur,
    set: function (v) { pfDebugBlur = v; GM_setValue('pfDebugBlur', v); applyDebugBlur(); },
  };
}

function getInfoRow() {
  return { id: 'info', icon: 'info', title: 'Imagefap Enhancer', sub: 'Version ' + IFE_VERSION, words: 'info about version shortcuts keys help credits', isInfo: true };
}

function readSettingsGroups() {
  var filmstrip = function (title, key, value, detail, words) {
    return {
      id: key, icon: 'filmstrip', title: title, detail: detail, words: 'viewer thumbnails strip scrubber ' + words, preview: 'filmstrip',
      value: value, options: VIEWER_OPTIONS[key], set: function (v) { setViewerSetting(key, v); },
    };
  };
  return [
    ['Appearance', [
      {
        id: 'accent', icon: 'palette', title: 'Accent color', detail: 'The one color for buttons, selection and links.', words: 'theme colour', preview: 'page',
        value: pfSiteTheme, colors: Object.keys(PF_THEMES).map(function (key) { return [key, PF_THEMES[key].name, PF_THEMES[key].color]; }),
        set: function (v) { pfSiteTheme = v; GM_setValue('pfSiteTheme', v); applySiteTheme(); },
      },
      {
        id: 'density', icon: 'rows', title: 'Density', detail: 'How large the page is. Tiny fits the most on a screen.', words: 'compact spacing size', preview: 'page',
        value: pfDensity, options: [['comfortable', 'Normal'], ['compact', 'Compact'], ['cozy', 'Tiny']],
        set: function (v) { pfDensity = v; GM_setValue('pfDensity', v); applyDensity(); },
      },
      {
        id: 'gap', icon: 'gap', title: 'Grid gap', sub: 'Between thumbnails', detail: 'The space between thumbnails on every grid.', words: 'gutter spacing', preview: 'page',
        value: pfGutterGap, min: 4, max: 24, step: 2, unit: ' px',
        set: function (v) { pfGutterGap = v; GM_setValue('pfGutterGap', v); applyGutterGap(); },
      },
      {
        id: 'wallpapers', icon: 'wallpaper', title: 'Hide profile wallpapers', sub: 'Plain background on profiles', detail: 'Members can set a picture behind their profile. This hides it.', words: 'mask custom background', preview: 'profile',
        on: pfMaskProfileWallpaper,
        set: function (v) { pfMaskProfileWallpaper = v; GM_setValue('pfMaskProfileWallpaper', v); applyProfileWallpaperMaskPreference(); },
      },
    ]],
    ['Fonts', [
      { id: 'font', icon: 'type', title: 'Font', sub: getFont(FONTS, pfFont).name || pfFont, detail: 'The typeface of the whole site.', words: 'typeface typography interface text ' + getFontNames(FONTS), view: 'font', font: getFont(FONTS, pfFont) },
      { id: 'logo', icon: 'type', title: 'Logo font', sub: getFont(LOGO_FONTS, pfLogoFont).name, detail: 'The typeface of the name in the header.', words: 'typeface typography wordmark header ' + getFontNames(LOGO_FONTS), view: 'logo', font: getFont(LOGO_FONTS, pfLogoFont) },
    ]],
    ['Viewer', [
      {
        id: 'titles', icon: 'pointer', title: 'Open from titles too', sub: 'Not only from the image', detail: 'Clicking an image always opens the viewer. With this on, clicking its title does too.', words: 'click trigger thumbnail lightbox',
        on: triggerMode === 'thumb_title',
        set: function (v) { triggerMode = v ? 'thumb_title' : 'thumb_only'; GM_setValue('triggerMode', triggerMode); },
      },
      {
        id: 'speed', icon: 'play', title: 'Slideshow speed', sub: 'Time per photo', detail: 'How long each photo stays on screen in a slideshow.', words: 'autoplay interval seconds', preview: 'slideshow',
        value: pfSlideshowSpeed, min: 1, max: 10, step: 1, unit: ' s',
        set: function (v) { setViewerSetting('pfSlideshowSpeed', v); },
      },
    ]],
    ['Filmstrip', [
      filmstrip('Style', 'pfLightboxFilmstripView', pfLightboxFilmstripView, 'Thumbnails of the gallery, or a slider for long ones.', ''),
      filmstrip('Show', 'pfLightboxFilmstripVisibility', pfLightboxFilmstripVisibility, 'Auto fades in and out with the viewer controls.', 'visibility hide'),
      filmstrip('Position', 'pfLightboxFilmstripPosition', pfLightboxFilmstripPosition, 'The edge of the screen that holds the filmstrip.', 'side'),
      filmstrip('Size', 'pfLightboxFilmstripSize', pfLightboxFilmstripSize, 'How large its thumbnails are.', ''),
    ]],
    ['Downloads', [
      {
        id: 'zip', icon: 'save', title: 'One zip per gallery', sub: pfDownloadZip ? 'Saved when every photo is in' : 'Each photo on its own', detail: 'Collects the photos and saves one zip at the end. Off, each photo is its own download.', words: 'archive compress',
        on: pfDownloadZip,
        set: function (v) { pfDownloadZip = v; GM_setValue('pfDownloadZip', v); },
      },
      {
        id: 'folder', icon: 'folder', title: 'Folder per gallery', sub: pfDownloadSubfolder ? 'Downloads / Gallery name' : 'Straight to Downloads', detail: 'Puts each gallery in a folder with its name, or its zip in a folder with the name of the uploader. Off, everything goes straight to Downloads.', words: 'save location directory',
        on: Boolean(pfDownloadSubfolder),
        set: function (v) { pfDownloadSubfolder = v; GM_setValue('pfDownloadSubfolder', v); },
      },
    ]],
    ['Developer', [
      getDebugBlurRow(),
      {
        id: 'blurPx', icon: 'blur', title: 'Debug blur strength', sub: 'Used while blur is on', detail: 'How strong the blur is. Photos in the viewer get three times as much.', words: 'screenshot', preview: 'page',
        value: pfDebugBlurPx, min: 2, max: 40, step: 2, unit: ' px',
        set: function (v) { pfDebugBlurPx = v; GM_setValue('pfDebugBlurPx', v); applyDebugBlur(); },
      },
      {
        id: 'reset', icon: 'reset', title: PALETTE.armed === 'reset' ? 'Reset all settings?' : 'Reset settings', sub: PALETTE.armed === 'reset' ? 'Press again to confirm' : 'Back to the defaults', detail: 'Puts every setting back to its default. Fonts you added stay.', words: 'defaults',
        isDanger: true, action: PALETTE.armed === 'reset' ? 'Yes, reset' : 'Reset',
        run: function () { confirmPaletteItem('reset', function () { resetPreferences(); showToast('Settings are back to the defaults.'); }); },
      },
    ]],
    ['Info', [getInfoRow()]],
  ];
}

function getFontNames(list) {
  return getFontOptions(list).map(function (option) { return option[1]; }).join(' ') + ' custom';
}

function readFontGroups(view) {
  var isLogo = view === 'logo';
  var used = isLogo ? pfLogoFont : pfFont;
  return [
    ['Fonts', getFontOptions(isLogo ? LOGO_FONTS : FONTS).map(function (option) {
      return {
        id: 'font-' + option[0], icon: option[0] === used ? 'check' : 'type', title: option[1], sub: option[0] === used ? 'In use' : option[3].sheet ? 'Custom' : '',
        font: option[3], hasOwnFont: true, action: 'Select', run: function () { (isLogo ? setLogoFont : setFont)(option[0]); },
      };
    })],
    ['Custom', [{ id: 'add', icon: 'plus', title: 'Add custom font', sub: 'Name and stylesheet address', isForm: true }].concat(customFonts.map(function (font) {
      return { id: 'remove-' + font.name, icon: 'x', title: 'Remove ' + font.name, sub: 'Custom font', action: 'Remove', run: function () { removeCustomFont(font.name); } };
    }))],
  ];
}

// The first press asks, the second one runs. Moving to another row takes the question back.
function confirmPaletteItem(id, run) {
  var isConfirmed = PALETTE.armed === id;
  PALETTE.armed = isConfirmed ? '' : id;
  if (isConfirmed) run();
}

function readPaletteGroups() {
  var raw = document.getElementById('ife-pal-input').value;
  var commandsOnly = raw.startsWith('>');
  var query = raw.replace(/^>/, '').trim();
  var words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length && !commandsOnly && !PALETTE.view) return readRootGroups();
  if (!words.length && !commandsOnly) {
    var parent = PALETTE_VIEWS[PALETTE_VIEWS[PALETTE.view].parent];
    var back = { id: 'back', icon: 'back', title: 'Back', sub: parent ? parent.title : 'Commands', action: 'Back', run: leavePaletteView };
    if (PALETTE.view === 'review') back = { id: 'back', icon: 'x', title: 'Cancel', sub: 'The galleries stay picked', action: 'Cancel', run: closePalette };
    var page = PALETTE.view === 'review' ? readReviewGroups() : PALETTE.view === 'settings' ? readSettingsGroups() : PALETTE.view === 'downloads' ? readDownloadGroups()
      : PALETTE.view === 'download' ? readDownloadActions(PALETTE.target) : readFontGroups(PALETTE.view);
    if (page) return [['', [back]]].concat(page);
    PALETTE.view = 'downloads';
    PALETTE.index = 1;
    return readPaletteGroups();
  }

  // ">" lists every command and setting, from any page, and a search covers them too. A row that is both shows once.
  var settings = readSettingsGroups();
  var ids = settings.flatMap(function (group) { return group[1].map(function (item) { return item.id; }); });
  var root = readRootGroups();
  root[0][1] = root[0][1].filter(function (item) { return !ids.includes(item.id); });
  // The commands come first, so "settings" leads to the page and not to "Reset settings".
  if (commandsOnly) root.pop();
  var groups = root.slice(0, 1).concat(settings, root.slice(1));
  if (!words.length) return groups;
  groups = groups.map(function (group) {
    return [group[0], group[1].filter(function (item) {
      var names = (item.options || item.colors || []).map(function (option) { return option[1]; });
      var text = [group[0], item.title, item.sub, item.words].concat(names).join(' ').toLowerCase();
      return words.every(function (word) { return text.includes(word); });
    })];
  });
  // Outside their page, downloads match by name and folder only, so "photos" does not list the whole history.
  var isInDownloads = PALETTE.view === 'downloads' || PALETTE.view === 'download';
  var downloads = readDownloadGroups().map(function (group) {
    return [group[0], group[1].filter(function (item) {
      var text = [item.title, item.words, isInDownloads ? item.sub : ''].join(' ').toLowerCase();
      return !item.isEmpty && words.every(function (word) { return text.includes(word); });
    })];
  });
  groups = (isInDownloads ? downloads.concat(groups) : groups.concat(downloads)).filter(function (group) { return group[1].length; });
  if (!commandsOnly) {
    groups.push(['Search', [{ id: 'search', icon: 'search', title: 'Search ImageFap for "' + query + '"', sub: 'Galleries', leaves: true, action: 'Search', run: function () { searchImageFap(query); } }]]);
  }
  return groups;
}

// ---------- Previews ----------
// A small page or viewer that follows the selected setting. The pictures are gradients.

function getPreviewPicture(i) {
  return 'style="background-image: linear-gradient(' + (120 + i * 23) + 'deg, hsl(' + (i * 47 + 200) % 360 + ' 45% 42%), hsl(' + (i * 47 + 260) % 360 + ' 50% 18%))"';
}

const PALETTE_PREVIEWS = {
  page: function () {
    var width = { comfortable: 130, compact: 100, cozy: 76 }[pfDensity] || 130;
    return '<div class="ds-preview tiles" style="--pv-tile: ' + width + 'px; --pv-gap: ' + pfGutterGap + 'px">' + Array.from({ length: 8 }, function (_, i) {
      return '<div class="ds-preview-tile' + (i === 1 ? ' on' : '') + '"><i ' + getPreviewPicture(i) + '></i><span>Gallery ' + (i + 1) + '</span></div>';
    }).join('') + '</div>';
  },
  profile: function () {
    return '<div class="ds-preview ife-pv-profile">' + (pfMaskProfileWallpaper ? '' : '<i class="wall" ' + getPreviewPicture(3) + '></i>') + '<i class="avatar" ' + getPreviewPicture(6) + '></i><span>Member name</span></div>';
  },
  slideshow: function () {
    return '<div class="ds-preview stage"><i class="photo" ' + getPreviewPicture(4) + '></i><i class="timer" style="--pv-wait: ' + pfSlideshowSpeed + 's"></i></div>';
  },
  filmstrip: function () {
    var isSlider = pfLightboxFilmstripView === 'scrubber';
    var size = { compact: 34, regular: 44, large: 56 }[pfLightboxFilmstripSize];
    var inside = isSlider ? '<i></i>' : [2, 3, 4, 5, 6].map(function (i) { return '<i' + (i === 4 ? ' class="on"' : '') + ' ' + getPreviewPicture(i) + '></i>'; }).join('');
    var strip = '<div class="strip' + (isSlider ? ' slider' : '') + (pfLightboxFilmstripVisibility === 'auto' ? ' fades' : '') + '" data-at="' + pfLightboxFilmstripPosition + '" style="--pv-thumb: ' + size + 'px">' + inside + '</div>';
    return '<div class="ds-preview stage"><i class="photo" ' + getPreviewPicture(4) + '></i>' + (pfLightboxFilmstripVisibility === 'hide' ? '' : strip) + '</div>';
  },
};

function renderFontPreview(font, isLogo) {
  loadFont(font);
  return '<div class="ds-preview font" style="--sample: ' + escapeIfeHtml(font.stack) + '">' + (isLogo
    ? '<div class="logo" style="font-weight: ' + font.weight + '">Image<span>Fap</span></div>'
    : '<b>Galleries 0123</b><p>The quick brown fox jumps over the lazy dog.</p>') + '</div>';
}

const PALETTE_SHORTCUTS = [
  [['Shift', 'Space'], 'Open or close the palette'], [['Left', 'Right'], 'Previous or next photo'], [['Space'], 'Start or pause the slideshow'],
  [['F'], 'Favorite'], [['O'], 'Photo info'], [['G'], 'All photos'], [['S'], 'Download'], [['A'], 'Original size'], [['V'], 'Gallery of a photo in a folder'],
  [['+', '-', '0'], 'Zoom in, out, reset'], [['Esc'], 'Back or close'],
];

function renderPaletteInfo(detail) {
  DS.info(detail, {
    icon: document.createRange().createContextualFragment(ifeIcon('info', 30)), name: 'Imagefap Enhancer', version: IFE_VERSION, shortcuts: PALETTE_SHORTCUTS,
    lines: [
      'An opinionated and, arguably, rather bloated userscript to enhance ImageFap\'s gooning experience.', 'Proudly vibecoded by crackfrog, Grok and Claude.',
      'Based on ImageFap GOD Mode 4.0.0 by Shawn Parker, MIT license.',
    ],
  });
}

function escapeIfeHtml(text) {
  return String(text).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}

// ---------- Rendering ----------

function buildPalette() {
  if (document.getElementById('ife-palette')) return;
  var root = document.createElement('div');
  root.id = 'ife-palette';
  root.className = 'ds-backdrop ds-root';
  root.innerHTML = `
    <div class="ds-panel" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="ds-panel-head">
        <button type="button" class="ife-icon-btn ife-pal-back" aria-label="Back">${ifeIcon('back')}</button>
        ${ifeIcon('command', 18)}
        <input type="text" id="ife-pal-input" placeholder="Search, or type &gt; to pick a mode" aria-label="Search or run a command" aria-controls="ife-pal-list" autocomplete="off" spellcheck="false">
        <span class="ds-panel-chip" hidden></span>
        <button type="button" class="ife-icon-btn ife-pal-close" aria-label="Close">${ifeIcon('x')}</button>
      </div>
      <div class="ds-panel-body">
        <div class="ds-list" id="ife-pal-list" role="listbox" aria-label="Results"></div>
        <div class="ds-detail"></div>
      </div>
      <div class="ds-panel-foot"></div>
    </div>`;
  document.documentElement.appendChild(root);
  var list = root.querySelector('.ds-list');
  var detail = root.querySelector('.ds-detail');

  root.addEventListener('mousedown', function (e) { if (e.target === root) closePalette(); });
  root.querySelector('.ife-pal-close').addEventListener('click', closePalette);
  root.querySelector('.ife-pal-back').addEventListener('click', stepOutOfPalette);
  root.querySelector('#ife-pal-input').addEventListener('input', function () {
    PALETTE.index = 0;
    PALETTE.armed = '';
    setPalettePane(false);
    list.scrollTop = 0;
    renderPalette();
  });

  list.addEventListener('click', function (e) {
    var row = e.target.closest('.ds-row');
    if (!row) return;
    if (Number(row.dataset.index) !== PALETTE.index) movePalette(Number(row.dataset.index), true);
    var item = PALETTE.items[PALETTE.index];
    var option = e.target.closest('[data-option]');
    if (option) {
      item.set((item.options || item.colors)[Number(option.dataset.option)][0]);
      renderPalette();
    } else if (!isAdjustable(item)) {
      runPaletteItem(item);
    }
    if (!item.isForm) focusPaletteInput();
  });
  detail.addEventListener('click', function (e) {
    if (!e.target.closest('[data-run]')) return;
    runPaletteItem(PALETTE.items[PALETTE.index]);
    focusPaletteInput();
  });
  detail.addEventListener('submit', function (e) {
    e.preventDefault();
    var problem = addCustomFont(e.target.elements.name.value.trim(), e.target.elements.url.value.trim(), PALETTE.view === 'logo');
    if (problem) {
      e.target.querySelector('[role="alert"]').textContent = problem;
      return;
    }
    setPalettePane(false);
    renderPalette();
    focusPaletteInput();
  });

  // The queue does not redraw under a pressed pointer, or the click would be lost.
  root.addEventListener('pointerdown', function () { PALETTE.pressed = true; });
  root.addEventListener('click', function () { setTimeout(refreshPaletteDownloads); });
  list.addEventListener('pointerdown', function (e) {
    if (!e.target.matches('.ds-range')) return;
    movePalette(Number(e.target.closest('.ds-row').dataset.index), true);
    PALETTE.dragging = true;
  });
  ['pointerup', 'pointercancel'].forEach(function (type) {
    window.addEventListener(type, function () {
      PALETTE.dragging = false;
      PALETTE.pressed = false;
    }, true);
  });
  list.addEventListener('input', function (e) {
    var index = Number(e.target.closest('.ds-row').dataset.index);
    if (index !== PALETTE.index) movePalette(index, true);
    setPaletteRange(PALETTE.items[index], Number(e.target.value));
  });
  // The first pointermove after a render comes from the list moving under a still pointer.
  list.addEventListener('pointermove', function (e) {
    if (PALETTE.dragging || e.pointerType !== 'mouse' || !e.movementX && !e.movementY) return;
    var row = e.target.closest('.ds-row');
    if (row && Number(row.dataset.index) !== PALETTE.index) movePalette(Number(row.dataset.index), true);
  });
}

function renderPaletteControl(item) {
  if (item.on !== undefined) return '<span class="ds-switch" role="switch" aria-label="' + item.title + '" aria-checked="' + item.on + '"><i></i></span>';
  if (item.options) {
    return '<span class="ds-seg" role="group" aria-label="' + item.title + '" style="--n:' + item.options.length + '"><i></i>' + item.options.map(function (option, i) {
      return '<button type="button" tabindex="-1" data-option="' + i + '" aria-pressed="' + (option[0] === item.value) + '">' + option[1] + '</button>';
    }).join('') + '</span>';
  }
  if (item.colors) {
    return item.colors.map(function (color, i) {
      return '<button type="button" class="ds-swatch" tabindex="-1" data-option="' + i + '" aria-pressed="' + (color[0] === item.value) + '" aria-label="' + color[1] + '" data-ife-tip="' + color[1] + '" style="--swatch: ' + color[2] + '"></button>';
    }).join('');
  }
  return item.view || item.isInfo || item.isForm ? ifeIcon('right', 14) : '';
}

function renderPalette() {
  var root = document.getElementById('ife-palette');
  var list = root.querySelector('.ds-list');
  var chip = root.querySelector('.ds-panel-chip');
  var isSearching = Boolean(root.querySelector('#ife-pal-input').value);
  var groups = readPaletteGroups();
  PALETTE.items = groups.flatMap(function (group) { return group[1]; });
  PALETTE.index = Math.min(PALETTE.index, Math.max(0, PALETTE.items.length - 1));
  chip.hidden = isSearching || !PALETTE.view;
  chip.textContent = PALETTE.view ? PALETTE_VIEWS[PALETTE.view].title : '';

  var i = 0;
  var scroll = list.scrollTop;
  // The same highlight stays in the list, so it slides from the row where it was.
  var highlight = list.querySelector('.ds-hl') || document.createElement('div');
  highlight.className = 'ds-hl';
  list.innerHTML = groups.map(function (group) {
    return (group[0] ? '<div class="ds-section">' + group[0] + '</div>' : '') + group[1].map(function (item) {
      if (item.hasOwnFont) loadFont(item.font);
      var title = item.hasOwnFont ? ' own-font" style="--row-font: ' + escapeIfeHtml(item.font.stack) + '; font-weight: ' + (item.font.weight || 600) : '';
      return '<div class="ds-row' + (PALETTE.armed === item.id ? ' armed' : '') + '" role="option" id="ife-row-' + i + '" data-index="' + (i++) + '">' +
        '<span class="ds-row-ico">' + ifeIcon(item.icon) + '</span>' +
        '<span class="ds-row-txt"><span class="ds-row-title' + title + '">' + escapeIfeHtml(item.title) + '</span>' + (item.sub ? '<span class="ds-row-sub">' + escapeIfeHtml(item.sub) + '</span>' : '') + '</span>' +
        '<span class="ds-row-end">' + renderPaletteControl(item) + '</span></div>';
    }).join('');
  }).join('') + (PALETTE.items.length ? '' : '<div class="ife-pal-empty">Nothing by that name.</div>');
  list.prepend(highlight);
  PALETTE.items.forEach(function (item, index) {
    if (item.min !== undefined) list.querySelector('#ife-row-' + index + ' .ds-row-end').append(DS.range(item.title, item, item.value));
  });
  list.scrollTop = scroll;
  movePalette(PALETTE.index, true);
}

function movePalette(index, keepScroll) {
  var root = document.getElementById('ife-palette');
  PALETTE.index = index;
  if (PALETTE.armed && PALETTE.items[index]?.id !== PALETTE.armed) {
    PALETTE.armed = '';
    renderPalette();
    return;
  }
  root.querySelectorAll('.ds-row').forEach(function (row, i) {
    row.classList.toggle('sel', i === index);
    row.setAttribute('aria-selected', String(i === index));
  });
  var selected = root.querySelector('.ds-row.sel');
  var highlight = root.querySelector('.ds-hl');
  root.querySelector('#ife-pal-input').setAttribute('aria-activedescendant', selected?.id || '');
  highlight.hidden = !selected;
  if (selected) highlight.style.transform = 'translateY(' + selected.offsetTop + 'px)';
  if (selected && !keepScroll) selected.scrollIntoView({ block: 'nearest' });
  renderPaletteDetail();
}

function renderPaletteDetail() {
  var root = document.getElementById('ife-palette');
  var detail = root.querySelector('.ds-detail');
  var item = PALETTE.items[PALETTE.index];
  var isSearching = Boolean(root.querySelector('#ife-pal-input').value);
  var keys = [];
  if (item) {
    var enter = item.on !== undefined ? 'Toggle' : item.options || item.colors ? 'Next' : item.view || item.isForm ? 'Open' : item.action;
    keys.push([['\u2191', '\u2193'], 'Move']);
    if (isAdjustable(item) && !hasPaletteQuery()) keys.push([['\u2190', '\u2192'], 'Change']);
    if (enter) keys.push([['Enter'], enter]);
  }
  DS.footer(root.querySelector('.ds-panel-foot'), keys, [[['Esc'], isSearching ? 'Clear' : PALETTE.view === 'review' ? 'Cancel' : PALETTE.view ? 'Back' : 'Close']]);

  if (!item) {
    detail.innerHTML = '';
  } else if (item.isInfo) {
    renderPaletteInfo(detail);
  } else if (item.isForm) {
    detail.innerHTML = '<div class="ds-detail-title">Add custom font</div><p>The name must match the font family in the stylesheet.</p><div class="ds-detail-actions">' +
      '<form class="ife-font-form"><label>Name<input name="name" type="text" maxlength="40" autocomplete="off" spellcheck="false"></label>' +
      '<label>Stylesheet address<input name="url" type="url" placeholder="https://" autocomplete="off" spellcheck="false"></label>' +
      '<p role="alert"></p><button type="submit" class="ife-btn">Add font</button></form></div>';
  } else {
    var text = item.detail || item.sub;
    detail.innerHTML = '<div class="ds-detail-title">' + escapeIfeHtml(item.title) + '</div>' + (text ? '<p>' + escapeIfeHtml(text) + '</p>' : '') +
      (item.font ? renderFontPreview(item.font, PALETTE.view === 'logo' || item.id === 'logo') : item.preview ? PALETTE_PREVIEWS[item.preview]() : '') +
      (item.action ? '<div class="ds-detail-actions"><button type="button" class="ife-btn' + (PALETTE.armed === item.id ? ' danger' : '') + '" tabindex="-1" data-run>' + item.action + '</button></div>' : '');
  }
}

// ---------- Actions ----------

// ">" alone picks a mode. The arrow keys still change the selected setting there.
function hasPaletteQuery() {
  return !/^>?\s*$/.test(document.getElementById('ife-pal-input').value);
}

function isAdjustable(item) {
  return Boolean(item.min !== undefined || item.options || item.colors);
}

// Updates the row in place, so a drag is never interrupted.
function setPaletteRange(item, value) {
  item.value = Math.max(item.min, Math.min(item.max, value));
  item.set(item.value);
  DS.setRange(document.querySelector('#ife-row-' + PALETTE.index + ' .ds-range'), item.value);
  renderPaletteDetail();
}

function nudgePaletteItem(item, by, wraps) {
  if (item.min !== undefined) return setPaletteRange(item, item.value + by * item.step);
  var options = item.options || item.colors;
  var at = options.findIndex(function (option) { return option[0] === item.value; }) + by;
  at = wraps ? (at + options.length) % options.length : Math.max(0, Math.min(options.length - 1, at));
  item.set(options[at][0]);
  renderPalette();
}

function runPaletteItem(item) {
  if (!item || item.min !== undefined) return;
  if (item.view) {
    if (item.view === 'download') PALETTE.target = item.id;
    return openPaletteView(item.view);
  }
  if (item.isInfo || item.isForm) {
    // On a phone the detail pane takes the place of the list.
    setPalettePane(true);
    document.querySelector('#ife-palette .ife-font-form input')?.focus();
    return;
  }
  if (isAdjustable(item)) return nudgePaletteItem(item, 1, true);
  if (item.leaves) closePalette();
  if (item.on !== undefined) item.set(!item.on);
  else item.run?.();
  if (PALETTE.open) {
    renderPalette();
    focusPaletteInput();
  }
}

function openPaletteView(view) {
  PALETTE.returnTo[view] = PALETTE.items[PALETTE.index].id;
  PALETTE.view = view;
  PALETTE.index = 1;
  document.getElementById('ife-pal-input').value = '';
  document.querySelector('.ds-list').scrollTop = 0;
  renderPalette();
}

function leavePaletteView() {
  var from = PALETTE.view;
  PALETTE.view = PALETTE_VIEWS[from].parent || null;
  renderPalette();
  movePalette(Math.max(0, PALETTE.items.findIndex(function (item) { return item.id === PALETTE.returnTo[from]; })));
}

// One step out: the pane on a phone, the search, the view, then the palette.
function stepOutOfPalette() {
  var root = document.getElementById('ife-palette');
  var input = root.querySelector('#ife-pal-input');
  if (PHONE_LAYOUT.matches && root.querySelector('.ds-panel').classList.contains('drill')) {
    setPalettePane(false);
  } else if (input.value) {
    input.value = '';
    PALETTE.index = 0;
    renderPalette();
  } else if (PALETTE.view && PALETTE.view !== 'review') {
    leavePaletteView();
  } else {
    closePalette();
  }
}

// A phone shows one pane at a time: the list, or the right side.
function setPalettePane(isDetail) {
  document.querySelector('#ife-palette .ds-panel').classList.toggle('drill', isDetail);
}

function focusPaletteInput() {
  if (PALETTE.open && !window.matchMedia('(hover: none)').matches) document.getElementById('ife-pal-input').focus();
}

// Opens on the page and the row where it was closed.
function openPalette() {
  if (PALETTE.open || document.querySelector('dialog[open]')) return;
  buildPalette();
  restorePersistentDownloadHistory();
  PALETTE.open = true;
  PALETTE.returnFocus = document.activeElement;
  renderPalette();
  document.documentElement.classList.add('ife-pal-open');
  document.getElementById('ife-palette').classList.add('open');
  focusPaletteInput();
}

function openDownloadQueue() {
  PALETTE.view = 'downloads';
  PALETTE.index = 1;
  PALETTE.returnTo.downloads = 'queue';
  openPalette();
}

function closePalette() {
  if (!PALETTE.open) return;
  endDownloadReview();
  var root = document.getElementById('ife-palette');
  var input = root.querySelector('#ife-pal-input');
  PALETTE.open = false;
  PALETTE.armed = '';
  if (input.value) PALETTE.index = 0;
  input.value = '';
  root.classList.remove('open');
  setPalettePane(false);
  document.documentElement.classList.remove('ife-pal-open');
  if (root.contains(document.activeElement)) document.activeElement.blur();
  if (PALETTE.returnFocus?.isConnected) PALETTE.returnFocus.focus({ preventScroll: true });
}

function setupPalette() {
  DS.bindTips('data-ife-tip');
  var applyPhoneLayout = function () { document.documentElement.classList.toggle('ds-mobile', PHONE_LAYOUT.matches); };
  PHONE_LAYOUT.addEventListener('change', applyPhoneLayout);
  applyPhoneLayout();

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
    var item = PALETTE.items[PALETTE.index];
    if (e.target.closest?.('.ife-font-form')) {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      setPalettePane(false);
      focusPaletteInput();
    } else if (toggle) {
      e.preventDefault();
      closePalette();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      stepOutOfPalette();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && count) {
      e.preventDefault();
      movePalette((PALETTE.index + (e.key === 'ArrowDown' ? 1 : -1) + count) % count);
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !hasPaletteQuery() && item && isAdjustable(item)) {
      e.preventDefault();
      nudgePaletteItem(item, e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === 'Backspace' && !document.getElementById('ife-pal-input').value && PALETTE.view) {
      e.preventDefault();
      leavePaletteView();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) runPaletteItem(item);
    } else if (e.key === 'Tab') {
      e.preventDefault();
    }
  }, true);
}
