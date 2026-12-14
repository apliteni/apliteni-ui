# Slice 1 of #979: table parts, view menus and the first start

These files are variant prototypes for the owner's variants rounds. They are not kit code.
Each HTML file holds one criterion. It has no network request and it keeps its CSS inline.
Every variant shows the same Transactions table of the demo app Ledgerline, in the light theme with the default accent.
All data is fabricated.

## How to read a prototype

- The bar at the top selects the variant and the state. The screen below the bar is live, so hover and the keyboard work.
- A link opens one variant in one state: `<file>.html#<variant>-<state>`, for example `2b-amount-filter.html#c-error`. The first state has no suffix.
- "Kit rules" in the bar lists each screen part with its rule and the page of the rule.
- `shots/` holds a picture of each variant in each state at 1280x800, each variant at rest at 390x844, and nine hover pictures. The name of a picture is `<criterion>-<variant>-<state>-<width>.png`.
- `src/` holds the sources. `node .design/979c-tables/src/build.mjs` builds the 7 files again. It needs the installed packages of the repository.

| File | Criterion | Variants | States |
| --- | --- | --- | --- |
| `1a-totals-charts.html` | 1a Totals row with charts | A Footer rows, B Top row, C Band above | Closed, Open, Focus |
| `1b-category-select.html` | 1b Category select in a cell | A Ghost select, B Proposed value, C Outlined when empty | Rest, Open, Focus |
| `1c-skeleton-rows.html` | 1c Skeleton rows under the table head | A Rows, then message, B Message, then rows, C Message over rows | No rows, Focus, Loading, No matches |
| `2a-saved-views.html` | 2a Saved views of a table | A Select at the bar start, B Tiles on their row, C Select in the title row | Rest, Open, Focus, Changed |
| `2b-amount-filter.html` | 2b Amount fields in the filter bar | A Chip with panel, B Fields in the bar, C Presets and fields | Rest, Open, Focus, Set, Error |
| `2c-more-filters.html` | 2c List of more filters | A Names, then the chip, B Kit menu of values, C One panel | Rest, Open, Focus, Filter added |
| `3-first-start.html` | 3 First start | A Message, B Steps in a prompt card, C Benefits beside a picture | Rest, Focus |

2a B and 2b B have no Open state, because no part of them opens.

## Recommendations

| Criterion | Recommendation | Reason | Kit change before a build |
| --- | --- | --- | --- |
| 1a | A Footer rows | It keeps the totals where the kit puts them. | None |
| 1b | B Proposed value | Only this variant shows the proposed category in the cell. | A search field in `ProposedValue` |
| 1c | A Rows, then message | The rows stand directly under the head and no part covers a different part. | A still skeleton bar and a fade step |
| 2a | A Select at the bar start | The view stands beside the filters that it stores, and it holds any number of views. | None |
| 2b | A Chip with panel | The bar stays on one row at each width and the amount is free. | A range filter in `FilterBar` |
| 2c | B Kit menu of values | The kit has this part, and one pick adds the filter with its value. | None |
| 3 | A Message | It is the kit's `EmptyState` as it is, with one action. | None |

## 1a. A totals row whose charts open below it

Sketch pattern: `analytics/table-summary-graphs`.

Variants:

- **A Footer rows.** The totals are the footer rows of the table: Money in, Money out and Net change. The first footer row holds the Charts button. The charts open below the footer rows.
- **B Top row.** The totals are one row directly under the table head. The row holds the Charts button and the three figures. The charts open below that row, above the transactions.
- **C Band above.** The totals are a stat band between the filter bar and the table, as the sketch pattern draws them. The charts open between the band and the table.

In each variant the charts are a line chart, "Net change by month", and a bar chart, "Money out in December". A quiet dropdown groups the bar chart by category or by account. The totals and the bar chart follow the filters.

Recommendation: **A Footer rows**. It keeps the totals where the kit puts them, so a build needs no kit change. Limit: in a long table, the reader must scroll to the end to find the totals and the charts.

**Kit conflict (B and C).** The kit says: "The totals of a list go in the table's footer rows, not in a stat band." (Components, Tables and figures, Stat bands). B and C put the totals in a different place. Two ways:

1. Follow the kit: choose A.
2. Change the kit: change that sentence so that the totals of a list can also stand under the table head (B) or in a stat band above the table (C).

Kit rules followed:

| Part | Rule | Page |
| --- | --- | --- |
| Totals (A) | The totals of a list go in the table's footer rows, not in a stat band. | Components, Tables and figures |
| Totals (C) | Use a stat band: Put key figures in a stat band, not in a card of parts. | Charts |
| Opener | Keep the words: Give every button words, and add a glyph only to help them. | Button labels |
| Charts area | Open a panel at its control: A panel opens next to the control that opened it. | Component choice |
| Charts | Switch a chart to its table: Open a chart's Chart and Table switch on Chart, and leave it out of a card with one view. | Charts |
| Chart kinds | Choose the chart for the question: Draw each card with the kit chart that shows its answer. | Dashboards and reports |
| Chart cards | Give an overview block a soft card: Use a soft card for a block of an overview that stands beside other blocks. | Cards |
| Group select | Show only the value: Show only the chosen value or the placeholder in a dropdown trigger. | Dropdown |
| Amounts | Align numeric values: Right-align numeric headers and values. | Dense tables |

## 1b. A category select in a cell

Sketch pattern: `data/table-cell-edit`.

Variants:

- **A Ghost select.** Each Category cell is a quiet dropdown with a search field. A row with no category shows "None". A proposed category has no place.
- **B Proposed value.** Each cell is the kit's `ProposedValue`. A proposed category shows in the cell with Apply and Dismiss buttons.
- **C Outlined when empty.** A row with a category shows a quiet dropdown. A row with no category shows an outlined select with the words "Choose category". Its menu puts the proposed category first, in a group "Suggested".

The Category column has a fixed width, so a pick does not move the columns.

Recommendation: **B Proposed value**. Only this variant shows the proposed category in the cell, and the kit has the part for it.

**Kit conflict (B).** The kit says: "Give a dropdown a search field at ten options, or whenever its options come from data, and size a form dropdown or native select to its longest option up to the field width." (Component choice, Add dropdown search). `ProposedValue` opens a menu with no search field, and the list has 12 categories. The variant shows the kit part as it is. Two ways:

1. Follow the kit: add a search field to the menu of `ProposedValue`. This is a kit code change with no change of a rule.
2. Change the kit: add an exception for `ProposedValue` to that rule.

Kit rules followed:

| Part | Rule | Page |
| --- | --- | --- |
| Cell control (A, C) | A ghost select shows the label of the chosen option. | Components, Actions, Dropdown |
| Cell control (B) | ProposedValue is a select with a value that the app proposes and the user decides on, such as a category that a rule found for a payment. | Components, Forms, Proposed value |
| Search in the menu (A, C) | Add dropdown search: Give a dropdown a search field at ten options, or whenever its options come from data. | Component choice |
| Suggested group (C) | Set group labels apart: Show a group label in bold muted ink at the size of its options, and do not indent the options. | Dropdown |
| Column width | Keep updates stable: Keep the table stable while results update. | Dense tables |
| Trigger text | Show only the value: Show only the chosen value or the placeholder in a dropdown trigger. | Dropdown |
| Menu | Open a panel at its control: A panel opens next to the control that opened it. | Component choice |
| Phone | Scroll instead of squeezing: Scroll columns instead of squeezing them. | Dense tables |

## 1c. Skeleton rows below the real table head

Sketch pattern: `data/empty-state`. This part has no kit rule page, so it starts from the pattern.

Variants:

- **A Rows, then message.** Four ghost rows stand under the real head. The message and the Import button stand below them.
- **B Message, then rows.** The message stands under the head. Four ghost rows stand below it.
- **C Message over rows.** Seven ghost rows fill the table. The message stands on top of them, in the centre.

The ghost rows do not move, and each row is lighter than the row above it. This makes them different from the Loading state, where the bars shimmer. The No matches state shows the kit's `EmptyState` with no ghost rows, because the table has rows that the filter hides.

Recommendation: **A Rows, then message**. The rows stand directly under the head, as the criterion says, and no part covers a different part. Limit: at 390x844 the Import button is at the lower edge of the first screen. B puts the button higher.

Proposed design-system change (A, B and C): the kit has no still skeleton bar and no step of fade for ghost rows. The bars use the fill of the kit skeleton, `color-mix(in srgb, var(--text) 8%, transparent)`, with no shimmer. Each row is lighter than the row above it. Two ways: keep the kit's shimmer skeleton for the ghost rows, or add a still skeleton bar and a fade step to the kit.

Kit rules followed:

| Part | Rule | Page |
| --- | --- | --- |
| Message | Explain what is missing and show the next step: Say what is missing and include an action that helps the reader continue. | Empty states |
| Table head | Keep updates stable: Keep the table stable while results update. | Dense tables |
| One action | Emphasize one action: Use one accent button for the main action and a quiet weight for each other action. | The page |
| Action words | Keep the words: Give every button words, and add a glyph only to help them. | Button labels |
| Action label | Say the noun once: Leave a noun out of a label its frame already names. | Labels and titles |
| Loading state | Screen loading: Design pending state for the whole screen, not only its button, and announce it. | State set |
| Surface | Leave the page's own content flat: Use a flat group for content that is the page itself, such as its settings groups or its main list. | Cards |

## 2a. Saved views of a table

Sketch pattern: `data/table-view-menus`.

Variants:

- **A Select at the bar start.** A quiet dropdown stands before the search field. It shows the name of the view. Its menu has the head "Saved views".
- **B Tiles on their row.** The views are tiles on a row of their own above the toolbar.
- **C Select in the title row.** The same quiet dropdown stands at the end of the title row. At 560px and below, the kit puts it under the title.

A view stores the values of the filters. When the reader changes a filter of a saved view, the Changed state shows a "Save view" button after the filters. In A and C, the menu head then also shows "Save as new". The first view, "All transactions", cannot change, so its button reads "Save as new view".

Recommendation: **A Select at the bar start**. The view stands beside the filters that it stores, and it holds any number of views. Limits of B: at 390 the 4 tiles take 2 rows, and each new view adds a tile.

No variant has a kit conflict.

Kit rules followed:

| Part | Rule | Page |
| --- | --- | --- |
| View select (A, C), view tiles (B) | Choose the form of a choice: Use tiles alone on their row, or as a filter with a separator before the next control, and otherwise a quiet dropdown. | Component choice |
| Tiles or tabs (B) | Match controls to panels: Use tabs to switch panels and tiles for a choice that owns no panel. | Component choice |
| Trigger text (A, C) | Show only the value: Show only the chosen value or the placeholder in a dropdown trigger. | Dropdown |
| Menu head (A, C) | Put panel actions in the head: Put the panel title and its one or two actions in head. | Dropdown |
| Menu place (A, C) | Open a panel at its control: A panel opens next to the control that opened it. | Component choice |
| Place (A) | A quiet dropdown takes size sm on a toolbar or a title row. Where it starts a row, its value starts on the column edge. | Components, Forms, Segmented. Components, Actions, Dropdown |
| Place (C) | tools puts small tools for the whole page at the end of the title row, such as a version badge, a period picker or a size sm button. | Components, Page structure, Page shell |
| Save view | Emphasize one action: Use one accent button for the main action and a quiet weight for each other action. | The page |
| Button words | Keep the words: Give every button words, and add a glyph only to help them. | Button labels |
| Bar | Give a long table its filter bar: Put a bar with a search field and column filters directly above a table that can hold more than 10 rows. | Dense tables |
| Control size | Size the bar to the rows: Use small controls above a dense table, and full-size controls in a form. | Dense tables |
| Table | Keep updates stable: Keep the table stable while results update. | Dense tables |

## 2b. Amount fields (from and to) as a filter in the filter bar

Sketch pattern: `data/filter-bar`.

Variants:

- **A Chip with panel.** Amount is a chip in the bar. It opens a panel with the fields From and To. The chip then shows the range, for example "EUR 100 to 500".
- **B Fields in the bar.** The two fields stand in the bar and always show.
- **C Presets and fields.** The chip of A, with "Any amount" and three usual ranges above the two fields.

The amount filter reads the size of a payment, so EUR 100 finds a payment of +100 and of −100. In the Error state, the To amount is below the From amount. The To field shows the error and the table does not use the To amount.

Recommendation: **A Chip with panel**. The bar stays on one row at each width, and the reader can type any amount. C is the second choice, if the owner wants usual ranges.

Proposed design-system change (A and C): the kit's `FilterBar` has no chip that opens a panel of fields, and no slot for one. The chip follows the kit's `DatePicker`: a dropdown trigger that opens a dialog. A build needs a new filter kind in `FilterBar`, for example a range filter with From and To. Two ways: keep the kit and show the amount as usual ranges only (see 2c B), or add the range filter to the kit.

**Kit conflict (B).** The kit says: "Cap each filter chip so that long values do not wrap the bar." (Dense tables, Cap long filter chips). Two fields that always show take the room of three chips, and the bar wraps at 820 and at 390. Two ways:

1. Follow the kit: choose A or C.
2. Change the kit: let a filter bar hold fields that wrap the bar at narrow widths.

Kit rules followed:

| Part | Rule | Page |
| --- | --- | --- |
| Chip text (A, C) | A chip shows only the chosen value, or the filter name without a value. | Components, Bars, Filter bar |
| Chip width (A, C) | Cap long filter chips: Cap each filter chip so that long values do not wrap the bar. | Dense tables |
| Panel (A, C) | Open a panel at its control: A panel opens next to the control that opened it. | Component choice |
| Panel width (A, C) | A menu of your own in the bar that needs more than 240px is 320px wide where the row has the room, and the width of the row where it does not. | Components, Bars, Filter bar |
| Clear (A, C) | Put panel actions in the head: Put the panel title and its one or two actions in head. A chip has no remove mark (×). | Dropdown. Components, Bars, Filter bar |
| Presets (C) | The menu marks the chip's value as every dropdown does, with a check in the selected ink and no fill. | Components, Bars, Filter bar |
| Bar | Give a long table its filter bar: Put a bar with a search field and column filters directly above a table that can hold more than 10 rows. | Dense tables |
| Control size | Size the bar to the rows: Use small controls above a dense table, and full-size controls in a form. | Dense tables |
| Table | Keep updates stable: Keep the table stable while results update. | Dense tables |
| Currency | TextField takes before and after: a short text inside the field, such as before="EUR". | Components, Forms, Fields |

## 2c. A list of more filters

Sketch patterns: `data/table-view-menus` and `data/filter-bar`.

The bar shows the filters Category and Account. The more filters are Date, Type, Payee and Amount.

Variants:

- **A Names, then the chip.** A "Filter" control after the chips opens a menu of filter names. A pick adds the chip and opens it. Amount is the chip with panel of 2b A.
- **B Kit menu of values.** The kit's `FilterBar` as it is. The menu of the "Filter" control holds one section of values for each filter that the bar does not show. One pick adds the chip with its value. Amount has three usual ranges and no free fields.
- **C One panel.** A "Filters" control stands before the chips. It opens one panel with a field for each more filter. A badge on the control shows how many of these filters have a value.

Recommendation: **B Kit menu of values**. The kit has this part, so a build needs no kit change, and one pick adds the filter with its value. Limit: if the owner chooses 2b A, the menu must also hold a filter that has no list of values. That is a part of the range filter in 2b.

**Kit conflict (A).** The kit says: "add and onAdd add a Filter control after the chips. Its menu holds one section for each filter that the bar does not show, with a search field from ten values." (Components, Bars, Filter bar). The menu of A holds the filter names only, and a pick opens the new chip. Two ways:

1. Follow the kit: choose B.
2. Change the kit: change that text so that the menu holds the names of the filters, and a pick adds an empty chip and opens it.

Proposed design-system change (C): the kit has no control that opens a panel of filter fields. The control follows the kit's `DatePicker`: a dropdown trigger that opens a dialog. The count after the word Filters is a kit `Badge`. A build needs a new part, or a new slot in `FilterBar`. Two ways: keep the kit (B), or add that part. Limits of C: on a phone the open panel covers the row of chips. The Payee field is a native select with 12 values and no search field.

Kit rules followed:

| Part | Rule | Page |
| --- | --- | --- |
| Add control (A) | Keep the words: Give every button words, and add a glyph only to help them. | Button labels |
| Search in a chip (A) | Add dropdown search: Give a dropdown a search field at ten options, or whenever its options come from data. | Component choice |
| Add control (B) | add and onAdd add a Filter control after the chips. Its menu holds one section for each filter that the bar does not show, with a search field from ten values. | Components, Bars, Filter bar |
| Sections (B) | Set group labels apart: Show a group label in bold muted ink at the size of its options, and do not indent the options. | Dropdown |
| Panel head (C) | Put panel actions in the head: Put the panel title and its one or two actions in head. | Dropdown |
| Fields (C) | Give a form one control size: Give a form's fields, selects and buttons one large step. | Component choice |
| Bar | Give a long table its filter bar: Put a bar with a search field and column filters directly above a table that can hold more than 10 rows. | Dense tables |
| Control size | Size the bar to the rows: Use small controls above a dense table, and full-size controls in a form. | Dense tables |
| Menu place | Open a panel at its control: A panel opens next to the control that opened it. | Component choice |
| Chip text | A chip shows only the chosen value, or the filter name without a value. | Components, Bars, Filter bar |
| Clear | A chip has no remove mark (×). Clear all clears every filter, and shows only when there is a value to clear. | Components, Bars, Filter bar |

## 3. First start

Sketch patterns: `data/empty-state` (A), `onboarding/feature-intro-steps` (B) and `onboarding/feature-intro-benefits` (C).

Variants:

- **A Message.** The kit's `EmptyState`: the heading "Bring in your first transactions", two sentences and the Import button.
- **B Steps in a prompt card.** A raised card with the heading, three numbered steps and the Import button.
- **C Benefits beside a picture.** The heading, three benefits and the Import button stand beside a still picture of the table. At 390 the picture stands below the words.

Each variant has one start action, the accent button "Import". The page keeps its title, Transactions.

Recommendation: **A Message**. It is the kit's `EmptyState` as it is, with one action, so the later showcase needs no new part. B is the second choice, if the owner wants the steps on the page.

The pattern `onboarding/feature-tour` has no variant. A tour has more than one page, and the criterion asks for a short intro with one start action.

Proposed design-system change (C): the kit has no still skeleton bar and no step of fade for ghost rows. The picture uses the fill of the kit skeleton with no shimmer, as 1c does. The two ways are the same as in 1c.

Kit observation (B): the kit has no part for a list of steps. `Timeline` is for events and `Wizard` has step states. B uses a plain ordered list.

Kit rules followed:

| Part | Rule | Page |
| --- | --- | --- |
| Message | Explain what is missing and show the next step: Say what is missing and include an action that helps the reader continue. | Empty states |
| One action | Emphasize one action: Use one accent button for the main action and a quiet weight for each other action. | The page |
| Action words | Keep the words: Give every button words, and add a glyph only to help them. | Button labels |
| Action label | Say the noun once: Leave a noun out of a label its frame already names. | Labels and titles |
| Intro length | Write a useful introduction: A page may open on its title alone; an introduction has two sentences at most and adds what the title does not say. | The page |
| Headings | Follow heading levels: Use headings in order without skipping levels, and stop at h3: page, section, then group. | The page |
| Card (B) | Raise the head of a detail page: Use a raised card for the head of a detail page above its list, or for the one prompt of a page. | Cards |
| Surface (C) | Leave the page's own content flat: Use a flat group for content that is the page itself, such as its settings groups or its main list. | Cards |

## Kit observations

These are facts about the kit that the work found. They are not requests.

- In a table cell, the text of a quiet dropdown stands lower than the text of the row (1b A, B and C). The offset was seen in the pictures and was not measured.
- `ProposedValue` has no search field (1b B).
- `FilterBar` has no chip that opens a panel of fields and no slot for one. The prototypes of 2b A, 2b C, 2c A and 2c C compose the bar from the kit's classes.
- A kit `Dropdown` inside an open dropdown panel takes the chevron of the open state from the outer panel. 2c C uses native selects for this reason.
- In 2b C at 390, "Clear all" wraps to a second row under the open panel.
- The kit has no part for a list of steps (3 B).

## What a build must not copy

`src/proto.css` places the kit parts. It also sets type for the totals of 1a B and C, and the fill of the still ghost bars of 1c and 3 C. A showcase cannot hold these declarations, because the kit's story CSS gate lets a showcase place kit parts only. Each one is in a "Proposed design-system change" or a "Kit conflict" above. The colours, the type sizes and the spaces in `src/proto.css` are kit tokens or multiples of a kit spacing token. The one exception is the fill of the kit skeleton.

## Checks

- Sizes: each variant in each state at 390x844, 820x1180 and 1280x800. These are 73 variant states and 219 checks, in the Chromium of the Orca browser. Result after the last build: no sideways page scroll and no script error.
- States: `shots/` shows the rest, open and focus states, and the states of each criterion. Nine hover pictures show the main control of each criterion.
- Slop detector: the CLI read the 9 TSX sources and `src/proto.css` with `--as artifact`. It gave 2 findings. "Import transactions" became "Import", because the heading names the noun. The second finding is a row of the ranges menu in 2b C. It names a value and is not an action, so it stays.
- Editorial pass of the same skill: the line "It takes 3 steps." above the three steps of 3 B is gone. The menu head action of 2a is now "Save as new", because the head names the views.
- The CLI read the sources. It did not read the rendered page, because each HTML file is a script bundle.

Not checked:

- No browser other than Chromium, no dark theme and no accent other than the default.
- No axe scan and no contrast measurement. The prototypes take their colours from the kit's tokens.
- No screen reader.
- The kit's test suites did not run, because the branch changes no kit file.

The skill `anything-to-sketch` is not in the skill list of this session, so it was not loaded.
