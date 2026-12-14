# Design notes: steps and log parts of #979, slice 1

These notes go with four prototype pages for the owner's variants rounds.
The pages change no kit code. Each page is one HTML file with no network request.
A sketch value is never a kit token. Each colour, size, space and duration on the pages is a kit token.

| Criterion | Page | Layouts | Recommendation |
| --- | --- | --- | --- |
| 1. Step row in one line, with Back and Next | `1-wizard-step-row.html` | A, B, C | A. Marks on a line |
| 2. Final check of each fact | `2-wizard-final-check.html` | A, B, C | A. Setting rows |
| 3. Steps that wait for the provider | `3-waiting-steps.html` | A, B, C | A. Wizard with a waiting state |
| 4. Strip of busy days above the log rows | `4-timeline-busy-days.html` | A, B, C | C. Week columns |

## Kit conflict

Four parts of the prototypes break a kit rule or a kit promise. Each one needs the owner's decision.
The prototypes show these parts because the accepted slice plan asks for them.

### 1. A fifth step state (criterion 3, all layouts)

Rule, on the kit page Wizard, "Show each step's state":

> **Rule:** Give each step one of four states, done, current, blocked or to do, with a mark and a word.

The prototypes add the state "Waiting", with the kit `clock` glyph in the place of the mark.

- Follow the kit: show the step of the provider as "Current". Its text says who acts and how long. It has no button.
- Change the kit: the rule becomes "Give each step one of five states, done, current, waiting, blocked or to do, with a mark and a word."
  Add this line: "**Do:** Show a clock and the word Waiting, say who acts and how long it takes, and give no button."

### 2. Two controls for one range, and bars with no name (criterion 4, layout A only)

Rule, on the kit page Charts, "Give each range one control":

> **Rule:** Give each range one control, on the page for shared data or in an independent chart card.

Layout A has the strip and a kit `DatePicker` for the same range. The two always show one value.
The field is there because a day of layout A is 8 to 13 px wide.
The kit page Accessibility floor, "Minimum target size", says: "Give every pointer target at least 24x24 CSS px."
Its exception permits "equivalent controls".

A second rule, on the kit page Charts, "Keep every bar labelled":

> **Rule:** Give each bar a distinct name, never cut to a fixed length.

Its exception is for a months chart only. A bar of layout A is a day, and only the month names print under the bars.
The name of each day is in its readout and in its accessible name.

- Follow the kit: choose layout B or layout C. Each has one control, each day is 24 px or larger, and B prints a date under each bar.
- Change the kit: add to "Give each range one control" this line: "**Except:** A strip of marks under the target floor has one date field as its equivalent control, and the two show one value."
  Change the exception of "Keep every bar labelled" to: "A months chart or a days chart prints fewer names where they do not fit, because a reader infers a skipped month or day."

### 3. A timeline with steps ahead (criterion 3, layout B only)

Promise of the kit `Timeline`, in `docs/components/content-and-status.md`:

> The events show from oldest to newest. Only the marker of the last event is filled.

Layout B puts steps that are not done after the current step, and it fills the marker of the current step.
It uses its own marker classes for that.

- Follow the kit: choose layout A or layout C. They do not use the timeline.
- Change the kit: the promise becomes "The events show from oldest to newest. An event can be ahead. Only the marker of the last event that is not ahead is filled."

### 4. The order of the log rows (criterion 4, all layouts)

The prototypes follow the kit here, and the result has a cost. So the owner must see it.
The kit `Timeline` shows the events "from oldest to newest".
The kit page Pagination, "Add rows with Load more", says:

> **Rule:** When readers scan a list from the top, add each next page under the rows with Load more.

So the rows start with the oldest action of the choice, and the kit `LoadMore` adds later actions below.
With "All days", the rows start at 15 Jun 2026 while the strip shows the newest days.

- Follow the kit: keep the rows as the prototypes show them.
- Change the kit: add to the `Timeline` promise this text: "A log can show its events from newest to oldest. Then the marker of the first event is filled."

## How to open a state

Each page has two kit select fields above the card: "Prototype layout" and "Prototype state".
The address holds the same choice as `#<layout>/<state>`, such as `4-timeline-busy-days.html#c/range`.
The branch has no state pictures. Open the address and use the keys in each section below.

Hover: put the pointer on a step, a day or a button.
Keyboard focus: press Tab. The kit ring shows (1 px of ink with a 2 px gap).
Reduced motion: set the system setting. Each page then changes at once.

## Criteria for the choice

I used these criteria, in this order:

1. The layout works at 390x844, 820x1180 and 1280x800 with no sideways scroll.
2. Each pointer target meets the kit floor of 24x24 px, and 44x44 px for a coarse pointer.
3. The layout uses kit parts and kit rules before a new look.
4. The reader does the task with the fewest actions.
5. The layout needs the fewest kit changes.

## Criterion 1: step row in one line, with Back and Next

Pattern: `onboarding/team-setup-steps`. The pattern `tasks/task-steps` does not exist.
States: `limits` (step 2 open), `start` (no member yet), `blocked` (step 2 blocked), `ready` (last step), `sent`.

| Layout | What it is | When it is right | What it costs |
| --- | --- | --- | --- |
| A. Marks on a line | The kit marks stand on one line. The name and the state word stand under each mark. | The row must stay one line at each width. | A name longer than about 8 characters wraps at 390. |
| B. Plates in a row | Each step is a kit sidebar row: mark at the left, name and state at the right. | Step names are long, and the screen is wide. | The row folds to 2 lines of 2 steps at 820 and 390. |
| C. Underlined cells | Each step has a 2 px line above it. The open step has the accent line. | The page has tabs nowhere else. | The row becomes a vertical list at 820 and 390, and it looks like tabs at 1280. |

**Recommendation: A.** It is the only layout that stays in one line at 390, 820 and 1280, as the criterion asks.

B and C lost because the card content is 440 px wide at 820 and 293 px at 390. They fold at 560 px or less.

Width of layout A at 390: the row is 293 px, so each of the 4 steps gets 73 px.
The step has 4 px of space on each side, twice, so the name has 57 px. The longest name, "1. People", is 55 px at 13 px type.
At 320 the name has 40 px and wraps to 2 lines. The row still stays one line.
With 5 steps at 390 the name has about 43 px, so each name wraps. Keep a row to 4 steps or give short names.

Behaviour:

- Each step is a button. Its name for assistive technology is "2. Limits, Current, step 2 of 4".
- Tab goes through steps 1 to 4, then the fields of the open step, then Back, then Next.
- Left, Right, Up, Down, Home and End move the focus between the steps.
- Next finishes the step, opens the next step and moves the focus to the open step's content.
- Step 1 has no Back. Next stays at the right end.
- Next is off when the step is not ready. One line in the foot says why, or the blocked step says why.
- At 1280 and 820 the steps share one area with the height of the tallest step, so the foot does not move.
- Nothing on this page moves, so reduced motion changes nothing.

Kit rules:

- Step marks and words: "Show each step's state", page Wizard.
- One open step: "Open one step", page Wizard.
- The blocked step, its reason and its Add button: "Name what blocks a step", page Wizard.
- "Send invites" off with a reason above it: "Say why the final action waits", page Wizard.
- The open step's plate: the kit `Wizard` paint for the open step (14% of the accent on the surface).
- Hover: "Change a hover at once", page Motion.
- Back and Next with a chevron each: "Keep the words" and "Let the glyph repeat the verb", page Button labels.
- The fold of the foot at 560 px: "Use the three breakpoints", page Layout and density.
- Focus: "Focus rings", page State set. "Keyboard first", page Accessibility floor.

Notes:

- The line between two marks is a new part. It uses `--border-strong`, and `--signal-solid-success` after a done step.
- The kit gives each button of a card that holds a field the height of the field (50 px). The prototype keeps that.
- Left out from the pattern: the two role cards beside the form, and the number in a circle. The kit mark replaces the circle.

## Criterion 2: final check of each fact

Pattern: `onboarding/team-setup-steps`. Each layout uses the step row of layout A.
States: `ready` (ready to send), `missing` (a step is not done), `sent`.

| Layout | What it is | When it is right | What it costs |
| --- | --- | --- | --- |
| A. Setting rows | The kit `KeyValueList` with setting rows. Each row shows one fact and an Edit control that opens the kit modal. | The reader can correct a fact with one field. | A fact that needs a whole step, such as a file upload, does not fit a modal. |
| B. Facts by step | One group for each step, with a dense `KeyValueList` and a link that opens the step. | A correction needs the whole step. | The reader leaves the check and must come back with Next. |
| C. Tick each fact | The kit `CheckList` with one sentence for each fact. "Send invites" is off until each is ticked. | A rule or a law asks for a confirmation of each fact. | 4 more actions for each send, and a tick does not prove that the reader read the fact. |

**Recommendation: A.** The reader corrects a wrong fact in the row that shows it, and stays on the check.

B lost because each correction takes the reader out of the check. C lost because it adds work to each send.

Behaviour:

- A: a step that is not done shows its row with no value. The row's control opens that step.
- A: "Total each month" has no Edit control, because the page calculates it.
- B: the link says "Edit" for a done step and "Finish" for a step that is not done.
- C: the reason "Tick each fact before you send the invites." stands in the foot while a tick is missing.
- Each layout: in `missing`, the foot says "Finish the 3 steps before you send the invites."
- After the send, a kit success `Callout` replaces the facts, and the foot goes.

Kit rules:

- A: "Change a setting from the row that names it", page Account and settings.
- B and C: the dense rows are the kit `KeyValueList`. The ticks are the kit `CheckList` and `Checkbox`.
- The final action and its reason: "Say why the final action waits", page Wizard.
- Field widths of a third and a half of `--measure`: "Use the measure token", page Layout and density.

Notes:

- At 390 the dense `KeyValueList` wraps a long value, such as an email address. The kit does that, and the prototype keeps it.
- A sandboxed preview frame blocks the submit event of a form. `keepForms` in `src/shell.tsx` sends the event itself, so the kit modal saves there too.

## Criterion 3: steps that wait for the provider

Pattern: `onboarding/setup-steps-card`.
States: `waiting` (the bank acts), `needs-action` (the bank needs you), `your-step`, `running`, `failed`, `done`.

| Layout | What it is | When it is right | What it costs |
| --- | --- | --- | --- |
| A. Wizard with a waiting state | The kit `Wizard` look with a fifth state: a clock, the word "Waiting", and no button. | The product has a wizard and one of its steps waits. | Kit conflict 1: the rule of four states changes. |
| B. Timeline with steps ahead | The kit `Timeline` look. Done steps show their time. The current step and later steps stand on a dashed line. | The reader must see when each done step happened. | Kit conflict 1 and kit conflict 3. It needs new marker looks. |
| C. Steps card | The pattern's card: the steps at the left, the text of the current step at the right. | The card stands on a home page above other cards. | Kit conflict 1, and a new card layout that the kit does not have. |

**Recommendation: A.** It adds one state to a part that the kit has, so it needs the smallest kit change.

B lost because it changes two kit parts. C lost because it adds a layout and shows no more than A.

Behaviour:

- A waiting step says who acts and how long: "A review takes 2 to 3 working days. You have nothing to do now."
- A waiting step has no button, because the reader has nothing to do.
- `needs-action`: the step is "Blocked". The text gives the cause and one action, "Upload". The action goes back to `waiting`.
- `your-step`: one primary button, "Sign". It is busy for 1.2 seconds, then the page shows `done`.
- `failed` opens only from its address. A danger `Callout` says what did not change, and the button is "Try again".
- After each change of state, the focus goes to the text of the current step.
- A: the final action "Sign" is off while the bank acts, and the line above it says why.
- C: at a card content of 560 px or less, the steps stand above the text.

Kit rules:

- Marks and words: "Show each step's state", page Wizard, with kit conflict 1.
- The blocked step: "Name what blocks a step", page Wizard.
- The final action: "Say why the final action waits", page Wizard.
- Each state has a word: "Status labels", page Accessibility floor.
- The busy button: "Busy controls", page State set.
- The clock glyph is the kit `clock`, at the size and the stroke width of the kit's blocked mark.

Notes:

- The waiting mark uses `--text` ink. It is not a signal colour, because a wait is not good news or bad news.
- Left out from the pattern: the info button and its tooltip, Hide and Show, the list of 2 things that come next, the loading states and the removal of the card.

## Criterion 4: strip of busy days above the log rows

Pattern: `settings/audit-log`. The kit has no heat map and no chip that a reader can remove.
States: `all`, `day` (Thu 10 Dec, 12 actions), `range` (1 to 11 Dec), `empty` (Sat 12 Dec, no actions), `start` (the start of the log).
The demo log has 182 days, from Mon 15 Jun 2026 to Sun 13 Dec 2026.

| Layout | What it is | When it is right | What it costs |
| --- | --- | --- | --- |
| A. Thin bars and a date field | One bar for each day: 91 days when the plot is 560 px or wider, else 35 days. A kit `DatePicker` holds the same range. | The reader looks at 3 months at once and types a date often. | Kit conflict 2. A day is 8 to 13 px wide, under the target floor, also on a touch screen. |
| B. Wide bars | One bar for each day, with the date number under it. Each day is 24 px or wider (44 px for a coarse pointer). | The reader works in the last weeks. | It shows 28 days at 1280, 14 at 820 and 7 at 390, so the reader pages often. |
| C. Week columns | One column for each week, one row for each weekday. A cell has one of 4 tones for the number of actions. | The reader looks for busy and quiet times in the whole log. | A tone gives a range, not the number. The kit has no token for count steps. |

**Recommendation: C.** It shows the whole log of 26 weeks in one view at 1280, with one control and with targets that meet the floor.

A lost because of kit conflict 2 and its small targets. B lost because it shows only 7 days on a phone.

Views of layout C: 26 weeks at 1280, 17 weeks at 820, 10 weeks at 390, and 6 weeks on a touch phone.
On a touch phone the plot is 7 rows of 44 px, so it is 308 px tall.
Views of layout B are the last N days, counted back from the newest day. They are not weeks from Monday to Sunday.

Behaviour of each layout:

- A click on a day chooses that day at once. A press and a drag choose a range. Shift with a click sets the other end.
- The strip takes one Tab stop. Left and Right move one day. In C, they move one week, and Up and Down move one day.
- Home and End go to the first and the last day in view. Page Up and Page Down move one view.
- Shift with an arrow key makes the range longer. Enter or Space chooses the day. Escape closes the readout.
- A key that leaves the view pages by one whole view, and the focus stays on the day.
- The readout stands above the day, with the date and the number of actions. Hover and keyboard focus open it.
- On a touch screen, a tap chooses the day and opens its readout.
- Each day is a button with a name such as "Thu 10 Dec 2026, 12 actions" and a pressed state.
- "Earlier days" and "Later days" page the strip. A button at its end stays in place and is off. The focus then goes to the other button.
- When one view holds the whole log (C at 1280), the two buttons do not show.
- The line under the strip names the choice and its number of actions. "Show all days" clears the choice, and the focus goes to that line.
- The rows are the kit `Timeline`, 12 at a time, with the kit `LoadMore` below. See kit conflict 4.
- A day with no actions shows the kit `EmptyState` with "Show all days".
- A: the date field and the strip follow each other. The field has no clear control, so "Show all days" clears both.

Motion: a hover changes at once. The mark of a chosen day changes in 150 ms (`--dur-fast`, `--ease`).
A new view of the strip fades in for 250 ms (`--dur-med`, `--ease-out`). With reduced motion, each change is immediate.
The pattern changes each part in 0 ms. The kit rule "Every visible change is a smooth transition" replaces that.

Kit rules:

- Bars in A and B: the kit chart tones `--chart-accent` and `--chart-accent-hover`. The pointed bar changes tone at once, as the kit chart does.
- The readout: the kit `ui-tip`. "Keep readouts over the page" and "Prefer above the mark", page Charts.
- Touch: "Tap to open or close", page Charts.
- Keyboard: "Provide another access method", page Charts. "Keyboard first", page Accessibility floor.
- Targets: "Minimum target size" and "Tap target on a touch screen", page Accessibility floor.
- B prints the date number under each bar: "Keep every bar labelled", page Charts. Layout A does not, as kit conflict 2 says.
- A month name prints at the first day of the month, only where it fits.
- One control for the range in B and C: "Give each range one control", page Charts.
- The chosen days in A and B: a wash of the kit token `--selected-fill` behind the bars.
- Motion: "Every visible change is a smooth transition", "Match duration to motion", "Change a hover at once", "Use the kit curves" and "Honor reduced motion", page Motion.
- The rows: the kit `Timeline`. The next page: "Add rows with Load more", page Pagination.
- The empty day: "Explain what is missing and show the next step", page Empty states.
- The count in words in each name and readout: "Status labels", page Accessibility floor.
- The nav buttons have no words: "Earn a wordless button", page Button labels. A chevron is a glyph that readers know, and each button has a name.

Notes for layout C:

- The 4 steps are 0, 1 to 4, 5 to 9, and 10 or more. A legend under the strip names them.
- The tones are `--surface-2` with a `--border-strong` edge, `--chart-accent-fade`, `--chart-accent` and `--chart-accent-hover`.
- On the light surface their contrast is 1.2:1 (edge 1.5:1), 2.3:1, 5.3:1 and 8.0:1. The first two are under 3:1.
- So a tone is never the only source: the number is in the readout and in the name of each day.
- A chosen day takes a 2 px ring of `--selected-ink` round its cell. The `--selected-fill` wash was too weak behind a 16 px cell.
- The keyboard focus is the kit ring on the 24 px button, so focus and choice look different.
- The steps were measured in the light theme only. In the dark theme the three chart tones go from dark to light.

Proposed design-system change: 4 count steps for a heat cell (`--chart-step-0` to `--chart-step-3`), because `--chart-accent-fade` and `--chart-accent-hover` have other jobs in the kit. Nearest tokens used: the 4 tones above.

Proposed design-system change: a `HeatStrip` or a calendar heat part in the kit, because the kit has no part with week columns. The prototype builds it from buttons and kit tokens.

Changed from the pattern:

- The pattern's filled chip names and clears the range. The kit has no such chip, so a title and a ghost button "Show all days" do that.
- The pattern leaves the place of "Later days" empty at the newest days. The prototype keeps the button there and turns it off, as the kit `Pagination` does.
- The pattern's off button has a tooltip that says when the log starts. The prototype does not have it.
- Left out: Export, the switch between the company log and the personal log, the filters, the date groups in the rows, and the link from a row to its record.

## Open questions for the owner

1. Kit conflicts 1 to 4 above.
2. The strip takes one Tab stop. The kit page Charts says: "Tab stops on chart marks remain undecided; the kit adds none." The strip is a control, so it needs the stop. Does the owner agree?
3. A tap on a touch screen chooses the day and opens its readout. A range on a touch screen needs a drag. Is that enough for a phone?
4. The kit `LoadMore` moves the focus to new rows only in a table. With the `Timeline` the focus stays on "Load more". Is that right for a log?
5. The buttons "Earlier days" and "Later days" stand in the title row of the card. The card has no header line, because they are not a tool for the whole card. Is that the right place?

## Checks and results

Browser: the Orca headless browser (Chromium), light theme, default accent.

- Layout sweep: each of the 57 layout and state pairs at 390x844, 820x1180 and 1280x800. Result: no sideways scroll, no part outside the window, no cut text. A forced width of 2000 px made the check fail, so the check can fail.
- Step row at 320x700: layout A stays in one line.
- axe-core 4.14.1: each of the 57 pairs at 1280x800 and at 390x844. Result: 0 violations. A forced grey title and a day with no name made it report `color-contrast` and `button-name`, so the scan can fail.
- Keyboard, by hand: the Tab order and the arrow keys of each step row, the modal of the setting rows, and each key of the strip in B and C.
- Pointer, by hand: hover, click, drag and Shift with a click on the strip, the date field of layout A, and the ends of the nav buttons.
- Coarse pointer (device "iPhone 14"): a day is 44 px in B and 46x44 px in C. A bar of A is 8.8 px wide.
- Reduced motion on page 4: a new view of the strip plays no animation, and the mark of a day changes at once. Without the setting, the fade runs.
- Day sizes at a fine pointer: A 7.8 px at 1280, 12.6 px at 820 and 8.4 px at 390. B 25, 31 and 42 px. C 26x24, 24x24 and 26x24 px.
- `ai-slop-detector`: I fixed "Upload again" to "Upload" and "Add team cards" to "Add". I replaced "Show earlier actions" with the kit `LoadMore`.
- The detector still warns about "Show all days". I keep it, because "Show all" can mean all actions or all days.
- Its other warnings are wrong hits: it reads a button with a calculated label as a label of many words.
- The pages make no network request. Each address in a file is an XML namespace, a font licence or a React error link.

Limits:

- axe scanned each state as it loads. It did not scan an open readout, a hover or an open modal.
- axe does not measure the tones of the heat cells. I calculated them by hand, as above.
- No dark theme, no second accent, no Firefox and no Safari. The brief asks for the light theme and the default accent.
- No real phone. The coarse pointer is an emulation.
- `make check` did not run, because the branch changes no kit file.
- This is a self-review. No second person reviewed the prototypes.

## Sources and build

- `src/c1.tsx` to `src/c4.tsx` are the four pages. They import the kit's React parts and the kit CSS from this repository.
- `src/proto.css` holds the layout classes and the new parts. Each of its values is a kit token.
- `src/wizard.tsx` copies the markup and the classes of the kit `Wizard`, because the kit part has no fifth state and no row layout.
- Build from the repository root: `node .design/979c-steps/src/build.mjs`. It needs `npm ci` first.
- The build takes the page head with the embedded fonts from the built `1-wizard-step-row.html`. Keep that file, or set `FONTS_FROM`.
- The names and the amounts are invented demo data.
