# Imagefap Enhancer

A userscript that restyles ImageFap with a dark glass theme and one accent color.

ImageFap is an adult site. This script is for adults only, and it is not affiliated with ImageFap.

**Status:** early. Version 0.1.0 only loads the design tokens and does not change how the site looks yet.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/). In Chrome and other Chromium browsers, also [allow it to run user scripts](https://www.tampermonkey.net/faq.php?q=Q209).
2. Open **[imagefap-enhancer.user.js](https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js)** and confirm the install.
3. Open or reload ImageFap.

Tampermonkey checks the same address for updates.

## Development

| Path | What it is |
|---|---|
| `src/` | The script, split by area. Files are joined in name order. |
| `dist/` | The built script. Do not edit it by hand. |
| `tests/` | Build, header and token checks. |
| `docs/design-system/` | The design system the theme follows. |

You need Python 3 and Node.js.

1. Edit a file in `src/`.
2. Bump the version in `src/00-header.js`, both `@version` and `VERSION`.
3. Run `npm test`. It builds the script and then tests it.
4. Commit `src/` and `dist/` together.
