# Focus mark: variants from the kit study

[designer] claude-fable-5-2. This is a self-review. No kit code changed. The build starts after the owner answers.

Issues: [#1240](https://github.com/apliteni/apliteni-ui/issues/1240) and [#1235](https://github.com/apliteni/apliteni-ui/issues/1235) point 3.
This is design round 2 for the focus mark. In round 1 the owner picked none of A, B and C and asked for a study of the modern kits.

- [focus.html](focus.html): the prototype. Press Tab in a board named "At rest. Press Tab."
- [study.md](study.md): the 10 kits, with a source link for each fact.
- [screens/](screens/): each variant in light and dark at 1280x800 and 390x844, and one forced-colours picture.

## Kit conflict

Each variant changes the kit rule, because issue 1240 reports the rule itself. The page is `docs/foundations.md`, section "The focus ring". The rule says:

> One indicator: a 1px solid band in the text ink, drawn as a real `outline`, with 2px between it and the control. There is no halo. The offset is left **unpainted**, so what shows in that 2px is whatever surface the control is already standing on.

> **`--ring-scroll` is the indicator a box takes when its own edges are a surface's edges.** It uses the same 2px gap and 1px band, but draws them inward.

> **A focused control draws the band and nothing beside it.** A boxed field keeps its border during visible focus, in the ink of its state, and the band lies flush outside that border with no gap: `outline-offset: 0`. This covers the text field, text area, select, search field, date picker trigger, the trigger of a select Dropdown, Dropdown search field and filter chip. The border and the band then read as one 2px edge, and an invalid field keeps its pink inside it. Every other control keeps the 2px clear gap.

> Controls use native `:focus-visible`, including inputs and invalid fields. An invalid field keeps its error message and its pink border under the band. **Forced colours needs nothing extra**: the band is a real outline, which is what the system repaints, so no consumer carries a transparent stand-in outline. The ring uses no layout space, so an ancestor's overflow boundary can clip its 3px footprint.

`src/tokens/accents.css` says:

> --ring is NOT here: the theme sheet declares it once in the text ink, so an accent does not change the focus ring. #860

There are two ways.

**Way 1: follow the kit.** The 1px ink band stays flush on the field border. Issue 1240 stays open. A 1px band is also below the 2px perimeter of WCAG 2.2 criterion 2.4.13.

**Way 2: change the kit (variant 1, recommended).** The changed text of "The focus ring":

> One indicator: a 2px solid band in the accent, drawn as a real `outline`, with 2px between it and the control. There is no halo. The offset is left **unpainted**, so what shows in that 2px is whatever surface the control is already standing on.

> **`--ring-scroll` is the indicator a box takes when its own edges are a surface's edges.** It uses the same 2px band, and draws it flush inside the edge of the box, with no gap.

> **A focused control draws the band and nothing beside it.** A boxed field keeps its border during visible focus, in the ink of its state, and the band lies on that border: `outline-offset: -1px`. The band covers the border and 1px outside it, so the focused edge is one 2px line in the accent. This covers the text field, text area, select, search field, date picker trigger, the trigger of a select Dropdown, Dropdown search field and filter chip. An invalid field takes `outline-offset: 0`, so its pink border stays inside the band. Every other control keeps the 2px clear gap.

> Controls use native `:focus-visible`, including inputs and invalid fields. An invalid field keeps its error message and its pink border inside the band. **In forced colours a boxed field takes `outline-offset: 0`**, because the system gives the border and the band one colour. The band is a real outline, which is what the system repaints, so no consumer carries a transparent stand-in outline. The ring uses no layout space, so an ancestor's overflow boundary can clip its 4px footprint.

> Two boxes that take the other theme's palette keep the band in the ink of their own ground, because the accent of the page does not reach 3:1 there: the document sheet in `--text`, and a selection bar control in `--inverse-text`.

The comment in `src/tokens/accents.css` becomes:

> --ring is not here: the theme sheet declares it once as var(--accent), so the ring follows the accent.

The link paragraph of the same section says "The band reaches 3px past that room" and "a gap under 11px". The first figure becomes 4px. I do not know how the kit got 11px, so the builder measures the second figure again.

## The variants

Open `focus.html`. Add `#dark` or `#light` to the address to set the theme. Add `+v1`, `+v2` or `+v3` to show one variant, and `+phoenix`, `+ocean` or `+emerald` to set the accent, such as `#dark+v2+ocean`.

| | Variant | The mark | Follows |
| --- | --- | --- | --- |
| 1 | **Accent ring** (recommended) | 2px in the accent. Outside a button with a 2px gap. On the edge of a field. Inside a tab and a row. | Radix Themes, Atlassian, Apple, Linear, Geist, Material 3 |
| 2 | Soft band | The edge takes the accent. A 3px band of the accent at 70% lies flush round the control. | shadcn/ui, the Geist input, the macOS halo |
| 3 | Inside ring | 2px in the accent inside the edge. A filled button takes a 3px inner line. A switch keeps the outside ring. | IBM Carbon, GitHub Primer, the Fluent 2 button |

**Why variant 1 is first:** 6 of the 10 kits ring a button outside with a gap, 8 use 2px and 8 use the accent family ([study.md](study.md), "Shared").

### Criteria

I wrote these criteria from the brief before I made the variants.

1. The mark meets WCAG 2.2 criterion 2.4.13 in light, in dark and in forced colours.
2. A focused field does not show a heavy doubled edge (issue 1240).
3. One rule covers each control (issue 1235 point 3).
4. The mark follows what the studied kits share.
5. An invalid field keeps its pink edge in focus.
6. The change to the kit tokens is small.

### The compare

| Variant | When it is right | What it costs |
| --- | --- | --- |
| 1. Accent ring | The owner wants the lightest mark that meets 2.4.13, and the mark that most kits share. | An invalid focused field shows 3px: 1px pink and 2px accent. The ring outside a button needs 4px of room, not 3px. |
| 2. Soft band | The owner wants the look of the kit with the most use. | It is the heaviest: a 3px band and an accent edge. It breaks "There is no halo". At 70% the band is 3.10:1 at its lowest. |
| 3. Inside ring | The screens clip often, because the ring needs no room outside the control. | It has three special cases. The ring uses 1px of the inner space of a field. An invalid field shows a 3px ring inside its pink edge. |

Why variant 2 lost: it is heavier than the edge that issue 1240 reports. The values that shadcn/ui ships are lighter, but they do not reach 3:1.
Why variant 3 lost: a filled button, a switch and a glyph button each need their own rule, so it fails criterion 3.

### What the owner must know

- **Variant 1 has the same widths and offsets as variant A of round 1 on a button and a field.** The new parts are the ring flush inside a tab and a row, the forced-colours offset, and the study as its evidence. The study did not find a lighter mark that meets 2.4.13 than a solid 2px line at 3:1.
- **Issue #860 changed the ring from the accent to the text ink.** The owner disliked a 2px accent line with a 1px gap and picked the ink ring. Variant 1 goes back to the accent with a 2px gap, and with no gap on a field.
- **Criterion 2.4.13 is level AAA.** Levels A and AA ask only for a visible mark (2.4.7). A mark lighter than each variant is possible below 2.4.13. That is the owner's decision and it is not a variant here.
- **By use, the soft band leads.** `shadcn` has about 14 times the weekly downloads of `@radix-ui/themes`. The count measures a tool, not a preference.

## Token changes

Proposed design-system change: `--ring-scroll-offset: calc(-1 * var(--ring-width))` in each variant. Today the scroll ring stands in by the gap and the width. At 2px that ring is 32 square pixels below the 2.4.13 area.

| Token or rule | Today | 1. Accent ring | 2. Soft band | 3. Inside ring |
| --- | --- | --- | --- | --- |
| `--ring-width` | `1px` | `2px` | `3px` | `2px` |
| `--ring-color` | `var(--text)` | `var(--accent)` | `color-mix(in srgb, var(--accent) 70%, transparent)` | `var(--accent)` |
| `--ring-gap-width` | `2px` | `2px` | `0px` | `2px`, for a switch and a glyph button only |
| `--ring-offset` | `var(--ring-gap-width)` | no change | no change | `calc(-1 * var(--ring-width))` |
| Field offset | `0` | `-1px` | `0` | `-2px` |
| Invalid field | `0` | `0`, pink edge | `0`, pink edge, band of `--pink` at 70% | `-4px`, 3px wide, pink edge |
| Edge in focus | state ink | state ink | `var(--accent)` | state ink |
| Filled button | as a button | as a button | as a button | `3px solid currentColor` at `-5px` |
| Forced colours, field | `0` | `0` | `0` | `-3px` |

Proposed design-system change: the field offset of variant 1 has no token. Add `--ring-field-offset: -1px`, or write the value in `src/styles/input.css`.

In each variant the document sheet (`.ui-card__page`) and the selection bar control keep their ink ring at the new width. The accent is 2.15:1 to 2.95:1 on those two grounds.

## Contrast

Calculated from the token values, for the 4 accents in both themes.

| Pair | Lowest in light | Lowest in dark |
| --- | --- | --- |
| Solid accent ring on each ground and on the field edge | 4.26:1 | 4.36:1 |
| Accent ring on a checked row | 5.91:1 | 6.16:1 |
| Band of the accent at 70% on each ground (variant 2) | 3.12:1 | 3.10:1 |
| Band of the pink at 70% (variant 2, invalid) | 3.30:1 | 3.35:1 |
| White inner line on the filled button (variant 3, default accent) | 7.34:1 | 5.70:1 |
| Pink edge beside the accent ring | 1.12:1 | 1.11:1 |

The last row is a cost. The pink edge and the accent ring of an invalid focused field read as one edge. The error message and the pink at rest still mark the error.

## Acceptance criteria for variant 1

1. At `:root`, `--ring-width` is `2px`, `--ring-color` is `var(--accent)` and `--ring-gap-width` is `2px`.
2. `--ring-scroll-offset` is `calc(-1 * var(--ring-width))`.
3. With keyboard focus, a button, a link, a switch track, a glyph button and a `.ui-focusable` part have a computed `outline` of 2px solid in the accent and an `outline-offset` of 2px.
4. With focus, each boxed field of the rule has an `outline-offset` of -1px and keeps the border colour of its state. The focused edge is 2px wide.
5. With focus, an invalid field has an `outline-offset` of 0 and a border in `--pink`.
6. With focus, a tab, a table row and each part that takes `--ring-scroll` have an `outline-offset` of -2px.
7. The ring takes the accent in each of the 8 theme and accent cells. Its contrast is 3:1 or more on each ground and on `--field-edge`.
8. The ring of `.ui-card__page` is 2px in `--text`. The ring of `.ui-selection-bar__control` is 2px in `--inverse-text`.
9. In forced colours the outline is 2px in a system colour, and a boxed field has an `outline-offset` of 0.
10. In forced colours a part that takes `--ring-scroll` and has its own border shows the full 2px ring inside that border.
11. Focus changes no size and no position. The bounding box of each control is the same before focus and in focus.
12. A click on a button with a pointer shows no ring. The Tab key shows it.
13. The input sizes `.ui-input--sm`, `.ui-input--md` and `.ui-input--lg` show the same mark. This includes the small pill input in a floating row.
14. No overflow edge cuts the ring of a focused control. The footprint of the ring is 4px outside a button.
15. Hover, pressed, selected and checked paint does not change.
16. `docs/foundations.md` and the comment in `src/tokens/accents.css` hold the changed text of way 2.
17. `make check` passes. The ring gates and `node --test stories/accent-contrast.test.js` pass with the new values. `stories/field-focus.test.js` states the new field rule and passes. The pull request reports its browser measurement.

Notes for the builder:

- `--ring` and `--ring-scroll` are computed at `:root`. A scope that sets `--ring-color` or `--ring-width` declares both again.
- These places compute from the ring tokens: `card.css` (scroll padding), `chart.css`, the clip paths of `table.css`, the range mask of `input.css`, `coachmark.css`, and each forced-colours scope that declares `--ring` again.
- `src/styles/button-glyph.test.js` and `src/styles/button-ghost-danger.test.js` contain a 1px ring as a fixed value.
- With the phoenix accent in light, the ring `#a8370c` is near the error pink `#a92d59`.
- A menu item keeps its ring. The studied kits mark a menu item with a fill. That change is outside this round.

## Checks

- Real keyboard focus gives the same computed outline as each "Focused" picture: 3 variants, 11 controls, 33 of 33 the same.
- `check_sizes.py` at 390x844, 844x390, 820x1180, 1280x800 and 1920x1080: no horizontal overflow. It flags the hidden legend of the filter bar, the closed menu of the chip, and the icon and the clear button inside the search field. Those are kit behaviour.
- axe-core 4.14.1 on the page in light and in dark: 0 violations.
- Forced colours, emulated in Chromium: each mark shows, as [screens/all-forced-colours-1280.png](screens/all-forced-colours-1280.png) shows. The first try showed a fault. A ring that lies on the field edge adds only 1px there. Variant 1 and variant 3 have a forced-colours offset for this.
- Slop detector on the prototype and the two text files: one warning. It names the kit rule `.ui-hero__title .grad` in the kit stylesheet that the page holds. The page has no such element.

Not checked: Firefox, Safari and a real Windows contrast theme. The screenshots show the default accent only. The contrast figures cover the 4 accents.

## Kit rules

- Focus ring, each control: "The focus ring", `docs/foundations.md`. Each variant changes it. See "Kit conflict".
- Selection is a fill, not an edge: "An outline means focus; selection is a background highlight", `docs/foundations.md`. No variant changes it.
- Accent tokens: `src/tokens/accents.css`. The ring follows the accent in each variant.
- The prototype is a file in `design/`. It is not a kit showcase, so the showcase CSS rule of `AGENTS.md` ("Changes") does not apply to it. Its own CSS holds layout and the variant rules only.
