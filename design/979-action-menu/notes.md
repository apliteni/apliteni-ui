# Grouped action menu variants

[designer] gpt-6-astra prepared these prototypes for issue 979.
The carrier branch is `design-979-action-menu`. It must not merge.
The source revision is `85303658`.

## Current support

The brief says rows cannot show glyphs. The current code already supports them.
`DropdownItem.icon` and `RowContent` in `react/src/dropdown-rows.tsx` supply the leading glyph.
`Dropdown` in `react/src/Dropdown.tsx` renders those rows inside named sections.
These variants compare composition. They require no new component, token, glyph, or kit rule.

## Variants

| File | Difference |
| --- | --- |
| `variant-a.html` | Two named groups separate money actions from bills. |
| `variant-b.html` | A separator divides the same two groups without visible group labels. |
| `variant-c.html` | Three named groups divide actions into Send, Receive, and Bills. |

A keeps two clear categories. B follows the pattern's compact grouping.
C makes direction explicit, but its additional heading can require panel scrolling.
All variants keep the same action order and leading glyphs.

## States

Each prototype reads its hash at load and on `hashchange`.

| State ID | Title |
| --- | --- |
| `closed` | Closed menu |
| `menu-open` | Open menu |
| `focus-row` | Focused Send row |
| `disabled-row` | Send unavailable |
| `long-label` | Long bill label |

Without a recognised hash, the menu starts closed.
Set `html[data-theme]` to `light` or `dark` in the review frame.
There is no theme switch, external resource, or local storage access.
Hover and pressed states use the kit's native pointer styles.
Actions close the menu. They perform no payment, upload, or navigation.
This is a menu composition prototype, not an implementation of those flows.

## Kit rules

All three variants follow these rules.

| Part | Page | Rule |
| --- | --- | --- |
| Named groups in A and C | Dropdown | Set group labels apart |
| Trigger and action labels | Button labels | Keep the words |
| Row glyphs | Button labels | Let the glyph repeat the verb |
| Glyph paths | Iconography | Preserve glyph paths |
| Panel position | Component choice | Open a panel at its control |
| Keyboard focus | The full state set | Focus rings |
| Theme colours | Colour and theming | Semantic tokens |
| Default state | The page | Leave pages closed |

B uses the existing separator class. Its accessible group names remain available to assistive technology.
The only added layout rule places the specimen in a full-height frame with existing spacing.
The CSS is inlined from `src/index.css` and its imports without changes to declarations.
IBM Plex Sans Latin weights 400, 600, and 700 are embedded from Fontsource font files.
All glyphs come from `src/assets/icons.js` without path changes.
The sketch supplies grouping and behaviour only.

## Review

The design review used the Design skill's App screens page.
This isolated component has no page heading, data table, or action flow.
Action rows have no selected state because they do not choose a value.
The kit retains its existing muted group labels and disabled ink.
No accepted contrast ledger was changed.

The slop detector reported no errors or medium findings.
Its label warning remains because “Move” alone does not name this menu's purpose.
Its gradient and blur warnings refer to unused selectors in the embedded kit stylesheet.
No gradient text or blurred surface appears in these prototypes.

## Verification

The Orca browser checked 180 combinations without sideways scroll or panels outside the viewport.
Widths were 390, 820, 1280, 1440, 1920, and 2560 CSS pixels.
Each width covered both themes and all five states.
Each file is below 0.4 MiB, including its CSS, glyphs, fonts, and scripts.
The embedded fonts include their SIL Open Font License.

`stories/story-css.test.js` passed all 26 tests.
`react/src/story-css.test.ts` passed all 37 tests.
These gates check stories, not these standalone prototypes.
The prototype review checked its added layout declaration separately.

The `focus-row` state places focus on Send.
The browser shows its focus ring after keyboard input, according to its native focus policy.
Variant C retains the kit's panel height and internal scrolling.
The Bill action remains available by scrolling or pressing End.

All three variants passed keyboard opening, arrow navigation, End, Escape, action selection, and disabled-row skipping.
Keyboard screenshots confirm the visible focus ring and access to the last row.
Pointer screenshots confirm the existing row hover fill.
The prototype has no persistence or backend behaviour to verify.

The kit suite passed 2133 tests, with 14 skipped and no failures.
Its 138.26-second duration exceeded the existing 20-second warning budget.
The prototype files passed the Gitleaks working-tree scan.

The full `make check` was started with `jq` installed.
At handoff, its React suite had not returned a result.
Storybook and site build results therefore remain pending.
This report does not claim that the full check passed.
The local log is `/tmp/designer-979-apliteni-ui-4/make-check.log`.
The design branch contains no component implementation changes.
