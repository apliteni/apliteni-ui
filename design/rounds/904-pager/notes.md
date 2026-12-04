# Issue 904: the pager under a table

This folder is a design round for [issue 904](https://github.com/apliteni/apliteni-ui/issues/904).
It is not for merge. It changes no kit file. Every record in it is fabricated.

## What the owner asked

The earlier round offered "Soft steps", "Position line" and "Keep the plain pager". The owner
answered:

> previous was better also. lets try to add a line after table ends to separate them
> photo1 - looks bad - try one row

So this round keeps the plain pager, adds a line where the table ends, and keeps the pager on
one row at each size.

## Files

| File | Content |
| --- | --- |
| `prototype.html` | A Transactions page with the kit's React `DataTable` and its steps pager. One file, no network request. |
| `page.json` | The Amberstone page draft: one round, one decision. The page id and the round id are draft values. |
| `screen.png` | Form A at 1280×800, light. |
| `compare.png` | The two forms and the kit today on the same facts. |
| `phone.png` | The kit today against the proposal at 390 px with touch, light and dark. |
| `option-a.png`, `option-b.png` | Each form on a laptop and on a phone, light and dark. |
| `states.png` | Form A in each state, light and dark. |
| `src/proposal.css` | The proposal. It loads after the kit sheets. |
| `src/entry.tsx`, `src/build.mjs`, `src/fonts.css` | The page, the build and the two faces. |

To build the prototype again, run `npm ci` and then `node design/rounds/904-pager/src/build.mjs`
from the repository root.

The address after `#` picks the form and the state: `<line|rule|today>-<state>`. The states are
`middle`, `first`, `last`, `loading`, `one-page` and `long-count`. `today` draws the kit as it is.
The frame that shows the page sets `data-theme` on the root. The wait of 450 ms after a page turn
is simulated.

## The line

The criteria came before the forms:

1. The line shows at each scroll position of a table that scrolls in its frame.
2. The line is a line that the kit's table already draws. It adds no value.
3. On a desktop, the line has the ends of the header's rule.
4. The line does not make the pager read as a row of data.
5. The line works in light and in dark.

The line is the top edge of the pager's box. The kit already gives that box the table's start
and width. The 16px step that stands above the box today stands below the line.

| | A. The table's own line | B. A stronger rule |
| --- | --- | --- |
| Value | `1px solid var(--border)` | `2px solid var(--border-strong)` |
| The kit draws it | Under the table header, and at the end of a Load more list | Above a totals row |
| Same line as the header's rule | Yes | No |
| Contrast with the page, light | 1.24:1 | 1.52:1 |
| Contrast with the page, dark | 1.50:1 | 1.95:1 |
| Can read as a totals line | No | Yes |
| Kit text that it follows | Foundations, "A line inside a surface is not a level. It is `--border` in both themes." | The totals rule of the table: a stronger line shows where the items end. |

**Recommendation: A.** The rows then sit between two equal lines, the header's and the end's.
The table gets no second kind of line. B is easier to see. But the kit uses that line above a
totals row, so the count under it can read as a total.

The line is decoration, so no contrast floor applies to it. Its contrast is the contrast of the
header's rule.

Rejected: a line on the cells of the last row. A table in a scroll frame hides its last row
until the reader scrolls to the end, so the line did not show.

### What the line does in a scroll frame

`DataTable` with `stickyHeader` or `pinnedIdentity` puts the table in a frame that is at most
70% of the view height. The prototype uses that form.

- In the middle of a long list, the frame cuts a row. The line is directly under the cut row.
  This is the kit's frame as it is today. The line gives the scroll area an edge.
- In the `last` state the table ends above the frame's edge. The line is under the true last
  row.
- The frame keeps a 4px band on each side, so 4px lie between the last row and the line.
- A table without a frame gets the same line, because the rule is on the pager's box.

Measured ends of the line and of the header's rule, in px from the left of the view:

| Size | Line | Header's rule |
| --- | --- | --- |
| 844×390 | 286.8 to 806.3 | 286.8 to 806.3 |
| 820×1180 | 285.8 to 783.2 | 285.8 to 783.2 |
| 1280×800 | 304.2 to 1224.8 | 304.2 to 1224.8 |
| 1920×1080 | 309 to 1860 | 309 to 1860 |
| 390×844 | 20 to 374 | 20 to 497 |

At 390 px the table is wider than the view and scrolls sideways in its frame. The line has the
width of the content column. The frame cuts the header at 370 px, so the line is 4 px longer
than the header that shows.

## One row

The kit today wraps the pager to 2 rows at 320 and 360 px, and at 390 px with touch. It keeps
one row at 390 px with a mouse and from 430 px.

The proposal changes these parts at 560 px and below, which is the kit's phone breakpoint:

- The word "Rows" leaves the row. It stays the accessible name of the select.
- The gap between the count, the steps and the select goes from 16px to 8px (`--space-2`).

At each width, the parts do not wrap, and the steps and the select do not shrink. The count is
the one part that gives way. A count too long for the row takes a second line in its own place.

These parts do not change: First, Previous and Next keep their 32px size. With touch they keep
their 12px gap and their 44×44 tap layer. The select keeps its size.

Free room in the row, between the steps and the select:

| Size | Free room |
| --- | --- |
| 390×844, touch | 48 px |
| 844×390, touch | 164.5 px |
| 820×1180, touch | 142.4 px |
| 1280×800 | 587.6 px |
| 1920×1080 | 1218 px |

Why the gap is 8px and not 16px:

| Case | 8px gap | 16px gap |
| --- | --- | --- |
| 360 px, touch, "4,808 Transactions" | Count on 1 line, 18 px free | Count on 2 lines |
| 390 px, touch, "1,204,808 Transactions" | Count on 1 line, 21 px free | Count on 2 lines |
| 360 px, mouse, "1,204,808 Transactions" | Count on 1 line, 13 px free | Count on 2 lines |
| 360 px, touch, "1,204,808 Transactions" | Count on 2 lines | Count on 2 lines |
| 320 px, "4,808 Transactions" | Count on 2 lines | Count on 2 lines |

When the count takes 2 lines, the pager is 42 px tall and its parts are still on one row.

Tap layers at 320 px with touch, which is the tightest case: the layer of Next ends 6 px past
its edge and 2 px before the select. The layer of First ends before the count's text. The steps
stand 12 px apart.

Rejected for the fit: keep the word "Rows" and let the pager wrap, which is the look that the
owner refused. Also rejected: cut the count with an ellipsis, because the count is the fact
that the pager announces.

## The rules of the Pagination page

| Rule | Result | Evidence |
| --- | --- | --- |
| Use the server count | Holds | The count shows the total of the whole result: "4,808 Transactions". |
| Choose the main jump | Holds | The table sorts, so the pager uses steps. The proposal adds no numbers and no jump. |
| Disable ends in place | Holds | First page: First keeps its place and does not show, Previous is off. Last page: Next is off in place. |
| Hide one-page steps | Holds | A list of 9 rows shows no steps. The line and the count stay. |
| Keep page turns stable | Holds | At 320, 390 and 1280 px, the pager, each part and the frame keep their boxes during and after a turn. |
| Announce the count and page | Holds | The polite live text after a turn is "4,808 Transactions, page 25 of 49". |
| Offer consumer page sizes | Holds | The select offers 25, 50 and 100, and starts at 100. |
| Add rows with Load more | Does not apply | The table uses steps. The end line of a Load more list is the same line as form A. |
| Load by itself only at the page end | Does not apply | The table uses steps. |

## Kit rules

| Part | Rule | Page |
| --- | --- | --- |
| The line, form A | "A line inside a surface is not a level. It is `--border` in both themes." | `docs/foundations.md` |
| The line, form B | Totals open with a 2px `--border-strong` rule | `src/styles/table.css`, the `tfoot` rule |
| The step under the line | Use two gaps. Use the spacing scale. | Spacing. Layout and density. |
| The one-row fit | Use the three breakpoints | Layout and density |
| The steps on a phone | Tap target on a phone. Space between small targets. | Accessibility floor |
| The count | Use the server count. Announce the count and page. | Pagination |
| The steps | Choose the main jump. Disable ends in place. Hide one-page steps. Keep page turns stable. | Pagination |
| The Rows select | Offer consumer page sizes. Keep controls short. | Pagination. Text length. |
| The table on a phone | Scroll instead of squeezing | Dense tables |

Each value in `src/proposal.css` is a kit token: `--border`, `--border-strong`, `--space-2` and
`--space-4`. The proposal needs no new token.

## Checks

- 120 cases: 5 sizes, 2 themes, 2 forms and 6 states. Each case has one row of parts, no
  sideways scroll of the page and no error in the console. 0 cases failed.
- axe-core, 48 cases: 390×844 with touch and 1280×800, 2 themes, 2 forms and 6 states. It
  found no violation. It could not judge the colour contrast of the Rows select, because the
  select has a background picture. Measured by hand, the select's text is about 19:1 in light
  and about 16:1 in dark.
- The prototype sends no network request. It works in a frame with `sandbox="allow-scripts"`:
  it keeps the theme that the frame sets, and it follows a change of the address after `#`.
- The AI-look scan read the drawn DOM of 3 states at 1280 and 390 px, the page draft and this
  file. The page draft and this file passed. The DOM has 5 warnings and no error. Each
  warning is in a kit part that this round does not change. 3 are names in the kit's shell:
  "Collapse sidebar", "Signed in as …" and "Search or run a command…". 2 are rules of the kit
  sheet that no element of this page uses: the gradient hero title and the page drop's blur.
- `npm test` and `npm test -w react` did not run. This round changes no kit source and opens
  no pull request.

## If the owner picks a form

The kit change is small. `react/src/DataTable.css` gets the line and moves the 16px step.
`src/styles/pagination.css` gets the one-row rules. The browser gates that AGENTS.md names for
the pager and the tap floor then apply.
