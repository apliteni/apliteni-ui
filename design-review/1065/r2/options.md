# Hovered row, second set

The owner rejected the first set and gave a reference: a transactions table with a grey fill and accent-tint edge lines on the hovered row.
These three options come from that reference. The selected row is not drawn in this set.
These are review prototypes. They do not change the shipped kit. No option is selected.
[system.md](system.md) maps the reference to kit tokens.

Each file holds its CSS, its script and its fonts, and is about 1.3 MiB, below the 5 MiB limit. Open a file directly.
Each file shows the same six rows twice, in a card and flat on the page, in the light and the dark theme side by side.
A third and fourth block show fixed pictures of each state: hover, the first row, the last row, row focus and button focus.
In every option the fill and the lines run from card edge to card edge, and from the left edge to the right edge of a flat table.

## Options

| ID | Title | What the user sees | Kit rule it follows or changes | Tradeoff |
| --- | --- | --- | --- | --- |
| [r2-ref](r2-ref.html) (recommended) | Reference | The hovered row takes the grey fill across the full width. A thin accent-tint line runs on its top and bottom edge. | Changes the Do line of Dense tables, Use the right surface. Fill is `--surface-3`. Adds one token for the line: 40% accent in light, 50% in dark. | Closest to the reference. The line is a new colour, and a flat card loses its rounded band. |
| [r2-neutral](r2-neutral.html) | Neutral edge | The same fill. The lines take the strong neutral rule. | Changes the same Do line. Adds no token: the line is `--border-strong`. | No new token. The accent no longer shows on a hover, so the row reads as a bolder rule. |
| [r2-fill](r2-fill.html) | Fill only | The grey fill across the full width, with no line. | Follows Dense tables, Use the right surface for a card. Drops the rounded band of a flat card. Adds no token. | The control for the set. The owner rejected a fill alone in the first set. |

The plan review cut `r2-lines`. The kit paints the row (`tr`) as well as its cells, so a lines-only hover still showed the kit fill.
Reference also shows the first, softer line mix: add `#soft` to the address. It is a comparison and not an option.

## Changes since the plan review

| Finding | Change |
| --- | --- |
| `r2-lines` shows the kit fill | The option is gone, with its prototype and screens. In the other options the row takes the same fill as its cells, so the pixel under each cell is one colour. |
| The band stops 4px short of the card edge | The card's scroll frame had a 4px side band that held the card ground. These options drop the band, and the end cells take its 4px back. The text stays where it was. |
| The fill step | Argued again in [system.md](system.md#the-fill): `--surface-3` stays. |
| The 24% line looks like fill only | A 40% mix in light and 50% in dark is the line of Reference. The first mix stays behind `#soft`. |
| Screens showed one light card | Each option has a hover screen in light card, light flat, dark card and dark flat, at 1280 and at 390. |
| The check read the cell only | The check reads the painted pixels and the computed style of the row and of its cells. |

## Measured

All values come from a headless Chromium, in [verification.json](verification.json). Each was read from painted pixels on a hovered row, in a card and flat, in both themes, at 1280 and 390.
96 cases ran: 4 sets (Reference, Neutral edge, Fill only and the soft line mix), 3 rows, 2 kinds, 2 themes and 2 widths. In each case the check also read the computed style of the row and its cells.

| Check | Result |
| --- | --- |
| Fill reaches the edge | In all 96 cases the first and the last pixel of the band, inside the card's own border, have the fill colour. |
| Lines reach the edge | In all 72 cases with a line, the top line has the same colour at the left edge, the right edge and the middle. |
| Row paint | The row (`tr`) has the same colour as its cells in all 96 cases. It matches the painted pixel. |
| Row and table height before and after a hover | The same in all 96 cases. No cell moves. |
| Text on the fill | `--text` 14.63:1 light, 11.48:1 dark. |
| Fill on the ground | 1.14:1 light. Dark: 1.16:1 on a card, 1.38:1 flat. Above the 1.1:1 floor. |
| Edge line, Reference, light | 2.03:1 on the ground, 1.78:1 on the fill. At 24%: 1.50:1 and 1.31:1. |
| Edge line, Reference, dark | 2.08:1 on a card and 2.47:1 flat, 1.79:1 on the fill. At 32%: 1.42:1, 1.68:1 and 1.22:1. |
| Edge line, Neutral edge | 1.52:1 on the ground and 1.33:1 on the fill in light. 1.64:1 and 1.42:1 on a dark card. |
| Hover change | Instant. The transition is `0s`. |
| Keyboard | Tab reaches a row. The kit ring shows, 1px accent drawn inward. |
| Reduced motion | No animation runs. The sign is the same still fill and lines. |
| Forced colours | The fill and shadow go away. A hovered row keeps a dotted 1px outline. |
| Width | The page does not scroll sideways at 1280 or at 390. At 1280 no table scrolls. At 390 each table scrolls inside its frame. |

The first mix was 24% light and 32% dark. The line was nearly as light as the fill. The table `lineMixStudy` in [verification.json](verification.json) lists 24% to 64%.
The 40% light mix gives 1.78:1 on the fill. The dark mix of 50% gives 1.79:1, the nearest step to the same ratio.

An axe scan was not run. The contrast values above come from painted pixels and the WCAG formula.

## Input

Each page reads `location.hash` at load and on `hashchange`. The ids are `now`, `ref`, `neutral` and `fill`.
`#ref` and `#option=ref` work. An unknown value keeps the file's own option. `#now` shows the kit's current look. `&reduced=1` and `&soft=1` are accepted.

## Pictures

[screens](screens/) holds, for each option:

- `r2-<id>-hover-<light|dark>-<card|flat>-<1280|390>.png`: the third row hovered, in each of the four cases, at each width.
- `r2-<id>-1280-full.png` and `r2-<id>-390-full.png`: the whole page.
- `r2-<id>-keyboard.png`, `r2-<id>-forced-colours.png` and `r2-<id>-reduced-motion.png`: the light card.

`r2-ref-soft-hover-<light|dark>-<card|flat>-1280.png` shows the first line mix for comparison.

## Kit rules

- Hovered row: Dense tables: Use the right surface. Motion: Change a hover at once.
- Band to the edge: Dense tables: Use the right surface, Except: "In a plain card, a table that is not dense, and its row band, reach the card's edges."
- Focus: Foundations: The focus ring.
- Contrast: Foundations: Text ink. Foundations: Colour and contrast.
- Selected row: not drawn. Foundations: Elevation holds the floor for the next round.
