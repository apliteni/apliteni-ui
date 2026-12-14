# Slice 1, round 6

[designer] gpt-6-astra. This round changes design proposals for issue 979. It changes no shipped component or guideline.

The audience reviews transactions and activity. The pages use fabricated data, the light theme, and the default Nebula accent.
The owner photo was opened and inspected. Before pictures show round 5 at a612c6a9. After pictures show this round.

## Owner notes

| Owner note | Change and rule | Before | After |
| --- | --- | --- | --- |
| “why do you use 3 charts instead of 3 lines?” | Page 01 puts the selected series in one chart. Each legend name has its total. Customize selects up to three lines. | ![Before](shots/01-v5-customize.png) | ![After](shots/01-v6-customize.png) |
| “what rule says that” | Charts says: “Draw one line on a chart, or two when the reader compares them.” Page 09g shows the proposed three-line rule. | ![Current rule and proposal](shots/09g-rule-three-lines-a-1280.png) | ![Three lines](shots/01-totals-with-charts-b-1280.png) |
| “the dark line is ugly” | Page 08 removes every selected endpoint edge. Colour and theming requires quiet selected fill without an edge. | ![Before](shots/08-v5-selected.png) | ![After](shots/08-v6-selected.png) |
| Keep keyboard focus | The day strip keeps the kit ring. The full state set requires visible keyboard focus. | ![Before focus](shots/08-v5-focus.png) | ![After focus](shots/08-v6-focus.png) |
| Fix the separator failure | Two round 3 separators lacked aria-hidden. Both source pages and their saved HTML now hide these decorative lines from screen readers. | No visible change. | The five toolbar separator tests pass. |

Page 09f is absent from round 6. The earlier round keeps its historical copy.
Pages 02 through 07 and 09a through 09e are byte-identical copies of round 5.
The only earlier-round edits add the missing accessibility attributes to saved views and busy days.

## Chart rule and width

The proposed rule is: “Draw up to three lines on a chart when the reader compares them. Name each line in the legend.”
The owner requested this exception. Page 09g records it for review. The shipped Charts page stays unchanged.

State A selects Net change. State B selects all three lines and the Money out total.
Hash changes restore these presets. Customize can hide all lines and totals. Choices remain in page memory only.

The plot uses the existing 560 px panel token as its minimum width. A narrow chart scrolls inside its own region.
The legend wraps outside that scrolling region. The phone measurement confirms a 560 px plot and no sideways page scroll.
The kit supplies the line fills, keys, hover readouts, and keyboard navigation.

The line tones resolve from the token source as follows. Ratios use the white page ground in the light theme.

| Series | Token | Value | Contrast |
| --- | --- | --- | --- |
| Net change | --chart-accent | #236cbd | 5.31:1 |
| Money in | --chart-accent-soft | #04999c | 3.48:1 |
| Money out | --chart-neutral | #5c6270 | 6.11:1 |

Each clears the 3:1 chart-mark floor. The chart contrast suite also checks line boundaries against overlapping fills under every accent.
Selected days resolve to --selected-fill, #eef0f5. Browser measurements confirm no box shadow on any selected day.

## Verification

The browser checked all 14 pages at 390×844, 820×1180, and 1280×800.
All 51 final page states have zero axe violations and no sideways page scroll.
All 12 comparison and interaction states also pass. They cover Customize, no lines, hash changes, selected days, hover, and keyboard focus.
The JSON files contain these measurements. The shots folder contains the corresponding pictures.

The first scan found duplicate chart-region names on page 09g. Distinct names fixed that finding.
An initial focus scan ran during the tooltip transition. Waiting for the transition to finish removed that transient contrast finding in both rounds.

These checks cover Chromium, the light theme, and the default accent. They do not prove screen-reader behaviour or persistence.
The prototype has no server persistence. Other pages retain the interaction limits recorded in round 5.

The focused checks pass: 26 vanilla story-CSS tests, 37 React story-CSS tests, 20 accent contrast tests, and 14 chart contrast tests.
The story-CSS gates cover shipped stories, not these local proposals.
The slop detector passes the changed chart source and new rule page with no findings.
The rendered copy review found no further change within this round.

The root suite passes: 2,152 tests passed, 16 skipped, and none failed.
The initial make check command stopped with exit 143 during the React suite.
The remaining steps were run through the required helper launcher. The full React suite, Storybook build, and site build all returned zero.
The root suite took 134 seconds. The React suite took 1,254 seconds. Both exceeded their speed budgets, which produce warnings only.
The tree secret scan found no leaks. The changed report and sources pass the final slop check.

## Design review

The review used design/references/app-screens.md and design/references/charts-and-graphics.md.
The brief sets the review sizes. The declared kit governs titles, tables, controls, typography, and focus.
The selected-day fill, three-line comparison, legend totals, and scrolling width match the owner brief.
The initial width and landmark findings are fixed. The final rendered checks found no remaining defect in the changed surfaces.
The existing prototype templates, kit glyphs, and embedded fonts retain their round 5 sources.
No issue or PR was created.

## Kit rules

- Charts: name lines by their values or a key, on the Charts page.
- Chart count: the owner requests the three-line exception shown on page 09g.
- Plot width: use the existing panel token, from Foundations.
- Selection: use quiet fill without an edge, on Colour and theming.
- Keyboard focus: retain the ring, on The full state set.
- Separators: hide decorative lines from screen readers, as the toolbar implementation requires.
