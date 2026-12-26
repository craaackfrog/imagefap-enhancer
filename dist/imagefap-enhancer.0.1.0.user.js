// ==UserScript==
// @name         Imagefap Enhancer
// @namespace    http://tampermonkey.net/
// @version      0.1.0
// @description  Restyles ImageFap with a dark glass theme and one accent color
// @author       crackfrog
// @updateURL    https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js
// @downloadURL  https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js
// @match        https://imagefap.com/*
// @match        https://www.imagefap.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=imagefap.com
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
  'use strict';

  if (window.__ifeLoaded) return;
  window.__ifeLoaded = true;

  const VERSION = '0.1.0';

  /* ==========================================================================
   * tokens: every visual value lives here, copied from docs/design-system/ds-tokens.css.
   * Site selectors read these variables and never hold raw values.
   * ======================================================================== */
  const CSS_TOKENS = `
:root {
  /* User settings. Set them from JS: root.style.setProperty('--ife-accent', value) */
  --ife-accent: #f97316;              /* presets: #f97316 #ff24af #22d3ee #a78bfa */
  --ife-on-accent: #111;
  --ife-font: system-ui, sans-serif;  /* always keep the fallbacks */
  --ife-mo: 1;                        /* motion multiplier: 100 / speed percent (200% speed = .5) */
  --ife-blur: 12px;

  /* Accent surfaces: always derived, never typed by hand */
  --ife-accent-soft: color-mix(in srgb, var(--ife-accent) 14%, transparent);  /* current page, drop target */
  --ife-accent-sel: color-mix(in srgb, var(--ife-accent) 22%, transparent);   /* selected row, switch on, chip on */
  --ife-accent-line: color-mix(in srgb, var(--ife-accent) 60%, transparent);  /* border of anything "on" */

  /* Neutrals */
  --ife-bg-input: #0f0f14;
  --ife-bg-0: #0f0f0f;
  --ife-bg-1: #161616;
  --ife-bg-2: #1a1a1a;
  --ife-bg-3: #262626;
  --ife-bg-media: #0a0a0c;
  --ife-bg-dialog: #17171d;
  --ife-line-1: #2a2a2a;
  --ife-line-2: #333;
  --ife-line-3: #3a3a3a;
  --ife-line-glass: rgba(255, 255, 255, .10);
  --ife-line-glass-strong: rgba(255, 255, 255, .14);
  --ife-text-0: #fff;
  --ife-text-1: #ddd;
  --ife-text-2: #bbb;
  --ife-text-3: #9a9aa6;
  --ife-text-4: #888;
  --ife-text-5: #666;

  /* White veils: fills that sit on glass or on the page */
  --ife-veil-1: rgba(255, 255, 255, .04);  /* card, tile */
  --ife-veil-2: rgba(255, 255, 255, .08);  /* hover, quiet pill */
  --ife-veil-3: rgba(255, 255, 255, .12);  /* bar track */

  /* Glass surfaces */
  --ife-glass-panel: rgba(18, 18, 18, .97);  /* command palette */
  --ife-glass-menu: rgba(18, 18, 22, .96);   /* dropdowns */
  --ife-glass-card: rgba(18, 18, 22, .78);   /* detail card, sidebar */
  --ife-glass-bar: rgba(24, 24, 28, .78);    /* sticky search bar */
  --ife-glass-btn: rgba(16, 16, 19, .85);    /* round buttons over media */
  --ife-glass-tip: rgba(20, 20, 26, .97);    /* tooltip */

  /* Semantic */
  --ife-pink: #f472b6;                       /* favorites only */
  --ife-pink-tint: rgba(236, 72, 153, .20);
  --ife-gold: #facc15;                       /* the "+1" next to a star */
  --ife-error-bg: #7f1d1d;
  --ife-error-line: #ef4444;
  --ife-error-icon: #fecaca;
  --ife-error-text: #fca5a5;                 /* inline error text */

  /* Category colors: only for content types, only through --tc (see the .ds-tag recipe) */
  --ife-cat-1: #ffdf80;
  --ife-cat-2: #ff99c7;
  --ife-cat-3: #d258ff;
  --ife-cat-4: #4aff26;
  --ife-cat-5: #ff9000;
  --ife-cat-6: #ff3b3b;

  /* Radius */
  --ife-r-pill: 999px;
  --ife-r-card: 20px;    /* floating detail card, dropdown under the search bar */
  --ife-r-sheet: 18px;   /* bottom sheets, top corners only */
  --ife-r-box: 16px;     /* media stage, menus, sidebar, page cards, dialog */
  --ife-r-panel: 14px;   /* command palette, inner cards */
  --ife-r-lg: 12px;      /* thumbnails, toasts, text fields */
  --ife-r-md: 10px;      /* menu items, tooltips, bar rows */
  --ife-r-sm: 8px;       /* buttons, icon boxes, sidebar rows */
  --ife-r-key: 6px;      /* keyboard keys */

  /* Elevation */
  --ife-shadow-panel: 0 24px 64px rgba(0, 0, 0, .8);
  --ife-shadow-media: 0 0 0 1px rgba(255, 255, 255, .14), 0 32px 80px rgba(0, 0, 0, .65);
  --ife-shadow-card: 0 8px 24px rgba(0, 0, 0, .5), 0 24px 60px rgba(0, 0, 0, .5);
  --ife-shadow-bar: 0 12px 40px rgba(0, 0, 0, .5);
  --ife-shadow-tip: 0 8px 24px rgba(0, 0, 0, .5);

  /* Motion: one easing, five durations */
  --ife-ease: cubic-bezier(.16, 1, .3, 1);
  --ife-t-tap: calc(120ms * var(--ife-mo));
  --ife-t-hover: calc(180ms * var(--ife-mo));
  --ife-t-enter: calc(300ms * var(--ife-mo));
  --ife-t-move: calc(450ms * var(--ife-mo));
  --ife-t-celebrate: calc(700ms * var(--ife-mo));

  /* Density */
  --ife-row-h: 56px;
  --ife-head-h: 26px;
  --ife-btn-h: 34px;
  --ife-tile-w: 190px;
  --ife-card-w: min(400px, 92vw);
  --ife-card-gap: 16px;

  /* Layers */
  --ife-z-top: 2147483647;
}
`;

  /* ==========================================================================
   * init
   * ======================================================================== */
  const style = document.createElement('style');
  style.id = 'ife-styles';
  style.textContent = CSS_TOKENS;
  document.head.appendChild(style);
  console.log('Imagefap Enhancer ' + VERSION + ' loaded');
})();
