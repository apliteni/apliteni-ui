# Variants round for the taste points of issues 1235 and 1240

[designer] claude-fable-5-2. This is a self-review. No kit code changed. The builds start after the owner answers.

Issues: [#1235](https://github.com/apliteni/apliteni-ui/issues/1235) points 3, 10, 12, 15 and 18, and [#1240](https://github.com/apliteni/apliteni-ui/issues/1240).

## The brief

- **Audience:** the owner, who picks one variant for each point. Then a builder, who builds from the acceptance criteria.
- **Action:** open each file, try each variant, and pick one.
- **Medium:** one HTML file for each point. Each file holds the kit stylesheet and the kit fonts, and needs no network.
- **Viewport:** 1280x800 and 390x844, in light and in dark.
- **Content:** invented people, documents and tasks. No product case and no real data.
- **Constraints:** kit classes and kit tokens only. The paint that a variant adds is named in its criteria as work for the kit.

## How to open a file

Open a file in a browser. Add `#dark` or `#light` to the address to set the theme.
The variants stand side by side at 1280px and one below the other at 390px.
In `4-board-columns.html` the variants stand one below the other at each size, because each board needs the full width.
`1-focus.html` also takes an accent: `#light+phoenix`, `#dark+ocean` or `#dark+emerald`.

| Point | File | Recommended | Reason in one line |
| --- | --- | --- | --- |
| 1. Focus rule | [1-focus.html](1-focus.html) | A. One accent mark | One 2px line in one colour on each control, and a field shows no second line. |
| 2. Notifications | [2-notifications.html](2-notifications.html) | A. Read state | The guideline "Mark read on open" already describes it, and a row stays available after the reader opens it. |
| 3. Selection bar | [3-selection-bar.html](3-selection-bar.html) | A. Floating surface in both themes | One paint for each bar that floats, so the two toolbars match in each theme. |
| 4. Board columns | [4-board-columns.html](4-board-columns.html) | A. Filled lane | An empty column shows its full area with no line and no placeholder text. |
| 5. Task card | [5-task-card.html](5-task-card.html) | A. Avatar at the end | The label and the avatar get opposite ends of one row, so they cannot touch. |

## Kit conflicts

Each conflict needs the owner's answer before its build starts.

### Kit conflict 1: the focus ring

All three variants of point 1 change two rules of `docs/foundations.md`. Variant A and variant C also change a third.

Rule 1, "The focus ring":

> One indicator: a 1px solid band in the text ink, drawn as a real `outline`, with 2px between it and the control. There is no halo.

Rule 2, the boxed field:

> A boxed field keeps its border during visible focus, in the ink of its state, and the band lies flush outside that border with no gap: `outline-offset: 0`. […] The border and the band then read as one 2px edge, and an invalid field keeps its pink inside it.

Rule 3, in `src/tokens/accents.css`:

> --ring is NOT here: the theme sheet declares it once in the text ink, so an accent does not change the focus ring. #860

Why the rules cannot stay: a 1px band changes less area than WCAG 2.2 criterion 2.4.13 asks for, which is a 2px perimeter.
Issue 1240 also reports that the border and the flush band of rule 2 read as one heavy doubled edge.

- **Way 1, the smallest change (variant B).** Rule 1 says 2px. Rule 2 puts the band on the border. Rule 3 stays, and the ink stays.
- **Way 2, the recommended change (variant A).** Rule 1 and rule 2 change as in way 1. Rule 3 goes, and the band takes the accent.

The changed text for variant A:

> One indicator: a 2px solid band in the accent, drawn as a real `outline`, with 2px between it and the control. There is no halo.

> A boxed field takes the band on its border during visible focus: `outline-offset: -1px`. The band covers the border, so the field shows one 2px line. An invalid field keeps its pink border, and the band lies flush outside it: `outline-offset: 0`.

Proposed design-system change: `--ring-width` from `1px` to `2px`, because a 1px band does not meet criterion 2.4.13.
Proposed design-system change: `--ring-color` from `var(--text)` to `var(--accent)` for variant A, so the focus mark differs from a dark field edge.

### Kit conflict 2: the notifications model

**Model A** breaks "Text ink" in `docs/foundations.md`, because issue 1235 asks for muted read items:

> Words use `--text`, or the full-strength foreground of their surface, at every size. Do not show hierarchy by fading descriptions, labels, captions, timestamps, counts, code comments or enabled actions with `--muted`, `--dim` or opacity.

- **Way 1, keep the rule.** A read row keeps the full ink. It differs from an unread row by its regular weight and by the missing dot.
- **Way 2, change the rule (the prototype).** Add this sentence to "Text ink": "A read row of the notification panel is the named exception. It takes `--muted`."

Model A also changes one sentence of `docs/components/overlays.md`, because the Archive button goes:

> Each row holds the person's name, the object words, the time and an Archive button.

**Model B** replaces the rule "Mark read on open" of the Notifications guideline:

> **Rule:** Mark a notification read when the reader opens it, and let a toast undo Mark all read.

The changed text for model B:

> **Rule:** Remove a notification from the bell when the reader archives it, and let a toast undo the archive.

In model B the panel shows no dot, so this rule of `docs/foundations.md` no longer applies to the panel: "A new item takes an 8px accent dot after its word."

### Kit conflict 3: the selection bar

Both variants of point 3 break the rule "Paint the bar in the other theme" of the Selection bar guideline:

> **Rule:** Show a selection bar dark on a light page and light on a dark page. **Why:** The bar floats over the rows, and in their colours it reads as one more row.

They also change this sentence of "The inverse surface" in `docs/foundations.md`: "The selection bar uses them."

- **Way 1, keep the rule.** The bar stays white on a dark page. This does not do what issue 1235 point 12 asks.
- **Way 2, change the rule in both themes (variant A).** The bar takes the floating surface of its theme. No part of the kit then uses the `--inverse-*` tokens.
- **Way 3, change the rule in dark only (variant B).** Light keeps the dark bar. The guideline gets an exception for the dark theme.

The changed text for variant A:

> **Rule:** Show a selection bar on the floating surface of its theme, with its edge and its shadow. **Why:** The bar floats over the rows, and the edge and the shadow lift it off them.

No new token: the bar takes the tokens of the page and zoom toolbar.

## Point 1: the focus and outline rule

Before, from the current Storybook: [input, dark](before/1-focus-input-dark-1280.png), [input, light](before/1-focus-input-light-1280.png), [small search field in a floating row](before/1-focus-search-small-dark-1280.png), [a section that a link opens](before/1-focus-section-dark-1280.png).

Screens: [dark 1280](screens/1-focus-dark-1280x800.png), [light 1280](screens/1-focus-light-1280x800.png), [dark 390](screens/1-focus-dark-390x844.png), [light 390](screens/1-focus-light-390x844.png), [phoenix, light](screens/1-focus-light-phoenix-1280x800.png), [phoenix, dark](screens/1-focus-dark-phoenix-1280x800.png), [forced colours, dark](screens/forced-1-focus-dark.png), [forced colours, light](screens/forced-1-focus-light.png).

The file shows 15 controls at rest and with focus. The column at rest is live: press Tab or click.

**Recommended: A. One accent mark.** One 2px line in one colour on each control, and a field shows no second line.

| | A. One accent mark | B. One ink mark | C. Accent field, ink ring |
| --- | --- | --- | --- |
| Colour of the mark | `--accent` | `--text` | `--accent` on a boxed field, `--text` on each other control |
| Boxed field | 2px on the border | 2px on the border | 2px on the border |
| Other controls | 2px ring, 2px gap | 2px ring, 2px gap | 2px ring, 2px gap |
| Rules that change | 1, 2 and 3 | 1 and 2 | 1, 2 and 3 |
| Lowest contrast of the mark | 4.26:1 | 10.50:1 | 4.26:1 |

Shared by the three variants:

- The mark is 2px on each control.
- A boxed field takes the mark on its own border, so it shows one line.
- A field with an error keeps its pink border, and the mark goes outside the border.
- A section that a script focuses draws no box. Its heading takes the ring.

Why B lost: a focused field still shows a heavy dark line, which is the look that issue 1240 reports.
Why C lost: it has two mark colours, so the reader must learn two signs for one state.

Rejected before the round:

- A ring with a gap round a field. The owner found the hidden edge and the ring 2px off it noisy (#877).
- A halo. The kit rule says "There is no halo".
- An underline, a grey mark, and a different mark for the pointer and for the keyboard.

Risk of variant A: with the phoenix accent in light, the mark `#a8370c` is close to the error pink `#a92d59`.
An error always has its icon and its message, so colour is not its only sign.

Contrast of the mark, computed from the token files. The lowest figure in each row is in the column of the rest field edge.

| Theme | Mark | Page | Card | Floating panel | `--surface-2` | Rest field edge | Pink error edge |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Dark | purple | 6.55 | 5.53 | 4.96 | 6.13 | 4.36 | 1.11 |
| Dark | phoenix | 6.79 | 5.73 | 5.14 | 6.35 | 4.52 | 1.07 |
| Dark | ocean | 6.86 | 5.79 | 5.19 | 6.41 | 4.56 | 1.06 |
| Dark | emerald | 8.98 | 7.57 | 6.80 | 8.39 | 5.97 | 1.24 |
| Dark | ink | 15.79 | 13.32 | 11.96 | 14.76 | 10.50 | 2.17 |
| Light | purple | 7.34 | 7.34 | 7.34 | 6.21 | 4.84 | 1.12 |
| Light | phoenix | 6.53 | 6.53 | 6.53 | 5.52 | 4.30 | 1.00 |
| Light | ocean | 6.73 | 6.73 | 6.73 | 5.69 | 4.44 | 1.03 |
| Light | emerald | 6.47 | 6.47 | 6.47 | 5.47 | 4.26 | 1.01 |
| Light | ink | 16.68 | 16.68 | 16.68 | 14.10 | 11.00 | 2.55 |

No mark colour reaches 3:1 against the pink error edge. For this reason, the mark of a field with an error lies outside the edge, on the surface.

Forced colours, measured in Chromium with forced colours on, in dark and in light: each focused control has a solid 2px outline in a system colour.
The colour is `CanvasText` on a control and `LinkText` on a link. The offset is -1px on a field, 0 on a field with an error and 2px on each other control.

Acceptance criteria. They are written for variant A. Criterion 2 names what changes for B and C.

1. `--ring-width` is `2px`. Each focus mark of the kit is a solid outline with a computed width of 2px.
2. The colour of each mark is `--accent`. For B it is `--text`. For C it is `--accent` on a boxed field and `--text` on each other control.
3. A focused boxed field has `outline-offset: -1px`. Its border stays 1px and keeps its colour under the outline.
4. Criterion 3 covers the text field, the text area, the select, the search field, the date picker trigger, the trigger of a select Dropdown, the Dropdown search field and the filter chip.
5. A focused field with an error has `outline-offset: 0`. Its border stays `--pink`. Its icon and its message stay.
6. Each other control has an outline offset of `--ring-gap-width`, which is 2px.
7. A scroll region keeps its ring inside its box, with `--ring-scroll` at 2px.
8. Focus changes no size and no position. The box of the control is the same before and after the focus.
9. When a script moves the focus to a section, the section draws no outline. The heading of the section draws the ring.
10. A click on a button shows no mark. A click on a text field shows the mark. Tab shows the mark on each control.
11. A test reads the token files and computes the contrast of the mark against the page, the card, the floating panel, `--surface-2` and the rest field edge. Each figure is at least 3:1 in both themes and with the four accents.
12. In forced colours, each focused control has a solid 2px outline in a system colour.
13. `docs/foundations.md` and the comment in `src/tokens/accents.css` say the new rule. `make check` and `node --test stories/accent-contrast.test.js` pass.

## Point 2: the notifications model

Before: [the panel of the current Storybook](before/2-notifications-dark-1280.png). It shows the unread dot and the Archive button together.

Screens: [dark 1280](screens/2-notifications-dark-1280x800.png), [light 1280](screens/2-notifications-light-1280x800.png), [dark 390](screens/2-notifications-dark-390x844.png), [light 390](screens/2-notifications-light-390x844.png).

**Recommended: A. Read state.** The guideline "Mark read on open" already describes it, and a row stays available after the reader opens it.

| | A. Read state | B. Archive |
| --- | --- | --- |
| Sign of a new row | Bold title and an 8px dot | None. Each row in the list is new. |
| After the reader opens a row | The row goes muted and stays | The row stays the same |
| How a row leaves the list | It does not leave | Archive removes it, and Undo puts it back |
| Count on the bell | Unread rows | Rows in the list |
| Action in the panel head | Mark all read | Archive all |
| A row action, such as Accept | Marks the row read and hides its actions | Removes the row |
| Empty state | Only when no event came | Each time the reader archives the last row |
| Controls in each row | Title, and the actions that the row has | Title, the actions and Archive |

Why B lost: each row needs one more control, and the reader must act on each row to clear the bell.
B is the better model when the bell is a work list that the reader must empty.

Decided details:

- In model A, the title, the description and the time of a read row take `--muted`. This is 5.60:1 in dark and 6.11:1 in light on the floating panel.
- In model A, the dot goes when the row is read, and its room stays. No word moves.
- In model B, after Archive the focus goes to the next row, then to the row before, then to the bell.

Acceptance criteria for model A:

1. An unread row shows a bold title and one 8px dot in `--accent` under its time. A screen reader hears "unread" after the title.
2. When the reader opens a row, the row becomes read: the title takes the regular weight, and the title, the description and the time take `--muted`.
3. A read row stays in the list. Its dot is hidden and the room of the dot stays, so no part of the row moves.
4. No row shows an Archive button, and the head shows no Archive all.
5. The bell shows the count of unread rows. With no unread row, the bell shows no count and its name is "Notifications".
6. Mark all read marks each unread row and shows the toast "3 notifications marked read" with Undo. Undo makes the same rows unread again.
7. Mark all read is not available when no row is unread.
8. A row action, such as Retry or Accept, marks the row read, hides the actions of that row and shows a toast. The focus goes to the title of the row.
9. The text of a read row reaches at least 4.5:1 on the panel in both themes.
10. In forced colours, an unread row still differs from a read row by its weight and by its dot.
11. "Text ink" in `docs/foundations.md` names the exception. `docs/components/overlays.md` and `docs/components/actions.md` do not show Archive in the panel.

Acceptance criteria for model B:

1. Each row shows one Archive button with the name "Archive: " and the title of the row.
2. Archive removes the row and shows the toast "Notification archived" with Undo. Undo puts the row back in its place and focuses its title.
3. After Archive, the focus goes to the title of the next row. With no next row, it goes to the row before. With no row, it goes to the bell.
4. No row shows a dot, a bold title or muted text.
5. The bell shows the count of rows in the list.
6. Archive all removes each row and shows the toast "5 notifications archived" with Undo.
7. A row action, such as Accept, removes the row and shows a toast.
8. When the last row goes, the panel shows the empty state "No notifications".
9. The Notifications guideline holds the new rule in place of "Mark read on open".

## Point 3: the selection bar in dark

Before: [the selection bar in dark](before/3-selection-bar-dark-1280.png) and [the good example](before/3-float-bar-good-dark-1280.png), both from the current Storybook.

Screens: [dark 1280](screens/3-selection-bar-dark-1280x800.png), [light 1280](screens/3-selection-bar-light-1280x800.png), [dark 390](screens/3-selection-bar-dark-390x844.png), [light 390](screens/3-selection-bar-light-390x844.png).

**Recommended: A. Floating surface in both themes.** One paint for each bar that floats, so the two toolbars match in each theme.

| | A. Both themes | B. Dark only |
| --- | --- | --- |
| Bar in dark | Floating surface | Floating surface |
| Bar in light | Floating surface: white, with an edge and a shadow | The dark bar of today |
| Match with the page and zoom toolbar | In both themes | In dark only |
| Guideline | The rule changes | The rule gets an exception for dark |
| `--inverse-*` tokens | No part uses them | The bar uses them in light |

Why B lost: the bar has a different idea in each theme, and in light the two toolbars still differ.
B is the better variant if the dark bar on a light page must stay the strongest part of the page.

Decided details:

- The bar rests in its room under the table. It floats over the rows only while the page scrolls. Each file shows that state in its own picture.
- The count, Clear, the action menus and More at a phone width do not change.

Acceptance criteria for variant A:

1. In each theme, the computed background, edge and shadow of the selection bar equal those of the page and zoom toolbar (`.ui-float-bar`).
2. The text of the bar takes `--text`. A control under the pointer takes the row fill of a floating panel. A control that is not available takes the disabled ink.
3. The text of the bar reaches at least 4.5:1 on the bar in both themes. The measured figures are 11.96:1 in dark and 16.68:1 in light.
4. The keyboard focus mark of a control on the bar is the kit focus mark.
5. The bar keeps its behaviour: its place in its room, the count, Clear, each pick, and More at 560px and below.
6. In forced colours, the bar keeps its `CanvasText` edge.
7. At 390px, the bar is as wide as its room and the page does not scroll sideways.
8. The Selection bar guideline, `docs/components/bars.md` and "The inverse surface" in `docs/foundations.md` say the new rule.
9. For variant B, criteria 1 to 3 hold in dark only, and the light bar does not change.

## Point 4: the board column panels

Before: [the board in dark](before/4-board-dark-1280.png), [the board in light](before/4-board-light-1280.png), [a column with no cards](before/4-board-empty-column-dark-1280.png).

Screens: [dark 1280](screens/4-board-columns-dark-1280x800.png), [light 1280](screens/4-board-columns-light-1280x800.png), [dark 390](screens/4-board-columns-dark-390x844.png), [light 390](screens/4-board-columns-light-390x844.png).

Drag a card to a column, or use Move to in the menu of a card.

**Recommended: A. Filled lane.** An empty column shows its full area with no line and no placeholder text.

| | A. Filled lane | B. Outlined lane | C. Empty slot only |
| --- | --- | --- | --- |
| Area of a column | Panel in `--surface-2` | 1px frame in `--border` | None |
| Empty column | The empty panel and the count 0 | The frame and "No tasks" | A dashed slot with "No tasks" |
| Columns with cards | Change: each gets a panel | Change: each gets a frame | No change |
| Edge against the page | 1.07:1 dark, 1.18:1 light | 1.50:1 dark, 1.24:1 light | 1.95:1 dark, 1.52:1 light |
| Text on a grey surface | None | None | None |

Why B lost: three frames add three boxes of lines round cards that already have edges.
Why C lost: columns with cards still have no area, so it answers only half of the point.

Risks of variant A:

- The panel is a soft step from the page, most of all in dark. It marks an area and is not a control, so it needs no 3:1 edge.
- It adds a grey surface to the board. If the owner finds the board too grey, B is the next choice.

Kit rule: "Text sits on the page, card or floating panel surface, never on a grey inset."
Variant A holds it. The column title stays above the panel, the text stays on the cards, and "No tasks" is for screen readers only.

Acceptance criteria for variant A:

1. Under each column head, the column has a panel: background `--surface-2`, radius `--radius-lg`, padding `--space-3`.
2. The column title and the count stay above the panel, on the page surface.
3. Each panel reaches the bottom of the tallest column. A panel is at least 128px high.
4. An empty column shows the empty panel and the count 0. It shows no words. A screen reader hears "No tasks".
5. While a card is over a column, the panel shows a dashed 1px outline in `--accent` inside its edge.
6. No text sits on the panel.
7. In forced colours, the panel shows a 1px edge.
8. At 390px, the board scrolls sideways inside its region and the page does not.
9. The paint of the panel is one kit class. The showcase holds no paint of its own. `stories/story-css.test.js` and `react/src/story-css.test.ts` pass.
10. For B, the panel has no fill and a 1px `--border` frame, and an empty column shows "No tasks". For C, only an empty column shows a dashed slot with "No tasks".

## Point 5: the task card label and avatar

Before: [a task card of the current Storybook](before/5-task-card-dark-1280.png). The avatar and the name start one row, and the label starts the next row, directly under the avatar.

Screens: [dark 1280](screens/5-task-card-dark-1280x800.png), [light 1280](screens/5-task-card-light-1280x800.png), [dark 390](screens/5-task-card-dark-390x844.png), [light 390](screens/5-task-card-light-390x844.png).

**Recommended: A. Avatar at the end.** The label and the avatar get opposite ends of one row, so they cannot touch.

| | A. Avatar at the end | B. Label at the end | C. Label above the title |
| --- | --- | --- | --- |
| Rows under the title | 1 | 2 | 1 |
| Person | Avatar only, with its name for a pointer and a screen reader | Avatar and name | Avatar and name |
| Label | Start of the facts row | End of the last row | First line of the card |
| Card height | Lowest | Highest | Middle |
| First thing the eye meets | The title | The title | The label |

Why B lost: the card is one row higher, so a column shows fewer cards.
Why C lost: the label comes before the title, so the status reads as more important than the task.

Risk of variant A: the card shows no name text. The reader must know the avatars, or hold the pointer on one.

Decided detail: a card does not repeat the fact that names its column.
A status column shows no label, a person column shows no person, and a date column shows no date.
The file shows the first two cases.

Acceptance criteria for variant A:

1. Under the title, the card has one row: the label, then the date, at the start, and the avatar at the end.
2. The card shows no name text. The avatar has the name of the person as its accessible name and as its tooltip.
3. In a board by status, a card shows no label. In a board by person, a card shows no avatar. In a board by date, a card shows no date.
4. The facts row stays on one line at each column width, with the longest label and a late date.
5. A late date keeps its warning style.
6. The pointer, keyboard focus and held states of the card do not change.
7. The menu of the card keeps its place at the end of the title line.
8. For B, the person has its own row, the date starts the last row and the label ends it. For C, the label is the first line, and the person and the date share the last row.

## Kit rules

- Focus mark: "The focus ring" and "A focused control draws the band and nothing beside it", `docs/foundations.md`. See kit conflict 1.
- Notification rows: "Mark read on open", the Notifications guideline. "Text ink" and the new-item dot, `docs/foundations.md`. See kit conflict 2.
- Notification panel parts: `NotificationPanel`, `docs/components/overlays.md` and `docs/components/actions.md`.
- Selection bar: "Paint the bar in the other theme" and "List the rest in More by name", the Selection bar guideline. "The inverse surface", `docs/foundations.md`. See kit conflict 3.
- Board: "Move cards on a board", the Task list guideline. The columns scroll sideways and each card has Move to in its menu.
- Board panel: "Text sits on the page, card or floating panel surface, never on a grey inset", `docs/foundations.md`.
- Showcase paint: "Changes" in `AGENTS.md` (#601). The lane of point 4 needs a kit class. This round files no issue for it.

## Checks

The kind's page that this round read is `references/app-screens.md` of the design skill.

| Check | Result |
| --- | --- |
| axe, each file, dark and light, 1280px | No violation |
| axe, `1-focus.html` with phoenix, ocean and emerald, both themes | No violation |
| Sideways page scroll, each file, 1280x800 and 390x844, both themes | None |
| Clipped or overlapping parts, each file, both sizes | Only parts that are hidden on purpose: screen-reader text and closed menus |
| Forced colours, files 1 and 4, dark and light | Each mark, edge and lane takes a system colour |
| Forced colours, files 2, 3 and 5 | Not complete. See the limits. |
| AI-look scan of each file | No finding on a part that the files show. The scan of the whole file flags 3 selectors of the embedded kit stylesheet that no file uses. |

Failed checks and what changed:

- `3-selection-bar.html` scrolled sideways at 390px. The columns of the page grid now have a minimum of 0.
- axe found landmarks with the same name in files 1, 3 and 4. Each landmark name now ends with its variant.
- The selection bar covered the last table row. The bar now rests in its room, and a picture shows it over the rows.
- The first version of file 4 showed no picture of an empty column. Each variant now has one.
- The lane of variant 4-A had no edge in forced colours. It now has a transparent 1px border, which forced colours draw.

Breaks that the self-check script prints and that this round keeps:

- "Cut text": the text is screen-reader text, which is 1px by design.
- Target size: a kit control is 32px to 36px high for a mouse. For a touch pointer, the kit adds a 44px tap layer.

Limits:

- The checks ran in Chromium only.
- The screenshots come from `agent-browser`, because the Orca browser tab cannot set a viewport size.
- The 390px pictures of file 3 use a tall viewport, because a full-page capture puts the sticky bar in a wrong place.
- Forced colours ran in the emulation of Chromium. For files 2, 3 and 5 the emulation kept page colours after the first page of a session, so only their edges were confirmed.
- The notification panel of the prototype does not copy the arrow keys of the kit panel.
- In file 5, a pick in the menu of a card shows a toast only.
- No screen reader ran. The accessible names come from the markup and from axe.
- The prototypes paint the variants with their own CSS. A build moves that paint into the kit.
