# Dense tables

## Use the right surface

<!-- rule: surface -->

**Why:** Grey or tinted backgrounds make dense rows harder to separate.

**Rule:** Put tables on a white surface in light mode and the base canvas in dark mode.

**Do:** Mark a hovered data row with a grey fill and strong rules above and below.

**Don't:** Add a grey zebra.

**Except:** A table in a card, a drawer group or the body of a Confirm stands on that surface. In a plain card, a table that is not dense, and its row band, reach the card's edges. A checked row takes the accent tint `--row-selected-tint` in every table look (#1208). In a table of amounts by month, a month cell that is high for its row takes one of three chart tints. The amount keeps the text colour. No other cell takes a tint.

## Choose density without shrinking type

<!-- rule: density -->

**Why:** Compact rows save space without making values harder to read.

**Rule:** Choose compact spacing without changing the type size.

**Do:** Keep readable values at the small text rank and use compact vertical spacing only when needed.

**Don't:** Shrink the type to fit more rows.

## Align numeric values

<!-- rule: numbers -->

**Why:** A shared edge lets readers compare magnitudes quickly.

**Rule:** Right-align numeric headers and values.

**Do:** Use tabular numerals, and keep text left-aligned.

**Don't:** Align numbers to their labels or sort formatted strings.

## Name the comparison

<!-- rule: delta -->

**Why:** A sign carries direction without making colour do all the work.

**Rule:** Print the sign and name the comparison.

**Do:** Let the caller choose whether the change is good or bad.

**Don't:** Use colour alone or treat a missing comparison as zero.

## Keep units readable

<!-- rule: units -->

**Why:** Without a readable unit, readers guess whether a value means euros, percent or a count.

**Rule:** Keep units smaller and in body ink.

**Do:** Explain abbreviations in reachable text.

**Don't:** Hide units in muted text or make readers guess what an abbreviation means.

## Size the table to its content

<!-- rule: content-width -->

**Why:** Large gaps separate labels from values.

**Rule:** Limit each column to its longest cell plus the cell inset.

**Do:** Let each amount sit beside its reference.

**Don't:** Stretch short tables across the page.

**Except:** A text column intended to grow, such as a name or title, takes the remaining width.

## Scroll instead of squeezing

<!-- rule: overflow -->

**Why:** No column limit keeps every dataset readable.

**Rule:** Scroll columns instead of squeezing them.

**Do:** Use a named keyboard-focusable scroll region, adding a sticky header and pinned identity column when needed.

**Don't:** Squeeze columns unreadably, silently remove data, or cap a table's height without a sticky header.

**Except:** On a phone, a table stays a table and scrolls sideways with no pinned column. Never turn its rows into cards.

## Keep identity sub-lines as text

<!-- rule: pinned-identity-sub-lines -->

**Why:** An ellipsis cannot cut a flex or grid box, so the name spills past the cell.

**Rule:** A pinned identity sub-line is running text.

**Do:** Write it as a sentence, with any link inside.

**Don't:** Lay a badge, a control or a picture along it, or make it a flex or grid box.

## Align cells to the top

<!-- rule: top-align -->

**Why:** When one cell wraps, values centred in the taller row leave the line they belong to.

**Rule:** Align every cell, header and sort mark with the first line of its row.

**Do:** Keep the status and the amount level with the payee's name when a second line follows the name.

**Don't:** Centre the values between the two lines of a taller row.

## Keep updates stable

<!-- rule: states -->

**Why:** Stable rows and clear states keep readers in place while results change.

**Rule:** Keep the table stable while results update.

**Do:** Keep rows and column widths while refreshing, report busy state, tell no data from no matches and errors, and keep focus when filters change.

**Don't:** Replace the table with a blank state or move focus without telling the reader why.

## Give a long table its filter bar

<!-- rule: filter-bar -->

**Why:** Readers narrow a long table before they read it, and look for the bar where other tables put it.

**Rule:** Put a bar with a search field and column filters directly above a table that can hold more than 10 rows.

**Do:** Search, then a status filter, on the row above the table.

**Don't:** Leave rows that the reader cannot narrow.

**Except:** Four tables take no bar. One compares a document line by line, where a filter hides lines the reviewer must check. One is a chart's Table view, which holds only the chart's points. One lists the rows of one record in a drawer. One never holds more than 10 rows, such as API tokens.

## Put totals that guide filtering first

<!-- rule: totals-before-filters -->

**Rule:** When totals guide filtering, put them in a band before the filters.

**Do:** Give every figure the same rank.

**Don't:** Put totals for the rows alone in the band.

**Except:** Put row-only totals in footer rows. The totals and the filters are optional.

## Size the bar to the rows

<!-- rule: control-size -->

**Why:** A full-size field is the largest part of a dense block.

**Rule:** Use small controls above a dense table, and full-size controls in a form.

**Do:** Put a small search field, chips and a button above dense rows.

**Don't:** Put a full-size field above dense rows.

**Except:** Tabs keep one size, and touch controls stand a chip's height.

## Cap long filter chips

<!-- rule: filter-chip-width -->

**Why:** Room kept for unseen values pushes the other controls onto a second line.

**Rule:** Cap each filter chip so that long values do not wrap the bar.

**Do:** End a long value with an ellipsis, and show it whole in the menu.

**Don't:** Keep room for every long category name.

**Except:** On a phone the bar wraps.
