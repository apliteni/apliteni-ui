# Slice 1, round 5

[designer] gpt-6-astra. This round updates the design proposals for issue 979. It changes no shipped kit component.

The audience reviews transactions and activity. The pages use fabricated data, the light theme, and the default Nebula accent.
All three owner photos were opened and inspected. Each photo maps to a row below.

## Owner notes

Before pictures come from round 4 at `ae33d64b`. After pictures come from this round.

| Owner note | Change and rule | Before | After |
| --- | --- | --- | --- |
| Row alignment, art_7a9953b4fcf3 | Page 02 centres category controls and Add on the first text line. Dense tables: align each cell with its first line. | ![Before](../979c-v4/shots/02-suggested-category-a-1280.png) | ![After](shots/02-suggested-category-a-1280.png) |
| AI slop, art_88d1dd59091e | Removed both “Such as” hints from the amount options. The direction labels already name the choices. | ![Before](../979c-v4/shots/05-open-1280.png) | ![After](shots/05-open-1280.png) |
| Heavy outlines, art_4503c715ab7d | Page 08 proposes a muted endpoint edge. Page 09f compares it with round 4. Keyboard focus retains the kit ring. | ![Before](../979c-v4/shots/08-range.png) | ![Comparison](shots/09f-rule-range-outline-a-1280.png) |
| Totals A, with customization and readable width | Page 01 defaults to the trend with its total. Customize selects each total and chart independently. Charts: one line without a comparison. | ![Before](../979c-v4/shots/01-totals-with-charts-a-1280.png) | ![Default](shots/01-totals-with-charts-a-1280.png) |
| One customized state | Page 01 B shows Money out, the net trend, and the incoming-money trend. Chart columns use the 560 px panel token. | ![Before](../979c-v4/shots/01-totals-with-charts-b-1280.png) | ![Customized](shots/01-customized-full.png) |
| Count pills only | Page 06 keeps count pills. The underline variant and its CSS are removed. Colour and theming: quiet selected fill and ink. | ![Before](../979c-v4/shots/06-active-a.png) | ![After](shots/06-more-filters-a-1280.png) |
| Keep accepted rule pages | Pages 09a through 09e are byte-identical copies of round 4. | ![Before](../979c-v4/shots/09e-rule-still-table-preview-a-1280.png) | ![After](shots/09e-rule-still-table-preview-a-1280.png) |

## States and limits

Pages 01, 03 and 07 read `#a` and `#b` at load and on hash changes.
Page 01 A selects the net trend. B selects two charts and one total.
Customize can hide all totals and charts. Its choices remain in page memory only.
Reloading or changing the hash restores the selected preset.

Charts wrap before a column falls below `--panel-lg`, which resolves to 560 px.
On narrower screens, one chart fills the available width. Tables scroll inside their own region.
The customized full-page picture shows both charts and the table.

Page 02 uses a line-height wrapper around its controls. The measured text centres match the row text at 1280 px.
At the first row, body text is at y=171 with height 19. Category text and Add are at y=172 with height 17.
Both centres are y=180.5. The same relation holds on the next row.

## Outline proposal

The photo shows the day-range endpoints, not keyboard focus.
Round 4 uses a 1 px inset edge with `--selected-ink`, which resolves to `--strong`, #0c0e13.
The proposal keeps 1 px and uses `--muted`, #5c6270. The fill stays `--selected-fill`, which resolves to `--surface-3`, #eef0f5.
These values were checked in the token source and the rendered page.
No token changes. No other component changes.

The Colour and theming rule excludes edges on chosen entries, because an outline means focus.
Page 09f records this conflict. It offers the existing fill-only rule or a day-range exception for muted endpoint edges.
The exception remains a proposal for owner review. The shipped focus rule stays unchanged.

## Verification

The Orca browser checked all 14 pages at 390×844, 820×1180 and 1280×800.
The saved verification data covers the hash variants, open panels, hover, focus, applying a suggestion, and day-range selection.
All 69 final checked states have zero axe violations and no sideways page scroll.
These checks cover Chromium, the light theme, and the default accent only. They do not prove screen-reader behaviour or persistence.

The first render found an invalid chart ID in the customization code. A stable ID fixed the missing gradient.
The open Customize panel exceeded the viewport. Anchoring it within the title row fixed that overflow.
The new rule page lacked a landmark label around its conflict text. The named region fixes that axe finding.
Final captures and scans replace the failed measurements in `verification.json`.

The slop review covered each page, its source, and its rendered result.
It removed the two amount hints identified by the owner. It found no further copy change within this fix round.
The detector reports one error, one medium finding, and one warning against the embedded SIL font licence. The licence stays intact.
Three warnings mistake JSX handlers for button labels. “Read import guide” stays because “Read” alone does not name its destination.
The accepted first-start illustration and copy remain unchanged.

`make check` ran on Linux with jq. The root suite reports 2,149 passed, 16 skipped, and one failed test.
The failure is the existing separator omission in two round 3 pages: saved views and busy days.
Round 3 is outside this fix round. The full check is not green and stopped before the full React suite.
The focused React story-CSS check passes all 37 tests. The vanilla story-CSS check passes all 26 tests.
Those gates cover shipped stories, not these local proposals.
All 20 accent contrast tests pass. Storybook and the site build successfully.
The tree secret scan reports no leaks.

## Design review

The review used `design/references/app-screens.md` and the declared kit.
The accepted table screens keep their noun titles, row actions, and data density where general app-screen rules differ.
The brief sets the three review sizes. Focus retains the kit ring, and the day targets retain their existing keyboard behaviour.
The prototypes use kit components, type, glyphs, fonts and tokens. Local CSS demonstrates proposals and is not approved showcase CSS.
The existing prototype templates and asset sources remain those recorded in round 4.
No PR or issue was created.

## Kit rules

- Table controls: Dense tables, align cells with their first line.
- Totals and charts: Charts, put the total above the plot and draw one line without a comparison.
- Chart width: Layout and Foundations, use the existing panel width token and wrap columns.
- Amount options: Microcopy and tone, keep labels clear and remove repeated explanations.
- Active filters: Colour and theming, use quiet selected fill and ink.
- Day endpoints: Colour and theming, review the proposed scoped exception on page 09f.
- Keyboard focus: The full state set, retain the current kit ring.
