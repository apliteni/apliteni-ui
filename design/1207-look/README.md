# Day strip design review

Design proposals for [issue #1207](https://github.com/apliteni/apliteni-ui/issues/1207).
The base is `df97b9b29d8ca9c2f6b797bde778b649746a321e` on `integration/apliteni-ui-979+4`.
It includes [PR #1215](https://github.com/apliteni/apliteni-ui/pull/1215).
No production file changes.

The audience is a person finding actions on a day in an activity log.
The task is to compare days, choose a day, and read its actions.
All records come from the story's fabricated demo data.

Choice criteria: give the dates clear context, reduce navigation weight, show zero honestly, and keep the readout clear of content.
Both proposals retain the below-strip readout and show **Show all days** only after a choice.
Both reserve an 80 px band below the strip before the readout opens.

## Open the proposals

Download an HTML file, then open it in a browser.
Each file contains its styles, fonts, data, and scripts. It needs no network.

| Proposal | Prototype | Best use |
| --- | --- | --- |
| A. Wider bars | [Open A](variant-a/prototype.html) | Compare daily activity across the available width. |
| B. Seven days | [Open B](variant-b/prototype.html) | Find a date and read its count directly. |

A is the smaller change to the existing component.
B suits a log where finding a date matters more than comparing a month.
Neither proposal has owner approval. Neither proposal has been rejected.

### A: Wider bars

Change: Put the arrows and date range above a full-width plot with 24 px bars.

Why: Give the daily pattern more weight and keep the labels together.

Cost: Reserve 80 px below the plot and show fewer days at wide widths.

### B: Seven days

Change: Show weekdays, dates, counts, and horizontal bars in seven columns.

Why: Let the reader find a day and read its count without a readout.

Cost: Show seven days, use 28 px more height than A, and limit the strip to 560 px. At 320 px, show six days.

The prototypes support theme changes, a single-day choice, earlier and later days, a date chooser, keyboard arrows, Escape, and clearing.
They filter the fabricated log after a choice.
They do not implement drag ranges, Shift ranges, loading more events, or persistence.
Those existing production behaviors must remain in a later implementation.

## Phone comparison

| State | A | B |
| --- | --- | --- |
| Light, no choice | ![A, 390 px, light, no choice](variant-a/390-light-none.png) | ![B, 390 px, light, no choice](variant-b/390-light-none.png) |
| Light, chosen | ![A, 390 px, light, chosen](variant-a/390-light-chosen.png) | ![B, 390 px, light, chosen](variant-b/390-light-chosen.png) |
| Dark, no choice | ![A, 390 px, dark, no choice](variant-a/390-dark-none.png) | ![B, 390 px, dark, no choice](variant-b/390-dark-none.png) |
| Dark, chosen | ![A, 390 px, dark, chosen](variant-a/390-dark-chosen.png) | ![B, 390 px, dark, chosen](variant-b/390-dark-chosen.png) |

## Desktop comparison

| 1280 px | A | B |
| --- | --- | --- |
| Light, no choice | [View A](variant-a/1280-light-none.png) | [View B](variant-b/1280-light-none.png) |
| Light, chosen | [View A](variant-a/1280-light-chosen.png) | [View B](variant-b/1280-light-chosen.png) |
| Dark, no choice | [View A](variant-a/1280-dark-none.png) | [View B](variant-b/1280-dark-none.png) |
| Dark, chosen | [View A](variant-a/1280-dark-chosen.png) | [View B](variant-b/1280-dark-chosen.png) |

## Input states

| Light theme | A | B |
| --- | --- | --- |
| Hover | [View A](variant-a/1280-light-hover.png) | [View B](variant-b/1280-light-hover.png) |
| Keyboard focus | [View A](variant-a/390-light-focus.png) | [View B](variant-b/390-light-focus.png) |
| Pressed | [View A](variant-a/1280-light-pressed.png) | [View B](variant-b/1280-light-pressed.png) |
| Zero day | [View A](variant-a/390-light-zero.png) | [View B](variant-b/390-light-zero.png) |

The file list also links the same input states in dark.

## Findings in the base

These are a self-review of the built Storybook story `react-timeline-days--busy-days`.
All baseline captures use the default Nebula accent.
The blue bars come from the chart token, independent of the purple action accent.

| Finding | Evidence and impact | Rule or measure | Correction |
| --- | --- | --- | --- |
| P2 warn, visual weight | At 390 px, the two 32 px arrow buttons and two 8 px gaps take 80 of 358 px. | The plot is 278 px wide. Each 8 px bar sits in a 34.75 px column. The bar uses 23% of that width. | Group the arrows in the heading. Use wider bars or explicit counts. |
| P2 warn, weak date grouping | `Oct 2026` starts at x=56, below the first date. The legend starts at x=16 on another row. | The month starts at y=216. The legend starts at y=252. Foundations, Spacing and rhythm, groups related facts. | Put the visible date range above the plot on its left edge. |
| P3 warn, unclear zero | October 8 draws an 8 × 1 px dash. This can look like a broken bar. | `TimelineDays.css` gives every bar a 1 px minimum height, including zero. Zero must not become a positive bar. | Print `0`. In B, also show an empty track. |
| P2 danger, readout collision | The October 6 readout occupies y=220–282. The month occupies y=216–236. The legend occupies y=252–272. | October 6 shares both text bands. Choosing October 1 covers the actual legend text at x=16–106 and y=253–270. | Move context above the plot. Reserve space below for the overlay. |
| P2 warn, small day targets | Day columns are 34.75 px at 390, 32.17 px at 820, and 32.52 px at 1280. | These pass the kit's 24 px floor. They fall below its 44 px target. Shared-edge rows are an explicit exception. | A gives the day columns at least 44 px at the requested widths. B gives them at least 51 px. |
| P3 warn, unit appears late | A reader reaches the bars and dates before seeing `Actions per day`. | The legend follows the plot, month, and two gaps. This is a hierarchy judgment, not a contrast failure. | Put the unit above the marks. |

The 8 bars at 390 px are confirmed. The baseline shows 22 bars at 820 px and 31 bars at 1280 px.
The arrow buttons are 32 px circles, not oversized controls under the kit's height rules.
Their placement and relative weight cause the visual problem.

[The first-day capture](baseline/390-light-first-chosen.png) confirms the legend collision.

The merged behavior fix remains correct.
The clear button is absent before a choice. The readout remains below the strip.
The open issue concerns the look of that result.

## Kit rules

The declared system is the repository's foundations, components, guidelines, and exported token files.
This review does not introduce a separate design system.

| Part | Rule and source | Proposal |
| --- | --- | --- |
| Readout | [Charts, Prefer above the mark](../../guidelines/charts.md#prefer-above-the-mark), including the approved TimelineDays exception | Below the strip at every width. |
| Readout | [Charts, Keep readouts over the page](../../guidelines/charts.md#keep-readouts-over-the-page) | The readout stays absolute. Its reserved space exists before it opens. |
| Count | [Charts, Give one useful comparison](../../guidelines/charts.md#give-one-useful-comparison) | Date and action count only. |
| Input | [Charts, Provide another access method](../../guidelines/charts.md#provide-another-access-method) | Pointer, keyboard, and touch can choose a day. Escape dismisses the readout. |
| Labels | [Charts, Keep every bar labelled](../../guidelines/charts.md#keep-every-bar-labelled) | Each day has a visible number and a full accessible date and count. |
| Selection | [Foundations, Text ink](../../docs/foundations.md#text-ink) and the selected-token rule in AGENTS.md | Existing selected-fill and selected-ink tokens. |
| Navigation | [Foundations, Control height ladder](../../docs/foundations.md#control-height-ladder) and Control corners | Existing small pill buttons. The arrows use the ghost button. |
| Spacing | [Foundations, Spacing and rhythm](../../docs/foundations.md#spacing-and-rhythm) | Existing spacing steps. |

Resolved values: bar fill is `#236cbd` in light and `#347bcd` in dark.
The page is `#ffffff` in light and `#0e0d14` in dark.
A uses the 24 px spacing step for bar width.
Both use the 64 px and 16 px steps for the readout band.
B uses the existing 560 px panel limit.

The HTML contains proposed component styles for review, not production story overrides.
A later implementation must put approved component styles in the component, not in showcase CSS.
No new token is proposed.

## Evidence and limits

See [FILES.md](FILES.md) for every delivered file and [CHECKS.md](CHECKS.md) for verification results.
Baseline screenshots cover 390 × 844, 820 × 1180, and 1280 × 800, in both themes and both choice states.
Proposal screenshots cover 390 × 844 and 1280 × 800, in both themes and both choice states.
The chosen day is October 6, 2026, with four actions.

The design skill pages used were App screens and Charts and graphics.
The sketch skill was loaded. These are kit-based visual prototypes, not one-ink sketches.
Fonts are IBM Plex Sans and Poppins from Google Fonts, embedded under the adjacent OFL licenses.
Glyphs come from the kit's Lucide paths.
