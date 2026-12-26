
// ===================== [SHARED UI] =====================

// Lucide icons (ISC license), drawn with currentColor.
const IFE_ICONS = {
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  save: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  saveAll: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M12 10v6M9 13l3 3 3-3"/>',
  zoomIn: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35M11 8v6M8 11h6"/>',
  zoomOut: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35M8 11h6"/>',
  original: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  play: '<path d="m6 3 14 9-14 9Z"/>',
  pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  filmstrip: '<rect x="3" y="3" width="18" height="11" rx="2"/><path d="M4 21h1M9 21h1M14 21h1M19 21h1M4 18h1M9 18h1M14 18h1M19 18h1"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  command: '<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 22V12h6v10"/>',
  images: '<path d="M18 22H4a2 2 0 0 1-2-2V6"/><path d="m22 13-1.3-1.3a2.4 2.4 0 0 0-3.4 0L11 18"/><circle cx="12" cy="8" r="2"/><rect x="6" y="2" width="16" height="16" rx="2"/>',
  video: '<path d="m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.87a.5.5 0 0 0-.75-.43L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  shuffle: '<path d="m18 14 4 4-4 4M18 2l4 4-4 4M2 18h1.97a4 4 0 0 0 3.3-1.7l5.46-8.6a4 4 0 0 1 3.3-1.7H22M2 6h1.97a4 4 0 0 1 3.6 2.2M22 18h-6.04a4 4 0 0 1-3.3-1.8l-.36-.45"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  bell: '<path d="M10.27 21a2 2 0 0 0 3.46 0M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2a10 10 0 1 0 0 20c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.83-.44-1.12-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.56-2.5 5.56-5.55C22 6 17.5 2 12 2Z"/>',
  rows: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M21 9H3M21 15H3"/>',
  gap: '<path d="M12 3v18M3 6v12M21 6v12M7 12h2M15 12h2"/>',
  pointer: '<path d="m4 4 7.07 17 2.51-7.39L21 11.07Z"/>',
  wallpaper: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  blur: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20"/>',
  type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
  feed: '<path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  pen: '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  back: '<path d="m12 19-7-7 7-7M19 12H5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
};

function ifeIcon(name, size = 16) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IFE_ICONS[name]}</svg>`;
}

// A slider with its value beside it. `range` has min, max, step and unit.
function renderIfeRange(label, range, value) {
  return `<input type="range" class="ife-range" tabindex="-1" aria-label="${label}" min="${range.min}" max="${range.max}" step="${range.step}" value="${value}" data-unit="${range.unit}" style="--fill: ${(value - range.min) / (range.max - range.min) * 100}%"><span class="ife-range-value">${value}${range.unit}</span>`;
}

function updateIfeRange(input, value) {
  input.value = value;
  input.style.setProperty('--fill', (value - input.min) / (input.max - input.min) * 100 + '%');
  input.nextElementSibling.textContent = value + input.dataset.unit;
}

function ifeIconButton(id, icon, label) {
  return `<button type="button" class="ife-icon-btn" id="${id}" aria-label="${label}" data-ife-tip="${label}">${ifeIcon(icon)}</button>`;
}

// Changes what an icon button means: its icon, its name and its tooltip.
function setIfeButton(button, label, icon) {
  button.setAttribute('aria-label', label);
  button.dataset.ifeTip = label;
  if (icon) button.innerHTML = ifeIcon(icon);
}

// One shared tooltip, for the mouse and for keyboard focus. Hosts carry data-ife-tip.
function setupIfeTips() {
  var tip = document.createElement('div');
  tip.className = 'ife-tip';
  tip.hidden = true;
  document.documentElement.appendChild(tip);
  var host = null;
  var timer = null;

  function hide() {
    clearTimeout(timer);
    host = null;
    tip.hidden = true;
  }
  function show() {
    if (!host?.isConnected) return hide();
    tip.textContent = host.dataset.ifeTip;
    tip.hidden = false;
    var box = host.getBoundingClientRect();
    var top = box.top - tip.offsetHeight - 8;
    tip.style.top = (top < 8 ? box.bottom + 8 : top) + 'px';
    tip.style.left = Math.max(8, Math.min(box.left + (box.width - tip.offsetWidth) / 2, document.documentElement.clientWidth - tip.offsetWidth - 8)) + 'px';
  }
  function aim(target) {
    var next = target.closest?.('[data-ife-tip]') || null;
    if (next === host) return;
    hide();
    if (!next) return;
    host = next;
    timer = setTimeout(show, 400);
  }

  document.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') aim(e.target); }, true);
  document.documentElement.addEventListener('pointerleave', hide);
  document.addEventListener('focusin', function (e) { if (e.target.matches('[data-ife-tip]:focus-visible')) aim(e.target); }, true);
  document.addEventListener('focusout', hide, true);
  ['pointerdown', 'keydown', 'wheel'].forEach(function (type) {
    window.addEventListener(type, hide, { capture: true, passive: true });
  });
}
