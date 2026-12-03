# Colour and theming

## Semantic tokens

**Rule:** Add and use a semantic colour token before writing a literal.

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

**Except:** Only Nebula gives the two tokens different values. A dark accent-form Segmented pill adds an `--accent` edge to its `--accent-strong` ground (#832).

<!-- rule: accent-strong -->

## Limit selection accents

<!-- rule: selection-accent -->

**Rule:** Give selected navigation one accent signal: an accent-form Segmented pill's fill or an underline tab's bar.

**Why:** A tinted count beside the bar is a number, not a second state.

**Do:** The bar and a tinted count on the selected tab.

**Don't:** An accent fill on the period under the selected tab.

**Except:** NavTabs pills keep accent ink on soft fill, as fill alone is too faint (#429). A Segmented pill's edge belongs to its fill.

## Draw Segmented controls in the neutral form

<!-- rule: neutral-selection -->

**Rule:** Draw a Segmented control in the neutral form unless the screen needs the accent form.

**Why:** An accent fill competes with the page's main button.

**Do:** Switch chart and table, or filter a ledger, in the neutral form.

**Don't:** Give a view switch, a filter or a setting the accent fill.

## Keep text off grey fills

<!-- rule: text-surface -->

**Rule:** Keep text on page or card surfaces, never grey fills.

**Why:** Grey reading areas appear disabled.

**Do:** Give inputs edges. Keep grey fills for states with no text, such as disabled tracks and dividers.

**Don't:** Put text on grey fields, chips, headers or footers.

**Except:** The SidebarNav rail is the card surface. A current or chosen list or menu entry takes a quiet fill one rung off its ground, without accent or edge, because an outline means focus (Artur r34 #475, #877). Neutral status chips take a muted ink tint per theme. A code block keeps a grey fill in light, because nobody writes in it.

## Mark selection in forced colours

<!-- rule: selected-forced-colours -->

**Rule:** In forced colours, fill a selected item with the highlight colour and its label with the highlight text colour.

**Why:** The mode replaces author backgrounds.

**Do:** Ring a focused selected item in the page text colour.

**Don't:** Mark selection with an outline.
