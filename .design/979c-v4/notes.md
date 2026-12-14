# Slice 1, round 4

[designer] gpt-6-astra. This round changes the accepted round 3 designs for issue 979. It does not change the shipped kit.

The audience reviews transactions and activity. Each file is a self-contained HTML page with fabricated data, the light theme, and the default accent.

The round 3 templates remain: `analytics/table-summary-graphs`, `data/table-cell-edit`, `data/empty-state`, `data/table-view-menus`, `data/filter-bar`, and `onboarding/feature-intro-steps`.
The new day strip keeps the `settings/audit-log` page and its filtering behavior.

## Owner notes

Each before picture comes from round 3 at 40f467f1. Each after picture comes from this round.
The supplied owner photos were inspected individually. The table maps every photo to its change.

| Owner note | Change and rule | Before | After |
| --- | --- | --- | --- |
| Rejected recipient chart, art_f2e02fb48345 | Removed that chart. Page 01 offers a trend or totals. Charts: draw one line when there is no comparison. | ![Before](../979c-v3/shots/01-1280.png) | ![After](shots/01-totals-with-charts-a-1280.png) |
| Filters nearer the table, art_22c181329e2e | The controls and table share one group with an 8 px gap. Foundations: inner group spacing. | ![Before](../979c-v3/shots/01-1280.png) | ![After](shots/01-totals-with-charts-a-1280.png) |
| Totals or chart | Page 01 A puts the total after the chart name. B shows only totals. Charts: figures above the plot. | ![Before](../979c-v3/shots/01-1280.png) | ![After](shots/01-totals-with-charts-b-1280.png) |
| Suggested actions need feedback, art_9c2ee2e36d94 | Apply and dismiss get neutral hover fill and selected press fill. Applying changes the category. State set: visible interaction states. | ![Before](../979c-v3/shots/02-row-hover.png) | ![After](shots/02-hover.png) |
| Smaller saved-view title and create glyph, art_7df86b65af94 | The title uses 13 px small text. A named plus opens the create dialog. Iconography: Add beside a group title. | ![Before](../979c-v3/shots/04-menu-open.png) | ![After](shots/04-open.png) |
| Smaller dropdown text and currency symbol, art_d3d7ebc40cd0 | Amount labels and radio options use 13 px small text. Currency uses €. Typed values keep the kit field size. | ![Before](../979c-v3/shots/05-open.png) | ![After](shots/05-open-1280.png) |
| Different tooltip roles, art_35e989dd1e5e | The date uses small regular text. The count uses larger semibold text. Labels and titles: distinguish fact roles. | ![Before](../979c-v3/shots/08-hover.png) | ![After](shots/08-hover.png) |
| Active filter variants, art_f33ca34214d9 | Both variants keep one Filters panel. A uses count pills. B underlines active kinds. The open kind retains selected fill. | ![Before](../979c-v3/shots/06-open.png) | ![After](shots/06-active-a.png) |
| Three steps, link or button | Both variants keep the three steps. Only the start action changes form. Proposed empty-state rule permits either form. | ![Before](../979c-v3/shots/07-1280.png) | ![After](shots/07-first-start-b-1280.png) |
| Optional totals and filters | Page 09a states both are optional. A chart may carry its total after its name. | ![Before](../979c-v3/shots/09a-1280.png) | ![After](shots/09a-rule-totals-before-filters-a-1280.png) |
| Optional empty-state action or link | Page 09b keeps the proposed optional action. It omits the action where the list fills without user input. | ![Before](../979c-v3/shots/09b-1280.png) | ![After](shots/09b-rule-empty-state-action-a-1280.png) |
| Longest option with a limit | Page 09c caps the fitted menu at 420 px and the viewport. Longer options wrap. Component choice: menu sizing. | ![Before](../979c-v3/shots/09c-1280.png) | ![After](shots/09c-rule-menu-width-a-1280.png) |
| Keep the focus rule | Page 09d retains the current focus on both sides. The rejected gap is removed. State set: current focus ring. | ![Before](../979c-v3/shots/09d-1280.png) | ![After](shots/09d-rule-search-focus-gap-a-1280.png) |
| Optional still preview | Page 03 A shows the still preview. B omits it. Page 09e names it as an optional variant. | ![Before](../979c-v3/shots/03-1280.png) | ![After](shots/03-still-rows-b-1280.png) |
| New busy-day design | Page 08 uses bars with day numbers. Each target is at least 32 px wide. Accessibility minimums: 24 px targets. | ![Before](../979c-v3/shots/08-1280.png) | ![After](shots/08-busy-days-a-1280.png) |

## Variants

Open a variant with `#a` or `#b`. The pages read the hash on load and on change. There is no switch bar.

| Page | Variant title | Summary | Tradeoff | Recommendation |
| --- | --- | --- | --- | --- |
| 01 A | Trend with total | One line shows the net change, with its total after the name. | The chart takes more height. | Use when the time pattern matters. |
| 01 B | Totals only | Three equal figures precede the filters. | No time pattern appears. | Prefer for routine transaction review. |
| 03 A | Still table preview | Still rows show the future table shape. | The preview takes more space. | Use on the first visit. |
| 03 B | Empty message only | One message explains the missing payments. | No table shape appears. | Prefer for a returning user. |
| 06 A | Active count pills | Count pills mark kinds with applied filters. | Small filled shapes add weight. | Prefer A for quick scanning. |
| 06 B | Underlined active kinds | Semibold underlined names mark applied filters. | An underline can resemble a link. | Keep as the quieter alternative. |
| 07 A | Three steps with link | The guide link follows the three steps. | The action has less emphasis. | Prefer when the guide is optional. |
| 07 B | Three steps with button | A primary action follows the same steps. | The action has more emphasis. | Prefer when reading the guide is the next task. |
| 08 A | Daily bars above the log | Bar height shows activity and day selection filters the log. | A narrower screen shows fewer days. | Prefer this full-target design to the former thin ticks. |

## Proposed kit details

The pages are design proposals. Local prototype CSS demonstrates changes that the kit does not yet expose.
It must not be copied as showcase CSS. A later builder must implement the approved behavior in the kit.

Proposed design-system change: cap content-fitted menus with `--panel-md`, whose current value is 420 px.
No new width token is needed. The viewport remains a second limit, and long options wrap.

The plus in the saved-view head uses the existing glyph. Its context follows the approved Add-beside-group-title exception.
The current Dropdown head type lists only `checkCheck` and `gear`. The prototype widens that type locally without changing kit code.

The first-start guide destination remains the round 3 demo URL. It is not a working import service.
Saved views live only in page memory. Reloading restores the demo views.

## Verification

The browser checks use the Orca tab at 390×844, 820×1180, and 1280×800.
The exact axe findings and sideways-scroll measurements are in [verification.json](verification.json).
Interactive evidence includes hover, focus, menu opening, applying a suggestion, creating a view, and selecting a day range.
The checks cover the light theme and default accent only. They do not prove screen-reader behavior or persistence.

The design review used `design/references/app-screens.md`. Tables keep internal horizontal scrolling on a phone.
The brief keeps the accepted titles, table layouts, and onboarding copy where the general app-screen rules differ.

## Kit rules

- Table and filters: Dense tables and Foundations, keep controls beside their data with inner spacing.
- Chart: Charts, keep the total above the plot and hover values outside page layout.
- Saved views: Dropdown, keep the head separate from options.
- Wordless create: Iconography, Add beside a group title, with an accessible name and hover title.
- Amount: Component choice and Foundations, use the small control and type ranks in dense panels.
- Active filters: Colour and theming, use the selected tokens for the current kind.
- First start and preview: Empty states, apply the owner's proposed optional action and preview rules.
- Day strip: Accessibility minimums, use full-size day targets and keyboard selection.
- Focus: State set, retain the current kit ring.

The slop detector scanned 25 source files. It found no errors or medium findings.
Three warnings read JSX handler text as button labels. Those are parser artifacts.
The remaining warning requests a shorter guide label. “Read import guide” stays because “Read” alone does not name its destination.
The rendered review also removed overlapping menu specimens on narrow rule pages by placing those examples in normal flow.

`make check` ran on Linux and stopped in the root suite: 2,146 passed, 16 skipped, and three failed.
Two failures came from missing React test types in the initial dependency setup. Both pass after adding the workspace dependency path.
The separator check found two round 4 omissions and two existing round 3 omissions. The round 4 omissions are fixed.
The focused separator rerun reports only `.design/979c-v3/src/pages/04-saved-views.tsx` and `.design/979c-v3/src/pages/08-busy-days.tsx`.
Round 3 remains unchanged because this task changes only round 4. The full check is therefore not green.

`stories/story-css.test.js` passes all 26 tests. Its scope is shipped stories, not these design proposals.

The day-target measurement passes at all three widths. Each day is at least 32 px wide and 96 px high.
Changing page 06 from `#a` to `#b` retains its filters and changes the active-kind style.
[Pressed suggestion](shots/02-pressed.png) and [empty amount result](shots/05-empty.png) provide the additional action states.

Page 06 opens its panel with Amount and Status applied. Both hash variants therefore show their difference immediately.
On a phone, the kit's native kind selector shows the applied count in its option text.

The extra full React suite was stopped after eleven minutes without a result. It is not reported as passing.
This branch changes design proposals only. The focused React story-CSS check and the two builds were run separately.

`react/src/story-css.test.ts` passes all 37 tests. Storybook builds successfully.
All 70 unique browser checks report zero axe violations and no sideways page scroll.
The report and its 25 source files have no slop-detector errors or medium findings.

The site build also succeeds. The secret scan finds no leaks in the round 4 tree.
The full-suite limits above remain part of this handoff. No PR or issue was created.
