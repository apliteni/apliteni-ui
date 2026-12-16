# Setup variants

## Round 2

[designer] claude-fable-5-2. This is a self-review. No kit code changed. The coordinator opens the owner round.

The owner answered round 1 in Amberstone rev_b1a727d1a43c. This round answers the step row and the final check.

| Part | File | Status |
| --- | --- | --- |
| Step row | `1-step-row-b2.html` | New. It is B with no state word under a step name. |
| Final check | `2-final-check-d.html` | New. |
| Final check | `2-final-check-e.html` | New. |
| Waiting steps | `3-waiting-steps-b.html` | The owner chose it in round 1. It did not change. |
| Dark picture | `4-dark-picture-fill-b.html` | The owner chose it in round 1. It did not change. |

`index.html` links the three new files.
Each new file reads its state from `location.hash`: `#step`, `#blocked`, `#check`, `#waits` or `#change`.
Each new file takes its theme from `html[data-theme]`, and `?theme=dark` sets it at load.
Each new file shows "All data is fabricated." once.
The two final check files show step row B2.
The `#check` state of `1-step-row-b2.html` shows final check D.

### Kit conflict

The owner's answer for the step row breaks one kit rule.
The brief asks for `1-step-row-b2.html`, so the file shows the answer. No guideline page changed.
The rule is "Show each step's state" on the Wizard page:

> **Rule:** Give each step one of four states, done, current, blocked or to do, with a mark and a word.
>
> **Why:** A shape and a word keep the state clear without colour.
>
> **Do:** Show a check in a grey circle and the word Done, with no text that says the step is complete.
>
> **Don't:** Show the state with colour alone.

The owner has two ways:

1. Follow the kit. Keep `1-step-row-b.html`, with the state word under each step name. A build of this way also needs the current step correction below.
2. Change the kit for the step row only. The vertical wizard keeps its words. The rule gets this line:

   > **Except:** A step row shows the mark with no word. The word stays as the step's name for a screen reader.

### Step row B2

- A step shows its mark and its name. The state word is not visible.
- The word stays in the markup after the name, with the kit class `ui-sr`. This class hides text from view only.
- The button keeps the name that the kit `Wizard` gives it, such as "2. Bank account, Current, step 2 of 4".
- Each state has its own mark shape: a check, a ring with a dot, an alert sign or an empty ring.
- All other parts are B.

### Current step defect

In round 1, the fill showed the open step, and the current mark showed the first step that was not done.
In `#waits`, the open step is Check and the first step that is not done is Bank account. So the two marks disagreed.
Now the open step is the current step. It takes the current mark, the fill and `aria-current="step"`.
A blocked step that is open keeps its alert mark.
A step that is not open shows Done when the reader reached it and its facts are complete. If not, it shows To do.
`evidence/round2-checks.json` holds 90 cases: 3 files, 2 themes, 3 sizes and 5 states. In each case the title of the screen, the fill, the current mark and `aria-current` name one step.
`evidence/1-step-row-b2-state-*.png` shows the five states.
The four wizard files of round 1 are not rebuilt, so they keep the defect.

### Final check D and E

The owner's note names no element. These numbers from the round 1 files at 1280x800 are my reading of it:

- In C, a group name stood 17 px under the step title and 34 px above its first label. So the name stood nearer to the title than to its own facts.
- In C, a group name was 18 px bold. The step title is 23 px semibold, and 19 px semibold on a phone. So two titles of almost one size stood together.
- In C, a value stood 13 px under its label and 26 px above the next label.
- In B, six Edit links stood under six values. The step was 541 px high at 1280 px and 753 px high at 390 px.

I wrote these criteria before I made D and E:

1. Each name stands nearest to the thing that it names: a label to its value, a group name to its facts.
2. The values are the strongest text under the step title. A group name stays below the step title at each width.
3. Each group has one Edit, and its place shows which group it changes.
4. Each part is a kit part with kit tokens.
5. No page scrolls sideways at 390x844, 844x390 and 1280x800.

D and E share three decisions:

- A group name is 15 px semibold in the display face. This is the look of the kit's drawer group title. It is the only kit title size below the step title at each width.
- A fact is a row of the kit `KeyValueList` in its `strong` form: a 13 px medium label and a 15 px semibold value in the strong ink.
- Edit is the kit link button with a chevron, as in the kit's setting rows. Its name for a screen reader is "Edit Business", "Edit Bank account" or "Edit Schedule".

| | D | E |
| --- | --- | --- |
| Layout | One column at each width. | One row for each group. On a phone, the name stands above its two facts. |
| Group name | It stands on a line across the card. | It stands at the start of the row, with no line. |
| Label and value | The label stands beside its value. All six values start on one edge. | The label stands above its value. Two facts stand side by side. |
| Edit | At the end of the name's line. | Under the group name. On a phone, at the end of the name's line. |
| Gaps at 1280 px | Name to first fact 22 px. Fact to fact 13 px. Group to group 38 px. | Label to value 11 px. Group to group 33 px. |
| Gaps at 390 px | The same as at 1280 px. | Name to label 17 px. Label to value 7 px. Group to group 33 px. |
| Height of the step, with its title | 439 px at 1280 px and 435 px at 390 px. | 289 px at 1280 px and 381 px at 390 px. |
| Lines | One under each group name. | None. |
| When it is right | The reader checks the values down one edge. A long value has the full row. | The values are short, and the check must fit a small screen. |
| What it costs | It is the higher of the two. At 1280 px, Edit stands 554 to 592 px after the end of its group name. | A long value wraps in a cell of half the width. The eye moves across, then down. |

The gaps in the table are the distances between text boxes. A token gap is smaller, because a line is higher than its text.

Why B and C lost: the owner's note is "something feels odd. Rethink the spacing and hierarchy".

Why D has its values:

- The line under the name follows "Header and group dividers" on the Drawers page. The name's row holds a tool, as "Draw a header line for a card tool" on the Cards page asks.
- The line stands 12 px under the line of the name, the step of the kit's header line. At 8 px the focus ring of Edit touched the line.
- The rows stand apart with space alone, as "Separate a short list with space" on the Cards page says.

Why E has its values:

- The name and its Edit are one block at the start of the row. So the reader finds a group and its action on one edge.
- The line of a label and the line of its value stand 8 px apart, the kit's inner gap. The name and its Edit stand 8 px apart too, so Edit and the values share one baseline. At 4 px the focus ring of Edit crossed the group name.
- Groups stand 32 px apart, the kit's group gap. No line is necessary, because the gap between groups is three times the gap in a group.
- On a phone, the facts stand 16 px under the name and a value stands 4 px under its label. So a label stays nearer to its value than to the group name.

### Kit gaps for a build

- The kit has no title rank for a group below a card section's title. D and E use the look of the drawer's group title.
- The kit `KeyValueList` puts a label above its value only in its two-column form at 560 px and below. E does it at each width.
- The kit `Wizard` keeps the open step and the current step apart. The step row makes them one.
- The step row itself stays a proposal from round 1.
- Prototype CSS proposes these changes with kit tokens only. It is not a shipping showcase exception.

### Checks

Design reference: design skill, App screens. The browser was the Orca browser.

- Sizes and themes: 390x844, 844x390 and 1280x800, light and dark, for each new file. No page scrolls sideways. Each page shows one disclosure. See `evidence/round2-checks.json` and the 18 pictures `evidence/<file>-<theme>-<width>.png`.
- State pictures: `evidence/<file>-hover.png`, `-focus.png` and `-pressed.png` at 1280x800, light. The step row pictures use the Schedule step. The final check pictures use Edit of Bank account. `evidence/round2-states.json` holds the measured state of each picture.
- Axe: 60 scans with the WCAG A and AA rules found 0 violations. They cover 3 files, 2 themes, 5 states and the sizes 390x844 and 1280x800. They do not cover hover, focus or pressed. See `evidence/round2-scans.json`.
- Touch: with a coarse pointer emulated at 390 px and 844 px, the tap layer of Edit is 47x44 px. A step button is 77x84 px at 390 px and 182x68 px at 844 px.
- Each new file is one self-contained HTML file of 0.9 MiB.
- Slop detector: each new HTML file gets 3 warnings. All 3 are on kit classes that these pages do not use: `.ui-proposed__text`, `.ui-hero__title .grad` and `.ui-drop--page`. `proto.css` passes. `wizard.tsx` gets 2 warnings for multi-word buttons. Both are false, because the detector read the handler code of a button as its label.

The design self-check script throws `TypeError: Cannot read properties of undefined (reading 'trim')` on each new file.
I ran a copy with one guard on that line, at 390, 820, 1440 and 2560 px in the light theme. See `evidence/round2-self-check.json`.
The copy reports no sideways scroll, no block off the grid and no word count above 80. It reports these breaks, and each one stays:

- Item 7, collapsed: the three steps that are not open. "Open one step" on the Wizard page asks for this.
- Item 10, two container styles: the card and the fill of the open step. The fill is the mark of the open step.
- Item 12, cut text: the four state words that `ui-sr` hides from view. This is the intent.
- Fitts, Edit at 49x32 px: this is the size for a mouse. A finger gets the 44 px layer of "Tap target on a touch screen" on the Accessibility minimums page.

The self-review found four defects, and each one is corrected:

1. In E, the focus ring of Edit crossed the group name. The name and Edit now stand 8 px apart.
2. In D, the focus ring of Edit touched the line under the group name. The line now stands 12 px under the name.
3. With a coarse pointer, the tap layer of Edit was 42 px high. The block of the group name now declares the room for 44 px.
4. In E on a phone, a label stood nearer to the group name than to its value. The gaps are now 16 px and 4 px.

App screens checks that are not a yes:

- Check 5, no reason beside a button: the reason above Start payouts stays. "Say why the final action waits" on the Wizard page asks for it.
- Check 8, no control in a row of facts: in E, Edit stands in the row of its group. The brief asks for one Edit for each group.
- Check 10, no line between blocks: D draws a line under each group name. E draws none.

Not checked: a screen reader, a physical device, and each width other than those above.
`make check` did not run. No kit file changed, and no gate reads `design/`.

### Kit rules

- Step state: "Show each step's state", Wizard. See the kit conflict.
- Open step: "Open one step", Wizard.
- Reason above Start payouts: "Say why the final action waits", Wizard.
- Blocked step: "Name what blocks a step", Wizard.
- Line under a group name in D: "Header and group dividers", Drawers, and "Draw a header line for a card tool", Cards.
- Rows of facts: "Separate a short list with space", Cards.
- Label beside its value in D: "Spaced label rows", Drawers.
- Gaps: "Use two gaps" and "Keep a title on its block", Spacing.
- Ink of labels and values: "Use body ink", Labels and titles.
- Edit: "Tap target on a touch screen", Accessibility minimums.

## Round 1

[designer] gpt-6-astra. This self-review covers the kept prototypes only. No kit code changed. The coordinator opens the owner round.

Open `index.html`. Each prototype accepts `?theme=light` or `?theme=dark`.

| Part | Kept files | Difference |
| --- | --- | --- |
| Step row | `1-step-row-a.html`, `1-step-row-b.html` | A scrolls to the current step. B keeps all names visible. |
| Final check | `2-final-check-b.html`, `2-final-check-c.html` | B edits each fact. C groups facts in columns on wide screens. |
| Waiting steps | `3-waiting-steps-b.html`, `3-waiting-steps-c.html` | B places details beside the steps. C places details first. |
| Dark picture | `4-dark-picture-fill-b.html`, `4-dark-picture-fill-c.html` | B uses surface-2. C uses bg-elevated. Both keep the original light fill. |

Each prototype shows one small disclosure that all data is fabricated.

Waiting steps use Done, Current, Blocked and To do, as the Wizard guideline and component specify.
Both waiting variants name the extra state Waiting for provider.
This extra state remains a proposed extension to the kit.

The picture dialogs reserve space inside the viewport edges, including the scrollbar edge.
The final check layouts have no design change.
The build and index include only the kept variants. The cut files remain unchanged.

Design reference: design skill, App screens. The review uses this repository's kit and existing tokens.
Prototype CSS proposes component changes. It is not a shipping showcase exception.

### Checks

The new evidence covers 390×844, 844×390 and 1280×800 in both themes.
See `evidence/kept-checks.json` for viewport, disclosure, current-step and dialog measurements.
Screens with those widths show the rebuilt files. Older evidence outside these widths belongs to the previous review.
All eight files remain self-contained and below 5 MiB.
Physical device and screen-reader checks remain for implementation.

`stories/story-css.test.js` passes all 26 tests.
`react/src/story-css.test.ts` passes after restoring access to its installed test dependency.
After building React, `make check` stops at four failures in selector-list, react-types and guideline refs tests.
The prototype changes do not modify those files. Full repository verification is incomplete.
The design self-check script throws a TypeError when it reads `trim` from an undefined value.
The rendered self-review found no further defect in the requested fixes.
Axe reports no WCAG A or AA violations in the eight initial views at 390×844, in both themes.
This scan does not cover every interaction state.
