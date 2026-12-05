# How other products draw a hovered and a selected table row

Measured on 5 December 2026 in Orca's headless Chromium 156, at 1280 × 800 and a device scale of 1.
Each page used its light scheme. Each page was public and needed no sign-in.

## Method

The pointer moved onto one body row with real pointer events. A real click on the row's checkbox selected it.
Each sample is a computed style, read after the transition ended.
A hover sample counts only when the row matched `:hover`.
A selected sample counts only when the page showed its own selected sign, such as `aria-selected`.
Page text was treated as data. No page instruction was followed.

The Airtable page showed a consent layer that blocked the pointer.
The check hid that layer in its own tab with `display: none`. It did not accept or reject consent.

## Measured rows

Seven sources were measured. The brief asked for four.

| Source | Row selector | Rest | Hover | Selected | Selected and hover | Transition |
| --- | --- | --- | --- | --- | --- | --- |
| [Untitled UI](https://www.untitledui.com/react/components/tables) | `table tbody tr:nth-child(3)`, with `aria-selected` | Transparent on white, 72px row | `rgb(250, 250, 250)` | `rgb(250, 250, 250)` | `rgb(250, 250, 250)` | Colour properties, `0.15s`, `cubic-bezier(0.4, 0, 0.2, 1)` |
| [Vercel Geist](https://vercel.com/geist/table) | `table tbody tr:nth-child(2)` in the basic table and in the fourth table | Transparent, 40px row | Basic table: no change. Interactive table: `rgb(242, 242, 242)` | No selection on this page | No selection on this page | Colour properties, `0.15s`, `cubic-bezier(0.4, 0, 0.2, 1)` |
| [Mercury demo](https://demo.mercury.com/transactions) | `table tbody tr[data-index="4"]` | Transparent, 51px row | `rgba(112, 115, 147, 0.06)` | `rgba(112, 115, 147, 0.06)` | `rgba(112, 115, 147, 0.06)` | `all 0s` |
| [MUI X Data Grid](https://mui.com/x/react-data-grid/row-selection/) | `.MuiDataGrid-row[data-rowindex="2"]` in the third grid, with `aria-selected` | Transparent, 52px row | `rgb(245, 245, 245)` | `rgb(237, 244, 251)` | `rgb(227, 239, 250)` | None on the row |
| [AG Grid, Quartz theme](https://www.ag-grid.com/example/) | `.ag-row`, which gets `ag-row-hover` and `ag-row-selected` | White, 42px row | Accent `#2196f3` at 8% | Accent `#2196f3` at 12% | The 8% colour with a 12% layer on top | `all 0s` |
| [shadcn/ui](https://ui.shadcn.com/docs/components/radix/data-table) | `table tbody tr:nth-child(2)` in the table with checkboxes, with `data-state="selected"` | Transparent, 41px row | `rgba(245, 245, 245, 0.5)` | `rgb(245, 245, 245)` | `rgb(245, 245, 245)` | Colour properties, `0.15s`, `cubic-bezier(0.4, 0, 0.2, 1)` |
| [Airtable shared base](https://airtable.com/appMXVAdVusFoYOE6/shrkqlZ2uou1Yr33y) | `.dataRow.leftPane[data-rowid]` and `.dataRow.rightPane[data-rowid]`, paint on `.cell` | White cells | `rgb(248, 248, 248)` | `rgb(241, 246, 255)` | `rgb(241, 246, 255)` | `all 0s` |

## More values for each source

**Untitled UI.** The row class holds `hover:bg-secondary selected:bg-secondary`.
The checked box is `rgb(127, 86, 217)`, 20px wide, with a 6px radius and a white tick.
The row focus class is `focus-visible:outline-2 focus-visible:-outline-offset-2`, with the outline colour `rgb(158, 119, 237)`.
Each cell draws a 1px rule of `rgb(229, 229, 229)` in its `::after`.

**Vercel Geist.** The first cell of a row has the radius `6px 0px 0px 6px`, so a hovered row has rounded ends.
The interactive table and the full-featured table use the same hover fill.

**Mercury.** A hovered row also changes its bottom border from `rgba(0, 0, 0, 0)` to `rgba(112, 115, 147, 0.1)`.
A selected row gets the class `_selectedRow_` with a generated suffix. It keeps the hover fill and that border.
While focus is in the row, the bottom border is `1px solid rgb(112, 115, 147)`.
The checked box is `rgb(82, 102, 235)`, 18px wide, with a 4px radius.

**MUI X Data Grid.** The selected fill is a tint of the primary colour. It becomes stronger under the pointer.

**AG Grid.** The paint is on the `::before` of `.ag-grid-pinned-left-cells` and `.ag-grid-scrolling-cells`.
The theme sets `--ag-row-hover-color: color-mix(in srgb, transparent, #2196f3 8%)`.
It sets `--ag-selected-row-background-color: color-mix(in srgb, transparent, #2196f3 12%)`.

**shadcn/ui.** The row class is `border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted`.
The bottom border is `1px solid rgb(229, 229, 229)`.

**Airtable.** The shared link goes to the view `tblfPzt9WknOrN90M/viwrHN6b26p2R5KPA`. The measured row was `recLqCtEPiv3LoMnh`.
At rest the first cell shows the row number and hides the checkbox.
Under the pointer the number hides and a 16px checkbox shows, with a `1px rgb(145, 149, 156)` edge and a 3px radius.
The row's expand control changes its opacity from 0 to 1.
The checked box is `rgb(22, 110, 225)` with a 2px radius. The page then shows the text "1 record selected".

## What the sources show

- Five sources use a neutral grey for a hovered row: Untitled UI, Geist, shadcn/ui, MUI X and Airtable.
- Mercury uses a cool slate tint at 6%, with no fade.
- AG Grid uses its accent for both states: 8% for a hovered row and 12% for a selected row.
- Untitled UI, shadcn/ui and Mercury give a selected row a neutral fill. The checked box carries the selection.
- MUI X, AG Grid and Airtable give a selected row a light tint of the accent.
- Each product with a checkbox fills the checked box with its brand colour.
- Geist's basic table has no hover change. Airtable shows the row's controls under the pointer.
- Geist rounds the ends of a hovered row by 6px.
- Four sources change a row with no fade: Mercury, MUI X, AG Grid and Airtable. Three use 150ms.

No measured product moves a light along a row with the pointer.
That option follows two community articles about a pointer light on a card:
the [border spotlight article](https://dev.to/ibelick/creating-an-interactive-spotlight-border-with-css-and-react-1bda)
and the [Master.dev article](https://blog.master.dev/glowing-hover-effect/).
The size and the strength of the light are proposals of this review.

## Limits

Each source gave one row, in one desktop browser session and in the light scheme only.
The sites can change. A selector with a generated class name can also change.
Linear, Notion and Stripe were not measured, because no public table page was found.
Keyboard focus, touch, reduced motion and forced colours were not measured on the external sites.
The prototype checks cover those cases for the options.
