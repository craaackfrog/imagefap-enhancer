# Design System v2: dark glass UI with one accent

Values are copied from **Realbooru Enhancer 1.59.2** (December 2026), a userscript in plain JS and CSS that restyles a media gallery site. Version 1 came from an earlier script, PMVHaven Enhancer 4.9.6; section 9 lists what changed.

| File | What it is |
|---|---|
| `Design-System.md` | The rules and the reasons. Read it first. |
| `ds-tokens.css` | Every value as a `--ds-*` token, plus copy-paste component CSS (`.ds-*`). When the two files differ, the CSS wins. |
| `ds-reference.png` | One sheet with the components rendered from that CSS. Match this look. |

## 0. How to use it in a new project

Attach the three files and say:

> Use the attached design system for everything you build in this project. Copy the tokens from `ds-tokens.css`, reuse its component recipes and follow the rules in `Design-System.md`. Do not invent new radii, colors, font sizes, durations or easings. If something is not covered, propose an addition and wait for my OK. Before you write code, list the components you will use.

The recipes are plain CSS. In React, Tailwind or anything else, keep the values and port the syntax. Rename the `ds-` prefix to the project's own.

---

## 1. Character

- Dark, calm, compact. Translucent "glass" over the content. There is no light mode.
- **Content first.** Media fills the screen, controls float over it and step aside.
- **One accent color**, picked by the user, used for: selected, on, focused, progress, the main button.
- Controls are **pills or circles**. Surfaces are rounded, 12 to 20px. Nothing is sharp.
- Small type (11 to 14px). Hierarchy comes from weight and grey steps, not from color.
- **Every input answers back.** Motion is short, soft and starts where the hand is.
- **Few words.** The UI does not explain itself with paragraphs.

---

## 2. Tokens

### 2.1 Accent

User setting, default `#f97316`. Presets: orange `#f97316`, pink `#ff24af`, cyan `#22d3ee`, violet `#a78bfa`. Every accent surface is a `color-mix` of `--ds-accent`:

| Use | Mix |
|---|---|
| Current page, drop target | 14% |
| Selected row, switch on, chip on, active segment | 22% (`--ds-accent-sel`) |
| Bar behind a label | 24% |
| Glow around the main search button | 35% |
| Border of anything "on" | 60% (`--ds-accent-line`) |
| Hover and focus border, main button fill, progress | 100% |

Text on solid accent is always `#111`.

### 2.2 Neutrals

| Token | Value | Use |
|---|---|---|
| `bg-0` | `#0f0f0f` | the page |
| `bg-1` | `#161616` | small recessed buttons |
| `bg-2` | `#1a1a1a` | ghost buttons, switch off, skeletons |
| `bg-3` | `#262626` | chips, keys, counts |
| `bg-input` | `#0f0f14` | text fields |
| `bg-media` | `#0a0a0c` | behind images and video |
| `line-1 / 2 / 3` | `#2a2a2a / #333 / #3a3a3a` | dividers / panel edge / control borders |
| `line-glass / -strong` | white 10% / 14% | borders on glass / on glass controls |
| `text-0` to `text-5` | `#fff #ddd #bbb #9a9aa6 #888 #666` | titles, body, secondary, hints, section headers, placeholders |
| `veil-1 / 2 / 3` | white 4% / 8% / 12% | card fill / hover / bar track |

### 2.3 Glass

| Surface | Fill | Blur |
|---|---|---|
| Command palette | `rgba(18,18,18,.97)` | none (the backdrop behind it blurs 12px) |
| Dropdown menu | `rgba(18,18,22,.96)` | 14px |
| Detail card | `rgba(18,18,22,.78)` | 22px + saturate 140% |
| Sidebar | `rgba(18,18,22,.78)` | none |
| Sticky search bar | `rgba(24,24,28,.78)` | 18px |
| Page header | `rgba(15,15,15,.78)` | 14px |
| Counter bar | `rgba(14,14,17,.72)` | 16px + saturate 140% |
| Round button over media | `rgba(16,16,19,.85)` | 12px |
| Toast | `rgba(15,15,15,.8)` | 12px |

More text means more opaque: panels you read are 96 to 97%, bars and cards over media are 72 to 85%. **Only the top layer dims and blurs.** When one overlay opens over another, the lower backdrop goes transparent, so blurs never stack.

### 2.4 Meaning

| Meaning | Look |
|---|---|
| Favorite (a saved item) | pink `#f472b6`, **heart** |
| Starred (a followed tag or topic) | accent, **star**, soft glow; the "+1" that floats up is gold `#facc15` |
| Error | bg `#7f1d1d`, border `#ef4444`, white text, icon `#fecaca`; inline error text `#fca5a5` |
| Neutral confirmation | grey toast with a check. There is no green success color. |
| Destructive, armed | the button turns to the error colors on the first click and acts on the second |

Heart and star are two different actions. Never swap them and never use one icon for both.

**Category colors.** Content types may have their own hue, set through one variable, `--tc`. The recipe mixes it down: 16% fill, 45% border, text at 55% with white. In lists, use a 6px dot instead of coloring the text. Six are defined: `#ffdf80 #ff99c7 #d258ff #4aff26 #ff9000 #ff3b3b`. Replace them with the new project's types, or drop them. They never color buttons, panels or icons.

### 2.5 Type

- Family is a user setting in `--ds-font`, default `system-ui`, always ending in `system-ui, sans-serif`. Offer web-font versions too, because phones lack most desktop fonts. Users can add a font with a name and an https stylesheet URL.
- Weights 400, 500, 600, 700. 800 only for display text.
- Numbers that change or line up use `tabular-nums`.

| Role | Size / weight |
|---|---|
| Display (one per page, collection pages only) | `clamp(44px, 5.6vw, 84px)` / 800, tracking -.04em, line height .95 |
| Hero number | `clamp(120px, 15vw, 260px)` / 800, accent, tracking -.07em |
| Page title | 26 / 700, tracking -.02em |
| Pane title, card title | 20 / 700, 18 / 700 |
| Search input: page, palette | 18 / 500, 17 / 400 |
| Row title, row subtitle | 14 / 600, 12 / 400 |
| Body, buttons, menu items | 13 / 400 to 600 |
| Chips, hints | 12 |
| Tags | 11.5 |
| Section header | 11 / 600, uppercase, tracking .7px |

### 2.6 Radius

| px | Use |
|---|---|
| 999 | chips, switches, search bar, page buttons, toasts' Undo |
| 50% | every icon-only button |
| 20 | floating detail card, suggestion dropdown |
| 18 | bottom sheets, top corners |
| 16 | media stage, menus, sidebar, page cards, dialogs |
| 14 | command palette, inner cards |
| 12 | thumbnails, toasts, text fields |
| 10 | menu items, tooltips, bar rows |
| 8 | buttons inside panels, icon boxes, sidebar rows |
| 6 | keyboard keys |

Nested corners get smaller as they go in: card 20, inner card 14, field 12, button 8.

### 2.7 Space and size

- Gaps 4, 6, 8, 10, 12, 14, 16. Media grids are tight: 6px on desktop, 4px on phones.
- Heights: list row 56, search bar 64, page header 60, button 34 (page pill 36), icon button 36 (small 28), chip 28, sidebar row 36, section header 26, switch 46x26.
- Widths: palette `min(1186px, 94vw)` split `430px | 1fr`, detail card 400, sidebar 232, search bar 920, media pages up to 1840, form pages 760 to 1000.
- Tiles: `minmax(190px, 1fr)`, 4:5, `object-fit: cover`. **All tiles are the same size.** No hero tile, no masonry.

### 2.8 Depth

Borders are 1px. Shadows are black, large and soft. Media gets a 1px white 14% ring plus `0 32px 80px rgba(0,0,0,.65)`. Glow is only for the accent: the main search button and starred items.

### 2.9 Motion

One easing for everything that enters, moves or resizes: `cubic-bezier(.16, 1, .3, 1)`. Five durations:

| Name | ms | Use |
|---|---|---|
| Tap | 120 | press and release |
| Hover | 180 | hover, switches, color |
| Enter | 300 | rows, cards, toasts, segments, palette |
| Move | 450 | viewer open, detail card, stage moving aside |
| Celebrate | 700 | favorite burst, link, done |

- Multiply durations by `--ds-mo`, so one "Motion speed" setting (50 to 200%) controls the whole UI.
- Lists stagger 22ms per row, tiles 30ms.
- Entrance animations use fill mode `backwards`, so they never block a later hover transform.
- Layers: page parts 20 and 2000, floating previews 99980, overlays 2147483647. Toasts use the Popover API (`popover="manual"`) to sit above everything, with the z-index as fallback.

### 2.10 Icons

Lucide: 24 viewBox, no fill, `currentColor`, stroke 2, round caps and joins. Rendered at 11 to 18px. Filled only when "on" (heart, star). No emoji, no bitmap icons.

---

## 3. Components

Recipes are in `ds-tokens.css`. This table says when to use each and what the CSS cannot show.

| Component | Notes |
|---|---|
| **Command palette** `.ds-panel` | The home of every feature and setting. List left, detail right; moving the selection previews it, Enter opens it. The highlight slides between rows instead of jumping. In short windows the panel moves up first, then its body shrinks. |
| **Row** `.ds-row` | 36px icon box or 64x36 thumbnail, title, subtitle, then a chevron, switch or segment. |
| **Switch** `.ds-switch` | On/off. Off is grey, on is accent. The thumb stretches while pressed. |
| **Segment** `.ds-seg` | 2 to 4 short options. The highlight slides. For more options, open a list. |
| **Search bar** `.ds-search` | One per page, sticky, with the only glowing button. |
| **Header, sidebar, menu** | The header is glass and sticky. Both header and sidebar can be hidden and come back when the pointer touches the screen edge. |
| **Tile** `.ds-tile` | Type badge top left, action top right on hover, one-line caption at the bottom over a gradient. The caption is always visible when it explains why the item is there. |
| **Viewer** `.ds-stage` | Media centered at up to 90% of the window on a blurred backdrop. Opens from the tile that was clicked. Shows the thumbnail at once, then sharpens. Controls fade after 2.6s idle. |
| **Detail card** `.ds-card` | Slides in from the right. The media **shrinks and moves aside** (scale .78); it is never covered. |
| **Counter bar** `.ds-counter` | Accent position pill, arrows, key hints. |
| **Round icon button** `.ds-icon-btn` | Default for icon-only actions. Always has an `aria-label`. |
| **Chip, tag** | Chip for choices, tag for categorized content. On hover a tag widens to show its star, after .3s. |
| **Toast** `.ds-toast` | One at a time, bottom right, 3.2s with a visible countdown that pauses on hover. Pink for favorites, neutral for the rest, red for errors. |
| **Tooltip** `.ds-tip` | One shared element, above its control, after 400ms. Shows for mouse hover and keyboard focus, hides on click, key press or scroll. Never on phones. A label only, no key hints. |
| **Bars, stats** | Flat accent on a white 12% track. No gradient. |
| **First run** | A short title and large 44px chips to pick from. No tour. |
| **Empty, end of list** | One 16/600 line and one or two pill buttons. |
| **Loading** | Flat grey skeletons with no shimmer, or a 34px accent spinner after .3s. |

Kept from v1, not used in the current script: dialog, slider, ambient glow behind video.

---

## 4. Interaction

1. **Answer within 100ms.** Show the change first and do the work after. If the work fails, revert and show an error toast.
2. **Start at the cause.** Sparks leave from the button, the viewer grows from the tile.
3. **Undo instead of "are you sure".** Reversible actions happen at once and the toast offers Undo. Confirm only what cannot be undone, or arm the button (2.4).
4. **Everything has a key.** Arrows move, Enter opens, Esc closes the top layer only, Shift+Space opens the palette, `/` and prefix characters switch its mode, Backspace on an empty field leaves the mode.
5. **Key hints appear in two places only:** the palette footer and the viewer's counter bar.
6. **Dismissed stays dismissed.** Suggestions and insights always have a close button, with Undo.
7. **Pressing a control never moves the layout.** Hover actions are laid over the tile, not beside it.
8. **Transitions must be seamless.** If a view change flashes, stutters or swaps one look for another, fix it or remove the feature.
9. **Settings apply live** and every tunable visual value is one variable, set in one place.

### Sound

Optional, on by default, one switch turns it off. Tiny synthesized tones (Web Audio, sine or triangle, peak gain .05 to .14, 40 to 220ms) that land with the motion. Rising means on or open, falling means off or close.

| Event | Tone (Hz) |
|---|---|
| Open / close viewer | 300 to 620 / 540 to 240 |
| Previous, next | 760 to 700, 40ms |
| Favorite / remove | 523 then 784 / 440 then 294 |
| Star / unstar | 880, 1175, 1568 / 660 to 330 |
| Palette open / close | 420 to 520 / 500 to 380 |
| Error | 200 to 150, triangle |

---

## 5. Phones

Reference device: 360x780. Phone mode is its own layout behind one root class, not a squeezed desktop.

- Touch targets are 44px. Text fields are 16px, or the browser zooms in.
- The palette becomes a **bottom sheet** (88% of the height, 18px top corners) that shows one pane at a time: list, then detail with a Back button. The keyboard stays down until the field is tapped.
- The detail card becomes a bottom sheet too (78% of the height).
- **No floating action buttons.** Entry points live in the header.
- Two equal columns, 3:4 tiles, 4px gap. The viewer is full screen on black, with no blur.
- Swipe to change items. No invisible tap zones on the left and right.
- No key hints, no hover-only actions, no edge-hover panels. Respect `env(safe-area-inset-*)`.

---

## 6. Words

- Sentence case. Short, plain, a little dry. "Gone." and "Back in favorites." are complete messages.
- Name the result, not the process: "Synced 240 favorites."
- Errors say what happened and what to do: "No favorites link found. Log in first."
- No helper paragraphs under controls. If a control needs one, rename or redesign it.
- All UI text and code are in English.

---

## 7. Rules

1. One accent, always through the variable or a mix of it.
2. Radii, sizes, durations and greys come from the scales above.
3. Glass is dark, bordered and softly shadowed. No light panels, no colored panels except toasts.
4. Color carries meaning (2.4) or comes from content. It never decorates.
5. One easing, animations up to 450ms, celebrations up to 700ms. Name the properties you animate.
6. Reduced motion works from the system setting **and** a user toggle. Movement becomes instant, nothing is lost.
7. No native `alert()`, `prompt()` or `title=` tooltips in new work. Use toasts, the palette and `.ds-tip`.
8. Scope all CSS under one root class. `!important` only to beat a host page.
9. **Subtract.** A feature nobody uses gets removed, not hidden. One good control beats three options.
10. Demo images are plain color gradients, labeled as placeholders. The six pairs: `#f97316 #7c2d12`, `#38bdf8 #1e3a8a`, `#a78bfa #312e81`, `#34d399 #064e3b`, `#f472b6 #831843`, `#facc15 #713f12`, at 135 degrees with a soft white highlight.

## 8. Avoid

- A second accent, or the accent on large flat areas.
- Loops. The exceptions are the soft 2.6s glow on starred items, the spinner, and a pulse that asks for input. If most items on screen are starred, turn the glow off.
- Bouncy easing, parallax, shimmer.
- Gradients on controls. Gradients are for text legibility over media.
- Square icon buttons, text pills that act as switches, sharp corners.
- Tiles of different sizes in one grid.
- Covering the media with a panel when it could move aside.
- Two overlays that both blur.

---

## 9. What changed since v1

- **Switches** are real switches (46x26). The text pill that said On/Off is gone. Segments are new.
- **Icon buttons** are 36px circles. They were 28px rounded squares.
- **Durations** are five named steps with a speed multiplier. v1 capped everything at 400ms.
- **Toasts** are 13px with a countdown and Undo. The green success style is gone; confirmations are neutral.
- **Progress** is flat accent. The accent to pink gradient is gone.
- **New:** page header, sticky search bar, sidebar, media grid, viewer, detail card, counter bar, category colors, display type, phone mode, sound table, voice.
- **Heart and star** now have separate meanings.
- **Dropped from the system:** the hold-to-edit gesture and the floating 52px pill. The current script uses neither.
