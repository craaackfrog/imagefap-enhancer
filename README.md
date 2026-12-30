# Imagefap Enhancer

A userscript that restyles ImageFap with a dark glass theme and one accent color.

It is a fork of [ImageFap GOD Mode](https://sleazyfork.org/en/scripts/593471-imagefap-god-mode-complete-website-revamp) by Shawn Parker, who wrote the features: the viewer, the gallery layouts and the downloader. This version starts from 4.0.0, rewrites the interface and does not follow later releases of the original. Shawn's themes are replaced by one theme with four accent colors.

ImageFap is an adult site. This script is for adults only, and it is not affiliated with ImageFap.

**Status:** early. The header, home, search, gallery, profile, newsfeed, favorites, members, clubs, categories, single photo page, photo viewer and settings are rewritten. Videos, blogs and the forum still have the old layout with the new colors.

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/). In Chrome and other Chromium browsers, also [allow it to run user scripts](https://www.tampermonkey.net/faq.php?q=Q209).
2. Open **[imagefap-enhancer.user.js](https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js)** and confirm the install.
3. Turn off ImageFap GOD Mode if you have it. The two cannot run together.
4. Open or reload ImageFap.

Tampermonkey checks the same address for updates.

## Endless lists

A gallery loads all of its photos by itself. Search, members, clubs and folders load more as you scroll, and going back returns you to the same place.

A favorites folder of single photos opens in the viewer as one album. Press **V** to go to the gallery of a photo.

## Command palette

Press **Shift+Space** on any page to go to a section, search or change a setting. Every setting is under **Settings**, the search finds each one by name, and **>** lists them all. **Queue and history** shows what is downloading, waiting and done, and its search finds a gallery by name. Each gallery is saved as one zip; **One zip per gallery** in the settings turns that off. **Select** on a search, a Galleries page or a favorites folder picks several galleries at once. On touch screens, use the round button in the corner. **Debug blur** in the palette blurs every image and video, so you can share a screenshot.

## Development

| Path | What it is |
|---|---|
| `src/` | The script in parts, joined in name order. |
| `src/styles/` | The styles. Tokens are in `00-tokens.css`. |
| `build.py` | Joins the parts into one script. |
| `dist/` | The built script. Do not edit it by hand. |
| `tests/` | Build and page tests. |
| `docs/design-system/` | The design system the theme follows. |

You need Python 3 and Node.js. Set up the tests once with `npm install` and `npx playwright install chromium`.

1. Edit `src/`.
2. Bump `@version` in `src/00-header.js`.
3. Run `npm test`. It builds the script and then tests it.
4. Commit `src/` and `dist/` together.

## License

MIT, as the original. See [LICENSE](LICENSE).
