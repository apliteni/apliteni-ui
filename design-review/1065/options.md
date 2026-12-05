# Alternatives for the hovered row and the selected row

Choose one option for the hovered row and one option for the selected row.
These are review prototypes. They do not change the shipped kit.
No option is selected.

Each file holds its CSS, its script and its fonts. Each file is about 1.26 MiB, below the 5 MiB limit.
Open a file directly. The two rows of links at the top show each pair of options without a second file or a network request.

## How to judge an option

These points were written before the options were drawn.

- A hovered row is clear without a plain grey fill. The owner rejected the grey fill here and in the card round.
- A hovered row and a selected row have different signs.
- A selected row is visible with no pointer, on touch and in forced colours.
- Text keeps 4.5:1. A selected fill keeps the 1.1:1 floor of Foundations: Elevation.
- The focus ring of a row and of a box stays visible.
- A hover changes at once and moves no content.
- Each state has one sign, not two.

## Options for the hovered row

| ID | Title | What the user sees | Source | Tradeoff | Kit rule and token change |
| --- | --- | --- | --- | --- | --- |
| [now](now.html) | Current look | The row under the pointer takes the grey fill of the kit. The fill is square and goes from edge to edge. | The kit. The brief dates the grey fill to 0.7.1. | The owner rejected this grey fill. | Follows Dense tables: Use the right surface. Its fill is `--surface-3`. |
| [hover-quiet](hover-quiet.html) | No band | The row under the pointer keeps its ground. Only the edge of its checkbox turns to strong ink. | [Vercel Geist](https://vercel.com/geist/table), whose basic table has no hover change. [Airtable](https://airtable.com/appMXVAdVusFoYOE6/shrkqlZ2uou1Yr33y), where the row controls appear under the pointer. | The eye has no guide across a wide table. A table with no checkbox column has no hover sign. | Changes the Do line of Dense tables: Use the right surface. Adds no token. |
| [hover-tint](hover-tint.html) | Accent tint | The row under the pointer takes a light accent tint. The band has rounded ends and stops 8px short of the card edge. | [AG Grid Quartz](https://www.ag-grid.com/example/), which mixes 8% accent for a hovered row. Vercel Geist, which rounds the row ends by 6px. | The tint is 1.06:1 on the card in light, fainter than the grey at 1.14:1. It is close to the current selected wash. | Changes the Do line of Dense tables: Use the right surface. Proposes a hover tint of 4% accent in light and 7% in dark. |
| [hover-light](hover-light.html) | Pointer light | A soft accent light follows the pointer along the row. The far ends of the row keep their ground. | The [border spotlight](https://dev.to/ibelick/creating-an-interactive-spotlight-border-with-css-and-react-1bda) and [masked glow](https://blog.master.dev/glowing-hover-effect/) articles. No measured product uses it on a table row. | It needs script for the pointer position. It is the strongest of the options, up to 1.29:1 in dark. | Changes the Do line of Dense tables: Use the right surface. Proposes a 220px light at 11% accent in light and 16% in dark. |

## Options for the selected row

| ID | Title | What the user sees | Source | Tradeoff | Kit rule and token change |
| --- | --- | --- | --- | --- | --- |
| [now](now.html) | Current look | A selected row takes a light accent wash from edge to edge. The wash is 5% accent in light and 9% in dark. | The kit, #782 and #814. | The wash is outside the selected-entry pair. In light it measures 1.08:1 on the card, below the 1.1:1 floor. | Does not use `--selected-fill` and `--selected-ink`. The kit lists the row as a form control, not a list entry. |
| [selected-pair](selected-pair.html) | Kit pair | A selected row takes `--selected-fill` and `--selected-ink`, as each other selected entry of the kit does. Rows that touch join into one rounded block. | [Untitled UI](https://www.untitledui.com/react/components/tables), [shadcn/ui](https://ui.shadcn.com/docs/components/radix/data-table) and [Mercury](https://demo.mercury.com/transactions). Each one gives a selected row a neutral fill. | The fill is grey. It equals the grey of the current hover, so use it with a different hover option. | Keeps the selected-entry rule. Adds no colour value. |
| [selected-box](selected-box.html) | Box only | A selected row keeps its ground. Its checked box is the only sign. | The kit's dense table, which marks a selected row only with its box. | A selected row is easy to miss in a long table. The selection bar must give the count. | Keeps the selected-entry rule, because the row sets no colour. Does not follow "selection is a background highlight" in Foundations: The focus ring. |
| [selected-block](selected-block.html) | Accent block | A selected row takes an accent wash with rounded ends that stop 8px short of the card edge. Rows that touch join into one block. | Airtable, [MUI X](https://mui.com/x/react-data-grid/row-selection/) and AG Grid. Each one gives a selected row a light tint of its accent. | The kit then has two selected styles: grey for a menu entry and accent for a table row. | Changes the selected-entry rule. Proposes that `src/tokens/tokens.css` sets `--selected-fill` for a table row to 6% accent in light and 9% in dark. |

## One tradeoff for each rounded band

Accent tint, Pointer light, Kit pair and Accent block draw a band with rounded ends, 8px inside the row.
The kit's code keeps each row fill square and opaque. Its comment in `src/styles/table.css` gives the reason:

> Each fill is opaque and square, so a pinned cell still covers the columns that scroll under it.

The prototypes have no pinned column and no action cell. These two cases are not tested.
If the owner chooses a band, the production work must find a build that keeps a pinned cell opaque.
A band with square ends that goes from edge to edge has no such cost. Ask for it if the round ends are not important.

## Pairs to compare

The page shows each of the 16 pairs. These three pairs are a good start.

| Pair | Link | Why |
| --- | --- | --- |
| Accent tint with Accent block | [hover-tint.html#hover=tint&selected=block](hover-tint.html#hover=tint&selected=block) | One accent ramp: 4% for hover, 6% for selected, 8% for both, in light. |
| No band with Kit pair | [hover-quiet.html#hover=quiet&selected=pair](hover-quiet.html#hover=quiet&selected=pair) | The strict kit answer. No new token and no rule change for selection. |
| Pointer light with Box only | [hover-light.html#hover=light&selected=box](hover-light.html#hover=light&selected=box) | The strongest hover with the quietest selection. |

Kit pair with the current hover gives the same grey to both states. Do not use that pair.

## Kit conflicts for the decision

The prototypes show each exception for review. They do not approve a new design-system value.

Dense tables: Use the right surface has this Do line:

> Mark a hovered row with an inset grey fill, with room at both ends.

Each hover option but the current look changes this line. No band removes the fill. Accent tint and Pointer light replace the grey with the accent.

AGENTS.md, Changes, has this rule:

> A rule for a current or selected entry, or for a part in it, points at the two tokens and sets no colour value of its own.

`stories/selected-fill.test.js` holds this rule. It does not include the table row, because it reads a checked box as a form control.
So the current accent wash breaks no test, but it is a second selected style in the kit.
Kit pair moves the table row into the rule. Box only gives the row no colour. Accent block keeps a second style and gives it a token.

Foundations: Elevation names a 1.1:1 floor for a selected fill.
The current wash measures 1.08:1 in light on the card. Accent block uses 6% in light to reach 1.10:1.

Proposed design-system change: give each chosen value a semantic token before production work.
The prototype's `--proposal-*` properties mark values that are not approved kit tokens.

| Property | Light | Dark | Used by |
| --- | --- | --- | --- |
| `--proposal-row-inset` | `--space-2` (8px) | Same | Each rounded band |
| `--proposal-row-radius` | `--radius-sm` (9px) | Same | Each rounded band |
| `--proposal-hover-tint` | 4% | 7% | Accent tint. Pointer light with reduced motion |
| `--proposal-selected-tint` | 6% | 9% | Accent block |
| `--proposal-light-size` | 220px | Same | Pointer light |
| `--proposal-light-strength` | 11% | 16% | Pointer light |

## Input behaviour

Each page reads `location.hash` at load and on `hashchange`.
The format is `#hover=<id>&selected=<id>`, with the ids `now`, `quiet`, `tint`, `light` and `now`, `pair`, `box`, `block`.
A bare option id such as `#hover-tint` or `#selected-box` sets one state. `#now` sets both states to the current look.
An unknown value keeps the file's own option. `&reduced=1` shows the reduced-motion look.

Light and dark examples sit side by side on a wide screen and stack on a phone.
There is no device frame and no theme switch.
The first table shows each state as a fixed picture. The second table is live.

| Input | Response |
| --- | --- |
| Mouse | The hovered row changes at once, with no fade. The light follows the pointer only in Pointer light. |
| Keyboard | Tab reaches each box. The kit's ring shows on the box and on a focused row. Space selects the row. |
| Touch | No hover sign in the three new hover options. A tap on a box selects the row, and the selected sign shows. |
| Reduced motion | Pointer light becomes a still tint of 4% in light and 7% in dark. The other options have no motion. |
| Forced colours | Each fill goes away. The checked box and the focus rings stay. Accent tint and Pointer light give a hovered row a dotted line. |

The current look has no hover sign in forced colours. No band has none there too, because the box edge is a system colour.
The kit's own hover rule is not behind `(hover: hover)`. On a touch screen a tapped row keeps the grey fill until the next tap.
The three new hover options are behind `(hover: hover)`, so a tap leaves no fill.

The demo data is fabricated: six client names, four status words and six amounts.
The pages save no data and open no record.

## Ideas that were not drawn

- A stripe on one side of the row. Foundations gives a selected entry no accent and no edge.
- An accent outline for a selected row. Foundations keeps an outline for focus.
- A solid accent fill for a selected row. The status words and the checked box would need new colours on it.
- A row that lifts with a shadow. It moves content and adds a second sign.
- An underline below the title of a hovered row. It reads as a link.

## Source kit

Base revision: `c6409de3`, kit version 0.242.0. The pages embed `src/index.css` and `react/src/DataTable.css` from that revision.
The markup follows the kit's DataTable: a card, a `ui-table ui-table--hover` table, a selection column, a status word and a numeric cell.
The prototypes keep the kit's spacing, type, corners, focus ring and row height. No option moves a cell.

The current code confirms these facts:

- `src/styles/table.css` gives a hovered row `--surface-3` and a square fill.
- `src/styles/table.css` gives a selected row `color-mix(in srgb, var(--accent) var(--card-tint), var(--table-bg))`.
- `src/styles/table.css` gives a selected row under the pointer the same mix with `--card-tint-hover`.
- `src/tokens/tokens.css` sets `--selected-fill` to `--surface-3`: `#eef0f5` in light and `#2d293c` in dark.
- The row rules do not apply to a dense table or a zebra table.

The embedded fonts are IBM Plex Sans and Poppins, under the SIL Open Font License.
Their payload and their licence notices come from `design-review/1063/now.html` on the branch `design/1063-alternatives`.
The pages embed no external image and no customer data.

## Evidence

[Research](research.md) records the measured sources and their limits.
[Screens](screens/) holds, for each file, a 1280 × 800 picture, a 390 × 844 picture, a full phone page and a forced-colours picture.
[Verification](verification.md) records the checks and the open points. [The check record](verification.json) holds each measured value.

## Kit rules

- Hovered row: Dense tables: Use the right surface. Motion: Change a hover at once.
- Selected row: AGENTS.md, Changes. Foundations: Elevation. Foundations: The focus ring.
- Contrast: Foundations: Text ink. Foundations: Colour and contrast.
- Focus: Foundations: The focus ring.
- Input fallback: Motion: Honor reduced motion.
