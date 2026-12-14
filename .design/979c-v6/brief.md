# Designer brief: slice 1, round 6 (fixes), apliteni/apliteni-ui#979

Issue: https://github.com/apliteni/apliteni-ui/issues/979 . Start from branch design/979c-v5 (.design/979c-v5/). Change only pages 01 and 08 and add rule page 09g. Copy every other round 5 page unchanged. Push to branch design/979c-v6 (no PR) in .design/979c-v6/. The owner photo is in .design/979c-v6/owner/. Look at it.

## Owner answer to round 5, his words
- Page 01: "why do you use 3 charts instead of 3 lines? what rule says that - fix it." (photo art_655147cedbc8)
  - Draw the chosen series as lines in ONE chart, up to 3 lines, with a legend that names each line and its total after its name. Customize still picks which series show. Keep the 560 px minimum width.
  - The kit rule "Draw one line on a chart, or two when the reader compares them" (Charts, two-lines-at-most) is why round 5 split them. The owner overrides it. Add rule page 09g in the same form as 09a to 09f: current rule left, proposed rule right, for example "Draw up to three lines on a chart when the reader compares them. Name each line in the legend." Check the line tones meet the kit contrast for chart marks.
- Page 08: "the dark line is ugly - where did it come from?" It came from round 2 prototype CSS (`.proto-days__day.is-edge` with an inset `--selected-ink` edge), not from the kit. Remove every edge on the chosen days. Use the kit selected fill only. Keyboard focus keeps the kit ring. Delete page 09f.
- Fix the make check separator failure on the saved views and busy days pages.

## Each page
Same form as round 5: self-contained HTML, light theme, default accent, demo data, #a and #b where a page has two states, hashchange, no frame and no switch bar, 390x844, 820x1180 and 1280x800 with no sideways scroll. Kit tokens only. Run ai-slop-detector and an axe scan. Use `rm -r` without -f for temp cleanup, or leave temp files inside the workspace.

## Deliver
notes.md: for each owner note, what changed, with a before and after picture and the rule. Send worker_done with the branch head.
