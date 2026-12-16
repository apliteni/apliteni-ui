# New parts: three looks for each

[designer] claude-fable-5-2. This is a self-review. No kit code changed. The coordinator opens the owner round.

Issue: https://github.com/apliteni/apliteni-ui/issues/979, section "Add new components", slice f.
The owner accepted the scope in round rev_bb6ef339107d with the note "Remember to show human first".
So this branch holds only pictures and prototypes. Nothing is built until the owner picks one look for each part.

`index.html` shows one picture of each look and links each state.

## Kit conflict

Three looks break a kit rule. Each of the three has a look in the same part that follows the kit.

### Coachmark A and B: "Leave pages closed", The page (`guidelines/the-page.md`)

> **Rule:** Show the page uncovered until the reader chooses to open something.
>
> **Why:** An overlay on arrival interrupts reading and can move keyboard focus.
>
> **Do:** Let the reader open a menu or dialog.
>
> **Don't:** Open one automatically when the page loads.
>
> **Except:** When a session ends mid-work, open a sign-in dialog over the page, keep its shell and title, and show skeletons for its data until sign-in.

The scope says: "The app decides when it shows". So a tip can show when the page loads.
A and B float over the page. At 1280 px they cover the end of the first row of the list. At 390 px they cover the first row.
They take no keyboard focus. C stands in the page flow and covers nothing.

### Coachmark B: "The inverse surface", Foundations (`docs/foundations.md`)

> **One bar can take the other theme.** The `--inverse-*` tokens are the other theme's ground and
> inks: a near-black bar on a light page, and a white bar on a dark page. The selection bar uses
> them. Use them only for one bar that must stand out from the page.

B paints the tip with the `--inverse-*` tokens. A tip is not a bar.

### AssistantDock B, the small window: "One-record drawer", Drawers (`guidelines/drawer.md`)

> **Rule:** Open a drawer to view or change one record without leaving its list.
>
> **Why:** Closing the drawer returns the user to the opened row.
>
> **Do:** Open one for a quick edit, a new key, a filter, or a peek at a row’s detail.
>
> **Don't:** Open one for a long form, several steps, or a view with its own address and Back.
>
> **Except:** A two-answer question uses confirm, not a drawer.

B opens the small window as the kit `Drawer`. The assistant is not one record, and it has its own page.
The full page of B has no conflict.

### The two ways

1. Follow the kit.
   - Coachmark: pick C.
   - AssistantDock: pick A or C. Or pick B for the full page, with the small window of A or C.
2. Change the kit. The exact changed text:
   - Coachmark A or B. "Leave pages closed" gets a second sentence in its Except: "A coachmark can show when the page loads. It takes no keyboard focus, and Escape or its close button closes it."
   - Coachmark B also. The last sentence of "The inverse surface" becomes: "Use them only for one bar or one coachmark that must stand out from the page."
   - AssistantDock B. "One-record drawer" gets a second sentence in its Except: "The assistant can open in a drawer beside the page that the question is about, and its own page keeps the list of conversations."

## The files

| Part | Files | State ids |
| --- | --- | --- |
| RangeSlider | `1-range-slider-a.html`, `1-range-slider-b.html`, `1-range-slider-c.html` | `estimate`, `moved`, `disabled`, `states` |
| ChoiceCard | `2-choice-card-a.html`, `2-choice-card-b.html`, `2-choice-card-c.html` | `choice`, `three`, `no-access`, `preview`, `states` |
| RowCard | `3-row-card-a.html`, `3-row-card-b.html`, `3-row-card-c.html` | `rows`, `single`, `states` |
| Tile | `4-tile-a.html`, `4-tile-b.html`, `4-tile-c.html` | `tiles`, `tile-setup`, `tile-on`, `four`, `states` |
| Coachmark | `5-coachmark-a.html`, `5-coachmark-b.html`, `5-coachmark-c.html` | `tip-open`, `tip-with-link`, `dismissed`, `states` |
| AssistantDock | `6-assistant-dock-a.html`, `6-assistant-dock-b.html`, `6-assistant-dock-c.html` | `empty`, `thinking`, `answering`, `answered`, `error`, `history`, `launcher`, `window`, `window-conversation`, `states` |

All paths are in `design/979f/` on the branch `design/979f-variants`. The branch is a carrier. It is never merged.

- Each file is one variant and is self-contained. The largest file is 955 KB.
- Each file renders the kit CSS and the kit React parts of 0.255.0, from `main` at commit 46eed9c7.
- Each file reads its state from `location.hash`, at load and on each change of the hash. The three files of one part have the same state ids.
- Each file reads `?theme=dark` or `?theme=light` for a capture. Without it, the file keeps `data-theme` as the host page sets it.
- The state `states` is a sheet. It shows the new part one time for each interactive state, with the name of the state under each frame.
- Each page shows "All data is fabricated." one time.
- The source is `src/`. `src/build.mjs` names the build command. `src/proto.css` holds each style of the prototypes, with the class prefix `px-`.
- `screen.png` is a picture of `index.html`.
- `evidence/` holds 93 pictures and the logs of the checks. The pictures of one file are:
  - `<file>-light-1280.png`, `<file>-dark-1280.png` and `<file>-light-390.png`: the main state. The main states are `moved`, `three`, `rows`, `tile-on`, `tip-with-link` and `answered`.
  - `<file>-second-light-1280.png`: a second state. The second states are `disabled`, `preview`, `single`, `tile-setup`, `tip-open` and `window-conversation`. AssistantDock also has `<file>-second-light-390.png`.
  - `<file>-states.png`: the state sheet, with rest, hover, keyboard focus, pressed, disabled and the states of the pattern.

What works in each file: the slider moves by pointer and by keys. A card action shows busy and then a toast. A row shows a toast. A tile opens its setup, and Turn on sets the On mark. The tip closes. The message box sends a question, and the steps and the answer arrive. Stop, Retry, History, New chat, Open page and Collapse work.
The app of the future gives the answers. The prototype holds one fixed answer.

## Criteria

I wrote these before the variants.

1. Each part is made of kit tokens and kit parts. A sketch value is never a token.
2. Each look holds the accepted scope of its part, and the states of its pattern.
3. No page scrolls sideways at 390x844, 844x390, 820x1180, 1280x800 and 1920x1080.
4. A state never shows by colour alone, and the keyboard reaches each control.
5. The picture comes first: each look shows in one picture, with little grey and little text.
6. The three looks of one part differ at first sight.

## 1. RangeSlider

One handle picks one value. The input is a native `input type="range"`, so the arrow keys, Home and End work. Page Up and Page Down move 10 steps.
The input is 44 px high and transparent, and a handle of 24 px height is drawn under it. The value text for a screen reader is the amount with the earnings.

| Look | Picture | The look | Kit rule and page |
| --- | --- | --- | --- |
| A, switch paint | ![A](evidence/1-range-slider-a-light-1280.png) | The label and the value stand above the track. The filled part of the track has the accent, as the kit `Switch` has when it is on. The handle is the round knob of the switch. The facts stand in a `KeyValueList`. | "Separate a short list with space", Cards. "Tap target on a touch screen", Accessibility minimums. |
| B, grip handle | ![B](evidence/1-range-slider-b-light-1280.png) | The label is hidden. The value floats above a wide handle that has the grip glyph. The track has ink, not the accent. The facts stand in a `StatBand`. | "Use a stat band", Charts. "Name every control", Microcopy and tone. |
| C, meter with steps | ![C](evidence/1-range-slider-c-light-1280.png) | The earnings lead as one large figure. The track is the kit meter: 6 px, with its fade. Marks under the track name each step of the yield. The handle is a thin bar. | "Status labels", Accessibility minimums: each step has its number in words. |

All three follow "Focus rings" (The full state set), "Disabled control legibility" and "Keyboard first" (Accessibility minimums).

| Look | When it is right | What it costs |
| --- | --- | --- |
| A | The slider stands in a form with other fields. | It is the plainest look. The accent on the track competes with a primary button on the same card. |
| B | The slider is the one control of a card, and the value is the message. | The label is hidden, so the card title must name the value. The floating value needs 40 px of free space above the track. |
| C | The value has steps that the reader must see, such as a yield. | The meter paint is a data colour on a control. The thin handle is the smallest drawn target of the three. |

## 2. ChoiceCard

A choice has a picture, a name with a badge, up to 3 facts and its own actions. The card is not a control. Only its buttons take a press.
The first card has the one primary button. The state `no-access` shows the reason and a link in place of the actions. The state `preview` shows a form beside a card that changes as the reader types.

| Look | Picture | The look | Kit rule and page |
| --- | --- | --- | --- |
| A, soft cards | ![A](evidence/2-choice-card-a-light-1280.png) | Each choice is a soft card. The picture stands on a tinted band at the top of the card. The facts are plain lines. The actions stand at one line at the end of each card. | "Give an overview block a soft card" and "End each card of a row at one line", Cards. |
| B, flat columns | ![B](evidence/2-choice-card-b-light-1280.png) | No card. Each choice is a column on the page. The picture stands in a frame. Each fact is a label above its value, and the facts stand in one row. | "Leave the page's own content flat", Cards. |
| C, one raised card in columns | ![C](evidence/2-choice-card-c-light-1280.png) | One raised card holds all choices as columns with a line between them. The picture is small. The facts are rows with lines, and the rows of all columns stand at one height. | "Raise the head of a detail page", Cards: the choice is the one prompt of the page. "Draw lines between rows that a reader compares", Cards. "Never nest cards", The page. |

All three follow "Emphasize one action" (The page).

| Look | When it is right | What it costs |
| --- | --- | --- |
| A | The picture carries the choice, and each choice is a different kind of thing. | It is the highest look: 454 px for three cards at 1280 px. |
| B | The choice is the only content of the page. | Without a box, a long name or a second action makes the columns look uneven. |
| C | The reader compares the same facts across the choices. | The picture is small. From 860 px down the columns become one column, and the comparison across is lost. |

## 3. RowCard

The whole row is one link. A row has a glyph in a wash, a title, an optional second line and badge, and a chevron at its end.
A row that is not available is not a link. It has no chevron, and it shows the reason in its second line.

| Look | Picture | The look | Kit rule and page |
| --- | --- | --- | --- |
| A, link cards | ![A](evidence/3-row-card-a-light-1280.png) | Each row is a soft card that is a link, as the kit `Card` with `href`. The glyph stands in a round disc with an edge. The card lifts under the pointer. | "Make a row that opens its record one target", Cards. |
| B, open rows in a flat group | ![B](evidence/3-row-card-b-light-1280.png) | No box. Each row is the kit open row. The glyph stands in a round grey disc. Under the pointer the row takes the band of a table row. | "Make a row that opens its record one target" and "Leave the page's own content flat", Cards. |
| C, option boxes | ![C](evidence/3-row-card-c-light-1280.png) | Each row is a box with the 6 px corner of a kit choice block. The glyph stands in the kit icon chip, which is a rounded square with the accent wash. | "Control corners", Foundations: "A pill starts an action, and a box holds an option". "Never nest cards", The page: a choice block is a control. |

The glyph in a wash follows the Except of "State and action" (Iconography): the glyph shows a thing, such as a bank or a card.

| Look | When it is right | What it costs |
| --- | --- | --- |
| A | Few rows, and each row is a large choice. | It has the most edges: one box for each row. |
| B | A list of 3 or more rows, or a row under a form. | The row has no edge at rest. Only the chevron shows that it opens. |
| C | The rows are options of one choice, such as a payout method. | The chip is a rounded square, not the round wash of the scope. Each row has an accent mark, so a primary button on the same page is not the only accent. |

## 4. Tile

A tile is a button with a glyph, a name and one line. A press opens the setup of the rule in a kit `Modal`. A tile that is on shows the On mark.
A tile that is not available is a disabled button, and its line gives the reason.

| Look | Picture | The look | Kit rule and page |
| --- | --- | --- | --- |
| A, option boxes in a soft card | ![A](evidence/4-tile-a-light-1280.png) | A soft card with a title holds the tiles. Each tile is a box with the 6 px corner of a kit choice block, with the glyph above the name. On is a green badge in the top corner. | "Never nest cards", The page: a choice block is a control, not a card. "Status labels", Accessibility minimums. |
| B, link cards under a title line | ![B](evidence/4-tile-b-light-1280.png) | No frame. The title stands on a line, as the title of a flat group. Each tile is a soft card with the glyph beside the name. On is the circled check with the word "On". | "Stand a flat group's title on a line", Cards. "State and action", Iconography: a circled glyph is a state. |
| C, columns of one card | ![C](evidence/4-tile-c-light-1280.png) | One soft card with a title. The tiles are columns with no box. Under the pointer a tile takes a grey band. On is a green badge after the name. | "Never nest cards", The page. "Draw a header line for a card tool", Cards: the title row has no tool, so it has no line. |

All three follow "Disabled control legibility" (Accessibility minimums) and "Interrupt with a question" (Component choice): the short setup form is in a modal.
The tiles stand in one row above 860 px, in 2 columns from 860 px down, and in one column from 560 px down. C becomes one column of rows from 860 px down.

| Look | When it is right | What it costs |
| --- | --- | --- |
| A | The tiles must look like things to press. | A box in a box: the most edges of the three. |
| B | The group is the main content of the page. | It has no framed box. The scope names "a framed box with a heading". |
| C | The group is one block beside other blocks, and it must stay quiet. | At rest a tile has no edge, so it does not look like a button until the pointer is on it. |

The kit already uses the word "tile" for an option of the `Segmented` control. A part with the name Tile gives the word two meanings.

## 5. Coachmark

A tip names one part of the screen. It has a title, one sentence, a close button and an optional link.
The tip has `role="note"`, and the part that it names has `aria-describedby`. The tip takes no focus when it shows. Its close button is the next Tab stop after the part.
Escape closes the tip. When the tip closes, the focus goes back to the part.

| Look | Picture | The look | Kit rule and page |
| --- | --- | --- | --- |
| A, floating panel with an arrow | ![A](evidence/5-coachmark-a-light-1280.png) | The paint of a kit floating panel. An arrow points at the part. | "Open a panel at its control", Component choice. Kit conflict: "Leave pages closed". |
| B, inverse note with a line | ![B](evidence/5-coachmark-b-light-1280.png) | The other theme's ground: black on a light page, white on a dark page. A line with a dot joins the tip to the part. | Kit conflict: "Leave pages closed" and "The inverse surface". |
| C, accent card with the new-item dot | ![C](evidence/5-coachmark-c-light-1280.png) | The tip is a kit accent card in the page flow, under the title row. The kit new-item dot marks the part. | "Leave pages closed", The page: the tip covers nothing. "A tinted card stays above the page", Foundations. |

All three follow "Icon-only controls" (Iconography): close is on the list.

| Look | When it is right | What it costs |
| --- | --- | --- |
| A | The part is far from the page title, such as a button in a table bar. | It covers the content under the part. It needs a change of the kit rule. |
| B | The tip must be seen at once. | The loudest of the three. It covers content. It needs a change of two kit texts. |
| C | The part is in the title row or at the top of a card. | The tip does not point with an arrow. Only the dot joins it to the part, and the content under it moves down. The dot and the title both say "new". |

## 6. AssistantDock

Only the frame. It has a full page and a small window, the message box, the work steps, the answer as it comes in, the error block and the list of past conversations.
The message box is the kit `TextArea` with `ariaLabel`. Enter sends. While the answer comes in, Send becomes Stop.
The steps have `role="status"`. With reduced motion, the answer shows in one piece. The error block is the kit danger `Callout` with Retry.

| Look | Picture | The look | Kit rule and page |
| --- | --- | --- | --- |
| A, chat column | ![A](evidence/6-assistant-dock-a-light-1280.png) | The question is a box at the right end. The answer is plain text. The steps are a list with check marks. Send stands in the message box. History opens a panel under its button. The small window floats in the corner and opens from a button "Ask assistant". | "Open a panel at its control", Component choice. |
| B, thread rows | ![B](evidence/6-assistant-dock-b-light-1280.png) | The thread is rows with lines: "You" and "Assistant" at the start of each row. The steps are one line with the kit meter. The list of conversations is a rail at the left. The small window is the kit `Drawer`. | "Draw lines between rows that a reader compares", Cards. Kit conflict for the small window: "One-record drawer". |
| C, a card for each question | ![C](evidence/6-assistant-dock-c-light-1280.png) | Each question is the title of a soft card, and the answer is the text of the card. The steps are one row. The message box is one line at the bottom. The small window is a dock at the bottom centre, and it opens when the reader types in its field. | "Give an overview block a soft card", Cards. "Never nest cards", The page: in the small window the card has no box. |

All three follow "Keep the words" (Button labels): Send, Stop, History, New chat and Open page have words. "Show lasting conditions" (Component choice): the error is a callout. "Icon-only controls" (Iconography): collapse is on the list.

| Look | When it is right | What it costs |
| --- | --- | --- |
| A | People know chat, and most questions are short. | The window covers the corner of the page behind it. The list of conversations is behind the History button. |
| B | People return to old conversations often. | It is the densest look. On a screen wider than 860 px the rail always shows, so `history` equals `answered` there. The small window breaks a kit rule. In the kit `Drawer` the message box stands under the last answer, not at the bottom of the window, because the kit puts a drawer footer directly under a short body. |
| C | Each answer is a result that the reader keeps, such as a figure. | A long conversation is a long column of cards. The list of conversations takes the place of the thread. |

The picture of the small window of each look is `evidence/6-assistant-dock-<look>-second-light-1280.png`.

Not shown:

- The thread holds one question and one answer. The pattern state `long` has no state id.
- The small windows have no list of conversations. "Open page" leads to it.
- The pattern states `history-filtered` and `history-empty` have no state id. Type in the search field of `history` to see them.

## Values that are not tokens

`src/proto.css` uses kit tokens and `calc()` of kit tokens. These values are not tokens:

- Border widths of `1px` and `2px`. The kit has no token for a border width, and its own CSS writes `1px`.
- Proposed design-system change: the handle of the slider is 24 px high (`--control-height-xs`) inside a 44 px input (`--tap-min`). Token path: none. Reason: the kit has no size for a slider handle.
- Proposed design-system change: the widths of a third and a half of the reading column, `calc(var(--measure) / 3)` and `calc(var(--measure) / 2)`, for the fields of the samples. Token path: none. Reason: the kit sizes a field by its rule "Size a field to its input", with no width steps.
- The track of look C of the slider is `calc(var(--space-1) * 1.5)`. This is the expression of the kit meter in `src/styles/stat.css`.
- The hover of a box is `color-mix(in srgb, var(--selected-fill) 50%, transparent)`. This is the expression of the kit choice tile in `src/styles/segmented.css`.
- The wide sample pages are `calc(var(--container) + 2 * clamp(24px, 4vw, 56px))` wide. The `clamp` is the page inset of the kit in `src/styles/layout.css`.
- The breakpoints are the kit's 860px and 560px.
- Layout values with no kit token: `50%` and `100%`, `100vw` and `100dvh`, and the angles `45deg`, `90deg` and `135deg` of the arrow of Coachmark A and of the grip glyph.

A build must turn each of these into a kit decision. No value comes from a sketch.

## Checks

Each check ran in the Chromium of the Orca browser. The logs are in `evidence/`.

| Check | Result | Log |
| --- | --- | --- |
| Width sweep: 93 states at the five sizes, in both themes | 930 measurements. No page scrolls sideways. | `evidence/width-sweep.txt` |
| axe-core 4.14.1: 93 states, both themes, at 1280 px and at 390 px with a touch pointer | 372 runs. 0 violations. | `evidence/axe.txt` |
| Self-check script of the `design` skill: 23 states at 390, 820, 1440 and 2560 px | 92 runs. 26 kinds of break, all of 4 causes. See below. | `evidence/self-check.txt` |
| AI-look scan: `ai-slop-detector` on the rendered DOM of 93 states | 0 errors. 167 warnings of 3 rules. See below. | `evidence/ai-look-scan.txt` |
| Keyboard, by hand | See below. | None |

The width sweep and axe ran on the files of the last build.
The self-check, the AI-look scan and the pictures ran one build earlier. The last build added one style rule, which removes a line in the drawer of `6-assistant-dock-b`. The pictures of that file are from the last build.

### Width sweep

The only lines in the log are the two window states of `6-assistant-dock-b`. They show the kit `Drawer` while it slides in.
At rest the panel is at 0 to 390 of 390 px, and at 860 to 1280 of 1280 px.

### Self-check

The script found no cut text, no sideways scroll and no clipped control in a new part. Its breaks have 4 causes:

1. Fitts, 17 kinds: a kit `Button`, link or search field at the kit control height of 24, 32 or 36 px. The kit rule "Tap target on a touch screen" gives each one a transparent 44 px layer for a coarse pointer, and it forbids a larger drawn control. Each new control is 44 px or more: the tile, the row, the slider input and the row of a conversation.
2. More than 3 words on a button, 7 kinds: a tile holds a name and one line by scope, and a row of the history holds the first question. This finding stays open. It is the same as the AI-look finding below.
3. Cut text, 2 kinds: text for a screen reader only, in the kit class `.ui-sr`. A false finding.
4. Collapsed content, 1 kind: the History button of AssistantDock A opens the list in a panel. This is a cost of look A.

The 10 notes of item 10 list borders and fills for a check by eye. I found no box in a box except Tile A, which the kit rule "Never nest cards" permits.

### Keyboard

- RangeSlider: the arrow keys move the value by €1,000. Page Up and Page Down move it by 10 steps. Home and End go to the limits. The handle shows the kit ring.
- Coachmark: the Tab order is Filters, Export, "Close the tip", then the link. Escape closes the tip, and the focus goes back to Export.
- Tile: Enter opens the setup with the focus in its field. Escape closes it, and the focus goes back to the tile.
- AssistantDock: text in the message box enables Send. Enter sends. The steps and Stop show, the answer arrives, and the focus stays in the message box.
- ChoiceCard and RowCard: each action and each row is a Tab stop with the kit ring. The state sheets show the ring.

### AI-look scan

The scan ran on the DOM that the browser held for each state, not on the source. A second run on the source files found 4 warnings: 3 are code that the tool read as a label, and 1 is "See plans".

Changed because of a finding:

- Labels cut to one verb: "Choose files" became "Upload", "Create workspace" became "Create", and "Save account" became "Save".
- "Try again" became "Retry". This is the kit's own word: "When a list or a panel fails to load, say so and offer Retry", Notifications.
- One fact shown twice: the row with the badge "Lowest fee" also said "No fee." in its line. The line now gives only the arrival time.
- One fact shown twice: the card with the badge "2 seats left" also had the fact "Limit: 2 seats". The fact changed.
- One fact shown twice: a tile line said "3 days" above a field with the value 3. The line has no number now.
- The cursor of the incoming answer blinked with a duration that was not a kit token. The blink is removed.
- An error block with a heading stood as a card in a card. It is now the kit danger callout without a heading.

Open: 167 warnings stay. The builder cannot waive a hit, so the reviewer decides each group.

| Hits | Rule and element | Why I did not change it |
| --- | --- | --- |
| 60 | `multiword-control`: the Tile button | The scope says that a tile is a button with a name and one line. Its accessible name holds both. |
| 44 | `multiword-control`: a row of past conversations | The row shows the first question and the date. Without them the reader cannot find a conversation. |
| 18 | `multiword-control`: a starter question | The button sends this whole question. |
| 18 | `multiword-control`: "New chat" | "New" alone does not say what starts. |
| 9 | `multiword-control`: "Get the address" | The card name is "Forward by email". No shorter label says what the reader gets. |
| 4 | `multiword-control`: "Ask assistant" | The button opens the small window. A noun alone names no action. |
| 3 | `multiword-control`: "Turn on" | One verb of two plain words. The result is the On mark of the tile. |
| 2 | `multiword-control`: "Export , new" | A false finding. The visible label is "Export". The kit `NewDot` adds ", new" for a screen reader. |
| 6 | `repeated-text-button`: "Upload", and the Tile button | Only on the state sheets, which show one control one time for each state. |
| 3 | `placeholder-names-entity`: the `aria-label` "Balance" of RangeSlider B | The hidden label is in the scope. The card title is a sentence, and the label names the field for a screen reader. |

Found by eye, from the list of the skill:

- "Icon in a tinted circle" on RowCard. The scope says "a glyph in a round wash". Each glyph names its method: a bank, a card, a wallet. It stays, and the owner decides with the pick.
- The links "See plans", "How it works", "See the file format" and "Open page" have two or three words. Each one names where it leads. The kit's own example of a good label is "Save invoice."

## What this review did not see

- A real phone or a touch screen. The Orca browser gave the sizes and the coarse pointer.
- A screen reader. I checked roles, names and the focus order in the DOM only.
- Safari and Firefox. All checks ran in the Chromium of the Orca browser.
- Forced colours. The slider has rules for it, but no check ran.
- The skill `anything-to-sketch`. It did not load: its file forbids a model to start it. I did not copy its work in another way. I read the patterns in the `sketch` skill directly.

## Kit rules

- RangeSlider: "Focus rings", The full state set. "Keyboard first", "Tap target on a touch screen" and "Disabled control legibility", Accessibility minimums.
- RangeSlider facts: "Separate a short list with space", Cards (A, C). "Use a stat band", Charts (B).
- ChoiceCard: "Give an overview block a soft card" (A), "Leave the page's own content flat" (B), "Raise the head of a detail page" (C), "End each card of a row at one line" and "Draw lines between rows that a reader compares", Cards. "Emphasize one action" and "Never nest cards", The page.
- RowCard: "Make a row that opens its record one target" and "Leave the page's own content flat", Cards. "Control corners", Foundations. "State and action", Iconography.
- Tile: "Never nest cards", The page. "Stand a flat group's title on a line" and "Draw a header line for a card tool", Cards. "Status labels" and "Disabled control legibility", Accessibility minimums. "State and action", Iconography. "Interrupt with a question", Component choice.
- Coachmark: "Leave pages closed", The page. "Open a panel at its control", Component choice. "The inverse surface" and "A tinted card stays above the page", Foundations. "Icon-only controls", Iconography.
- AssistantDock: "Keep the words", Button labels. "Open a panel at its control" and "Show lasting conditions", Component choice. "One-record drawer", Drawers. "Icon-only controls", Iconography. "Never nest cards", The page.
- Each sample page: "Use one page title" and "Follow heading levels", The page. "Use the three breakpoints" and "Use panel and prose units", Layout. "Honor reduced motion", Motion.

Pages read: `references/app-screens.md`, `references/picks.md`, `references/components.md` and `references/ai-look.md` of the `design` skill. The kit's `guidelines/INDEX.md` and the rule pages that this list names. `docs/foundations.md` and the pages of `docs/components/`.
