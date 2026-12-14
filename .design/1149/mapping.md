# Issue 1149: type scale for forms and rich text, 2 variants

This folder is a design proposal. It changes no kit code, and its branch never merges.

- Audience: a person who reads or changes product settings, and a person who reads a long text in an app.
- Action: find a setting and its value at a glance, and scan a text by its headings.
- Medium and viewport: an app screen at 390 px and 1440 px, in the light theme and the dark theme.
- Content: fabricated demo data for a product named Harbor Desk.
- Constraint: use the tokens of the kit. Add no token.

## Open the prototype

Open `index.html` from a checkout of this branch. It reads `src/index.css` and `react/src/KeyValueList.css` from the checkout.
If your browser blocks local stylesheets, serve the repository root and open `/.design/1149/index.html`.
The controls choose the variant and the theme. "Today" shows the kit with no change.
The address keeps the choice, for example `index.html?variant=b&theme=dark`. Add `&shot=1` to hide the controls.

## Pictures

| Variant | 390 px | 1440 px |
| --- | --- | --- |
| A, weight ladder | `a-390-light.png`, `a-390-dark.png` | `a-1440-light.png`, `a-1440-dark.png` |
| B, size ladder | `b-390-light.png`, `b-390-dark.png` | `b-1440-light.png`, `b-1440-dark.png` |
| A beside B | | `compare-1440-light.png`, `compare-1440-dark.png` |
| The kit today | `today-390-light.png` | `today-1440-light.png` |

Each picture shows settings, a boxed card, card sections, drawer groups, three field states and rich text. The wide table scrolls within its box.

## What is wrong today

- The title of a settings group is 19 px regular. The labels under it are 15 px medium, so the title is lighter than its labels.
- The help text of a row is 15 px regular, the same as the value beside it.
- Field labels stay regular, as the owner decided in issue 987 (#1016). Row labels and legends stay medium.
- The help text and the error of a field stand 7 px under the field, and the error glyph has a 6 px gap. The spacing scale has no such steps.
- The kit has no styles for rich text. A heading has only its face. A list has no marker and no indent. A table in a text has no style.

## Choice criteria

These were written before the variants.

1. Rank at a glance. Each part differs from its neighbour by one clear step, and no part is heavier than its title.
2. One scale. A part with the same role takes the same rank in a form and in a text.
3. Tokens of the kit only. Count the kit rules that change.
4. Body ink for all words, and sentence case.
5. The scale holds at 390 px.

## The same in both variants

| Part | Rank | Size and line | Weight | Spacing step | Change from the kit today |
| --- | --- | --- | --- | --- | --- |
| Field label | body | 15 / 24 | normal | `--space-1` above the field and above its help text | None. The regular weight keeps the owner decision in issue 987 (#1016). |
| Help text | caption | 13 / 20 | normal | `--space-1` under the label or the field | The row help goes from 15 px to 13 px. The gaps of 3 px and 7 px become `--space-1`. The line goes from `--line-detail` to `--line-compact`. |
| Error | caption, in `--pink` | 13 / 20 | normal | `--space-1` above, `--space-2` after the glyph | The gaps of 7 px and 6 px become scale steps. The glyph stays on the first line of a long error. |
| Value | body | 15 / 24 | normal | `--space-5` between label and value | None. |
| Paragraph | body | 15 / 24 | normal | a column of `--prose-body` | New. |
| Table head | label | 13 / 20 | medium | a line under it | New. The values of the kit table head. |

List markers have body ink. The first level has a disc, the second level has an en dash, and a numbered list has numbers.
A heading stands `--space-2` above its block. The space above it is `--space-8` for h2, `--space-6` for h3 and `--space-5` for h4.
A heading directly under a heading stands `--space-4` under it.
The proposed class for rich text is `.ui-prose`.

## Variant A, weight ladder

The h1 uses 29 px. The other sizes are 19, 15 and 13. All titles use the text face. Weight gives the rank. The spacing is compact.

| Part | Rank | Size and line | Weight and face | Spacing step |
| --- | --- | --- | --- | --- |
| Boxed card title | card-title | 19 / 24 | semibold, text face | `--space-2` below |
| Card section title | card-title | 19 / 24 | semibold, text face | `--space-2` below, `--space-6` between sections |
| Drawer group title | card-title | 19 / 24 | semibold, text face | `--space-2` to its line and below, `--space-8` between groups |
| Rich text h1 | page-title | 29 / 36 | bold, text face | `--space-5` below |
| Row label and legend | body | 15 / 24 | medium | `--space-1` to help text |
| Form section title | card-title | 19 / 24 | semibold, text face | `--space-2` to its line, `--space-3` to the first row, `--space-8` between sections |
| Field label | body | 15 / 24 | normal | `--space-1` above the field and above its help text |
| Help text | caption | 13 / 20 | normal | `--space-1` under the label or the field |
| Value | body | 15 / 24 | normal | row padding `--space-3`, `--space-5` between label and value |
| Error | caption, in `--pink` | 13 / 20 | normal | `--space-1` above, `--space-2` after the glyph |
| Rich text h2 | card-title | 19 / 24 | semibold, text face | `--space-8` above, `--space-2` below |
| Rich text h3 | body | 15 / 24 | semibold, text face | `--space-6` above, `--space-2` below |
| Rich text h4 | label | 13 / 20 | medium, text face | `--space-5` above, `--space-2` below |
| Paragraph | body | 15 / 24 | normal | `--space-3` between blocks |
| List | body | 15 / 24 | normal | `--space-6` indent, `--space-1` between items |
| Nested list | body | 15 / 24 | normal | `--space-6` indent, `--space-1` above |
| Table head | label | 13 / 20 | medium | `--space-2` above its line, `--space-3` between columns |
| Table cell | caption | 13 / 20 | normal | `--space-2` above and below, `--space-3` between columns |

## Variant B, size ladder

The h1 uses 29 px. The other sizes are 23, 19, 15 and 13. Each heading uses the display face, as the kit sets for a heading element. Size gives the rank. The spacing is open.

| Part | Rank | Size and line | Weight and face | Spacing step |
| --- | --- | --- | --- | --- |
| Boxed card title | section title | 23 / 28 | semibold, display face | `--space-2` below |
| Card section title | section title | 23 / 28 | semibold, display face | `--space-2` below, `--space-6` between sections |
| Drawer group title | section title | 23 / 28 | semibold, display face | `--space-2` to its line and below, `--space-8` between groups |
| Rich text h1 | page-title | 29 / 36 | bold, display face | `--space-5` below |
| Row label and legend | body | 15 / 24 | medium | `--space-1` to help text |
| Form section title | section title | 23 / 28 | semibold, display face | `--space-2` to its line, `--space-3` to the first row, `--space-8` between sections |
| Field label | body | 15 / 24 | normal | `--space-1` above the field and above its help text |
| Help text | caption | 13 / 20 | normal | `--space-1` under the label or the field |
| Value | body | 15 / 24 | normal | row padding `--space-4`, `--space-5` between label and value |
| Error | caption, in `--pink` | 13 / 20 | normal | `--space-1` above, `--space-2` after the glyph |
| Rich text h2 | section title | 23 / 28 | semibold, display face | `--space-8` above, `--space-2` below |
| Rich text h3 | card-title | 19 / 24 | semibold, display face | `--space-6` above, `--space-2` below |
| Rich text h4 | body | 15 / 24 | semibold, display face | `--space-5` above, `--space-2` below |
| Paragraph | body | 15 / 24 | normal | `--space-4` between blocks |
| List | body | 15 / 24 | normal | `--space-6` indent, `--space-2` between items |
| Nested list | body | 15 / 24 | normal | `--space-6` indent, `--space-2` above |
| Table head | label | 13 / 20 | medium | `--space-3` above its line, `--space-4` between columns |
| Table cell | body | 15 / 24 | normal | `--space-3` above and below, `--space-4` between columns |

"Section title" is the look of `.ui-section-title`: 23 / 28 semibold in the display face. The kit has these values but gives them no rank note.

## The choice

| Variant | When it is right | What it costs |
| --- | --- | --- |
| A, weight ladder | Dense tools, and text that has at most 2 heading levels. | An h3 looks like a bold word at the start of a line. An h4 is smaller than the text under it. Headings in a text need an exception to the display face. The row padding changes for every row list with lines. |
| B, size ladder | Settings pages and long texts with 3 heading levels. | Group and boxed card titles all become 23 px. The 23 px title is near the 29 px page title. |

**Recommended: B.** Each level is one size step, so the rank is clear without a comparison of weights (criterion 1).
A form section and a rich text h2 take one look that the kit already has (criteria 2 and 3).
No heading is smaller than its text, and each title context uses the same scale.
A lost on criterion 1 in rich text. Its h3 and h4 do not read as headings at 390 px.

## Kit rules that a variant changes

Each variant changes the kit, because the issue asks for a revision. The owner decides these in the design round.

- Both variants preserve regular field labels from issue 987 (#1016). Row labels and legends remain medium.
- Both variants reduce row help from body text at 15 px to the caption rank.
- Both A and B reverse "one quiet group title" from issue 987. Flat groups, card sections and drawer groups become semibold.
- Variant A changes the card-title weight from regular to semibold, including boxed cards.
- Variant B changes card titles from 19 px to 23 px. This changes "Rank card titles" on the Labels and titles page.
- Variant B reverses the text-face rule for a card title in docs/foundations.md:135 (`The element decides, never the size.`). Card titles and drawer group titles use the display face.
- Variant A uses the text face for rich-text headings. This reverses the heading-element display-face rule in the same foundations section.

## Tokens

No variant adds a token. The error glyph offset is half of `--space-1`, or 2 px at the default scale. Each value in the prototype is a token of `src/tokens/tokens.css`.

Proposed design-system change: give `.ui-section-title` the rank note `section-title` (variant B). The values exist, so this adds a rank name and no token.
Proposed design-system change: add the rich text styles as `.ui-prose`, with the en dash as the marker of a nested list.

## Facts found on the way

- stories/foundations/Typography.stories.tsx:55 (`weight={600}`) shows the card title at 19 px in weight 600. The kit sets weight 400 (`src/styles/card.css`, rank `card-title`).
- src/styles/input.css:19-20 (`margin-top: 7px`) uses 7 px and 6 px, which are not steps of the spacing scale.

## Limits

- This is a self-review. No other reviewer saw the pictures.
- The pictures come from headless Chromium at 1x scale. No other browser was checked.
- A capture has no scrollbar gutter, so each picture is exactly 390 px or 1440 px wide.
- The previous pass measured text contrast is 6.55:1 in the light theme and 6.13:1 in the dark theme. Both are the error text.
- The page does not scroll sideways at 390 px. The mapping table of the prototype scrolls inside its own box.
- Hover and pressed states have no picture, because no variant changes the type in them.
- The Edit link is 32 px high in the kit. That target size is outside this task.
- The slop detector found no error in `index.html` or in this page. It could not read the remote font stylesheet.
- Axe found no WCAG A or AA violations in either variant or theme at 390 px during this fix pass.

## Fix-pass checks

The card title, card section title and drawer group title use each variant’s scale.
Field labels measure 400 in both variants. The phone table measures 558 px inside a 358 px scroll box.
The variant and theme controls update the page. Horizontal table scrolling works in both variants and themes.
The mapping passed the slop check. Source and rendered-DOM scans found no copy errors but could not read all linked stylesheets.
The font-page count gate fails because this design branch adds an eighteenth font-loading page to the kit’s count of seventeen.
No kit gate was changed for this design-only branch.
