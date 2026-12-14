# Designer brief: slice 1, round 4 (fixes), apliteni/apliteni-ui#979

Issue: https://github.com/apliteni/apliteni-ui/issues/979 . Start from branch design/979c-v3 (.design/979c-v3/, notes.md). The owner ACCEPTED round 3 and asked for these changes. Keep each round 3 layout and its sketch template. Change only what the notes ask. Push to branch design/979c-v4 (no PR) in .design/979c-v4/. Owner photos are in .design/979c-v4/owner/; look at each one.

## Owner notes, his words, with photos (photo order = file names sorted by the art id below)
Build decision (pages 01 to 05):
- "i dont like that chart" (art_f2e02fb48345). 
- "maintain law of proximity - filters must be nearer to the table" (art_22c181329e2e).
- "also we need to choose totals or chart. Charts can have totals after the chart name."
- Suggested category: "each active element must change something when hover and click - when i hover nothing happens" (art_9c2ee2e36d94).
- Saved filters: "why 'Saved views' is too huge? and why Create is word, not a glyph? - we must use visual language in the ui more than words." (art_7df86b65af94)
- "dont you think that we use too huge font size in the dropdowns? also use symbol € instead of EUR (use visual language, not words)" (art_d3d7ebc40cd0)
- "dont use in the tooltip the same style for rows with different meaning" (art_35e989dd1e5e)
More filters: the owner chose A, one Filters panel. "use different style for active filters - show variants" (art_f33ca34214d9). Make 2 or 3 variants of the active filter style.
First start: the owner chose A, three steps. "link or button. We can keep the rule wide". Show the start action as a link and as a button.
Rules: "make totals and filters optional"; "Empty state - also action or link are optional"; "Menu as wide as its longest option - but with limit" (propose the limit as a token value); "A still table preview part - make optional as variant". The focus-gap rule change is rejected: keep the current focus rule.
Busy days strip (page 08): the owner did not accept it. Make a new design from settings/audit-log with up to 3 variants. Day marks must meet the 24 px target rule or use its exception with a full-size equal control.

## Each page
Same form as round 3: self-contained HTML, light theme, default accent, demo data, #a and #b open the variants, reads location.hash at load and on hashchange, no device frame and no variant switch bar, 390x844, 820x1180 and 1280x800 with no sideways scroll, hover, focus and open states on the live page. Use kit tokens, type ranks and glyphs (src/assets/icons.js); prefer a glyph to a word for an action where the kit has the glyph. Run ai-slop-detector and an axe scan. Do not run make check on the Mac.

## Deliver
notes.md: for each owner note, what changed, with a before and after picture and the rule. For each page with variants, a title of at most 6 words, a one-sentence summary and tradeoff, and your recommendation. Send worker_done with the branch head.
