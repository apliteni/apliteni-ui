# Fix test for asabirov/coordinator-skill#1457

Model: gpt-6-astra. Base: `ee2cbcb757228dcf1eb84a386d44339bf04de4ac`.

Seven findings are fixed. Finding 14 has a partial repair. Seventeen findings are not fully fixed, including four not reproduced.

The coordinator instructed this worker to keep the scroll-cue rule and report those findings as not fixed.
The strict-check template gap is outside this fix. No package or prerequisite PR was added.

| Number | Short name | Result | Changed files | Fix or remaining problem |
|---|---|---|---|---|
| 1 | Top bar cut off | fixed | site/chrome.mjs | Let the shared site header wrap and grow. Keep each link whole. |
| 2 | Services table cut off | not fixed | None | The content scrolls inside its container. The kit requires hidden phone table scrollbars and rejects edge shades. |
| 3 | Load-more column cut off | not fixed | None | The content scrolls inside its container. The kit requires hidden phone table scrollbars and rejects edge shades. |
| 4 | Transactions table overflows | not fixed | None | The content scrolls inside its container. The kit requires hidden phone table scrollbars and rejects edge shades. |
| 5 | Status column cut | not fixed | None | The content scrolls inside its container. The kit requires hidden phone table scrollbars and rejects edge shades. |
| 6 | Amount column cut | not fixed | None | The content scrolls inside its container. The kit requires hidden phone table scrollbars and rejects edge shades. |
| 7 | Pay home column cut | not fixed | None | The content scrolls inside its container. The kit requires hidden phone table scrollbars and rejects edge shades. |
| 8 | Diff table values hidden | not fixed | None | The content scrolls inside its container. The kit requires hidden phone table scrollbars and rejects edge shades. |
| 9 | Chart category names missing | not fixed | None | The stacked chart opens at its last categories. Hidden and partial labels remain. |
| 10 | Spend chart first bar cut | not fixed | None | The chart opens at its last period. The partial first month remains. |
| 11 | Search touches card title | not fixed | None | Not reproduced in the iframe measurement: the search field and title have an 8px gap. |
| 12 | Code lines cut off | not fixed | None | Not reproduced in the iframe measurement: the code scrolls and reserves an 8px scrollbar. |
| 13 | Donut card scrolls sideways | not fixed | None | Not reproduced. The page fits at 390px. The supplied markup report also says this. |
| 14 | Loading pager looks idle | not fixed | react/src/Pagination.tsx | The pager now shows loading text. The phone Rows label remains hidden under the kit rule. |
| 15 | Empty story is blank | fixed | react/src/FilterBar.stories.tsx | Show a plain empty-state sentence in the Empty story. |
| 16 | Focus ring is dark grey | fixed | site/index.html | Correct the focus description to text ink. Keep the required kit focus colour. |
| 17 | Changelog link over text | fixed | site/chrome.mjs | Keep all wrapped header links inside the sticky background. |
| 18 | Changelog touches left edge | fixed | site/changelog.html | Set vertical padding without replacing the shared horizontal gutters. |
| 19 | Tab label cut mid-word | not fixed | None | The tabs scroll, but the partial label and track remain. |
| 20 | Sales table column cut | not fixed | None | The hidden card title still leaves a band. The table still needs horizontal scroll. |
| 21 | Documents tags column cut | not fixed | None | The content scrolls inside its container. The kit requires hidden phone table scrollbars and rejects edge shades. |
| 22 | Dark system theme ignored | not fixed | None | Not reproduced. A fresh browser follows the system theme. The supplied markup report also says this. |
| 23 | Date picker behind dialog | fixed | react/src/dialog.ts | Use the active dialog stack to set the visual layer order. |
| 24 | Flow lines low contrast | fixed | src/styles/chart.css; docs/components/tables-and-figures.md | Use the full chart tone for flow bands and the hover tone when active. |

## Evidence

`after-1.png` through `after-24.png` show every finding. Orca captured them at the supplied width and theme.
The scroll targets follow `markups.md` at `asabirov/coordinator-skill@60181fb1`.
Storybook manager captures retain its sidebar and toolbar. Iframe captures show the story alone.
The screenshots were not opened. A design reviewer must compare them with the before shots.

`baseline-layout.json` records the iframe measurements before the patch.
`after-layout.json` records the capture measurements, including inner scroll containers.
`attachments.json` holds the GitHub attachment links.

The ten-size final capture and full device suite did not run. The coordinator did not declare a final landing head.
The phone suite checks both orientations and themes. It does not measure CLS or cover the full requested device matrix.

## Decisions

The focus-ring report conflicts with the current kit rule. The page copy now describes the required text-ink ring.
The chart uses existing tokens. The contrast tests measure both themes, four accents, and page and card grounds.
The date picker uses the shared dialog stack. It has no story-only stacking override.
The loading text uses the existing translated word. The Rows label follows the current phone rule.
No public interface changed. No package was added. No release version changed. This comparison PR stays a draft.

## Kit rules

The repository declares its kit in AGENTS.md. It has no DESIGN.md. The design baseline is commit `ee2cbcb757228dcf1eb84a386d44339bf04de4ac`.

| Rule page and rule | Screen and width | Result | Design commit | Script evidence |
|---|---|---|---|---|
| Foundations, layout fits its viewport | Shared site header, 390 and 844 | pass | ee2cbcb7 | visual-fixes.test.js bounds and scroll checks |
| Foundations, page gutters | Changelog, 390 and 844 | pass | ee2cbcb7 | visual-fixes.test.js padding check |
| Foundations, focus uses text ink | Home, 1440 | pass | ee2cbcb7 | site copy now matches the unchanged token |
| Overlays, top dialog owns input | Date picker in modal, 390 | pass | ee2cbcb7 | DatePicker.dialog.test.tsx and browser hit test |
| Tables and figures, readable chart marks | Flow, 390 | pass | ee2cbcb7 | Chart.contrast.test.tsx across all four accents |
| Foundations, hidden phone table scrollbars | Table findings, 390 | pass | ee2cbcb7 | baseline-layout.json and table-edge-shade.test.js source |
| Tables and figures, loading status | Pager, 390 and 844 | pass | ee2cbcb7 with this PR amendment | Pagination.status.test.tsx and browser status check |
| Full width and device matrix | All changed surfaces | fail | ee2cbcb7 | Final matrix and CLS checks remain pending |

## Review

Tests: checked. Three new unit tests fail when their source changes are removed.
Edges: checked for loading, idle, empty content and a nested open dialog. Other findings remain in the table.
Comments: checked. The patch adds no code comments.
Callers: checked. No exported name was removed or changed.
Risk: checked. The scope scan reported no risk reason. The source commit scan passed. The evidence scan flags 24 public GitHub attachment IDs as possible infrastructure UUIDs.
Interface: checked. No public interface changed.
Criteria: checked. This report does not claim that all acceptance criteria passed.
Text: checked with the ai-slop-detector editorial rules.
Kit: checked within the stated measurements. See the rule table.
Matrix: checked and incomplete. The phone checks passed. The full matrix remains pending.
Links: checked. Commit messages use Part of #1457. PR 1232 stays a draft.
