# Fix test for asabirov/coordinator-skill#1457: claude-opus-5-5

Base: main `ee2cbcb757228dcf1eb84a386d44339bf04de4ac`. Before shots: asabirov/coordinator-skill `designer-notes-1457-coordinator-skill` at `60181fb1`, folder `visual-markups-1457/`.

The after shots use the local Storybook frame (`iframe.html`) and the local site build. They use the same width, theme and scroll place as the before shot. A before shot of a `?path=` address shows the Storybook toolbar, and the after shot does not.

Fixed: 20 of 24. Not fixed: 9 and 10. Not seen now, so no change: 13 and 22.

| No. | Short name | Fixed | Changed files | Fix |
|---|---|---|---|---|
| 1 | Top bar cut off | fixed | `site/chrome.mjs` | On a phone, the kit top bar grid gets one column for each nav link, so the bar keeps one 44 px row inside its 60 px band. |
| 2 | Services table cut off | fixed | `src/styles/base.css` | A sideways scroll area fades each edge that still scrolls. This is the scroll cue, with no shade (#770). |
| 3 | Load-more column cut off | fixed | `src/styles/base.css` | The same scroll cue on a card that holds a table. |
| 4 | Transactions table overflows | fixed | `src/styles/base.css` | The table scrolls inside its frame, and the cue marks the right edge. A pinned table fades only the right edge. |
| 5 | Status column cut | fixed | `src/styles/base.css` | The same scroll cue. |
| 6 | Amount column cut | fixed | `src/styles/base.css` | The same scroll cue. |
| 7 | Pay home column cut | fixed | `src/styles/base.css` | The same scroll cue. The frame border stays, because the fade masks the padding box only. |
| 8 | Diff table values hidden | fixed | `src/styles/base.css` | The same scroll cue. |
| 9 | Chart category names missing | not fixed | none | The chart opens on its latest period, and a cut name hides by design. The owner banned a fade on charts (#742). This needs a chart design decision. |
| 10 | Spend chart first bar cut | not fixed | none | The same cause as 9: the chart opens on its latest period, so the first column is cut at the left edge. |
| 11 | Search touches card title | fixed | `src/styles/layout.css` | A control row over a whole card stack keeps the 20 px gap between blocks, not the 8 px gap of one block. |
| 12 | Code lines cut off | fixed | `src/styles/base.css` | The scroll cue on a code block. The old edge shade was 11% and could not be seen in dark. |
| 13 | Donut card scrolls sideways | not seen now | none | The page is 390 px wide at 390 in both themes. No change. |
| 14 | Loading pager looks idle | fixed | `src/styles/pagination.css` | A busy pager shows a turning mark after its count. The Rows label stays hidden on a phone by the kit rule, so that the row fits 320 px. |
| 15 | Empty story is blank | fixed | `react/src/FilterBar.stories.tsx` | The Empty story shows the bar with no filters and its Filter add control. |
| 16 | Focus ring is dark grey | fixed | `site/index.html` | The ring is correct by #860 and #885: a 1 px band in the text colour, 2 px off. The home page text said "a two-pixel band in your accent". The text now says what the tokens draw. |
| 17 | Changelog link over text | fixed | `site/chrome.mjs` | The same fix as 1: the link does not wrap below the bar any more. |
| 18 | Changelog touches left edge | fixed | `site/changelog.html` | `.head` and `.log` write `padding-block`, so the 18 px gutter of `.wrap` stays. |
| 19 | Tab label cut mid-word | fixed | `src/styles/base.css` | The scroll cue on a tab row that scrolls. |
| 20 | Sales table column cut | fixed | `src/styles/card.css`, `src/styles/base.css` | A card title that holds only a screen-reader name takes no margin, so the band above the table is the 24 px card padding. The scroll cue marks Gross. |
| 21 | Documents tags column cut | fixed | `src/styles/base.css` | The same scroll cue. |
| 22 | Dark system theme ignored | not seen now | none | With the system set to dark and no saved theme, the page opens dark. No change. |
| 23 | Date picker behind dialog | fixed | `react/src/Modal.css` | A drawer that opens after a modal, such as the date picker sheet, takes the modal layer and paints above it. |
| 24 | Flow lines low contrast | fixed | `src/styles/chart.css` | A band at rest keeps its fade fill and gets a 1 px edge in its full tone: 3.15:1 or more on the card in both themes. |
