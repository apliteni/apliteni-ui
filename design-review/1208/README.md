# Selected table row: two tint strengths (#1208)

`[designer] claude-fable-5-2`, self-checked. This folder holds design variants only. It changes no kit file.

The owner chooses one strength for the accent tint of a selected table row. Each variant also fills the checked row checkbox with the accent.

| File | Content |
| --- | --- |
| `variant-a.html` | Prototype of variant A. One file, no network. The Light and Dark switch is at the top right. |
| `variant-b.html` | Prototype of variant B. Same table, same data. |
| `variant-a-light-1280.png`, `variant-a-dark-1280.png` | Variant A at 1280 px. |
| `variant-b-light-1280.png`, `variant-b-dark-1280.png` | Variant B at 1280 px. |

Each page shows an invoice table with three selected rows and one current row. Below it, four tables show one row in each state: Rest, Hover, Selected, "Selected, hover", "Selected, focus", Current, "Current, selected" and Target. The four tables are the row table, the dense table, the zebra table and a table with pinned columns. In the prototype you can tick each checkbox, and the real pointer hover works.

## The two variants

| | Variant A | Variant B |
| --- | --- | --- |
| Tint | 6% of `--accent` on the table ground | 16% of `--accent` on the table ground |
| Light fill, default accent | `#f6f2fc` | `#e7ddf7` |
| Dark fill on a card, default accent | `#2a233a` | `#392d4f` |
| Dark fill on the page, default accent | `#181322` | `#291e3a` |
| Checked row checkbox | Fill `--accent-strong`, edge `--accent`, mark `--accent-contrast` | The same |

Variant A is the strength of the owner's example picture, where the row is `#f7f5fc` on white. Variant B is the strongest tint that keeps the row text at 4.5:1. At 18% the computed lowest ink is 4.46:1 in light and 4.49:1 in dark.

The fill is opaque: `color-mix(in srgb, var(--accent) <strength>, var(--table-bg))`. A pinned cell then covers the columns that scroll under it.

## Criteria

I wrote these criteria from the brief before I made the variants.

1. Each text ink of a row keeps at least 4.5:1 on the tint, in light and in dark, under all four accents.
2. The checked row checkbox has an accent fill, and its mark stays visible.
3. A selected row is different from a hovered row, the current row and a target row, in each table look.
4. The checkbox edge and the focus ring keep at least 3:1 on the tint.

## Measured contrast

I measured each number in the browser on the prototype page. Each number is the lowest of the four accents, and the brackets name that accent.

| Ink on the selected row | A light | A dark, card | A dark, page | B light | B dark, card | B dark, page |
| --- | --- | --- | --- | --- | --- | --- |
| `--strong`, the row ink | 17.53 (violet) | 14.82 (emerald) | 17.97 (emerald) | 14.83 (violet) | 12.23 (emerald) | 15.04 (emerald) |
| `--text` | 15.15 (violet) | 12.11 (emerald) | 14.68 (emerald) | 12.81 (violet) | 9.99 (emerald) | 12.28 (emerald) |
| `--muted` | 5.55 (violet) | 5.67 (emerald) | 6.88 (emerald) | 4.69 (violet) | 4.68 (emerald) | 5.75 (emerald) |
| Lowest status ink, `--chip-danger-ink` | 5.46 (violet) | 8.30 (emerald) | 10.06 (emerald) | 4.61 (violet) | 6.85 (emerald) | 8.41 (emerald) |
| Lowest badge text on its badge fill | 4.85 (danger) | 6.42 (danger) | 7.91 (danger) | 4.85 (danger) | 5.38 (info) | 6.53 (info) |
| Checkbox mark on its fill | 6.47 (emerald) | 5.70 (violet) | 5.70 (violet) | 6.47 (emerald) | 5.70 (violet) | 5.70 (violet) |
| Checkbox edge on the row | 5.92 (emerald) | 5.07 (violet) | 6.15 (violet) | 5.06 (phoenix) | 4.31 (violet) | 5.31 (violet) |
| Focus ring on the row | 15.15 (violet) | 12.11 (emerald) | 14.68 (emerald) | 12.81 (violet) | 9.99 (emerald) | 12.28 (emerald) |

Both variants keep each row ink at 4.5:1 or more. Variant B has little room: its lowest ink is 4.61:1 in light and 4.68:1 in dark.

The kit gives no accent ink to text in a table cell, and a link in a cell takes the row ink. If an app puts accent ink in a selected row, variant B gives it 4.31:1 on a dark card under the default accent. Variant A gives it 5.07:1. The kit holds the target wash at 12% for this reason (`src/styles/table.css:267-269`).

In dark under the default accent, the checkbox fill `--accent-strong` has only 2.23:1 to 3.18:1 against the row. So the edge of the checked box takes `--accent`, and the edge keeps 4.31:1 or more.

## How different the selected row is

The number is the colour difference (CIEDE2000) between the selected fill and the other fill, in the row table. A smaller number means that the two fills look more alike. For scale, the hover grey of the kit differs from a row at rest by 4.0 in light and in dark.

| Selected row against | A light | A dark, card | B light | B dark, card |
| --- | --- | --- | --- | --- |
| A row at rest | 6.0 (3.9 to 6.0) | 4.6 (4.0 to 7.9) | 13.6 (9.6 to 13.6) | 10.0 (9.7 to 18.9) |
| A hovered row or the current row, grey | 4.2 (1.6 to 5.2) | 2.9 (2.9 to 8.9) | 11.0 (6.3 to 11.0) | 6.8 (6.8 to 19.2) |
| A target row, 12% accent wash | 4.6 (3.6 to 4.6) | 3.3 (3.3 to 7.9) | 3.3 (2.2 to 3.3) | 2.3 (2.3 to 3.4) |

The first number is the default accent. The brackets give the range of the four accents.

- Variant A is near the grey of the hovered row and the current row. Under the ocean accent in light the difference is 1.6. The accent checkbox then carries the difference.
- Variant B is near the target wash, because 16% and 12% are close. A target row has no checked box, so the checkbox carries the difference there.
- No one strength is far from both the grey and the target wash. The 4.5:1 limit stops the tint at about 17%.
- In a dense or zebra table the hover grey is `--surface-2`. Against it the default accent gives 4.2 and 8.2 for variant A, and 10.4 and 13.7 for variant B, in light and on a dark card.

## Compare

| Variant | When it is right | What it costs |
| --- | --- | --- |
| A, 6% | The table must stay calm. It is the look of the owner's example. Text contrast has room, at 5.46:1 or more. | The fill is near the hover grey and the current grey. In dark on a card the difference is 2.9. The checkbox does most of the work. |
| B, 16% | The selection must show at a glance, also in a long table and in dark. It is far from hover and from the current row. | Text contrast is at its limit, at 4.61:1. It is near the target wash. Accent ink in a selected row falls to 4.31:1 on a dark card. No stronger step is possible later. |

I rejected the strengths from 8% to 14%. They are within 2% of the 12% target wash or of variant A, so the owner would not see two clearly different options.

## Decisions in both variants

- The tint applies to a checked row in each table look. Today only the row table fills a checked row, and a checked row in a dense or zebra table has no fill.
- A row that is current and selected keeps the grey current fill. Its accent checkbox shows that it is selected.
- A selected target row takes the selected tint, as it takes the selected fill today.
- A hovered selected row keeps its tint. It takes only the marks of its table look: the two lines in the row table and the round ends in the dense table. In a zebra table a hovered selected row does not change.
- The select-all box in the header takes the accent fill when it is checked or partial.
- A disabled row checkbox keeps its disabled paint.
- The rule names only `.ui-table__selection`. Each other checkbox keeps the quiet ink mark.
- The kit has no pressed paint for a checkbox, so the pages show no pressed state.

## The rules of the prototype

```css
/* Selected row. The page sets --row-selected-tint to 6% (A) or 16% (B). */
.ui-table tbody tr:has(> .ui-table__selection :checked):not(.is-current) > :is(td, th) {
  background-color: color-mix(in srgb, var(--accent) var(--row-selected-tint), var(--table-bg));
  color: var(--selected-ink);
}
/* Checked or partial row checkbox. */
.ui-table__selection input[type="checkbox"]:enabled:is(:checked, :indeterminate) { background: var(--accent-strong); border-color: var(--accent); }
.ui-table__selection input[type="checkbox"]:enabled:is(:checked, :indeterminate)::after { border-color: var(--accent-contrast); }
```

The prototype repeats the first selector for the hover rules and the row-table rules of the kit, so that it wins over them. A build changes those kit rules in place.

Proposed design-system change: the kit has no token for a selected-row tint. Add one strength token, working name `--row-selected-tint`, with the value 6% or 16% in both themes, in `src/tokens/tokens.css`. The nearest token today is `--selected-fill`, the grey that a selected row has now.

## Kit rules

- Selected row fill: "A selected item is the one exception", `docs/foundations.md`. It gives a selected entry `--selected-fill` with `--selected-ink`. The approved plan changes this for a table row, so the build must change this text.
- Selected colours: the "Changes" section of `AGENTS.md` says that a rule for a selected entry points at `--selected-fill` and `--selected-ink` and sets no colour of its own. `stories/selected-fill.test.js` holds it. The build must add the table row tint to that rule and that gate.
- Row ink: both variants keep `--selected-ink` on the selected row.
- Checked box: `src/styles/input.css:314-325` gives each checked box the quiet ink mark. The variants change only the box in `.ui-table__selection`.
- Target row: `src/styles/table.css:281-291`, the 12% accent wash. Both variants leave it as it is.
- Actions on selected rows: "Act on selected rows from a selection bar", Component choice page. The pages show no selection bar, because the tint does not change it.
- Accent use: "Give accents a job", Density and accents page. The accent in a selected row is the job "state".

## Checks

- axe-core 4.14.1 on each page in light and dark: 0 violations, 39 passed rules. axe could not judge the contrast of 27 to 31 nodes on a tinted or lined row. The table above covers those rows.
- The forced "Hover" and "Selected, hover" rows have the same computed fill, lines, ink and corner radius as a real pointer hover, in all four tables.
- AI-look scan: 0 errors. Its 4 warnings are kit rules for parts that the pages do not show.
- `stories/story-css.test.js` and `react/src/story-css.test.ts` did not run, because these pages are not stories.
- The body does not scroll sideways at 390, 820, 1440 and 2560 px.

## Limits

- The pages are made for 1280 px. At 390 px the card cuts a table that has no scroll frame.
- Forced colours are not checked.
- The flat-card band rules of `src/styles/table.css` also name selected rows. The prototype does not cover them.
- Only Chromium was used.
- The numbers for the phoenix, ocean and emerald accents come from the page with `data-accent` set by script. The pages have no accent switch.
- The data is invented. The fonts are IBM Plex Sans and Poppins (SIL Open Font License), Latin subset, inside each file.
