# Chart line variants

[designer] gpt-6-astra. These prototypes use fabricated data. No kit implementation or PR was made.

Choose a readable trend beside money, with fill, no axes, no chart scroll, and rows below 60 px.

| File | Use | Cost | Proposed API |
|---|---|---|---|
| `variant-a.html` | Shape beside the amount | No permanent end marker | `look="inline"` |
| `variant-b.html` | Latest point needs emphasis | Repeats emphasis beside the latest amount | A plus `endPoint` |

All need a proposed `focusable={false}` option. Names remain the builder's decision. Each chart exposes one named image with all four weekly values.

**Recommendation:** A keeps the trend readable without competing with the money figure.

Open each HTML file with `?theme=light` or `?theme=dark`. Hover a point or tap it for its value. Escape closes the readout.

Rules followed:

- Charts: Colour by meaning, State the comparison basis, Keep readouts over the page, Provide another access method.
- Dense tables: Align numeric values, Keep units readable, Scroll instead of squeezing.
- Dashboards and reports: Choose the chart for the question, Add each card part only for a job.

Proposed exceptions: all variants place the latest value beside the line, instead of on it under Name the lines by their values or a key.

Read `checks.json` for the earlier measured results and prototype limits. Screens cover five requested sizes in both themes. State captures show hover, focus outside charts, and simulated touch. The coordinator owns the selection round.

Touch targets remain 24 px. Physical screen-reader and touch checks remain for implementation.

Kept variants: A and B. The cut file remains unchanged. Each kept file shows one small disclosure that all data is fabricated.

## Kept-file checks

The rebuilt files embed their scripts, styles and fonts. Each file is below 5 MiB.
The current viewport evidence covers 390×844, 844×390 and 1280×800 in both themes.
See `kept-checks.json`. The page has no sideways scroll. The table keeps its existing internal scroll.
Screens at those sizes show the rebuilt files. Other screens belong to the previous review.

This is a self-review under the design skill's App screens page.
The single disclosure passes the copy review. No kit code changed.
`stories/story-css.test.js` passes 26 tests. `react/src/story-css.test.ts` passes 37 tests.

`make check` stops at two failures in selector-list and guideline refs tests. Full repository verification is incomplete.
Axe reports no WCAG A or AA violations in the initial views at 390×844, in both themes.
This scan does not cover every interaction state.
The design self-check script throws a TypeError when it reads `trim` from an undefined value.
