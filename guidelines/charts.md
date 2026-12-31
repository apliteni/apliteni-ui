# Charts

## Use a stat band

<!-- rule: a-band-not-a-card -->

**Rule:** Put key figures in a stat band, not in a card of parts.

**Why:** A shared layout puts every figure's value, change and basis in the same place.

**Do:** One card per figure: one size, a soft line each, arrow, signed change, basis in a tooltip.

**Don't:** Heading-sized figures, a capitalised 10px status chip, no comparison basis.

## Colour by meaning

<!-- rule: tone-not-direction -->

**Rule:** Colour a change by whether it is good news, not by its direction.

**Why:** Direction alone does not show whether a change is beneficial.

**Except:** Omitted tone and explicit “neutral” keep the arrow and comparison without colour: unscored volume, reader-dependent meaning, net cashflow that income less cost already explains.

**Do:** Four verdicts: rising Income and Cost take opposite colours; falling Unclassified is green; undeclared Net cashflow stays grey.

**Don't:** Four figures coloured by sign: three rises green, cost growth praised, the year’s cleanup red.

## State the comparison basis

<!-- rule: say-the-basis -->

**Rule:** State what each change is measured against, in reachable text or in its tooltip.

**Why:** Percentages need a basis that readers can find.

**Except:** The basis may be screen-reader-only when each change's tooltip shows it, or a visible dashboard control names the period.

**Do:** Each change's tooltip and screen-reader text state the basis, and one exception states its own.

**Don't:** Percentages that no text or tooltip explains.

## Switch a chart to its table

<!-- rule: chart-table-switch -->

**Rule:** Open a chart's Chart and Table switch on Chart, and leave it out of a card with one view.

**Why:** The chart shows the shape of a change, and the table the amounts it is read for.

**Except:** The report page of one metric can put a table of the same periods under its chart.

**Do:** Net settled with its switch, Savings as chart only and as table only, then the Net settled report page.

**Don't:** The rows stacked under the bars, in one block or the next.

## Give each range one control

<!-- rule: no-range-on-chart -->

**Rule:** Give each range one control, on the page for shared data or in an independent chart card.

**Why:** Two controls for one range can disagree.

**Do:** Balance with its own period menu.

**Don't:** A page period and a card menu for the same data.

## Put the trend in the chart's head

<!-- rule: trend-in-head -->

**Rule:** Show a chart's trend beside its main figure, over the plot, never on it.

**Why:** On the plot, the trend hides marks and reads as another value of the series.

**Do:** Cash collected with its figure, its range and the change at that row's end.

**Don't:** The same change written in a corner of the plot.

## Name the lines by their values or a key

<!-- rule: value-not-legend -->

**Rule:** Write the last values on up to two lines when they matter. Otherwise, draw a key.

**Why:** A key sends the eye away and back with no amount, but a tap shows the values there.

**Do:** Balance with a key and last values, and seasonal spend with a key.

**Don't:** The same two lines without values.

**Except:** A line beside its figure in a table row.

## Let a day grid explain itself

<!-- rule: day-grid-no-legend -->

**Rule:** Give a grid of daily counts no legend. Open a day’s exact count on hover, tap and keyboard focus.

**Why:** The shade shows an amount, not a status, and a stronger shade reads as more.

**Do:** Give the total as the leading figure. Name months and weekdays. Outline the open day, with no stronger shade. Use one Tab stop, then arrow keys.

**Don't:** A key from Less to More.

**Except:** The readout can cover days above the open day.

## Compare up to three lines

<!-- rule: compare-up-to-three-lines -->

**Rule:** Draw up to three lines on one chart when readers compare them.

**Do:** Name each line in the legend.

**Don't:** Show four lines on one chart.

## Keep every bar labelled

<!-- rule: bar-labels-distinct -->

**Rule:** Give each bar a distinct name, never cut to a fixed length.

**Why:** A bar without a name loses meaning.

**Do:** Each full category name above its bar.

**Don't:** Names that repeat North and South, so the bars read alike.

**Except:** A months chart prints fewer names where they do not fit, because a reader infers a skipped month.

## Ghost a projected period

<!-- rule: ghost-projected -->

**Rule:** Mark a future period projected, so it draws as a ghost, and keep the running period solid.

**Why:** A solid mark reads as money that came in.

**Do:** Solid bars to November, then ghosts under Projected.

**Don't:** Every month in solid bars.

## Keep readouts over the page

<!-- rule: overlay -->

**Rule:** Show hover values beside their marks, never inside page layout.

**Why:** A changing readout must not move the page.

**Do:** Float the value beside a chart point, sparkline, heatmap cell, or truncated cell.

**Don't:** Add a value line that grows the card and pushes content down.

## Prefer above the mark

<!-- rule: above-the-mark -->

**Rule:** Open the readout above the mark, and below only when space above is clipped and below has more room.

**Why:** It keeps the mark and pointer approach clear and the readout on-screen.

**Do:** Open a readout below a tall bar near the top of a clipping region.

**Don't:** Force it above until the month and value are clipped.

**Except:** A day filter opens its readout below the strip, in a free band, clear of its buttons and log.

## Give one useful comparison

<!-- rule: contents -->

**Rule:** Name the point, show its value, and give at most one comparison.

**Why:** Short readouts stay readable and clear of nearby marks.

**Do:** Use three short lines: point, value, one comparison.

**Don't:** Wrap long text or place controls in the readout.

**Except:** Match the page’s currency and precision. A readout that shows the full text of a cut cell wraps.

## Tap to open or close

<!-- rule: on-touch -->

**Rule:** On touch screens, tap a mark to open its readout and give only that mark a stronger shade.

**Why:** Hover is not readable under a finger.

**Do:** Tap another mark to move the readout, and the same mark or elsewhere to close it.

**Don't:** Require a hover gesture on a touch screen.

**Except:** The opening tap blocks the mark’s click but reaches page listeners. The closing tap may also drill down.

## Provide another access method

<!-- rule: not-only-hover -->

**Rule:** Never make hover the only way to reach a value.

**Why:** Pointer, focus and tap all need access, and Escape must dismiss the readout.

**Do:** Let focus or tap open the readout. Give the leading figure and a table or labelled series summary.

**Don't:** Require pointing at one of 365 daily points for its value.

**Except:** Touch-screen focus without a tap must support screen-reader arrival; pointer detection must support laptop mouse hover, finger or pen tap, and keyboard focus restoration. Tab stops on other chart marks remain undecided; the kit adds none.
