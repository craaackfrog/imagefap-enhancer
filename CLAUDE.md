# Imagefap Enhancer

A hard fork of ImageFap GOD Mode 4.0.0 by Shawn Parker (MIT). Later upstream versions are not merged. The features stay; the interface is being rewritten to the design system.

- Edit `src/`, never `dist/`. `build.py` joins `src/styles/*.css` and `src/*.js` in name order into one script with one scope. Anything used at startup must sort before `50-startup.js`.
- Styles go into a template string: no backticks and no `${` in CSS.
- Every delivered build bumps `@version` in `src/00-header.js` (strict SemVer): minor only for new features; patch for fixes, removals and tweaks.
- Run `npm test` before pushing. The tests use a mock of ImageFap in `tests/mock.js`; it follows what the script reads, not the real pages. Commit `src/` and `dist/` together.
- Design: read `docs/design-system/Design-System.md` first. For shared parts, the private repo `craaackfrog/enhancer-ui` is the source of truth. If the design system files and that code disagree, ask which one wins.
- The shared UI will arrive as `src/02-enhancer-ui.js`, a copied build that is never edited here. That migration happens outside this repo's own work: until then, do not restyle the tokens, switches, segments, key caps, tooltip, toasts or palette.
- Pull `main` before starting and keep changes small; the migration pushes here too.
- All tokens live in `src/styles/00-tokens.css`. Shared components are in `80-components.css`; reuse them before writing new ones. `90-theme.css` maps the old `--if-*` variables to the tokens for pages not rewritten yet.
- Rewriting an area means deleting its old styles, not overriding them.
- Keep the original license notice in `LICENSE` and in the built script.
- Code, comments, commits and files are in English, without emojis.
