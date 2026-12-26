// ===================== [FONTS] =====================
// The same fonts as Realbooru Enhancer: one for the interface, one for the logo, and fonts added by name and stylesheet.

// The installed font wins. The web font backs it up: Open Sans, Nunito Sans, Arimo and Gelasio stand in for fonts that are not free.
const FONTS = {
  'system-ui': { name: 'System UI', stack: 'system-ui, sans-serif' },
  Inter: { stack: 'Inter, system-ui, sans-serif', web: 'Inter:wght@400;500;600;700;900' },
  Roboto: { stack: 'Roboto, system-ui, sans-serif', web: 'Roboto:wght@400;500;700' },
  'Segoe UI': { stack: "'Segoe UI', 'Open Sans', system-ui, sans-serif", web: 'Open+Sans:wght@400;600;700' },
  Arial: { stack: 'Arial, Arimo, system-ui, sans-serif', web: 'Arimo:wght@400;700' },
  Verdana: { stack: "Verdana, 'Nunito Sans', system-ui, sans-serif", web: 'Nunito+Sans:wght@400;600;700' },
  Georgia: { stack: 'Georgia, Gelasio, serif', web: 'Gelasio:wght@400;600;700' },
  monospace: { name: 'Monospace', stack: "'JetBrains Mono', monospace", web: 'JetBrains+Mono:wght@400;600' },
};
const LOGO_FONTS = {
  interface: { name: 'Same as the interface', stack: 'var(--ife-font)', weight: 700 },
  helvetica: { name: 'Helvetica Black', stack: "'Helvetica Neue', Helvetica, Inter, Arial, sans-serif", weight: 900, web: 'Inter:wght@400;500;600;700;900' },
  futura: { name: 'Futura Heavy', stack: "Futura, 'Century Gothic', Jost, sans-serif", weight: 800, web: 'Jost:wght@500;800' },
};
const FONT_NAME = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,39}$/;
const FONT_URL = /^https:\/\/[^\s"'<>]{4,500}$/;

var customFonts = readCustomFonts();
var pfFont = GM_getValue('pfFont', 'system-ui');
var pfLogoFont = GM_getValue('pfLogoFont', 'interface');
const loadedFontSheets = new Set();

function readCustomFonts() {
  try {
    return JSON.parse(GM_getValue('pfCustomFonts', '[]')).filter(function (font) { return FONT_NAME.test(font.name) && FONT_URL.test(font.url); });
  } catch (e) {
    return [];
  }
}

// A stored value is a key of `list`, or "custom:" and a name.
function getFont(list, value) {
  var custom = customFonts.find(function (font) { return 'custom:' + font.name === value; });
  if (custom) return { name: custom.name, stack: "'" + custom.name + "', system-ui, sans-serif", weight: 800, sheet: custom.url };
  return list[value] || Object.values(list)[0];
}

function loadFont(font) {
  var url = font.sheet || (font.web && 'https://fonts.googleapis.com/css2?family=' + font.web + '&display=swap');
  if (!url || loadedFontSheets.has(url)) return;
  loadedFontSheets.add(url);
  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = url;
  (document.head || document.documentElement).appendChild(link);
}

function applyFonts() {
  var font = getFont(FONTS, pfFont);
  var logo = getFont(LOGO_FONTS, pfLogoFont);
  loadFont(font);
  loadFont(logo);
  var style = document.documentElement.style;
  style.setProperty('--ife-font', font.stack);
  style.setProperty('--ife-logo-font', logo.stack);
  style.setProperty('--ife-logo-weight', logo.weight);
}

function setFont(value) {
  pfFont = value;
  GM_setValue('pfFont', value);
  applyFonts();
}

function setLogoFont(value) {
  pfLogoFont = value;
  GM_setValue('pfLogoFont', value);
  applyFonts();
}

// Returns what is wrong, or an empty string once the font is added and in use.
function addCustomFont(name, url, isLogo) {
  if (!FONT_NAME.test(name)) return 'Use 1 to 40 letters, digits, spaces, _ or -.';
  if (!FONT_URL.test(url)) return 'The address must start with https:// and contain no spaces.';
  if (customFonts.some(function (font) { return font.name === name; })) return 'A custom font has that name already.';
  if (customFonts.length >= 20) return 'The limit is 20 custom fonts. Remove one first.';
  customFonts.push({ name: name, url: url });
  GM_setValue('pfCustomFonts', JSON.stringify(customFonts));
  (isLogo ? setLogoFont : setFont)('custom:' + name);
  return '';
}

function removeCustomFont(name) {
  customFonts = customFonts.filter(function (font) { return font.name !== name; });
  GM_setValue('pfCustomFonts', JSON.stringify(customFonts));
  if (pfFont === 'custom:' + name) setFont('system-ui');
  if (pfLogoFont === 'custom:' + name) setLogoFont('interface');
}

function getFontOptions(list) {
  return Object.keys(list).concat(customFonts.map(function (font) { return 'custom:' + font.name; })).map(function (value) {
    var font = getFont(list, value);
    return [value, font.name || value, null, font];
  });
}
