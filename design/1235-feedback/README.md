# Second variants round for the taste points of issue 1235

[designer] claude-sonnet-5-5. This is a self-review. No kit code changed. The builds start after the owner answers.

Issue: [#1235](https://github.com/apliteni/apliteni-ui/issues/1235). Amberstone round: rev_67e31a16510c. Batch branch: `integration/apliteni-ui-1235+4`.
This round adds no version bump and no changelog version header.

## The owner's answers and what this round does

| Point | The owner's answer | This round |
| --- | --- | --- |
| 1. Notifications | "the both works. we can keep in apliteni ui only flexible popover, not the whole implementation - the app will compose" | New file [popover.html](popover.html): the popover API and 2 compositions. |
| 2. Selection bar | "A. Floating surface in both themes", and "i marked an ugly place . Also try to recompose the bar to not have it so ugly" | New file [selection-bar-layouts.html](selection-bar-layouts.html): the marked place is fixed, in 3 layouts. |
| 3. Board columns | "A. Filled lane" | **Accepted.** No new variants. The file and the criteria of the first round stay. |
| 4. Task card | "leave the flexibility. apps decide. study how the other modern (2026+!) ui kits offer flexible cards" | New file [card-api.html](card-api.html) and the study [cards-study.md](cards-study.md). |
| 5. Focus mark | "A. One accent mark" | **Accepted.** No new variants. The file and the criteria of the first round stay. |

The numbers above follow the owner's list in this round. The first round used other numbers.
The files of the first round stay for the record: `1-focus.html` and `4-board-columns.html` hold the accepted points.
`2-notifications.html`, `3-selection-bar.html` and `5-task-card.html` are replaced by the new files and are kept only as history.

## How to open a file

Open a file in a browser. Add `#dark` or `#light` to the address to set the theme.
Each new file shows its variants one below the other at each size. Each file works at 1280x800 and at 390x844.
`1-focus.html` also takes an accent: `#light+phoenix`, `#dark+ocean` or `#dark+emerald`.

| Point | File | Recommended | Reason in one line |
| --- | --- | --- | --- |
| 1. Notifications | [popover.html](popover.html) | Keep one popover and compose both rows in the app. | The kit keeps the panel and its behaviour. The app owns the read state, so both rows are possible. |
| 2. Selection bar | [selection-bar-layouts.html](selection-bar-layouts.html) | A. Count and Clear, then a line | Count and Clear stay together, a kit separator sets them off from the actions, and the nested pill is gone. |
| 3. Board columns | [4-board-columns.html](4-board-columns.html) | Accepted: A. Filled lane | The owner chose it. |
| 4. Task card | [card-api.html](card-api.html) | A. Parts that the app orders | The study shows that no kit has a label slot, so the app orders the parts and the kit supplies the row. |
| 5. Focus mark | [1-focus.html](1-focus.html) | Accepted: A. One accent mark | The owner chose it. |

## Kit conflicts

Each conflict needs the owner's answer before its build starts.
The kit page that holds each rule is named with the rule.

### Kit conflict 1: the notification panel

Used by point 1. The rule is in `docs/components/overlays.md`, section "Notification panel":

> `NotificationPanel` is a bell popover whose rows carry the notification text as parts. The bell shows a count of the unread rows. Each row holds the person's name, the object words, the time and an Archive button.

The owner asks to keep only a flexible popover in the kit. The app composes the rows, the read state and the archive.

- **Way 1, follow the kit.** Keep `NotificationPanel` and add `Popover` beside it. The kit then holds two panels with the same paint.
- **Way 2, change the kit.** `Popover` replaces `NotificationPanel`. The kit stops shipping the panel and the section. The release lists the removal under Removed.

Recommended: way 2. It is the owner's answer. It also leaves one panel to keep in step with the menu panel.

### Kit conflict 2: muted opened rows

Used by point 1, composition A. The rule is "Text ink" in `docs/foundations.md`:

> Words use `--text`, or the full-strength foreground of their surface, at every size. Do not show hierarchy by fading descriptions, labels, captions, timestamps, counts, code comments or enabled actions with `--muted`, `--dim` or opacity.

Composition A shows an opened row in `--muted`. Composition B does not.

- **Way 1, follow the kit.** The popover has no `quiet` row. An app that wants muted rows breaks the rule in its own CSS. The kit story shows composition B only.
- **Way 2, change the kit.** Add this sentence to "Text ink": "A quiet row of the popover is the named exception. It takes `--muted`." The row gets a `quiet` property, so the app writes no paint.

Recommended: way 2. The owner said that both compositions work.
The muted ink reaches 5.60:1 in dark and 6.11:1 in light on the floating panel, under every accent. A row without `quiet` keeps the full ink.

### Kit conflict 3: the selection bar surface and the count pill

Used by point 2. The first rule is "Paint the bar in the other theme" in the Selection bar guideline:

> **Rule:** Show a selection bar dark on a light page and light on a dark page. **Why:** The bar floats over the rows, and in their colours it reads as one more row.

The second rule is the sentence of the Selection bar section in `docs/components/bars.md`:

> The count and Clear share one pill at the start. Clear's fill on hover and press stands inside the pill, with an even gap and a corner that follows the pill's corner.

The owner chose the floating surface in both themes and marked the pill as the ugly place. Both rules change. "The inverse surface" in `docs/foundations.md` also loses its sentence "The selection bar uses them."

- **Way 1, follow the kit.** The bar keeps the other-theme paint and the pill. This does not answer the owner.
- **Way 2, change the kit.** The bar takes the floating surface of its theme and the pill goes. The new texts are in point 2.

Recommended: way 2. It is the owner's answer. No new token: the bar takes the tokens of the page and zoom toolbar.

### Kit conflict 4: a close glyph on the bar (layout C only)

Used by point 2, layout C. The rule is "Icon-only controls" in the Iconography guideline:

> **Rule:** Remove a label only for an action on the closed list.

The closed list says: "Allowed: close, copy, overflow, expand, collapse, export, row removal, a field's show, hide and clear". A glyph that clears the selection is a close glyph, but the list does not name it.

- **Way 1, follow the kit.** Do not build layout C. Build layout A or B.
- **Way 2, change the kit.** Add to the list: "close, on a selection bar, named Clear selection".

Recommended: way 1, because layout A is the recommended layout.

### Kit conflict 5: the focus ring (decided)

The owner chose variant A of the first round. Way 2 below is the decided way. The text stays here for the builder.

All three variants of the focus point in the first round change two rules of `docs/foundations.md`. Variant A and variant C also change a third.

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

## Point 1: the notification popover

Before: [the panel of the current Storybook](before/2-notifications-dark-1280.png).

Screens: [light 1280](screens/popover-light-1280x800.png), [dark 1280](screens/popover-dark-1280x800.png), [light 390](screens/popover-light-390x844.png), [dark 390](screens/popover-dark-390x844.png).

The file shows two things. The first is the primitive that the kit keeps, with its parts. The second is two compositions that an app builds with it. Each composition is live: open a row, press Mark all read, press Archive, then press Undo.

**Recommended: keep one popover, and let the app choose its composition.** The kit owns the panel and its behaviour. The app owns the read state, so both compositions need no kit change.

The popover API:

| Part | The app passes | The kit does |
| --- | --- | --- |
| `Popover` | `label`, `trigger`, `size` (sm, md, lg), `align` (start, end), `side` (below, above), `open`, `defaultOpen`, `onOpenChange` | Puts the panel under the trigger and flips it at the edge of the view. Closes on Escape and on a press outside. Moves the focus in and gives it back. Draws the floating surface. |
| `Popover.Head` | `title`, `actions` (one or two small ghost buttons) | Lays out the title and the actions. |
| `Popover.Body` | Any children | Scrolls under the head. The arrow keys walk the rows. `focusRow(id)` moves the focus after the app removes a row. |
| `Popover.Row` | `lead`, `title`, `text`, `aside`, `actions`, `end`, `quiet`, `href` or `onSelect` | Draws the row grid, the hover ground, the focus ring and the tap zone. A quiet row takes the muted ink. |
| `Popover.Foot`, `Popover.Empty` | Any children | Gives the foot and the empty state their place. The kit sets no words. |

The kit keeps: the panel and its place, Escape and the outside press, the head, the scroll, the row grid, the hover, the focus ring and the tap zone.
The app composes: which row is unread, opened or quiet. It also composes the dot, the count on the bell, Mark all read, Archive, Retry, Accept, their notices, and the words.

| | A. Muted when opened | B. Full ink when opened |
| --- | --- | --- |
| Sign of an unread row | Bold title and an 8px dot | Bold title and an 8px dot |
| After the reader opens a row | Regular weight, `quiet` ink, dot hidden | Regular weight, full ink, dot hidden |
| How a row leaves the list | It does not leave | Archive removes it, and Undo puts it back |
| Count on the bell | Unread rows | Unread rows |
| Needs `quiet` on the row | Yes | No |
| Kit conflict | 2 | None |
| Controls in each row | Title and the actions that the row has | Title, the actions and Archive |

Both compositions follow "Mark read on open" of the Notifications guideline: a row becomes read when the reader opens it, and a toast undoes Mark all read.

The file also shows these states: the pointer on a row, the keyboard focus on a row, the pointer on Archive (B), Mark all read with its toast, Archive with its toast, a row action, and the empty state.

Decided details:

- In both compositions, the dot goes when the row is read, and its room stays. No word moves.
- In composition B, after Archive the focus goes to the next row, then to the row before, then to the bell. The app does this with `focusRow(id)`.
- The 5 rows are invented: "Export of March report failed", "Mira Kade invited you", "Jon Avery on Launch plan", "Report March totals is ready" and "Import of contacts finished".

Acceptance criteria for the popover. They hold for both compositions unless a criterion says otherwise.

1. The package exports `Popover`, `Popover.Head`, `Popover.Body`, `Popover.Row`, `Popover.Foot` and `Popover.Empty`. It exports no read state, no count and no Archive.
2. `Popover` needs a `label`, which is the accessible name of the panel. The kit sets no other word.
3. The panel opens under the trigger. When the view has no room below, it opens above. `align="end"` puts its end edge on the end edge of the trigger.
4. At 390px the panel fits the view, and the page does not scroll sideways.
5. Escape closes the panel and gives the focus back to the trigger. A press outside closes the panel and leaves the focus where the press put it.
6. When the panel opens, the focus moves into it. The arrow keys walk the rows and the controls in them, and Tab leaves the panel in its reading order.
7. `focusRow(id)` moves the focus to the row with that id. When the row does not exist, it does nothing and does not throw.
8. A row with `href` or `onSelect` is one tab stop. A control in `actions` is a separate tab stop. On a coarse pointer, each has a 44px tap zone.
9. A row shows the hover ground of a menu row and the kit focus ring. The hover ground and the ring do not move the row.
10. `quiet` sets the title, the text and the aside of the row to `--muted`. It reaches at least 4.5:1 on the floating panel in both themes under the four accents. A row without `quiet` keeps the full ink.
11. The unread dot is the kit dot of 8px in `--accent`. When the app hides it, the room of the dot stays, and no word of the row moves.
12. The popover reuses the panel classes of the menu panel. It adds no paint of its own.
13. The Popover story set holds two stories, "Muted when opened" and "Full ink when opened". Each one composes: a bell with the count, Mark all read with the toast "3 notifications marked read" and Undo, a row action, and the empty state "No notifications". Composition B also composes Archive with Undo.
14. The two stories add no CSS. The muted ink comes from `quiet`. `stories/story-css.test.js` and `react/src/story-css.test.ts` pass with no new allow-list entry.
15. A React test checks criteria 3 to 8 and 10. A test of each story checks criterion 13.
16. In forced colours, an unread row differs from a read row by its weight and by its dot.
17. Under way 2 of kit conflict 1, `NotificationPanel`, its story and its test go, and `docs/components/overlays.md` describes `Popover` in place of "Notification panel". Under way 1, they stay.
18. Under way 2 of kit conflict 2, "Text ink" in `docs/foundations.md` names the quiet row. Under way 1, criterion 10 and the `quiet` property go, and the story "Muted when opened" goes.

## Point 2: the selection bar

Before: [the owner's marked screenshot](before/owner-marked-selection-bar.png). The circle holds the count pill: an outlined pill inside the bar, with the tally and Clear.
[The selection bar in dark of the first round](before/3-selection-bar-dark-1280.png) is also there.

Screens: [light 1280](screens/selection-bar-layouts-light-1280x800.png), [dark 1280](screens/selection-bar-layouts-dark-1280x800.png), [light 390](screens/selection-bar-layouts-light-390x844.png), [dark 390](screens/selection-bar-layouts-dark-390x844.png).

All three layouts keep variant A of the first round: the floating surface of the page and zoom toolbar, in both themes. In all three, the pill is gone. The tally is plain text on the bar, with no outline and no fill.
Each layout stands in a live table: tick rows, press Clear, then press Undo. A second picture of each layout shows the bar over the rows while the page scrolls.

**Recommended: A. Count and Clear, then a line.**

| | A. Count and Clear, then a line | B. Clear at the end | C. Close glyph first |
| --- | --- | --- | --- |
| Order | `2 selected`, `Clear`, separator, `Status`, `Owner`, `Tags`, `Move`, `Archive` | `2 selected`, separator, `Status`, `Owner`, `Tags`, `Move`, `Archive`, separator, `Clear` | `✕`, `2 selected`, separator, `Status`, `Owner`, `Tags`, `Move`, `Archive` |
| Reason in one line | Count and Clear stay together, a kit separator sets them off from the actions, and the nested pill is gone. | Clear leaves the action group, so it reads as the way out of the bar. | It is the shortest bar, and the close glyph is read as the way out. |
| Clear | A word, next to the count | A word, at the end | A glyph named "Clear selection", with a hover title |
| At 390px | `2 selected`, `Clear`, `Status`, `More` | `2 selected`, `More`, `Clear` | `✕`, `2 selected`, `Status`, `More` |
| Kit conflict | 3 | 3 | 3 and 4 |

Why B lost: Clear far from the count makes the reader look for it.
Why C lost: it needs a new entry on the closed list of icon-only controls, and the glyph has no word for a first-time reader.

Decided details:

- The separator is the kit's `.ui-toolbar__sep`. It is a 1px line in `--border`, and it is hidden from assistive technology.
- The bar rests in its room under the table. It floats over the rows only while the page scrolls.
- The count is not a tab stop. Escape closes an open list first. These two facts of today do not change.
- The text of the bar takes `--text` on the floating surface. This is 11.96:1 in dark and 16.68:1 in light, measured in the first round.
- A pick still never changes the name or the width of an action.
- The prototype paints the bar with a local remap of the `--inverse-*` tokens. A build paints the bar with the floating surface directly.

Acceptance criteria. They are written for layout A. Criterion 11 names what changes for B and C.

1. In each theme, the computed background, edge and shadow of the selection bar equal those of the page and zoom toolbar (`.ui-float-bar`).
2. The bar holds no nested pill. The tally has no outline, no fill and no radius of its own.
3. The tally is plain text in `--text`. It has the semibold weight, and it does not wrap.
4. `Clear` is a text button on the bar. Under the pointer, it takes the row fill of a floating panel, as each other action does. It has no outline at rest.
5. One `.ui-toolbar__sep` stands between `Clear` and the first action. It has `aria-hidden="true"`.
6. The distance between the tally, `Clear` and the first action is the same on each side of the separator. The distance is a token step of `--space-1` to `--space-3`.
7. The bar is one pill. Its height equals that of the page and zoom toolbar at the same density.
8. The Tab order is `Clear`, then each action, then `More`. The tally is not a stop. Escape closes an open list first.
9. At 560px and below, the bar shows the tally, `Clear`, the first action and `More`. `More` lists each hidden action by name.
10. At 390px, the bar is as wide as its room, it stays on one line, and the page does not scroll sideways. With large text, the tally and `Clear` may take two lines, as today.
11. For B, `Clear` is the last item, after a second separator, and at 390px it stays visible. For C, the first item is a button with the accessible name and the title "Clear selection", and it has a 44px tap zone on a coarse pointer.
12. The text of the bar reaches at least 4.5:1 on the bar in both themes under the four accents. The keyboard focus mark of each control is the kit focus mark.
13. In forced colours, the bar keeps its `CanvasText` edge.
14. The bar keeps its behaviour: its place in its room, the count, Clear, each pick, the notice after a pick, and More.
15. The Selection bar guideline, `docs/components/bars.md` and "The inverse surface" in `docs/foundations.md` say the new rule. The changed guideline text is:

> **Rule:** Show a selection bar on the floating surface of its theme, with its edge and its shadow. **Why:** The bar floats over the rows, and the edge and the shadow lift it off them.

16. The changed text of `docs/components/bars.md` is: "The count and Clear stand at the start as plain text and a text button, and a separator sets them off from the actions."
17. A test of the React bar checks criteria 1, 2, 5, 8 and 9. `stories/story-css.test.js` and `react/src/story-css.test.ts` pass.

## Point 3: the board column panels (accepted)

The owner chose variant A, "Filled lane". This round adds no variants. The first round's text and criteria stay for the builder.

Before: [the board in dark](before/4-board-dark-1280.png), [the board in light](before/4-board-light-1280.png), [a column with no cards](before/4-board-empty-column-dark-1280.png).

Screens: [dark 1280](screens/4-board-columns-dark-1280x800.png), [light 1280](screens/4-board-columns-light-1280x800.png), [dark 390](screens/4-board-columns-dark-390x844.png), [light 390](screens/4-board-columns-light-390x844.png).

Drag a card to a column, or use Move to in the menu of a card.

**Accepted: A. Filled lane.** An empty column shows its full area with no line and no placeholder text.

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


## Point 4: the task card, a flexible API

The study is in [cards-study.md](cards-study.md). It covers shadcn/ui, Radix Themes, GitHub Primer, the Atlassian Design System, IBM Carbon, Material 3, Fluent 2 and Linear. Each row has its source link and its weak evidence.

What the study shows:

- No kit has a label slot. All eight leave the label to the app.
- Only Fluent has a slot for an avatar. The other kits leave the avatar to the app.
- shadcn, Primer and Fluent give one action place at the end of the header. The other kits give none.
- Radix, Carbon, Material and Atlassian give a surface and leave the inside free. Their apps write their own layout.

The apps of this kit cannot write their own layout CSS, because the story gate forbids it. So the kit must supply the layout classes that other kits leave to the app.

Before: [a task card of the current Storybook](before/5-task-card-dark-1280.png).

Screens: [light 1280](screens/card-api-light-1280x800.png), [dark 1280](screens/card-api-dark-1280x800.png), [light 390](screens/card-api-light-390x844.png), [dark 390](screens/card-api-dark-390x844.png).

Each variant shows the same three cards. The first has a facts row with the avatar at the end. The second has the label above the title and a person with a name. The third has the avatar first and no label. A code sample under each variant shows how the app writes two of them.
The owner said that apps decide. The three cards show that one API serves three decisions.

**Recommended: A. Parts that the app orders.** The study shows that no kit has a label slot, so the app orders the parts and the kit supplies the row.

| | A. Parts that the app orders | B. Named slots | C. A surface and layout primitives |
| --- | --- | --- | --- |
| What the card gives | `title`, `action`, `held`, and parts `Title`, `Facts` and `End` | `title`, `eyebrow`, `lead`, `meta`, `end`, `action` | The surface, the drag and the `action` place |
| Where the label and the avatar go | Any place in a `Facts` row, in any order | The slot of the app's choice, at a fixed place | Anywhere, with `Stack` and `Inline` |
| New kit classes | `Facts` and `End` | One for each slot | `Stack` and `Inline` |
| Follows in the study | The action place of shadcn, Primer and Fluent, and the free inside of Radix and Carbon | The slots of Fluent | The free inside of Radix, Carbon, Material and Atlassian |
| Risk | An app can put the facts above the title, so two cards can differ | The slot names decide what an app can show | Each app builds its own look, so boards can drift apart |

Why B lost: six slots fix six places, and the study shows that no kit offers a label place.
Why C lost: it moves all the layout to each app, and the kit cannot keep two boards the same.

Decided details:

- A card does not repeat the fact that names its column. A status column shows no label, a person column shows no person, and a date column shows no date.
- The surface of the card does not change. The hover, the focus, the held and the pressed states stay as they are. The file shows the first three.
- The `title` property stays, so a card that exists today needs no change.

Acceptance criteria for variant A:

1. `MovableCard` keeps `title`, `label`, `action`, `held` and its free children. A card that uses them today renders the same, pixel for pixel.
2. The kit adds `MovableCard.Title`, `MovableCard.Facts` and `MovableCard.End`. Each one is a kit class, so a story needs no CSS of its own.
3. `Facts` is a row with a `--space-3` gap. Its items are centred on one line. It wraps to a second line when the column is narrow, and it never clips or scrolls sideways.
4. `End` pushes its content to the end edge of the row. It works in a left-to-right page and in a right-to-left page. In a wrapped row, it stays on the last line at the end.
5. `Facts` takes any children in any order. The kit has no property for a label, a date or an avatar.
6. A card may hold more than one `Facts` row. A row above the title and a row below it both work.
7. An avatar that stands alone has its accessible name and its title. An avatar beside its name is hidden from assistive technology.
8. A late date keeps its warning style.
9. The menu of the card keeps its place at the end of the title line. A long title wraps and never covers the menu.
10. The pointer, keyboard focus, held and pressed states of the card are the same as today. Their computed styles do not change.
11. The story holds the three cards of the file. It adds no CSS, and `stories/story-css.test.js` and `react/src/story-css.test.ts` pass with no new allow-list entry.
12. A React test checks criteria 1, 3, 4 and 7. The kit adds no vanilla factory (#429).
13. `docs/components/content-and-status.md#movable-card` names the three parts and says that the app orders them.
14. For B, the card also takes `eyebrow`, `lead` and `meta`, and each has a fixed place. For C, the kit adds `Stack` and `Inline` as general parts, and the card has no `Facts` or `End`.

## Point 5: the focus mark (accepted)

The owner chose variant A, "One accent mark". This round adds no variants. The first round's text and criteria stay for the builder.

Before, from the current Storybook: [input, dark](before/1-focus-input-dark-1280.png), [input, light](before/1-focus-input-light-1280.png), [small search field in a floating row](before/1-focus-search-small-dark-1280.png), [a section that a link opens](before/1-focus-section-dark-1280.png).

Screens: [dark 1280](screens/1-focus-dark-1280x800.png), [light 1280](screens/1-focus-light-1280x800.png), [dark 390](screens/1-focus-dark-390x844.png), [light 390](screens/1-focus-light-390x844.png), [phoenix, light](screens/1-focus-light-phoenix-1280x800.png), [phoenix, dark](screens/1-focus-dark-phoenix-1280x800.png), [forced colours, dark](screens/forced-1-focus-dark.png), [forced colours, light](screens/forced-1-focus-light.png).

The file shows 15 controls at rest and with focus. The column at rest is live: press Tab or click.

**Accepted: A. One accent mark.** One 2px line in one colour on each control, and a field shows no second line.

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


## Kit rules

- Popover: "Notification panel", `docs/components/overlays.md`, and the menu panel parts of `docs/components/actions.md`. "Mark read on open", the Notifications guideline. "Text ink", `docs/foundations.md`. See kit conflicts 1 and 2.
- Selection bar: "Paint the bar in the other theme" and "List the rest in More by name", the Selection bar guideline. "The inverse surface", `docs/foundations.md`. "Toolbar separator" and the Selection bar section, `docs/components/bars.md`. See kit conflict 3.
- Close glyph of layout C: "Icon-only controls", the Iconography guideline, and "Earn a wordless button", the Button labels guideline. See kit conflict 4.
- Task card: "Movable card", `docs/components/content-and-status.md`. "Changes" in `AGENTS.md` (#601): a showcase uses kit classes, and a general part passes two checks. A facts row passes both, because the existing parts cannot give it without copying markup, and it has no domain data.
- Board: "Move cards on a board", the Task list guideline, and "Text sits on the page, card or floating panel surface, never on a grey inset", `docs/foundations.md`. These stay as in the first round.
- Focus mark: "The focus ring", `docs/foundations.md`. See kit conflict 5.
- Showcase paint: "Changes" in `AGENTS.md` (#601). The prototypes use their own CSS for the new parts. A build moves that CSS into the kit. This round files no issue for it.

## Checks

The kind's page that this round read is `references/app-screens.md` of the design skill.

| Check | Result |
| --- | --- |
| axe, each new file, dark and light, 1280px and 390px | No violation |
| Sideways page scroll, each new file, 1280x800 and 390x844, both themes | None |
| Clipped parts, each new file, both sizes | Only parts that are hidden on purpose: screen-reader text and closed menus. The code samples scroll inside their own box at 390px. |
| Overlapping parts | The script reports many pairs from the nested table, the bar and its pictures. I checked the screenshots, and no overlap hides content. |
| AI-look scan of each new file | 3 warnings: gradient text in `.ui-hero__title .grad` and `.ui-proposed__text`, and glass in `.ui-drop--page`. All three are selectors of the embedded kit stylesheet, and no new file uses them. |
| Forced colours, new files | Not run. See the limits. |

Failed checks and what changed:

- axe found code samples that scroll and cannot take the focus. Each code sample is now a focusable region with its own name.
- The table of the popover API was cut at the right edge. It is now a grid of three columns that stacks at 860px and below.
- The selection bars squeezed at 390px, with "2 selectedClear" as the worst case. Each layout now hides its actions at 560px and below, and More lists them.
- The first screenshots were 15px too narrow, because the kit reserves room for a scroll bar. The scroll bar is hidden before each capture.
- The picture of a bar over the rows was clipped at the left. The picture now stretches to its room.
- Task card variant C showed the title in the page heading size. The card title rule now reaches the title at any depth.

Limits:

- The checks ran in Chromium only.
- The screenshots come from `agent-browser`, because the Orca browser tab cannot set a viewport size. Each is one tall capture, not a full-page capture.
- Forced colours did not run for the new files. Only the first round measured forced colours.
- The study read the sources that the table lists. The docs pages of shadcn/ui, Material 3 and Fluent 2 need JavaScript, so the table rests on the source files and the Compose docs for those kits. Atlassian and Linear have no card API to read.
- The popover prototype does not show the arrow keys, the focus return or the flip at the edge. Criteria 3 to 7 hold them for the build.
- A pick in the menu of a card shows a toast only.
- No screen reader ran. The accessible names come from the markup and from axe.
- The prototypes paint the new parts with their own CSS: `pp-`, `sb-` and `cx-` classes. A build moves that paint into the kit.
