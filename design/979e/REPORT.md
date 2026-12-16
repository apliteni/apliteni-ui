# Setup variants

## Round 5

[designer] claude-fable-5-2. This is a self-review. No kit code changed. The coordinator opens the owner round.

The owner answered the 0.254.0 outcome round on the Payout setup showcase at 1280x800 with Check open:

> it's a mess

The owner's picture circles two things. The steps and the final check stand in a narrow left column. The provider details stand on the right with a large empty area under them.

| Part | File | Status |
| --- | --- | --- |
| A, the details in the step | `5-payout-wide/a-in-step.html` | New. |
| B, the details strip | `5-payout-wide/b-strip.html` | New. |
| C, the side column | `5-payout-wide/c-side-column.html` | New. |

`index.html` links the three new files.
Each file renders the kit CSS and the kit React parts of 0.254.0, from `integration/apliteni-ui-979+3` at commit e3b4b4fd.
Each file reads its state from `location.hash`: `#load`, `#waiting`, `#check` or `#blocked`. Each file reads its theme from `?theme=`.
The steps, the fields, Edit, Return to check and Upload work. Start payouts does nothing.
Each file shows "All data is fabricated." once.
The source is `5-payout-wide/src/`. `build.mjs` names the build command.

### What is wrong today

Measured on today's build at 1280x800 with Check open. See `evidence/5-payout-wide-today-check-light-1280.png` and `evidence/round5-checks.json`.

- `PayoutSetup.css` splits the card in two equal columns: `grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)`.
- The card is 758 px wide. So the Wizard gets 338 px.
- In 338 px, "Bank account" and "Identity check" wrap to 2 lines, and the final check takes its phone layout.
- The provider block is 338 px wide and 100 px high in a row of 466 px. So 366 px stay free under it, inside the card.
- "Harbor Bank" and "Check your payout details" have one title rank, side by side.
- Before the upload, the block shows "Sent 14 Dec 2026" although the document is not sent.

### Criteria

I wrote these before the variants.

1. The steps and the open step get the width that they need. No value wraps and no column is narrower than its content, at 1280 px and at 390 px.
2. No box holds an empty area.
3. Each card has one right edge.
4. The provider details stand near the step that waits for the provider.
5. The owner's picks hold: step row B2, final check G, small action P1, and pick B of round rev_b1a727d1a43c.
6. Each part is a kit part, each value is a kit token, and each choice names a kit rule.
7. No page scrolls sideways at 390x844.

### Kit conflict

Only variant C has a conflict. It breaks two rules.

"Choose content width", The page:

> **Rule:** Use the wide column for mostly tables and boards, and the centred column for mostly reading and forms.
>
> **Why:** Tables need space, and reading needs a followable line length.
>
> **Do:** Show every table column at once in the wide column.
>
> **Don't:** Put the same table in the centred column when its last column goes off-screen.
>
> **Except:** A page whose other tabs are wide keeps the wide column on a mostly-form tab. The form stays inside the centred column’s width, a one-third sidebar holds the page’s actions, such as Transfer and Archive, and both become one column from 860px down.

Payout setup is a form page with no tabs. So the rule gives it the centred column, and the Except does not apply.

"End each card of a row at one line", Cards:

> **Rule:** Give the cards of one row one height, and put the last part of each card at its end.
>
> **Why:** Free space under the last part looks like content that did not load.
>
> **Do:** Two summaries, each with its average at its end.
>
> **Don't:** Free space under a card's last row.

In C, the steps card and the side card stand in one row and have different heights.
With one height, the side card gets free space under its last row. That is the Don't, and it is the area that the owner circled.

The two ways:

1. Follow the kit: A or B. The page keeps the centred column and one card.
2. Change the kit: C. Three texts change.
   - "Choose content width" gets one more sentence in its Except: "A setup page with a side card for the provider does the same. The side card keeps `--panel-sm`, and the two cards become one column when the form would be narrower than two times `--panel-sm`."
   - "End each card of a row at one line" gets an Except: "A side card beside a form keeps its own height and starts at the top of the form." The kit story for "Choose content width" shows this today: `stories/guidelines/_the-page.js:112` has `align-items: start`.
   - The Except of "Choose content width" says "both become one column from 860px down". C does not use 860 px. A draft with a media query at 860 px gave the steps card about 430 px at a 900 px screen. There the step names wrapped and the final check took its phone layout. So the row of C wraps by the width of its boxes. I measured the two cards side by side from 1082 px up. C adds no media query, so "Use the three breakpoints" holds.

### A: the details in the step

File: `5-payout-wide/a-in-step.html`.

The card holds only the Wizard, at the full card width. The provider is not a column and not a section.
The Identity check step waits for the provider. So this step holds the provider's facts: its sentence, then Sent and Reference in a kit `KeyValueList`.

Kit rule: "Open one step", Wizard. Its Why is: "The reader sees one step's words and action at a time."
"Show each step's state" gives the step its clock mark, so the row shows at each moment that a step waits.

What it changes in `PayoutSetup.tsx`:

- `div.payout-setup__split`, the `<section>` with the "Harbor Bank" title, and `useId` go.
- The waiting step gets this content: its sentence, then `<KeyValueList rows={PROVIDER} />`.
- `PayoutSetup.css` and its import go. Its name goes from the lists in `react/src/elevation.test.ts:72` and `react/src/story-css.test.ts:137`.
- `PayoutSetup.test.tsx:14` reads the region "Harbor Bank". It changes to read Sent and Reference in the Identity check panel.
- New CSS: none. New class: none.

Cost: at load and at Check the reader does not see Sent and Reference. One tap on Identity check shows them.
A changes pick B of round rev_b1a727d1a43c: the details do not stand beside the steps.

### B: the details strip

File: `5-payout-wide/b-strip.html`.

The card has two kit sections with a full line between them. The first section holds the Wizard at the full card width.
The closing section holds the provider: the name "Harbor Bank", then Sent and Reference with the label above the value.
The strip has the look of a group of final check G. It shows while a step waits for the provider, in each state of the Wizard.

Kit rule: "Split a card into sections with a full line", Cards. The provider's facts and the steps are parts of different kinds in one card.

What it changes in `PayoutSetup.tsx`:

- `div.payout-setup__split`, `PayoutSetup.css` and the two test lists change as in A.
- The Wizard goes into a `CardSection`. A second `CardSection` holds the provider group, and it shows only when `uploaded` is true.
- `PayoutSetup.test.tsx:14` holds if the section keeps `aria-labelledby`.
- New CSS: none.

Kit gap: `WizardCheck` cannot draw this group. Each group needs `onEdit` (`react/src/Wizard.tsx:165`), and the name is always an `h3` (`:174`).
The prototype writes the group with the kit classes `ui-wizard-check`, `ui-wizard-check__group`, `ui-wizard-check__lead`, `ui-wizard-check__name` and `ui-wizard-check__facts`, and an `h2`.
The build has two ways: `WizardCheck` gets an optional `onEdit` and a heading level, or the showcase writes the same markup.

Cost: the strip adds 101 px to the card at 1280 px, and 133 px at 390 px. At Check, a section follows the final action.
At Check, "Harbor Bank" shows two times: as the value of Bank and as the name of the strip.
B changes pick B of round rev_b1a727d1a43c: the details stand under the steps at each width.

The strip stands at the end of the card, not between the step row and the open step. The Wizard has no slot between its row and its panel, and a strip there separates the open step from its name.

### C: the side column

File: `5-payout-wide/c-side-column.html`.

The page takes the container width. The steps have their own card, and the provider has a side card of a fixed width, `--panel-sm`.
The steps never share their card. On a screen of 1280 px, the steps card is 780 px wide and the side card is 320 px wide.
The two cards become one column when the steps card would be narrower than 640 px.
In the Orca browser at a height of 800 px, that is at a screen of 1081 px or less. There the page has a scroll bar of 15 px. With no scroll bar, the rule gives 1065 px or less. I did not measure that case.
In one column, each card keeps the width of the centred column, `--measure`.

Kit rules: "Choose content width", The page, with the changed Except of the kit conflict. "Use the container token" and "Use panel and prose units", Layout and density. "Use two gaps", Spacing, for the gap between the cards.

What it changes in `PayoutSetup.tsx`:

- `main` takes the container width: `--ui-app-main` is `--container` plus the page padding.
- `div.payout-setup__split` becomes a wrapping row of two cards: `<Card>` with the Wizard, and `<Card title="Harbor Bank">` with the `KeyValueList`.
- The `<section>`, its `h2` and `useId` go.
- `PayoutSetup.css` keeps its name. Its two rules become the four rules of `5-payout-wide/src/page.css`: the page width, the row, the steps card and the side card.
- `PayoutSetup.test.tsx:14` changes, because a card with a title is a heading and not a region.
- The side card shows no value before the upload. The prototype shows the dash of the kit for Sent and for Reference.

Cost: two kit texts change. The page stays free under the side card: 270 px at Check, on the page and not in a box.
Two titles of one rank stand in one row, "Harbor Bank" and, at Check, "Check your payout details".
Before the upload, the side card holds two rows with no value. See `evidence/5-payout-wide-c-blocked-light-1280.png`.
No media query sets the width at which the cards join, so that width changes with the scroll bar.
C keeps pick B of round rev_b1a727d1a43c in full.

### The three variants in numbers

Measured at 1280x800 in the light theme. See `evidence/round5-checks.json`.

| Measure | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Width for the steps and the open step | 338 px | 708 px | 708 px | 730 px |
| Lines of the step names | 1, 2, 2, 1 | 1, 1, 1, 1 | 1, 1, 1, 1 | 1, 1, 1, 1 |
| Layout of the final check | Phone | Wide | Wide | Wide |
| Card height at load | not measured | 362 px | 463 px | 362 px and 158 px |
| Card height with the waiting step open | not measured | 262 px | 291 px | 190 px and 158 px |
| Card height at Check | 516 px | 428 px | 529 px | 428 px and 158 px |
| Free area in a box under the provider details | 366 px | 0 px | 0 px | 0 px |
| Provider details in view at load and at Check | Yes | No | Yes | Yes |
| Kit texts to change | 0 | 0 | 0 | 2 |
| CSS rules of the showcase | 2 | 0 | 0 | 4 |

| Variant | When it is right | Cost |
| --- | --- | --- |
| A | The reader needs Sent and Reference only to follow the step that waits. | One tap to see them. Pick B of round 1 changes. |
| B | The reader must see Sent and Reference at each step, and the kit stays as it is. | A higher card, and a section after the final action. Pick B of round 1 changes. `WizardCheck` needs a group with no Edit. |
| C | The owner keeps the details beside the steps on a wide screen. | Two kit texts change. The page is free under the side card. |

### Ideas that I did not build

- A Callout in the step. The mark of the step shows the state one time. A Callout adds a box and a second state mark for two facts.
- A strip between the step row and the open step. See B.
- One wider card with the side column in it. The free area stays in the box. That is the Don't of "End each card of a row at one line".
- Sent and Reference in one line with `KeyValueList columns={2}`. In a draft, the value of Sent stood nearer to the label Reference than to its own label.
- One width for the Bank select and the Account number field. The kit gives a select the width of its longest option: `src/styles/input.css:222`.

### Recommendation

A.

1. It removes the second column, and the second column causes the two things that the owner circled.
2. It puts the provider's facts in the step that waits for the provider. No other part of the page needs them.
3. It is the smallest change: one CSS file goes, no CSS comes, and no kit text changes.

If the owner wants Sent and Reference in view at each step, B gives that with no kit change.
C is right only if the owner keeps the details beside the steps and accepts the two changed kit texts.

### Checks

Design reference: design skill, App screens. The browser was the Orca browser.

- I looked at each of the 45 pictures. No value wraps, no column is narrower than its content, and each card has one right edge.
- Pictures: `evidence/5-payout-wide-<a|b|c>-<load|waiting|check>-<light|dark>-<1280|390>.png`. That is 36 pictures at 1280x800 and 390x844.
- More pictures: `evidence/5-payout-wide-<a|b|c>-blocked-light-1280.png`, `evidence/5-payout-wide-c-check-light-1024.png` with C in one column, and `evidence/5-payout-wide-today-check-light-1280.png` with today's build.
- Measures: `evidence/round5-checks.json` holds 66 cases. In each case the page does not scroll sideways, one step is open, each label has one line, and the full-width blocks of each card end at one edge.
- Widths with no picture: 320, 820, 1024, 1100, 1440 and 2560 px at Check, for each variant. From 820 px up, each step name has one line and each value has one line. C stands in one column at 1024 px and in two columns at 1100 px.
- At 390 px, "Bank account" and "Identity check" have 2 lines in the step row. That is step row B2 on a phone, and today's build does the same.
- At 320 px, "Cedar Tools Ltd" and "0001 2345 4821" wrap in the final check. Today's build does the same. The brief asks for 390 px.
- State pictures at 1280x800, on the Identity check step of A: `evidence/5-payout-wide-a-hover.png`, `-focus.png`, `-dark-hover.png` and `-dark-focus.png`. `evidence/round5-states.json` holds the measured paint. The selected state is the open step in each picture.
- The kit gives a step in the row no pressed paint: `react/src/Wizard.css:101` to `:104` hold the hover rule only. So there is no pressed picture. The states of Edit are in round 4.
- Touch: with a coarse pointer emulated at 390 px, the tap layer of Edit is 44x44 px. The layer goes 9 px past the right edge of the Wizard, and the page does not scroll sideways. Today's build does the same.
- Axe 4.13.0: 39 scans with the WCAG A and AA rules found 0 violations. They cover 3 files, 2 themes, 2 sizes and 3 states, and `#blocked` at 1280x800 in light. They do not cover hover or focus. See `evidence/round5-scans.json`.
- Axe could not read the contrast of the Bank select, because the select has a chevron picture. I measured it: 19.3:1 in light and 16.3:1 in dark.
- Slop detector: each HTML file gets the same 3 warnings as the earlier files, on kit classes that these pages do not use. `page.css` and `build.mjs` pass. `page.tsx` gets 2 warnings. One is on the label "Return to check", which today's showcase has. The other is false, because the detector read the handler code of Upload as its label.
- Design self-check script: it throws the TypeError of round 2. A copy with one guard ran on each file in 3 states at 390, 820, 1440 and 2560 px. Each break is on a kit part and is equal in each variant and at each width: the hidden state words of the step row, the closed steps, the plate of the open step, and Edit at 25x32 px for a fine pointer. No break comes from the layout. See `evidence/round5-self-check.json`.
- Each file is one self-contained HTML file of 0.9 MiB.

Checks that failed in a draft, and what I changed:

- Proximity, A: Sent and Reference in two columns. The list now has one column.
- Width of the steps, C: a media query at 860 px gave a steps card of about 430 px at 900 px. The row now wraps by the width of its boxes.
- Line length, C: in one column the cards were 963 px wide at 1063 px. Each card now keeps `--measure`.

Not checked: a screen reader, a physical device, and axe at widths other than 1280 and 390 px.
`make check` did not run. No kit file changed, and no gate reads `design/`.
The kit keeps the sentence of an open step in a line of 44 characters: `react/src/Wizard.css:71`. So "Harbor Bank checks the document. This usually takes 1 business day." has 2 lines in a wide card. No variant changes this.
I made no diagram and no sketch. The brief asks for prototype pages that render the kit CSS, and the pictures show each layout. The skill `anything-to-sketch` is not installed in this session.
The brief asks for no real bank. "Harbor Bank" comes from the brief, the kit showcase and the owner's picture, so I kept it. A real bank has a near-equal name. The coordinator decides if the showcase name changes.

### Kit rules

- Steps and open step: "Show each step's state" and "Open one step", Wizard.
- Final action and its reason: "Say why the final action waits", Wizard.
- Blocked step: "Name what blocks a step", Wizard.
- A, provider facts in the waiting step: "Open one step", Wizard.
- B, strip: "Split a card into sections with a full line", Cards.
- C, page width: "Choose content width", The page. See the kit conflict.
- C, two cards in a row: "End each card of a row at one line", Cards. See the kit conflict.
- C, widths: "Use the container token" and "Use panel and prose units", Layout and density.
- C, no media query: "Use the three breakpoints", Layout and density.
- C, gap between the cards: "Use two gaps", Spacing.
- Bank select and Account number field: the field width rule of the kit, `docs/components/forms.md#fields`.
- Step row B2, final check G and Edit as P1: the kit rules of rounds 2 and 4.

## Round 4

[designer] claude-fable-5-2. This is a self-review. No kit code changed. The coordinator opens the owner round.

The owner answered round 3 in Amberstone rev_219b81e90721.
The final check is G. That is settled.
For the look of Edit, the owner chose neither F and G nor D and E. The owner's note is:

> rethink the whole rule, propose better

| Part | File | Status |
| --- | --- | --- |
| Proposal 1, the underlined word | `4-small-actions-p1.html` | New. |
| Proposal 2, the small pill | `4-small-actions-p2.html` | New. |

`index.html` links the two new files.
Each file shows the same 4 contexts on one page: the Wizard final check G, settings rows, a table row and a card list.
Each file reads its state from `location.hash`: `#rest`, `#hover` or `#focus`. The named state stands on the first action of each context.
Each file reads its theme from `html[data-theme]` and shows "All data is fabricated." once.
The actions do nothing. The files show the look only.

### Kit conflict

Round 3 quotes the two rules in full: "Choose the button for its task" and "Give accents a job".
The first rule gives a small row action the link button, and `.ui-btn--link` paints accent ink.
The second rule asks for one accented action. "Text ink" says: "The kit has no accent link at rest, so every link in a product looks the same."
The owner refused to keep the first rule as it is. The two ways now are proposal 1 and proposal 2. Each one changes the kit.

### Where the kit shows a small action today

| Place | Source | Look today |
| --- | --- | --- |
| KeyValueList setting rows | `react/src/KeyValueList.tsx:227` | Edit, Add, Change or Request change under the value. Link button `size="sm"`: accent ink, underline, chevron after the word. |
| KeyValueList failed row | `react/src/KeyValueList.tsx:232` | Retry. Link button `size="sm"`: accent ink, underline, no glyph. |
| Card rows | `react/src/CardLayouts.stories.tsx:38`, `:118`, `:119` | Edit or Connect at the row end. Link button `size="sm"`: accent ink, underline, no glyph. |
| Card tools | `react/src/CardLayouts.stories.tsx:90`, `stories/guidelines/Cards.stories.tsx:51` | Hide or Show in the card head. Link button `size="sm"`: accent ink, underline. |
| Button labels guideline | `stories/guidelines/ButtonLabels.stories.tsx:77` | Edit at the row end. Link button `size="sm"`: accent ink, underline. |
| Table rows | `stories/apps/TransactionTables.stories.tsx:121` | Add in the Attachment column. Link button `size="sm"`: accent ink, underline, plus glyph before the word. |
| FirstStart | `stories/apps/FirstStart.stories.tsx` | Read import guide, with `href`. One story shows a link button: accent ink, underline. The other story shows a primary pill. |
| Filter bar | `react/src/FilterBar.tsx:62`, `react/src/Finance.stories.tsx:29`, `react/src/showcases/ProjectDrawer.tsx:80` | Clear. The default is a ghost button `size="sm"`. These two pages set `clearVariant="link"`: accent ink, underline. |
| Wizard final check | `react/src/Wizard.tsx` | The kit Wizard has no Edit. In 979e, D and E show a link button with accent ink and a chevron. F and G show a ghost button with body ink and no mark at rest. |
| Dialog feet | `react/src/Confirm.tsx:25`, `react/src/Modal.tsx:47` | Cancel is a ghost button beside the primary or danger pill: body ink, no box at rest. Close is a ghost icon button `size="sm"`. |
| Dropdown feet | `stories/guidelines/Dropdown.stories.tsx:77`, `src/styles/dropdown.css:674`, `react/src/QuerySearch.tsx:164` | Mark all read is a ghost button `size="sm"`: body ink, no box at rest. Retry is a secondary button `size="sm"`: body ink and an edge. |

So a small action has three looks today: an accent word with an underline in a row, a body-ink word with no mark in a foot, and one small pill in a dropdown foot.
The chevron and the plus show in some rows and not in others.

### Proposal 1: a small action is an underlined word

File: `4-small-actions-p1.html`. The rule replaces "Choose the button for its task".

> **Rule:** Use a pill for a commitment, and a link button for a small action in a row or a group. A link button is a word in body ink with an underline.
>
> **Why:** The underline is the kit's mark for a word that acts, so a small action needs no accent and no box. The accent and the filled pill stay with the one action that commits.
>
> **Do:** Use Edit, Add, or Connect to open a reversible step for one row. Put the word at the end of its row or under the name of its group. Keep its ink under the pointer and let its underline grow to 2px. Use a pill for the final Save or Create. Use a link element for navigation and a button element for a local action.
>
> **Don't:** Do not give a small action the accent, a chevron or a box. Do not use a link button for the main action, a payment, deletion, or another disruptive change. Do not mix forms among peer actions.
>
> **Except:** Put several actions for one object in a menu. Use hold to confirm when the user cannot undo an action. A foot of a dialog or a dropdown keeps its ghost button, because a foot holds only actions. A name that opens its record stays a quiet link with no underline.

How the action reads at rest: the underline, in the type of a control.
The underline has the ink of the word. Its contrast is 16.7:1 in light, and 13.3:1 in dark on a card.

Why it agrees with the two other texts:

- "Give accents a job": the accent has one job on each page, the primary pill. A small action has neutral ink.
- "Text ink": "The link takes body ink, so the underline is the cue at rest." and "On hover the link keeps its ink and its underline grows to 2px". The link button now does the same.

What it changes in the kit:

- `src/styles/button.css`, `.ui-btn--link`: `color` goes from `--accent` to `--text`. On hover and when pressed, the ink stays and `.ui-btn__label` gets `text-decoration-thickness: 2px`. Today the hover ink is `--strong`.
- `react/src/KeyValueList.tsx:227`: `iconRight="chevronRight"` goes.
- `src/styles/tap-zone.css`: `.ui-kv__act` and `.ui-card__end` declare `--tap-clear-x`, and the final check lead does too when it is built. "Edit" is 25 px wide. Without this room, its tap layer is 23x44 px. The Edit of the kit card rows has this gap today.
- Pages: the rule on `docs/components/actions.md`. "Match the shape to the task" on `guidelines/button-labels.md` keeps its text: "Keep a row's Edit underlined." "Text ink" in `docs/foundations.md` gets one line that names the link button.
- Each link button of the kit changes ink with no other edit: the card rows, the card tools, the table Add, Read import guide and the Clear of the two filter bars.
- New class: none.

Cost: a local action and a navigation link look the same at rest, and each link button in the kit changes ink.

### Proposal 2: a small action is a small pill

File: `4-small-actions-p2.html`. The rule replaces "Choose the button for its task".

> **Rule:** Use a pill for each action: the primary pill for the main action, and the secondary pill at `size="sm"` for a small action. Use a link only for navigation.
>
> **Why:** An edge shows that a word is a control before the pointer reaches it. Fill and size rank the actions, so colour does not need to.
>
> **Do:** Use the secondary button at `size="sm"` for Edit, Add, or Connect in a row or a group. Keep one primary pill in each preview. Use a link element in body ink with an underline for navigation.
>
> **Don't:** Do not use a link button for a local action. Do not use a ghost button for a small action in a row, because it has no mark at rest. Do not give a small action the accent or a chevron. Do not mix forms among peer actions.
>
> **Except:** Put several actions for one object in a menu. Use hold to confirm when the user cannot undo an action. A foot of a dialog or a dropdown keeps its ghost button, because a foot holds only actions.

How the action reads at rest: the edge of the pill, `--control-edge`.
The contrast of the edge is 1.5:1 in light, 1.3:1 in dark on a card and 1.5:1 in dark on the page.

Why it agrees with the two other texts:

- "Give accents a job": "secondary or ghost buttons for other actions". The secondary button shows no accent at rest, on hover or when pressed.
- "Text ink": the link button stays for navigation only, and it takes body ink as in proposal 1. So the kit has no accent link at rest.

What it changes in the kit:

- `react/src/KeyValueList.tsx:227` and `:232`: `variant="secondary"`, and the chevron goes.
- `react/src/KeyValueList.css`, `.ui-kv__act`: under a value, `margin-top` goes from `--space-1` to `--space-2`. With no value above it, the pill takes the line of its label through negative block margins.
- `src/styles/card.css:316`: only the link button has negative block margins in a card row. A card row of one line needs the same for a pill, or the row gets higher. The card rows in the file have two lines, so they do not show this.
- `src/styles/button.css`, `.ui-btn--link`: body ink, as in proposal 1.
- `react/src/FilterBar.tsx`: the `link` value of `clearVariant` goes. `ghost` and `secondary` stay.
- Stories: `CardLayouts`, `Cards`, `ButtonLabels`, `TransactionTables`, `Finance` and the `ProjectDrawer` showcase change their variant.
- Pages: the rule on `docs/components/actions.md`. "Match the shape to the task" on `guidelines/button-labels.md` changes its Rule, its Why ("without filling every row with controls") and its Do ("Keep a row's Edit underlined"). "Row actions" in `docs/components/content-and-status.md:82` and the short link button in `docs/foundations.md:625` change too.
- New class: none.

Cost: each row gets a box with an edge of 1.5:1 or less, the rows with a value get higher, and more kit files change.

### The two proposals in numbers

Measured at rest in the light theme. See `evidence/round4-checks.json`.

| Measure | Proposal 1 | Proposal 2 |
| --- | --- | --- |
| Edit, width by height | 25x32 px | 49x32 px |
| G group at 1280 px | 52 px | 60 px |
| G group at 390 px | 84 px | 96 px |
| Settings row with a value at 1280 px | 84 px | 96 px |
| Settings row with a value at 390 px | 128 px | 140 px |
| Settings row with an action only at 1280 px | 61 px | 57 px |
| Table row | 48 px | 48 px |
| Card row at 1280 px | 48 px | 48 px |
| Card row at 390 px | 92 px | 100 px |
| Contrast of the mark at rest, light | 16.7:1 | 1.5:1 |
| Contrast of the mark at rest, dark on a card | 13.3:1 | 1.3:1 |

### The action in each state

Measured on Edit of Bank account at 1280x800 with a real pointer and the Tab key. See `evidence/round4-states.json`.
The paint of `#hover` and `#focus` is equal to the real paint in each file and each theme.

| State | Proposal 1 | Proposal 2 |
| --- | --- | --- |
| Rest | Body ink. Underline. No fill. | Body ink. Edge `--control-edge`. Surface fill. |
| Hover | The ink stays. The underline is 2 px. | Ink `--strong`. Fill `--surface-3`. The edge stays. |
| Pressed | As hover. Scale 0.98. | A darker fill. Scale 0.98. |
| Keyboard focus | A 1 px ring in the ink, 2 px from a band with 8 px of room at each side. | A 1 px ring in the ink, 2 px from the pill. |

### Recommendation

Proposal 1.

1. It gives the kit one mark for each word that acts: the underline. "Text ink" uses this mark already.
2. Its mark at rest has a contrast of 16.7:1. The edge of the pill has 1.5:1 in light and 1.3:1 in dark on a card.
3. The rows keep their height, and the pill stays the form of an action that commits. In G, Start payouts and Back are the only boxes.
4. It is the smaller change: one CSS rule, one prop and the tap room.

It is D and E without the two things that the owner questioned: the arrow and the accent.
What it leaves open: a reader cannot tell a local action from a navigation link at rest. The kit accepts this today, because the two share the link button.

### Checks

Design reference: design skill, App screens. The browser was the Orca browser.

- Sizes and themes: 390x844, 844x390 and 1280x800, light and dark, for each file in each of its 3 states. That is 36 cases. No page scrolls sideways. Each page shows one disclosure. The table does not scroll in its frame. See `evidence/round4-checks.json` and the 12 pictures `evidence/4-small-actions-<p>-<theme>-<width>.png`.
- State pictures at 1280x800: `evidence/4-small-actions-<p>-hover.png`, `-focus.png` and `-pressed.png` in the light theme, and `evidence/4-small-actions-<p>-dark-<state>.png` in the dark theme. The pressed pictures show a real press on Edit of Bank account, because the files have no `#pressed` state.
- Touch: with a coarse pointer emulated at 390 px and 844 px, the tap layer of Edit is 44x44 px in proposal 1 and 47x44 px in proposal 2. In the table, the layer of Add is 44x30 px and 48x30 px. The kit gives a table cell no room down: `.ui-table__act` in `src/styles/tap-zone.css`.
- At 390 px, the kit stacks a card row, so the amount and Edit stand under the name in each proposal: `src/styles/card.css:325`.
- Axe: 24 scans with the WCAG A and AA rules found 0 violations. They cover 2 files, 2 themes, the sizes 390x844 and 1280x800, and the 3 states. See `evidence/round4-scans.json`.
- Each file is one self-contained HTML file of 0.9 MiB.
- Slop detector: each HTML file gets the same 3 warnings as the earlier files, on kit classes that these pages do not use. `proto.css` passes. `small.tsx` gets 1 warning on the label "Start payouts". That label is the final action of G and names its result.

Not checked: a screen reader, a physical device, each width other than those above, axe at 844x390, and the design self-check script, which throws on these files as round 2 says.
`make check` did not run. No kit file changed, and no gate reads `design/`.
The files draw Add with no plus glyph. Neither rule decides the plus of the `TransactionTables` story.
After the checks, one settings row changed its text for the secret scan: "Billing email" with a fabricated address became "Billing contact" with "Billing team". The pictures and `evidence/round4-checks.json` show the old text.

### Kit rules

- Small action: "Choose the button for its task", Actions. Each proposal rewrites it. See the kit conflict.
- Small action: "Match the shape to the task", Button labels.
- Ink of a small action: "Give accents a job", Content emphasis, and "Text ink", Foundations.
- No chevron: "Make a row that opens its record one target", Cards.
- Action to a finger: "Tap target on a touch screen", Accessibility minimums.
- Final check G, the settings rows, the table and the card rows: the kit rules of round 2.

## Round 3

[designer] claude-fable-5-2. This is a self-review. No kit code changed. The coordinator opens the owner round.

The owner answered round 2 in Amberstone rev_2923ad73373c.
The owner chose step row B2 with the Wizard rule exception, so `1-step-row-b2.html` did not change.
The owner did not choose between D and E. The owner's note on D is:

> why do we need that arrow? what rule tells to show it? don't we have a rule that asks to use secondary colour and not accent for such secondary things?

| Part | File | Status |
| --- | --- | --- |
| Final check | `2-final-check-f.html` | New. It is D with a different Edit. |
| Final check | `2-final-check-g.html` | New. It is E with a different Edit. |

`index.html` links the two new files. D and E are not rebuilt.
Each new file reads its state from `location.hash` and its theme from `html[data-theme]`, as D and E do.
Each new file shows "All data is fabricated." once.

### Kit conflict

Two kit rules give Edit two different looks. F and G follow the second rule and break the first.

The first rule is "Choose the button for its task" in `docs/components/actions.md`:

> **Rule:** Use link buttons for secondary navigation or small row actions, and pills for commitments and primary actions.
>
> **Why:** A row gives a small action its context. A visible boundary helps a reader find the action that commits a change.
>
> **Do:** Use Edit, Add, or Connect to open a reversible step for one row. Use a pill for its final Save or Create. Use a link element for navigation and a button element for a local action.
>
> **Don't:** Use a link button for the main action, a payment, deletion, or another disruptive change. Do not mix forms among peer actions.
>
> **Except:** Put several actions for one object in a menu. Use hold to confirm when the user cannot undo an action.

The link button paints `--accent` ink: `.ui-btn--link` in `src/styles/button.css`. So this rule gives Edit the accent.

The second rule is "Give accents a job" on the Content emphasis page, `guidelines/density-and-accents.md`:

> **Rule:** Use at most one primary button per preview, secondary or ghost buttons for other actions, and neutral ink for labels and values.
>
> **Why:** One accented action is easier to find than several competing actions.
>
> **Do:** Make Open payout primary and Copy reference secondary. Keep the amount and date neutral.
>
> **Don't:** Make both actions primary or colour every label and value with the accent.
>
> **Except:** Keep Badge success, pending and danger for their named statuses, and never replace them with the accent. A proposed value's gradient ink may hold the accent (#888).

A third kit text agrees with the second rule. "Text ink" in `docs/foundations.md` says: "The kit has no accent link at rest, so every link in a product looks the same."

The owner has two ways:

1. Follow "Choose the button for its task". Edit stays the link button in accent ink, as in D and E. The chevron can go in this way too.
2. Change the kit for an action beside a primary action. "Choose the button for its task" gets this line:

   > **Except:** Beside a primary action, a small row action is a ghost button in body ink.

   F and G show this way. All other link buttons of the kit keep the accent.

### What changed

Only Edit changed. Each other part of F is D, and each other part of G is E.

| Change | Rule |
| --- | --- |
| Edit has no chevron. | No rule asks for it. It came from the setting rows of the kit `KeyValueList`, where the row link opens another page. "Make a row that opens its record one target" on the Cards page says: "Don't: A name link with a chevron after its text." |
| Edit is the kit ghost button at `size="sm"`. Its ink is `--text`, the body ink. | "Give accents a job": "secondary or ghost buttons for other actions". |
| The box of Edit hangs its 13 px of padding past the edge, so the word stands on the edge. | The kit does this for a ghost button in a dropdown foot: `.ui-dropdown__foot > .ui-btn--ghost` in `src/styles/dropdown.css`. |
| Start payouts stays the one primary button. | "Give accents a job": "at most one primary button". |

These parts of Edit did not change: one Edit for each group, the names "Edit Business", "Edit Bank account" and "Edit Schedule", the 44 px tap layer and the kit focus ring.
In `#check`, the accent now has two jobs only: the fill of Start payouts and the mark of the current step.

### Why the ghost button, not the quiet link

1. Edit opens a step on the same page. "Choose the button for its task" says: "Use a link element for navigation and a button element for a local action." The quiet link is a link for navigation.
2. "Give accents a job" names the ghost button.
3. At rest, each of the two shows a word in neutral ink with no box and no underline. "Text ink" says of the quiet link: "Only its place tells it from text, as with a nav row or a table cell link." The ghost button has the type of a kit control, 13 px medium. Under the pointer it shows a fill, and when pressed it shows a darker fill and gets smaller. The quiet link shows only a 1 px underline under the pointer and has no pressed state.

What the ghost button costs: at rest, only the verb and the place of Edit show that it is an action.
In G at 844 px and 1280 px, Edit stands under the group name with the type of a fact label.
If Edit needs a mark at rest, the kit's secondary button has an edge, and "Give accents a job" names it too.

### Edit in each state

Measured on Edit of Bank account at 1280x800. See `evidence/round3-states.json`.

| State | Light | Dark |
| --- | --- | --- |
| Rest | Ink `rgb(26, 30, 39)`. No fill. | Ink `rgb(233, 231, 240)`. No fill. |
| Hover | Ink `rgb(12, 14, 19)`. Fill `rgb(238, 240, 245)`. | Ink `rgb(255, 255, 255)`. Fill `rgb(45, 41, 60)`. |
| Pressed | Fill `rgb(205, 210, 220)`. Scale 0.98. | Fill `rgb(69, 63, 92)`. Scale 0.98. |
| Keyboard focus | A 1 px ring in the ink, 2 px from the box. No fill. | The same. |

In F, the focus ring ends 3 px above the line under the group name.
In G, the focus ring starts 1 px under the line box of the group name and does not touch its letters.
A click on Edit of Bank account opens the Bank account step, puts the focus in the Bank field and shows Return to check.

### Checks

Design reference: design skill, App screens. The browser was the Orca browser.

- Sizes and themes: 390x844, 844x390 and 1280x800, light and dark, for each new file in each of its 5 states. No page scrolls sideways. Each page shows one disclosure. See `evidence/round3-checks.json`, `evidence/round3-states-sizes.json` and the 12 pictures `evidence/<file>-<theme>-<width>.png`.
- State pictures: `evidence/<file>-rest.png`, `-hover.png`, `-pressed.png` and `-focus.png` at 1280x800 in the light theme, and `evidence/<file>-dark-<state>.png` in the dark theme.
- Touch: with a coarse pointer emulated at 390 px and 844 px, the tap layer of Edit is 47x44 px.
- Axe: 8 scans with the WCAG A and AA rules found 0 violations. They cover 2 files, 2 themes and the sizes 390x844 and 1280x800 in `#check`. They do not cover hover, focus or pressed. See `evidence/round3-scans.json`.
- Each new file is one self-contained HTML file of 0.9 MiB.
- Slop detector: each new HTML file gets the same 3 warnings as D and E, on kit classes that these pages do not use. `proto.css` passes. `wizard.tsx` gets the same 2 false warnings as in round 2.

Not checked: a screen reader, a physical device, each width other than those above, and the design self-check script, which throws on these files as round 2 says.
`make check` did not run. No kit file changed, and no gate reads `design/`.

### Kit rules

- Edit: "Give accents a job", Content emphasis. See the kit conflict.
- Edit: "Choose the button for its task", Actions. See the kit conflict.
- Edit with no chevron: "Make a row that opens its record one target", Cards.
- Edit to a finger: "Tap target on a touch screen", Accessibility minimums.
- Each other part: the kit rules of round 2.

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
