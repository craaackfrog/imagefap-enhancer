# Imagefap Enhancer

A fork of ImageFap GOD Mode by Shawn Parker (MIT). It differs from upstream only in how it looks.

- `upstream/god-mode.user.js` is the original script, byte for byte. Never edit it. To take a new upstream version, replace the file and run `npm test`; the build stops and names the text if a patch no longer fits.
- Edit `src/` and the patches in `build.py`, never `dist/`.
- Every delivered build bumps `@version` in `src/header.js` (strict SemVer): minor only for new features; patch for fixes, removals and tweaks.
- Run `npm test` before pushing. Commit `src/`, `upstream/` and `dist/` together.
- Design: read `docs/design-system/Design-System.md` first. The realbooru-enhancer code is the source of truth. If the design system files and that code disagree, ask which one wins.
- All tokens live in `src/tokens.css`. `src/theme.css` maps upstream selectors to the `--ife-*` variables and avoids raw values.
- Keep the upstream license notice in `LICENSE` and in the built script.
- Code, comments, commits and files are in English, without emojis.
