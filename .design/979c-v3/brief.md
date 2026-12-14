# Designer brief: slice 1 variants, round 3, apliteni/apliteni-ui#979

Issue: https://github.com/apliteni/apliteni-ui/issues/979 . Project: apliteni/apliteni. Push to branch design/979c-v3 (no PR) in .design/979c-v3/.

## What happened
The owner rejected round 2 (branch design/979c-v2) as a whole: "all are shit", "ugly as hell", "wtf is this?". Then he said: "skip only the wizard, lets see the other things - use sketch library to get the template/pattern". So the Wizard points are out. Every design starts from the sketch skill's pattern template: open patterns/<category>/<name>/sketch.html and pattern.md, keep its layout, its order of parts and its behaviour, and paint it only with the kit tokens, type ranks and components (src/tokens/, docs/foundations.md, docs/components.md, guidelines/INDEX.md). Do not invent a new layout. Where the kit forces a change from the template, show the template version and say which rule forces it.

## Criteria (one prototype each, one variant unless the template has two real forms)
1. Totals with charts: pattern analytics/table-summary-graphs. Owner notes from round 1: "band normal size, all equal before filters. no need for toggle".
2. Suggested category in a cell: pattern data/table-cell-edit. Owner: "use checkmark without outline".
3. Still rows under the table head: pattern data/empty-state (sketch-ghost-rows.html). Owner: "No need for Import button".
4. Saved views: pattern data/table-view-menus.
5. Amount range filter: pattern data/filter-bar.
6. More filters list: patterns data/filter-bar and data/table-view-menus.
7. First start, a short intro with one start action: patterns data/empty-state and onboarding/feature-intro-steps. Owner: the start action "can be a link (docs for example)".
8. Busy days strip above the log rows: pattern settings/audit-log.
9. Rules: the owner asked "show me" for these proposed rule changes. For each, make one page with the current rule result and the proposed rule result side by side: totals before the filters; an empty-state action only where useful; a menu as wide as its longest option; a clear gap around a focused search field; a still table preview part. Take the rule texts from design/979c-v2 .design/979c-v2/notes.md.

The owner photos and earlier notes are on branch design/979c-v2 in .design/979c-v2/owner/ and brief.md. His general verdict still holds: spacing, composition, colour and contrast must follow the kit laws, and the focus outline must look clean.

## Each prototype
Self-contained HTML (inline CSS, JS and fonts, no network), light theme, default accent, fabricated demo data. It opens a variant from #a (and #b). It reads location.hash at load and on hashchange. No device frame and no variant switch bar in the page. It works at 390x844, 820x1180 and 1280x800 with no sideways scroll. Show hover, focus and open states on the live page. Put the sketch template next to each design as a picture in notes.md.

Run the ai-slop-detector skill and an axe scan. Then write notes.md: per criterion the file, the template used, a title of at most 6 words, one-sentence summary and tradeoff, and each place where the design differs from the template, with the rule. Send worker_done with the branch head.
