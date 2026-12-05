# Prototype verification

Self-review on 5 December 2026. Verdict: **pass, with open points**.
The prototypes are ready for a choice. No independent design review was done.

## Browser checks

The checks used Orca's own headless Chromium 156.0.8078.100 at a device scale of 1.
CDP gave touch, reduced-motion and forced-colours emulation on the task's own tab.
[The check record](verification.json) holds each measured value.

| Check | Result and limit |
| --- | --- |
| Seven files | Each opens from a local file with its own default pair and makes no network request. Each is about 1.26 MiB. |
| URL state | The hash works at load and on `hashchange`. Nine cases passed, with an unknown value, a bare option id and `#now`. |
| All 16 pairs | Each pair was measured in both themes. No pair moves a box, a title or a row height against the current look. |
| Hover speed | The transition duration of each row cell is `0s` in each pair. |
| Widths | No horizontal overflow of the page, a theme frame or a card at 320, 390, 820, 1280 and 1440. |
| Required pictures | Seven pictures at 1280 × 800 and seven at 390 × 844. Seven more show the full phone page. |
| Pointer | A real pointer hovered a plain row and a selected row in each pair and both themes. Each fill matched its fixed picture. |
| Pointer light | The light's position changed with the pointer, from 150.5px to 210.5px for a 60px move. |
| Keyboard | Tab reached "Select Harbor Cafe" in four pairs. The box showed its ring. Space selected the row, and the ring stayed. |
| Touch | With touch emulation at 390 × 844, `(hover: hover)` was false. A tap on a row left no fill in the three new hover options. A tap on a box selected the row. |
| Reduced motion | With the system setting and with `&reduced=1`, Pointer light drew no gradient. The row took the still tint `rgb(249, 247, 253)`. |
| Forced colours | Each file kept a solid ring on a focused row and on a focused box, and a system-colour edge on the checked box. Seven pictures record this. |
| Accessibility | Axe 4.14.0 found no violation in 21 scans: the page and both theme documents of each file. |

Axe could not see into the frames from the parent page. Each frame got its own scan.
Axe left six contrast checks open in each theme of Pointer light, because the fill is a gradient.
The contrast table below covers that case with the strongest point of the light.

Two findings about the current kit came from these checks:

- With touch emulation, a tap on a row left the kit's grey hover fill on that row. The kit's rule is not behind `(hover: hover)`.
- In forced colours, the current look and No band give a hovered row no sign. Accent tint and Pointer light draw a dotted `CanvasText` line.

## Contrast

The values come from browser-computed colours and the WCAG relative-luminance formula.
The card ground is `rgb(255, 255, 255)` in light and `rgb(33, 30, 45)` in dark.
For Pointer light the fill is the centre of the light, its strongest point.
"Lowest text" is the lowest ratio of the title, the status word and the amount, over the six state rows.

| Pair | Hover fill on ground | Selected fill on ground | Selected and hover on ground | Lowest text |
| --- | --- | --- | --- | --- |
| Current look | 1.14:1 light, 1.16:1 dark | 1.08:1 light, 1.14:1 dark | 1.14:1 light, 1.20:1 dark | 7.31:1 light, 8.01:1 dark |
| No band, current selected | 1.00:1 | 1.08:1 light, 1.14:1 dark | 1.08:1 light, 1.14:1 dark | 7.72:1 light, 8.01:1 dark |
| Accent tint, current selected | 1.06:1 light, 1.10:1 dark | 1.08:1 light, 1.14:1 dark | 1.14:1 light, 1.20:1 dark | 7.31:1 light, 8.01:1 dark |
| Pointer light, current selected | 1.19:1 light, 1.29:1 dark | 1.08:1 light, 1.14:1 dark | 1.29:1 light, 1.46:1 dark | 6.48:1 light, 8.01:1 dark |
| Current hover, Kit pair | 1.14:1 light, 1.16:1 dark | 1.14:1 light, 1.16:1 dark | 1.14:1 light, 1.16:1 dark | 7.31:1 light, 7.87:1 dark |
| Current hover, Box only | 1.14:1 light, 1.16:1 dark | 1.00:1 | 1.14:1 light, 1.16:1 dark | 7.31:1 light, 9.12:1 dark |
| Current hover, Accent block | 1.14:1 light, 1.16:1 dark | 1.10:1 light, 1.14:1 dark | 1.14:1 light, 1.20:1 dark | 7.31:1 light, 8.01:1 dark |

The lowest text ratio over all 16 pairs is 6.16:1, for Pointer light on a Kit pair row in light.
Each pair keeps text above 4.5:1.
The checkbox edge is 6.11:1 in light and 6.24:1 in dark at rest. In No band the hovered edge is 19.3:1 in light and 16.3:1 in dark.
The row focus ring is 7.34:1 in light and 5.53:1 in dark on the card ground.

The current selected wash is 1.08:1 in light. Foundations: Elevation names 1.1:1 as the floor of a selected fill.
Accent tint is 1.06:1 in light. A hover fill has no named floor in Foundations.
These checks use the default accent only.

## Repository checks

| Command | Result |
| --- | --- |
| `node --test scripts/code-refs.test.js` | All 30 tests passed with the new files staged. |
| `node --test` on `conflict-markers`, `no-site-links` and `doc-refs` in `scripts/` | All 11 tests passed. |
| `node --test scripts/smell-check.test.js` | Two tests passed and one was skipped. |
| `git diff --check` | Passed. |
| `gitleaks dir design-review/1065 --config .gitleaks.toml --redact --no-banner` | Passed with no leaks before the push. |

The kit's own suites were not run. No kit file changed, and this worktree has no installed packages.
Those suites do not open the review pages. The browser checks above cover the pages.

## Review corrections

- A `clip-path` band cut the row's focus ring. The band now uses a clear border, so the ring paints over the cells.
- Forced colours drew the clear borders as black bars. The band rules now apply only outside forced colours.
- The cards overflowed by 63px at a 320px page. The name cell now wraps there and the cell gaps are smaller.
- Accent block first used the kit's 5% wash, which is 1.08:1 in light. It now uses 6% to reach 1.10:1.
- The first pointer check read a point during a smooth scroll and missed the light frame. The check now scrolls at once.

The AI slop detector found no error and no medium finding in the seven pages.
It gave two warnings in each page, for two selectors in the embedded kit CSS: `.ui-hero__title .grad` and `.ui-drop--page`.
No specimen uses those selectors. Their source rules are unchanged.

The self-review looked at the desktop, phone and forced-colours pictures.

## Open points

- The owner chooses one hover option and one selected option.
- A rounded band is not tested with a pinned column, an action cell or a scroll frame. The kit keeps a row fill square for a pinned cell.
- A dense table and a zebra table are outside these prototypes. The kit's row rules do not apply to them.
- Firefox, Safari, native Windows High Contrast, a hybrid pointer device and other accents are not tested.
- A target row, which the kit marks with its own wash, is not in the prototypes.
- The chosen values need semantic tokens, the rule changes that [options](options.md) names, and the kit's component tests.
