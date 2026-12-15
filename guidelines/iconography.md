# Iconography

## Icon-only controls

<!-- rule: icon-only -->

**Rule:** Remove a label only for an action on the closed list.

**Why:** Without a legend, unfamiliar glyphs need labels.

**Except:** New entries require a decision and pass Earn a wordless button on Button labels. Allowed: close, copy, overflow, expand, collapse, export, a field's show, hide and clear, row removal, and a locked setting's note ([#979](https://github.com/apliteni/apliteni-ui/issues/979)). Theme and sidebar toggles and collapsed-rail links have separate approval. Owner additions: Table beside Chart or Board ([#742](https://github.com/apliteni/apliteni-ui/issues/742), [#832](https://github.com/apliteni/apliteni-ui/issues/832)), the avatar ([#834](https://github.com/apliteni/apliteni-ui/issues/834)), steps ([#736](https://github.com/apliteni/apliteni-ui/issues/736), [#953](https://github.com/apliteni/apliteni-ui/pull/953)), a proposed-value check, a rule link ([#877](https://github.com/apliteni/apliteni-ui/issues/877)), menu panel Mark all read, Preferences and Archive ([#970](https://github.com/apliteni/apliteni-ui/issues/970)), Add beside a group title ([#987](https://github.com/apliteni/apliteni-ui/issues/987)), a page title's bookmark button ([#979](https://github.com/apliteni/apliteni-ui/issues/979)), a phone search trigger for one light icon row ([#729](https://github.com/apliteni/apliteni-ui/issues/729)), and a notifications bell and count ([#798](https://github.com/apliteni/apliteni-ui/issues/798)). Phones show no title, so their sentence names the last two.

**Do:** A wordless overflow and a labelled Settings.

**Don't:** A wordless cog, even with an `aria-label`.

## State and action

<!-- rule: meaning -->

**Rule:** A circled glyph is a state; a bare glyph is an action.

**Why:** Two meanings make readers guess.

**Except:** Most glyphs, like `globe` or a palette disc's record kind, show a thing. It guides component choice only.

**Do:** `circleX` reports the failure; the bare `x` closes the toast.

**Don't:** One `x` with both meanings.

## Preserve glyph paths

<!-- rule: provenance -->

**Rule:** Use Lucide paths unchanged, and record any rename.

**Why:** One source keeps the set consistent; a rename stays traceable.

**Except:** Vendor marks with no Lucide original, like `github`, go in BRAND.

**Do:** `circleCheck`: Lucide’s circle-check-big, same path, rename recorded.

**Don't:** A redrawn path or an unrecorded rename.

## Status stroke width

<!-- rule: stroke-earns-the-bar -->

**Rule:** Stroke a status glyph 1.5 CSS px or wider, or use 4.5:1 text contrast, not 3:1.

**Why:** Visible width is `stroke-width × box ÷ 24`, and a thinner stroke reads as a text stem.

**Except:** Non-status glyphs, like chevrons, have no five-status pair, so the control owns contrast.

**Do:** A 1.5 CSS px stroke at 3:1.

**Don't:** A thinner stroke at 3:1.
