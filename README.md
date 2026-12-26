# Imagefap Enhancer

A userscript that restyles ImageFap with a dark glass theme and one accent color.

It is a fork of [ImageFap GOD Mode](https://sleazyfork.org/en/scripts/593471-imagefap-god-mode-complete-website-revamp) by Shawn Parker, who wrote the features: the viewer, the gallery layouts and the downloader. This version changes only how it looks. Shawn's own themes are still in Preferences.

ImageFap is an adult site. This script is for adults only, and it is not affiliated with ImageFap.

**Status:** early. The colors, font, corners and buttons follow the new design. Individual pages have not been adjusted yet.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/). In Chrome and other Chromium browsers, also [allow it to run user scripts](https://www.tampermonkey.net/faq.php?q=Q209).
2. Open **[imagefap-enhancer.user.js](https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js)** and confirm the install.
3. Turn off ImageFap GOD Mode if you have it. The two cannot run together.
4. Open or reload ImageFap.

Tampermonkey checks the same address for updates.

## Development

| Path | What it is |
|---|---|
| `upstream/` | The original script, unchanged. |
| `src/` | The header, the design tokens and the theme. |
| `build.py` | Joins them and applies the visual patches. |
| `dist/` | The built script. Do not edit it by hand. |
| `tests/` | Build and theme tests. |
| `docs/design-system/` | The design system the theme follows. |

You need Python 3 and Node.js. Set up the tests once with `npm install` and `npx playwright install chromium`.

1. Edit `src/` or `build.py`.
2. Bump `@version` in `src/header.js`.
3. Run `npm test`. It builds the script and then tests it.
4. Commit `src/` and `dist/` together.

To take a new upstream version, replace `upstream/god-mode.user.js` and run `npm test`. The build stops if a patch no longer fits.

## License

MIT, as the original. See [LICENSE](LICENSE).
