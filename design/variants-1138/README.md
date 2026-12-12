# Variants for issue 1138: the word "Projected" in a narrow `bars` chart

Issue: https://github.com/apliteni/apliteni-ui/issues/1138

In the React `Chart`, `bars` variant, the word "Projected" must stand right of the solid line. When the projected periods are narrower than the word, the chart moves the word left of the line (`react/src/Chart.tsx`, line 1446). The word needs 57 px: a 4 px gap and 53 px of text. The plot has 32 px right of the line at 360 px, 37 px at 390 px, 48 px at 466 px and 98 px at 820 px.

## Variants

| Variant | What it does | Kit rule | Cost in code |
| --- | --- | --- | --- |
| 1. `1-leave-out.html`, `1-leave-out.png` | The chart shows the word only when it fits between the line and the end of the plot. The line and the ghost bars stay. | Follows "A value that does not fit there is left out, and the readout and the table always show it". Changes "the word "Projected" stands over the projected periods": the sentence gets "when the word fits". Both are in `docs/components/tables-and-figures.md`, "Values and estimates". | About 3 lines in `Chart.tsx`. |
| 2. `2-keep-room.html`, `2-keep-room.png` | The chart keeps room right of the plot, so the word always fits right of the line. The plot is narrower by 29 px at 360 px, 24 px at 390 px and 11 px at 466 px. | Follows "the word "Projected" stands over the projected periods" at each width, with no change to the kit text. Follows `text-edge` in `guidelines/spacing.md`: the word ends on the right edge of the chart. | About 6 lines in `Chart.tsx`. A bar is 0.6 to 0.7 px narrower on a phone. At 360 px, the axis names each third month, not each second month. |
| 3. `3-legend-key.html`, `3-legend-key.png` | When the word does not fit, the legend shows a "Projected" key with a ghost bar mark. Where the word fits, it stays over the plot. | Follows "A value that does not fit there is left out". Goes against the reason of `value-not-legend` in `guidelines/charts.md`: "A key sends the eye away and back". The kit text needs a new sentence for the key. | About 12 lines in `Chart.tsx`. The card is 28 px taller at 360 px, and 32 px taller at 390 and 466 px. |

Recommended: variant 2. It is the only variant where the word stands over the projected periods at each width.

## Candidate 2 of the brief

The brief asked to let the word run past the plot into the chart's own right room. The chart frame has no room right of the plot. In variant 2, set `Right room` to `None` to see this candidate. The word runs into the inset of the card. It ends 1 px from the card border at 360 px, 5 px at 390 px and 16 px at 466 px. This breaks `text-edge`: "A label past that edge reads as part of the frame." Thus variant 2 keeps the room inside the chart.

In variant 2, the room grows when fewer periods are projected. With 1 projected month of 13, the room is 43 px at 360 px. That value is calculated, not rendered.

## How to open a prototype

Each prototype is one HTML file that contains the built kit of release 0.248.0. Only the label placement is patched. Open the file in a browser. The switches set the width (360, 390, 466 or 820 px) and the theme. To see the chart alone at the window width, add `?stage=1` to the address. Each PNG shows that view at 390 px in the light theme.

The numbers are fabricated: 12 months of 2026, 2 projected months, 2 bar series and a net line. December 2026 is `incomplete`. It stays outside the group, as the kit says: "A running period stays outside that group."

The chart view has no scrollbar gutter, so its width equals the chosen width. The fonts in the files are IBM Plex Sans and Poppins (SIL Open Font License).

## Checks

- Orca browser, each variant at 360, 390, 466 and 820 px, light and dark: the word never stands left of the line.
- Where the word shows, it starts 4 px right of the line. At 820 px, the three variants show the word in the same place.
- In each variant, the keyboard readout and the table say "Projected" for the two projected months.
- axe found no violation on the chart view or on the page with the switches, in both themes.
- Measured contrast against the card: the word over the plot 16.7:1 light and 13.3:1 dark, the "Projected" key and its mark 6.1:1 light and 6.2:1 dark.
