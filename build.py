#!/usr/bin/env python3
"""Build dist/imagefap-enhancer.<version>.user.js from the upstream script plus our visual changes.

upstream/god-mode.user.js is Shawn Parker's script, byte for byte. To update it, replace that file and
run the tests. Every patch below names the exact text it changes, and the build stops if upstream moved it.
"""
import pathlib, re, sys

root = pathlib.Path(__file__).parent


def read(*parts):
    return root.joinpath(*parts).read_bytes().decode('utf-8')


def swap(code, old, new, count=1):
    found = code.count(old)
    if found != count:
        sys.exit(f'Upstream changed: expected {count} of this text, found {found}:\n{old}')
    return code.replace(old, new)


header, tokens, theme = read('src', 'header.js'), read('src', 'tokens.css'), read('src', 'theme.css')
version = re.search(r'^// @version\s+(\S+)', header, re.M).group(1)
accent = re.search(r'--ife-accent: #([0-9a-f]{6});', tokens).group(1).upper()
page = re.search(r'--ife-bg-0: (#[0-9a-f]{6});', tokens).group(1)
if re.search(r'[`\\]|\$\{', tokens + theme):
    sys.exit('The CSS goes inside a JavaScript template: no backticks, backslashes or ${')

upstream_header, code = re.split(r'(?<=// ==/UserScript==)\n', read('upstream', 'god-mode.user.js'), maxsplit=1)
upstream_version = re.search(r'^// @version\s+(\S+)', upstream_header, re.M).group(1)

# --- Stylesheet: raw radii, easings and fonts become tokens, then our CSS goes last. ---
start, end = code.index('<style id="pf-godmode-styles">'), code.index('</style>')
css = code[start:end]
css = re.sub(r'(border-radius:\s*)[4-8]px(?=\s*(?:!important\s*)?;)', r'\1var(--ife-r-sm)', css)
css = re.sub(r'(border-radius:\s*)(?:9|10)px(?=\s*(?:!important\s*)?;)', r'\1var(--ife-r-md)', css)
css = re.sub(r'transition:[^;{}]+;', lambda m: re.sub(r'\bease(?:-in-out|-out|-in)?\b', 'var(--ife-ease)', m[0]), css)
css = re.sub(r'''font-family:\s*["']Victor Mono["'], monospace''', 'font-family: var(--ife-font)', css)
code = code[:start] + css + tokens + theme + code[end:]

# --- Web fonts: the theme uses the system font, so nothing is requested from Google Fonts. ---
code, links = re.subn(r'<link [^>]*https://fonts\.(?:googleapis|gstatic)\.com[^>]*>\n', '', code)
if links != 3:
    sys.exit(f'Upstream changed: expected 3 font links, found {links}')

# --- Dark Glass theme: registered next to the upstream themes and used by default. ---
code = swap(code, "GM_getValue('pfSiteTheme', 'royalpink')", "GM_getValue('pfSiteTheme', 'glass')", 2)
code = swap(code, "pfSiteTheme = 'royalpink';", "pfSiteTheme = 'glass';")
code = swap(code, 'var PF_THEMES = {\n', f'''var PF_THEMES = {{
  glass: {{
    svg: '{accent}',
    tokens: {{
      '--if-bg-base': 'var(--ife-bg-0)',
      '--if-bg-surface': 'var(--ife-bg-2)',
      '--if-text-main': 'var(--ife-text-1)',
      '--if-color-primary': 'var(--ife-accent)',
      '--if-color-secondary': 'var(--ife-accent)',
      '--if-color-900': 'var(--ife-on-accent)',
      '--if-color-100': 'var(--ife-text-0)',
    }},
  }},
''')
code = swap(code, "    'default',\n    'aurora',\n", "    'glass',\n    'default',\n    'aurora',\n")
code = swap(code, "      default: 'Pink Blush',\n", "      glass: 'Dark Glass',\n      default: 'Pink Blush',\n")
code = swap(code, 'id="pf-tag-theme">Royal Pink<', 'id="pf-tag-theme">Dark Glass<')
code = swap(code, '<div class="pf-uui-theme-grid">\n', '''<div class="pf-uui-theme-grid">
            <div class="pf-uui-theme-card" data-opt-cat="theme" data-opt-val="glass">
              <span class="pf-uui-swatch pf-swatch-glass"></span>
              <span class="pf-uui-theme-name">Dark Glass</span>
            </div>
''')
code = swap(code, "style.backgroundColor = '#0b0f19'", f"style.backgroundColor = '{page}'")

notice = f'/*\nBased on ImageFap GOD Mode {upstream_version} by Shawn Parker: https://sleazyfork.org/en/scripts/593471\n\n{read("LICENSE").strip()}\n*/\n'
out = root / 'dist' / f'imagefap-enhancer.{version}.user.js'
out.parent.mkdir(exist_ok=True)
out.write_bytes((header + '\n' + notice + code).encode('utf-8'))
# Same file under a name that never changes: the address Tampermonkey checks for updates.
(out.parent / 'imagefap-enhancer.user.js').write_bytes(out.read_bytes())
print(out.relative_to(root))
