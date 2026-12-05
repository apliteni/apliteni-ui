# The system behind the reference

The reference is a transactions table of a banking product, in the light theme.
This page maps each part to a token of this kit. The prototypes are `r2-ref.html`, `r2-neutral.html`, `r2-fill.html` and `r2-lines.html`.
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
| Hover fill | `--surface-3` | `#eef0f5` and `#2d293c` | The kit's quiet fill. It measures 1.14:1 on a light card and 1.16:1 on a dark card. The reference fill looks lighter, but the kit has no step between `--table-bg` and `--surface-3`. |
| Edge line, accent tint | `--proposal-row-edge`, **new** | 24% `--accent` over `--table-bg` in light, 32% in dark | `#dbcdf3` in light and `#43305f` in dark. It measures 1.50:1 on a light card and 1.42:1 on a dark card. On the fill it measures 1.31:1 and 1.22:1. |
| Edge line, neutral | `--border-strong` | `#cdd2dc` and `#453f5c` | No new token. It measures 1.52:1 and 1.64:1 on the card. |
| Text on the fill | `--text` | 14.63:1 light, 11.48:1 dark | Unchanged. The fill is no darker than the kit's own hover. |
| Checked box | The kit's checked box | `--field-bg` with a `--strong` edge and a check | The reference box is a filled accent box. The kit's table box is not, so that part differs. A fill would need a kit change in the selected-row round. |
| Focus ring of a row | `--ring-scroll` | 1px `--accent`, drawn inward | Unchanged. The ring and the edge lines can show together. |
| Row ends | None | Square | The kit rounds a hovered row in a flat card by `--radius-md`. A line cannot follow a round corner, so these options drop the round ends. |

The only new value is the 24% and 32% accent mix for the edge line.
Per the design rule, it needs the owner's approval in a design-system round before production work. The prototypes name it `--proposal-row-edge`.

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
- The prototypes use the compact table spacing, so the eight columns fit two themes side by side at 1280px.
