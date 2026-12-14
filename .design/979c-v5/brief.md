# Designer brief: slice 1, round 5 (fixes), apliteni/apliteni-ui#979

Issue: https://github.com/apliteni/apliteni-ui/issues/979 . Start from branch design/979c-v4 (.design/979c-v4/ pages and notes.md). The owner asked for one more fix round. Keep each round 4 page. Change only what the notes ask. Push to branch design/979c-v5 (no PR) in .design/979c-v5/. Owner photos are in .design/979c-v5/owner/. Look at each photo and find the page and the part it shows.

## Owner answer to round 4, his words
- The six pages (02 suggested category, 03 still rows, 04 saved views, 05 amount filter, 07 first start, 08 busy days) are right in direction, with these notes:
  - "careful with row vertical align" (photo art_7a9953b4fcf3). Align every row part on one line.
  - "ai slop detected" (photo art_88d1dd59091e). Remove what the photo shows. Run the ai-slop-detector skill on each page.
  - "i dont like the kit outline - it's too brutal" (photo art_4503c715ab7d). Propose a softer outline for that part with kit tokens. Show the current and the proposed outline side by side on a rule page 09f, with the token values. If the change touches a kit token, say which components it changes.
- Totals: the owner chose A, the trend chart with its total. "allow customization. dont make too narrow". Let a page choose which totals and charts show, and give the chart a minimum width that keeps it readable. Show the default and one customized state as #a and #b.
- Active filters: the owner chose count pills. Remove the underline variant from page 06.
- All five rule pages 09a to 09e are accepted. Do not change them.

## Each page
Same form as round 4: self-contained HTML, light theme, default accent, demo data, #a and #b where a page has two states, reads location.hash at load and on hashchange, no device frame and no variant switch bar, 390x844, 820x1180 and 1280x800 with no sideways scroll, hover, focus and open states on the live page. Use kit tokens, type ranks and glyphs. Run ai-slop-detector and an axe scan. Do not run make check on the Mac.

## Deliver
notes.md: for each owner note, what changed, with a before and after picture and the rule. Send worker_done with the branch head.
