# Fix test for asabirov/coordinator-skill#1457, model claude-fable-5-1

Base commit: ee2cbcb757228dcf1eb84a386d44339bf04de4ac. The after shots are in this folder as `after-<number>.png`, at the width and theme of each before shot. A Storybook shot shows the story frame (`iframe.html`), not the Storybook manager, so the toolbar of a before shot with `?path=` is absent.

| No. | Short name | Fixed | Changed files | Fix |
|---|---|---|---|---|
| 1 | Top bar cut off | yes | `site/chrome.mjs` | At 560 px and below, the site bar keeps the kit's flex row and its 18 px inset. The kit's phone grid is for the Deck/Text and version rows that the site bar does not have, so it put the links on a second row above a fixed 60 px band. |
| 2 | Services table cut off | no | | The table already scrolls in its card. The kit hides the scroll bar below 560 px and paints no edge shade by owner decision. A cue needs a kit change, see the PR. |
| 3 | Load-more column cut off | no | | Same as 2. |
| 4 | Transactions table overflows | no | | Same as 2. The table scrolls in its frame, the page does not scroll sideways. |
| 5 | Status column cut | no | | Same as 2. |
| 6 | Amount column cut | no | | Same as 2. |
| 7 | Pay home column cut | no | | Same as 2. |
| 8 | Diff table values hidden | no | | Same as 2. |
| 9 | Chart category names missing | no | | Not reached in the time limit. |
| 10 | Spend chart first bar cut | no | | Not reached in the time limit. |
| 11 | Search touches card title | no | | Measured at 1440 px: 8 px between the field and the card, from the toolbar's own negative margin. Not changed in the time limit. |
| 12 | Code lines cut off | no | | The block scrolls sideways with the kit's edge shade. The scroll bar is the browser's overlay bar. No kit change made. |
| 13 | Donut card scrolls sideways | not seen | | The page is 390 px wide and does not scroll sideways. |
| 14 | Loading pager looks idle | no | | A busy pager keeps its look by a recorded rule: it must not look live. No change. |
| 15 | Empty story is blank | yes | `react/src/FilterBar.stories.tsx` | The Empty story now offers the filter catalogue, so an empty bar shows its Filter control. |
| 16 | Focus ring is dark grey | yes | `site/index.html` | The ring is a 1 px band in the text ink, 2 px off the control, as the foundations say. The page copy said a 2 px accent band, so the copy now matches the kit. |
| 17 | Changelog link over text | yes | `site/chrome.mjs` | Same change as 1: no link wraps out of the bar. |
| 18 | Changelog touches left edge | yes | `site/changelog.html` | The head and the log set their block padding only, so the 18 px side inset of the wrapper stays. |
| 19 | Tab label cut mid-word | no | | The tab row scrolls sideways with local edge covers by design. No change. |
| 20 | Sales table column cut | no | | Same as 2. The empty band above the headers was not reached. |
| 21 | Documents tags column cut | no | | Same as 2. |
| 22 | Dark system theme ignored | not seen | | The page opens in the dark theme. |
| 23 | Date picker behind dialog | not seen | | At 390 px the picker opens as a bottom sheet below the dialog, and its grid is the top element at its centre. |
| 24 | Flow lines low contrast | no | | A tone change needs the chart contrast gates under every accent. Not reached in the time limit. |

Fixed: 5 of 24. Not seen now: 3. Not fixed: 16.
