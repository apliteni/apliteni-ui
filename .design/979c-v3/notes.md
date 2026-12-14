# Slice 1 variants, round 3: notes

Issue: https://github.com/apliteni/apliteni-ui/issues/979 . Brief: [brief.md](brief.md).

Each design starts from a pattern template of the sketch skill. The design keeps the layout, the order of parts and the behaviour of the template. The paint comes from the kit tokens, type ranks and components. The Wizard points are out, as the owner said.

The audience is an app user who reviews transactions or reads an activity log. The owner reviews the layouts and the proposed rules. Each page is one self-contained HTML file with the light theme, the default accent and fabricated demo data.

## Kit conflict

Three requests break a kit rule. The pages show them because the brief asks for them. The owner decides each one: follow the kit, or change the kit.

1. **Totals before the filters** (page 01, shown on 09a). Rule, `docs/components/tables-and-figures.md`: “The totals of a list go in the table's footer rows, not in a stat band.”
   - Follow the kit: remove the band from page 01. The totals stay in the footer rows, as the left side of 09a shows.
   - Change the kit: “Put totals that guide filtering in a band before the filters. Keep all figures at the same rank. Put row-only totals in footer rows.”
2. **An empty state with no action** (page 03, shown on 09b). Rule, `guidelines/empty-states.md`: “Use the kit’s `emptyState()` or React `EmptyState` when there is no content. Say what is missing and include an action that helps the reader continue. Inline “no matches” text inside a dropdown or command palette is a result message, not an empty state.”
   - Follow the kit: add one action to page 03, such as a link to the import guide.
   - Change the kit: “Use the kit's EmptyState when there is no content. Say what is missing. Where useful, offer one next step as a button or link. Omit an action when this surface has no useful next step. Inline ‘no matches’ text in a menu or command palette is a result message.”
3. **Day ticks narrower than 24 px** (page 08). Rule, `guidelines/accessibility-floor.md`: “Give every pointer target at least 24x24 CSS px.” The template draws one tick for each day of 3 months. A tick is 11 px wide at 1280 px, 7 px wide at 820 px and 9 px wide at 390 px.
   - Follow the kit: the page uses the exception of the same rule, “WCAG 2.5.8 permits spacing, equivalent controls, inline text, user-agent sizes and essential presentation.” The Days control beside the strip chooses the same days with full-size targets. No kit text changes.
   - Change the kit: none proposed. If the owner does not accept the exception, the strip must show 43 days at 1280 px and 11 days at 390 px.

## Criteria

### 1. Totals with charts

- File: [01-totals-with-charts.html](01-totals-with-charts.html). Template: `analytics/table-summary-graphs`.
- Title: Totals and charts above the table.
- Summary: Three equal totals and two charts stand before the filters, and all of them follow the filtered rows.
- Tradeoff: At 1280x800 the table head starts at 634 px, so the first screen shows 2 whole rows.

| Template | Design |
| --- | --- |
| ![Template: summary with graphs](template/table-summary-graphs--graphs.png) | ![Design: totals with charts](shots/01-1280.png) |

States: [chart hover](shots/01-chart-hover.png), [menu open with keyboard focus](shots/01-menu-open.png), [filter set](shots/01-filter-set.png), [390 px](shots/01-390.png), [820 px](shots/01-820.png).

Differences from the template:

- The totals and the charts stand before the filter bar. The template puts the filter bar first. Owner note of round 1: “all equal before filters”.
- The button that hides the graphs is out, and the charts always show. Owner note: “no need for toggle”.
- The template has one row with the figures, the line and the bars. The design has the band, then a row with two chart cards.
- The three totals have the same size. Owner note: “band normal size, all equal”. The template makes the first figure larger. The kit part is `StatBand` with the `band` variant. Rule, Charts: “Put key figures in a stat band, not in a card of parts.”
- The line is a straight kit line, not a step line. The kit `Chart` has no step form.
- The bars lie in rows, not in columns. Rule, Charts: “Give each bar a distinct name, never cut to a fixed length.” The column look cut the names. The row look prints no value on a bar, so the value shows on hover and focus.
- The band breaks the totals rule. See Kit conflict 1.

### 2. Suggested category in a cell

- File: [02-suggested-category.html](02-suggested-category.html). Template: `data/table-cell-edit`.
- Title: Suggested category with a check.
- Summary: A cell shows the suggested category in the kit's suggestion ink, with a bare check to accept and a bare cross to dismiss.
- Tradeoff: The category menu has 13 options and no search field, because the kit part has none.

| Template | Design |
| --- | --- |
| ![Template: table with cell edit](template/table-cell-edit--table.png) | ![Design: suggested category](shots/02-1280.png) |

States: [row hover](shots/02-row-hover.png), [check with keyboard focus](shots/02-check-focus.png), [suggestion accepted](shots/02-accepted.png), [menu open](shots/02-menu-open.png), [390 px](shots/02-390.png), [820 px](shots/02-820.png).

Differences from the template:

- The dashed chip with a check and a pencil is the kit `ProposedValue` with `applyVariant="ghost"`. It shows the value in the suggestion ink, a bare check to accept and a bare cross to dismiss. The check has no outline, as the owner said. The ring shows only on keyboard focus.
- A cell without a suggestion is a quiet kit select with a chevron, not a field with a frame. An empty cell shows the word “None”. A filled cell has no cross.
- A payee has the kit `Avatar`. An attached file shows its name, not a wordless file icon.
- The wordless plus is a link button “Add” with a plus glyph. Rule, Iconography: “Remove a label only for an action on the closed list.” Add is not on that list. Rule, Button labels: “Use pills for commitments, link buttons for small row actions, and circles for approved wordless controls.”
- A failed or blocked payment is a kit dead row (`rowState`) with a status badge, not a struck amount. Rule, Accessibility minimums: “Name every status in words, not by its colour.”

### 3. Still rows under the table head

- File: [03-still-rows.html](03-still-rows.html). Template: `data/empty-state`, `sketch-ghost-rows.html`.
- Title: Still rows before first data.
- Summary: The real table head stands above four still bars that fade, and one sentence says when the payments arrive.
- Tradeoff: The page offers no action, so the reader can only wait.

| Template | Design |
| --- | --- |
| ![Template: ghost rows](template/empty-ghost-rows--ghost-rows.png) | ![Design: still rows](shots/03-1280.png) |

Widths: [390 px](shots/03-390.png), [820 px](shots/03-820.png).

Differences from the template:

- The page has no Import button. Owner note: “No need for Import button”. This breaks the Empty states rule. See Kit conflict 2.
- The bars are `--space-3` (12 px) high with `--radius-xs`, on `--surface-3`. The rows have no motion, and the table body is hidden from a screen reader.
- The kit has no still preview part. Page 09e shows the proposed part.

### 4. Saved views

- File: [04-saved-views.html](04-saved-views.html). Template: `data/table-view-menus`.
- Title: Saved views in one menu.
- Summary: One menu opens a saved view, which sets the filters, the groups and the sort order together.
- Tradeoff: The group and sort controls show words, so the toolbar takes two lines at 1120 px and below.

| Template | Design |
| --- | --- |
| ![Template: views menu open](template/table-view-menus--views-open.png) | ![Design: views menu open](shots/04-menu-open.png) |
| ![Template: grouped table](template/table-view-menus--grouped.png) | ![Design: grouped table](shots/04-grouped.png) |

States: [default](shots/04-1280.png), [groups menu open](shots/04-groups-open.png), [create dialog](shots/04-create-view.png), [dialog error](shots/04-create-view-error.png), [grouped at 390 px](shots/04-grouped-390.png), [390 px](shots/04-390.png), [820 px](shots/04-820.png).

Differences from the template:

- The trigger shows only the name of the open view, with no bookmark glyph. Rule, Dropdown: “Show only the chosen value or the placeholder in a dropdown trigger.”
- The create action stands in the menu head, not under the rows. Rule, Dropdown: “Put the panel title and its one or two actions in `head`.” The rule's Don't line says: “Put Mark all read under the rows.”
- The wordless group and sort icons are quiet selects with words. Rule, Iconography: “Remove a label only for an action on the closed list.” The display settings icon is out for the same reason, and it had no panel in the template.
- The group row is a plain table row on `--surface-2`, the fill of a kit zebra row. The kit `DataTable` has no group row. See the proposed changes.
- The kit names no place for a saved views control on a toolbar. The design keeps the place of the template: first, before a separator.

### 5. Amount range filter

- File: [05-amount-filter.html](05-amount-filter.html). Template: `data/filter-bar`.
- Title: Amount filter in a panel.
- Summary: The Amount chip opens a panel with a direction and three amount fields, and the chip then states the chosen range in words.
- Tradeoff: The panel is not a kit part. The page builds it from the kit dropdown frame and kit fields.

| Template | Design |
| --- | --- |
| ![Template: amount panel open](template/filter-bar--amount-open.png) | ![Design: amount panel open](shots/05-open.png) |
| ![Template: amount set](template/filter-bar--amount-set.png) | ![Design: amount set](shots/05-set-closed.png) |

States: [default](shots/05-1280.png), [values in the panel](shots/05-set.png), [range error](shots/05-error.png), [no matches](shots/05-no-matches.png), [panel at 390 px](shots/05-open-390.png), [390 px](shots/05-390.png), [820 px](shots/05-820.png).

Differences from the template:

- The search field comes first, and the chips follow. `docs/components/bars.md`: “`.ui-toolbar` is the row of controls above a list: a search field, then the filters, then the view switch.” The template has a Keyword chip in place of the search field.
- The Filters chip is not on this page. Page 06 shows it.
- The wordless cross after the chips is the kit's Clear all in words. `docs/components/bars.md`: “Clear all clears every filter”. Rule, Iconography: “Remove a label only for an action on the closed list.”
- The fields keep the labels of the template and show the unit EUR. The signs =, ≥ and ≤ are out, because each label says the same.
- The examples of In and Out are hint lines under the options, not text in brackets.
- The set chip says “Money out, EUR 100 or more”. The template says “Amount: at least $500”. Rule, Dropdown: “Show only the chosen value or the placeholder in a dropdown trigger.”

### 6. More filters list

- File: [06-more-filters.html](06-more-filters.html). Templates: `data/filter-bar` for `#a`, `data/table-view-menus` for `#b`.
- `#a` title: All filters in one panel. Summary: One Filters control opens a panel with the filter kinds at the left and the options of one kind at the right. Tradeoff: The panel is not a kit part, and it is 560 px wide.
- `#b` title: Add one filter from a list. Summary: The kit Filter control lists the kinds that the bar does not show, and a pick adds one chip. Tradeoff: The bar grows by one chip for each added kind.

| Template | Design |
| --- | --- |
| ![Template: filters panel open](template/filter-bar--filters-open.png) | ![Design a: filters panel open](shots/06-open.png) |
| ![Template: menu open](template/table-view-menus--sort-open.png) | ![Design b: filter list open](shots/06b-list-open.png) |

States: [`#a` default](shots/06-1280.png), [`#a` kind with keyboard focus](shots/06-tab-focus.png), [`#a` filters set](shots/06-set-closed.png), [`#a` panel at 390 px](shots/06-open-390.png), [`#b` default](shots/06b-1280.png), [`#b` filter added](shots/06b-added.png), [`#a` 390 px](shots/06-390.png), [`#a` 820 px](shots/06-820.png), [`#b` 390 px](shots/06b-390.png), [`#b` 820 px](shots/06b-820.png).

Differences from the template:

- The Filters control comes after the search field and the chips. `docs/components/bars.md`: “`add` and `onAdd` add a Filter control after the chips.” The template puts it first.
- The AI filter kind is out. The brief does not ask for it.
- The panel has the 7 kinds that the demo data has. The template has 13 kinds.
- A kind with chosen options shows their count. The Filters control shows the count of all chosen options.
- Below 560 px the kinds are a kit native select above the options. The two columns do not fit at 390 px.
- `#b` is the kit `FilterBar` with `add`, unchanged.

### 7. First start

- File: [07-first-start.html](07-first-start.html). Templates: `onboarding/feature-intro-steps` for `#a`, `data/empty-state` for `#b`.
- `#a` title: Three steps and one link. Summary: A headline, one picture and three numbered steps explain the list, and one link opens the import guide. Tradeoff: The page starts nothing itself.
- `#b` title: One sentence and one link. Summary: The kit empty state says what is missing and links to the import guide. Tradeoff: The reader learns nothing about the next steps.

| Template | Design |
| --- | --- |
| ![Template: feature intro](template/feature-intro-steps--intro.png) | ![Design a: intro with steps](shots/07-1280.png) |
| ![Template: plain empty state](template/empty-state--plain.png) | ![Design b: empty state](shots/07b-1280.png) |

States: [`#a` link with keyboard focus](shots/07-link-focus.png), [`#a` link hover](shots/07-link-hover.png), [`#b` link with keyboard focus](shots/07b-link-focus.png), [`#a` 390 px](shots/07-390.png), [`#a` 820 px](shots/07-820.png), [`#b` 390 px](shots/07b-390.png), [`#b` 820 px](shots/07b-820.png).

Differences from the template:

- The one start action is a link, not a primary button. Owner note: the start action “can be a link (docs for example)”. The Empty states rule asks for an action, not for a button.
- `#a` uses the kit illustration `invoices` in place of the template picture.
- `#a` makes the headline the one `h1` of the page. Frontend rule: one `h1` for each page.
- `#b` has no create button, no description line and no tabs. The page of the brief has one start action only.

### 8. Busy days strip

- File: [08-busy-days.html](08-busy-days.html). Template: `settings/audit-log`.
- Title: Day strip above the log.
- Summary: One tick for each day shows how busy the day was, and a click, a drag or the arrow keys choose the days that the log shows.
- Tradeoff: A tick is a small pointer target, so the Days control must stay beside the strip.

| Template | Design |
| --- | --- |
| ![Template: activity log](template/audit-log--log.png) | ![Design: activity log](shots/08-1280.png) |
| ![Template: range chosen](template/audit-log--range-chosen.png) | ![Design: range chosen](shots/08-range.png) |

States: [tick hover](shots/08-hover.png), [one day](shots/08-one-day.png), [keyboard focus and Shift range](shots/08-key-focus.png), [earlier days](shots/08-earlier.png), [Days control open](shots/08-picker-open.png), [Personal](shots/08-personal.png), [no actions](shots/08-empty.png), [range at 390 px](shots/08-range-390.png), [390 px](shots/08-390.png), [820 px](shots/08-820.png).

Differences from the template:

- The chosen days show in the kit `DatePicker` with `mode="day-range"`, not in a filled chip with a cross. `docs/components/bars.md`: “A chip has no remove mark (×).” Clear all removes the choice.
- The All filters chip is one Kind chip. The template draws no panel for it.
- A tick has three tone steps in body inks, and the step also sets the width: 1 px `--muted`, 2 px `--text`, 3 px `--strong`. A day with no action is a 1 px `--border-strong` line. Rule, Accessibility minimums: “Name every status in words, not by its colour.” The hover readout and the name of each tick give the date and the count.
- The log rows are the kit `Timeline`, with the actor, the time and one sentence. The template has one line for each row with the date at the right.
- The group titles are flat card titles. The template has a bullet before each title and a line at the left of the rows. Design law, Proximity: no dot before a label.
- The strip shows 91 days when it is 560 px wide or wider, and 30 days when it is narrower.
- The ticks are narrower than 24 px. See Kit conflict 3.

### 9. Rules

Each page shows the current rule and its result at the left, and the proposed rule and its result at the right. Below 860 px the proposed side stands under the current side. The rule texts come from `.design/979c-v2/notes.md` on branch `design/979c-v2`.

| Page | Title | Picture |
| --- | --- | --- |
| [09a-rule-totals-before-filters.html](09a-rule-totals-before-filters.html) | Totals before the filters | ![09a](shots/09a-1280.png) |
| [09b-rule-empty-state-action.html](09b-rule-empty-state-action.html) | Empty-state action only where useful | ![09b](shots/09b-1280.png) |
| [09c-rule-menu-width.html](09c-rule-menu-width.html) | Menu as wide as longest option | ![09c](shots/09c-1280.png) |
| [09d-rule-search-focus-gap.html](09d-rule-search-focus-gap.html) | Gap around focused search field | ![09d](shots/09d-1280.png) |
| [09e-rule-still-table-preview.html](09e-rule-still-table-preview.html) | Still table preview part | ![09e](shots/09e-1280.png) |

More pictures: [09c while searching](shots/09c-search.png), [09d with live focus](shots/09d-live-focus.png), and each page at 390 px and 820 px in [shots/](shots/).

- **09a.** Current, `docs/components/tables-and-figures.md`: “The totals of a list go in the table's footer rows, not in a stat band.” Proposed: “Put totals that guide filtering in a band before the filters. Keep all figures at the same rank. Put row-only totals in footer rows.” Tradeoff: the table starts 132 px lower.
- **09b.** Current and proposed texts: see Kit conflict 2. The page shows two lists. The first list fills without the reader, so the forced Import button helps nobody. The second list is empty because of the filters, so Clear all stays on both sides. Tradeoff: an author must decide if an action is useful.
- **09c.** Current, Component choice: “Give a dropdown a search field at ten options, or whenever its options come from data, and size a form dropdown or native select to its longest option up to the field width.” Proposed: “Give a dropdown search at ten options or when options come from data. Size its menu for the longest option, within the viewport. Keep that width while searching. Size a form trigger to its longest option within the field width.” Result: the kit menu is 280 px wide and breaks two options into two lines. The proposed menu is 341 px wide and keeps each option on one line. Tradeoff: a menu can be much wider than its trigger.
- **09d.** Current, State set: “Show the kit ring on visible focus, and keep a focused field's border.” Do: “Ring a button with a clear gap, and a field right outside its border.” Proposed: “Show the kit ring on visible focus, and keep the field's border. Leave the standard clear gap around a menu search field.” Do: “Keep the ring clear of the menu edge. Reserve the gap inside the search area.” Result: the current ring touches the field border and stands 4 px from the menu border. The proposed ring stands 2 px from the field border and 10 px from the menu border. Tradeoff: the search area is 16 px higher. The page paints the ring on both fields at all times, so that the owner can compare them.
- **09e.** Current: the kit has no still preview. An empty table shows its head and an empty state. `SkeletonTable` moves, and it is the loading state only. Proposed guarantee: “A still table preview keeps the table head and draws four noninteractive rows. It has no motion and announces no loading state.” The round 2 text said three rows. The template has four rows, so the text now says four. Tradeoff: one more part for a state that a list shows one time.

## Proposed design-system changes

No kit code or rule changed. Each line needs the owner's decision.

- Proposed design-system change: a group row for `DataTable`, with the group name, a count and a total. Page 04 paints it with `--surface-2`.
- Proposed design-system change: a search field and a keyboard stop on the list of `ProposedValue` from ten options. The axe scan found the list without a keyboard stop.
- Proposed design-system change: a filter chip that opens a panel of fields. Pages 05 and 06 build it from the dropdown frame.
- Proposed design-system change: a day strip part with tick widths of 1 px, 2 px and 3 px. The kit has no token for these widths.
- Proposed design-system change: a still table preview part, as page 09e shows. Its rows fade with the opacity steps 1, 0.75, 0.5 and 0.25. The kit has no token for these steps.
- Proposed design-system change: a step form for the line `Chart`, for a balance that changes on one day.
- Proposed design-system change: a named place for a saved views control on a toolbar.
- Proposed design-system change: let the empty content of a scrolling `DataTable` wrap. At 390 px the kit cuts the sentence. The pages set `white-space: normal` on that cell.

## Values outside the tokens

Each colour, space, radius, type size and weight is a kit token. These values have no token:

- Tick widths 1 px, 2 px and 3 px, and the row opacity steps 0.75, 0.5 and 0.25. See the proposed changes.
- Layout floors: 15rem for the payee cell, 11rem for the kinds list, 17rem and 24rem for panel heights, 36rem for the grouped table.
- The filter chip limit `--ui-filter-chip-max: 240px`, which the kit lets a page set.
- The page inset `clamp(24px, 4vw, 56px)`.
- Breakpoints 560 px, 720 px and 860 px. The kit drawer and the kit top bar already use 560 px.

## Parts that are not kit components

The filter panel and its kinds list (05, 06), the still rows (03, 09e), the intro steps (07 `#a`), the group rows (04), the day strip (08) and the frame of the rule pages (09). They use kit classes and tokens.

## Kit rules

- Page column, title and toolbar: `docs/components/bars.md`, Toolbar. Search field, then filters, then view controls.
- Totals band: Charts, “Put key figures in a stat band, not in a card of parts.”
- Charts: Charts, “Draw one line on a chart, or two when the reader compares them” and “Give each bar a distinct name, never cut to a fixed length.”
- Tables: Dense tables, “Right-align numeric headers and values”, “Keep units smaller and in body ink”, “Scroll columns instead of squeezing them”, “Put a bar with a search field and column filters directly above a table that can hold more than 10 rows” and “Cap each filter chip so that long values do not wrap the bar.”
- Menus: Dropdown, “Show only the chosen value or the placeholder in a dropdown trigger” and “Put the panel title and its one or two actions in `head`.”
- Panels: Component choice, “A panel opens next to the control that opened it.”
- Buttons and links: Button labels, “Give every button words, and add a glyph only to help them” and “Use pills for commitments, link buttons for small row actions, and circles for approved wordless controls.”
- Icons: Iconography, “Remove a label only for an action on the closed list.”
- Empty states: Empty states, the rule in Kit conflict 2.
- Whose actions switch: Component choice, “Use tiles alone on their row, or as a filter with a separator before the next control, and otherwise a quiet dropdown.”
- Focus: State set, “Show the kit ring on visible focus, and keep a focused field's border.”
- Status: Accessibility minimums, “Name every status in words, not by its colour.”

## Verification

The script [src/states.mjs](src/states.mjs) ran each page in the Chromium headless shell of Playwright 1.63.0. It made the 84 pictures in [shots/](shots/) and ran axe-core on each of the 84 states. [verification.json](verification.json) holds the result of each state. `src/build.mjs` builds the pages from `src/pages/`.

- Widths 390x844, 820x1180 and 1280x800: no page scrolls sideways in any state. A wide table scrolls inside its own frame.
- Network: no page made a request. No page logged an error.
- Hash: pages 06 and 07 follow `#a` and `#b` at load and on `hashchange`. The other pages have one variant.
- axe: 83 states have no violation. One state has one: `scrollable-region-focusable` on the open category menu of page 02. The list belongs to the kit `ProposedValue`. See the proposed changes.
- AI-look scan (`ai-slop-detector` CLI on the rendered DOM of each page and on the sources): no error. I changed four labels after the scan: “Create view” to “Create”, “Save view” to “Save”, “Import transactions” to “Import”, and the search name “Search transactions” to “Search”. I ran the 84 states again after the change. These warnings stay:
  - `multiword-control` on 6 select triggers that show a value, such as “Newest first” and “All days”. A value is not an action label.
  - `multiword-control` on the “Whole company” option and on the kit “Load more” button.
  - `repeated-text-button` on the “Add” link of each row on page 02. The scan asks for an icon button. The Iconography rule forbids a wordless add. The owner can decide.
  - `repeated-text-button` on “None”, which is the kit word for an empty category.
- Contrast: axe measured each text pair, and none failed. Axe does not measure the ticks, the chart marks or the suggestion gradient. The ticks use `--muted`, `--text` and `--strong` on white.
- Not checked: the dark theme, a real touch screen, a screen reader, and `make check`, which the brief forbids on this Mac.

## Review

This is a self-review. Verdict: `warn`. It is not the owner's approval.

- P1, danger: the three kit conflicts above need the owner's decision.
- P2, danger: the axe finding on page 02.
- P2, warn: at 390 px the Amount column of each table is outside the first screen. The kit rule scrolls the columns.
- P2, warn: page 08 needs the Days control for a touch screen, because a tick is 7 px to 11 px wide.
- P2, warn: on page 01 the first screen at 1280x800 shows 2 whole table rows.
- P3, warn: on page 04 the grouped table repeats the category in each row. The template does the same.

Kind pages read: `references/app-screens.md` and `references/charts-and-graphics.md` of the design skill. Asset sources: the kit fonts Poppins and IBM Plex Sans, the kit icons and the kit illustration `invoices`. All data is fabricated.
