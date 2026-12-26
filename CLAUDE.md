# Imagefap Enhancer

- Edit `src/`, never `dist/`. `python3 build.py` joins `src/*.js` in name order. The pieces are one IIFE, so a single file is not valid JavaScript.
- Every delivered build bumps the version (strict SemVer): minor only for new features; patch for fixes, removals and tweaks. Change both `@version` and `VERSION` in `src/00-header.js`.
- Run `npm test` before pushing. Commit `src/` and `dist/` together.
- Design: read `docs/design-system/Design-System.md` first. The realbooru-enhancer code is the source of truth. If the design system files and that code disagree, ask which one wins.
- All tokens live in `src/10-tokens.js`. Site selectors use the `--ife-*` variables, never raw values.
- Code, comments, commits and files are in English, without emojis.
