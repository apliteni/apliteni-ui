# Hovered row, second set

The owner rejected the first set and gave a reference: a transactions table with a grey fill and accent-tint edge lines on the hovered row.
These four options come from that reference. The selected row is not drawn in this set.
These are review prototypes. They do not change the shipped kit. No option is selected.
[system.md](system.md) maps the reference to kit tokens.

Each file holds its CSS, its script and its fonts, and is about 1.3 MiB, below the 5 MiB limit. Open a file directly.
Each file shows the same six rows twice, in a card and flat on the page, in the light and the dark theme side by side.
A third and fourth block show fixed pictures of each state: hover, the first row, the last row, row focus and button focus.

## Options

| ID | Title | What the user sees | Kit rule it follows or changes | Tradeoff |
| --- | --- | --- | --- | --- |
| [r2-ref](r2-ref.html) | Reference | The hovered row takes the grey fill across the full width. A thin accent-tint line runs on its top and bottom edge. | Changes the Do line of Dense tables, Use the right surface. Fill is `--surface-3`. Adds one token for the line: 24% accent in light, 32% in dark. | Closest to the reference. The line is a new colour, and a flat card loses its rounded band. |
| [r2-neutral](r2-neutral.html) | Neutral edge | The same fill. The lines take the strong neutral rule. | Changes the same Do line. Adds no token: the line is `--border-strong`. | No new token. The accent no longer shows on a hover, so the row reads as a bolder rule. |
| [r2-fill](r2-fill.html) | Fill only | The grey fill across the full width, with no line. | Follows Dense tables, Use the right surface for a card. Drops the rounded band of a flat card. Adds no token. | The control for the set. The owner rejected a fill alone in the first set. |
| [r2-lines](r2-lines.html) | Lines only | The row keeps its ground. Only the two accent-tint lines mark it. | Changes the same Do line: no grey fill. Adds the same line token as Reference. | The least paint. A 1px line is easy to miss in a long table. |

## Measured

All values come from a headless Chromium, in [verification.json](verification.json). Each was read on a hovered row in a card and flat, in both themes.

| Check | Result |
| --- | --- |
| Row and table height before and after a hover | The same in each option. No cell moves. |
| Text on the fill | 14.63:1 light, 11.48:1 dark. |
| Fill on the ground | 1.14:1 light, 1.16:1 on a dark card. Above the 1.1:1 floor. |
| Edge line on the ground | Reference and Lines only: 1.50:1 light, 1.42:1 dark. Neutral edge: 1.52:1 and 1.64:1. |
| Hover change | Instant. The transition is `0s`. |
| Controls | The category field and the + button keep the same paint under a hovered row. |
| Keyboard | Tab reaches a row. The kit ring shows, 1px accent drawn inward. |
| Reduced motion | No animation runs. The sign is the same still fill and lines. |
| Forced colours | The fill and shadow go away. A hovered row keeps a dotted 1px outline. |
| Width | No horizontal scroll of the table at 1280. At 390 the table scrolls inside its frame and the page does not. |

An axe scan was not run. The contrast values above are computed from the browser's colours with the WCAG formula.

## Input

Each page reads `location.hash` at load and on `hashchange`. The ids are `now`, `ref`, `neutral`, `fill` and `lines`.
`#ref` and `#option=ref` work. An unknown value keeps the file's own option. `#now` shows the kit's current look. `&reduced=1` is accepted.

## Pictures

[screens](screens/) holds, for each option: `r2-<id>-1280x800.png` and `r2-<id>-390x844.png` with the third row hovered,
`-1280-full.png` and `-390-full.png` for the whole page, `-keyboard.png`, `-forced-colours.png` and `-reduced-motion.png`.

## Kit rules

- Hovered row: Dense tables: Use the right surface. Motion: Change a hover at once.
- Focus: Foundations: The focus ring.
- Contrast: Foundations: Text ink. Foundations: Colour and contrast.
- Selected row: not drawn. Foundations: Elevation holds the floor for the next round.
