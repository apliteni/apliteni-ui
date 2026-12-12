# Global search decisions

[designer] gpt-6-astra

These prototypes support two separate owner decisions. They do not change the shipped component.
The carrier branch is `design-979-global-search`. It must not merge.
The source is commit `853036580e39b69a72b93d75fc4005991a86877b` on `integration/apliteni-ui-809+1`.

## Decision 1: filter layout

| File | Difference |
| --- | --- |
| `variant-a.html` | Kind tiles sit above the grouped rows, so every kind stays visible while the reader searches. |
| `variant-b.html` | Kind tiles sit beside the grouped rows on wide screens and above them on phones. |
| `variant-c.html` | A quiet dropdown holds the kinds above the grouped rows and leaves more space for long kind names. |

All three use the existing roomy CommandPalette, its square glyph tiles and its group headings.
The reading order is search, kind filter, then results.
The audience is a person finding a named record in a business application.
The result opens a fabricated record page in the prototype. All names and records are fabricated.

| State ID | Title |
| --- | --- |
| `closed` | Search closed |
| `search-open` | Search open |
| `results` | Matching records |
| `filtered` | Documents only |
| `no-results` | No matching records |
| `hover-row` | Second row active under the pointer |
| `focus-filter` | Kind filter with keyboard focus |
| `selected` | First result selected |
| `pressed` | Active result before opening |
| `opened-record` | Record opened |

Each file reads its hash at load and on change. All variants use these state IDs.
The `filter-open` state also opens variant C's dropdown.
Hover, selection and press use the existing palette active-row paint. They have no separate invented paint.
Typing, kind filtering, row opening, arrow navigation, Escape and the Tab trap work locally.
Changing a kind preserves the query. A no-match result keeps both controls available.
The examples have no network requests, loading state, server error or saved history.
The prototype filters a small local list. Production query ranking remains the existing kit contract.
The files use no localStorage. Each file embeds its CSS, JavaScript, glyphs and fonts.
Set `html[data-theme]` to `light` or `dark` in the review frame. No theme switch appears in the prototype.

## Decision 2: glyph shape

`glyph-shape.html` compares the same document row with a square tile and a round disc.
At phone widths, the comparison stacks. The `selected`, `hover-row` and `pressed` states highlight both rows.
This file alone contains a proposed shape override. It changes no colour, glyph, size, spacing or motion.
It uses no Avatar and adds no token.

Proposed addition to **The command palette**, `guidelines/command-palette.md`, under **Record-kind glyphs**:

**Rule:** Put a record-kind glyph in a round neutral tile, and name its kind in the group heading.

**Why:** The glyph helps readers distinguish kinds without adding another label to every row.

**Except:** A record-kind disc names a thing. It does not report status.

Proposed addition to **Iconography**, `guidelines/iconography.md`, under **State and action**, in **Except**:

A neutral disc behind a record-kind glyph names a thing, not a status.

The `docs/components.md` entry is **Find and run anything with ⌘K**, which links to **Command palette** in `docs/components/actions.md`.
Proposed addition to that component section:

A record result can show its kind with a glyph in a round neutral tile. The group heading names the kind.

The proposed CSS changes only the existing roomy glyph tile's radius from `--radius-sm` to `--radius-pill`.
Those tokens resolve to 9px and 999px. The tile remains 30px square, with a 16px glyph and the existing surface and border.
The owner must approve this kit change separately from the filter layout.

## Kit rules

All variants follow these rules:

- Results: **Named things**, **Product-owned groups**, The command palette.
- Keyboard: **Six keyboard keys** and **Focus and announcements**, The command palette.
- No matches: **Explain what is missing and show the next step**, Empty states.
- Glyphs: **Preserve glyph paths**, Iconography. The prototypes use the kit's `folder`, `doc`, `user`, `search` and `x` glyphs unchanged.
- Colours: existing kit tokens, default Nebula accent, both themes.
- Filters A and B: **Match controls to panels** and **Choose the form of a choice**, Component choice.
- Filter C: **Choose the form of a choice**, Component choice, and the existing quiet Dropdown.
- Phone layout: **Choose the form of a choice** allows wrapped tiles. The captured pattern's scrolling strip is not copied.

The supplied global-search pattern contributes layout and behaviour only.
Its rotating placeholder, timing values, fading filter edge and loading pulse are outside this change.
The kit's stylesheet owns paint, type and motion. Local CSS places existing parts and sizes the scroll region.
A local document rule removes the reserved scrollbar gutter so the viewport-wide palette is not clipped on phones.
IBM Plex Sans and Poppins are embedded from existing font assets. No font service is called.

## Verification

The design review used the Design skill's App screens page.
The initial render exposed a missing document glyph and a clipped phone edge. Both were corrected.
The no-match audit exposed an ARIA listbox error. The message now sits outside the empty listbox.

- Layout: 504 state, theme and width measurements passed without sideways page scroll or a panel outside the viewport.
- Widths: 320, 390, 820, 1280, 1440, 1920 and 2560px. Both themes used the default Nebula accent.
- Browser actions: filtering preserves the query. Arrows select a row. Enter opens it. Closing returns focus. Tab stays inside.
- Dropdown: arrow navigation and Enter change the kind. Escape closes the dropdown before it closes the palette.
- Axe: six initial theme views and nine filtered, no-match and focus views passed the WCAG A and AA audit.
- Visual review: phone and desktop captures checked both themes, the three layouts and the glyph comparison.
- AI slop review: no actionable visual or copy findings remain.
- The CLI retained seven label warnings for “Search records” and “All kinds”. Both labels state scope and remain short.
- Each standalone file is under 5 MiB. All fonts, glyphs, styles and scripts are inline.
- `stories/story-css.test.js`: 26 tests passed. This gate covers stories, not these design files.
- `stories/accent-contrast.test.js`: 20 tests passed. No colour token changed.

`react/src/story-css.test.ts`: 37 tests passed. This gate covers stories, not these design files.
The coordinator stopped `make check` after the kit suite passed: 2,133 passed, 14 skipped and zero failed.
The React suite was still running. Storybook and the site build had not started.
The coordinator waived the remaining full check because this design-only carrier branch never merges.
The kit suite reported speed warnings. The targeted checks above remain passed.
Gitleaks found no secrets in the four prototypes and notes.
The audit does not prove screen-reader behaviour, mobile browser behaviour or production integration.
The previews do not implement new-tab record navigation. No real record destination exists.
