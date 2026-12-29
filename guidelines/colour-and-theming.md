# Colour and theming

## Semantic tokens

**Rule:** Add and use a semantic colour token before a literal.

**Why:** Literals cannot follow themes or accents.

**Do:** Use tokens for ground and ink.

**Don't:** Freeze dark-theme colours.

**Except:** Token definitions set colours. Mask `#000` controls alpha, not colour.

<!-- rule: tokens -->

## Stable signals

**Rule:** Accents can follow sub-themes, but `--pink` and `--green` stay fixed.

**Why:** If danger followed accents, revoke and go would look identical.

**Do:** Keep errors `--pink` under every accent.

**Don't:** Point `--pink` at the accent.

**Except:** Across `data-theme`, signals change: light deepens `--pink` from `#e97ca5` to `#b63361` for legibility on white.

<!-- rule: signals -->

## Accent contrast

**Rule:** Use `--accent-strong` for accent ground and `--accent` for accent ink.

**Why:** `--accent` is canvas ink; darker `--accent-strong` lets white clear AA.

**Do:** Set white text on `--accent-strong`.

**Don't:** Use `--accent` as ground.

**Except:** Only Nebula gives the two tokens different values. A dark accent-form Segmented pill adds an `--accent` edge to the `--accent-strong` ground (#832).

<!-- rule: accent-strong -->

## Limit selection accents

<!-- rule: selection-accent -->

**Rule:** Give selected navigation one accent signal: an underline tab's bar or an accent tile's fill.

**Why:** A tinted count beside the bar is a number, not a second state.

**Do:** The bar and a tinted count on the selected tab.

**Don't:** An accent fill on the period under the selected tab.

**Except:** NavTabs pills keep accent ink on soft fill, as fill alone is too faint (#429). An accent tile's edge belongs to its fill. A new item's dot is accent: it marks news.

## Keep a chosen option quiet

<!-- rule: neutral-selection -->

**Rule:** Give a chosen tile, block or mark quiet fill and ink, not accent.

**Why:** An accent fill competes with the page's main button.

**Do:** Switch chart and table, or filter a ledger, with grey chosen tiles.

**Don't:** Give a view switch, a filter or a setting the accent fill.

## Keep text off grey fills

<!-- rule: text-surface -->

**Rule:** Keep text on page or card surfaces, never grey fills, except a control's label.

**Why:** Grey reading areas appear disabled.

**Do:** Give inputs edges. Put a grey fill only under a soft button's label.

**Don't:** Put text on grey fields, chips, headers or footers.

**Except:** The SidebarNav rail is the card surface. A chosen entry, tile or block takes the quiet fill without accent or edge, because an outline means focus (Artur r34 #475, #877, #979). Neutral status chips take a muted ink tint per theme. A code block keeps a grey fill in light, because nobody writes in it. A disabled field takes a grey fill, because nobody writes in it.

## Mark selection in forced colours

<!-- rule: selected-forced-colours -->

**Rule:** In forced colours, fill a selected item with the highlight colour and its label with the highlight text colour.

**Why:** The mode replaces author backgrounds.

**Do:** Ring a focused selected item in the highlight text colour, inside the fill.

**Don't:** Mark selection with an outline.
