# The system behind the reference

The reference is a transactions table of a banking product, in the light theme.
This page maps each part to a token of this kit. The prototypes are `r2-ref.html`, `r2-neutral.html` and `r2-fill.html`.
The owner's photo was not available to this task. The description in the brief is the source. Check each value against the photo.

## What the reference shows

- Rows stand on white, with no stripes.
- A hovered row takes a very light grey fill across the full width.
- A thin line in a light lavender tint runs along the top and the bottom edge of that row. It replaces the neutral row rule.
- A checked row shows the same fill and the same edge lines, with a filled accent checkbox.
- The category field and the round + button stay at rest. The row does not move.

## Parts and tokens

| Part | Kit token | Value, light and dark | Note |
| --- | --- | --- | --- |
| Row ground | `--table-bg` | `#ffffff` and `#211e2d` in a card. `--bg` flat on the page. | Unchanged. The kit gives the ground to the card or the page. |
| Hover fill | `--surface-3` | `#eef0f5` and `#2d293c` | The step that the kit's row table already paints. See [The fill](#the-fill). It measures 1.14:1 on a light card, 1.16:1 on a dark card and 1.38:1 flat in dark. |
| Edge line, accent tint | `--proposal-row-edge`, **new** | 40% `--accent` over `--table-bg` in light, 50% in dark | `#c3abeb` in light and `#61438a` in dark, as painted. On the ground it measures 2.03:1 in light and 2.08:1 on a dark card. On the fill it measures 1.78:1 and 1.79:1. The first mix, 24% and 32%, measured 1.31:1 and 1.22:1 on the fill. |
| Edge line, neutral | `--border-strong` | `#cdd2dc` and `#453f5c` | No new token. It measures 1.52:1 and 1.64:1 on the card. |
| Text on the fill | `--text` | 14.63:1 light, 11.48:1 dark | Unchanged. The fill is no darker than the kit's own hover. |
| Checked box | The kit's checked box | `--field-bg` with a `--strong` edge and a check | The reference box is a filled accent box. The kit's table box is not, so that part differs. A fill would need a kit change in the selected-row round. |
| Focus ring of a row | `--ring-scroll` | 1px `--accent`, drawn inward | Unchanged. The ring and the edge lines can show together. |
| Row ends | None | Square | The kit rounds a hovered row in a flat card by `--radius-md`. A line cannot follow a round corner, so these options drop the round ends. |

The only new value is the 40% and 50% accent mix for the edge line.
Per the design rule, it needs the owner's approval in a design-system round before production work. The prototypes name it `--proposal-row-edge`.

## The fill

The kit has two grey steps for a hover. The base rule, `.ui-table--hover tbody tr:hover`, paints `--surface-2` on the row and on its cells.
The row table, which is neither dense nor zebra, paints `--surface-3` on its cells. A hovered row there shows `--surface-3` today.

| Ground | `--surface-2` on the ground | `--surface-3` on the ground |
| --- | --- | --- |
| Light card and flat page, `#ffffff` | 1.18:1, `#e9ecf3` | 1.14:1, `#eef0f5` |
| Dark card, `#211e2d` | 1.11:1, `#161520`, darker than the card | 1.16:1, `#2d293c` |
| Dark flat page, `#0e0d14` | 1.07:1, `#161520`, below the 1.1:1 floor | 1.38:1 |

The reference fill is very light. In light, `--surface-3` is the lighter of the two steps, so it is the nearer one.
In dark, `--surface-2` is a sunken step. It is darker than the card, and on the flat page it falls below the floor of the fill on its ground.
So the reference needs the other step, and these options use `--surface-3`. The owner can still choose `--surface-2` in light, as the table shows.
The row paints with its cells. The kit paints the row with `--surface-2`, so the options set the row to the same fill as the cells.
The check reads the row's style and the painted pixel, and both match.

## The edge to the card edge

The scroll frame of a table in a card has a transparent 4px band on each side. The band holds the focus ring and shows the card ground.
A row fill stopped at the table, so it stopped 4px short of the card edge. The Dense tables rule says that in a plain card the row band reaches the card's edges.
These options set the band width to 0 and give the end cells the 4px, so the text does not move. The frame's focus ring is drawn inward over the rows.
A flat table gets the same change. Its band reaches the frame edge, which is the card's reach past the text edge. The check samples the first and the last pixel of the band in each case.

## How an edge line is drawn

A hover table in the kit has no row rule at rest. A line drawn as a border would add 1px to the row and move the rows below it.
Each prototype draws the two lines as an inset shadow on the cells of the hovered row. The row keeps its height, and the page measures the same box before and after the hover.
Forced colours remove a shadow, so a hovered row takes a dotted 1px `CanvasText` outline there.

## How a hover and a selection share or differ

In the reference, the two states share the fill and the edge lines. They differ in the checkbox only. The reference box is filled with the accent.
In this kit the two already share a fill: `--selected-fill` and the hover fill both resolve to `--surface-3`.
The kit's checked row today takes a 5% accent wash instead, which is a second paint that the reference does not use.
If the owner keeps the reference's rule, a checked row uses the same two parts as a hover: `--surface-3` and the edge lines.
A checked row under the pointer would then look the same as a checked row beside it.
The first set argued that the two states need different signs. The reference answers that with the box.
This set does not draw the selected row. In each prototype a checked row keeps its ground and shows its box. Hover still works on it.

## Gaps against the kit

- The amount with smaller cents is not a kit part. The prototypes set the cents in `--text-xs` with a local rule. Production work needs a kit part first.
- The category field is a kit small dropdown trigger at rest. It has no panel here.
- A row is a tab stop in the prototypes only so that the kit ring can show. The kit does not make rows tab stops.
- The prototypes use the compact table spacing, so the seven columns fit two themes side by side at 1280px without a sideways scroll. The Account column of the first draft is gone for that reason.
