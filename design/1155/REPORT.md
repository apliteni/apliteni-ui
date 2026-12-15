# Chart line variants

[designer] gpt-6-astra resumed WIP 5d539327. These prototypes use fabricated data. No kit implementation or PR was made.

Choose a readable trend beside money, with fill, no axes, no chart scroll, and rows below 60 px.

| File | Use | Cost | Proposed API |
|---|---|---|---|
| `variant-a.html` | Shape beside the amount | No permanent end marker | `look="inline"` |
| `variant-b.html` | Latest point needs emphasis | Repeats emphasis beside the latest amount | A plus `endPoint` |
| `variant-c.html` | Compare percentage changes | Wider table and more text | A plus composed `DeltaValue` |

All need a proposed `focusable={false}` option. Names remain the builder's decision. Each chart exposes one named image with all four weekly values.

**Recommendation:** A keeps the trend readable without competing with the money figure.

Open each HTML file with `?theme=light` or `?theme=dark`. Hover a point or tap it for its value. Escape closes the readout.

Rules followed:

- Charts: Colour by meaning, State the comparison basis, Keep readouts over the page, Provide another access method.
- Dense tables: Align numeric values, Keep units readable, Scroll instead of squeezing.
- Dashboards and reports: Choose the chart for the question, Add each card part only for a job.

Proposed exceptions: all variants place the latest value beside the line, instead of on it under Name the lines by their values or a key. C places its change beside the plot, instead of above it under Put the trend in the chart's head.

Read `checks.json` for measured results and prototype limits. Screens cover five requested sizes in both themes. State captures show hover, focus outside charts, and simulated touch. The coordinator owns the selection round.

Touch targets remain 24 px. Physical screen-reader and touch checks remain for implementation.
