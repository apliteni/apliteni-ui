# Designer brief: slice 1 variants, round 2, apliteni/apliteni-ui#979

Issue: https://github.com/apliteni/apliteni-ui/issues/979 . Project: apliteni/apliteni. The owner returned round 1. Start from branches design/979c-tables, design/979c-steps and the cut list design/979c-review (.design/979c-review/cut.md). Push your work to a new branch design/979c-v2 (no PR) in .design/979c-v2/, as self-contained HTML prototypes (one per criterion, each variant opened by #<variant id>, light theme, 390x844, 820x1180, 1280x800) and notes.md.

## The owner's general verdict (his words)
"i don't like the spacing system, composition and spacing is a mess. design laws are not followed", "color and contrast is suck", "focus outline looks too dirty".
So: build every screen from the kit's real tokens, spacing steps, type ranks and contrast floors (docs/foundations.md, guidelines/spacing.md, guidelines/accessibility-floor.md, guidelines/colour-and-theming.md, and the other guidelines/INDEX.md pages). In notes.md, name the rule for each spacing value, colour and type choice. Where a kit rule causes the ugly result, say which rule and propose the exact new rule text. Run the ai-slop-detector skill and an axe scan.

## Per criterion (owner notes; photos are in .design/979c-v2/owner/, the photo order follows the list below)
1. Totals row with charts (t1a, kept): "Total rows - band normal size, all equal before filters. no need for toggle (find what rules makes these ugly changes)". Also: "what rule says how much space need to be here?" (photo art_943a91aa7a9a). Answer that question with the rule.
2. Suggested category (t1b, kept): "use checkmark without outline".
3. Still rows under the table head (t1c, kept): "No need for Import button" (photo art_fdd71f114873).
4. Saved views (t2a) and 5. Wizard steps on one line (s1): the owner did not accept them. Make new variants, at most 3 each.
6. Amount filter (t2b) and busy days as wide day bars (s4): kept; apply the general verdict only.
7. Final check: the owner chose "Return to the step". "i dont like wizard hover/selected" (photo art_e91442ea4409).
8. Waiting step: "make the next step muted?", "spacing is a mess", "color and contrast is suck" (photos art_31c6a60623ce, art_09cc44c8de52, art_a4585f353f74). Show the wait in the step's text, with the steps after it muted.
9. Category menu search: "offer the rule change - dont make too naroow". Propose the exact new text of the Component choice search rule, and keep the menu wide enough for its longest option.
10. Current wizard step colour: "show me". Show the kit selected colours and the accent fill side by side, as two variants.
11. More filters and first start: met by the current kit. But "focus outline looks too dirty" (photo art_e866bfd6ab67) and "find the rule - remove required button - it can be a link (docs for example)" (photo art_cb2243d929d9). Find the rule that asks for a start button and propose its new text so the start action can be a link.

Look at each photo before you design. Keep the variant count small: one variant where the owner gave a clear direction, up to 3 where he rejected a design.

## Deliver
notes.md lists, per criterion: the prototype file, the variant ids with a title of at most 6 words, one-sentence summary and tradeoff, your recommendation, the rules followed, and each proposed rule change with the current and the new text. Then send worker_done with the branch head.
