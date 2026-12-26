// Accent presets. Every other color is a token in styles/00-tokens.css.
var PF_THEMES = {
  orange: { name: 'Orange', color: '#f97316' },
  pink: { name: 'Pink', color: '#ff24af' },
  cyan: { name: 'Cyan', color: '#22d3ee' },
  violet: { name: 'Violet', color: '#a78bfa' },
};

function buildSvgIconUri(hex, kind) {
  var stroke = '%23' + hex;
  if (kind === 'pause') {
    return (
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cg fill='none' stroke='" +
      stroke +
      "' stroke-linecap='round' stroke-width='1.8'%3E%3Cpath d='M2 18C2 19.8856 2 20.8284 2.58579 21.4142C3.17157 22 4.11438 22 6 22C7.88562 22 8.82843 22 9.41421 21.4142C10 20.8284 10 19.8856 10 18V6C10 4.11438 10 3.17157 9.41421 2.58579C8.82843 2 7.88562 2 6 2C4.11438 2 3.17157 2 2.58579 2.58579C2 3.17157 2 4.11438 2 6V14'/%3E%3Cpath d='M22 6C22 4.11438 22 3.17157 21.4142 2.58579C20.8284 2 19.8856 2 18 2C16.1144 2 15.1716 2 14.5858 2.58579C14 3.17157 14 4.11438 14 6V18C14 19.8856 14 20.8284 14.5858 21.4142C15.1716 22 16.1144 22 18 22C19.8856 22 20.8284 22 21.4142 21.4142C22 20.8284 22 19.8856 22 18V10'/%3E%3C/g%3E%3C/svg%3E\")"
    );
  }
  return (
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='" +
    stroke +
    "' stroke-linecap='round' stroke-width='1.8' d='M3 12L3 18.9671C3 21.2763 5.53435 22.736 7.59662 21.6145L10.7996 19.8727M3 8L3 5.0329C3 2.72368 5.53435 1.26402 7.59661 2.38548L20.4086 9.35258C22.5305 10.5065 22.5305 13.4935 20.4086 14.6474L14.0026 18.131'/%3E%3C/svg%3E\")"
  );
}

function applySiteTheme() {
  if (!PF_THEMES[pfSiteTheme]) pfSiteTheme = 'orange';
  var color = PF_THEMES[pfSiteTheme].color;
  document.documentElement.style.setProperty('--ife-accent', color);

  // Data URIs cannot read CSS variables, so the video player icons are written per accent.
  var style = document.getElementById('pf-theme-styles');
  if (!style) {
    style = document.createElement('style');
    style.id = 'pf-theme-styles';
    document.head.appendChild(style);
  }
  style.textContent = `
    .video-js .vjs-big-play-button:before,
    .video-js.vjs-paused .vjs-play-control:before,
    .video-js .vjs-play-control.vjs-paused:before,
    .video-js:not(.vjs-playing) .vjs-play-control:before {
      background-image: ${buildSvgIconUri(color.slice(1), 'play')} !important;
    }
    .video-js.vjs-playing .vjs-play-control:before,
    .video-js .vjs-play-control.vjs-playing:before {
      background-image: ${buildSvgIconUri(color.slice(1), 'pause')} !important;
    }
  `;
}

function applyDensity() {
  var scale, space, radius, avatar, font;
  switch (pfDensity) {
    case 'compact':
      scale = 0.75; space = 0.75; radius = 0.75; avatar = 0.75; font = 0.90;
      break;
    case 'cozy':
      scale = 0.50; space = 0.50; radius = 0.50; avatar = 0.50; font = 0.80;
      break;
    default: // comfortable
      scale = 1; space = 1; radius = 1; avatar = 1; font = 1;
      break;
  }

  var root = document.documentElement;
  root.style.setProperty('--density-scale', scale);
  root.style.setProperty('--density-space', space);
  root.style.setProperty('--density-radius', radius);
  root.style.setProperty('--density-avatar', avatar);
  root.style.setProperty('--density-font', font);
  root.setAttribute('data-density', pfDensity);

  if (document.body) {
    document.body.classList.toggle('pf-density-comfortable', pfDensity === 'comfortable');
    document.body.classList.toggle('pf-density-compact', pfDensity === 'compact');
    document.body.classList.toggle('pf-density-cozy', pfDensity === 'cozy');
    document.body.setAttribute('data-density', pfDensity);
  }
}

function applyGutterGap() {
  document.documentElement.style.setProperty('--pf-gutter-gap', pfGutterGap + 'px');
}


const PAGE_REQUEST_DELAY_MS = 900;
const MAX_RETRIES = 1;

var currentGalleryTitle = '';
var currentGalleryPageUrl = '';
var isCurrentGalleryFullyLoaded = false;
var isGalleryShown = false;
var galleryFetchSessionId = 0;
var galleryLaunchId = 0;

/* =========================================================
   #44 Members Directory — Source-backed command bar and member grid
   URL: https://www.imagefap.com/profiles.php
   ========================================================= */
