export const RELEASES = [
  {
    v: '0.268.1', date: '2027-01-01',
    changes: [
      ['fixed', 'The navigation column of `AccountWindow` keeps one width for a short and a long name or email. ([#1283](https://github.com/apliteni/apliteni-ui/pull/1283))', ['AccountWindow']],
      ['fixed', 'In `AccountWindow`, a cut name or email ends with an ellipsis and shows its full text on hover and keyboard focus. ([#1283](https://github.com/apliteni/apliteni-ui/pull/1283))', ['AccountWindow']],
      ['fixed', 'A long word in a `Tooltip`, such as an email, breaks onto the next line and no longer sticks out of the box. ([#1283](https://github.com/apliteni/apliteni-ui/pull/1283))', ['Tooltip']],
      ['fixed', 'A `Tooltip` in a scroll region opens above its mark when the screen has room there. Before, it opened below near the top of the region. ([#1283](https://github.com/apliteni/apliteni-ui/pull/1283))', ['Tooltip']],
      ['fixed', 'When `AccountWindow` itself has the keyboard focus, it shows the kit focus ring. ([#1283](https://github.com/apliteni/apliteni-ui/pull/1283))', ['AccountWindow']],
    ],
  },
  {
    v: '0.268.0', date: '2026-12-31',
    changes: [
      ['added', 'The chart guidelines say that a grid of daily counts has no legend, and that hover, tap and keyboard focus open the exact count of a day. ([#1281](https://github.com/apliteni/apliteni-ui/pull/1281))', ['Guidelines']],
    ],
  },
  {
    v: '0.267.0', date: '2026-12-31',
    changes: [
      ['added', 'Three chart tints, `--heat-1`, `--heat-2` and `--heat-3`, mark the high months of a row in a table of amounts by month. ([#1279](https://github.com/apliteni/apliteni-ui/pull/1279))', ['DataTable', 'Guidelines']],
    ],
  },
  {
    v: '0.266.0', date: '2026-12-30',
    changes: [
      ['added', 'A `Dropdown` takes `pinned`, one row such as Nobody that stays under the list whatever the search says. The arrow keys reach it. ([#1277](https://github.com/apliteni/apliteni-ui/pull/1277))', ['Dropdown']],
      ['added', 'A `Dropdown` row takes `logo`, a square product mark that shows the first letter of the name when there is no image. ([#1277](https://github.com/apliteni/apliteni-ui/pull/1277))', ['Dropdown']],
      ['changed', 'Action: in TypeScript, replace `interface X extends DropdownItem` with a type intersection, `type X = DropdownItem & Extra`. ([#1277](https://github.com/apliteni/apliteni-ui/pull/1277))', ['Dropdown']],
      ['fixed', 'In a ghost `Dropdown` trigger, the photo or logo starts on the text edge and no longer sticks out. ([#1277](https://github.com/apliteni/apliteni-ui/pull/1277))', ['Dropdown']],
      ['fixed', 'In forced colours, the option that Enter picks in a searched list has a visible edge. ([#1277](https://github.com/apliteni/apliteni-ui/pull/1277))', ['Dropdown', 'QuerySearch']],
    ],
  },
  {
    v: '0.265.0', date: '2026-12-30',
    changes: [
      ['changed', 'A cut dropdown option keeps its height, and a readout shows its full text on hover, on keyboard focus and on a long press. ([#1275](https://github.com/apliteni/apliteni-ui/pull/1275))', ['Dropdown', 'Popover', 'QuerySearch']],
      ['changed', 'The first Escape closes the readout of a cut option, and the second closes the panel. ([#1275](https://github.com/apliteni/apliteni-ui/pull/1275))', ['Dropdown', 'Popover', 'QuerySearch']],
      ['fixed', 'A dropdown option no longer moves under the pointer in forced colours. ([#1275](https://github.com/apliteni/apliteni-ui/pull/1275))', ['Dropdown']],
    ],
  },
  {
    v: '0.264.0', date: '2026-12-30',
    changes: [
      ['added', 'A `Drawer` takes `size="xl"`, an 860px panel for a record that holds a table. ([#1274](https://github.com/apliteni/apliteni-ui/pull/1274))', ['Drawer']],
      ['added', 'A `DataTable` takes `stickyHeader="parent"`. Its head stays in view while the drawer body or another box around it scrolls, with no second scroll. ([#1274](https://github.com/apliteni/apliteni-ui/pull/1274))', ['DataTable', 'Drawer']],
      ['changed', 'A button with a stated `size="md"` in a form is 36px high, not 50px. A button with no stated size stays 50px. ([#1274](https://github.com/apliteni/apliteni-ui/pull/1274))', ['Button', 'Field']],
      ['changed', 'Action: to keep a 50px button in a form, remove `size="md"` from it. ([#1274](https://github.com/apliteni/apliteni-ui/pull/1274))', ['Button']],
      ['changed', 'On a phone, a toolbar with a search field and one button or dropdown keeps both on one line. ([#1274](https://github.com/apliteni/apliteni-ui/pull/1274))', ['Toolbar']],
      ['changed', 'The Dense tables guideline no longer asks for a search and filters above a table that lists the rows of one record in a drawer. ([#1274](https://github.com/apliteni/apliteni-ui/pull/1274))', ['Guidelines']],
    ],
  },
  {
    v: '0.263.0', date: '2026-12-29',
    changes: [
      ['fixed', 'A `Chart` readout stays open through the smooth scroll that a key\'s focus starts when the chart is out of view. The next page scroll closes it. ([#1237](https://github.com/apliteni/apliteni-ui/pull/1237))', ['Chart']],
    ],
  },
  {
    v: '0.262.0', date: '2026-12-29',
    changes: [
      ['fixed', 'A disabled `Input`, `Select` and `Textarea` take a grey fill of their own, `--disabled-surface-field`, in the light and the dark theme. Buttons, tiles and dropdowns keep their disabled fill. ([#1262](https://github.com/apliteni/apliteni-ui/pull/1262))', ['Input', 'Select', 'Textarea']],
      ['changed', '`EmptyState`, `Success`, `FileDrop` and `CommandPalette` no longer show default words. Each shows its helper, description, hint or target text only when the caller gives it. ([#1264](https://github.com/apliteni/apliteni-ui/pull/1264))', ['EmptyState', 'Success', 'FileDrop', 'CommandPalette']],
      ['changed', 'Action: give `title` to each `EmptyState` and `Success`, and `label` to each `Success` `countdown`. A TypeScript caller without these required props does not compile. ([#1264](https://github.com/apliteni/apliteni-ui/pull/1264))', ['EmptyState', 'Success']],
      ['changed', 'The kit docs run on Storybook 11.1.0, with the Storybook agent skills for component docs, stories, story tests and UI review. ([#1263](https://github.com/apliteni/apliteni-ui/pull/1263))', []],
    ],
  },
  {
    v: '0.261.0', date: '2026-12-28',
    changes: [
      ['removed', '`NotificationPanel` is removed. Use `Popover` and compose its rows in the app. ([#1253](https://github.com/apliteni/apliteni-ui/pull/1253))', ['NotificationPanel', 'Popover']],
      ['added', 'A `Popover` is a floating panel with `Popover.Head`, `Popover.Body`, `Popover.Row`, `Popover.Foot` and `Popover.Empty`. A `quiet` row takes the muted ink. ([#1253](https://github.com/apliteni/apliteni-ui/pull/1253))', ['Popover']],
      ['added', 'A `Popover` ref gives `focusRow(id)` and `focusTrigger()`. ([#1253](https://github.com/apliteni/apliteni-ui/pull/1253))', ['Popover']],
      ['added', 'A `MovableCard` takes `MovableCard.Title`, `MovableCard.Facts` and `MovableCard.End`, so the app sets the order of the title and the facts. ([#1256](https://github.com/apliteni/apliteni-ui/pull/1256))', ['Card']],
      ['changed', 'Each board column shows its area as one sunken lane, `ui-card-board__lane`. An empty column shows no text, and a screen reader reads "No tasks". ([#1255](https://github.com/apliteni/apliteni-ui/pull/1255))', ['Card']],
      ['changed', 'The selection bar shows the count and Clear, then a line, on the floating surface of its own theme, with no edge. ([#1254](https://github.com/apliteni/apliteni-ui/pull/1254))', ['SelectionBar']],
      ['changed', 'The focus ring is a 2px accent band. A focused field lays it on its own edge, and an invalid field keeps its pink edge inside the ring. ([#1250](https://github.com/apliteni/apliteni-ui/pull/1250))', ['Focus', 'Field']],
      ['changed', 'A cut dropdown row stays on one line and ends in an ellipsis. The active row wraps onto more lines to show its full text. ([#1243](https://github.com/apliteni/apliteni-ui/pull/1243))', ['Dropdown']],
      ['changed', 'A toolbar separator can show its line in a floating row. ([#1246](https://github.com/apliteni/apliteni-ui/pull/1246))', ['Toolbar']],
      ['fixed', 'A dropdown group label has one 8px space step above and below its line. ([#1243](https://github.com/apliteni/apliteni-ui/pull/1243))', ['Dropdown']],
      ['fixed', 'A menu that is not a field keeps its 240px minimum width again. ([#1243](https://github.com/apliteni/apliteni-ui/pull/1243))', ['Dropdown']],
      ['fixed', 'The initials of the chosen person stay out of the accessible name of the dropdown trigger. ([#1243](https://github.com/apliteni/apliteni-ui/pull/1243))', ['Dropdown']],
      ['fixed', 'The sort mark of a table header is centred on the header text. ([#1245](https://github.com/apliteni/apliteni-ui/pull/1245))', ['DataTable', 'Table']],
      ['fixed', 'A selected table row shows the correct border, and the table page names the six row states. ([#1245](https://github.com/apliteni/apliteni-ui/pull/1245))', ['DataTable', 'Table']],
      ['fixed', 'An off `Switch` on a dark surface takes a 1px inner muted edge, so it keeps 3:1 contrast on a page, a card, a dialog and a menu. ([#1242](https://github.com/apliteni/apliteni-ui/pull/1242))', ['Switch']],
      ['fixed', 'A board card title link shows no underline in any state. ([#1244](https://github.com/apliteni/apliteni-ui/pull/1244))', ['Card']],
    ],
  },
  {
    v: '0.260.0', date: '2026-12-26',
    changes: [
      ['added', 'A `WizardFinal` takes the new optional prop `busy`. While it is true, the final action shows the busy state, and a press does nothing. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['added', 'A `WizardCheck` takes the new optional prop `level`, 2 or 3, for the level of its group headings. The default stays 3. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['added', 'A `SelectField` or `Field` takes `fill`, so a select or a date control fills its column like a text field. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Field', 'SelectField']],
      ['added', 'A `Callout` takes `flush` to drop its padding and line its glyph up with the fields around it. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Callout']],
      ['added', 'A `Tooltip` takes `block` so a control that is its own row fills its container\'s width. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Tooltip']],
      ['changed', 'A `Wizard` step shows its mark with no visible state word. The word stays in the step\'s name for a screen reader. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['changed', 'A `Wizard` shows the final action only while the final step is open, in the list and row forms. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['changed', 'A `WizardCheck` lists each group\'s facts in one label column, one group under the last, with its name and Edit on one line. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['changed', 'In a `Wizard` row, each step shows only its mark; its name reads from a tooltip, and the open step\'s name is the panel heading. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['changed', 'A `Wizard` row step and the final action stand under a rule with one space step of room. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['changed', 'In a `Wizard` row, each mark shows the step\'s number while it is to do or open; a done mark keeps its check. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['changed', 'A `Wizard` row line fills in the accent behind each done step and shows a short accent part after the open step. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['added', 'A `Wizard` step takes `sub`, a muted sentence under the open step\'s name in the row form. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['added', '`showFinalAction={false}` leaves a `Wizard`\'s final action out, and `WizardFinalAction` renders it where the page wants it. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
      ['added', 'A `WizardActions` puts a row form\'s step actions under the card, Back on the left and the main action on the right. ([#1234](https://github.com/apliteni/apliteni-ui/pull/1234))', ['Wizard']],
    ],
  },
  {
    v: '0.259.1', date: '2026-12-22',
    changes: [
      ['fixed', 'In the dark theme, a table in the body of a `Confirm` or a `Modal` stands on the dialog surface, not on the base canvas. ([#1228](https://github.com/apliteni/apliteni-ui/pull/1228))', ['Confirm', 'Modal']],
    ],
  },
  {
    v: '0.259.0', date: '2026-12-22',
    changes: [
      ['added', 'A notification can take a `key`. A later notification with the same key replaces it in the stack, so "Saved" removes an earlier "Not saved" for the same setting. ([#1224](https://github.com/apliteni/apliteni-ui/pull/1224))', ['Toast']],
      ['changed', 'After a setting saves, the rule and the settings example show a "Saved" notification in the stack. ([#1224](https://github.com/apliteni/apliteni-ui/pull/1224))', ['KeyValueList', 'Toast']],
      ['fixed', 'While a dialog is open, a notification and its Retry button take clicks, focus and Tab, and Escape closes the notification without closing the dialog. ([#1224](https://github.com/apliteni/apliteni-ui/pull/1224))', ['Dialog', 'Toast']],
    ],
  },
  {
    v: '0.258.0', date: '2026-12-20',
    changes: [
      ['added', 'A `Chart` reports the period that a person makes active through the new optional prop `onActiveChange`, and `null` when it is dismissed. ([#1216](https://github.com/apliteni/apliteni-ui/pull/1216))', ['Chart']],
      ['changed', 'A checked table row takes a light accent tint in light and dark, in every table look. Its box takes the accent. A current row keeps the grey. ([#1218](https://github.com/apliteni/apliteni-ui/pull/1218))', ['Table', 'DataTable']],
      ['changed', 'A `TimelineDays` day strip names the days above the strip, draws wider bars and prints 0 for an empty day. Its arrows are disabled at the range ends. ([#1220](https://github.com/apliteni/apliteni-ui/pull/1220))', ['TimelineDays']],
      ['fixed', 'A `TimelineDays` day readout opens below the strip and covers no button, and Show all days shows only after a day is chosen. ([#1215](https://github.com/apliteni/apliteni-ui/pull/1215))', ['TimelineDays']],
      ['changed', 'Cards: a decision tile may show each fact of the decision and, after it, the outcome. A choice between two ways may use `Segmented` tiles. ([#1217](https://github.com/apliteni/apliteni-ui/pull/1217), [#1219](https://github.com/apliteni/apliteni-ui/pull/1219))', ['Card', 'Segmented']],
    ],
  },
  {
    v: '0.257.0', date: '2026-12-17',
    changes: [
      ['changed', 'A sparkline readout shows the amount larger and bolder than the period and the change, so the amount reads first. ([#1211](https://github.com/apliteni/apliteni-ui/pull/1211))', []],
      ['changed', 'Charts: the report page of one metric can put a table of the same periods under its chart. The chart rules show an example. ([#1212](https://github.com/apliteni/apliteni-ui/pull/1212))', []],
    ],
  },
  {
    v: '0.256.0', date: '2026-12-17',
    changes: [
      ['added', 'A `RangeSlider` picks one number on a track with one handle, in the paint of the switch. ([#1197](https://github.com/apliteni/apliteni-ui/pull/1197))', ['RangeSlider']],
      ['added', 'A `ChoiceCard` offers one of a few ways to start, as a soft card with a picture, short facts and its own actions. ([#1198](https://github.com/apliteni/apliteni-ui/pull/1198))', ['ChoiceCard']],
      ['added', 'A `RowCard` list shows a few ways to do one task. Each row is one link card with a glyph, a title and a chevron. ([#1199](https://github.com/apliteni/apliteni-ui/pull/1199))', ['RowCard']],
      ['added', 'A `Tile` is a button in a soft card that opens the setup of a rule, with a glyph, a name and one line. ([#1200](https://github.com/apliteni/apliteni-ui/pull/1200))', ['Tile']],
      ['added', 'A `Coachmark` points at a new part with an accent tip, a line and a pulsing dot, until the reader closes it. ([#1201](https://github.com/apliteni/apliteni-ui/pull/1201))', ['Coachmark']],
      ['added', 'An `AssistantDock` is the frame of an assistant chat, on its own page or in a corner window. The app gives the answers. `AssistantTools` holds its tool buttons. ([#1202](https://github.com/apliteni/apliteni-ui/pull/1202))', ['AssistantDock']],
    ],
  },
  {
    v: '0.255.3', date: '2026-12-17',
    changes: [
      ['fixed', 'When an action removes or hides the control that has the focus, the focus moves to a sensible place instead of falling to the page. ([#1196](https://github.com/apliteni/apliteni-ui/pull/1196))', []],
      ['changed', 'Set `focusAfterAction` only to move the focus while the focused control stays visible. A removed control no longer needs it. ([#1196](https://github.com/apliteni/apliteni-ui/pull/1196))', []],
    ],
  },
  {
    v: '0.255.2', date: '2026-12-16',
    changes: [
      ['fixed', 'With reduced motion on, a part that opens or closes now steps to its final look at once, instead of flashing its starting look for one frame. ([#1195](https://github.com/apliteni/apliteni-ui/pull/1195))', []],
    ],
  },
  {
    v: '0.255.1', date: '2026-12-16',
    changes: [
      ['fixed', 'On a phone, a tap that changes the screen of the `AccountWindow`, such as Sections, keeps the focus inside the window. The focus goes to the new screen. ([#1194](https://github.com/apliteni/apliteni-ui/pull/1194))', ['AccountWindow']],
    ],
  },
  {
    v: '0.255.0', date: '2026-12-16',
    changes: [
      ['added', 'A `TextArea` under a title that names it can show no visible label. Give it `ariaLabel` in place of `label`. ([#1190](https://github.com/apliteni/apliteni-ui/pull/1190))', ['TextArea']],
      ['changed', 'The Status labels rule lets a circled status glyph stand alone when the status word is its accessible name. ([#1192](https://github.com/apliteni/apliteni-ui/pull/1192))', []],
      ['fixed', 'On a phone, a pick in the `AppShell` account menu closes the menu drawer, so a dialog that the row opens keeps the focus. ([#1191](https://github.com/apliteni/apliteni-ui/pull/1191))', ['AppShell']],
    ],
  },
  {
    v: '0.254.0', date: '2026-12-16',
    changes: [
      ['added', 'A `Wizard` step can wait for an outside provider. It shows a grey clock and the words "Waiting for provider". ([#1182](https://github.com/apliteni/apliteni-ui/pull/1182))', ['Wizard']],
      ['added', 'A Payout setup showcase: setup steps that wait for a provider, with the provider details in the step that waits for them. ([#1182](https://github.com/apliteni/apliteni-ui/pull/1182))', ['Showcases']],
      ['added', 'With `form="row"`, a `Wizard` shows its steps in one line, each with its mark and name. The open step is the current step. ([#1186](https://github.com/apliteni/apliteni-ui/pull/1186))', ['Wizard']],
      ['added', '`WizardCheck` shows the facts of each group before the final action, with one Edit for each group, such as "Edit Business". ([#1186](https://github.com/apliteni/apliteni-ui/pull/1186))', ['Wizard']],
      ['changed', 'A link button takes the body ink with an underline that grows to 2px under the pointer, and no accent. Use it for a small action in a row. ([#1186](https://github.com/apliteni/apliteni-ui/pull/1186))', ['Button']],
      ['changed', 'The Edit of a `KeyValueList` setting row has no chevron. ([#1186](https://github.com/apliteni/apliteni-ui/pull/1186))', ['KeyValueList']],
      ['fixed', 'A search `Dropdown` no longer breaks its longest option onto two lines when the option width has a fraction of a pixel. ([#1187](https://github.com/apliteni/apliteni-ui/pull/1187))', ['Dropdown']],
    ],
  },
  {
    v: '0.253.0', date: '2026-12-16',
    changes: [
      ['added', 'A `kanban` glyph, three columns in a frame, for a wordless Board view switch. ([#1179](https://github.com/apliteni/apliteni-ui/pull/1179))', []],
      ['added', 'A line chart can sit in a table row at text size, beside its latest value, with `look="inline"`. ([#1181](https://github.com/apliteni/apliteni-ui/pull/1181))', ['Chart']],
      ['added', 'With `focusable={false}`, a chart stays out of the Tab order, has no focus ring and is read once by its name. ([#1181](https://github.com/apliteni/apliteni-ui/pull/1181))', ['Chart']],
      ['changed', 'A wordless Board view switch uses `kanban`. `grid` now needs a word beside it, because readers took it for a gallery. ([#1179](https://github.com/apliteni/apliteni-ui/pull/1179))', []],
      ['changed', 'Action: change a wordless Board button that uses `grid` to `kanban`. ([#1179](https://github.com/apliteni/apliteni-ui/pull/1179))', []],
      ['changed', 'In the dark theme, the picture half of a split `Modal` stands on its own fill, so it separates from the dialog panel. ([#1183](https://github.com/apliteni/apliteni-ui/pull/1183))', ['Modal']],
      ['fixed', 'In Storybook, the sidebar shows Foundations, Guidelines, Components and Showcases in that order, and the pages in each section follow the kit order. ([#1180](https://github.com/apliteni/apliteni-ui/pull/1180))', ['Storybook']],
    ],
  },
  {
    v: '0.252.0', date: '2026-12-15',
    changes: [
      ['added', 'A `Modal` with `art` shows an explanation in a split form: the text and the action on one side, and a kit illustration on the other. ([#1175](https://github.com/apliteni/apliteni-ui/pull/1175))', ['Modal']],
      ['added', 'At 720px and narrower, the picture of a split `Modal` stands below the text. ([#1175](https://github.com/apliteni/apliteni-ui/pull/1175))', ['Modal']],
      ['added', 'A `KeyValueList` with `form="strong"` sets each label in the label rank and each value semibold in the strong ink. ([#1175](https://github.com/apliteni/apliteni-ui/pull/1175))', ['KeyValueList']],
      ['added', 'In a `DataTable`, `rowState` can return `current` for the row of the record that is open, such as in a `Drawer`. ([#1177](https://github.com/apliteni/apliteni-ui/pull/1177))', ['DataTable']],
      ['added', 'A current `DataTable` row takes the selected fill and ink and `aria-current="true"`, also with `hover={false}`, in zebra and dense tables and in a scroll region. ([#1177](https://github.com/apliteni/apliteni-ui/pull/1177))', ['DataTable']],
      ['added', 'A Rule start showcase: a dialog offers 4 templates and the empty form as radio rows, or a sentence field, and opens the new rule in place. ([#1173](https://github.com/apliteni/apliteni-ui/pull/1173))', ['Showcases']],
      ['added', 'A Product switch showcase, with product tiles and a new dot at the head of the side band. ([#1176](https://github.com/apliteni/apliteni-ui/pull/1176))', ['Showcases']],
      ['added', 'A Business switch showcase, with a business menu alone at the head of the side band. ([#1176](https://github.com/apliteni/apliteni-ui/pull/1176))', ['Showcases']],
      ['added', 'A Project drawer showcase: a search field and a filter bar stand above the list, and a project name opens its record in a `Drawer`. ([#1177](https://github.com/apliteni/apliteni-ui/pull/1177))', ['Showcases']],
      ['added', 'In the Project drawer showcase, the open row stays marked, and after the close the list keeps its scroll place and gives the focus back to the row. ([#1177](https://github.com/apliteni/apliteni-ui/pull/1177))', ['Showcases']],
      ['changed', 'While a `Drawer` is open, the page behind it does not scroll, also on a wheel over the scrim or past the end of the drawer body. ([#1177](https://github.com/apliteni/apliteni-ui/pull/1177))', ['Drawer']],
      ['changed', 'To a touch pointer, a dropdown in the `AppShell` `bandControl` reaches the 44px tap target. ([#1176](https://github.com/apliteni/apliteni-ui/pull/1176))', ['AppShell']],
      ['changed', 'On the Component choice page, "Interrupt with a question" lets a modal hold an explanation that the reader opens from a button that names it. ([#1175](https://github.com/apliteni/apliteni-ui/pull/1175))', ['Guidelines']],
      ['fixed', 'The accessible name of the `TopBar` account button starts with its initials, such as "AL Account", so it contains the text that the button shows. ([#1174](https://github.com/apliteni/apliteni-ui/pull/1174))', ['TopBar']],
    ],
  },
  {
    v: '0.251.0', date: '2026-12-15',
    changes: [
      ['added', 'A `.ui-prose` block sets rich text in the full width of its box, with headings h1 to h4, lists and tables that scroll when wide. ([#1159](https://github.com/apliteni/apliteni-ui/pull/1159))', ['Typography']],
      ['added', 'An Edit repositories showcase: a dialog that edits a list of fields, with an x button beside each field that removes its row. ([#1156](https://github.com/apliteni/apliteni-ui/pull/1156))', ['Dialog']],
      ['changed', 'Card titles and card section titles are 23px semibold in the display face, and 19px below 720px. ([#1159](https://github.com/apliteni/apliteni-ui/pull/1159))', ['Card']],
      ['changed', 'Drawer group titles are 15px semibold in the display face at every width. ([#1159](https://github.com/apliteni/apliteni-ui/pull/1159))', ['Drawer']],
      ['changed', 'Field help text and errors are 13px, help text takes the body ink, and row labels are medium weight. ([#1159](https://github.com/apliteni/apliteni-ui/pull/1159))', ['Inputs']],
      ['changed', 'Kit parts that moved the focus after an action now leave it where the browser puts it. ([#1160](https://github.com/apliteni/apliteni-ui/pull/1160))', ['Focus']],
      ['changed', 'Action: to keep the old focus move after an action, set `focusAfterAction` on the part. ([#1160](https://github.com/apliteni/apliteni-ui/pull/1160))', ['Focus']],
      ['fixed', 'A short link button keeps 8px of room at each side for its focus ring, so the ring around Edit no longer looks heavy. ([#1158](https://github.com/apliteni/apliteni-ui/pull/1158))', ['Button']],
      ['fixed', 'In Storybook, the theme button switches the story between dark and light again. ([#1164](https://github.com/apliteni/apliteni-ui/pull/1164))', ['Storybook']],
    ],
  },
  {
    v: '0.250.0', date: '2026-12-15',
    changes: [
      ['added', 'An empty `DataTable` can keep its column headings above four still preview rows, with the empty message below them. ([#1161](https://github.com/apliteni/apliteni-ui/pull/1161))', ['DataTable']],
      ['added', 'A `DataTable` can group the rows of its page, with a heading and a total for each group. ([#1165](https://github.com/apliteni/apliteni-ui/pull/1165))', ['DataTable']],
      ['added', 'On a line `Chart`, `widePlot` keeps the plot at least 560px wide, and only the plot scrolls when it overflows. ([#1161](https://github.com/apliteni/apliteni-ui/pull/1161))', ['Chart']],
      ['added', '`TimelineDays` shows the actions of each day as a strip above a log, so you can filter the log by a day or a range, also from a calendar. ([#1162](https://github.com/apliteni/apliteni-ui/pull/1162))', ['TimelineDays']],
      ['added', 'A `FilterBar` can gather more filters in one Filters panel, one kind at a time, with a count on each kind that has set filters. ([#1165](https://github.com/apliteni/apliteni-ui/pull/1165))', ['React FilterBar']],
      ['added', 'A `Dropdown` can open a panel of form fields in place of menu options. ([#1165](https://github.com/apliteni/apliteni-ui/pull/1165))', ['Dropdown']],
      ['added', 'New examples show a transaction list with totals, saved views and an amount filter, and a first start with three steps and one action. ([#1161](https://github.com/apliteni/apliteni-ui/pull/1161)) ([#1163](https://github.com/apliteni/apliteni-ui/pull/1163)) ([#1165](https://github.com/apliteni/apliteni-ui/pull/1165))', []],
      ['changed', 'A React `Dropdown` menu is as wide as its longest option, within the panel width and the screen, and keeps that width while you search. ([#1165](https://github.com/apliteni/apliteni-ui/pull/1165))', ['Dropdown']],
      ['changed', 'The Empty states guideline now says to offer a button or link only for a useful next step. ([#1163](https://github.com/apliteni/apliteni-ui/pull/1163))', []],
      ['changed', 'The search field of a React `Dropdown` menu matches the height of other controls, with option-size text for a mouse and lighter text on touch. ([#1167](https://github.com/apliteni/apliteni-ui/pull/1167))', ['Dropdown']],
      ['changed', 'The Filters panel of a `FilterBar` shows a list filter glyph, and its kind labels match the dropdown option text. ([#1167](https://github.com/apliteni/apliteni-ui/pull/1167))', ['React FilterBar']],
      ['fixed', 'The `Timeline` docs now say that events show in the order you supply. ([#1162](https://github.com/apliteni/apliteni-ui/pull/1162))', []],
    ],
  },
  {
    v: '0.249.0', date: '2026-12-14',
    changes: [
      ['added', 'Bookmarks for each person: a round button after the page title saves the page, and the sidebar lists the saved pages in a last group. ([#1143](https://github.com/apliteni/apliteni-ui/pull/1143))', ['AppShell', 'SidebarNav']],
      ['added', 'A `FileDrop` can keep a drop zone above a list of several files, and refuses a wrong type, a large file, a duplicate or a file over the limit. ([#1145](https://github.com/apliteni/apliteni-ui/pull/1145))', ['FileDrop']],
      ['added', 'File rows offer Cancel while uploading, Replace when done, and Remove all from three files, which asks first. ([#1145](https://github.com/apliteni/apliteni-ui/pull/1145))', ['FileDrop']],
      ['changed', 'The Remove button of a file row is now a quiet button that turns red on hover and focus, and tells a screen reader which file it removes. ([#1145](https://github.com/apliteni/apliteni-ui/pull/1145))', ['FileDrop']],
      ['changed', 'In a roomy `CommandPalette`, the glyph of each row sits in a round disc, so a record result reads as a kind of thing. ([#1142](https://github.com/apliteni/apliteni-ui/pull/1142))', ['CommandPalette']],
      ['fixed', 'Adjacent selected rows of a table in a flat card join into one block with round outer corners, not a stack of rounded rows. ([#1141](https://github.com/apliteni/apliteni-ui/pull/1141))', ['DataTable']],
    ],
  },
  {
    v: '0.248.1', date: '2026-12-12',
    changes: [
      ['fixed', 'In a narrow `bars` `Chart`, the word "Projected" stands right of the line, over the projected periods. The chart keeps room for it. ([#1139](https://github.com/apliteni/apliteni-ui/pull/1139))', ['Chart']],
    ],
  },
  {
    v: '0.248.0', date: '2026-12-11',
    changes: [
      ['added', 'A `KeyValueList` with `form="settings"` shows each value with an Edit link. Edit opens a modal form, and the row shows Saving, then Saved. ([#1132](https://github.com/apliteni/apliteni-ui/pull/1132), [#1136](https://github.com/apliteni/apliteni-ui/pull/1136), [#1137](https://github.com/apliteni/apliteni-ui/pull/1137))', ['KeyValueList']],
      ['added', 'A `Callout` with a `title` is a banner with a heading, one action, a picture and an optional Close button. Close fades it out and moves the focus on. ([#1133](https://github.com/apliteni/apliteni-ui/pull/1133))', ['Callout']],
      ['added', 'A `StatBand` figure takes a `meter` with a `value`, a `limit` and an optional tone. A thin bar shows how much of the limit is in use. ([#1134](https://github.com/apliteni/apliteni-ui/pull/1134))', ['StatBand']],
      ['changed', 'The Component choice guideline asks for one large size for the fields, selects and buttons of a form. ([#1131](https://github.com/apliteni/apliteni-ui/pull/1131))', []],
      ['fixed', 'A `Pagination` with `scrollOnPageChange` keeps the page still when a loading page arrives, and the focus goes back to the pressed step. ([#1130](https://github.com/apliteni/apliteni-ui/pull/1130))', ['Pagination']],
    ],
  },
  {
    v: '0.247.0', date: '2026-12-11',
    changes: [
      ['added', 'A `DataTable` with `scroll` puts a plain table in a named scroll frame. On a phone, a wide table then scrolls in its frame, and the page does not. ([#1124](https://github.com/apliteni/apliteni-ui/pull/1124))', ['DataTable']],
      ['added', 'A `Column` takes `className` for its header cell and its body cells. ([#1124](https://github.com/apliteni/apliteni-ui/pull/1124))', ['DataTable']],
      ['added', 'A `Dropdown` with `multiple` shows checkbox rows that stay open after each choice. The trigger names the chosen values. ([#1113](https://github.com/apliteni/apliteni-ui/pull/1113))', ['Dropdown']],
      ['added', 'A `FilterBar` filter with `multiple` holds a list of values and reports it through its own `onChangeValues`. Clear all clears it. ([#1113](https://github.com/apliteni/apliteni-ui/pull/1113))', ['FilterBar', 'Dropdown']],
      ['added', '`KitWordsProvider` gives the kit the words of your language: the shell, menus, dialogs, tables, fields, the date picker, the pager, the footer and more. ([#1125](https://github.com/apliteni/apliteni-ui/pull/1125))', []],
      ['changed', 'Only a table frame with a sticky header caps its height. Any other frame grows with its rows. To cap a frame, set `--ui-table-height`. ([#1124](https://github.com/apliteni/apliteni-ui/pull/1124))', ['DataTable']],
      ['changed', 'A `Chart` draws a projected period as a dashed ghost mark, and its label reads "Projected". The running period stays a normal mark. ([#1114](https://github.com/apliteni/apliteni-ui/pull/1114))', ['Chart']],
      ['removed', 'The `transactions`, `search` and `agents` illustrations are gone. An `illo()` call with an unknown name now shows the inbox picture. ([#1108](https://github.com/apliteni/apliteni-ui/pull/1108))', []],
      ['fixed', 'A date input is the same height as a text input in Chrome. ([#1111](https://github.com/apliteni/apliteni-ui/pull/1111))', ['Field']],
      ['fixed', '`FieldError` shows the error under a control that `Field` does not wrap. ([#1111](https://github.com/apliteni/apliteni-ui/pull/1111))', ['Field']],
      ['fixed', 'The page keeps room for the scrollbar, so it does not move when a scrollbar comes. ([#1111](https://github.com/apliteni/apliteni-ui/pull/1111))', []],
      ['fixed', 'In a flat table card, a hovered row has the same round ends as a selected row, and its rules turn round them. ([#1112](https://github.com/apliteni/apliteni-ui/pull/1112))', ['Table']],
      ['fixed', 'A table frame in a `BusyRegion` in a card reaches the card edges, and the card corners when the region starts or ends the card. ([#1124](https://github.com/apliteni/apliteni-ui/pull/1124))', ['DataTable']],
      ['fixed', 'The row that says a table is empty takes no hover fill. In plain markup, give that row the `ui-table__empty` class. ([#1124](https://github.com/apliteni/apliteni-ui/pull/1124))', ['Table']],
    ],
  },
  {
    v: '0.246.0', date: '2026-12-11',
    changes: [
      ['added', 'A new `NotificationPanel` opens from a bell with the unread count. It has read and unread rows, Archive with Undo, and Remove all. ([#1117](https://github.com/apliteni/apliteni-ui/pull/1117))', ['NotificationPanel']],
      ['added', 'A `Chart` with `variant="flow"` shows where money came from and where it went, with one band for each flow. ([#1115](https://github.com/apliteni/apliteni-ui/pull/1115))', ['Chart']],
      ['added', 'A `TopBar` with `reading` holds the logo, section links, the version menu and the account button. With `hideOnScroll`, it hides when you scroll down. ([#1119](https://github.com/apliteni/apliteni-ui/pull/1119))', ['TopBar', 'NavTabs', 'VersionSwitcher']],
      ['added', 'Four new glyphs: `transfer`, `bank`, `receipt` and `grip`. ([#1121](https://github.com/apliteni/apliteni-ui/pull/1121))', []],
      ['changed', 'Every control is 24, 32, 36 or 50 px high. On a touch screen, an invisible 44 px area around a smaller control takes the finger. ([#1118](https://github.com/apliteni/apliteni-ui/pull/1118))', []],
      ['changed', 'If your product sets its own 44 px height for small fields on touch, you can remove that rule. ([#1118](https://github.com/apliteni/apliteni-ui/pull/1118))', []],
      ['changed', 'A selected table row takes the quiet grey fill in place of the accent wash. ([#1116](https://github.com/apliteni/apliteni-ui/pull/1116))', ['Table']],
      ['changed', 'The `Dropdown` story Row parts shows only the parts of a row, in two rows. ([#1123](https://github.com/apliteni/apliteni-ui/pull/1123))', ['Dropdown']],
    ],
  },
  {
    v: '0.245.0', date: '2026-12-08',
    changes: [
      ['added', 'A `TextField` can show a short text before or after its value, such as a currency or a unit. A screen reader reads the text with the value. ([#1094](https://github.com/apliteni/apliteni-ui/pull/1094))', ['TextField']],
      ['changed', 'The keyboard focus ring takes the text ink instead of the accent, so it stays clear on every accent and ground. ([#1093](https://github.com/apliteni/apliteni-ui/pull/1093))', []],
      ['changed', 'A checkbox or radio in a list shows a light grey fill under the pointer, checked or not. A chosen block keeps its 1px edge. ([#1069](https://github.com/apliteni/apliteni-ui/pull/1069))', ['Checkbox']],
      ['changed', 'The steps pager under a table keeps the count, the steps and the rows select on one row at every screen size. ([#1058](https://github.com/apliteni/apliteni-ui/pull/1058))', ['Pagination']],
      ['fixed', 'A click on a `Field` label now moves the focus to its `Dropdown`. ([#1095](https://github.com/apliteni/apliteni-ui/pull/1095))', ['Dropdown']],
    ],
  },
  {
    v: '0.244.0', date: '2026-12-08',
    changes: [
      ['changed', 'Type ladder B: the kit moves to a 15px text base with new small and heading steps. Check fixed heights, wrapping and truncation. ([#987](https://github.com/apliteni/apliteni-ui/issues/987), [#1011](https://github.com/apliteni/apliteni-ui/pull/1011))', []],
      ['changed', 'A field label is 15px in the body ink, set 4px above the field, and all controls in one form or card take one size. ([#1016](https://github.com/apliteni/apliteni-ui/pull/1016))', ['Field']],
      ['changed', 'A `Modal` footer places a ghost Cancel beside the primary action. ([#1077](https://github.com/apliteni/apliteni-ui/pull/1077))', ['Modal']],
      ['changed', '`FileDrop` renders each file as a two-line row, and `FileField` is a controlled multi-file field with a list, a count and Remove all. ([#1049](https://github.com/apliteni/apliteni-ui/pull/1049))', ['FileDrop', 'FileField']],
      ['changed', 'A ghost-danger button shows a light danger wash while it is pressed. ([#1088](https://github.com/apliteni/apliteni-ui/pull/1088))', ['Button']],
      ['changed', 'The chart period label, footer tagline, sign-in subtitle and scope description use the kit line heights. ([#1088](https://github.com/apliteni/apliteni-ui/pull/1088))', []],
      ['changed', 'A card that starts with its title gives the title 8px more room above it. ([#987](https://github.com/apliteni/apliteni-ui/issues/987))', ['Card']],
      ['changed', 'A back link stands 12px above the page title it leads back from, not 20px. ([#987](https://github.com/apliteni/apliteni-ui/issues/987))', []],
      ['fixed', 'A file field that lists files names its list and its Remove all button after the field label. ([#1089](https://github.com/apliteni/apliteni-ui/pull/1089))', ['Field']],
      ['deprecated', '`FileField` `onFileChange` is deprecated and kept for one release. Action: move to the controlled `files` and `onFiles`. ([#1049](https://github.com/apliteni/apliteni-ui/pull/1049))', ['FileField']],
      ['added', 'A ghost-danger `Button` variant. ([#1045](https://github.com/apliteni/apliteni-ui/pull/1045))', ['Button']],
      ['fixed', 'A chart keeps its readout inside its card, clear of a bar value label and a bar above zero. ([#1048](https://github.com/apliteni/apliteni-ui/pull/1048))', ['Chart']],
    ],
  },
  {
    v: '0.243.0', date: '2026-12-05',
    changes: [
      ['added', 'The brand icon set now has 20 platform marks, from GitHub and LinkedIn to X, YouTube, Instagram and Bluesky, and an X close mark. ([#1070](https://github.com/apliteni/apliteni-ui/pull/1070))', ['Icon']],
      ['changed', 'A dropdown row shows a rounded grey band under the pointer. A chosen row shows only its check, with no fill. A row status shows as plain text. ([#1078](https://github.com/apliteni/apliteni-ui/pull/1078), [#1082](https://github.com/apliteni/apliteni-ui/pull/1082))', ['Dropdown']],
      ['changed', 'In a menu dropdown with a choice, the chosen row shows its check at the row end, as in a select. ([#1082](https://github.com/apliteni/apliteni-ui/pull/1082), [#1084](https://github.com/apliteni/apliteni-ui/pull/1084))', ['Dropdown']],
      ['changed', 'A text link shows the body ink colour with an underline, which grows thicker on hover. A standalone link shows an underline only on hover. Neither changes colour. ([#1072](https://github.com/apliteni/apliteni-ui/pull/1072), [#1082](https://github.com/apliteni/apliteni-ui/pull/1082))', ['Callout']],
      ['changed', 'Filter chips, the Filter button and dropdowns show the grey field edge on hover, not the accent, as a search field does. ([#1085](https://github.com/apliteni/apliteni-ui/pull/1085))', ['FilterBar', 'Dropdown']],
      ['changed', 'A dropdown panel with head actions, unread rows or rows with parts fits its widest row, up to 420px and the room in the view. ([#1084](https://github.com/apliteni/apliteni-ui/pull/1084))', ['Dropdown']],
      ['changed', 'A small 32px field draws a round corner, as a filter chip does, not the squircle corner. ([#1085](https://github.com/apliteni/apliteni-ui/pull/1085))', ['Fields']],
      ['changed', 'In a card board, each column title now stands 8px above its first card. ([#1082](https://github.com/apliteni/apliteni-ui/pull/1082), [#1084](https://github.com/apliteni/apliteni-ui/pull/1084))', ['Card']],
      ['changed', 'In a movable card, the title, the facts row and the status badge stand 8px apart, and the badge keeps its own width. ([#1084](https://github.com/apliteni/apliteni-ui/pull/1084))', ['Card']],
      ['changed', 'A pressed button shrinks a little and darkens instead of moving down. A hovered link card casts a deeper shadow instead of lifting. ([#1073](https://github.com/apliteni/apliteni-ui/pull/1073))', ['Button', 'Card']],
      ['changed', 'A hovered table row shows a grey fill with strong lines above and below, and the fill reaches the card edge. Touch screens show no hover. ([#1076](https://github.com/apliteni/apliteni-ui/pull/1076))', ['Table']],
      ['changed', 'The footer social links use the kit brand marks and keep their accent hover. Brand marks are filled and drawn in the body text colour. ([#1070](https://github.com/apliteni/apliteni-ui/pull/1070))', ['Footer']],
      ['changed', 'A status, an identifier and a plain value no longer share a look: a status keeps its badge, an identifier the code style, a time or amount stays plain. ([#1068](https://github.com/apliteni/apliteni-ui/pull/1068))', []],
      ['changed', 'Inside a drawn box a control starts its label on the box padding edge, not the page title edge. A toolbar below card content now sits 8px below it. ([#1038](https://github.com/apliteni/apliteni-ui/pull/1038))', ['Card']],
      ['changed', 'A form tab beside a sidebar keeps the wide column when the page other tabs are wide, with a one-third sidebar for page actions. ([#1075](https://github.com/apliteni/apliteni-ui/pull/1075))', []],
      ['fixed', 'The toast stack no longer crashes the page when the viewport is as tall as the page. ([#1071](https://github.com/apliteni/apliteni-ui/pull/1071))', ['Toast']],
    ],
  },
  {
    v: '0.242.0', date: '2026-12-04',
    changes: [
      ['removed', '`Feedback` is removed. Action: to ask for a note on a passage, put a button beside it that opens a `Modal`. ([#1012](https://github.com/apliteni/apliteni-ui/pull/1012))', ['Feedback']],
      ['removed', '`AccentPicker` is removed. `ACCENTS` stays. Action: draw your own accent control and set `data-accent` from it. ([#1012](https://github.com/apliteni/apliteni-ui/pull/1012))', ['AccentPicker']],
      ['removed', '`SuccessPanel` is removed. `Success` stays for a whole screen. Action: show a confirmation inside a page with a success `Callout` or a `Toast`. ([#1035](https://github.com/apliteni/apliteni-ui/pull/1035))', ['Success']],
      ['changed', 'A chosen `Segmented` tile shows its fill and a bold label, with no check mark. ([#1026](https://github.com/apliteni/apliteni-ui/pull/1026))', ['Segmented']],
      ['added', 'Use tiles alone on a row, or as a filter with the new `.ui-toolbar__sep` line before the next control. Beside other controls, use a quiet dropdown. ([#1026](https://github.com/apliteni/apliteni-ui/pull/1026))', ['Segmented', 'Guidelines']],
      ['changed', 'A quiet dropdown that starts its row now lines up its value with the text edge. ([#1026](https://github.com/apliteni/apliteni-ui/pull/1026))', ['Dropdown']],
      ['changed', 'A plain card that holds a table keeps its box. In a flat card, a hovered or chosen row band reaches past the text edge with rounded ends. ([#1015](https://github.com/apliteni/apliteni-ui/pull/1015))', ['Card', 'DataTable']],
      ['changed', 'On a screen with a pointer, a table hides its idle scroll bar until the pointer or the focus is inside. ([#1015](https://github.com/apliteni/apliteni-ui/pull/1015))', ['DataTable']],
      ['changed', 'An app may add a wordless button with a widely known glyph, such as an edit pencil, when it records the reason. ([#1023](https://github.com/apliteni/apliteni-ui/pull/1023))', ['Guidelines']],
      ['fixed', 'A dialog with a radio group now opens on the checked radio, and Tab moves past the group in one step. ([#1013](https://github.com/apliteni/apliteni-ui/pull/1013))', ['Modal', 'Drawer', 'AccountWindow']],
      ['fixed', 'In forced colours, the focus ring of a chosen dropdown row now shows on its highlight. ([#1022](https://github.com/apliteni/apliteni-ui/pull/1022))', ['Dropdown']],
    ],
  },
  {
    v: '0.241.1', date: '2026-12-04',
    changes: [
      ['fixed', 'The `DatePicker` calendar in a Drawer, or in another body that scrolls, now opens over the body and its footer, as a `Dropdown` panel does. Before, only a Modal did this, and the Drawer body cut the calendar off at the footer. It opens above its trigger when the whole calendar does not fit below it and the view has more room above, as it did in a Modal before. `dropdownLift` and `dropdownSide` take `{ whole: true }` for this. When neither side of the trigger has room for the whole calendar, it opens as the bottom sheet that a phone uses, at any width. The calendar is no longer cut at the 300px height cap of a list. The sheet grows to show the whole calendar, up to the height of the view, so a short view, such as a phone on its side, no longer scrolls the weeks out of view. Part of #1006.', ['DatePicker']],
    ],
  },
  {
    v: '0.241.0', date: '2026-12-04',
    changes: [
      ['changed', '`Segmented` draws square-cornered tiles with a 1px edge in place of the pill strip. The chosen tile has the grey selected fill, no edge and a small check before its label. A strip is now a radio group, so a test that looks for a pressed button must look for a checked radio. A wordless tile on a toolbar is a square of the row\'s height: 32px with a mouse and 44px on a touch screen. Part of #979.', ['Segmented']],
      ['added', '`Segmented` takes `multiple`: each tile is a checkbox, `value` is a list, and `onChange` gets the new list. An option\'s `isNew` puts an 8px accent dot after its label. Part of #979.', ['Segmented']],
      ['changed', 'A checked checkbox or radio keeps the field fill and takes a strong edge and mark, with no accent. Its resting edge is 1px. Part of #979.', ['Checkbox']],
      ['changed', 'A `Dropdown` trigger with the button look answers as a quiet button: under the pointer, while pressed and while its menu is open, it takes the grey fill and keeps its own edge, with no accent. Part of #979.', ['Dropdown']],
      ['added', '`CheckList` takes `appearance="blocks"`: each option is a box with its hint as a second line, and a chosen block has the grey selected fill. Part of #979.', ['Checkbox']],
      ['added', '`Tabs` items take `isNew`, which puts the new-item dot after the label. Set it to `false` when the user opens the tab, and the dot goes without moving the tabs. Part of #979.', ['Tabs']],
      ['changed', 'In a setting row on a phone, the tiles wrap under the label and the first tile stands on the row\'s text edge. `ui-card__row--tight-choice` has no effect now. Part of #979.', ['Card']],
      ['added', 'The Component choice guideline page has a new rule, "Choose the form of a choice". Selection rules on the Colour and theming page now name tiles and blocks. Part of #979.', ['Guidelines']],
    ],
  },
  {
    v: '0.240.0', date: '2026-12-04',
    changes: [
      ['fixed', 'Breaking change fixed: 0.190.0 removed the light card\'s fill, edge and faint shadow with no opt-in, and since 0.228.0 a light card kept its 24px inset with no visible edge. In the light theme a card now draws its fill, its edge and its faint shadow again. This applies to `Card` and to each screen built on a card, such as a settings section. In light, `.ui-hairline` draws its line only on a block with no box, such as a flat card. The dark theme is unchanged. Part of #987.', ['Card']],
      ['added', '`Card` takes `elevation`: `soft` draws an edge and no shadow, for a block of an overview, `raised` draws the stronger edge and, in light, the faint shadow, for the head of a detail page, and `flat` draws no fill, edge, shadow or inset, so its text starts on the column edge. The classes are `.ui-card--soft`, `.ui-card--raised` and `.ui-card--flat`, and the new tokens are `--card-edge-soft` and `--card-edge-raised`. A card that names no level is unchanged. A flat group\'s title has a line under it, its first row stands 12px under the line, and two flat groups stand 32px apart. Part of #987.', ['Card', 'Foundations']],
      ['added', '`Card` takes `rows="lines"` for a line between rows, or `rows="space"` for 12px of space and no line, in both themes. `headLine` puts the title row on a band with a line under it. The new `CardSection` splits a card into parts with a line across the card, and cards with sections in one row take one height, with the last section at each card\'s end. `.ui-card__end` holds a row\'s value and its actions. Part of #987.', ['Card', 'CardSection']],
      ['changed', 'A boxed card\'s title stands 8px over its first row, also when the rows have lines. A title row with tools stands 24px over what follows, also on a touch phone, where it stood 12px before. The second line of a card row is 14.5px in body ink, not 13px. Part of #987.', ['Card']],
      ['changed', 'A card row keeps its label beside its value only while the label has at least 8rem (128px). In a narrower row the value moves under its label as one block, where before the label wrapped word by word. On a screen 560px wide or narrower, a value now stands 4px under its label, not 20px. A row with a button or a switch keeps 20px between its label and its control. A row whose value is text, a plain link, a select or a text field takes the new spacing, so check such rows in narrow cards and on a phone. In the app shell at 720px or narrower, a row keeps the shell\'s 12px. A row that ends in a glyph keeps the glyph at its end at every width. Part of #987.', ['Card']],
      ['changed', 'A flat card\'s title, a card section\'s title and a drawer\'s group title share one quiet title: 18px, regular, in body ink, the new `group-title` rank. The light drawer now draws the line under each group title. Part of #987.', ['Card', 'Drawer', 'Foundations']],
      ['changed', 'In a flat group, everything that follows the title line stands 12px under it: a row, a field, a `ThemeChoice`, a table or a paragraph. Before, only a row did, and a field touched the line. Part of #987.', ['Card']],
      ['added', '`.ui-card__row--setting` keeps a label and one short control, such as a select, side by side while the label has 8rem, also on a phone. The control takes a third of the row, and half of it at 560px or narrower. Part of #987.', ['Card']],
      ['added', '`.ui-card__row--open` makes a whole card row one link or button that opens its record, with its status or glyph on the row\'s end edge. Under the pointer the row takes the band of a hover table in a card: it reaches 16px past the text edge, 12px on a phone, with rounded ends, and the text stays on the text edge. Part of #987.', ['Card']],
      ['fixed', 'A `Modal` or a `Drawer` keeps the title, the body and the footer that it showed while open until it has closed. Before, a form that cleared its state on close emptied its label during the closing motion, and the panel shrank under the reader. Part of #987.', ['Modal', 'Drawer']],
      ['fixed', 'A native select (`.ui-select`) keeps one height while a web font loads. Before, Chromium kept the height of the fallback font until the first hover, so the select grew by 2px under the pointer and the rows under it moved. Its line height is now 1.3, and in IBM Plex Sans it stays about 45px tall (44.84px). Part of #987.', ['Fields']],
      ['added', 'The new Cards guideline page has twelve rules for card levels, row layouts, sections, the header line, a flat group\'s title, a short control beside its label, short record rows and rows that open their record. The Spacing page gains Give a flat group the group gap. The Button labels rule Match the shape to the task and the Button docs now say: link buttons for small row actions, and pills for commitments and the main action. The `plus` glyph may stand alone as Add beside a group title. Part of #987.', ['Guidelines', 'Button']],
    ],
  },
  {
    v: '0.239.4', date: '2026-12-04',
    changes: [
      ['fixed', 'The `DatePicker` calendar in a `Field` is as wide as the calendar again, not as wide as its trigger, so the weekday names and the month name keep one line. A list panel in a `Field` is still as wide as its trigger. Part of #1006.', ['DatePicker']],
    ],
  },
  {
    v: '0.239.2', date: '2026-12-04',
    changes: [
      ['added', 'A `Dropdown` menu panel takes `head={{ title, actions }}`: a title and one or two small borderless buttons, which the arrows reach before the rows. An action with `icon: \'checkCheck\'` (Mark all read) or `icon: \'gear\'` (Preferences) is wordless, and its label is its name and hover title. Part of #970.', ['Dropdown']],
      ['added', 'A `Dropdown` menu panel takes `error={{ message, onRetry }}`: the message with a danger glyph and a small Retry button in place of the rows. Retry keeps the panel open, and the focus goes to the first row that loads, or to the trigger. Part of #970.', ['Dropdown']],
      ['added', 'A `Dropdown` row takes `aside`, a short fact at its end such as a time, and `unread`: a semibold label, the accent dot under the time and the hidden words ", unread". When any row sets `unread`, every row of the panel runs the full width with square corners. Part of #970.', ['Dropdown']],
      ['added', 'A `Dropdown` row takes `actions`, one or two small buttons under its text, and `onArchive`, a wordless Archive button at its end. The title is then the link that picks the row, and the arrows reach the title, the actions and Archive in order. After Archive, the focus goes to the next row\'s title. Part of #970.', ['Dropdown']],
      ['added', 'A `Dropdown` glyph trigger can show a count: put a `Badge` in a `.ui-dropdown__count` span for a red pill on the trigger\'s top end corner. The count on a band action, such as the bell in the top bar, has no ring. Part of #970.', ['Dropdown', 'Page shell']],
      ['changed', 'A ghost button in a `Dropdown` panel foot has no edge. Under the pointer it takes a menu row\'s hover ground, and its label lines up with the panel title. Part of #970.', ['Dropdown']],
      ['added', 'The kit ships the Lucide archive glyph as `archive`. A menu panel row\'s Archive is the one place where it can stand without its word. Part of #970.', ['Icons']],
      ['changed', 'The Notifications showcase bell uses the panel head, the error state, unread rows and rows with Archive, Retry, Accept and Decline. Archive shows Undo in a toast, and the empty panel and the foot have no extra buttons. Part of #970.', ['Showcases']],
      ['added', 'The Dropdown guideline page has four rules for the menu panel: Show a failed load in the panel, Put panel actions in the head, Mark unread rows and Give a row its own buttons. Part of #970.', ['Guidelines']],
      ],
    },
    {
    v: '0.239.0', date: '2026-12-03',
    changes: [
      ['changed', 'A `Chart` marks its active mark in the same way in every variant, look and tone: the bar, stacked part, slice or point under the pointer, a tap or the arrow keys takes a darker shade of its own tone in light and a lighter one in dark, and no other mark changes or dims, so a bar in `accent`, `bad` or `neutral` no longer rests at 85%. While keyboard focus is in the chart, the active bar, stacked part or slice also takes a 2px ring of `--strong`. A `bars` chart with a line and a `spark` draw a point on the active value, and keep 5px free at the top and the floor of the plot for it. Part of #988.', ['Chart']],
      ['added', 'New tokens `--chart-accent-hover`, `--chart-accent-soft-hover`, `--chart-good-hover`, `--chart-bad-hover`, `--chart-warn-hover`, `--chart-info-hover` and `--chart-neutral-hover` hold the shade an active chart mark takes. Each clears 3:1 on the card and the page in both themes. Part of #988.', ['Chart']],
    ],
  },
  {
    v: '0.238.0', date: '2026-12-03',
    changes: [
      ['added', '`Button` has a `soft` variant: a quiet grey fill with no edge and body ink. On a floating panel use `outline`, because the soft fill does not show there in the dark theme. Part of #979.', ['Button']],
      ['changed', 'A `secondary` or `outline` button no longer shows the accent on hover. It takes the quiet grey fill and keeps its edge. A `ghost` button takes its fill and no edge on hover, and a `danger` button shows its own pink edge, not the accent. Clear all in a `FilterBar` darkens and underlines its words on hover, with no accent wash. Part of #979.', ['Button']],
      ['added', '`TextField` takes `action`: `reveal` shows and hides a password with an eye, `clear` empties the field with a cross, and `copy` copies its value. `CopyButton` puts the same copy glyph after a value that the user cannot edit. Each glyph has no outline, is named by its verb and the field label, and keeps a 44px tap zone on a touch screen. Part of #979.', ['Fields']],
      ['changed', '`SearchField` shows a cross that clears the field while it holds text. The field keeps the room of the cross while it is empty, and the placeholder can use that room. The cross is a Tab stop after the field, and in `QuerySearch` Escape on it closes the list. Part of #979.', ['SearchField', 'QuerySearch']],
      ['changed', 'The `eye` and `eyeOff` glyphs now use the Lucide paths. `eye`, `eyeOff` and `x` are allowed without a word in or beside a field. Part of #979.', ['Icon']],
      ['added', 'The Button labels guideline page has a new rule, "Draw a field action as a bare glyph". "Emphasize one action" now asks for one quiet weight in a group. Part of #979.', ['Guidelines']],
    ],
  },
  {
    v: '0.237.6', date: '2026-12-03',
    changes: [
      ['changed', 'At the end of the list, `LoadMore` now draws a thin line across its place, in the table\'s line colour, instead of the words "No more requests". A screen reader still hears "No more" and the plural noun. The line keeps the focus handover and the kit focus ring, and it shows in forced colours. Part of #969.', ['LoadMore']],
    ],
  },
  {
    v: '0.237.5', date: '2026-12-03',
    changes: [
      ['fixed', '`LoadMore` no longer scrolls when a page lands. Before, it scrolled the focused control back into view, so the view jumped past the new rows, and with `auto` the list loaded page after page by itself. Now the view stays, and if the focus was in the part, it goes to the first new row, where the part stood. Part of #969.', ['LoadMore']],
      ['changed', 'With `LoadMore`, the new rows, the error and the end line fade in. While a page loads, the part is marked busy. Give `DataTable` your `loading` too, so the table is marked busy. Part of #969.', ['LoadMore', 'DataTable']],
      ['fixed', 'The `LoadMore` end line shows the kit focus ring. Before, it showed the browser outline at 2.40:1. While the infinite list loads, the busy dots start on the text edge. Part of #969.', ['LoadMore']],
    ],
  },
  {
    v: '0.237.4', date: '2026-12-03',
    changes: [
      ['changed', 'Includes the changes of 0.236.26 to 0.236.28: one selected style for every current or selected entry, and the Dashboards and reports rules for card parts and chart kinds. Part of #969.'],
    ],
  },
  {
    v: '0.237.3', date: '2026-12-03',
    changes: [
      ['fixed', '`LoadMore` now scrolls the control that has the focus back into view when a page lands. Before, the new rows pushed Load more, Retry or the end line below the view, so a keyboard reader could not see the focus, also after Retry. The control stops 16px from the edge, so its focus ring shows. Part of #969.', ['LoadMore']],
    ],
  },
  {
    v: '0.237.2', date: '2026-12-03',
    changes: [
      ['added', 'The Pagination guideline page has two new rules. Add rows with Load more: when readers scan a list from the top, the next page goes under the rows. Load by itself only at the page end: a list loads by itself only in a feed with nothing under it, and Load more stays for the keyboard. Each rule has a Do and a Don\'t picture. Part of #969.', ['Guidelines', 'LoadMore']],
      ['changed', 'The Pagination rule Offer consumer page sizes now says that a source which sets the size or gives no total keeps one fixed size and no rows control. Part of #969.', ['Guidelines']],
    ],
  },
  {
    v: '0.237.1', date: '2026-12-03',
    changes: [
      ['added', 'A new `LoadMore` part adds the next page under the rows of a list. It shows a small Load more button, which keeps its size and focus while a page loads. After an error it shows your words with Retry, and at the end it says "No more" and the plural noun, such as "No more requests". With `auto` it loads when it comes within 200px of the view, shows only the busy dots while it loads, and stops after an error until Retry. A screen reader hears the rows on screen. Give it to `DataTable` as `pager`. Part of #969.', ['LoadMore', 'DataTable']],
    ],
  },
  {
    v: '0.237.0', date: '2026-12-03',
    changes: [
      ['changed', '`DataTable` with `pager={false}` now shows every row that it gets. Before, it drew no pager but still cut the rows at `pageSize`, so the reader had no way to reach the next page. Part of #969.', ['DataTable']],
      ['added', 'The `pager` prop of `DataTable` also takes a node, such as a Load more part. The table puts the node where the pager goes, 16px under the table, and shows every row. Part of #969.', ['DataTable']],
    ],
  },
  {
    v: '0.236.28', date: '2026-12-03',
    changes: [
      ['changed', 'Every current or selected entry of a list or menu now has one look: strong ink on a quiet grey ground, as in `AccountWindow`. This covers the side navigation and the shell rail, the phone menu, the current page in the `AccountMenu` (no longer accent ink), the active row of `CommandPalette` and its icon (no longer accent), the chosen row of `Dropdown` and `FilterBar` (no longer a soft accent tint), the chosen version in `VersionSwitcher` (no longer a soft accent tint), and the chosen `ThemeChoice` card. A glyph in the row takes the row\'s ink, such as the icon and the external-link sign of a chosen `Dropdown` row, the icon of the current `AccountMenu` page, the caret of the current group in the side navigation and the dot of a current row with no icon on a folded rail. A chosen row keeps its check, and keeps its ground under the pointer. In a floating menu or panel the ground is one step darker, so it stays visible. Hover, focus and disabled keep their own look. In forced colours the current page of `AccountMenu` takes the system highlight. Part of #877.', ['AccountMenu', 'CommandPalette', 'Dropdown', 'FilterBar', 'VersionSwitcher', 'ThemeChoice', 'AppShell']],
      ['added', 'The custom properties `--selected-fill` and `--selected-ink` give the ground and the ink of a current or selected entry. Part of #877.', ['Foundations']],
      ['removed', 'The custom properties `--nav-active-fill`, `--float-row-selected` and `--float-row-selected-hover` are removed. Use `--selected-fill`. Part of #877.', ['Foundations']],
    ],
  },
  {
    v: '0.236.26', date: '2026-12-02',
    changes: [
      ['added', 'The Dashboards and reports guideline page has two new rules. "Add each card part only for a job" shows a chart card with its period menu, its Chart and Table switch and its chart, and then without each part. "Choose the chart for the question" shows a card for each chart kind of the kit, and says that a spark takes no period menu and no switch. Part of #870.', ['Guidelines']],
    ],
  },
  {
    v: '0.236.24', date: '2026-12-02',
    changes: [
      ['fixed', 'A focused menu trigger of a `Dropdown`, such as a row\'s actions button, draws the accent ring 2px off its edge again, as a button does. A select trigger keeps the flush ring of a field. Part of #877.', ['Dropdown']],
      ['fixed', 'On a touch screen the steps of the `steps` `Pagination` now stand 12px apart, and each step is a 44 by 44 target at every width. The steps keep their 32px size, and with a mouse nothing changes. Part of #877.', ['Pagination']],
      ['fixed', 'On a touch phone the account button of `TopBar` is now a 44 by 44 target, and so is the theme switch beside it. The gap between the two opens from 8px to 12px. Part of #877.', ['TopBar']],
    ],
  },
  {
    v: '0.236.23', date: '2026-12-02',
    changes: [
      ['changed', 'A focused text field, text area, select, `Dropdown` trigger, `Dropdown` search field, `FilterBar` chip and feedback box now keeps its border, also its pink invalid border, and draws the accent ring right outside it, with no gap. Buttons and other controls keep the ring with its 2px gap. Part of #877.', ['SearchField', 'DatePicker', 'Dropdown', 'FilterBar']],
      ['changed', 'The `steps` `Pagination` now puts First, Previous and Next right after the total, at the start of the row, and the rows select at the far end. On page 1 First keeps its place hidden, so Previous and Next do not move. The `numbered` and `jump` pagers do not change. Part of #877.', ['Pagination', 'DataTable']],
      ['changed', 'The open section of `AccountWindow` now uses the normal strong ink on its grey ground, not the accent. It keeps `aria-current`. Part of #877.', ['AccountWindow']],
    ],
  },
  {
    v: '0.236.22', date: '2026-12-02',
    changes: [
      ['fixed', 'The initials on the `AccountMenu` button of `TopBar` are now hidden from assistive technology, as the `Avatar` mark is. The button keeps the name "Account", which now holds all of its read text. Part of #877.', ['AccountMenu', 'TopBar']],
      ['changed', 'The DataTable "Server paged" story now pages 120 rows with 25, 50 and 100 rows a page, and starts at 100, as the Pagination page asks. Part of #877.', ['DataTable']],
    ],
  },
  {
    v: '0.236.21', date: '2026-12-02',
    changes: [
      ['changed', 'The `steps` `Pagination` now shows the total and a noun, such as "4,812 Transactions", in place of the row range. Give the noun in `totalLabel`, or in `pagerTotalLabel` on `DataTable`. Without it the pager counts rows. A screen reader still hears the page. The `numbered` and `jump` pagers keep the range. Part of #877.', ['Pagination', 'DataTable']],
      ['changed', 'The `AccountWindow` rail is now a panel from the top edge to the bottom edge, with one line toward the section. In dark it takes the card ground. Part of #877.', ['AccountWindow']],
    ],
  },
  {
    v: '0.236.20', date: '2026-12-01',
    changes: [
      ['fixed', 'On a folded `AppShell` sidebar, the name that shows beside a row, the fold button or the account button now paints over the page. Before, a search field, a card title, a table head or the band could cover it. Part of #965.', ['AppShell']],
    ],
  },
  {
    v: '0.236.19', date: '2026-12-01',
    changes: [
      ['fixed', 'An open `SidebarNav` or `AppShell` group with a `status` now closes on one touch or pen tap. Before, the first tap did nothing that a person could see. A `Tooltip` with `readoutFirst` and no words no longer holds a tap. Part of #965.', ['SidebarNav', 'AppShell', 'Tooltip']],
      ['fixed', 'On a folded sidebar, an open group with a `status` and no `icon` or `leading` shows the dot on the glyph column. Before, the row was blank. Part of #965.', ['SidebarNav', 'AppShell']],
    ],
  },
  {
    v: '0.236.18', date: '2026-12-01',
    changes: [
      ['added', 'A `SidebarNav` row and an `AppShell` section or sub-item take `status`, with `text` and an optional `tone` of `danger` or `warn`. The row ends with a status sign, and its name ends with the text, such as "Workspace, 3 failed syncs". Focus or the first tap opens the text in a readout, and the next tap follows the row. A closed group shows its sign, and an open group leaves it to its rows. Part of #965.', ['SidebarNav', 'AppShell']],
      ['added', 'A `Tooltip` with `control` takes `readoutFirst`: the first touch or pen tap opens the readout and does not run the control. A readout with no words no longer opens an empty box. Part of #965.', ['Tooltip']],
    ],
  },
  {
    v: '0.236.17', date: '2026-12-01',
    changes: [
      ['fixed', 'With `scrollOnPageChange`, a page change now brings the start of a table back into view inside a scroll container too. Before, a table clipped above the top of its container did not scroll back. Part of #877.', ['Pagination', 'DataTable']],
    ],
  },
  {
    v: '0.236.16', date: '2026-12-01',
    changes: [
      ['added', 'A `Dropdown` row and an `AppShell` account row take `external`. The row opens its `href` in a new tab, ends with the external-link glyph, and a screen reader hears "opens in a new tab" after its name. Part of #877.', ['Dropdown', 'AppShell']],
      ['changed', 'An `AppShell` account menu whose rows have no `icon` shows no icon on the Theme row and on Sign out either. A menu with one or more icons is as before. Part of #877.', ['AppShell']],
      ['changed', 'In `AppShell`, the arrow of the back link starts on the left edge of the page title. Before, it started 8px further in. The Going back guideline pictures do the same. Before, their arrow stood left of the title. Part of #877.', ['BackLink', 'AppShell', 'Guidelines']],
      ['removed', 'The Colour and theming guideline page no longer has the rule Theme checks. It was a step before a pull request, not a rule for a screen. Part of #877.', ['Guidelines']],
    ],
  },
  {
    v: '0.236.15', date: '2026-12-01',
    changes: [
      ['changed', 'The `steps` variant of `Pagination` shows First, Previous and Next as circular glyph buttons with no border, and no Last. First shows only after page 1. Each step keeps its name, such as "Next page". A test that finds a step by the name Next or Last must change. Part of #877.', ['Pagination']],
      ['added', '`Pagination` and `DataTable` take `scrollOnPageChange`. When it is on, a page change brings the start of the table, or of a given element, into view. It is off by default. Part of #877.', ['Pagination', 'DataTable']],
    ],
  },
  {
    v: '0.236.14', date: '2026-12-01',
    changes: [
      ['fixed', 'When the figures of a `StatBand` do not fit on one row, the band stacks them, one figure to a row. Before, the last figure wrapped alone to a second row. A band whose figures fit keeps its row. Part of #944.', ['StatBand']],
    ],
  },
  {
    v: '0.236.13', date: '2026-11-30',
    changes: [
      ['fixed', 'In a card, the first column of a `Chart` table starts on the edge of the chart\'s title, figure and range menu. Before, it started 16px further in. Part of #870.', ['Chart']],
      ['fixed', 'On a touch screen, a tap on a `Chart` bar opens its readout when the page is still scrolling, and when the tap is near the foot of a stacked bar. Before, the end of the scroll closed the readout at once. Part of #870.', ['Chart']],
      ['changed', 'The Prev and Next steps of `Pagination` show a chevron that points their way. Their words and names stay. Part of #877.', ['Pagination']],
    ],
  },
  {
    v: '0.236.12', date: '2026-11-30',
    changes: [
      ['changed', 'On the Colour and theming guideline page, both pictures of the rule Limit selection accents show the tabs and a period control under them, with the tinted count on the selected tab. The Don\'t gives the period the accent fill, a second accent signal. Part of #877.', ['Guidelines']],
      ['changed', 'On the Going back guideline page, each picture is a page: the back link, the title row, and the page content under them. Part of #877.', ['Guidelines']],
      ['fixed', 'In the dark theme, a table in a guideline picture takes the ground of the picture. Before, it showed the darker page ground. Part of #877.', ['Guidelines']],
      ['fixed', 'On the Account and settings guideline page, the account window has the edge and the shadow of a kit modal, with no grey frame around it. Before, a border and a ring made a soft double edge. Part of #877.', ['Guidelines']],
    ],
  },
  {
    v: '0.236.10', date: '2026-11-30',
    changes: [
      ['fixed', 'A tab row whose tabs all fit paints no edge fade. Before, the fade painted the page ground at both ends of the row, so a dark band showed when the row stood on a ground that is not the page ground. A row that scrolls keeps its edge shades. Part of #877.', ['Navigation']],
      ['changed', 'On the Charts guideline page, the rule Switch a chart to its table shows a Savings card. The Balance card stands only in the rule Give each range one control, so no two rules show the same chart. Part of #877.', ['Guidelines']],
      ['changed', 'On the File drop guideline page, the rule Paint the target only while a file is over it has a switch above its pair, File over target and No file. With No file, neither picture paints a target. The Do target reads Drop statement here. Part of #877.', ['Guidelines']],
      ['changed', 'On the Microcopy and tone guideline page, the unnamed button in the Don\'t of Name every control shows None in the example as its name line. Part of #877.', ['Guidelines']],
    ],
  },
  {
    v: '0.236.9', date: '2026-11-30',
    changes: [
      ['changed', 'On a touch phone, the row of a `Chart` head trend is at least 32px high, so the trend reaches 44px without a range menu too. Before, its tap reached into the figure above it. Part of #938.', ['Chart']],
    ],
  },
  {
    v: '0.236.8', date: '2026-11-30',
    changes: [
      ['changed', 'On a page, the block after a stat band stands one group gap, 32px, below the figures. Before, a card or another block after a band stood 52px below it. A toolbar after a band does not move. Part of #870.', ['StatBand']],
      ['changed', 'On a touch phone, a tap reaches the trend in a `Chart` head 44px high, and opens its basis. With a mouse, the trend keeps its size. On the Charts guideline page, the range menu of the card with only a table also reaches 44px. Part of #938.', ['Chart', 'Guidelines']],
    ],
  },
  {
    v: '0.236.7', date: '2026-11-30',
    changes: [
      ['changed', 'The Dashboard showcase fits one screen at 1280 by 800 in the Chart and the Table view, with the period control in the title row. The spend chart shows only the six most recent months, and no screen shows older months. The exception dates and the filters are in the Report showcase, behind a Full report link. Part of #870.', ['Showcases']],
      ['changed', 'At 560px and below, the title-row tools always stand under the page title. Before, a title that fit beside its tools in the fallback font moved the page down when the fonts loaded. Part of #870.', ['AppShell']],
    ],
  },
  {
    v: '0.236.6', date: '2026-11-30',
    changes: [
      ['changed', 'Two guideline pages have new names: Layout and density is now Layout, and Density and accents is now Content emphasis. Their rules and the file names in `guidelines/` stay. Old story links still open the same rules. Dense tables shows one sidebar entry. Part of #877.', ['Guidelines']],
      ['changed', 'A guideline page is 24px from the top and 16px from the sides at 720px and below, as the app shell is on a phone. A Storybook sidebar row is 4px above and below its label and 8px after it. Part of #877.', ['Guidelines']],
      ['changed', 'On the Spacing guideline page, the Do and the Don\'t of each rule show the same content, so only the space differs. The four rules and their words stay. Part of #877.', ['Guidelines']],
      ['changed', 'The Finance Comparison and Pinned selection stories put the views, the small filters and the table in one open group, with no card. The table takes the width of its columns, and each company name shows once. Part of #877.', ['Showcases']],
    ],
  },
  {
    v: '0.236.5', date: '2026-11-30',
    changes: [
      ['changed', 'A new Charts guideline holds the rules for key figures, chart cards and hover readouts, each with its own example pair. It replaces the Stat bands and Hover readouts pages and takes the chart rules from Dashboards and reports. The packaged files `guidelines/stat-bands.md` and `guidelines/hover-readouts.md` are now `guidelines/charts.md`, and old story links open Charts. Part of #877.', ['Guidelines']],
      ['changed', 'Each guideline rule heading has a link button that copies the rule\'s address and says "Link copied", or "Copy unavailable" when the browser refuses. With a mouse it shows on hover or keyboard focus, and on a touch screen it always shows. Part of #877.', ['Guidelines']],
      ['changed', 'The Motion guideline shows one live example pair for each rule, and nothing moves before a press. The rule Limit selection accents of Colour and theming now allows a tinted count on the selected tab. Part of #877.', ['Guidelines']],
    ],
  },
  {
    v: '0.236.4', date: '2026-11-30',
    changes: [
      ['changed', 'On a touch screen the small control height, `--control-height-sm`, is 44px, not 40px. A small `SearchField`, `Input`, `FilterBar` and `Dropdown`, and a small `Button` or `Segmented` on a toolbar, are now 44px high there, so a small field reaches the 44px tap floor by its own height. An app that sets 44px on its small fields itself can remove that rule. Part of #938.', ['SearchField', 'Toolbar']],
      ['changed', 'A chosen wordless `Segmented` option, such as a table and board view switch, is now a grey disc with the strong ink, not an inverted pill. On a toolbar each wordless option is round: 24px with a mouse and 36px on a touch screen, and on a touch phone its outer options reach 44px. The accent and underline forms do not change. Part of #938.', ['Segmented']],
    ],
  },
  {
    v: '0.236.3', date: '2026-11-30',
    changes: [
      ['changed', 'On the Dashboards and reports guideline, the rule Leave the range out of a chart card is now Give each range one control. Put the range control on the page for shared data, or in the card of an independent chart. The Chart and Table switch is now optional: a card with one view shows its chart or its table alone. Part of #870.', ['Guidelines']],
    ],
  },
  {
    v: '0.236.2', date: '2026-11-29',
    changes: [
      ['changed', 'In the open sidebar of `AppShell`, the product name stays on one line, and a longer name ends in an ellipsis. The brand link keeps the full name in its accessible name and its title. In the folded sidebar, hover and keyboard focus on the account button no longer move the avatar. Every `AppShell` with a sidebar is affected. Part of #929.', ['AppShell']],
    ],
  },
  {
    v: '0.236.1', date: '2026-11-29',
    changes: [
      ['changed', 'Above 35rem, each `StatBand` figure keeps the width of its content and the figures start at the band\'s start edge, 40px apart, also between tiles. An open band in light draws no line between figures. Four tiles now fold two by two up to 64rem, and three tiles stack up to 48rem, so a tile never stands alone on a row. Every stat band wider than 560px is affected. Part of #928.', ['StatBand']],
    ],
  },
  {
    v: '0.236.0', date: '2026-11-29',
    changes: [
      ['changed', 'Every scroll area now shows the dropdown\'s thin, rounded, neutral scroll bar on a clear track, in both themes. This includes drawers, modals, tables, code blocks and the sidebar. On a phone, a table frame, a table card and a card board still show no scroll bar. Part of #877.', ['Foundations']],
      ['changed', 'The First, Prev, Next and Last steps of `Pagination` are now outlined secondary buttons. The page numbers, the range, the size control, the disabled ends and the loading state do not change. Part of #877.', ['Pagination']],
      ['removed', 'The feature grid classes `ui-features`, `ui-feature`, `ui-feature__icon` and the `ui-feature` heading and paragraph rules are removed, with the Feature grid story. Apps that use them must lay out the items with their own grid and kit cards. The old story link opens the Component choice guideline. Part of #877.', ['Layout']],
    ],
  },
  {
    v: '0.235.3', date: '2026-11-29',
    changes: [
      ['changed', 'Five guideline pages show their rules more clearly. Drawers spaces its label rows, File drop paints the target only on the accepting panel, Going back lines the back link\'s label up with the page title, and Account and settings gives the good window two thirds of the row. Microcopy prints the name a screen reader says under each control, and the good switch renames itself when pressed. Rule text is unchanged. Part of #877.', ['Guidelines']],
      ['changed', 'The Notifications guideline draws the bell, panel and rows of the Notifications showcase, so Mark all read, Undo, opening a row and Retry work on the page. The bell rule\'s Do now says to keep each unread event in the bell, and the 99+ count moves to its Except. Part of #877.', ['Guidelines', 'Showcases']],
    ],
  },
  {
    v: '0.235.2', date: '2026-11-29',
    changes: [
      ['changed', 'The Storybook sidebar has no React section and no Apps section. The React component stories are now in Components, and the Notifications showcase is in Showcases. Old story links still open. Part of #877.'],
      ['changed', 'A link in a table cell, including an identity link, keeps no underline on hover. The focus ring stays its cue. Tables with linked cells are affected. Part of #877.', ['Table']],
      ['added', 'Every rule heading on a guideline page now carries an id equal to its rule id, so a link to a rule scrolls the page to that rule. Part of #877.', ['Guidelines']],
    ],
  },
  {
    v: '0.235.1', date: '2026-11-28',
    changes: [
      ['fixed', 'On the Toast guideline page, the picture of a notice over the selection bar is now a still picture. Its covered buttons no longer take a tap, so every live control on the page keeps the 44px tap floor on a phone. Part of #907.', ['Guidelines']],
    ],
  },
  {
    v: '0.235.0', date: '2026-11-28',
    changes: [
      ['added', '`QuerySearch` is a list search that reads typed filters, such as `state:open`, and `@name` for a person. It suggests keys, values and people, and each known filter becomes a chip that you can edit or remove. Title words stay in the field and match the titles. `parseQuery`, `readQuery` and `matchQuery` read the same query for your list. Apps with a plain `SearchField` see no change. Part of #866.', ['QuerySearch']],
      ['added', '`MovableCard` is a card that a person moves to another column, such as a task on a board. It keeps its box in both themes and is one named Tab stop. `CardSlot` marks where a card lands, `held` leaves an empty slot, and `ui-card--lifted` keeps the moving copy fixed above the page. `ui-card-board` is the sideways scroll region for the columns, with the scroll band on keyboard focus and no scrollbar at 560px and below. Part of #866.', ['Card']],
      ['fixed', 'A pinned `DataTable` title that is a link keeps one line above 720px too, as from 561px to 720px. It is cut between `--panel-sm` and `--panel-lg`, so a long title no longer covers the other columns. Tables with a pinned, linked title are affected. Part of #866.', ['DataTable']],
      ['added', '`AppShell` takes `head="compact"`, which puts `actions` at the end of the title row and stands the next block 8px under it. Pages without it keep the actions row. Part of #866.', ['AppShell']],
      ['changed', '`QuerySearch` takes `size="sm"` for a small field, and its chips are then a small filter bar. A toolbar that starts with a `QuerySearch` keeps the search, Group by and the view switch on one line above 560px. A dropdown trigger with `ui-btn--ghost` now has no fill and no edge at rest. On a touch screen a wordless view option on that toolbar is 32px wide, and on a touch phone it reaches 44px. On a touch phone a query chip opens 11px between its label and its remove mark, so each reaches 44px. Apps that adopt `QuerySearch` are affected. Part of #866.', ['Toolbar', 'Dropdown']],
      ['added', 'Two guideline pages: Task list, with the rules Move cards on a board and Put New task beside the title, and Notification email, with the rule Link the task and the settings. The Toolbar docs now allow the create action at the end of a compact title row. Part of #866.', ['Guidelines']],
      ['added', 'Two showcases: Tasks, with a Table and a Board of the same tasks and one shared search, and Task mail, with a new task mail and a daily digest in plain text and HTML. Part of #866.', ['Showcases']],
    ],
  },
  {
    v: '0.234.1', date: '2026-11-28',
    changes: [
      ['added', 'A new Toast guideline page says to give the toast stack the inset of a bar at the bottom of the page, and to let the ring on a timed Undo show the time left. Part of #907.', ['Guidelines']],
    ],
  },
  {
    v: '0.234.0', date: '2026-11-28',
    changes: [
      ['removed', 'The `label` prop of React `Dropdown` is removed. It drew nothing since 0.206.0, and a call that still passes it no longer compiles in TypeScript. Delete the prop, and name the control with a `Field` label or with `ariaLabel`. Part of #899.', ['Dropdown']],
    ],
  },
  {
    v: '0.233.0', date: '2026-11-28',
    changes: [
      ['changed', 'Every dropdown panel is now a rounded popover: an 18px corner, rows 6px inside its edge with a 12px corner, and a thin, rounded, neutral scroll bar. This affects every select, action menu, filter chip menu, date picker, account menu and version switch. Part of #888.', ['Dropdown', 'FilterBar', 'DatePicker', 'AccountMenu', 'TopBar']],
      ['changed', 'In a dropdown panel, a hovered row now takes one quiet grey ground, the new token `--float-row-fill`. The chosen row takes a soft accent tint, `--float-row-selected`, and one step more under the pointer, `--float-row-selected-hover`. The check is the text ink, not the accent. A focused row shows the focus ring with no ground of its own. Part of #888.', ['Dropdown', 'FilterBar']],
      ['fixed', 'A dropdown in a `Field` now makes room in its trigger for each row\'s badge and check. Before, its panel, which is as wide as the trigger, broke the label of a row with a badge, or of the chosen longest row, over two or more lines. The trigger is 24px wider for the check, and wider again where a row with a badge is the widest. Part of #888.', ['Dropdown']],
      ['fixed', 'On a touch phone, the Clear control of `SelectionBar` now has a 44px tap target. Before, its target was 40px high. It looks the same. Part of #888.', ['SelectionBar']],
    ],
  },
  {
    v: '0.232.2', date: '2026-11-28',
    changes: [
      ['changed', 'The component guide, `docs/components.md`, is shorter and says each fact once. No component, prop or style changes, and every component, promise and linked heading stays. It corrects one fact for `AppShell` users: the topbar layout draws a command palette also without `palette`. Part of #888.'],
    ],
  },
  {
    v: '0.232.1', date: '2026-11-28',
    changes: [
      ['changed', 'React `DataTable` is now made of small internal parts. Its props, exports, markup, class names, look and behaviour do not change, so you do not need to change a call. Part of #888.', ['DataTable']],
    ],
  },
  {
    v: '0.232.0', date: '2026-11-28',
    changes: [
      ['fixed', 'A `Dropdown` with `search` inside a `Field` is now at least 280px wide, so its field shows the search text. In a `Modal` or a `Drawer` it is as wide as its trigger, or 280px when the trigger is narrower. It stays inside the view. Before, the panel was only as wide as the trigger. Part of #924.', ['Dropdown', 'Field']],
      ['fixed', 'An open `Dropdown` panel in a `Modal` or a `Drawer` now follows its trigger when a font loads late. Before, the panel could cover the lower part of the trigger. Part of #924.', ['Dropdown']],
    ],
  },
  {
    v: '0.231.0', date: '2026-11-27',
    changes: [
      ['changed', 'At 560px and below, the phone breakpoint, a table pins no column. A `pinnedIdentity` column and the selection column now scroll sideways with the other columns, draw no divider, and keep their whole text and logo. Above 560px the pin is as before. You do not need to change a call. Part of #902.', ['Table', 'DataTable']],
      ['changed', 'The Dense tables guideline rule Scroll instead of squeezing now says that a phone table has no pinned column. Part of #902.', ['Guidelines']],
    ],
  },
  {
    v: '0.230.0', date: '2026-11-27',
    changes: [
      ['added', 'A new `SelectionBar` shows the count of selected table rows, Clear, and one button for each action on those rows. A pick applies at once and the rows stay selected. Actions that do not fit go into More. Part of #902.', ['SelectionBar']],
      ['added', 'New `--inverse-*` tokens give one bar the other theme: dark on a light page and light on a dark page, in the page\'s accent family. Part of #902.', ['Tokens']],
      ['fixed', 'A `Dropdown` panel in the page now opens on the other side of its trigger when its own side has no room and the other side has more. A panel in a Modal or a Drawer already did this. A menu that opens upward near the top of the view no longer opens above the view. Part of #902.', ['Dropdown']],
      ['fixed', 'In a pinned `DataTable` with a selection column, the boxes now start on the table\'s text edge, as in an unpinned table, and the next column\'s words keep half a cell gap from the boxes\' divider. Before, the boxes stood 6px in from the table\'s start and the words touched the divider. Part of #902.', ['DataTable']],
      ['added', 'A new Selection bar guideline page sets the bar\'s theme, a pick that applies at once with a notice, and the rest of the actions in More. Component choice sends the actions for selected rows to the bar. Part of #902.', ['Guidelines']],
    ],
  },
  {
    v: '0.229.0', date: '2026-11-27',
    changes: [
      ['changed', 'A filter chip now keeps the width of its longest value up to 128px, in place of 224px, so five chips with long values fit one line beside a search field at 1440px. A pick still does not move the row. A longer value ends with an ellipsis, and the hover title, the trigger name and the menu keep the full value. Part of #915.', ['FilterBar']],
      ['added', 'A filter takes `maxWidth`, in CSS pixels, to give its chip a different cap. `--ui-filter-chip-max` set on the toolbar or another box around the bar now reaches every chip. Before, the bar replaced it with its own value. Part of #915.', ['FilterBar']],
      ['changed', 'A filter chip now has the accent edge under the pointer, while pressed and while its menu is open. Before, it showed no hover. Part of #915.', ['FilterBar']],
      ['changed', 'A dropdown trigger now keeps its hover answer while pressed and while its menu is open: the accent edge on a select, and the hover fill on a trigger with no edge, such as the account block, a band control, a band action, the head control and a column menu. Before, a menu opened by a tap or left by the pointer showed nothing on its trigger. An off trigger keeps its off edge while pressed. Part of #915.', ['Dropdown', 'AppShell', 'AccountMenu', 'TopBar', 'ThreeColumnPage', 'DatePicker']],
      ['changed', 'The Dense tables guideline has a new rule, Cap long filter chips. Part of #915.', ['Guidelines']],
    ],
  },
  {
    v: '0.228.0', date: '2026-11-27',
    changes: [
      ['changed', 'Every visible change of state is now a smooth transition with a kit duration and easing, except a hover, the focus ring and text typed in a field, which change in one step. A count or a status line that changes in place, such as the `Pagination` status or a `StatBand` figure, cross-fades in 150ms, and the React theme control cross-fades the whole page, its scrollbar and any open scrim in 250ms. Under reduced motion, and where the browser has no view transition, each change is one step. Part of #900.', ['Pagination', 'Stat band', 'ThemeToggle']],
      ['changed', 'In the light theme a card now keeps the dark theme\'s spacing, so its text no longer hangs out to the page title\'s edge, and no box changes place or size when the theme changes. Only the paint differs: a light card draws no fill, edge or shadow, and a table in it and a drawer group title keep the dark theme\'s spacing. Part of #900.', ['Card', 'Table', 'Drawer']],
      ['added', 'The Motion guideline has a new rule, Every visible change is a smooth transition. Part of #900.', ['Guidelines']],
    ],
  },
  {
    v: '0.226.0', date: '2026-11-27',
    changes: [
      ['added', '`ThreeColumnPage` and `SplitLayout` take `resizable`, so the reader can drag the line between two columns above 860px, or move it with the arrow keys. It is off by default, so no current page changes. Each column keeps its limits, and `onResize` with `widths` or `primaryWidth` lets an app keep the widths after a reload. Part of #903.', ['ThreeColumnPage', 'SplitLayout']],
    ],
  },
  {
    v: '0.225.0', date: '2026-11-27',
    changes: [
      ['changed', 'A link in running text, such as a paragraph, a list item, a caption or a hint, now has an underline at all times, because its colour alone differs from the text around it by less than 3:1. The kit underlines each `a` element that has no kit class (a class that starts with `ui-`, or `brand`), so a link with an empty class or your own class gets it too. Hover and focus are as before. A link in a table cell, a linked Stat band figure and a kit control, such as a nav row, a button or a tab, do not change. If your app has its own anchor control with no kit class, give it `text-decoration: none`. Part of #869.', []],
    ],
  },
  {
    v: '0.224.0', date: '2026-11-27',
    changes: [
      ['changed', 'The open sidebar and the phone menu now have two columns. The logo, the section icons, a group label and the avatar start 8px inside the row fill, and the product name, the section labels and the account name start 46px inside it. In every app the labels move 6px right and the icons 4px left. The phone menu head now shows the logo before the product name. Part of #869.', ['AppShell']],
      ['fixed', 'A folded sidebar now puts the avatar on the centre line of the section icons. Before, it stood 10px left of it. Part of #869.', ['AppShell']],
      ['added', '`Drawer` takes `mark`, such as a product logo, before the title. Screen readers skip it. Part of #869.', ['Drawer']],
      ['added', 'The page guideline has a new rule, Align the sidebar on one column: the logo, the section icons and the avatar start on one edge. Part of #869.', ['Guidelines']],
    ],
  },
  {
    v: '0.221.0', date: '2026-11-27',
    changes: [
      ['added', 'A new React `ProposedValue` shows a value that the app proposes and the user has not applied. The value is written in a still gradient, then a check applies it and a dismiss mark sets the field to None. Neither opens the menu. With a value, or with none, it is a ghost select. Part of #888.', ['ProposedValue']],
      ['added', 'React `Dropdown` takes `ghost`: a trigger with no edge and no ground at rest, which keeps the chevron, the hover fill and the focus ring. Without the prop a trigger keeps its look. Part of #888.', ['Dropdown']],
      ['changed', 'Four guideline rules name the gradient ink of a proposed value as an exception, and Iconography adds its check to the icon-only list. Part of #888.', ['Guidelines']],
      ['fixed', 'A `DataTable` directly in a card now brings a control that the card shows in part fully into view, with its focus ring, when the keyboard or a script focuses it. Part of #888.', ['DataTable']],
    ],
  },
  {
    v: '0.220.0', date: '2026-11-27',
    changes: [
      ['added', 'A `Chart` takes a head over its plot: `figure` for the main figure, `ranges`, `range` and `onRangeChange` for a range picker, and `trend` for the change, which stands at the end of the picker\'s row with its basis in a tooltip. On a phone, the range picker reaches the 44px tap floor. A chart with none of the three draws no head. Part of #863.', ['Chart']],
      ['added', 'A `Chart` takes `grouping`, such as `month`, which heads the first column of its table. The default stays `Period`. Part of #863.', ['Chart']],
      ['deprecated', 'The `Chart` variant `months` is now `bars`, which is also the default. `months` still draws the same chart and is removed at the next major. Change `variant="months"` to `variant="bars"`. The class `ui-chart--months` is now `ui-chart--bars`, and `ui-chart--months-rows` is now `ui-chart--bars-rows`, so a stylesheet that names the old class must change. Part of #863.', ['Chart']],
      ['changed', 'A bar in the `accent`, `bad` or `neutral` tone now draws at 85% at rest, and the bar that a hover, a tap or the arrow keys make active draws at full strength, at once. Each still clears 3:1 on the card and the page. The other tones stay at full strength. Part of #863.', ['Chart']],
      ['changed', 'A `line` chart now fills under each line with its tone, from 20% at the line\'s highest value to nothing at the plot\'s floor. A 1px band of the chart\'s ground runs along each side of each line, so the line keeps 3:1 over the fills. Part of #863.', ['Chart']],
      ['changed', 'The table of a `Chart` now makes each column as wide as its longest cell, so a value stands next to its period. Part of #863.', ['Chart']],
      ['changed', 'A point on a `line` or an `area` chart is now a ring of its series tone around the card\'s ground, not a filled dot. This covers the active point and the points of the `points`, `curves` and `labels` looks, in both themes. The point keeps its size and 3:1 on the card and the page. Part of #863.', ['Chart']],
      ['fixed', 'A `Chart` readout that opens below its mark, such as on the first row of a rows look at the top of a landscape phone, now clears the bar it describes. Part of #863.', ['Chart']],
      ['fixed', 'When a tap or Tab moves the page to show a `Chart`, a wheel, a touch move or a scroll key by the reader now closes the readout, and the chart no longer moves the page back after it. Part of #863.', ['Chart']],
      ['added', 'A `Dropdown` takes `triggerClass="ui-dropdown__trigger--text"` for a trigger that is its words and an arrow, with no fill and no edge at rest. Part of #863.', ['Dropdown']],
      ['added', 'The Dashboards and reports guideline has a new rule, Put the trend in the chart\'s head: show the trend beside the main figure, never on the plot. Part of #863.', ['Guidelines']],
    ],
  },
  {
    v: '0.217.0', date: '2026-11-26',
    changes: [
      ['changed', 'A hover now changes a control\'s fill, ink and border at once, with no 150ms fade. This affects every product that uses the kit: table rows in every table form, buttons, menu rows, rail rows, tabs, links, fields and the date picker. A press, a lift, a turning caret and the focus edge of a field keep their motion. The focus edge fades when focus arrives and when it leaves, also while the pointer stays on the field. A selected, checked or current fill that a hover also paints now changes at once too. Part of #865.', ['Table', 'Button', 'Dropdown', 'Tabs', 'Segmented', 'DatePicker']],
      ['added', 'The Motion guideline has a new rule, Change a hover at once. Hover is the one state change that does not fade. Part of #865.', ['Guidelines']],
    ],
  },
  {
    v: '0.215.0', date: '2026-11-27',
    changes: [
      ['added', '`SplitLayout` splits a page under the band into two full-height panes: 60% for the values to check and their actions, and 40% for a preview of the source document on the document ground. Each pane scrolls on its own, and at 860px and below they stack in one scroll with the preview tools and the actions kept in view. The preview has Fit and 50% to 200% zoom, and a loading and an unavailable state with Try again. Part of #903.', ['SplitLayout']],
      ['changed', 'In `AppShell`, a sidebar row whose path is above the `pathname`, such as `/invoices` for `/invoices/1042`, is now marked as the parent section (`aria-current="true"`) also without a `back` link. Before, it was marked as the page. Apps with sub-routes and no back link are affected. Part of #903.', ['AppShell']],
      ['changed', 'The Document review showcase now uses `SplitLayout` and writes no CSS of its own. Its review screen holds its title in the first pane. Part of #903.', ['SplitLayout']],
      ['changed', 'A heading with `tabindex="-1"` now draws the kit focus ring when a script focuses it, such as the title of a new step. Before, the browser drew its own outline. Part of #903.', []],
    ],
  },
  {
    v: '0.214.0', date: '2026-11-26',
    changes: [
      ['added', '`FilterBar` and `Dropdown` take `size="sm"`, or the classes `.ui-filter-bar--sm` and `.ui-dropdown--sm`. Beside a small `SearchField` and a small `Button`, the chips, Filter, Clear all and the trigger are then 32px high with a mouse and 40px on a touch screen. Part of #903.', ['FilterBar', 'Dropdown']],
      ['changed', 'A toolbar that starts with a small search field no longer makes its chips 32px. An app with a small filter row passes `size="sm"` to its `FilterBar` and `Dropdown`, or the chips stay 40px. The height now holds when the field is in a wrapper or the bar is outside the toolbar. Part of #903.', ['FilterBar', 'SearchField']],
      ['changed', 'On a touch screen a small `Button` or `Segmented` on a toolbar is 40px high in any row, and a small wordless button is a 40px circle. On a phone, a wordless button of the small, default or large size on a toolbar reaches the 44px tap floor. An extra-small wordless button (`size="xs"`) does not reach it, so use `size="sm"` or larger where a phone user taps it. A wordless button of the default size beside a small search field is no longer 46px. Give it `size="sm"`. Part of #903.', ['Button']],
    ],
  },
  {
    v: '0.213.0', date: '2026-11-26',
    changes: [
      ['added', '`Toast` takes `bottomOffset`, the inset of the stack from the bottom of the view, in pixels or a CSS length. The default stays 16px. A page with a bar at the bottom sets it so the notices stand above the bar. Remove any selector that moves `.rx-toast-stack`. Part of #907.', ['Toast']],
      ['changed', 'The countdown ring of an undo notice takes the ink of its action, so it keeps 3:1 on its track in each tone and theme. The `--toast-timer-mix` and `--toast-timer-mix-strong` custom properties are removed. Part of #907.', ['Toast']],
      ['fixed', 'A toast stack that is taller than the view stops 16px below the top and scrolls, so every notice stays on screen on a short phone. The published reach follows a resize of the view. When a notice leaves, a control in the stack that has the focus stays in view. The Dismiss button of a notice has a hover title. Part of #907.', ['Toast']],
      ['fixed', 'An icon-only `Button` with an `aria-label` takes it as its hover title too, unless you set a `title`. Part of #907.', ['Button']],
    ],
  },
  {
    v: '0.212.0', date: '2026-11-26',
    changes: [
      ['changed', 'A `StatBand` with `variant="band"` and up to three figures now keeps them in one row on a phone. Below 42rem of band width the value steps down to 22px, 18px and then 15.5px, and the gap between figures closes to 16px, 8px and then 4px. Three values of `−€9,999,999` fit in one row above 19rem, and the figures stack only at 19rem or below. Tiles, an open band and a band of four figures keep their folds. Part of #865.', ['Stat band']],
      ['changed', 'A toolbar directly after a stat band in the page body now keeps one group gap, 32px, in both themes, in place of the group gap plus the body gap. Part of #865.', ['Stat band', 'Toolbar']],
      ['changed', 'The Density and accents guideline rule Check a narrow stat band now says: a band keeps up to three figures in one row above 19rem and stacks them at 19rem or below. A new Transactions showcase shows the band above a search, a filter and a table. Part of #865.', ['Guidelines']],
    ],
  },
  {
    v: '0.209.0', date: '2026-11-26',
    changes: [
      ['changed', 'A Dropdown in a Modal or a Drawer now opens over the body and its footer, and the body does not scroll. The trigger stays under the pointer. Part of #885.', ['Dropdown', 'Modal', 'Drawer']],
      ['changed', 'A filter chip now takes the width of its longest value, up to 224px, so a value change or a reload does not move the chips or the content below the bar. A longer value ends with an ellipsis. Clear all keeps its room while it does not show. Part of #885.', ['FilterBar']],
      ['changed', 'A filter chip no longer has a remove mark (×), and an app that passes `onRemove` to FilterBar removes it. Part of #885.', ['FilterBar']],
      ['changed', 'At 560px and below, the account window now fills the view and shows one section. A Sections button in its head row opens the list of sections, so a section change does not change the window height. Part of #885.', ['AccountWindow']],
      ['fixed', 'At 560px and below, a card that frames a table directly no longer shows a scroll bar under the table, as the table scroll frame does. The table still scrolls sideways. Part of #885.', ['Table', 'Card']],
      ['changed', 'The focus ring is now a 1px accent line, 2px from the control, in place of a 2px line 1px from it. It still ends 3px from the control and keeps at least 3:1 against each kit ground. A product that sets `--ring-width` or `--ring-gap-width` keeps its own values. Part of #885.'],
    ],
  },
  {
    v: '0.208.0', date: '2026-11-26',
    changes: [
      ['changed', 'A `months` `Chart` now fits its card and never scrolls sideways. It draws every bar and prints fewer month names where they do not fit, and no two printed names overlap. Part of #906.', ['Chart']],
      ['added', 'A `months` `Chart` takes `look="rows"` for categories whose names must all print, such as units with a signed margin. Each full `label` stands above a bar that grows right from zero, or left for a negative value, across the full card width. The look takes one `bars` or `bars-below` series. A key that steps to a row outside the view scrolls that row into view. Part of #906.', ['Chart']],
      ['changed', 'A `bridge` column is now as wide as its widest word, not at least 88px, so a four-step bridge fits a 300px plot. A step name still wraps at its spaces. Part of #906.', ['Chart']],
      ['changed', 'The table behind the Chart and Table switch of every `Chart` now has dense rows. Part of #906.', ['Chart']],
      ['changed', 'The rule Keep every bar labelled now lets a months chart skip month names, and keeps every category and bridge name complete. Part of #906.', ['Guidelines']],
    ],
  },
  {
    v: '0.206.0', date: '2026-11-26',
    changes: [
      ['changed', 'A `Dropdown` trigger now shows only its value or its placeholder. If your app passes `label`, the trigger no longer draws it: put the name in a `Field` label, or pass `ariaLabel`. `label` warns once in development and goes in the next release. Outside a `Field`, a select or menu trigger with `ariaLabel` is named by that name and its value, such as "Unit: Engine team". Part of #899.', ['Dropdown']],
      ['added', 'The Dropdown guideline page has a new rule, Show only the value. Part of #899.', ['Guidelines']],
    ],
  },
  {
    v: '0.205.0', date: '2026-11-26',
    changes: [
      ['added', 'A `Drawer` takes a `status`, such as one `Badge`, that stands directly after the title on the same line. Part of #868.', ['Drawer']],
      ['changed', 'A drawer title now stays on one line. A long title ends in an ellipsis, and the status, the header actions and Close stay whole. A cut title is a Tab stop that shows the full title in a readout. Apps with long drawer titles see fewer characters. Part of #868.', ['Drawer']],
      ['added', 'The Drawers guideline has a new rule, Status after the title: show the record\'s state in one badge directly after the title. Part of #868.', ['Guidelines']],
    ],
  },
  {
    v: '0.204.0', date: '2026-11-26',
    changes: [
      ['changed', 'A sidebar section caption and a command palette group heading are now bold and in muted ink, as a dropdown group label is. Their size and spacing stay. Part of #886.', ['AppShell', 'CommandPalette']],
      ['changed', 'The Labels and titles and Command palette guideline pages now name the two headings with the dropdown group label. Part of #886.', ['Guidelines']],
      ['fixed', 'The text of a sidebar row with a count now has a space between the label and the count, so it matches the row\u2019s accessible name. Speech input finds the row by what it shows. Part of #886.', ['SidebarNav']],
    ],
  },
  {
    v: '0.201.0', date: '2026-11-26',
    changes: [
      ['added', 'An action notice can now take `timer`. It then closes when the time runs out, and its action starts with a 16px ring that empties as the time runs out, over a soft full-circle track. Without `timer` an action notice stays, as before. Part of #888.', ['Toast']],
      ['added', '`Toast` takes `limit`, the most notices on screen. A new notice over the limit closes the oldest one, and each notice keeps its own action. There is no limit by default. Part of #888.', ['Toast']],
      ['changed', 'The pointer or the focus anywhere in the toast stack now stops every notice timer, not only the timer of that notice. Part of #888.', ['Toast']],
      ['fixed', 'In light, the notice action shows the quiet fill `--surface-3` under the pointer. Before, its hover fill was white on the white notice. Part of #888.', ['Toast']],
      ['fixed', 'The notice action and the focus outline of the dismiss control are now pills, `--radius-pill`, as Foundations "Control corners" says. Before, they had the 6px corner `--radius-xs`. Part of #888.', ['Toast']],
    ],
  },
  {
    v: '0.200.1', date: '2026-11-26',
    changes: [
      ['fixed', 'Where a `Chart` steps its category names, it no longer prints one name over another. The step grows until the last printed name, aligned to the chart\'s edge, stays at least 4px clear of the name before it, at any width and any name length. A picked name that the chart prints stays printed. Part of #882.', ['Chart']],
    ],
  },
  {
    v: '0.200.0', date: '2026-11-26',
    changes: [
      ['changed', 'A dropdown group label is now bold and in muted ink, so in both themes it stands apart from the options under it. Its size stays, and the options are not indented. A disabled option now takes the new ink `--disabled-ink-option`, which is paler than the label. Other disabled controls keep `--disabled-ink`. Part of #886.', ['Dropdown']],
      ['added', 'A new Dropdown guideline page has one rule, Set group labels apart. Part of #886.', ['Guidelines']],
    ],
  },
  {
    v: '0.199.0', date: '2026-11-25',
    changes: [
      ['changed', 'A `months` or `bridge` `Chart` now prints every bar\'s `short` name under its bar, and a short name that does not fit its column wraps at a word break. Where the card is too narrow for every bar\'s name, the plot scrolls sideways so every bar keeps its name. Give each bar a distinct short name; the readout and the table keep the full name. Resolves #863.', ['Chart']],
      ['added', 'The dashboards and reports guideline has a new rule, Keep every bar labelled: give each bar a distinct short name, never one cut to a fixed length. Resolves #863.', ['Guidelines']],
      ['changed', 'Every `Segmented` control now draws the neutral form by default — the selected pill or underline bar in the strong ink — so a filter and a setting stay off the page\'s accent, the way a view switch already did. Products that used the accent as the default now turn neutral; ask for the accent with the new `accent` prop, or the `.ui-seg--accent` class. The old `neutral` prop is a deprecated no-op, removed at the next major. Resolves #867.', ['Segmented', 'Chart']],
      ['changed', 'The icon-only `Segmented` switch draws a 32px pill around its 20px icon, and below the phone step keeps a 44px tap zone outside the pill, the way the back link and theme switch do. Resolves #867.', ['Segmented']],
      ['fixed', 'In the light theme, a hover table or its scroll frame held directly in a card no longer hangs past the card at phone widths; it stays on the column, matching the plain table. Resolves #863.', ['Table']],
    ],
  },
  {
    v: '0.198.0', date: '2026-11-25',
    changes: [
      ['changed', 'A drawer body now takes only the height of its content, so in a short drawer the footer with Save stands directly under the last group. A long body still scrolls, and the footer stays at the panel\'s end. The app shell\'s menu keeps its account at the foot. Part of #887.', ['Drawer']],
      ['added', 'The Drawers guideline has a new rule, Save under the form: put the form in the last group, so Save stands under it. Part of #887.', ['Guidelines']],
    ],
  },
  {
    v: '0.197.0', date: '2026-11-25',
    changes: [
      ['changed', 'Cards and floating panels now use a smaller 12px corner. One-line typed fields use a 16px corner, and text areas and message boxes use a 24px corner. Where supported, these corners use a squircle shape. Part of #874.', ['Card', 'Dropdown', 'Modal', 'Confirm']],
      ['changed', 'A form Dropdown and native select now fit their longest option up to the field width. Their pill shape stays unchanged, and a value change does not change their width. Part of #874.', ['Dropdown']],
      ['fixed', 'A form Dropdown\'s hidden width rows now sit inside the trigger, so a touch phone\'s 16px type and a picker\'s avatar are measured, and a long option truncates inside the trigger instead of widening the page. Part of #874.', ['Dropdown']],
    ],
  },
  {
    v: '0.196.1', date: '2026-11-25',
    changes: [
      ['fixed', 'In the light theme a card no longer goes 8px past the page from 561px to 720px, and a document viewer in a card no longer goes 8px past the card at 560px and below. The first and last text of a row table in a light card now start on the page title\'s edge at every width, and its row fill stays inside the page. A light stat tile keeps its 24px side inset from 561px to 720px, and its 16px side inset at 560px and below. The dark theme does not change. Part of #875.', ['Card', 'Table', 'Stat band']],
    ],
  },
  {
    v: '0.196.0', date: '2026-11-25',
    changes: [
      ['breaking', '`ThreeColumnPage` is now a column browser: the parents, the children of the selected parent, and the open child. In a page area above 860px it shows three columns, in a narrower area the open column and its parent, and on a phone the open column under a back link that names the hidden parent. To migrate, pass `columns={[parents, children, child]}` in place of `nav`, `steps` and `work`, and `depth`, `defaultDepth` and `onDepthChange` in place of `view`, `defaultView` and `onViewChange`; drop each area\'s `link`, and the page `title` and `tools`, because the band shows the title. Part of #871.', ['Page shell']],
      ['added', 'Each `ThreeColumnPage` column has a header row with its title, an optional `count` and optional `tools`. Its optional `menu` makes the title open a menu, such as sorting and quick filters. A column\'s `children` can be a function that gets `open`, so a row goes one step down the chain with or without `depth`. Rows end with a value and, on a parent row, a chevron. Part of #871.', ['Page shell']],
      ['changed', 'The Three-column page guideline now chains the columns from parent to child, keeps the selected paint on each parent, replaces the children when the parent changes, and gives each column one header row. The Month close showcase follows them. Part of #871.', ['Guidelines']],
    ],
  },
  {
    v: '0.194.0', date: '2026-11-24',
    changes: [
      ['added', '`ThreeColumnPage` puts a list and its ordered steps on one half of a split page and the work of the open step on the other half. At 860px the list becomes its own view, and at 560px each area is its own view. A new Three-column page guideline states the widths and the collapse order. Resolves #871.', ['Page shell']],
      ['added', '`AppShell` takes `width="full"` for a page whose parts reach its edges: the content column has no cap and no padding, and the page title stands in the band as its `h1`, with the page `tools` after it. Resolves #871.', ['Page shell']],
      ['added', '`Wizard` shows ordered steps as done, current, blocked or to do, keeps one step open on the selected-control tint and holds the final action until each earlier step is done. A new Wizard guideline page gives its rules. Resolves #871.', ['Wizard']],
    ],
  },
  {
    v: '0.193.0', date: '2026-11-24',
    changes: [
      ['fixed', 'On a touch phone in the dark theme, a toolbar in the page body or in a card stack keeps 20px to the next block again, so a small button\'s tap zone no longer runs into the field under it. A stack now declares its gap once as `--ui-block-gap`, and the toolbar margin follows it in each theme. Resolves #849.', ['Toolbar']],
      ['fixed', 'A `Tooltip`, and a `Chart` readout inside the chart frame, now keep at least 8px from each screen edge, which they could touch on a 360px or 390px phone. A `Chart` readout on the top layer can still touch the edge. Resolves #849.', ['Tooltip', 'Chart']],
      ['changed', 'An open `StatBand` draws no rule and no 16px over its figures in either theme. It keeps 24px below a page toolbar, in the page body and in a card stack. Resolves #849.', ['StatBand']],
      ['changed', 'The Stat bands guideline accepts a tooltip on a change as its basis, and that tooltip now also opens from the arrow. On a touch phone, such a change is a 44px target in the layout, so its figure is taller there. Resolves #849.', ['StatBand', 'Guidelines']],
    ],
  },
  {
    v: '0.190.0', date: '2026-11-22',
    changes: [
      ['added', 'A Session expired guideline page tells products to keep the reader on the same page, save their work, use skeleton shapes behind a sign-in dialog, and leave a sign-in notice after close. The Sign in showcase now shows that background. Resolves #854.', ['Guidelines']],
      ['added', '`Modal` takes `size="sm"` for a 360px panel when a short sign-in form must stay narrow. Other Modals keep their default width. Resolves #854.', ['Modal']],
      ['changed', 'The light theme page is now white, and the card surface is the same white. A page groups its content with space and edges instead of card fills. This changes the look of every light-theme screen, so a screen that sized or shaded against the old grey page or the old white cards must be reviewed. The dark theme is unchanged. Resolves #850.', ['Card', 'Table']],
      ['changed', 'In the light theme, a code block keeps its quiet grey fill: a reader never writes in one, so the grey does not read as disabled, and its ink still clears 4.5:1. Resolves #850.', ['Snippet']],
      ['added', 'A sign-in page takes a split layout: a branded panel with the wordmark and a tagline stands beside the form on wide screens and above it on phones. Resolves #850.', ['Card']],
      ['added', '`Button` takes `outline`, a transparent fill with a visible edge, for a glyph-only button on a flat ground. Resolves #850.', ['Button']],
      ['changed', '`Snippet` no longer needs a `label`. A `Snippet` without one now shows no title; it used to show "shell". Resolves #850.', ['Snippet']],
      ['changed', 'A `Snippet` bar title now reads as a muted caption instead of a label, so it names the block without competing with its code. Resolves #850.', ['Snippet']],
      ['changed', 'A card that holds a table directly now has square top corners, so the table reads as a straight data grid instead of a rounded card. Resolves #850.', ['Card', 'Table']],
      ['fixed', 'In light, a hover table held directly in a card no longer clips its last row against the card edge. The dark theme keeps its full-bleed table. Resolves #850.', ['Table']],
      ['changed', 'A `Snippet` copy button now shows a check with the word "Copied" for about two seconds after a copy, then returns to the copy glyph. Resolves #850.', ['Snippet']],
      ['changed', 'A `StatBand` tile row draws every figure at one size and, in light, keeps a soft line around each tile, so tightly placed figures stay separate. Resolves #850.', ['StatBand']],
      ['added', '`AppShell` no longer needs a `title`. Omit it and the shell draws no title band, so a full-bleed page can own its own heading. Resolves #850.', ['AppShell']],
      ['added', 'The page guideline gains two rules: Brand the background behind a dialog page, and The sign-in note names who can sign in. The colour guideline lets a code block keep its grey fill in light. Resolves #850.', ['Guidelines']],
      ['added', '`Card` gains `.ui-card__glyph` for a muted 18px row glyph with a 2-unit stroke. A granted check in a row is the kit\'s bare `check` glyph in body ink. `.ui-link--quiet` draws a name link in body ink, underlined only on hover. Resolves #850.', ['Card']],
      ['added', '`.ui-hairline` draws a straight soft line across the column width in light above a block that stands apart from the one above it — a closing card, or a row of figures above the filter row — with one inner gap of air under it. Dark keeps the card box. Resolves #850.', ['Card']],
      ['changed', 'A card row that ends in a role badge or a row glyph now keeps that mark beside the content it names, at one spacing step, instead of pushing it to the row\'s far edge. Resolves #850.', ['Card']],
      ['changed', 'A link inside `.ui-table__pair` — a reference beside a status — now reads in the row\'s ink like any other cell link, underlined only on hover, instead of accent ink. Resolves #850.', ['Table']],
      ['changed', 'An open `StatBand` in light now separates figures in a row with a vertical soft line. Dark keeps its rule over each figure. Resolves #850.', ['StatBand']],
      ['added', '`--ui-document-ground` token and `.ui-document-ground` class paint a bare full-bleed backdrop behind a document sheet, so a page reads its own ground instead of re-declaring a surface. Resolves #850.', ['Card']],
      ['changed', 'A one-column `KeyValueList` keeps each value beside its label at every width. On a phone it used to stack the label above the value; only the two-column variant still stacks there. Resolves #850.', ['KeyValueList']],
      ['changed', 'On a phone, a card row that ends in a row glyph keeps the glyph on the row\'s first line at the right end, vertically centred, instead of dropping it under the content. Resolves #850.', ['Card']],
      ['added', '`SearchField` takes `width`, a CSS width for the whole group, for a field that should fit its expected input instead of growing across the toolbar row. Resolves #850.', ['SearchField']],
      ['added', '`.ui-float-bar` is a slim control row that docks at the bottom of its scroll region and floats over the content above it, so a viewer\'s page steps stay visible while the document scrolls. Resolves #850.', ['Toolbar']],
      ['changed', 'The Finance report and dashboard separate their figures, filter row and table with space alone, and each sizes its search field to a reference or sale ID instead of the row width. Resolves #850.', ['Toolbar', 'SearchField']],
      ['changed', 'A filter bar placed inside a card now sits one inner gap above the table it filters, the same step the card title keeps above it, instead of meeting the table with no gap. Resolves #850.', ['Toolbar', 'Card']],
      ['changed', 'A block after a `StatBand` on a page now keeps one group gap of air below the figures, on top of the body\'s own gap, so the figures read as their own section on the white page. Resolves #850.', ['StatBand']],
      ['added', 'The Text length guideline gains a rule: size a field to its expected input, so a short code gets a short field. Resolves #850.', ['Guidelines']],
      ['changed', 'The Finance report and dashboard now draw their search field, filter selects and export button at the kit\'s small size, and the export is a ghost icon button with no outline, matching their dense tables. Resolves #850.', ['Toolbar', 'Button', 'SearchField']],
      ['added', 'The Finance dashboard now draws a spend-by-category chart from the kit `Chart` between its figures and its exceptions table, with the legend on and the chart-and-table switch available. Resolves #850.', ['Chart']],
    ],
  },
  {
    v: '0.188.0', date: '2026-11-22',
    changes: [
      ['fixed', 'A `Chart` readout in a scrolling table now opens over the table and above its mark when room is available. The readout stays fully visible instead of being cut on the last row. Part of #853.', ['Chart', 'Table']],
    ],
  },
  {
    v: '0.187.0', date: '2026-11-22',
    changes: [
      ['fixed', 'On a phone, Modal and Confirm foot buttons have a 44px tap zone and keep the same look. Part of #853.', ['Modal', 'Confirm']],
    ],
  },
  {
    v: '0.186.0', date: '2026-11-22',
    changes: [
      ['added', 'A `Dropdown` row takes `muted`, a state word such as `\'Archived\'`, for an item that the user can still pick but that is no longer current. The row keeps its name in body ink, shows the word in a state badge and stays in the keyboard order. After a pick, the trigger shows the word after the name. Resolves #852.', ['Dropdown']],
      ['changed', '`Dropdown` rows now name their items in the normal weight, as a native list does. The chosen value in a closed field keeps its weight. Space now sets a group apart from the one before it, in place of a rule. Resolves #852.', ['Dropdown']],
      ['fixed', 'In light, a state badge on the row that Enter picks in a search dropdown now reads 4.5:1 or more. It was 4.37:1. Resolves #852.', ['Dropdown']],
      ['added', 'The labels and titles guideline has a new rule, Keep category labels compact: a compact, nonselectable label in body ink, with space before the next category. The components guide says when to use a muted item and when to use a disabled item. Resolves #852.', ['Guidelines']],
    ],
  },
  {
    v: '0.185.0', date: '2026-11-22',
    changes: [
      ['added', '`AppShell` takes `bandActions`: glyph controls, such as a notification bell, at the right end of the band, in each sidebar structure and at every width. With a sidebar they stand before the menu button and search keeps the centre while it has room; with no sidebar they stand before the theme switch. Each action is a 40px square, and a count stands above the bell’s top corner, clear of the next control. Topbar layout only. Resolves #847.', ['AppShell']],
      ['changed', 'With no sidebar, the band gives search 12px more room from 561px, so its words stay whole beside a band action. Refs #847.', ['AppShell']],
      ['added', 'The page guideline has a new rule, Keep the bar’s end for product alerts: only glyph controls that serve every page, such as the bell, go there. Resolves #847.', ['Guidelines']],
    ],
  },
  {
    v: '0.184.0', date: '2026-11-22',
    changes: [
      ['changed', 'A `Chart` period marked `estimated` keeps its solid mark in the series ink, with no dashed edge, dashed line or legend key. In a months chart, one solid line stands before the first period that is not final, and the words "Not final" stand over that group. Resolves #841.', ['Chart']],
      ['added', 'A `Chart` period takes `estimated: \'incomplete\'` for the running period and `estimated: \'projected\'` for a future one. The readout and the table then say "Incomplete" or "Projected". A period with `compare: false` shows its value in the readout with no comparison text. Resolves #841.', ['Chart']],
      ['changed', 'A months `Chart` fits its card and no longer scrolls. Its bars are one flat fill, two thirds of the column wide and at most 48px. Where the period labels do not fit, it prints fewer of them. Resolves #841.', ['Chart']],
      ['added', 'A months `Chart` takes `values` to print each bar\'s value past its end, in `formatAxis`: over a bar that grows up from zero, and under one that grows down. A value that would meet the next value at the 12px text size is left out, and the readout and the table keep it. A chart that prints no value gives that room to its bars. Resolves #841.', ['Chart']],
      ['fixed', 'A `Chart` readout opens above its mark whenever the window has room there, also over the chart\'s legend. Before, it opened below a mark near the top of the plot. Resolves #841.', ['Chart']],
      ['fixed', 'On a touch screen, a new tap on a `Chart` mark opens its readout after Escape closed it, and a tap on another mark moves the readout while the chart has focus. Resolves #841.', ['Chart']],
    ],
  },
  {
    v: '0.181.0', date: '2026-11-21',
    changes: [
      ['added', 'React `ThemeChoice` shows the theme as three picture cards, System, Light and Dark, in one radio group. A choice applies and is stored at once, as with `ThemeToggle`. Resolves #845.', ['ThemeChoice']],
      ['added', 'A Profile showcase and a reworked Preferences showcase. Each opens from the account menu as one page inside the app shell, with no second navigation column. Preferences chooses the theme with `ThemeChoice` and lists connections as setting rows. The account guideline now says to use these pages for a small account area and the account window for several groups. The account menu keeps a Theme submenu only where no page holds the theme. Resolves #845.', ['Guidelines']],
      ['changed', 'At 560px and narrower, a segmented choice that stacks under its label in a card settings row now starts its first label on the row text edge. The choice moves 16px to the left, and its first pill extends into the card padding.'],
      ['changed', 'A `DataTable` scroll region is a Tab stop only while its content overflows, also after a resize. A control in the region that takes the focus by keyboard or by script now scrolls fully into view. When a region with a pinned column is scrolled, the next column\'s text stops one cell padding short of the divider. Resolves #845.', ['DataTable']],
      ['fixed', 'The `AppShell` account button takes its name from its content, so the name holds the text that the button shows. The name stays "Signed in as", the name and the address, and the account menu now has the same name. A `Dropdown` with `triggerContent` and no `ariaLabel` names its panel by the trigger. Resolves #845.', ['AppShell', 'Dropdown']],
    ],
  },
  {
    v: '0.180.0', date: '2026-11-21',
    changes: [
      ['added', '`AppShell` takes one level of sub-items in a section\'s `items`, or `groups` in place of `sections` to sort the sections under group labels. Both reach the sidebar, the phone menu and the command palette. Resolves #843.', ['AppShell']],
      ['changed', 'A sidebar takes group labels or sub-items, never both. `SidebarNav` types now refuse a `sections` list that mixes them, and in development the component warns. A product that types its list as `SidebarNavSection[]` changes it to `SidebarNavGroup[]` or `SidebarNavBlock[]`. Resolves #843.', ['SidebarNav']],
      ['changed', 'The current sub-item stays shown: its group opens when the current page comes into it or moves to another of its rows, also over a closed `defaultOpen` or an earlier close. `SidebarNav` and `CommandPalette` drop a `javascript:`, `data:` or `vbscript:` link. In forced colours, a focused current rail row now rings in the page text colour, not the accent. A folded sub-row keeps its dot. The parent row takes the current row\'s ink and weight. `AppShell`\'s `renderLink` now receives an `AppShellLink`, whose `icon` is optional. Resolves #843.', ['SidebarNav', 'AppShell']],
      ['added', 'The page guideline has a new rule, Group the sidebar one way: group labels with no sub-items, or sub-items with no group labels. Resolves #843.', ['Guidelines']],
    ],
  },
  {
    v: '0.179.2', date: '2026-11-21',
    changes: [
      ['changed', 'The page guideline no longer limits a page to six cards. A page may stack as many cards as it needs. A card inside another card is still against the rule. Resolves #839.', ['Guidelines']],
    ],
  },
  {
    v: '0.179.1', date: '2026-11-20',
    changes: [
      ['changed', 'The components page now tells you, for each React component, when to use it and when not, gives one short example and says what the user sees. It no longer documents the removed vanilla factories. Part of #781.'],
      ['changed', 'The foundations page lost its references to the removed vanilla factories and some implementation detail. No token or floor changed. Part of #781.'],
    ],
  },
  {
    v: '0.179.0', date: '2026-11-20',
    changes: [
      ['changed', 'A one-line text field, a search field and the search field in a `Dropdown` panel have the 12px field corner, not the pill. Buttons, dropdown triggers, filter chips and the view switch keep the pill. Part of #836.', ['Dropdown', 'Field']],
      ['changed', 'In a form field, the chosen value of a `Dropdown` and of a `DatePicker` has the regular weight of a typed value. Filter bar and toolbar dropdowns do not change. Part of #836.', ['Dropdown', 'DatePicker', 'Field']],
      ['added', 'A `DatePicker` takes an invalid state and an error id. Its trigger then has `aria-invalid`, `aria-describedby` and the error edge. Inside a `Field` it takes both from the field. Part of #835.', ['DatePicker', 'Field']],
      ['fixed', 'A `Dropdown` trigger with `aria-invalid="true"` shows the error edge, as a text field does. Under keyboard focus a trigger shows only the focus ring. Part of #835.', ['Dropdown']],
      ['fixed', 'On a phone, the `DatePicker` drawer opens with the chosen day in view. It showed the first weeks only, so a day late in a six-week month was hidden. Part of #835.', ['DatePicker']],
      ['added', 'A `Dropdown` takes `title`, a hover title for its trigger. The account button uses it. Part of #834.', ['Dropdown', 'AppShell']],
      ['fixed', 'The back link is a pill 32px high, and on a phone its tap area is 44px high. The page below a back link moves 8px down. Part of #834.', ['AppShell']],
      ['fixed', 'The account button in the top bar is a 40px circle, so the focus ring no longer touches the avatar. Each option of an underline view switch is at least 44px wide. Part of #834.', ['AppShell', 'Segmented']],
    ],
  },
  {
    v: '0.178.0', date: '2026-11-19',
    changes: [
      ['added', 'A `DataTable` column takes `width`, such as `\'12ch\'`. The column keeps that width while its rows reload or are empty, so the columns do not move when data arrives. Part of #832.', ['DataTable']],
      ['fixed', 'A `Snippet` copy button keeps its copy glyph when the clipboard write fails. It showed the check, so the screen claimed a copy that did not happen. Part of #832.', ['Snippet']],
      ['fixed', 'A `DatePicker` sheet inside a `Field` takes the field\u2019s label as its title. It showed the placeholder, so a phone reader could not tell which date the open calendar sets. Part of #832.', ['DatePicker', 'Field']],
      ['fixed', 'A `.ui-table__title` cell is never narrower than 20 characters, or a pinned column\u2019s ceiling. In a table wider than its frame, a pinned name broke at every word. Part of #832.', ['DataTable']],
      ['changed', 'Page `tools` that do not fit beside the title go under it, so a period picker and a view action can stand in the title row on a phone. Part of #832.', ['AppShell']],
      ['fixed', 'Page `tools` wrap on the narrowest phone, and on a touch screen each tool reaches the 44px tap target. Part of #832.', ['AppShell']],
      ['fixed', 'A `DatePicker` trigger with a label or an `ariaLabel` is named with that label and the value it shows, such as “Due date, August 2026”. Its month and day cells take the kit’s font, not the browser’s. Part of #832.', ['DatePicker']],
      ['changed', 'A list\'s Table and Board switch may show only its glyphs: `table` for Table and `grid` for Board, each named for a screen reader. A `Segmented` option with `iconOnly` now also shows its label as a hover title. Part of #832.', ['Guidelines', 'Segmented']],
      ['changed', 'A selected `Segmented` option now has the primary button\'s fill and ink in both themes, plus a thin accent edge. Under the default accent in the dark theme, the option now shows white ink on the darker purple, and the edge marks it. Part of #832.', ['Segmented']],
      ['removed', 'The Component choice page no longer has the rule "Group one category at a time". A create action above a list now stands on its own row above the toolbar, at the left, and on a touch screen its button is as high as the toolbar below it. Part of #832.', ['Guidelines']],
      ['changed', 'An icon button at the end of a `KeyValueList` value, such as a copy button, sits on the value\'s line, and its row keeps a text row\'s height. On a phone it reaches the 44px tap target. Part of #832.', ['KeyValueList']],
      ['fixed', 'An open `DatePicker` panel in a `Modal` draws over the dialog\u2019s edge, above the field where there is more room. The dialog body cut it off. Part of #832.', ['DatePicker', 'Modal']],
      ['changed', 'On a touch screen, a small `SearchField` row is 40px high with 16px field text, and its button and `Segmented` match it on every line. It kept the full 46px field. Part of #832.', ['SearchField']],
      ['fixed', 'In a table with a pinned column, the gap after the pinned column now sits on both sides of the divider, so the next column\'s text is clear of it. Part of #832.', ['DataTable']],
    ],
  },
  {
    v: '0.177.0', date: '2026-11-18',
    changes: [
      ['changed', 'Every `Button` size, every dropdown trigger, a filter chip and the filter bar\u2019s add control, `SearchField` at both sizes, `TextField`, `SelectField` and every other one-line field are now pills, with `--radius-pill`. An icon-only button is a circle. In a `.ui-toolbar` beside a full field or a filter bar, it takes the row\u2019s height and stays a circle. If your screen sets its own small corner beside a kit control, change it to `--radius-pill` too. Part of #823.', ['Button', 'Dropdown', 'FilterBar', 'SearchField', 'Field', 'Pagination']],
      ['changed', 'A dropdown in a form is a pill, the same as the text input beside it, and the two stay at one height. A multi-line `TextArea` keeps its 12px corner, because a pill does not fit several lines. Part of #823.', ['Dropdown', 'Field', 'Guidelines']],
      ['fixed', 'On a phone, a `Segmented` track before the last control in a `.ui-toolbar--split` row stops at its options\u2019 width. It kept an empty end. Refs #831.', ['Segmented']],
    ],
  },
  {
    v: '0.176.1', date: '2026-11-18',
    changes: [
      ['fixed', 'A pointer on a row of the top bar\'s account menu now shows only a fill, with no square edge. Keyboard focus draws the ring inside the row, on its corner, clear of the divider and the panel edge. The version menu rows take the same ring. Refs #824.', ['TopBar']],
      ['fixed', 'In forced colours, a menu separator is a visible line again.', ['Dropdown']],
    ],
  },
  {
    v: '0.176.0', date: '2026-11-18',
    changes: [
      ['added', '`SearchField` takes `size="sm"` for a toolbar above a dense table: 32px high with 13px text to a mouse, and the full 46px field with 16px text on a touch screen. Its toolbar and filter bar follow it to 32px, and the field stops at 320px. `TextField` and `SelectField` keep one size. Part of #822.', ['SearchField', 'FilterBar']],
      ['fixed', 'The leading glyph of every field with a glyph sits on the centre of the text and the caret, at every size. It sat 2px low. A dropdown trigger\'s text now shares a baseline with a small button. Part of #826.', ['SearchField', 'TextField', 'Dropdown']],
      ['fixed', 'On a touch screen, a dropdown trigger in a toolbar is 40px high, level with a filter chip. It stayed 32px. Part of #822.', ['Dropdown']],
    ],
  },
  {
    v: '0.175.1', date: '2026-11-18',
    changes: [
      ['changed', 'The components page now says to put a button and a field that share a row in `.ui-toolbar`, so that they have the same top and bottom edge. Part of #825.', ['Toolbar']],
    ],
  },
  {
    v: '0.175.0', date: '2026-11-18',
    changes: [
      ['changed', 'A `FileDrop` row with a file keeps the resting row\'s 32px height while the file uploads and after it lands. The name, the size and the status or the progress track stand on one line, and Remove ends it. Content under the row no longer moves when a file arrives. Part of #820.', ['FileDrop']],
      ['changed', 'In a `FileDrop` row of 352px or less, the size leaves the line, and a screen reader still reads it. A refused file shows its reason beside the name, and moves it under the name only when the line is full. The row then grows to 61px. Part of #820.', ['FileDrop']],
      ['changed', 'In a parent that sizes to its content, `FileDrop` is 420px wide, or narrower when the parent has less room. Part of #820.', ['FileDrop']],
    ],
  },
  {
    v: '0.174.0', date: '2026-11-18',
    changes: [
      ['changed', 'Drawer groups now stand 32px apart with no line between them, and each `DrawerSection` heading stands on a 1px line, the same line as a table head. If your drawer relied on the line between groups, a group without a heading now has no line. Closes #811.', ['Drawer', 'Guidelines']],
      ['added', 'A drawer can lead with its key figure: `.ui-drawer__figure` is a label over a 22px value, with a status badge beside it. Put it in a `DrawerSection` with no title, as the first group. Part of #811.', ['Drawer']],
      ['changed', 'A table in a drawer group now takes the drawer\u2019s 13px text and stands on the drawer\u2019s ground. Its head is semibold, and its rows have no lines between them. A hover table keeps its row height. Part of #811.', ['Drawer', 'DataTable']],
    ],
  },
  {
    v: '0.172.0', date: '2026-11-18',
    changes: [
      ['changed', 'The smallest text step, `--text-xs`, is now 12px, not 11px. Badges, pills, key caps, tooltips, units, counts, dropdown descriptions and chart ticks get text 1px larger, and a badge is about 1.6px taller. If your layout needs 11px text, set that size in your own CSS, because the kit has no smaller step. Part of #814.', ['Badge', 'Tooltip', 'Dropdown', 'Chart', 'Command palette']],
      ['changed', 'Each kit text size is now one step of the `--text-*` scale, with no pixel offset, so a host that changes a step moves every part on it. Small buttons, dropdown triggers and rows, segments, callouts and footer links are 13px. Tabs and nav sub-items are 14.5px, drawer, modal and compact success titles are 15.5px, and the title of the centred entry card and the page title on a phone are 22px. Part of #814.', ['Button', 'Dropdown', 'Segmented', 'Tabs', 'Navigation', 'Drawer', 'Modal', 'AppShell']],
      ['changed', 'A small `Button` is now 32px tall, with or without a glyph, level with a dropdown trigger. An icon-only small button is 32×32px. A small `Segmented` control keeps its 24px box with 13px text, and inline code is never smaller than 12px. Part of #814.', ['Button', 'Segmented']],
      ['changed', 'A filter bar now stands on the page directly above its table card, with no card of its own. If your screen puts a filter bar on a card, you can remove that card. Keep its search field live there. Part of #814.', ['FilterBar', 'SearchField']],
      ['changed', 'A filter bar on the page now sits 8px above the table card it filters, not 12px, and 20px on a touch phone. This applies in the page body, `.ui-card-stack` and `.ui-stack`. Part of #814.', ['FilterBar', 'AppShell']],
    ],
  },
  {
    v: '0.170.0', date: '2026-11-17',
    changes: [
      ['changed', 'A badge in a table cell is now 19px high, not 24px. A dense row stays 38px, and a badge outside a table does not change. Part of #814.', ['Badge', 'Table']],
      ['added', '`.ui-status--success`, `--danger`, `--warn`, `--info` and `--neutral` give a status word the ink of its tone with no fill. Use them for a second status beside the badge of a row. In light, warn, info and danger use the new `--status-warn-ink`, `--status-info-ink` and `--status-danger-ink`, which reach 7:1 on a selected row. Part of #814.', ['Badge', 'Table']],
      ['fixed', 'A hover readout in a table cell now wraps its text inside its box. Before, it took the cell\'s one-line rule, so a long name ran out of the box. Part of #814.', ['Tooltip', 'Table']],
      ['fixed', 'A React `Tooltip` readout now opens in the browser\'s top layer. A pinned name cell on a phone no longer cuts it, and a sticky table header no longer covers it. A browser with no popover support keeps the old placement. Part of #814.', ['Tooltip', 'Table']],
      ['changed', 'A resting check box and radio now have a field\'s fill and a `--muted` edge, at 5.36:1 or more on every ground. Before, a grey fill looked disabled and the edge was 1.52:1. Part of #814.', ['Checkbox', 'Table']],
      ['changed', 'A focused text link, and words that open a hover readout, get a 6px corner and 4px of room at each side. In a table cell after the first, the band keeps 8px before the name. No word moves. Part of #814.', ['Focus', 'Table']],
      ['changed', 'A selected row\'s accent wash is lighter in light: 5%, and 8% under the pointer, from 9% and 12%. Dark does not change. Part of #814.', ['Table']],
      ['changed', 'A checked or partial check box, and a checked radio, are now a light accent tint with an accent edge and mark, not a solid accent block. The edge and the mark stay at 4.4:1 or more under every accent in both themes. Part of #814.', ['Checkbox', 'Table']],
    ],
  },
  {
    v: '0.168.0', date: '2026-11-17',
    changes: [
      ['added', 'A `DataTable` `pinnedIdentity` now also takes a column key, so a date or another column can stand before it and the named column stays pinned. `pinnedIdentity: true` still pins column 0. Part of #814.', ['DataTable']],
      ['fixed', 'Escape over an open `Tooltip` or `DatePicker` calendar now closes only that overlay, and the next Escape closes the `Drawer` or `Modal` around it. Part of #814.', ['Tooltip', 'DatePicker', 'Drawer', 'Modal']],
      ['fixed', 'A shut `DatePicker` panel now carries `data-dd-shut`, as a shut `Dropdown` does. Part of #814.', ['DatePicker']],
    ],
  },
  {
    v: '0.167.0', date: '2026-11-17',
    changes: [
      ['changed', 'In a form field, a `Dropdown` trigger and a `DatePicker` trigger now have the corner, padding and type size of a text input, so they have the same height as the input beside them. A long value stays on one line and ends with an ellipsis. A trigger outside a field, for example in a filter bar, a toolbar or the topbar, keeps the pill. Closes #812.', ['Dropdown', 'DatePicker']],
      ['fixed', 'A `Dropdown` or `DatePicker` panel that moves to stay in view no longer leaves the page wider in Chromium 158. The panel now moves by its inline `margin-left` and `margin-right`, not by `translate`, so a host style on those margins is replaced while the panel is moved. Part of #812.', ['Dropdown', 'DatePicker']],
      ['fixed', 'On a touch phone, a tap on the last pixel of a control in the `AppShell` band, such as a notification bell, no longer changes the theme. A toolbar in a table cell no longer makes its row taller. Part of #812.', ['AppShell', 'Table']],
    ],
  },
  {
    v: '0.166.0', date: '2026-11-12',
    changes: [
      ['changed', 'In a `Toast` and in a `Dropdown` row with a description, the glyph and the trailing parts now align with the first line of text, not with the middle of the block. A one-line toast does not change. Part of #798.', ['Toast', 'Dropdown']],
      ['added', 'A Notifications guideline page tells when an event goes in the bell, when a notification becomes read, and how to show a failed load. The Notifications showcase now opens each record on its own page with a back link, and Mark all read shows a toast with Undo. Part of #798.', ['Guidelines']],
      ['changed', 'At 720px and below, a `Dropdown` panel keeps a 16px gap from each screen border, or the phone\'s safe area where that is wider. The Notifications showcase panel no longer fills the phone width. Part of #798.', ['Dropdown']],
    ],
  },
  {
    v: '0.165.3', date: '2026-11-12',
    changes: [
      ['changed', 'Table and `DataTable` cells now align their content to the top, so the values of a row stay level with the first line of a wrapped cell, and a sort mark stands on the first line of a wrapped label. A one-line row does not move. At the default density, a row with two lines grows by about 6px. The Dense tables guidelines add the Align cells to the top rule. Resolves #806.', ['Table', 'DataTable']],
    ],
  },
  {
    v: '0.165.2', date: '2026-11-12',
    changes: [
      ['changed', 'The development tooling moves to jsdom 31 and vitest 5.1. The kit\'s CSS and components are unchanged.'],
    ],
  },
  {
    v: '0.165.1', date: '2026-11-12',
    changes: [
      ['added', 'Storybook has a Notifications showcase: a bell with its unread count opens a panel of the latest notifications, and its All notifications button opens a list with a detail pane. It shows the empty and error states, the top bar and a phone. The Icon-only controls rule now allows the notifications bell, named by its sentence. Resolves #798.', ['Guidelines']],
    ],
  },
  {
    v: '0.165.0', date: '2026-11-12',
    changes: [
      ['changed', 'In a card, a `Snippet` code block now paints the page ground, as an inline code chip does, and a line divides its label row from the code. A shade marks an edge with more code past it. In light, strings and flags take the chip inks. Under the darkest part of the light shade, keywords, flags and URLs still fall below WCAG AA. The reveal block and inline code do not change. Resolves #800.', ['Snippet']],
    ],
  },
  {
    v: '0.164.1', date: '2026-11-10',
    changes: [
      ['changed', 'The Page guideline rule Leave pages closed now has one exception: when a session ends while the reader works, open a sign-in dialog over the page and keep the page as it was. Storybook shows it in the Sign In showcase, which now offers Google as the one provider, with an optional email form. It also gains a provider error with a retry, a busy button while the provider answers, and the session-ended dialog. Its email form tells a password manager which field is the email and which is the password. Resolves #799.', ['Guidelines']],
    ],
  },
  {
    v: '0.164.0', date: '2026-11-09',
    changes: [
      ['changed', 'At 560px and below, the `AccountWindow` now floats with a 16px gap on each side, clear of the notch and the home bar, instead of filling the screen. It is as tall as its section, up to the screen height, and a long section scrolls under the reader and the tabs. When keyboard focus scrolls a control in the section into view, its whole focus ring shows. Resolves #795.', ['AccountWindow']],
    ],
  },
  {
    v: '0.163.1', date: '2026-11-08',
    changes: [
      ['fixed', 'The keyboard focus ring of the `CommandPalette` search row now follows the round top corners of the panel. Before, its top corners were square and the panel clipped them. Resolves #789.', ['CommandPalette']],
      ['fixed', 'The keyboard focus ring of a navigation row in the `AppShell` rail and phone drawer now stays inside its row. Before, it crossed into the next row, 2px away. Resolves #789.', ['AppShell']],
    ],
  },
  {
    v: '0.163.0', date: '2026-11-08',
    changes: [
      ['changed', 'On a phone, the `AppShell` menu drawer opens from the side of its menu button: from the right in the topbar layout, and from the left in the rail layout as before. A topbar app that wants the old left drawer sets the new `drawerSide="left"`. See #790.', ['AppShell']],
      ['added', 'The Component choice guideline has a new rule, Open a panel at its control: a drawer, menu or popover opens next to the control that opened it. See #790.', ['Guidelines']],
    ],
  },
  {
    v: '0.162.3', date: '2026-11-07',
    changes: [
      ['added', 'More rules on the Dense tables, Stat bands, Drawers, Hover readouts, File drop, Going back, The command palette, Pagination, and Dashboards and reports guideline pages now show a Do and a Don\'t picture built from kit parts. Part of #768.', ['Guidelines']],
    ],
  },
  {
    v: '0.162.2', date: '2026-11-07',
    changes: [
      ['fixed', 'The controls in one row of a `FilterBar`, a split toolbar and a file drop now share one height and one centre line. Before, a status chip sat about 3 px higher than the search field beside it. On a phone, a chip on its own line now grows by less than 1 px to a whole 40 px. Part of #768.', ['FilterBar', 'Toolbar', 'FileDrop']],
      ['added', 'More rules on the Colour and theming, Accessibility floor, Iconography, Labels and titles, and Layout and density guideline pages now show a Do and a Don\'t picture built from kit parts. Part of #768.', ['Guidelines']],
    ],
  },
  {
    v: '0.162.1', date: '2026-11-06',
    changes: [
      ['changed', 'The Dense tables guideline now asks for a filter bar only above a table that can hold more than 10 rows. A table that never holds more than 10 rows, such as a list of API tokens, can take no bar. Resolves #785.', ['Guidelines']],
    ],
  },
  {
    v: '0.162.0', date: '2026-11-04',
    changes: [
      ['changed', 'A hover table that is neither zebra nor dense is now a row table: 48px rows with no row or column lines, a square neutral hover fill across the full width and a square accent wash on a checked row. Its first and last content sit 12px inside the fill, 24px in a card and 16px in a card below 560px. The 8px room and round ends of 0.160.0 stay on a dense hover table. `.ui-table--compact` makes the rows 36px, and the new `.ui-table--comfortable` makes them 56px. `.ui-table__sub` puts a second value, such as an email, under the first. Resolves #770.', ['Table']],
      ['added', 'React `DataTable` takes `density="comfortable"`. Part of #770.', ['Table']],
      ['changed', 'A table scroll frame no longer shades its edges, and a pinned column casts no shadow. Below 560px the frame shows no scrollbar. Part of #770.', ['Table']],
      ['changed', 'React `Tooltip` opens after the pointer rests for 300ms. Within 300ms after a readout closes, the next one opens at once. Keyboard focus opens it at once. The readout fades in and closes at once. The new `control` prop is for a child that is one control and names itself, such as an icon button: the readout adds no tab stop and no description. Part of #770.', ['Tooltip']],
      ['fixed', 'On a phone, a screen-reader label in a table frame no longer widens the page, and a closed tooltip no longer makes the frame scroll past its table. Part of #770.', ['Table', 'Tooltip']],
    ],
  },
  {
    v: '0.161.0', date: '2026-11-03',
    changes: [
      ['added', 'React `Button` takes `hold` and `onConfirm` for an action that cannot be undone. A 1 s press, or two presses within 3 s, calls `onConfirm`; a plain click calls neither `onClick` nor `onConfirm`. A short press shows "Hold to confirm" above the button, so leave one line of room there. Resolves #776.', ['Button']],
    ],
  },
  {
    v: '0.160.0', date: '2026-11-03',
    changes: [
      ['changed', 'A hover table (`ui-table--hover` without `--zebra`, and React `DataTable` by default) now fills a hovered row across the full table width with round ends. The first and last content sit 8px inside the fill, also in dense and compact tables and in an end action cell. The last column now ends 8px from the table edge. Before, it ended 24px in. No row line crosses the round ends. Resolves #773.', ['Table']],
      ['changed', 'The Dense tables guideline now allows an inset grey hover fill. It still forbids a grey zebra. Part of #773.', ['Guidelines']],
    ],
  },
  {
    v: '0.159.0', date: '2026-11-03',
    changes: [
      ['added', 'The package now ships a stylelint config at `@apliteni/apliteni-ui/stylelint`. It refuses raw colours, raw `px`, `rem` or `em` spacing values, and overrides of `.ui-*` kit classes in app styles; a rule is off only with a comment that names the approved exception. Resolves #772.'],
    ],
  },
  {
    v: '0.158.3', date: '2026-11-03',
    changes: [
      ['added', 'The package now ships `guidelines/INDEX.md`, one row per guideline page with the screen parts it covers and when to read it. An agent that builds a screen can read it to find the page. Resolves #771.', ['Guidelines']],
    ],
  },
  {
    v: '0.158.2', date: '2026-11-03',
    changes: [
      ['fixed', 'A `Dropdown` panel that is torn down while it is still closing no longer throws an unhandled error. Before, the collapse timer could fire after the panel\'s document was gone and throw while measuring the view.', ['Dropdown']],
    ],
  },
  {
    v: '0.158.1', date: '2026-11-02',
    changes: [
      ['fixed', 'A hovered link button now shows one underline, under its label. Before, the hover added a second underline under the button. The hover still changes the text to the strong ink. Resolves #765.', ['Button']],
    ],
  },
  {
    v: '0.158.0', date: '2026-10-31',
    changes: [
      ['changed', 'React `EmptyState`: the `not-yet-built` preset now reads "Not available yet", with the sub-line "This screen ships in a later release." Pass `title` or `sub` to keep the old text. Part of #758.', ['Empty']],
      ['changed', 'Storybook and the site use plain text: slogans, issue numbers and captions about the page\'s own plumbing are gone from showcases, foundation pages and guideline prose. Nothing a consumer installs changes, except the File drop guideline, which no longer cites an issue. Part of #758.'],
      ['changed', 'The site home page heading now reads "A UI kit for building Apliteni products fast". The page title and description stay the same. Part of #758.'],
      ['changed', 'The Foundations → Signal contrast page is no longer in Storybook. Its measurements are a maintainer page in the repository docs, and its old link opens Colors. Resolves #758.'],
    ],
  },
  {
    v: '0.157.0', date: '2026-10-31',
    changes: [
      ['changed', 'The Guidelines Overview in Storybook now shows every guideline page as a link with a one-line summary, in six cards by topic: Pages, Data, Words, Look and access, Controls and states, and Panels. Resolves #759.', ['Guidelines']],
    ],
  },
  {
    v: '0.156.0', date: '2026-10-31',
    changes: [
      ['fixed', 'A filter chip in a `.ui-toolbar` now opens a menu as wide as the kit\'s 240px floor, measured against the toolbar line. Before, a bar with one chip gave the menu the chip\'s width and wrapped its rows. `filterPanelRow()` now returns that toolbar. The chip menu rows use the body weight. Resolves #757.', ['FilterBar', 'Dropdown']],
      ['fixed', 'A dense hover table placed straight in a card starts its first column on the card\'s text edge. Before, it started 8px inside. Part of #757.', ['Table']],
      ['changed', 'Guidelines: the Dense tables specimens put EUR in the Amount header and drop the table caption. Resolves #760.', ['Guidelines']],
    ],
  },
  {
    v: '0.155.0', date: '2026-10-30',
    changes: [
      ['added', 'React `CommandPalette` and `AppShell` take `onNavigate`, so a same-tab pick on an `href` row can go through a client router instead of `window.location.href`. A new-tab pick still opens the tab itself. Resolves #735.', ['CommandPalette', 'Shell']],
    ],
  },
  {
    v: '0.154.0', date: '2026-10-30',
    changes: [
      ['fixed', 'React `Chart`: while the plot is wider than its box, the box is a named region and one Tab stop after the chart, with the kit\'s focus ring, so a keyboard reader can scroll it. While the plot fits, the box stays out of the Tab order. Part of #752.', ['Chart']],
      ['fixed', 'React `Drawer` renders its panel as a `div` with `role="dialog"`, because `aside` does not allow that role. Part of #752.', ['Drawer']],
    ],
  },
  {
    v: '0.153.0', date: '2026-10-30',
    changes: [
      ['fixed', 'The npm package now ships `docs/components.md`, `docs/foundations.md` and `TRADEMARK.md`, which the packed README linked to but the `files` list left out. Its links to `docs/contributing.md` and `AGENTS.md` now point at the GitHub repository, because those contributor-only files do not ship. Resolves #754.'],
    ],
  },
  {
    v: '0.152.0', date: '2026-10-30',
    changes: [
      ['added', 'React `Card` takes `tools`, small controls at the end of a titled card\'s title row, on a desktop and on a phone, with no extra row. In the vanilla kit, `.ui-card__head` holds the title and `.ui-card__tools`. Part of #736.', ['Card']],
      ['changed', 'React `Chart` in a titled `Card` puts its Chart and Table switch at the end of the card\'s title row, so the chart draws no row of its own for it. A Chart outside a titled Card keeps the switch in its top right corner. Part of #736.', ['Chart', 'Card']],
      ['added', 'The Dashboards and reports guideline adds a rule: title a chart card by what it measures, and leave out the range of its data. The page or the filter around the chart already holds the range. Part of #736.', ['Guidelines']],
      ['added', 'React `Chart` with `variant="area"` takes `look="curves"`: each series from zero as a smooth curve over the one before it, a wash of its tone that fades to clear at zero, and a ring point on each value. Use it for two or three series that a reader compares by shape, not by total. Part of #736.', ['Chart']],
    ],
  },
  {
    v: '0.151.0', date: '2026-10-30',
    changes: [
      ['breaking', 'React `Breadcrumbs` and its types `BreadcrumbsProps` and `BreadcrumbItem` are removed, with the `AppShell` `crumbs` prop and the `.ui-nav--crumbs` styles. A subpage shows the way up with `BackLink`, which `AppShell` draws from `back`. Part of #736.', ['Shell']],
      ['added', '`AppShell` takes `tools`, small tools for the whole page, such as a version badge or a small button, at the end of the title row. The lede stands under the whole row. A page that uses only the stylesheet gets the same row from `.ui-app__title-row` and `.ui-app__tools`. `actions` does not change. Part of #736.', ['Shell']],
      ['added', '`AppShell` takes `accountItems`, a product\'s own rows at the top of every account menu, above the theme row and Sign out. A row takes `href` or `onSelect`. Part of #736.', ['Shell']],
      ['changed', 'In the `AppShell` account menu, the Theme row opens a submenu with Auto, Light and Dark, and a check marks the current choice. Right or Enter opens it, and Left or Escape closes it onto the Theme row. In the sidebar it opens beside the menu. In the phone drawer it replaces the menu rows under a Theme back row. A separator now stands before Sign out. When the view narrows to the phone layout, the sidebar menu closes and focus moves to the Menu button. Part of #736.', ['Shell', 'Dropdown']],
      ['fixed', 'A dropdown panel that is wider than a body that clips across, such as the shell\'s rail, now opens over the page and shows in full. Before, the rail cut the account menu at its right edge. Part of #736.', ['Shell', 'Dropdown']],
      ['added', 'The Dense tables guideline asks for a filter bar directly above every table, with a search field and the filters that fit its columns. The shell and Access showcases now show one. Part of #736.', ['Guidelines', 'FilterBar']],
    ],
  },
  {
    v: '0.150.0', date: '2026-10-30',
    changes: [
      ['added', 'New card classes `.ui-card__viewer` and `.ui-card__page` show a document inside a card apart from the controls that act on it. Wrap a `.ui-toolbar` and a `.ui-table-scroll` in `.ui-card__viewer`, and give the document `.ui-card__page`. The toolbar becomes a slim row between two hairlines, and the page sits as a sheet on a recessed stage. Part of #736.', ['Card']],
    ],
  },
  {
    v: '0.149.0', date: '2026-10-30',
    changes: [
      ['added', 'React `AccountWindow` is the account and settings window. The product gives it the reader and the sections, and it draws the dimmed page, the close, the section title and a 216px rail with the reader at its top. At 560px and below it fills the screen and the sections become tabs under the reader. Part of #736.', ['Modal']],
    ],
  },
  {
    v: '0.148.0', date: '2026-10-30',
    changes: [
      ['changed', 'On a phone, a table no longer turns its rows into cards. A table marked `.ui-table--stack` now scrolls sideways inside its frame like any other table, and the page does not scroll. Remove `.ui-table--stack` and its table roles from your markup. Part of #736.', ['Table']],
      ['changed', 'While a table with a pinned identity column scrolls sideways, a soft shade falls to the right of that column. At the left edge there is no shade. The column keeps the table surface, so it follows light and dark. Part of #736.', ['Table']],
      ['changed', 'In a card, a hover table that is not dense now reaches out to the card\'s text edge, so its first column lines up with the card title. Part of #736.', ['Table']],
      ['fixed', 'A target row in a pinned table keeps its wash in the pinned column and inside the scroll frame. Scrolled columns no longer show through the pinned cell. Part of #736.', ['Table']],
      ['deprecated', 'React `DataTable` ignores `stack`. A phone table scrolls sideways. The prop is still accepted. Part of #736.', ['DataTable']],
    ],
  },
  {
    v: '0.147.0', date: '2026-10-29',
    changes: [
      ['added', 'The Dashboards and reports guideline adds four rules. Download a report with one icon button. Give a chart a Chart and Table switch that opens on Chart, in place of the rule that put the table under every chart. Name the lines by their last values or by a key. Draw at most two lines on a chart. See #743.', ['Guidelines']],
      ['added', 'The Button labels guideline adds a rule: put no action on a text selection. The download glyph, named and titled Download PDF, joins the icon-only list. See #743.', ['Guidelines']],
    ],
  },
  {
    v: '0.146.1', date: '2026-10-29',
    changes: [
      ['fixed', 'A `DatePicker` range whose two ends are the same month or the same day shows that period once, such as "Sept 2026" or "22 Sept 2026". A longer range still shows both ends. Resolves #747.', ['DatePicker']],
    ],
  },
  {
    v: '0.146.0', date: '2026-10-28',
    changes: [
      ['added', 'React `Chart` adds the variants `line`, `area`, `stacked` and `donut`. Each takes `look` to pick one of three drawings, and keeps the readout, the keyboard steps, the live region and the values table. A donut takes `slices` and an optional `totalLabel`. Part of #742.', ['Chart']],
      ['changed', 'React `Chart` shows its legend only when you pass `legend`, so a chart that relied on the default legend must now pass it. A Chart and Table switch in the top right corner replaces the "Values as a table" disclosure, and an area ramps from its lowest value to its highest. Part of #742.', ['Chart']],
      ['added', '`Segmented` options take `icon`, a kit glyph before the label, and `iconOnly`, which keeps the label as the accessible name only. Part of #742.', ['Segmented']],
    ],
  },
  {
    v: '0.145.0', date: '2026-10-28',
    changes: [
      ['changed', 'React `Chart` series use a fixed palette of seven tones in each theme, and the product accent no longer changes them. Each bar fades from a light tint of its tone at the zero line to the full tone at its data end. A bridge step fades from the previous running total to the new one. Lines and legend keys stay solid. Resolves #740.', ['Chart']],
      ['added', 'New tokens `--chart-accent`, `--chart-accent-soft`, `--chart-good`, `--chart-bad`, `--chart-warn`, `--chart-info` and `--chart-neutral` hold the chart tones, each with a `-fade` token for the bar base. Part of #740.', ['Chart']],
    ],
  },
  {
    v: '0.142.8', date: '2026-10-27',
    changes: [
      ['changed', 'At 720px and below, the `AppShell` band holds the brand mark, the page title on one line, search and Menu, and nothing else. The sidebar and the phone drawer now hold `bandControl` under the head, then the sections and the account at the foot. The theme switch is the first row of the account menu, and it switches the theme with the menu still open. Above 720px the search field stands in the centre of the band. The fold control moves to the sidebar head. A shell with no sidebar keeps these controls on the band. In the drawer a `.toggle` in `bandControl` and each account menu row are 40px tap targets, and focus starts on the first row. Resolves #732.', ['Shell']],
      ['added', '`Drawer` takes `initialFocusRef`, as `Modal` does, to choose the control that takes focus on open.', ['Drawer']],
      ['added', '`AppShell` takes `headControl`, one glyph control in the sidebar head before the fold button, drawn as the fold is with no border and no fill. A folded sidebar shows it on the icon column under the head. On a phone it stands in the head of the menu panel. Part of #732.', ['Shell']],
      ['added', '`Drawer` takes `headerActions`, controls that stand in its header before the close button.', ['Drawer']],
    ],
  },
  {
    v: '0.142.7', date: '2026-10-27',
    changes: [
      ['changed', 'In light, a card, the `AppShell` rail and each floating surface (menu, popover, tooltip, drawer, modal, toast) draw one line, `--level-line`, and a faint short shadow. The shadows are lighter than before. The new token `--modal-edge` draws the React modal line. It is transparent in dark, so dark does not change. Resolves #730.', ['Card', 'Shell', 'Dropdown', 'Tooltip', 'Drawer', 'Modal', 'Toast']],
    ],
  },
  {
    v: '0.142.6', date: '2026-10-27',
    changes: [
      ['changed', 'On a phone narrower than 560px, the `AppShell` band is one row of bare 40px icons with no border and no box: Menu, the brand mark, the band control, search, the theme switch and the account. Search shows only its icon and keeps its full accessible name. The band control\'s label shows in full at 300px. Resolves #729.', ['Shell']],
      ['deprecated', 'React `AppShell` no longer draws `searchShortLabel`, because the phone search trigger shows only its icon. The prop is still accepted. Part of #729.', ['Shell']],
    ],
  },
  {
    v: '0.142.5', date: '2026-10-27',
    changes: [
      ['fixed', 'On a screen narrower than 560px, a `DatePicker` popover stays inside the screen. It spans the screen less 8px a side, puts the shortcuts in a row above the calendar and keeps each day number on one line. On a phone with touch it also shows every week without a scroll, because the 300px height cap of the menu no longer applies to it. The drawer that a phone shows by default does not change. Part of #429.', ['DatePicker']],
      ['fixed', 'On phones, a menu `Dropdown` in the `AppShell` band no longer draws over the theme switch. At 390px the band control can take 108px, so the search field is 18px narrower. On narrower phones a text trigger label ends in an ellipsis. Part of #429.', ['AppShell', 'Dropdown']],
      ['changed', 'On a phone narrower than 390px, the `AppShell` band hides its brand mark and shows search as a 34px icon button, so a band control of up to 108px keeps its full label. The search button keeps its full accessible name. From 390px nothing changes. Part of #429.', ['AppShell']],
    ],
  },
  {
    v: '0.142.4', date: '2026-10-26',
    changes: [
      ['fixed', 'On a phone with touch, a tap on the edge of an `AppShell` band control or a stacked `DatePicker` shortcut no longer reaches the control next to it: the top bar opens a 1 to 2px gap and each popover shortcut gets a 46px row. Nothing moves at 1440px. Part of #429.', ['AppShell', 'DatePicker']],
    ],
  },
  {
    v: '0.142.3', date: '2026-10-26',
    changes: [
      ['breaking', 'The vanilla HTML factories, their initializers and the vanilla overlay stack are removed: `button`, `badge`, `pill`, `statusDot`, `card`, `segmented`, `accentPicker`, `field`, `input`, `textarea`, `select`, `checkbox`, `switchToggle`, `callout`, `toast`, `successPanel`, `emptyState`, `snippet`, `avatar`, `dropdown`, `tooltip`, `tabs`, `nav`, `sidebarNav`, `navTabs`, `breadcrumbs`, `backLink`, `drawer`, `drawerSection`, `confirm`, `commandPalette`, `commandPaletteList`, `topbar`, `themeToggle`, `deckTextSwitch`, `versionSwitcher`, `accountMenu`, `appShell`, `footer`, `feedbackWidget`, `success`, `successCheck`, `skeleton`, `skeletonTable`, `busyRegion`, `deniedState`, `pagination`, `statBand`, `numericValue`, `deltaValue`, `rowIdentity` and `filterBar`, together with the `wire*`, `init*`, `set*`, `open*`, `close*`, `show*`, `hide*`, `push*`, `dismiss*` and `apply*` helpers and `railCollapsed`. Replace each factory with its React component from `@apliteni/apliteni-ui/react`, for example `backLink` with `BackLink`, `button` with `Button`, `dropdown` with `Dropdown`, `topbar` with `TopBar` and `appShell` with `AppShell`; the helpers have no replacement because the React components own that state through props. The root entry now exports the React-consumed surface: `icon`, `prism`, `sun`, `moon`, `brand`, `esc`, `safeUrl`, the motion helpers and the shared logic in `src/logic/`. The CSS, tokens and inline strings stay unchanged.', ['Button', 'Card', 'Segmented', 'Dropdown', 'Drawer', 'Confirm', 'Command palette', 'Table', 'Pagination', 'Stat band', 'Tabs', 'Navigation', 'Tooltip', 'Topbar', 'Toast']],
      ['changed', 'The React components are the only kit: every story, gate and the Storybook runs on them. The vanilla story files and the `@storybook/html-vite` dependency are removed. Part of #429.'],
      ['changed', 'The dropdown containment browser check now measures the React Dropdown against the one Storybook build, including long labels and moving anchors.', ['Dropdown']],
    ],
  },
  {
    v: '0.142.2', date: '2026-10-26',
    changes: [
      ['changed', 'A drawer row or React `KeyValueList` row whose value is a select, a text field or a dropdown now lines its label up with the control by itself. Rows with text values are unchanged.', ['Drawer']],
      ['changed', 'The modal title is now semibold in the strong ink, the same as the drawer title.', ['Modal']],
      ['changed', 'The select chevron now draws the same shape and 1.6px stroke as the Dropdown chevron.', ['Select', 'Dropdown']],
      ['changed', 'At 720px and below, a dropdown panel keeps the 16px page margin from the edge of the view instead of 8px.', ['Dropdown']],
      ['fixed', 'In the light theme, a hovered dropdown or version row now shows a quiet fill. It matched the panel before. A hovered row has no outline in either theme.', ['Dropdown', 'Topbar']],
      ['fixed', 'The focus ring of a dropdown row draws inside the row, so the edge of a scrolling panel does not clip it.', ['Dropdown']],
      ['fixed', 'A focused text field, text area, select or Dropdown search field now shows only the accent ring. Its border is transparent while the ring shows.', ['Input', 'Select', 'Dropdown']],
      ['fixed', 'The CommandPalette search field now shows the accent ring inside its row while it has keyboard focus. The divider under the row is hidden while the ring shows.', ['CommandPalette']],
      ['fixed', 'React `FilterBar` shows a chip\'s remove mark, and `Clear all`, only when a chip has a value. An unset chip is as tall as a chip with a value.', ['FilterBar']],
      ['fixed', 'A focused scrolling table with a sticky header or a pinned column shows its focus ring on all four sides. A focused row in the folded rail does too.', ['Table', 'AppShell']],
      ['fixed', 'The last column of a table, its header and the table edge now share one right edge. A hover table keeps 16px between its last value and that edge.', ['Table']],
      ['fixed', 'In forced colours, the Dropdown chevron stays visible, a hovered dropdown or version row shows a border, and a scrolling table keeps a distinct focus band.', ['Dropdown', 'Topbar', 'Table']],
    ],
  },
  {
    v: '0.142.1', date: '2026-10-25',
    changes: [
      ['changed', 'The helpers that the React components take from the vanilla files move to `src/logic/`: the dropdown placement, the code tokenizer, `nearestSection`, `themeIcon` and `ACCOUNT_NAV`. The root entry exports the same names, and no behaviour changes. The gates that read vanilla markup now read the React components. This prepares the removal of the vanilla kit. Part of #429.'],
    ],
  },
  {
    v: '0.142.0', date: '2026-10-24',
    changes: [
      ['added', 'React `AppShell` takes `layout="rail"` for the side rail, with the account at the rail foot and only Sign out in its menu. The top bar stays the default. `crumbs` shows a breadcrumb before the page title when there is no back link. Part of #429.', ['AppShell']],
    ],
  },
  {
    v: '0.141.0', date: '2026-10-24',
    changes: [
      ['added', 'React `Toast` takes `collapse`. Two or more notices then rest as one pile with the newest in front, and hover or keyboard focus fans them out and holds their timers. Without hover the stack stays a plain column. Part of #429.', ['Toast']],
    ],
  },
  {
    v: '0.140.0', date: '2026-10-24',
    changes: [
      ['added', 'The React landing page story shows the strategy page with kit cards, controls and a phone stack that starts with Agent-ready. Part of #429.', ['Landing Page']],
    ],
  },
  {
    v: '0.139.0', date: '2026-10-23',
    changes: [
      ['added', 'React `AuthShell` centers a sign-in card and places the brand above its content. Consumers supply the sign-in content as React elements. Part of #429.', ['AuthShell']],
    ],
  },
  {
    v: '0.138.0', date: '2026-10-21',
    changes: [
      ['added', 'React TopBar, ViewSwitch, VersionSwitcher and AccountMenu build the strategy top bar from slots, with the existing look and the two phone rows. Part of #429.', ['Topbar']],
      ['changed', 'The current view in the Deck and Text switch has the accent fill of a chosen Segmented option. The open version menu ticks the chosen version.', ['Topbar']],
      ['changed', 'The version button shows only the chosen version name. The "version:" prefix is gone.', ['Topbar']],
      ['changed', 'The version button chevron is centred on its text. Version menus in vanilla and React show each name and badge without a description line.', ['Topbar']],
    ],
  },
  {
    v: '0.137.0', date: '2026-10-21',
    changes: [
      ['added', 'React `DataTable` takes `zebra`, `hover`, `stack`, `rowState`, `footer` and `caption`, and a column takes `rowHeader` and `cell`. Each maps to a vanilla table style, so the React table can match every Table story.', ['DataTable']],
      ['changed', 'A revoked table row now shows only the word, with no strike line. Handles in `.ui-table__code` and `.ui-identity__symbol` use the normal font. The Table stories drop the sub-line under each title, and the payout table stacks on a phone so each row keeps its amounts.', ['Table']],
      ['added', 'In a stacked table, a cell with `data-label` shows that label before its figure, and a stacked `.is-target` row paints one tint. React `DataTable` sets the label on `num` columns whose label is text, and a table that does not scroll is now a direct child of its card, so a dense or stacked table reaches the card edge.', ['Table', 'DataTable']],
      ['changed', 'Table row hover now uses a quiet neutral fill in vanilla and React. Keyboard focus and a landed row keep their own marks.', ['Table', 'DataTable']],
    ],
  },
  {
    v: '0.136.0', date: '2026-10-21',
    changes: [
      ['added', 'React Card offers the vanilla card variants, icon chip, padding, setting rows and whole-card links. The Theme choice stays on one line with `ui-card__row--tight-choice`, and accent cards keep their tint without a coloured edge. Part of #429.', ['Card']],
      ['changed', 'A whole-card link whose last child is its description no longer leaves a gap below it. Set the gap on the card if the design needs it.', ['Card']],
      ['fixed', 'Button labels show the full height of each letter, including descenders. React Card examples use one column on phones, and the settings example gives labels and controls more room at wider widths. See #697.', ['Button', 'Card']],
    ],
  },
  {
    v: '0.135.0', date: '2026-10-21',
    changes: [
      ['added', 'React `Feedback` shows a "Give feedback" pill on a text selection and opens a form with the quoted passage and a note. You pass `onSend`. A sent note shows one line of thanks and a failed send keeps the note with the error in place. Cancel, Send and Close use the kit\'s buttons. See #429.', ['Feedback']],
      ['fixed', 'The error line in the feedback form now clears WCAG AA contrast in the dark theme. It was 4.37:1 and now uses the danger chip ink. The vanilla and React forms share this change.', ['Feedback']],
      ['changed', 'The feedback form uses neutral ink for its section title, icon and quote mark. Its primary action keeps the accent. Vanilla and React share this change. See #699.', ['Feedback']],
    ],
  },
  {
    v: '0.134.0', date: '2026-10-21',
    changes: [
      ['added', 'React Footer provides full, slim and app layouts with brand, links, legal and switcher parts. Footer link columns sit side by side on iPad and desktop and stack on a phone in React and vanilla. Part of #429.', ['Footer']],
      ['fixed', 'The LinkedIn social mark now has a visible solid shape in React and vanilla footers. Before, only the small letters appeared.', ['Footer']],
    ],
  },
  {
    v: '0.133.0', date: '2026-10-21',
    changes: [
      ['added', 'The React invoice showcase demonstrates upload, review, editing and recovery with sample data. Files and edits stay in the browser tab. Refs #459.'],
      ['added', 'React `FileDrop` takes `title` to show a dashed drop area for an empty page. The kit also has `.ui-drop--page`, which enlarges that area into a layer over the whole page for a file drag. Its ground is slightly transparent and blurred, so the table shows through softly. It is solid where the browser cannot blur or the reader asks for less transparency. It starts below the topbar, or at the top of the window where the page has none. The Upload button stays the keyboard path in both. Refs #458.', ['FileDrop']],
      ['added', '`.ui-card__title--muted` ranks a supporting card\'s title below its neighbour. It is a new use of muted ink, listed in the text ink rules. Refs #458.', ['Card']],
      ['changed', 'The invoice showcase no longer offers Undo after Save. Save shows the Toast "Saved" and the form keeps Save and Discard. Refs #458.'],
      ['changed', 'The story CSS gate in the React workspace now reads every stylesheet in the showcases folder, also when its own module imports it. Refs #458.'],
      ['changed', 'Badges now include the neutral variant class when no variant is supplied. Their colours remain unchanged.', ['Badge']],
      ['fixed', 'At 720px and below, a shell band without a menu starts 16px from the left, level with the page column. Bands with a menu keep their 8px start inset. Refs #458.', ['Shell']],
    ],
  },
  {
    v: '0.132.0', date: '2026-10-21',
    changes: [
      ['changed', 'A dropdown in a Modal or Drawer body scrolls the body to show the whole panel with its field\'s label, and a body too short to hold it opens the panel over the body instead. A long list stops through the middle of a row, at 300px or at the room the panel has, and a `scroll: <n>` cap keeps its number, with search too. An open panel keeps one height while the reader scrolls, and opening one on a page that does not scroll adds no scroll. See #627.', ['Dropdown', 'Modal', 'Drawer']],
    ],
  },
  {
    v: '0.131.0', date: '2026-10-20',
    changes: [
      ['added', 'A person mark: `avatar()` and React `Avatar` draw first and last initials on one of eight fixed hues chosen from the person\'s key, at 24 or 32 px. An empty name draws the `user` glyph, `empty` draws a dashed ring and a photo that fails to load shows the letters. Part of #628.', ['Avatar']],
      ['added', 'Dropdown items take `avatar: { key, name, src }`, and a `select` leads its trigger with the chosen mark or a dashed ring with the placeholder. `search.count` puts the size of the set in the placeholder and in the field\'s accessible name. A `select` inside a `field()` takes the field\'s width. Part of #628.', ['Dropdown']],
      ['changed', 'The top bar account button draws the avatar part at 32 px, with its hue from the account email. The account menu head and the shell\'s reader block draw the same mark, in the same hue, in vanilla and React. The rail and the top bar now show the first and last initials of a name, where the rail showed the first two.', ['Topbar', 'Shell']],
    ],
  },
  {
    v: '0.130.0', date: '2026-10-21',
    changes: [
      ['added', 'React Toast notices accept `compact`, `dismissible` and `timer`. A compact notice omits its body text. Hiding the close button keeps the timer and the action behaviour. Part of #429.', ['Toast']],
      ['changed', 'The auto-dismiss timer line now stops while a notice holds focus, not only while the pointer is over it. Set `timer: false` on a React notice to stop auto-dismiss and the line. Under reduced motion the line is no longer drawn, because it could not move and read as time not yet spent. Part of #429.', ['Toast']],
    ],
  },
  {
    v: '0.129.0', date: '2026-10-20',
    changes: [
      ['changed', 'At 720px and below, both shells replace the icon strip with a top band, a menu button, and the brand mark. The button opens the full rail in a left drawer, content uses the full width, and widths above 720px stay unchanged. React `AppShell` also removes its phone bottom bar, More drawer, and `--ui-app-bottom-clearance`.', ['Shell']],
      ['added', 'A Spacing guideline sets two gaps for a page: 8px inside a group and 32px between groups, with 20px inner gaps for small controls on a touch phone. A control with no box starts its first label on the page title\'s edge. See #591.', ['Guidelines']],
    ],
  },
  {
    v: '0.128.0', date: '2026-10-20',
    changes: [
      ['added', 'A Spacing guideline sets two gaps for a page: 8px inside a group and 32px between groups, with 20px inner gaps for small controls on a touch phone. A control with no box starts its first label on the page title\'s edge. See #591.', ['Guidelines']],
    ],
  },
  {
    v: '0.127.0', date: '2026-10-20',
    changes: [
      ['added', 'A checkbox with `indeterminate` set shows the checked fill with a short dash. React `DataTable` selection boxes now use this kit box, 19px instead of 13px, and the header box shows the dash when only some rows on the page are selected. The selection column takes the width of its box in every selectable table. In a dense or compact table, the box keeps a 24px tall tap area on a phone, so it never reaches the next row. See #619.', ['DataTable', 'Checkbox']],
      ['changed', 'In the dark theme, the tick, the dash and the radio dot of a selected box use the ink that a selected Segmented pill uses there, so they keep their contrast on the lighter accents.', ['Checkbox']],
      ['fixed', 'In forced colours, an unavailable checkbox, radio or selection box and its mark use GrayText, and the radio dot stays visible.', ['Checkbox']],
    ],
  },
  {
    v: '0.126.0', date: '2026-10-20',
    changes: [
      ['added', 'React NavTabs and Breadcrumbs provide route navigation with the existing underline, pill, and breadcrumb styles. Links retain native keyboard behavior, disabled navigation items remain text, and the current page is announced. Part of #429.', ['Navigation']],
      ['added', 'NavTabs and Breadcrumbs take renderLink, so a router can own route changes, and the main entry now exports safeUrl, observeNavFit, revealCurrentNav and revealFocusedNav for callers that assemble their own navigation markup.', ['Navigation']],
      ['changed', 'The current pill tab uses an accent label on its existing soft accent fill. The label distinguishes the current route from a hovered route. Vanilla and React share this change.', ['Navigation']],
      ['fixed', 'Tab rows scroll within narrow containers without widening the page, moving off the page gutter or lifting the active underline off the row rule. A row whose tabs all fit scrolls nothing and clips nothing, so the post-#578 outline focus ring keeps its band at a desktop width. React and vanilla wireNav reveal the current route without moving keyboard focus or discarding where the reader scrolled.', ['Navigation']],
      ['fixed', 'A tab row that does scroll now scrolls to a link the keyboard lands on, so its focus ring clears the scrolling edge instead of being cut off at the end of the row. A row whose tabs are all disabled takes the kit inward band on itself rather than the browser outline, because it holds no link to carry one.', ['Navigation']],
    ],
  },
  {
    v: '0.125.1', date: '2026-10-20',
    changes: [
      ['changed', 'The Colour and theming guideline limits selected navigation to one accent signal. The NavTabs pill keeps its accent ink on a soft accent fill, because the fill alone is too faint to mark the current route. See #475.', ['Guidelines', 'Navigation']],
    ],
  },
  {
    v: '0.125.0', date: '2026-10-20',
    changes: [
      ['added', 'React `Dropdown` takes `aria-describedby` and `aria-invalid` and puts them on its trigger. Spread a `Field`\'s attributes onto it and a screen reader gets the error and hint on the trigger. The trigger\'s name is now the field label and then the chosen value, the list takes the label as its name, and the `id` stays on the outer element. See #637.', ['Dropdown', 'Field']],
      ['fixed', '`field()` around a `dropdown()` now names the trigger with the label and then the value, describes it with the error or hint, and marks it invalid while the error shows. Before, a search dropdown received these on its search field and the others received none. See #637.', ['Dropdown', 'Field']],
    ],
  },
  {
    v: '0.124.2', date: '2026-10-19',
    changes: [
      ['fixed', 'Selected items and their badges, shortcuts and folded-row names use system colours in forced colours. Unavailable selections use GrayText. See #608.', ['Navigation', 'Segmented', 'Pagination', 'CommandPalette']],
    ],
  },
  {
    v: '0.124.1', date: '2026-10-19',
    changes: [
      ['fixed', 'Portalled dropdown menus open on the opposite side when their configured side has less room than the height floor and the opposite side has more. They return to the configured side when space returns. Ordinary menus still grow the page below the height floor. A menu that changes side now enters from its trigger on the first open, also with the `auto` direction. See #643.', ['Dropdown']],
    ],
  },
  {
    v: '0.124.0', date: '2026-10-17',
    changes: [
      ['fixed', 'The current page in Pagination uses the same accent fill and contrasting ink as a selected Segmented pill, in vanilla and React. The hairline that marked it is gone. In a busy or disabled pager the current page keeps a quiet fill, disabled ink and semibold weight, like a disabled selected Segmented pill. See #615.', ['Pagination']],
    ],
  },
  {
    v: '0.123.0', date: '2026-10-17',
    changes: [
      ['fixed', 'Enabled selected Segmented pills use the accent fill with contrasting ink in vanilla and React. Disabled selections keep a quiet fill and disabled ink. Outlines remain reserved for keyboard focus. See #614.', ['Segmented']],
    ],
  },
  {
    v: '0.122.0', date: '2026-10-17',
    changes: [
      ['added', 'React `Checkbox` takes a `hint` that shows under the label and is linked to the box. The new `CheckList` groups boxes in a fieldset under a legend. See #498.', ['Checkbox']],
    ],
  },
  {
    v: '0.121.0', date: '2026-10-17',
    changes: [
      ['fixed', 'The product topbar uses two rows on phones. Brand, theme and account stay above the view and version switches, so the band fits at 320px. A long version label ends in an ellipsis and never covers Deck and Text (#558).', ['Topbar']],
    ],
  },
  {
    v: '0.120.1', date: '2026-10-17',
    changes: [
      ['changed', 'Five guideline rules no longer link to the deployed site. They name the page and the rule they point to in plain words. A check now fails when a guideline or docs page links to the site. See #603.', ['Guidelines']],
    ],
  },
  {
    v: '0.120.0', date: '2026-10-17',
    changes: [
      ['changed', 'The React AppShell band theme switch now offers dark, light and auto, like `themeToggle()` and React `ThemeToggle`, and follows the system live in auto. AppShell now applies the stored theme choice, or follows the system, when it mounts. A page that sets its own `data-theme` must also set `data-theme-choice`, or store the choice, to keep that theme. React `ThemeToggle` now draws the same sun as `themeToggle()`, with a smaller disc and shorter rays. See #596.', ['AppShell', 'ThemeToggle']],
    ],
  },
  {
    v: '0.119.1', date: '2026-10-15',
    changes: [
      ['fixed', 'Both AppShell implementations place the rail brand, navigation and fold control inside a named Sidebar region. Screen readers can reach the whole rail through landmarks, with no visual change. See #648.', ['AppShell']],
    ],
  },
  {
    v: '0.119.0', date: '2026-10-15',
    changes: [
      ['fixed', 'DatePicker puts `id` on its trigger button instead of its outer wrapper, so a `Field` label now names and focuses the trigger directly, with no `ariaLabel` needed. The fallback `ariaLabel` on an empty or selected picker no longer overrides a `Field` label. See #635.', ['DatePicker', 'Field']],
    ],
  },
  {
    v: '0.118.0', date: '2026-10-15',
    changes: [
      ['added', 'React Tooltip accepts a label, value and detail, with a preferred top or bottom placement. Existing text tooltips keep working. Part of #429.', ['Tooltip']],
    ],
  },
  {
    v: '0.117.0', date: '2026-10-15',
    changes: [
      ['changed', 'Tables inside fit-content cards size to their content, and their pagers wrap within that width. Other tables keep their full width. The company comparison aligns its heading, filters, tabs and first column, and keeps all three columns visible on phones (#504).', ['Table', 'DataTable', 'Pagination']],
      ['changed', 'Filter bars accept an optional link clear action. The company comparison uses Clear filters and explains an empty result.', ['FilterBar']],
    ],
  },
  {
    v: '0.116.0', date: '2026-10-15',
    changes: [
      ['fixed', 'Callout status tones now use the circled glyphs toasts already use: `circleCheck`, `circleX` and `circleAlert`. Info and neutral callouts keep `info`, and an explicit `icon` still wins. If you passed `check` or `alert` to match the old default, drop the override. See #453.', ['Callout']],
      ['fixed', 'Badge and pill tones that report no status — Soon, Archive, Neutral, and the plain badge and pill — take a soft fill instead of the card surface, so every badge tone now separates from its panel in the same direction: lighter in dark, darker in light. The archived version badge in the topbar follows. Landing’s accent card carries a neutral eyebrow, because the card already carries the accent. See #453.', ['Badge', 'Topbar']],
      ['added', 'Use `--chip-neutral-fill` for a chip whose tone reports no verdict. It is the fill dropdown state chips already used, now published and shared by the badge, the pill and the version badge.'],
      ['fixed', 'The light success chip ink is deeper, reading 7.17:1 on its own fill instead of 5.29:1. Success and Paid badges, live pills, success callout icons, toast actions and the solid success surface all follow `--chip-success-ink`; dark is unchanged. See #453.', ['Badge', 'Callout', 'Toast']],
      ['fixed', 'The Soon badge and pill take body ink instead of accent ink. On the soft fill they now share with the other tones that report no status, accent ink measured 4.04:1 on a floating panel in dark under three of the four accents. Soon and Neutral now paint identically; if you need them to differ, say so on #453. See #453.', ['Badge']],
      ['fixed', 'The dark danger chip ink is lighter, reading 6.30:1 on its own fill over a floating panel instead of 4.23:1. Danger badges, table and stat deltas, danger callout icons and toast actions follow `--chip-danger-ink`. The `--pink` signal and the solid danger toast are unchanged; light is unchanged. See #453.', ['Badge', 'Callout', 'Toast', 'Table']],
    ],
  },
  {
    v: '0.115.0', date: '2026-10-15',
    changes: [
      ['changed', 'The filter bar’s clear button is labelled `Clear all`, not `Clear all filters`, and the React bar’s add control `Filter`, not `Add filter`. A row of filter chips already names what each control acts on, so neither label repeats the plural noun. Pass `clearLabel` or `addLabel` to keep your own wording. The label is also the accessible name, so a test finding either control by name moves with it. See #496.', ['FilterBar', 'React FilterBar']],
      ['added', 'A labels guideline: say the noun once. A label leaves out a noun its own frame already names. The clear button in a filter bar is the drawn pair. See #496.'],
      ['fixed', 'Filter chips and the add control use the weight of secondary controls, and the remove mark uses glyph ink. Clear all is a text button without a box, and under the pointer it takes the accent wash the kit’s buttons hover with. The add control keeps its quiet edge at rest and while open, and moves that edge to the accent under the pointer; the shared ring stays reserved for keyboard focus. See #496.', ['React FilterBar', 'FilterBar']],
      ['fixed', 'The add-filter control puts its words on the page, not on a grey block. It had inherited the kit trigger’s --surface fill; it is transparent in every state now, which is what the clear button was given in 0.88.0. See #496.', ['React FilterBar']],
      ['fixed', 'Clearing a React filter bar no longer loses the focus. With the add control drawn, clearing the row — or removing its last chip — left the focus on the page body; it now lands on that control where the row still draws one, and leaves the bar for the first control outside it only where it does not. nextFocusStop() and focusNextStop() answer from one list, so the control a consumer reads is the one the bar moves to, on a vanilla page drawing its own control from data-filter-add as well. See #496.', ['React FilterBar', 'FilterBar']],
      ['added', 'React FilterBar draws the way to add a filter: `add` and `onAdd` put a catalogue menu on the chips’ line, after the chips, with one section per filter the bar is not already carrying and a search field once those sections hold ten values between them. A pick asks the consumer for that filter and leaves focus on the chip it appends; Escape closes the menu without adding. The control takes the chip’s corner and the row’s height, and its menu is a panel wide rather than the narrower floor a chip’s values take. A pick inside that control is the page’s own to act on: a vanilla bar reports `ui-filter-change` for a chip’s menu and for nothing else. Limit: the vanilla factory is unchanged, so a vanilla page still draws its own control from `data-filter-add` on a wrapper inside the bar, and keeps that wrapper in the DOM across `update()`; the Stock screener showcase draws one. See #496.', ['React FilterBar']],
      ['added', 'filterPanelRow(dd) is published. It answers which `.ui-filter-bar` a menu’s fit is measured inside — a chip’s menu, or a menu asking for a width with `--ui-filter-panel-ask` — so both halves decide which menus they re-fit and hold from one calculation instead of each carrying its own selector. See #496.', ['Dropdown', 'FilterBar']],
    ],
  },
  {
    v: '0.114.0', date: '2026-10-15',
    changes: [
      ['added', 'React Chart draws monthly bars with a line, a bridge from a starting total to a result, and a sparkline at text size for a stat band trend slot. A period that is not final keeps its series fill with a dashed edge and is said in words in the readout and the optional table. The chart is one tab stop, and the same numbers are available as a table.', ['React Chart']],
      ['added', 'The main entry exports chartScale, bridgeWalk and pointTarget, the arithmetic behind those shapes, so a surface that draws them without React asks the kit instead of writing its own scale and its own pointer targets.'],
    ],
  },
  {
    v: '0.113.0', date: '2026-10-12',
    changes: [
      ['changed', 'Nothing the kit renders changes. The kit\'s own gates now split a selector list at its top-level commas only, so a rule written with `:where(td, th)` or `:is(:hover, :focus-visible)` reaches them whole instead of in fragments that match nothing. One consequence worth naming: the collapsed rail\'s hover and focus-visible labels were being measured for contrast in no state at all, and now are. The only published CSS byte is a comment in `layout.css` citing a line that moved. Resolves #521.'],
    ],
  },
  {
    v: '0.108.0', date: '2026-10-10',
    changes: [
      ['fixed', 'Below 720px a pinned identity column keeps each row name on one line instead of hiding it. The name is capped at `min(var(--panel-sm), 50vw)` and cuts with an ellipsis past the cap; the full text stays in the markup, so the accessible name and company link stay unchanged. Resolves #500.', ['Table']],
      ['added', '`--ui-table-identity-max` retunes that cap on a consumer table without restyling the kit cell.', ['Table']],
      ['added', 'A table cell marked `ui-table__linked` holds one link and nothing else, and the kit gives that link the whole cell. The focus ring and pointer target become the cell, while the cell hands its padding to the link so the page does not move.', ['Table']],
      ['added', 'React `DataTable` columns take `linked`. `true` marks that column body cells and never its header, so an ID or identity column opts into the filled cell.', ['Table']],
      ['fixed', 'A React sortable header in a capped pinned column keeps its sort caret. Its label gives way with an ellipsis before the caret leaves the cell.', ['Table']],
      ['fixed', 'A table marked `ui-table--stack` wraps its identity name again. The one-line rule is for the narrow pinned column, and a stacked row is a card with the width to wrap. See #499.', ['Table']],
    ],
  },
  {
    v: '0.107.0', date: '2026-10-11',
    changes: [
      ['fixed', 'Dropdown triggers now keep the live edge and the disabled edge separate. An enabled dropdown trigger no longer shows the disabled edge. A disabled dropdown trigger no longer gets the accent on hover.', ['Dropdown']],
    ],
  },
  {
    v: '0.105.0', date: '2026-10-10',
    changes: [
      ['added', 'Dashboard and report guidelines ship linked Finance examples with filters and a period control that narrows the ledger rows, and the Money in, Money out and Net result figures follow the filtered and dated rows.'],
      ['added', 'Report links keep the theme and accent, and a landed row shows its arrival highlight and the focus ring together.'],
      ['added', 'Figure bands and report controls fit narrow screens.'],
      ['changed', '`.ui-filter-bar__chip` now paints a surface and a `--control-edge` border, where it was transparent before, and this reaches every filter chip you already ship.', ['FilterBar']],
      ['changed', 'An unset chip’s name now reads in `--text` at normal weight, where it read in `--muted` before.', ['FilterBar']],
      ['changed', '`.ui-app__main > h1` with no `.ui-app__sub` now keeps a 32px bottom margin, reaching every title-only app screen you ship.', ['Shell']],
      ['added', '`.ui-toolbar--split` lays out a control row whose last control sits at the row’s end.'],
      ['added', '`.ui-table__pair` lays out a cell that stacks a reference and a status.', ['Table']],
      ['added', '`.is-target` marks the row a reference landed a reader on.', ['Table']],
      ['added', '`statBand`’s `basisId` points a band at comparison text stated elsewhere.', ['StatBand']],
    ],
  },
  {
    v: '0.104.0', date: '2026-10-11',
    changes: [
      ['added', 'React Segmented accepts size="sm" and block for compact and full-width choices. block composes with the underline appearance; under underline, size="sm" changes only the type size. Part of #429.', ['Segmented']],
    ],
  },
  {
    v: '0.103.0', date: '2026-10-10',
    changes: [
      ['added', 'The app shell’s band search takes a short label for phone widths — `shortLabel` inside the vanilla `search` option, and `searchShortLabel` beside a new `searchLabel` on React `AppShell`. With nothing named the short word is “Search”, and the long form is the sentence the band already drew. Resolves #486.', ['Shell']],
      ['fixed', 'Below 560px the band trigger no longer truncates mid-word. It read “Search or run a co…” where the band also holds the reader’s mark and whatever the product puts between them; it draws the short word there instead. The sentence and the key cap are clipped rather than dropped, so the button’s accessible name is the same string at 1280px and at 390px — a control that says something shorter to a screen reader on a phone is a second control. The command palette’s own placeholder is not this text and is unchanged. See #486.', ['Shell']],
      ['fixed', 'On a phone, under a finger, the band’s palette trigger and its theme switch reach the 44x44 tap floor. Both draw under it — the trigger 37px tall once the band swaps its sentence for the short word, the switch 34px square — and both now carry the kit’s transparent tap layer, clamped to half the band’s own 12px gap. Nothing is drawn any bigger, the band keeps its 52px height, and above 560px nothing changes at all. The reader’s mark on the band reaches 42px across and 44px down because the band’s own 12px gap limits its tap width. The same clearance covers the strategy topbar, where the theme switch also ships. See #486.', ['Shell']],
      ['fixed', 'The band’s theme switch keeps its square when the band is crowded. It was a flex item with the default shrink: measured at 390 with a product control beside the trigger it drew 19px wide instead of 34 — half a square — and its tap layer could then only reach 29. The trigger is the one part of this band that gives way, as its own flex-basis already said. The strategy topbar’s own switch stops shrinking the same way, drawing 34px square instead of 28.47; below 560px the row it sits in gives up width elsewhere to keep it whole. See #486.', ['Shell']],
    ],
  },
  {
    v: '0.100.0', date: '2026-10-10',
    changes: [
      ['added', 'While the React AppShell draws its phone bottom bar \u2014 below 560px, for a section list with somewhere to go \u2014 it publishes `--ui-app-bottom-clearance` on the root, including the safe-area inset. The page\u2019s bottom padding, root scroll padding and the React toast stack read it, each with `0px` as the fallback, and root scroll padding adds the focus ring\u2019s own room on top \u2014 so a changed action scrolled into view lands above the bar with its whole ring on screen. A phone page whose shell draws no bar keeps the ordinary end space the kit gives every phone page. The token is declared nowhere else, so read it as `var(--ui-app-bottom-clearance, 0px)`.'],
      ['added', 'A batch-change showcase: proposed row changes with signed amounts and their booked month, a closed-period warning and Undo.'],
      ['fixed', 'A pinned identity column draws its divider only where its region can actually scroll. At a width where every column fits, the table never moves under the pin, so the line divided nothing and read as an arbitrary rule after the first column; it is now drawn only while there is somewhere to scroll. The column is still pinned, and still sticky, at every width. This is CSS alone, so vanilla and React tables get it together, and an engine that cannot report a scroll state keeps the divider it draws today.', ['DataTable']],
      ['added', 'A table that scrolls sideways shows a soft shade on whichever edge still has columns behind it, and none once that edge is reached. It darkens on a light ground and lightens on a dark one, and it is CSS alone, so vanilla and React tables get it together.', ['DataTable']],
      ['changed', 'A React AppShell draws its section navigation when the list has somewhere to go. Given one section and no back link \u2014 the page already on screen \u2014 it draws no rail, no fold control and no phone bottom bar; the brand lockup moves to the band, the section stays in the command palette, and the page keeps the width and height the rail and bar used to hold. One section under a child page is still drawn, because the row is that page\u2019s parent. Shells with two or more sections are unchanged.', ['AppShell']],
    ],
  },
  {
    v: '0.98.0', date: '2026-10-10',
    changes: [
      ['fixed', 'Floating dropdown panels — the vanilla kit, React’s `<Dropdown>`, and the topbar’s version switcher and account menus — now cap their height to the room their trigger leaves before the viewport edge they open toward, less `--ui-dropdown-edge` at that edge, and scroll inside that cap: the wheel over one stops at the panel’s own end instead of carrying on down the page underneath. `<Tooltip>` keeps no height cap, and `<CommandPalette>` keeps its own separate limit; neither changed here. Before this a panel took its content’s full height: a twelve-row menu opened 300px above the bottom of a 390×844 phone ended past the fold with its last rows unreachable, and the wheel scrolled the page instead. Two custom properties decide the cap and the smaller wins — `--ui-dropdown-cap` is what the consumer asked for, so the fixed-height modifier still works the same way: `scroll: true` still writes 300px and `scroll: <n>` still writes n pixels. `--ui-dropdown-avail` is the measured room, re-written on every open, scroll and resize from one calculation the vanilla kit and React’s `<Dropdown>` share, so neither can disagree about where a panel ends. A trigger with less than `--ui-dropdown-min` (120px) of room spends the edge inset first, down to nothing; where even that is not enough, ordinary and `portal: true` panels keep their content height instead of a sliver. An ordinary panel then grows the page so a reader can reach every row by page scroll, and when scroll gives the trigger 120px of room again, the panel re-caps to that floor and scrolls inside itself with all rows still reachable. A `portal: true` panel stays fixed in the viewport and does not grow the page. Where its configured side has less than that floor and the other side has more room, it opens on the other side, against its trigger (see #643). A search panel lays its field and list in a column, so the cap lands on the rows and the field keeps its own height. Resolves #489.', ['Dropdown']],
      ['fixed', 'The topbar’s version switcher menu and account menu draw the kit’s focus ring on their own scroll region now, since the same cap makes both scroll by default rather than on request. The account menu keeps `6px` of padding so a row’s ring is not clipped at rest, and `3px` of scroll padding on the panel plus `3px` of scroll margin on each row so it is not clipped at either scrolled end either — #519’s “clips nothing” choice is gone now that the panel scrolls, and padding is the ring’s other way out. See #489.', ['Topbar']],
    ],
  },
  {
    v: '0.97.0', date: '2026-10-10',
    changes: [
      ['fixed', 'Every link the kit renders answers the keyboard with the kit’s focus ring. The ring is claimed for the `a` element now, so a consumer’s own links are covered with nothing to opt into; a component that rings its own anchor, such as a table cell’s link or the footer’s, is the more specific rule and keeps the shape and the corner it already drew. In React a plain `<a>` and a router link no longer need `className="ui-focusable"`: that class is left for a focusable that is neither a link nor a kit control, such as a `div` or `span` given a `tabIndex`. Fixes #587.', ['Callout', 'Confirm', 'StatBand']],
    ],
  },
  {
    v: '0.96.1', date: '2026-10-10',
    changes: [
      ['changed', 'The Iconography and Button labels guideline pages read shorter. Both lost repeated wording and captions that restated their own rule; every rule, reason, boundary and example they carried is still on the page. Nothing the kit draws changed. Closes #594.'],
    ],
  },
  {
    v: '0.96.0', date: '2026-10-06',
    changes: [
      ['fixed', 'A dropdown panel stays inside the viewport horizontally, in both the vanilla kit and React. A trigger near either edge of the screen opened its 240px panel off that edge, open and shut alike, and `align` only moved the clipping to the other side; a page could only work around it by moving the trigger. `align` still chooses the edge the panel hangs from and keeps it wherever it fits. A shut panel no longer widens the page either: the same row made its page 489px wide on a 375px view with nothing clicked. Panel width is unchanged — the 240px floor stands — and a filter row still bounds its own panels. Fixes #572.', ['Dropdown']],
      ['fixed', 'A panel keeps that place while the page moves its trigger. A longer run of text beside the trigger, a row that re-lays itself out, an ancestor scrolling sideways, and a transition that slides the trigger are each followed, shut as well as open — the last one to where the motion stops rather than through the frames on the way. What a page still has to reopen the panel for is a trigger it moves every frame; the panel is not measured per frame. See #572.', ['Dropdown']],
      ['added', '`--ui-dropdown-edge` names the gap a panel keeps from the edge of the screen, declared on `.ui-dropdown__panel` beside the offset and the padding; set it to 0 for a panel flush with the edge, or wider for more room. `dropdownViewportFit(panel)` is the measurement behind it — how far along the inline axis a panel has to move to stay in view, and `null` for a panel a filter row already bounds — published so a second implementation of this dropdown asks the kit rather than writing its own. See #572.', ['Dropdown']],
    ],
  },
  {
    v: '0.95.0', date: '2026-10-06',
    changes: [
      ['changed', 'The focus ring is one solid accent band with no glow, drawn as a real `outline` 1px off the control it marks. Every focusable control in the kit draws it \u2014 buttons, fields, checkboxes, switches, menu rows, tabs, links, chips and panels, in vanilla and React, light and dark. The band\u2019s colour and width are unchanged, so the contrast floor it is held to is the number it already measured; what is gone is the 12px halo over it, which was decoration rather than something a reader read. Artur chose this on #578 after #557 drew a scroll region\u2019s band the same way. Resolves #578.', ['Focus']],
      ['breaking', '`--ring` is an `outline` value now, not a `box-shadow` value. A consumer sheet that writes `box-shadow: var(--ring)` draws nothing after this release; write `outline: var(--ring); outline-offset: var(--ring-offset);` instead. `--ring-gap` is removed with the painted gap it coloured \u2014 an outline leaves its offset unpainted, so the 1px between a control and its band is whatever surface the control is already standing on. If you recomposed `--ring` or set `--ring-gap` on your own painted containers, delete both: one declaration at the root now reaches every control. `--ring-width`, `--ring-color` and `--ring-gap-width` are unchanged and still where you tune it. See #578.', ['Focus']],
      ['fixed', 'A keyboard-focused current day or month in the date picker draws one accent band instead of two. The cell keeps a 1px accent border at rest \u2014 the hollow square that says where you are \u2014 and that border sits inside the box while the band sits 1px outside it, so a focused cell painted 1px of accent, 1px of nothing and then the 2px band. The border now stands aside while the cell holds focus, for a chosen day as well as an unchosen one. Its resting look is unchanged. See #578.', ['DatePicker']],
      ['changed', 'Two things the old carrier forced are gone. No control carries the transparent 2px outline that stood in for the ring under forced colours \u2014 the band is a real outline, which is what the system repaints \u2014 and a floating panel keeps its own edge and drop while it holds focus instead of restating them in its focus rule. A row that is hovered and focused at once draws the band and not the hover edge, which is the one indicator the kit\u2019s menu rows already chose.', ['Focus', 'Dropdown', 'Drawer', 'CommandPalette']],
      ['changed', 'A focused control draws the band and nothing beside it. A text field, a textarea, a select, a dropdown trigger, a dropdown\u2019s search input, a drawer\u2019s close, the shell\u2019s search button and React\u2019s file-drop zone each recoloured their own 1px border to the accent under the ring, which put a second accent band one pixel inside the first with the unpainted offset showing between them \u2014 on the light ground that pair read as a halo rather than as one edge. The border keeps its resting ink now. Six hover rules painted the same pair whenever a pointer rested on a focused control \u2014 the secondary button, the check box, the social mark, the version switcher, the avatar and the dropdown trigger \u2014 and each stands aside while the band is drawn. A drop zone still recolours its dashed edge while a file is over it; that edge is the drop target, not a focus mark. The band\u2019s own colour, width and position are unchanged. See #578.', ['Focus']],
      ['changed', 'A selected item is marked by a background highlight and never by an edge. The chosen pill of a segmented group drops its 1px accent outline, the row the command palette would run drops its 1px edge, and the row a dropdown would pick drops its inset accent bar. Each of those edges was the shape the focus band has, one pixel further in, so a reader could not tell the two apart. An outline means focus and nothing else. If your CSS relied on one of those three marks, it is gone. The current row of a side nav or an open rail is NOT one of them: it keeps its hairline and its accent marker here, because that row is #475\u2019s subject. See #578.', ['Segmented', 'CommandPalette', 'Dropdown']],
      ['fixed', 'Those three marks are visible again on the light theme. They were filled `--surface`, which in light is the same `#ffffff` as `--bg-elevated`, and the segmented track is `--surface` itself \u2014 so on a menu panel, a palette or the strip\u2019s own track the fill drew nothing and the edge above had been the whole mark. The chosen pill now fills `--surface-3` (1.140:1 on its track in light, 1.160:1 in dark) and a menu row and a palette row fill `--surface-2` on their panel (1.183:1 and 1.234:1). The current page in a pager keeps its hairline instead: a pager stands on the page in one showcase and on a card in another, and no fill marks it on both. One consequence worth knowing: a chosen pill\u2019s label now rests on a quiet grey fill, which #455 had reserved for marks that carry no words.', ['Segmented', 'CommandPalette', 'Dropdown']],
      ['fixed', 'Six rules in the kit\u2019s own Storybook draw the band again \u2014 five focusable controls and one static specimen of the ring: the icon gallery\u2019s search field and its tiles, the motion page\u2019s replay button, the stock screener\u2019s sort headers, a link in guideline prose, and the file-drop guideline\u2019s ring figure. Each still wrote `box-shadow: var(--ring)`, which draws nothing now, beside a transparent stand-in outline, so those five controls had no visible focus indicator at all. Nothing a consumer installs was affected.', ['Focus']],
    ],
  },
  {
    v: '0.94.0', date: '2026-10-06',
    changes: [
      ['changed', 'The sidebar rail marks the current row with a plate alone, and the plate is now a fill you can see. The accent bar that stood in the row’s own left padding is gone, so no rail row is painted in the accent at any width. The plate is the quiet fill a rung off whatever the rail stands on: a rail on the page keeps the card surface, and inside the page shell — where the rail is that surface already — the row takes the kit’s quiet non-text fill instead. A rail folded to its glyph column marks the same row the same way and takes the same rung, so one standing on the page now paints the card surface where it painted the quiet fill. Nothing closes any of them: a selected row is a background and an outline means focus, so the hairline is gone and a hovered row takes half the plate’s fill instead of an edge. That keeps the row under the pointer quieter than the row you are on, at both widths and in both themes — on a folded rail in light it used to be the other way round. A folded rail outside the page shell answers a pointer with that wash, and sign out keeps its pink one, because such a rail has no floating name to answer with; inside the shell, where that name floats out of the rail, an ordinary folded row stays still under the pointer. Vanilla and React share the stylesheet, so both change together. Refs #475.', ['SidebarNav', 'AppShell']],
    ],
  },
  {
    v: '0.93.0', date: '2026-10-05',
    changes: [
      ['changed', 'The kit\u2019s documentation is two reader pages instead of one specification: `docs/foundations.md` holds the tokens and the floors, and `docs/components.md` keeps the catalogue and says what each component guarantees. The specification is retired \u2014 a guarantee you rely on is now on one of those two pages, the per-prop React reference stays in `react/README.md`, and a heading you cited in the specification has moved to whichever page carries it. Nothing the kit draws changed: no CSS, no markup, no component behaviour, and no published name moved. Closes #559.'],
    ],
  },
  {
    v: '0.92.0', date: '2026-10-05',
    changes: [
      ['breaking', 'The React DataTable\u2019s column pager is removed. A scrollable table — one with `stickyHeader` or `pinnedIdentity` — used to draw a Previous columns / More columns pair above itself as soon as its columns overflowed. Reach the far columns by scrolling the table instead: the region around it is already a named, keyboard-focusable scroll region that draws the kit\u2019s inward ring, so a trackpad, a finger and the arrow keys all get there, and the two buttons only repeated a gesture every pointer already has. Nothing replaces them, and no prop is involved: if you were hiding the pair by leaving `stickyHeader` and `pinnedIdentity` off, you can turn them back on. The pager row sat in a `ui-card__row` inside the card, so a table in a card is one row shorter. Resolves #581.', ['DataTable']],
    ],
  },
  {
    v: '0.91.0', date: '2026-10-05',
    changes: [
      ['changed', 'A filter chip’s menu marks the value the chip is showing: the row takes a soft accent wash and keeps the kit’s 16px check. The wash is 1.16:1 over the panel in light and 1.20:1 in dark — a tint, not a fill — so the check is what identifies the state for a reader who cannot separate the two hues, at 6.35:1 and 4.13:1 over the wash. The chosen label holds --strong where the kit elsewhere stepped it down to --text, and the wash survives the keyboard cursor and focus, which each paint an opaque surface and used to take it off — both still read by the paint that is not a fill, the cursor’s bar and the kit ring. Hover deepens the wash by a measured step instead, because its own other paint is a 1px edge that reads 1.06:1 on a washed row: 1.14:1 over the resting wash in dark and 1.15:1 in light, against the 1.11:1 the kit’s opaque fill gives any other row in the panel. Refs #549.', ['FilterBar', 'Dropdown']],
      ['added', '`filterChipItems(filter)` hands a chip’s menu the chip’s items with the chip’s own value marked `selected`, matching a row by its `value` or by its `label` where it has none. Both faces call it, so a consumer no longer has to mark the row themselves to get the mark, and the line the chip prints and the row its menu marks cannot disagree. A chip with nothing chosen, or a value that is in no row, marks no row: every row comes back with its flag written, so a `selected` the consumer left on one cannot stand in for a value the bar is not applying. A `selected` the consumer set is overridden either way, and the consumer’s own array and objects are never written to.', ['FilterBar']],
      ['added', 'filterPanelFit() and DD_MENU_FLOOR are published, so a second implementation of the dropdown asks the kit where a filter chip’s menu may sit instead of measuring its own. The floor argument sets the width the menu reaches.', ['Dropdown', 'FilterBar']],
      ['added', 'transitionMs(el) is published from the motion helpers. It answers how long the stylesheet says an element’s transition lasts, so a caller waiting for a fade to finish sizes its backstop timer from the sheet rather than from a copy of the duration token. A missing element answers 0 rather than throwing, so an unmounted ref gets a timer that fires at once.', ['Motion']],
      ['fixed', 'An open filter menu is readable again. Since a chip began showing its value alone, bounding the menu to that trigger left it about 48px wide, breaking option words mid-letter; an open menu now takes the kit’s 240px menu floor, shifting along the row when the room on the side it opens from is short, and never leaves the row or widens the page. This reaches an end-aligned chip and a searchable one, which were the two compositions still squeezed. A shut menu is unchanged, which is what keeps #467 fixed. Vanilla and React measure it with the same calculation and write the same three properties. Resolves #549.', ['FilterBar', 'Dropdown']],
      ['fixed', 'A menu left open while the layout moves under it is re-fitted to the row it is now in. Both halves watch that row with a ResizeObserver rather than listening for one resize event: a shell whose rail animates its width goes on widening the column under an open menu for a quarter of a second after the event, and a menu fitted at that instant kept a width 70px narrower than its row allowed — the state the floor exists to remove, on a settled page.', ['FilterBar', 'Dropdown']],
      ['fixed', 'An open menu now follows its chip when the chip in front of it changes size. The row keeps its width and its height while that happens, so watching the row alone missed it: re-rendering a preceding chip’s value at 390px carried an open menu’s right edge from 374px to 402px, over the edge of the page, until something else asked for a re-measurement. Both halves now observe the boxes laid out in the row as well as the row, and watch the row for the mutation that moved the chip — a re-rendered value included. A change inside a dropdown panel is not one: a panel is absolutely positioned and can move no chip.', ['FilterBar', 'Dropdown']],
      ['fixed', 'Closing a filter chip’s menu no longer collapses it while it is still on screen. The panel fades out over --dur-med, so the floor, the slide and a searchable chip’s width pin are now held until that fade ends instead of being dropped in the frame the menu closes, where an opaque 240px menu became a 48px column of single letters for the first frames of every close.', ['FilterBar', 'Dropdown']],
      ['fixed', 'A selected option’s tick no longer reaches outside the panel that bounds it inside a filter chip. A 16px mark beside an 11px gap does not fit the 48px trigger a chip printing a short value gives its shut panel, so in a SHUT panel inside a chip the tick may shrink and is clipped. Shut is the whole of it: a menu that is open, or still fading out after a close, keeps the kit’s whole 16px check, because flex lays a chosen row’s label out at its own length first and would otherwise hand the mark the remainder — 9.8px of a 16px check in a 240px menu, drawn as a small chevron rather than a tick. Nothing visible changes in a shut panel, which is the state nothing is painted in.', ['FilterBar', 'Dropdown']],
    ],
  },
  {
    v: '0.90.0', date: '2026-10-05',
    changes: [
      ['fixed', 'A keyboard-focused link on a folded sidebar rail draws the whole focus ring. The rail was clipped across rows still laid out from the open column, so a three-pixel ring lost both ends and arrived as two accent bars above and below the glyph. Every box in the rail is now the rail\u2019s own width and travels it on the rail\u2019s clock, which leaves nothing to clip and keeps the hit area the rail in every frame of the fold; clicks beside a positioned rail used to stop landing on 175px of the page. One limit comes with it: a folded rail flush to a page\u2019s right edge now adds 175px to the page\u2019s scrollable width, where the clip that cut the ring used to hide it. Fixes #575.', ['Navigation', 'SidebarNav']],
    ],
  },
  {
    v: '0.89.0', date: '2026-10-05',
    changes: [
      ['changed', '`npm run check:words` measures the prose on each guidelines page and fails one that is over its word budget. The budget is 60 words a rule, read off the shortest pages in the collection today, and the count is every word a reader reads: any introduction above the first rule, then each rule\u2019s title and the fields it fills. An introduction buys no allowance of its own, so a page with no rules has nothing to spend and any introduction on one fails. The fifteen pages already over the budget are held at their current size until they are cut. It is a drafting aid for whoever edits the collection, deliberately outside CI, and changes nothing the kit renders. Resolves #576.'],
    ],
  },
  {
    v: '0.88.0', date: '2026-10-05',
    changes: [
      ['changed', 'React `FileDrop` draws remove as the kit’s small text button reading “Remove”, where it drew a wordless `x`. `x` is on the kit’s icon-only list for close and dismiss, and taking a file off a row is neither — the row stays and the file leaves it. `removeLabel` now sets a visible word and defaults to “Remove”; a caller passing the old “Remove file” will see those two words on the button, so shorten it. Two worded actions take more of the name’s line than one word and an `x` did: at 320 a failed upload whose name is long enough to be cut gets 119px of stem in a plain row and 87px inside a panel — about seventeen and thirteen characters. A panel at 360 gives 127px, and an ordinary name is cut there too. The extension is never cut, and 390 and wider are unchanged. Refs #565.', ['File drop']],
      ['added', 'Button labels is a new guideline page: keep the words, let a glyph beside a label repeat that label\u2019s verb and treat every button in a row the same way, and drop a button\u2019s words only when its glyph is learned everywhere, its action is on the closed list and its name is left to assistive technology and a hover title. The closed list is the kit\u2019s own decision; the specification keeps it apart from what the cited design systems actually support, and records the shell\u2019s folded rail as a separate trade that shows its labels instead of carrying a tooltip. The funnel is not on the list, so Filter keeps its word, and the glyph beside that word stays optional. Closes #565.', ['Button']],
      ['added', '`iconOnlyNames` says which word a wordless control\u2019s name may open with. A glyph on the closed list can no longer be borrowed for the action beside it \u2014 a `copy` glyph on a Duplicate button now fails the kit\u2019s own gate. Part of #565.', ['Button']],
      ['fixed', 'A link in guideline prose takes the kit focus ring on keyboard focus instead of the browser\u2019s own outline, in both themes. Part of #565.'],
    ],
  },
  {
    v: '0.87.0', date: '2026-10-05',
    changes: [
      ['fixed', 'An underline segmented strip wraps onto a further row when its tabs do not fit, instead of keeping one row and scrolling. In a phone-width column the tabs past the fold were cut off with nothing saying they were there: the stock screener showcase lost \u2018Valuation\u2019 at 390px. A label too long for the column now wraps inside its own tab, and a single unbreakable word narrows with it, so no tab label can widen the strip or the page. Tabs keep their size, order and type rank, and a tab\u2019s focus ring is no longer clipped. Pill strips are unchanged. Resolves #527.', ['Segmented']],
      ['changed', 'The chosen tab in an underline strip is its own label and 2px of accent under it \u2014 no plate, no hairline, no upright rail. Its label steps to --strong at --weight-semibold while a reading label sits at --weight-medium, and the bar spans the label\u2019s width, inset from the tab\u2019s bottom edge. It was an accent rail on that bottom edge plus the accent outline every chosen segmented button carries, which spent the accent twice and left the mark on an edge two wrapped rows could both claim. Every mark is inside the tab now, so a wrapped strip\u2019s rows stand at its own 4px track gap rather than 20px, under both pointers. If your CSS relied on the chosen tab painting a background or a border, it no longer does. Closes #544.', ['Segmented']],
      ['changed', 'An underline strip no longer draws a rule under its tabs. The chosen tab carries the whole selection, so the line marked nothing. A consumer who wants one draws it on the container.', ['Segmented']],
      ['changed', '`filterBar` and React `FilterBar` show the clear action only once a filter is applied, and draw it in the kit\u2019s bordered skin without its fill \u2014 the edge a ghost button does not have, and no grey block under the words, in any state. A disabled or busy bar keeps the edge and takes the kit\u2019s box-less unavailable ink, with nothing painted behind the label. It used to stand in an empty bar, disabled, as the one thing in the row \u2014 which read as a bar that had been switched off. A consumer reading `[data-filter-clear]` finds nothing while no filter is set. If your CSS relied on this one control painting `--surface`, it no longer does.', ['Filter bar']],
      ['fixed', 'Clearing the last filter, or removing the last chip, no longer leaves the focus on the filter bar itself. An emptied bar keeps only an out-of-flow legend, so it measures 0 high and the ring landed on a floating dot above the next control. Both faces now move the focus to the control the reader\u2019s next Tab would reach, which on both showcases is the caller\u2019s own action beside the bar. Controls the reader cannot reach are passed over \u2014 `hidden`, `inert`, `visibility: hidden`, `display: none`, disabled, inside a disabled fieldset or out of the tab order \u2014 and the focus is checked after it is asked for, so a refused request no longer drops the focus onto the page body. The new `nextFocusStop` export names that control for a consumer, and `focusNextStop` places the focus the same way and answers with where it landed. A bar that still holds chips keeps the ring, as before.', ['Filter bar']],
      ['changed', 'An underline tab takes its padding from the spacing scale and its height from the tap floor: `--space-3`, and `min-height: var(--tap-min)`. The off-scale 13px it padded with left the drawn height to the font \u2014 44px with the webfont loaded and 41px without \u2014 so the 44px target it claimed depended on a font arriving. It draws 44 either way now.', ['Segmented']],
    ],
  },
  {
    v: '0.86.0', date: '2026-10-05',
    changes: [
      ['added', 'React AccentPicker provides the four existing accent swatches as a controlled group. The host applies and saves the selected accent. Part of #429.'],
      ['fixed', 'The selected accent swatch says so again: it carries a tick inside the circle, the same mark a checked box takes, in the kit’s ink for a saturated fill. Nothing said which accent was on before, because the selection ring was declared in the swatch’s own gradient and a gradient is not a colour. The tick also holds while the swatch has keyboard focus, where the focus ring used to replace the only signal there was. Focus stays the kit ring and is now the one accent edge a swatch draws: a selected swatch’s shadow is an unselected one’s. The tick reads 6.63:1 or better on every swatch in both themes. Vanilla and React share the fix.', ['AccentPicker']],
      ['added', '`accentSwatchStyle(accent)` returns the custom properties one swatch button carries: `--swatch`, the gradient its circle wears. Both pickers read it, so a page building its own swatch strip paints the same thing, and the kit’s stylesheet draws the selected swatch’s tick, so the strip needs no selection paint of its own.'],
      ['changed', 'The published type of `ACCENTS` narrows from `string[]` to a readonly tuple, so React can derive its `Accent` union from it. TypeScript consumers assigning it to a mutable `string[]` need a copy.'],
    ],
  },
  {
    v: '0.85.1', date: '2026-10-04',
    changes: [
      ['changed', 'The packaged manifest\u2019s `test` script now ends a run with its ten slowest tests and files, and says which of them are over the stated budget. That report never fails a run. It is for whoever contributes to the kit; nothing the kit ships behaves differently. See #560.'],
    ],
  },
  {
    v: '0.85.0', date: '2026-10-04',
    changes: [
      ['fixed', 'A dropdown the keyboard opens puts focus inside itself for a reader who asked for reduced motion. The panel opened and focus stayed on the trigger: under the reduced-motion net an element naming no transition property of its own still transitions the inherited visibility, so everything inside the panel was still hidden in the frame the dropdown focused into it, and focus() on a hidden element does nothing. An open panel now carries no transition inside it at all. The search field, the topbar account menu and the version switcher were the three affected. Fixes #519.', ['Dropdown', 'Topbar']],
      ['fixed', 'The account menu\u2019s keyboard-focused row draws the whole focus ring. The panel clipped at its own edge and padded by nothing, so a three-pixel ring had one pixel to draw in and arrived as two accent bars above and below the row. The panel clips nothing now. Its rows keep the geometry they had \u2014 nothing moves, and no colour or token changes \u2014 so the ring crosses the panel\u2019s edge, standing two pixels outside its border, and a hovered last row\u2019s square fill reaches past the panel\u2019s rounded bottom corners with it. See #519.', ['Topbar']],
    ],
  },
  {
    v: '0.84.0', date: '2026-10-04',
    changes: [
      ['added', 'Stat band figures take a `caption` for context that is not a change, such as what a rate is a share of. It takes the one row under the value, with no arrow and no colour, and leads that row when the figure also has a change, so the row reads what the value is, how it moved and what it moved against. Give a figure a caption only when it adds a unit, a period or a limit the value and its label cannot carry: a rate could be of income or of orders, so it says which, while `Gross margin 36.1%` already names its own denominator and takes none. Keep it to a short phrase. Vanilla and React. Resolves #497.', ['StatBand']],
      ['breaking', 'A stat figure with nothing to compare now shows its value alone, and keeps only the caption you gave it. The row that read `No earlier figure` is gone, and with it `delta.none`, which worded it: beside figures that do carry a change, that sentence is noise. Pass a `caption` if a figure needs words under its value. Table deltas are unaffected \u2014 `deltaValue()` still writes its `missing` text.', ['StatBand']],
      ['changed', 'A change now keeps its arrow and its number on one line. A caption or a `delta.basis` wider than the figure is clipped with an ellipsis there instead of wrapping, and the whole string stays in the markup for a screen reader and for a copy; a caption standing alone keeps wrapping and loses nothing. Before this a long basis could wrap, leaving an arrow at the end of one line and its number at the start of the next. Where a tile cannot show a comparison whole, React `delta.tooltip` carries it to hover, keyboard focus and touch.', ['StatBand']],
      ['changed', 'A band\u2019s own caption is set at 13px rather than 11px, on the kit\u2019s caption rank. The statement that governs the whole row is no longer smaller than one inside a single figure. Existing bands with a `basis` will show a slightly larger caption.', ['StatBand']],
    ],
  },
  {
    v: '0.83.0', date: '2026-10-04',
    changes: [
      ['changed', 'Every card with a description now has 8px between its title and that line, not 5px. The old value was off the kit\u2019s spacing scale and tight enough that the description read as part of the heading; 8px is the step the page header already uses for the same pair. This moves one line in every card that has a description. Part of #499.', ['Card']],
      ['added', 'A table marked `ui-table--stack` lays each row out as a block below the one-column step: the identity and the short cells on the first line, the cell marked `ui-table__long` on a line under them, and the header row clipped rather than removed, so a cell still reads with its column name. A log or a queue whose last column is a paragraph now fits a phone without scrolling sideways. A stacked cell is as tall as its own text, so the row height `ui-table--compact` sets for a one-line cell no longer caps the paragraph. With the header clipped, a short value carries its own unit: the pinned story counts lots in the cell and expands the basis point in the caption above the table. A stacked table has to name the table, row group, row, column header and cell roles in its own markup, because a stylesheet cannot write a role; in Chromium only the body\u2019s row group is actually lost, and the other four are asked for because WebKit and Gecko were not measured. React is not served yet: `DataTable` builds its own class list, takes no `className` and puts its sort control in the header cell, so reaching the modifier from React means hand-writing the table. Resolves #499.', ['Table']],
    ],
  },
  {
    v: '0.82.0', date: '2026-10-04',
    changes: [
      ['added', 'A component-choice guideline: group one category at a time. Views, filters, sorting and actions each take their own group and style; a bar that mixes them hides which control re-draws every row and which only narrows them. See #508.'],
    ],
  },
  {
    v: '0.81.0', date: '2026-10-04',
    changes: [
      ['breaking', '`accountShell()` is removed, with the Showcases/Account preset screen that drew it. It laid account settings out as a full-width page in the shell, which is the shape the new guideline rejects. Call `appShell()` instead: pass your own `nav` and `crumbs` \u2014 `[{ label: cap }, { label: crumb }]` is the trail the preset built \u2014 and a `topbar` bag if you want the band, with `versions`, `showSwitch` and `wireTopbar()` as before. `ACCOUNT_NAV` is still exported and is still the account menu\u2019s fallback nav, and the menu still reads the old `[id, icon, label, href?, target?]` tuples. Components/Topbar draws the band over a shell. Part of #509.', ['Shell']],
      ['fixed', 'Below 720px the topbar\u2019s version menu opens leftwards from its switcher, as the account menu beside it always has. It was anchored by its left edge, and a closed menu is still laid out \u2014 so on a phone it reached well past the right of the page and scrolled it sideways with nothing on screen to explain it. Measured on a 320px viewport: the page’s scroll width was 527px and is 367px. The band\u2019s own controls still need more room than a 320px page gives; that is #558. See #509.', ['Topbar']],
      ['fixed', 'Below 560px the topbar\u2019s controls sit one spacing step apart, so the account avatar is whole on a 390px page. It stood 7px past the right edge and the page scrolled sideways to reach it \u2014 and the avatar is the only way into the account area on that screen. The band now needs 352px of the 362px a 390px page gives it, and that page does not scroll sideways at all. A 320px page still asks more of these controls than it has, which stays #558. See #509.', ['Topbar']],
      ['fixed', 'A bare link in a table cell now gives a pointer the 24px target floor, through a layer that changes no layout. It was as tall as its line box \u2014 21px in a dense table \u2014 and growing the link\u2019s own box would have grown every dense row holding one. See #509.', ['Table']],
      ['added', 'Guidelines / Account and settings says where account and personal settings belong: in one modal over the product, its navigation beside the pane \u2014 above it on a phone \u2014 rather than in a full-width sheet with columns. Five rules cover the modal, the navigation inside it, what the account menu holds, changing a single field in the row that names it, and naming a pane\u2019s action after the change it makes. The page records what the kit cannot draw: it has no modal that takes a navigation pane or a width. Resolves #509.', ['Shell']],
    ],
  },
  {
    v: '0.80.0', date: '2026-10-04',
    changes: [
      ['added', 'The drawer guideline now explains when a drawer fits and when a page does, with a rendered pair that edits one member\u2019s access on a page and in a drawer. A drawer holds one short change: a quick edit, a new key, a filter, a peek at a row\u2019s detail. A long form, several steps, a view with its own address and Back, or work across more than one group belongs on a page, though a drawer may still show groups a reader only reads. Resolves #492.', ['Drawer']],
      ['changed', 'The component-choice guideline sends a long form to a page rather than a drawer, which is what the drawer guideline says. A short form still takes a content-sized modal or a drawer. See #492.'],
    ],
  },
  {
    v: '0.79.0', date: '2026-10-04',
    changes: [
      ['added', 'React DatePicker picks one month, a range of months, one date, or a range of dates, from the dropdown\u2019s own trigger and panel. The grain and the span are separate questions, so a day range takes the same two presses the month range does and carries the same bounds, blocked periods and shortcuts. It takes min and max bounds, blocked periods, and consumer presets in range mode. Every signal in the panel reads without a key beside it, and nothing is drawn under the grid: the twelve month names are drawn at one length, the period you are in now wears a ring and says \u201cthis month\u201d or \u201ctoday\u201d in its own name, and a blocked cell\u2019s label is struck through. The trigger shows the value and no field name in front of it; ariaLabel names the control where the screen around it does not. Bounds and blocked periods written in the other grain are converted rather than dropped, and a preset is clamped to the bounds or switched off. The grid has one tab stop: arrows and the Page keys move it and turn the page, and Home and End go to the ends of the row without leaving the month. Every cell says whether it is the pick. A blocked cell goes bare whatever else it is, so a period the host blocks never wears the accent fill or the range tint under disabled ink. A cell under the pointer takes the kit\u2019s neutral row hover, so the accent stays on the pick and the span; a cell that cannot be pressed and the pick itself draw no edge at all. A blocked period between the two ends of a range stays in the value the host is handed and says so in its name; only its tint is withheld. Below 560px the panel is a bottom drawer, with the kit\u2019s scrim, close control and focus trap, and the grid, the two page steps and the shortcuts all reach the 44px tap floor; pass sheet to force the drawer at any width. The shortcut row scrolls across there, and when the bounds switch every shortcut off it is the row itself the keyboard reaches: it answers with the kit\u2019s band drawn inward, not the browser\u2019s outline. See #531. Part of #429; resolves #506.', ['DatePicker']],
    ],
  },
  {
    v: '0.78.0', date: '2026-10-04',
    changes: [
      ['added', 'React FileDrop is the compact drop: at rest one row with the Upload button and the accepted types beside it, and a drop target painted only while a file is over the region it covers. Your application owns the upload and supplies the file it is holding; a file given with no status is uploading, so the kit never reports a success you have not claimed. A file in hand reads as a stack rather than a line: the name on top with the actions at its end, the size — or the failure message — under it, and the progress track the full width below. No tier takes a second line; the name truncates its stem and keeps its extension, and nothing is hidden or moved at any width. Where you give a progress value the track is the status, so the row spends no word on it and the word travels as the track’s accessible name. Closes #507.'],
      ['added', 'Guidelines / File drop sets seven rules for receiving a file: spend one row at rest, paint the target only while a file is over it, keep the file in the row it arrived in, fail in place, offer a button rather than only a drag, state the limits once, and choose between a row, a region and a dialog. Closes #507.'],
    ],
  },
  {
    v: '0.77.0', date: '2026-10-04',
    changes: [
      ['fixed', 'Every box the kit scrolls now answers the keyboard with a focus indicator of the kit\u2019s own instead of the browser\u2019s outline. A card around a table, a scrolling table wrapper, a dropdown\u2019s search list, a drawer\u2019s body, a confirm\u2019s consequence, the command palette\u2019s list and the React modal\u2019s body took that outline \u2014 black in both themes and blind to the accent \u2014 because a browser makes an overflowing box a keyboard stop with no `tabindex` and no author rule. The underline tab strip and the application rail stay as they are, and now say why: each holds its own tabbable rows, so the browser gives the scrolling box no stop of its own. Nothing is drawn differently until a box takes focus. Closes #531.', ['Card', 'Table', 'Dropdown', 'Drawer', 'Confirm', 'CommandPalette', 'Modal', 'Shell']],
      ['added', '`--ring-scroll` is what a scroll region inside a surface draws: the shared ring\u2019s own 1px gap and 2px band, drawn inward, without the halo. `--ring` is built for a 32px control, where that halo is a glint; around a 400px scroll region it spreads 14px past the band and lights the surface rather than the box that scrolls. Take it with `--ring-scroll-offset`, which is what draws it inward \u2014 the band paints outside the box without it. Tune it where you tune `--ring`: it is the same width, ink and gap width. A box that is itself the outermost surface, such as a floating panel, keeps `--ring`. See #531.'],
      ['changed', 'A confirm\u2019s consequence carries `--space-1` of padding, so its focus band clears the glyphs the way a scrolling table\u2019s does. The text moves 4px; nothing else does.', ['Confirm']],
      ['changed', 'A scrolling table wrapper draws the inward band instead of the full ring, with the six scroll regions beside it. It is a scroll region inside a card like the rest, and was the one left spending a halo across the card around it.', ['Table']],
    ],
  },
  {
    v: '0.76.1', date: '2026-10-04',
    changes: [
      ['fixed', 'In the dark theme a disabled field and a disabled button draw a fainter edge than a live one, so the box reports the state and not only the words. `--disabled-border` resolved to the same hairline as `--field-edge` and `--control-edge`, leaving an unavailable field identical to an available one; it now drops a rung, to `--surface-3`. Light already drew the two states apart and is unchanged. If your CSS reads `--disabled-border`, expect the new value in dark. Fixes #564.', ['Inputs', 'Button']],
      ['fixed', 'A disabled select is no longer faded by the browser on top of the kit\'s own disabled paint. Chromium applies `select:disabled { opacity: 0.7 }`, which took the edge and the words down together — 1.11:1 edge and 3.78:1 words in dark, 3.15:1 words in light — so the kit now resets `opacity` on a disabled field and a select reads what the text field beside it reads: 1.16:1 edge and 6.24:1 words in dark, 1.24:1 and 6.11:1 in light. If your CSS fades a disabled select deliberately, declare that fade yourself.', ['Inputs', 'Pagination']],
    ],
  },
  {
    v: '0.76.0', date: '2026-10-04',
    changes: [
      ['added', 'Table footers are a supported surface: totals open with the strong rule, each footer label sits against the figure it names, and a label marked strong carries the weight across the whole row. Footer labels take the body cell padding in every density. If your CSS left-aligned tfoot labels itself, that override is no longer needed. See #385.', ['Table']],
      ['fixed', 'A final body row keeps its separator when a footer follows it; previously the last row of every row group lost its rule. Numeric table headers hold one line, so a two-word header such as Amount (EUR) no longer wraps beside a wide identity column.', ['Table']],
      ['fixed', 'The theme toggle shows the kit focus ring on keyboard focus instead of the browser\u2019s own outline, in the vanilla topbar, React ThemeToggle and the React shell alike. See #385.', ['ThemeToggle']],
      ['added', 'A document review showcase walks one invoice through review, confirmation and the recorded result, and shows the preview loading, unavailable and refused-approval states. The review step leads with the extracted fields, in the wider column, and keeps the document a quieter preview beside them. See #385.'],
      ['added', 'Density and accents gains a rule: emphasis follows consequence. Where a source sits beside the values a screen will save, the saved values take the leading position, the wider column, the heavier weight and whatever accent the pair carries, and a quieter block is made smaller, later or uncoloured rather than faded. The accent goes on the pane\u2019s own name as ink, never as a border around it. See #385.'],
      ['added', 'React Card merges a caller `className` with the kit class instead of ignoring it, so a page can mark one card without hand-writing `ui-card` beside its own. Part of #385.', ['Card']],
      ['changed', 'The packaged README is about half its old length and reads as plain English. It keeps what a consumer needs — what the kit is, install, the entry points, a vanilla and a React example, the fonts, theme and accent, and where the guidelines live — and sends the rest to the docs pages that already held it. Nothing about the package itself changed. See #385.'],
    ],
  },
  {
    v: '0.75.2', date: '2026-10-02',
    changes: [
      ['fixed', 'A pager’s page-size control keeps its compact width, padding, type size, radius and chevron offset in a React app. `apliteni-ui/react/css` carried a copy of the kit’s form-control CSS, and in a document that loads `apliteni-ui/css` first that copy landed later and won, leaving the control a full-size form field in a row of small buttons. Fixes #551.', ['Pagination']],
      ['changed', '`apliteni-ui/react/css` no longer repeats the kit’s form-control CSS. Import both stylesheets, kit first, as the README has always shown: the React one adds what React’s own components need and cannot stand in for the kit’s. The tooltip panel, the reduced-motion net and the tap-target net still travel with it, because a second copy of each decides nothing the kit had already decided.'],
    ],
  },
  {
    v: '0.75.1', date: '2026-10-02',
    changes: [
      ['fixed', 'A disabled select draws one chevron again, on its right edge, in both themes. The disabled paint was written as the `background` shorthand, which also reset the `background-image`, `-repeat` and `-position` the select draws that chevron with: in light it tiled across the whole field, and in dark it disappeared. The pager’s size control, off while a page loads, showed both. See #511.', ['Inputs']],
    ],
  },
  {
    v: '0.75.0', date: '2026-10-02',
    changes: [
      ['fixed', 'An inline `.ui-code` chip now paints whichever reading surface its container is not on, so an identifier keeps its chip inside a card, a panel, a drawer, a toast, a table cell and a callout. It painted `--surface`, which is the card, so in all of those it had no chip at all in either theme. Nothing about it changes on the page, and it takes no border and no hairline. Fixes #537.', ['Typography']],
      ['added', '`--code-bg` names the reading surface an inline code chip paints. A consumer painting a reading surface of its own hands it the other one; `--table-code-bg` and `--wash-code-bg` are the pairs for a table and for a translucent wash, which need one because they swap sides between the themes. See #537.'],
    ],
  },
  {
    v: '0.74.0', date: '2026-10-02',
    changes: [
      ['changed', 'The status-label guideline no longer asks a status badge for a glyph or a dot: its word and its tone fill are enough. Callouts and toasts keep their glyph. Part of #453.'],
      ['changed', 'The Accessibility minimums page now draws the focus ring, the disabled pair, the status badge and the measurable ground as do/don\u2019t specimens instead of describing them, and its prose is a line or two per point. Guideline pages are written that way from now on: show the rule, say the least you can, and keep measurements in the specification. Every rule the Text length page states now gives its reason too. Part of #453.'],
      ['fixed', 'A focus ring drawn inside a Storybook specimen stage reads its gap from that stage instead of the page behind it, so the documented ring is the one the kit paints. Specimen stages are documentation, not shipped CSS; nothing a consumer renders changes. Part of #453.'],
    ],
  },
  {
    v: '0.73.0', date: '2026-10-02',
    changes: [
      ['fixed', 'Snippet copy controls and keyboard-focused code use the shared focus ring in vanilla and React, including the reveal variant.'],
      ['added', 'React Snippet accepts highlighted token children and can omit its copy button with copy={false}. Copying still uses the original code string. The new codeTokens(raw, lang) helper returns the same tokens the vanilla highlighters use, so displayed tokens and copied text come from one source. Part of #429.'],
      ['added', 'Syntax highlighting covers JSON and TypeScript as well as shell. hlCode(raw, lang) returns the HTML and codeLanguages lists what lang accepts; hlShell is unchanged. Keys, strings and scalars take different token colours, and the snippet stories show one specimen per language.', ['Snippet']],
      ['changed', 'The Snippet copy button is icon-only. copyLabel is now its accessible name and its tooltip rather than visible text, so pass something that names what is copied — it defaults to \u201cCopy code\u201d. Confirming a copy swaps the glyph inside the same 24px box and announces the word through a live region beside the button, so the bar no longer jumps and the confirmation reaches a screen reader. A vanilla button restored after copying keeps its glyph, which the old restore dropped.', ['Snippet']],
    ],
  },
  {
    v: '0.72.0', date: '2026-10-02',
    changes: [
      ['added', 'Below the phone step a coarse pointer gets a transparent 44px tap zone outside each small control, so a finger reaches the floor and no control is drawn any bigger. `--tap-min` names the floor. Closes #488.', ['Button', 'Segmented', 'Tabs', 'Dropdown', 'Pagination']],
      ['changed', 'Below the phone step, to a coarse pointer, the kit\u2019s rows of small controls open to `--tap-gap` (20px) so two zones fit between their drawn edges \u2014 the filter row, a table\u2019s row actions, the confirm, drawer, toolbar, empty-state and success action rows, a segmented strip, a pager, a tabs strip and the footer\u2019s social marks. A row that is already full opens downward only, because widening it across would make the controls narrower. The controls keep their drawn size; the space between them grows a few pixels on a phone.', ['Segmented', 'Tabs', 'Pagination', 'Table', 'Toast', 'Confirm', 'Drawer']],
      ['added', 'A zone grows only where a container has opened the room for it: `--tap-clear-x` and `--tap-clear-y` default to zero, and a container that opens declares what it gives. A row that cannot open \u2014 a chip whose value and remove mark share an edge, a dense table\u2019s rows \u2014 declares its real clearance instead.'],
      ['added', '`--tap-min` (44px) is the target the zone reaches for and `--tap-aa` (24px) the WCAG 2.5.8 target the kit holds at every width. The two layers the kit already drew are floored at the second, so a clamp can only ever grow them.'],
      ['added', 'Two Accessibility minimums rules: the tap zone, and the space two neighbouring small controls need before either can reach the floor.'],
    ],
  },
  {
    v: '0.71.0', date: '2026-10-02',
    changes: [
      ['breaking', 'In the light theme a card, the shell\'s rail and every floating surface no longer draw the neutral hairline. Each casts a soft, diffuse drop instead — `--elev-rest`, `--elev-rail` and a widened `--elev-drop`. Dark is unchanged. A consumer whose light-theme screens relied on the card or rail edge sees a different kit. Closes #490.', ['Card', 'Shell', 'Dropdown', 'Drawer', 'Modal', 'Toast']],
      ['added', 'Four level tokens name which edge each level draws — `--card-edge`, `--rail-edge`, `--float-edge`, `--float-edge-inner` — so a sheet never has to ask which theme it is in. Light resolves all four to `transparent`.'],
      ['changed', 'A line that divides two regions of one surface stays a line in both themes: a card\'s rows, a table\'s rules, the rail\'s head band, the topbar. Fields keep their edge, and a tinted card keeps its own coloured one.'],
      ['fixed', 'The signed-out auth card, the success panel and the feedback composer paint the floating step but never took the floating treatment, so they were the only flat surfaces left on it. All three now carry the two-step edge in dark and the drop in light, like every other floating surface.', ['Shell', 'Success', 'Feedback']],
    ],
  },
  {
    v: '0.70.0', date: '2026-10-02',
    changes: [
      ['fixed', "Keyboard focus draws the kit's ring on the controls that showed the browser's own outline instead: both brand lockups, the theme toggle, the deck and version switchers and the version menu's rows, the account avatar and its menu rows, snippet copy, footer links and social marks, the interactive card, a toast's action and close, the feedback composer's buttons, and the React table's row-selection checkbox. The version menu's rows are reached with the arrow keys rather than Tab, which is why they were missed until last. Each one keeps a transparent outline, so forced-colours mode still shows a system ring. If your own CSS sets focus on any of these, check that it still outranks the kit's rule. Resolves #482.", ['Topbar', 'Footer', 'Snippet', 'Callout', 'Card', 'Table', 'Feedback']],
      ['fixed', 'A dropdown panel that scrolls now draws the ring when it takes keyboard focus. A browser makes a scroll container a focus stop of its own, so the panel showed the browser\u2019s outline \u2014 black in light mode. The focus rule repeats the panel\u2019s edge and drop beside the ring, because a box-shadow list replaces the whole list; a consumer who overrode the panel\u2019s box-shadow should do the same. Other scrolling boxes in the kit still have no ring and are listed on #531.', ['Dropdown']],
    ],
  },
  {
    v: '0.69.0', date: '2026-10-02',
    changes: [
      ['added', 'React SearchField renders the kit\u2019s search input group for a toolbar: a search glyph, a native search input and an accessible name instead of a visible label, so the row keeps the height of the unlabelled controls beside it. It forwards its ref and the native input props and adds no CSS of its own. There is no clear button, the field the kit already draws. See #517.'],
      ['changed', 'The Empty states showcase draws its filtered list\u2019s search box with the kit\u2019s standalone search field, the part React\u2019s SearchField renders, so the box has a name and the search glyph. A new showcase toolbar puts search, then filters, then the view switch in one row. See #517.'],
      ['changed', 'A toolbar\u2019s text field takes the whole line at 560px and below, instead of holding its 6rem basis while narrow controls share the line and cut its placeholder off. Wider rows are unchanged. See #517.'],
    ],
  },
  {
    v: '0.68.0', date: '2026-10-02',
    changes: [
      ['changed', 'A FilterBar chip shows the chosen value by itself instead of printing the field\u2019s name beside it, so a bar of chips reads as the values in force. A chip with nothing chosen shows the field it filters, in placeholder ink, and is named \u201cSector: any\u201d; a chip with a value is named \u201cSector: Technology\u201d. Beside a value the field is no longer drawn: it reaches a reader through that name and the chip\u2019s legend. Keep a filter\u2019s value display text \u2014 it is now the whole visible chip. Vanilla and React. Resolves #535.', ['FilterBar']],
      ['added', 'filterChipText, filterChipName and filterChipUnset are exported from the entry: the one place that decides what a chip prints, what it is called and whether it counts as unset. Pass a filter; take the line, the name or the state. Part of #535.', ['FilterBar']],
    ],
  },
  {
    v: '0.67.0', date: '2026-10-02',
    changes: [
      ['fixed', 'A filter bar no longer widens the page on a phone. Each chip’s dropdown panel now takes the width of the chip it drops from instead of a 240px minimum, so it stays inside the row at any viewport; a filter whose options are longer than its chip wraps them over more rows, breaking mid-token when a value has no break opportunity in it, such as a campaign key or a URL. Vanilla and React share the rule. Resolves #467.', ['FilterBar']],
    ],
  },
  {
    v: '0.66.0', date: '2026-10-02',
    changes: [
      ['fixed', 'A link inside a table cell shows the kit focus ring on keyboard focus instead of the browser’s own outline. A plain cell link is an inline-block box at the kit corner, so a title-cell link that wraps paints one ring rather than one per line, and the struck name of a revoked row still reaches a link inside it, hovered or not. An anchor the kit already styles — a button, an identity, a dropdown row, a nav item or a crumb composed into a cell — keeps its own box and corner. The rules are in the shared stylesheet, so the React `DataTable` takes them with the vanilla table; the React DataTable and Loading stories now carry a cell link that shows it. Resolves #510.', ['Table']],
    ],
  },
  {
    v: '0.65.0', date: '2026-10-01',
    changes: [
      ['added', 'React Success, SuccessPanel and SuccessCheck provide the confirmation layouts and the check mark. Page confirmations accept React actions and a cancelable countdown callback; the caller owns navigation. Part of #429.'],
      ['changed', 'Success confirmations now sit on a plain elevated card. The blurred aurora blobs and the ambient green glow behind them are gone, and with them the `backdrop` option — vanilla callers passing it are unaffected, since the value is now ignored. This is in the shared stylesheet, so it reaches vanilla and React alike.', ['Success']],
      ['changed', 'Success confirmations carry one title and at most one short line. The `eyebrow` option is gone from `success()` and the `eyebrow` prop from React `Success`; vanilla callers passing it are unaffected, since the key is now ignored, and React `Success` is unreleased. Put the outcome in the title rather than in a label above it. Part of #429.', ['Success']],
      ['changed', 'The check mark is now an unmodified Lucide path in the success colour, with no filled disc or burst ring behind it. `check: \'line\'` (the default) is the bare check; `check: \'circled\'` is the smaller circled mark, at 20px, which is what Guidelines / Iconography asks a reported state to use. `success()`, `successPanel()` and both React components take `check`; `successCheck()` takes the same choice as its first argument. The circled mark is 20px wherever it is drawn, the inline panel included, while the line mark keeps the size of the layout it lands in.', ['Success']],
    ],
  },
  {
    v: '0.64.0', date: '2026-10-01',
    changes: [
      ['added', 'React Button accepts href for links and leading for caller-supplied artwork before the label. Disabled and busy links block activation while retaining the existing button styles. Part of #429.', ['Button']],
      ['changed', 'React Button now merges a caller `className` with the kit classes instead of replacing them. Its own `aria-disabled`, `aria-busy` and `data-btn-*` attributes win over spread props, so a busy or disabled control cannot be made to read as idle.', ['Button']],
    ],
  },
  {
    v: '0.63.0', date: '2026-10-01',
    changes: [
      ['added', 'React Checkbox supports checkboxes and grouped radios, and Switch renders a native checkbox with the existing switch track. Both accept native input props and refs, including controlled state and disabled inputs. Switch takes className on its visible label and names an empty label "Toggle". Part of #429.'],
      ['fixed', 'A disabled checkbox or radio now paints as unavailable instead of rendering identically to a live one, and hovering it no longer lights its border with the accent. The vanilla checkbox() factory takes disabled. Part of #429.'],
    ],
  },
  {
    v: '0.62.0', date: '2026-10-01',
    changes: [
      ['added', 'React SidebarNav supports sections, one level of nested disclosure, counts, disabled and danger rows, collapsed presentation, artwork and footer slots, and router links. AppShell uses it in the desktop rail and More drawer with the existing sidebar styling, and a page under a back link keeps its section active in both navs. Part of #429.'],
      ['changed', 'The rail\u2019s collapse control draws Lucide panel-left-close while the rail is open and panel-left-open while it is folded, so the mark says what the press will do; the seam no longer travels. A folded rail marks the current row with one plate on the glyph column, in place of the accent bar and the hairline that a rail one glyph wide cut off. An open rail keeps the accent bar on its own: the current row\u2019s glyph and its counter take body ink. Vanilla and React share all three. Part of #429.', ['AppShell', 'SidebarNav']],
    ],
  },
  {
    v: '0.61.2', date: '2026-10-01',
    changes: [
      ['changed', 'Nothing the kit renders changes. The application rail’s step off the page — 1.186:1 in dark, 1.110:1 in light, the same under all four accents — is now held to those measured numbers instead of the loose floor that let the barely-visible 0.53.3 rail through. The only published byte is a comment in `layout.css` citing a line that moved. See #454.', ['Shell']],
    ],
  },
  {
    v: '0.61.1', date: '2026-09-30',
    changes: [
      ['fixed', 'Iconography guidance allows the shell’s theme toggle, sidebar toggle and collapsed-rail links to drop their visible labels. Resolves #460.'],
    ],
  },
  {
    v: '0.61.0', date: '2026-09-30',
    changes: [
      ['added', 'React TextField supports password and search, takes a decorative glyph by name in `icon`, and forwards its ref to the input. Field exposes the existing label, hint and error frame for composed controls. Part of #429.'],
      ['fixed', 'A search field with a value no longer shows the browser’s own clear button next to the kit glyph. This is in the shared stylesheet, so it reaches vanilla too; no existing vanilla surface pairs `.ui-input` with `type="search"`, so nothing there changes.', ['Input']],
    ],
  },
  {
    v: '0.60.0', date: '2026-09-29',
    changes: [
      ['added', 'React Pill and StatusDot use the existing metadata pill and live dot styling. Dots are decorative by default and accept accessible labels. Part of #429.'],
    ],
  },
  {
    v: '0.59.0', date: '2026-09-29',
    changes: [
      ['added', 'The main entry now ships TypeScript declarations and shared numeric and delta formatting helpers. Existing vanilla factories remain available. Part of #429.'],
      ['changed', 'React FilterBar now uses React Dropdown and table values render native JSX while retaining their classes and controlled behavior.', ['FilterBar', 'Table']],
    ],
  },
  {
    v: '0.58.2', date: '2026-09-29',
    changes: [
      ['fixed', 'Dropdown state and neutral badges use soft fills with similar visibility in both themes and match the standard badge size, without outlines. Selected titles use body ink, leaving the checkmark to indicate selection; non-status badges such as Beta use neutral ink. Vanilla and React share the styling. Resolves #445.'],
    ],
  },
  {
    v: '0.58.1', date: '2026-09-29',
    changes: [
      ['fixed', 'React KeyValueList uses its container’s spacing in modals and other layouts. Lists inside drawers keep their existing spacing. If your custom CSS targets ui-drawer__rows on React KeyValueList, change that selector to ui-kv; vanilla drawer lists still use ui-drawer__rows. See #449.'],
    ],
  },
  {
    v: '0.58.0', date: '2026-09-29',
    changes: [
      ['fixed', 'Segmented controls accept full accessible labels, wrap long pill strips, and keep their content width in grid layouts. Spacing follows the token scale and control transitions use 150ms; underline tabs continue to scroll. See #392 and #435.'],
      ['added', 'React tables offer column navigation when they overflow, and tables inside cards share the card surface.'],
      ['fixed', 'Dense tables inside a card scroll wrapper align their first column with the card title. Zero deltas with currency or other unit suffixes stay neutral.'],
      ['fixed', 'React StatBand accepts a tooltip on each delta and can reference a shared comparison description through basisId.'],
      ['added', 'A period-selection showcase with six months, loading states, labelled status marks, and signed cashflow comparisons.'],
    ],
  },
  {
    v: '0.57.0', date: '2026-09-29',
    changes: [
      ['added', "React Tooltip adds short explanations on hover, keyboard focus, or touch, using the existing tooltip styling. Resolves #398."],
    ],
  },
  {
    v: '0.56.1', date: '2026-09-29',
    changes: [
      ['fixed', 'React fields retain their hint beside validation errors. Buttons accept a completionMessage override so a failed send does not announce completion. See #388.'],
      ['fixed', 'React toast stacks publish their occupied height so floating feedback controls can stay above every notice. Modal titles are headings.'],
      ['changed', 'The feedback showcase uses the shared field surface and a neutral callout for failed sends.'],
    ],
  },
  {
    v: '0.56.0', date: '2026-09-29',
    changes: [
      ['added', 'React Timeline now supports person, rule, and reversal kinds, plus relative timestamps for the newest event. Only the newest marker is filled, while older reversals keep danger ink; new events use kit motion and respect reduced-motion settings. Resolves #425.'],
      ['fixed', 'Timeline examples now use the shared card reading surface instead of the grey canvas. The privileged example reverses its batch directly with Undo.'],
    ],
  },
  {
    v: '0.55.0', date: '2026-09-29',
    changes: [
      ['changed', 'Modal now uses a borderless dialog with a deeper backdrop, a compact header, and a scrolling body so the title and actions stay reachable on short screens. Modal and Drawer actions share the panel surface without a divider. Resolves #448.'],
      ['changed', 'Component guidance allows content-sized modals for short forms and drawers for long forms.'],
    ],
  },
  {
    v: '0.54.0', date: '2026-09-29',
    changes: [
      ['changed', "The light theme re-picks its surface colours: the card is now white (`--surface` #ffffff), the page is lighter and less blue (`--bg` #f2f3f6), the sunken step lifts off the border (`--surface-2` #e9ecf3) and the quiet fill takes the page's old colour (`--surface-3` #eef0f5). A card reads 1.11:1 against the page where it read 1.083:1, and every light ink gained contrast. A light floating panel is no longer the only white surface: a card shares it, and the panel is separated by its two-step edge and its drop, which now measure 1.52 and 1.44. Dark is unchanged. Consumers who hard-coded any of the four light values should read them from the tokens instead. See #455."],
      ['changed', 'Text controls, neutral badges, code blocks and navigation use reading surfaces in both themes instead of grey fills. Inputs are drawn by their edges; disabled labels keep their disabled ink. The Soon badge uses accent ink on the card surface. See #455.'],
      ['changed', "`.ui-card` pads `var(--space-6)` on every side, where it padded `var(--space-6) 26px`, and `.ui-card--pad-sm` pads `var(--space-5) var(--space-6)`. A padding modifier now moves the vertical rhythm only, so cards of different padding line their text up in one column. Card content shifts 2px, and a stat tile's shifts 4px."],
      ['changed', "A tinted card stays above the page. `--card-tint` sets the strength per theme — 9% in dark, 5% in light, where the shared 9% put a light `.ui-card--accent` 1.043:1 below the page. `.ui-card--live` takes a green hairline, where it kept the neutral one."],
      ['changed', "A link inside `.ui-table` takes the row's ink and underlines on hover, instead of the accent. `.ui-btn` and `.ui-identity` inside a table are unaffected. A ledger whose identifier column is a link no longer reads as a column of accent-coloured values."],
      ['fixed', "`.ui-seg` no longer stretches inside a flex or grid parent; `--block` and `--underline` still take the full width. A `dense` or `zebra` table inside a card starts its first column on the card's own text edge."],
    ],
  },
  {
    v: '0.53.4', date: '2026-09-29',
    changes: [
      ['fixed', 'Dense table headers align with their column values. Compact tables also keep the final numeric header aligned with its values. Resolves #452.'],
    ],
  },
  {
    v: '0.53.3', date: '2026-09-28',
    changes: [
      ['fixed', 'Toasts use a compact neutral card with an unfilled tone icon in vanilla and React. Existing actions, dismissal and timers are unchanged. Resolves #426.'],
    ],
  },
  {
    v: '0.53.2', date: '2026-09-28',
    changes: [
      ['added', 'Empty-state guidelines explain how to name missing content and offer an action using the kit. See #430.'],
    ],
  },
  {
    v: '0.53.1', date: '2026-09-28',
    changes: [
      ['added', 'Density and accent guidelines now show paired examples of narrow stat bands, payout previews and primary actions. See #400.'],
    ],
  },
  {
    v: '0.53.0', date: '2026-09-28',
    changes: [
      ['deprecated', 'Vanilla HTML factories, initializers, and the vanilla overlay are scheduled for removal in the next release (#429); this release changes no runtime behavior. React and shared logic, all CSS and tokens, inline strings, motion helpers, guidelines, esc, icon and its name tables, sun, moon, prism, seedling, brand, and illo stay supported.'],
    ],
  },
  {
    v: '0.52.0', date: '2026-09-27',
    changes: [
      ['fixed', 'Theme toggle icons use the control text color for clearer contrast in React and vanilla.'],
      ['added', 'React ThemeToggle cycles through dark, light and auto, saves the choice, and follows the operating system in auto mode. Resolves #395.'],
    ],
  },
  {
    v: '0.51.0', date: '2026-09-27',
    changes: [
      ['added', 'React now includes EmptyState with the vanilla layout, four text presets, and illustration and action slots. Resolves #386.'],
    ],
  },
  {
    v: '0.50.0', date: '2026-09-26',
    changes: [
      ['added', 'React AppShell adds router links to the kit’s rail and top band, with saved folding and a phone navigation sheet. Closes #381.'],
    ],
  },
  {
    v: '0.49.2', date: '2026-09-26',
    changes: [
      ['added', 'The text length guideline explains where UI copy should stay short, when explanations help, and how to remove filler. Closes #399.'],
    ],
  },
  {
    v: '0.49.1', date: '2026-09-26',
    changes: [
      ['changed', 'Contributor rules now require general, composable components reused across products. Domain-specific UI belongs in a Storybook showcase built from existing components. See #424.'],
    ],
  },
  {
    v: '0.49.0', date: '2026-09-26',
    changes: [
      ['added', 'React now includes Callout with four status tones, a neutral default, an icon override, and optional actions. Vanilla callouts now support the same actions and tone glyphs. Resolves #382.', ['Callout']],
    ],
  },
  {
    v: '0.48.0', date: '2026-09-26',
    changes: [
      ['added', 'React now includes Toast and useToast for notifications in the kit’s five tones. Notices close after five seconds, while notices with an action remain until selected or dismissed. Closes #397.'],
    ],
  },
  {
    v: '0.47.0', date: '2026-09-26',
    changes: [
      ['added', 'Added TextField, TextArea, SelectField, and FileField to React. Labels and help or error messages are linked automatically. Files can be picked or dropped. Resolves #389.'],
    ],
  },
  {
    v: '0.46.0', date: '2026-09-26',
    changes: [
      ['added', 'React now includes Timeline for ordered record histories, with timestamps, metadata and optional undo buttons. The app handles confirmation and batch reversal. Closes #396.', ['Timeline']],
    ],
  },
  {
    v: '0.45.0', date: '2026-09-26',
    changes: [
      ['added', 'Added React Confirm, which asks users to approve actions that have a cost. It supports plain and danger actions, safe dismissal, and a busy button that prevents repeated presses. Closes #383.', ['React Confirm']],
    ],
  },
  {
    v: '0.44.0', date: '2026-09-26',
    changes: [
      ['added', 'React now includes Tabs with controlled selection, optional counts, and keyboard navigation. It uses the existing underline tab styles. This resolves #394.'],
    ],
  },
  {
    v: "0.43.1", date: "2026-09-25",
    changes: [
      ["changed", "Contributor setup and component steps now live in README, with short agent rules and plain release notes. The long contributor guide was removed; runtime behavior is unchanged. Closes #402."],
    ],
  },
  {
    v: '0.43.0', date: '2026-09-25',
    changes: [
      ['added', 'React now includes Snippet for copying commands and one-time secrets. It uses the kit’s plain and reveal styles and announces the copy result. Reveal text uses the existing success ink to meet contrast requirements in light mode. Resolves #393.', ['Snippet']],
    ],
  },
  {
    v: '0.42.0', date: '2026-09-25',
    changes: [
      ['added', 'React now includes KeyValueList and DrawerSection for displaying a record’s details. Lists support two columns, React values, em dashes for missing values, and redacted markers. They stack into one column on narrow screens. Resolves #391.'],
    ],
  },
  {
    v: "0.41.5", date: "2026-09-25",
    changes: [
      ["fixed", "Vanilla factories now keep quoted values inside attributes. Text and enum attributes are escaped, while trusted HTML slots keep their existing behavior. Links and image sources reject javascript:, data: and vbscript: URLs; rejected links use #, rejected image sources are empty, and backLink renders nothing. This includes data: image URLs. Part of #376."],
    ],
  },
  {
    v: "0.41.4", date: "2026-09-25",
    changes: [
      ["fixed", "The React documentation now describes the shared dialog stack. Escape closes only the top React dialog and leaves the palette beneath it open; React and vanilla overlays still use separate stacks. Found in #367."],
    ],
  },
  {
    v: "0.41.3", date: "2026-09-25",
    changes: [
      ["changed", "Guideline examples now name concrete choices. Vague wording and two repeated passages were removed while keeping every rule and exception. Resolves #365."],
    ],
  },
  {
    v: "0.41.2", date: "2026-09-25",
    changes: [
      ["fixed", "Publishing an older release no longer moves npm’s latest tag backwards. The release workflow compares versions and publishes older releases under a separate tag. Resolves #370."],
    ],
  },
  {
    v: "0.41.1", date: "2026-09-24",
    changes: [
      ["changed", "Storybook’s Apps section is now called Showcases. Existing story links still work, and the README and contributor documentation use the new name. Requested in #366."],
    ],
  },
  {
    v: "0.41.0", date: "2026-09-24",
    changes: [
      ["changed", "Busy buttons keep each variant’s resting fill, border and ink while replacing the label with larger, brighter dots. Dots scale with the button size and remain readable in both themes. Resolves #327.", ["Button"]],
    ],
  },
  {
    v: "0.40.1", date: "2026-09-24",
    changes: [
      ["added", "The guidelines now recommend giving the committing action more weight than the dismissing action. Examples compare primary Save beside ghost Cancel with two primary buttons. Closes #350."],
    ],
  },
  {
    v: "0.40.0", date: "2026-09-24",
    changes: [
      ["changed", "The DataTable sort chevron now rotates between ascending and descending in 150 ms with the kit's ease-out; rows still reorder instantly. There is no motion under reduced motion. Chosen in #363 because row animation stuttered above about 100 rendered rows."],
    ],
  },
  {
    v: "0.39.1", date: "2026-09-24",
    changes: [
      ["fixed", "DataTable sort indicators are now SVG chevrons instead of text arrow characters, which iOS showed as colour emoji. The sorted column shows one chevron in the sort direction; other sortable columns show a neutral pair. Screen readers still get the state from aria-sort. Found in the design-review trial, #361."],
    ],
  },
  {
    v: "0.39.0", date: "2026-09-24",
    changes: [
      ["changed", "Guideline pages now use short, plain-English rules with a one-sentence reason, clear Do and Don’t examples, and body ink instead of muted text. Source-file references moved to test coverage, and the empty-state copy rule was removed. Closes #335, #329, #330 and #328."],
    ],
  },
  {
    v: "0.38.0", date: "2026-09-24",
    changes: [
      ["added", "Dense financial tables now have value, signed-change and company-identity renderers in vanilla and React. Units use smaller body ink, and callers choose the meaning of change colours. A new compact density uses 33px minimum rows without shrinking the type. Chosen in #344.", ["Table"]],
      ["added", "Tables can keep their header and company column visible while scrolling. Narrow company cells show the symbol and retain the full accessible name. FilterBar supports controlled selection, removal, clear-all and disabled or busy states with focus recovery. Segmented has an underline appearance and shared keyboard behavior in vanilla and React.", ["Table"]],
      ["changed", "Tables use white backgrounds in light mode and the base canvas in dark mode. Zebra no longer adds grey stripes, and hover marks the row edge instead of tinting the surface. This follows the table-surface decision in #344.", ["Table"]],
      ["added", "Dense-table guidelines and a fictional stock screener demonstrate 15 columns, both densities, scrolling and loading, empty and refresh-error states.", ["Table"]],
    ],
  },
  {
    v: "0.37.1", date: "2026-09-24",
    changes: [
      ["changed", "Block confirmations use the glowing green check from the full-page confirmation. The shared mark keeps its draw-in animation and reduced-motion treatment at the block’s existing size, as requested in #331."],
    ],
  },
  {
    v: "0.37.0", date: "2026-09-23",
    changes: [
      ["changed", "Focus now uses a separated solid band with a soft glow. The 1px surface-coloured gap keeps the 2px accent band distinct from filled controls. The glow is decorative, as chosen in #343."],
      ["added", "Focus-ring width, colour and gap can now be tuned independently. The composed `--ring` remains available."],
      ["changed", "Ancestor ring overrides now stop at painted kit containers. Apply a custom `--ring` to the container as well. The app shell keeps root overrides because it adds no new surface."],
      ["fixed", "Focus remains visible in forced-colors mode. Ring consumers keep a real outline when the browser suppresses box shadows. Solid toasts use their contrast ink for the band."],
      ["fixed", "Inputs, textareas and selects now use native focus-visible like the other controls. Text-entry fields can still show focus after a mouse click, according to browser heuristics. Invalid fields retain the shared indicator."],
    ],
  },
  {
    v: "0.36.0", date: "2026-09-23",
    changes: [
      ["changed", "Words now use body ink at every size instead of muted or dim ink for hierarchy. Descriptions, labels, captions, table cells and enabled actions keep their sizes and spacing. Glyphs, state colours and empty-slot placeholders retain their exception ink. Generic badges use body ink, while archived and disabled states remain distinct. This was decided in #340 and #341.", ["Typography"]],
      ["changed", "Guidelines now explain why contrast alone does not justify fading words. Labels and titles show body and muted ink at three sizes, state the closed exception list, and direct extensions through an issue. Accessibility Floor and Back link agree with this rule.", ["Typography"]],
    ],
  },
  {
    v: "0.35.0", date: "2026-09-23",
    changes: [
      ["added", "Button now supports `size=\"xs\"` in vanilla and React for inline controls beside a value. Its 13px glyph uses `stroke-width 2.8` to keep the graphic stroke floor, with a 24px icon-only target and token-sized labels. All other sizes retain 16px glyphs. Chosen on #339.", ["Button"]],
    ],
  },
  {
    v: "0.34.3", date: "2026-09-23",
    changes: [
      ["fixed", "Component text now follows the `--text-*` scale when an app overrides it. Nav, callout, dropdown, drawer, feedback, shell and other component sizes keep their exact defaults. Sizes between scale steps retain a fixed offset from the nearest token. The 16px touch-field zoom protection is unchanged. Fixes #322.", ["Typography"]],
    ],
  },
  {
    v: "0.34.2", date: "2026-09-14",
    changes: [
      ["changed", "Touch and pen taps now open chart readouts; a tap on another mark moves the readout, and a second tap or a tap elsewhere closes it. The opening tap does not trigger the mark’s click action, but still closes an open dropdown; the closing tap can trigger the action. Mouse hover, keyboard focus and Escape still work, including on mixed-input devices. Chart tab stops remain undecided in #282.", ["Tooltip"]],
      ["changed", "The hover-readout guidelines now say to open with a tap and close with the next tap, rather than showing a readout only while a finger is down.", ["Tooltip"]],
    ],
  },
  {
    v: "0.34.1", date: "2026-09-14",
    changes: [
      ["changed", "The topbar search field now uses the raised `--surface` fill so it stays distinct from the band. Width, wording and the boxed key are unchanged; the key’s dark-mode edge is softer. Chosen in #318.", ["Shell"]],
      ["fixed", "The topbar search field now uses the kit’s focus ring and accent edge instead of the browser’s square outline.", ["Shell"]],
    ],
  },
  {
    v: "0.34.0", date: "2026-09-14",
    changes: [
      ["added", "`appShell({ layout: 'topbar' })` adds a band beside the rail with search and the reader’s menu; the fold control moves to the rail’s foot. The rail-only layout remains the default, and `accountShell()` passes `layout` through. This layout does not support the compatibility `topbar` bag, version switcher or theme toggle. Chosen in #308.", ["Shell"]],
      ["added", "Both shell layouts now accept `width: 'wide' | 'centered'`. `centered` remains the default capped column; `wide` fills the track beside the rail, with `maxWidth` available for either. Chosen in #308.", ["Shell"]],
      ["added", "The topbar search trigger now opens the command palette. `wireShell()` adds the platform-specific shortcut to its boxed key and accessible name. Chosen in #308.", ["Shell", "CommandPalette"]],
      ["added", "React `<Dropdown>` now supports both variants, sections, badges, separators, disabled and danger rows, controlled or uncontrolled `open`, `onSelect` and `onOpenChange`. Use `row` to render router links and `search` for the kit’s filtering and keyboard behavior. `portal` and `foot` slots are not yet supported.", ["Dropdown"]],
      ["added", "`dropdownMatch(label, query)` and `dropdownFiltering(query)` are now exported so consumers can reuse the dropdown’s matching rules.", ["Dropdown"]],
      ["added", "React `<BackLink>` now matches `backLink()` and accepts `as` for router links. It keeps `ui-back` on the link element so shell styling applies."],
      ["added", "Dropdown panels now expose `--ui-dropdown-pad` and a `foot` slot with shared header/footer spacing and a separator. The existing `footer` slot stays unwrapped; headers still use `header`. Controls require a dialog panel such as `search: true`, not a menu or listbox. Chosen in #306.", ["Dropdown"]],
      ["added", "A new caption rank uses `--text-sm` at `--weight-normal` for text below specimens, figures and screenshots. It shares the label’s 13px size at a lighter weight, and guideline captions now use it."],
      ["fixed", "Long back-link names now stay on one line and end with an ellipsis. The accessible name retains the full destination, and short names are unchanged. Chosen in #303."],
      ["fixed", "Dropdown-trigger carets are now centered in both states, within a quarter pixel of the trigger’s middle.", ["Dropdown"]],
      ["fixed", "Light-mode dropdown search fields now use `--bg` instead of `--surface-2` to reduce their contrast with the floating panel.", ["Dropdown"]],
      ["added", "A new test rejects emitted `__label` classes without a matching CSS rule in either workspace."],
    ],
  },
  {
    v: "0.33.1", date: "2026-09-13",
    changes: [
      ["changed", "Floating menus, dialogs, drawers, toasts, the command palette and hover readout now have a two-line edge and a broad, faint shadow. Cards, fields, chips and hovered rows keep their existing treatment. Chosen in #309.", ["Dropdown", "Drawer", "Confirm", "Callout", "Tooltip", "CommandPalette", "Topbar"]],
      ["added", "Floating surfaces now use theme-specific `--elev-drop` shadows and an inner edge that can be changed with `--elev-edge`. Focus rings sit in front of both layers; the five deprecated `--shadow-*` tokens still resolve to `0 0 #0000`.", ["Callout"]],
      ["fixed", "Collapsed-rail flyout labels now use the floating surface edge and shadow. They no longer read `--shadow-md`, including consumer overrides of that token.", ["Shell"]],
    ],
  },
  {
    v: "0.33.0", date: "2026-09-13",
    changes: [
      ["breaking", "Sign out now lives in the reader’s menu. Pages passing only `signOutHref` must also pass `account` and call `wireShell()` to make the menu available.", ["Shell"]],
      ["breaking", "`footer()` column titles now use `h2` instead of `h4`. Replace selectors such as `.ui-footer h4` with the title class.", ["Footer"]],
      ["changed", "`success()` now uses `h1` for hero and split titles and `h2` for compact titles; `level` overrides the choice. The consent screen’s “Access granted” title is also an `h1`.", ["Success"]],
      ["added", "The app rail now folds to an icon strip with an animated toggle. Folded rows show labels on hover and keyboard focus; `collapsed` sets the initial state and `collapsible: false` omits the toggle.", ["Shell"]],
      ["added", "`wireShell()` connects the rail toggle, account menu and navigation groups, and stores toggle presses in the `apliteni-ui-rail` cookie. Use `railCollapsed(request.headers.cookie)` for server rendering or `persist: false` to disable persistence. Each press emits a bubbling `ui-rail` event with `detail.collapsed`; `RAIL_COOKIE` is exported.", ["Shell"]],
      ["added", "The reader block at the rail’s foot now opens an account menu above it, including Sign out. Danger rows turn pink during keyboard use and pointer hover.", ["Shell", "Dropdown"]],
      ["added", "The page guidelines now cover heading order, one title and primary action, at most six cards, no overlays at load, one density and a two-sentence introduction. Pages use `appShell()`, named navigation landmarks and type size rather than faded text for hierarchy."],
      ["fixed", "Dropdowns now become visible immediately on opening so arrow-key focus reaches their rows. They stop accepting clicks as soon as closing starts, including rail menus and the topbar’s version and account menus.", ["Dropdown", "Topbar"]],
      ["fixed", "Folded sidebars now keep navigation groups reachable. Rows without a glyph receive a dot.", ["Shell"]],
    ],
  },
  {
    v: "0.32.0", date: "2026-09-12",
    changes: [
      ["breaking", "Cast shadows were removed throughout the kit, including React modals, feedback controls and the `.m-lift` utility. Both themes have new surface colours: dark pages and cards are darker, dark floating panels are lighter, and only floating panels remain pure white in light mode. Surfaces use colour steps and borders for separation.", ["Card", "Dropdown", "Drawer", "Confirm", "CommandPalette", "Modal", "Tooltip", "Callout", "Topbar", "Switch", "Segmented", "Feedback"]],
      ["breaking", "`--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-seg` and `--shadow-card` are deprecated and now resolve to transparent `0 0 #0000`; consumers can override them to restore shadows. The transparent value remains valid beside other shadows, including focus rings. Local `--drawer-shadow`, `--confirm-shadow` and `--cmdk-shadow` hooks were removed; `--shadow-ink`, `--sheen`, `--ring` and `--scrim` are unchanged.", ["Drawer", "Confirm", "CommandPalette"]],
      ["breaking", "`--surface-2` now means a sunken field or track, while `--bg-elevated` means a floating panel; update uses that relied on their previous roles. Dark colours are `--bg` #0e0d14, `--surface-2` #161520, `--surface` #211e2d, `--bg-elevated` #2a2639, `--surface-3` #2d293c and `--seg-active-bg` #383350. Light colours are #eef0f5, #e3e6ee, #f8f9fc, #ffffff and #e7eaf1 for the first five tokens respectively."],
      ["breaking", "Cards now have a border in both themes, and accent cards colour that border instead of adding an inset ring. Interactive cards retain it; override `border` if you need borderless dark cards.", ["Card"]],
      ["changed", "Dark `--muted` changed from #948fa8 to #a29db6 to meet AA contrast on the highest surfaces. This also lightens secondary text elsewhere in the kit."],
      ["changed", "Light `--pink` changed to #a92d59, with a matching glow. Success, warning and info chip inks, plus Ocean and Emerald accents, were darkened to meet AA on the new page background.", ["Badge", "Callout", "Nav"]],
      ["fixed", "Hover readouts now use `--surface-3` in both themes so the light-mode panel remains visible over cards.", ["Tooltip"]],
      ["fixed", "Dropdown accent counters now use a flat badge fill with accent ink, matching the navigation badge introduced in #157.", ["Dropdown"]],
      ["fixed", "The rail’s resting glyph opacity was adjusted to remain readable against the new background.", ["Nav"]],
      ["fixed", "Raised-panel hover and active states now use `--surface-3`, including dropdown and account rows, drawer close controls, badges and palette key caps. Dropdown search fields use the sunken `--surface-2`.", ["Dropdown", "Topbar", "Drawer", "CommandPalette"]],
      ["fixed", "Switch knobs now use a `--border-strong` border so they remain visible without a shadow.", ["Switch"]],
      ["fixed", "Select chevrons now use the theme’s `--muted` colour, with a separate SVG stroke value for each theme.", ["Inputs"]],
    ],
  },
  {
    v: "0.31.1", date: "2026-09-12",
    changes: [
      ["fixed", "On touch screens, both published stylesheets now set all `input`, `select` and `textarea` text to 16px to prevent iOS focus zoom, including host-page fields. This is a fixed size, so larger fields also shrink; retain a larger size with a more specific important rule, such as `.hero-search input { font-size: 20px !important; }`. Mouse use and controls without text are unchanged.", ["Inputs", "Dropdown", "Pagination", "CommandPalette", "Feedback"]],
    ],
  },
  {
    v: "0.31.0", date: "2026-09-12",
    changes: [
      ["breaking", "These changes were already on npm by 0.30.0: they merged before the version bump in #287 and shipped in 0.28.0, 0.29.0 and 0.30.0 without release notes."],
      ["breaking", "Eleven text styles no longer force uppercase or add uppercase-only letter spacing. Rewrite copy that depended on that styling in sentence case, and type required capitals explicitly. `--tracking-caps` is still exported but unused by kit rules.", ["Badge", "Table", "Nav", "Dropdown", "Footer", "Snippet"]],
      ["breaking", "`card()` and `<Card>` titles now use `h2`; use `level` for `h3`–`h6` inside sections. Titles must contain inline content rather than blocks, and empty React titles render no heading.", ["Card"]],
      ["added", "Use `commandPalette()` with `wireCommandPalette()`, or React `<CommandPalette>`, for grouped, ranked results opened with ⌘K or Ctrl+K. Rows can navigate, run an action or request confirmation; destructive rows require confirmation, equal ranks keep caller order, and `rank: false` supports server queries. Two densities are available, with compact as the default.", ["CommandPalette"]],
      ["added", "`drawerSection({ title, rows, body })` now defines a drawer group with a heading above label-and-value rows. The group is separated from the group above by one rule and by spacing, rather than by a box.", ["Drawer"]],
      ["added", "React `Drawer` now uses the HTML drawer's markup, slide behavior, and scrim from the kit's own stylesheet. This avoids maintaining a second set of styles that could disagree with the kit.", ["Drawer"]],
      ["added", "Entrance transitions now fade in changing content while respecting reduced-motion preferences. `playEntrance()` and `ENTRANCE_FALLBACK_MS` apply this behavior to tab panels, side-nav groups, the feedback error, and `setBusy()` content. Everything that appears after load also moves during entrance, except when `prefers-reduced-motion` is enabled; then none of these effects run.", ["Tabs", "Nav", "Feedback"]],
      ["added", "Guidelines / The command palette now define six rules for using the pattern. They cover what belongs in a palette, how results are grouped and ranked, the six keys it owes a reader, focus and announcements, and the refusal to run a delete operation by itself.", ["CommandPalette"]],
      ["added", "The drawer and motion guidelines now connect each rule to the kit code that implements it. They are listed as Guidelines / Drawers and Guidelines / Motion.", ["Drawer"]],
      ["added", "Guidelines / Labels and titles now define four rules for text case and heading structure. They cover sentence case, the rank assigned to a title, card titles as headings, and the purpose of an eyebrow. Each rule cites the line of kit code that implements it.", ["Card"]],
      ["added", "The letter-case test now checks CSS and rendered labels across source, stories, site, React and Storybook files, including 21 supported spellings."],
      ["changed", "Labels use `--text-sm` with `--weight-medium`, chips use `--text-xs` with `--weight-semibold`, and card titles use `--text-lg` with `--weight-semibold` and the text face. These belong to five named type ranks checked by the tests.", ["Badge", "Card", "Table"]],
      ["changed", "React `Modal` now fades in and out and remains mounted until its exit transition finishes. It stays mounted for about 250ms after `open` becomes false. A test that expects the dialog to disappear immediately when `open` is false must wait for it to unmount.", ["Modal"]],
      ["changed", "React Modals, Drawers and CommandPalettes now share a dialog stack; only the top dialog responds to Escape and Tab. Layers are drawer 100, palette 101 and confirm 102, so one Escape no longer closes both a palette and its confirmation.", ["Modal", "Drawer", "CommandPalette", "Confirm"]],
      ["fixed", "Reduced-motion opening now places focus on the first control in drawers, confirmations, and command palettes. Under `prefers-reduced-motion`, focus had previously landed on the panel or fallen to `<body>`, where arrow keys and letters reached nothing and only a mouse could recover the interaction.", ["Drawer", "Confirm", "CommandPalette"]],
    ],
  },
  {
    v: "0.30.0", date: "2026-09-12",
    changes: [
      ["added", "`dropdown({ search: true })` adds a search field that matches anywhere in labels, ignores case and accents, and keeps row order. Arrow keys navigate matches, Enter selects, Escape closes, and an empty result is announced. Search uses a combobox in a dialog; dropdowns without search are unchanged.", ["Dropdown"]],
      ["added", "Dropdown guidelines now require search for ten or more options or any data-supplied list, as decided in #283.", ["Dropdown"]],
    ],
  },
  {
    v: "0.29.0", date: "2026-09-12",
    changes: [
      ["added", "`backLink()` adds a parent-page link above the title, showing a destination name beside an arrow. It uses the caller’s URL rather than browser history and announces “Back to” plus the destination, or “Back” without a name. Chosen in #270.", ["Back link"]],
      ["added", "`appShell({ back })` replaces breadcrumbs with a back link and marks the active sidebar row as the current section, not the current page. Use `sidebarNav({ activeIs: 'section' })` for the same behavior outside the shell.", ["Page shell", "Navigation"]],
      ["added", "Guidelines / Going back now define six rules for pages that return to a parent. They explain when a page receives a back link, what it names, why it links to an address instead of browser history, where it appears, how it relates to the sidebar, and why it remains visually quiet.", ["Back link"]],
    ],
  },
  {
    v: "0.28.0", date: "2026-09-11",
    changes: [
      ["added", "`tooltip()` shows chart values without moving or resizing surrounding content. Connect it with `wireTooltip(root)` or `showTooltip` / `hideTooltip`; it opens above the mark, flips or shifts when clipped, ignores pointer events, and writes label, value and detail as text. It also opens on focus and closes on Escape. Fixes #282.", ["Tooltip"]],
      ["added", "Guidelines / Hover readouts now define four rules for values shown on hover. A readout overlays the page instead of occupying space in it, opens above the mark, names the point, gives the value, and stops at one comparison. Hover must never be the only way to reach it. The question of whether chart marks should receive keyboard focus, and what a tap should do on a touch screen, remains open on #282.", ["Tooltip"]],
    ],
  },
  {
    v: "0.27.1", date: "2026-09-11",
    changes: [
      ["changed", "Cards no longer cast shadows in either theme, including interactive-card hover. Interactive cards keep their 2px lift, `--shadow-card` remains defined, and raised menus, dialogs and drawers retain their shadows.", ["Card"]],
    ],
  },
  {
    v: "0.27.0", date: "2026-09-10",
    changes: [
      ["added", "`pagination()` accepts page, page size and an optional total for server, array or cursor paging. Choose `steps`, `numbered` with up to seven slots, or `jump`; without a total it shows only Prev and Next. End controls stay in place when disabled, and a single page hides steps. With one page and no page-size choice, it renders nothing; the range uses a polite live region.", ["Pagination"]],
      ["added", "Pagination guidelines now cover page changes, announcing row ranges and remembering page size, with seven rules linked to kit code.", ["Pagination"]],
      ["breaking", "React `DataTable` now defaults to 100 rows per page instead of 4. Override `pageSize` as before, or import `PAGE_SIZES` and `DEFAULT_PAGE_SIZE`.", ["DataTable"]],
      ["added", "React `DataTable` now supports controlled `page` and `onPageChange`. Controlled tables render the supplied rows without slicing; use `total` and `hasMore` for count information, or `pager={false}` to hide the pager.", ["DataTable"]],
      ["fixed", "React `DataTable` now hides the pager when there is only one page.", ["DataTable"]],
      ["breaking", "The React table pager now uses `.ui-pager` instead of `.rx-pager` and `.rx-pager__info`, with status such as `1–100 of 4,812`. Update old selectors and replace CSS that hides the pager with `pager={false}`. Pager styles moved to `@apliteni/apliteni-ui/css`; add that import if you only use the React stylesheet.", ["DataTable", "Pagination"]],
      ["fixed", "Disabled ghost buttons now use `--disabled-ink-bare` to meet the 5.56:1 floor from #220 on every kit surface. They keep their transparent background and remain less prominent than enabled controls.", ["Button"]],
    ],
  },
  {
    v: "0.26.0", date: "2026-09-06",
    changes: [
      ["added", "React `DataTable` can now omit selection controls and share controlled sorting with another view of the same rows. Existing selection behavior and uncontrolled sorting remain unchanged.", ["DataTable"]],
    ],
  },
  {
    v: "0.25.3", date: "2026-09-06",
    changes: [
      ["fixed", "The React Modal now skips hidden and fieldset-disabled controls when choosing the opening focus. Previously, a body containing fields inside a closed `<details>` element could open with focus outside the dialog. Its summary now participates in the focus cycle. Elements with a negative `tabindex`, which scripts can focus but Tab skips, are excluded from the trap's endpoints.", ["Modal"]],
      ["changed", "Opening focus now reaches a link or disclosure summary before the body's first field. An empty body still focuses the dialog itself.", ["Modal"]],
      ["fixed", "Clicking the scrim now keeps focus on the element that opened the dialog. The scrim cancels the mousedown default action that previously undid focus restoration.", ["Modal"]],
      ["added", "Focus coverage now includes nine regression tests and a CollapsedForm story.", ["Modal"]],
    ],
  },
  {
    v: "0.25.2", date: "2026-08-31",
    changes: [
      ["changed", "Topbar avatar initials now inherit the text font while keeping their 600 weight, 12.5px size and 32 × 32 circle. Drawer and toast close buttons, the theme toggle and feedback dismiss control also reset the browser font, with no visible change to their SVGs. Follows #251.", ["Topbar", "Drawer", "Callout", "Feedback"]],
      ["fixed", "Version rows, interactive cards and feedback pills now reset browser button styles when rendered as `<button>`, following the dropdown repair in #251. Version rows reset width, fill, border, alignment and font; cards and pills keep their existing fill and width. Handwritten markup remains unsupported except when converting these clickable rows to keyboard-operable buttons.", ["Topbar", "Card", "Feedback"]],
      ["changed", "Version rows now use `width: 100%` and left-aligned text. Consumer rows with horizontal margins can overflow by that margin, and rows used as flex or grid items no longer shrink to their contents; review those layouts when upgrading.", ["Topbar"]],
      ["added", "The clickable-style test now compares controls with and without browser button defaults across seven properties. Existing exceptions remain recorded beside the test, and pinned subjects cannot silently leave coverage."],
    ],
  },
  {
    v: "0.25.1", date: "2026-08-31",
    changes: [
      ["fixed", "Dropdown rows rendered as buttons now reset the browser’s fill, border, font, alignment and width. They inherit the panel font and fill its width; div and link rows are unchanged.", ["Dropdown"]],
      ["added", "A regression test now checks dropdown rows rendered as divs, links and buttons. It checks shared alignment separately because jsdom forces its own alignment on buttons."],
    ],
  },
  {
    v: "0.25.0", date: "2026-08-31",
    changes: [
      ["breaking", "Body text now uses IBM Plex Sans through `--font-sans`; headings and brand marks keep Poppins through `--font-display`. Load both fonts using the README snippet, since the kit bundles neither. To keep Poppins everywhere, add `:root { --font-sans: var(--font-display) }` after the kit stylesheet.", ["Tokens"]],
      ["changed", "Typeface now follows role: headings and brand marks use the display face, while body content uses the text face. Drawer and confirmation titles keep the text face as panel labels.", ["Drawer", "Confirm", "Topbar"]],
      ["changed", "`b` and `strong` now use `--weight-semibold` instead of the browser’s 700 weight. Explicit 700 remains available."],
      ["changed", "The Typography story now shows display and text scales, including the same 13px paragraph in both fonts."],
      ["fixed", "Dropdown panels now set their text font explicitly, so portalling a panel out of a display-font container no longer changes its typeface.", ["Dropdown"]],
      ["added", "New tests check typeface roles and confirm that repository font-loading snippets include every required family."],
    ],
  },
  {
    v: "0.24.0", date: "2026-08-31",
    changes: [
      ["added", "Dropdowns now accept `direction: 'up'` or `'auto'`; auto flips when there is insufficient room below and more room above. Both directions keep the 9px `--ui-dropdown-gap`, and upward panels no longer stretch between conflicting offsets.", ["Dropdown"]],
      ["added", "`dropdown({ portal: true })` now lets panels escape clipped or isolated containers. `wireDropdown()` mounts the panel on the body, positions it from the trigger and updates it on scroll and resize.", ["Dropdown"]],
      ["changed", "Portalled panels carry their own `is-open` state and keyboard handlers. Container state, chevrons, accessible state, outside clicks and Escape continue to work; removing the container also removes its panel.", ["Dropdown"]],
      ["added", "Dropdown tests now check placement CSS and viewport-positioning calculations, including upward and portalled panels."],
    ],
  },
  {
    v: "0.23.4", date: "2026-08-31",
    changes: [
      ["fixed", "`data-accent` now works without `data-theme`, using the kit’s default dark theme. An omitted theme does not follow the system; hosts that need that behavior must read the system preference and set the attribute.", ["Tokens"]],
      ["removed", "The conflicting `--ink` alias was removed, and body text now uses `--text` like the rest of the kit. Replace direct `var(--ink)` references with `var(--text)`.", ["Tokens"]],
      ["added", "A regression test now checks tokens and accents without a theme attribute and catches missing light-theme overrides."],
    ],
  },
  {
    v: "0.23.3", date: "2026-08-19",
    changes: [
      ["changed", "Repeated explanations were removed from five published token, component and stylesheet files. Comments retain documentation pointers; runtime behavior is unchanged."],
    ],
  },
  {
    v: "0.23.2", date: "2026-08-14",
    changes: [
      ["changed", "Stylesheet and component headers now use short notes and documentation pointers. Signal-colour explanations moved to the specification; runtime behavior is unchanged."],
    ],
  },
  {
    v: "0.23.1", date: "2026-08-14",
    changes: [
      ["changed", "Icon and loading-component headers now point to documentation instead of repeating it. The icon notes included the duplicate-name repair from #199; loading guarantees moved to the specification. Runtime behavior is unchanged."],
    ],
  },
  {
    v: "0.23.0", date: "2026-08-14",
    changes: [
      ["changed", "Kit transitions now use shared duration and easing tokens: `--dur-fast` for controls, `--dur-med` for surfaces and `--dur-slow` for entrances."],
      ["fixed", "The two topbar menus and dropdown panel now name transition properties explicitly so visibility updates when they open. All visibility transitions use linear timing."],
      ["added", "The motion scale now includes `--ease-out`, `--ease-in`, `--ease-sharp`, `--ease-spring` and the 80ms `--dur-instant`, backed by brand tokens."],
      ["added", "The shared reduced-motion stylesheet now ships through both CSS entry points, including the React stylesheet."],
      ["added", "A new test checks motion tokens, transition properties, visibility timing and reduced-motion coverage. Ambient loops and choreographed sequences can use their own timing with a reason beside the declaration."],
    ],
  },
  {
    v: "0.22.0", date: "2026-08-14",
    changes: [
      ["changed", "Disabled controls now use disabled colours at full opacity instead of `opacity`. Labels use `--disabled-ink` on `--disabled-surface`, measuring 5.56:1–6.11:1 in both themes.", ["Button", "Input", "Nav", "Dropdown"]],
      ["added", "Disabled colours now use neutral aliases: `--disabled-ink`, `--disabled-surface`, and `--disabled-border` alias `--muted`, `--surface-2`, and `--border`. Disabled controls therefore do not follow the accent ramp."],
      ["added", "The disabled-state guarantee now requires at least 3:1 contrast and a colour pair that differs from the enabled state. The contrast floor is documented at `docs/foundations.md#colour-and-contrast`."],
      ["changed", "The disabled-control gate now finds subjects from disabled selectors and checks each subject with and without its disabled state. It rejects `opacity` under a disabled selector when that selector has a label. The switch track may still use a fade because it has no written content."],
      ["changed", "The accessibility floor page now records the disabled-state requirement as a numeric value. The disabled gap and its ledger have been removed."],
    ],
  },
  {
    v: "0.21.0", date: "2026-08-14",
    changes: [
      ["changed", "The kit now has three breakpoints: `860px`, `720px`, and `560px`. They mark the three-track limit, shell folding, and one-column layout. The breakpoint table is documented with the kit's foundations; related collapses now move to these larger steps."],
      ["added", "A gate now checks every `@media` px value in `src/styles/` and `site/` against the three breakpoint steps from the specification. It fails for unused steps and for values not in the list. `site/public/` is not scanned."],
      ["changed", "The layout guideline now explains that matching numbers do not create a shared breakpoint token. `560` also names `--panel-lg`, and `860` also names `--measure`, but breakpoints describe viewports while tokens bound boxes."],
    ],
  },
  {
    v: "0.20.0", date: "2026-08-14",
    changes: [
      ["fixed", "All three controls now meet the 24 × 24 CSS px target-size floor. `.ui-toast__close` and `.ui-check` use centred 24 × 24 overlays, while `.ui-snippet__copy` now has a real box with an invisible `min-height`.", ["Targets"]],
      ["changed", "The target-size gate now measures pointer-reachable areas, including pseudo-elements. It combines each control's border box with its generated `::before` and `::after` boxes, using declared sizes or insets."],
      ["added", "Three tests now cover overlay-based target sizes, reject unmeasurable out-of-flow pseudo-elements, and derive the floor page's gap badge from the exemption list. The gate also records that it does not check overlay position or clipping by `overflow: hidden`."],
      ["changed", "The target-size gap has been removed from the accessibility floor page. The only exemption is the story's demo topbar."],
    ],
  },
  {
    v: "0.19.1", date: "2026-08-14",
    changes: [
      ["added", "The kit now documents what it ships, guarantees, supports, and does not do. A gate checks every statement during `npm test` and fails when a guarantee becomes untrue."],
      ["changed", "`docs/adr/` has been removed. Its content is now organized by audience: the specification covers consumer guarantees, the contributor guide covered repository mechanics, and the issue that settled a shape explains why it was chosen. Code behavior is unchanged; edits under `src/` point to the new locations."],
      ["added", "Documentation citations now have an automated validity gate. `scripts/doc-refs.test.js` checks tracked files, resolves cited files and anchors, and fails when a file or heading is missing. It discovers citations instead of using a fixed list."],
    ],
  },
  {
    v: "0.19.0", date: "2026-08-14",
    changes: [
      ["changed", "All stroked glyphs now use at least 1.5 CSS px. Eighteen rules were widened or given explicit strokes, with final widths from 1.51 to 1.60. Glyph weight no longer depends on its slot; token values are unchanged."],
      ["added", "The glyph-width gate now builds every story, resolves the cascade, and measures rendered glyphs. It also rejects sizing rules that no story renders; this found that `.ui-feature__icon` had no specimen. `docs/foundations.md#icons-and-glyphs` records the rule."],
      ["added", "The error-row glyph now has an explicit size. `.ui-field__error` no longer uses the reset value of `1.1em`, so its box does not change with the surrounding font size."],
    ],
  },
  {
    v: "0.18.0", date: "2026-08-14",
    changes: [
      ["fixed", "The focus ring now uses the accent colour at full opacity through one declaration. `--ring: 0 0 0 3px var(--accent)` gives all eight theme × accent cells at least 4.22:1, above the 3:1 WCAG 1.4.11 requirement.", ["Focus"]],
      ["changed", "Seven duplicate `--ring` declarations have been removed from `tokens.css` and `accents.css`. Sub-themes now inherit the ring when they change the accent family. The ring's own tokens are at `docs/foundations.md#the-focus-ring`."],
      ["added", "The accessibility-floor page now states a 4.22:1 ring floor. `stories/guidelines/accessibility-floor.test.js` checks all eight theme × accent cells, enforces 3:1, and fails if `--ring` is declared more than once under `src/`."],
    ],
  },
  {
    v: "0.17.0", date: "2026-08-14",
    changes: [
      ["changed", "Table row spacing now follows the spacing scale for base and `--dense` rows. Base rows are 2px taller, dense rows are 4px shorter, and a 20-row ledger saves 369px instead of 249px.", ["Table"]],
      ["changed", "Spacing values exactly between scale steps now round according to purpose. `--dense` rounds down to remain tighter; the hover inset rounds up to keep clearance from the container edge. The rule is recorded at `docs/foundations.md#spacing-and-rhythm`."],
      ["added", "The table-spacing gate now reads spacing steps from the token file, discovers padding, margin, and gap values, and enforces the tie-break rule. The Layout and density page now documents the modifier's steps instead of recording a nonexistent gap."],
    ],
  },
  {
    v: "0.16.0", date: "2026-08-14",
    changes: [
      ["added", "The reading column now uses separate scales for component boxes and text lines. Component boxes use `--panel-sm|md|lg` at 320/420/560px; text uses named prose tokens at 44/54/62/72ch, with `--prose-display` at 14ch. Repeated widths now use these tokens."],
      ["changed", "Several component and text widths now use shared tokens: panels use 420px or 560px, and prose uses 44ch, 54ch, or 62ch. Empty and denied subtext use `--prose-caption`; thirteen of eighteen reconciled declarations did not change.", ["Toast", "Empty", "Denied", "Feedback", "Hero", "Shell"]],
      ["changed", "The measure gate now uses the smallest panel step as its floor and reads it from the token file. Bare `Nch` and `Npx` values at or above the floor fail and identify the nearest step. The explanation for the old floor was removed."],
      ["fixed", "The measure gate now reads inline `style=\"…\"` attributes as CSS. The 840px reading column in `site/index.html` and the changelog's 820px wrapper now use `--measure`. The attribute parser was also fixed so quoted values do not consume following markup."],
      ["added", "The kit now documents its breakpoint convention. Breakpoints remain six documented literals because media queries cannot read custom properties. `docs/foundations.md#breakpoints` records the convention."],
    ],
  },
  {
    v: "0.15.0", date: "2026-08-14",
    changes: [
      ["changed", "The callout and toast status glyphs now use strokes wide enough for their contrast requirement. Their `stroke-width` values are 2.1 and 2.8, which produce CSS widths above 1.5px in their 24-unit boxes.", ["Callout", "Toast"]],
      ["fixed", "Callout icons now use text-grade `--chip-*-ink` colours. This raises the light-theme warn icon from 3.10:1 against its wash; dark-theme values are unchanged.", ["Callout"]],
      ["fixed", "The neutral toast check now uses `--signal-solid-ink` with its neutral circle. Contrast is now 6.29:1 and 6.11:1 instead of 3.11:1 and 3.16:1.", ["Toast"]],
      ["added", "The glyph-contrast gate now checks twenty status pairs across two glyph families, five statuses, and both themes. It discovers glyphs, statuses, and the five-status list from the stylesheet. Missing status paint tokens now fail. The rule is documented at `docs/foundations.md#icons-and-glyphs`."],
    ],
  },
  {
    v: "0.14.0", date: "2026-08-14",
    changes: [
      ["added", "Busy regions now announce pending and completed content to screen readers. `busyRegion({ label, readyLabel, busy, body, lines })` and `setBusy(root, { busy, message, body })` keep the region mounted and update its hidden announcement. They use `role=\"status\" aria-live=\"polite\"`; a gate rejects non-polite live regions and any `role=\"alert\"`.", ["Loading"]],
      ["added", "Skeleton components now reserve layout space and share a reduced-motion-aware shimmer. `skeleton({ lines, width, height, radius })` and `skeletonTable({ rows, cols, head })` accept the documented options and remain `aria-hidden`.", ["Loading"]],
      ["added", "Denied states now identify the missing permission. `deniedState({ title, sub, need, actions, icon })` displays the scope, such as `reports.read`, and has no live region of its own. Inside `busyRegion()`, it is announced as the fetch result.", ["Denied"]],
      ["added", "The kit now includes `.ui-sr` for text intended only for assistive technology."],
      ["added", "React now supports busy buttons and persistent busy-region announcements. `<Button busy>` sets `aria-busy`, disables the button, and draws the kit's bars. The release adds `Skeleton`, `SkeletonTable`, `BusyRegion`, and `Denied`; `<BusyRegion>` remains mounted while its content changes.", ["Button", "Loading", "Denied"]],
      ["fixed", "The Guidelines / The full state set page now documents loading as implemented. The former unmet marker and *Gap #128* badge are gone, and the page includes a real live-region example."],
    ],
  },
  {
    v: "0.13.0", date: "2026-08-13",
    changes: [
      ["changed", "The standard page width changed from 1180px to 1120px for containers, topbars and footers. Set `:root { --container: 1180px }` to retain the old width.", ["Container", "Topbar", "Footer"]],
      ["added", "Page width now uses `--container`, while the reading column beside a sidebar uses the 860px `--measure` token."],
      ["fixed", "App shells now use the stylesheet’s `--measure` unless given `maxWidth`. Invalid overrides are removed instead of leaving an invalid computed width; valid overrides work as before.", ["Shell"]],
      ["added", "A new test rejects literal page-scale maximum widths in kit styles and site pages. Viewport breakpoints are excluded."],
      ["added", "Layout guidelines now explain page and reading-column widths and density from spacing tokens. At this release, dense tables remain the only component-specific density exception."],
    ],
  },
  {
    v: "0.12.0", date: "2026-08-13",
    changes: [
      ["fixed", "Status messages now use `circleCheck`, `circleX` and `circleAlert`, leaving the bare x for dismissal. Info and neutral glyphs are unchanged, and an explicit `icon` still wins.", ["Toast", "Callout"]],
      ["added", "`iconOnlyAllowed` now limits wordless actions to dismiss, copy, overflow and expand/collapse. These controls still require accessible names, and kit call sites are checked against the list.", ["Button"]],
      ["added", "`iconMeanings` now documents the eight glyphs that components choose automatically."],
      ["fixed", "Duplicate catalogue entries for `card`, `chart` and `doc` were removed without changing their paths or imports. A test now rejects names repeated across groups.", ["Icons"]],
      ["added", "Iconography guidelines now cover icon-only actions, glyph meanings, naming, grouping and path sources."],
    ],
  },
  {
    v: "0.11.4", date: "2026-08-13",
    changes: [
      ["fixed", "Toast actions now meet AA contrast across statuses and themes by using text-grade signal inks. Hover lightens the background instead of adding another status wash; dark-theme appearance and `toast()` arguments are unchanged.", ["Toast"]],
      ["added", "Use `--toast-action-ink` to override the trailing action’s colour independently. `--toast-accent` still controls the marker, icon circle, timer and outline.", ["Toast"]],
      ["fixed", "React table sort carets now use full-opacity muted ink so they remain readable in light mode.", ["DataTable"]],
    ],
  },
  {
    v: "0.11.3", date: "2026-08-13",
    changes: [
      ["fixed", "The Nebula picker swatch now follows its actual accent ramp. Phoenix, Ocean and Emerald are unchanged, and a test checks every swatch against its tokens.", ["Footer"]],
    ],
  },
  {
    v: "0.11.2", date: "2026-08-13",
    changes: [
      ["added", "Storybook now has five guideline pages for colour, states, component choice, wording and destructive actions. Each page has live examples and code references; the index shows coverage."],
      ["added", "Two unimplemented guideline rules now state their gaps and link to tracking issues."],
      ["changed", "The five design rules moved from the contributor guide into Guidelines: tokens, signal colours, states, themes and accents, and labels that name the current state. The installed package is unchanged."],
      ["fixed", "The wording guideline and example screen now use “Revoke access” instead of “Revoke” so the action makes sense on its own."],
    ],
  },
  {
    v: "0.11.1", date: "2026-08-13",
    changes: [
      ["fixed", "Drawers now stop accepting clicks as soon as closing begins, preventing repeated actions during the fade. The animation is unchanged.", ["Drawer"]],
      ["fixed", "Escape now closes the visible top overlay instead of whichever root appears later in markup. Opening a confirmation over a drawer with `openConfirm()` was already handled correctly.", ["Drawer", "Confirm"]],
    ],
  },
  {
    v: "0.11.0", date: "2026-08-12",
    changes: [
      ["added", "`appShell()` now provides a full-height sidebar beside one main region. Pass `crumbs` for breadcrumbs; the topbar is off unless requested.", ["Shell"]],
      ["added", "Below 720px, the rail now becomes an icon strip instead of disappearing. Links retain accessible names and 45×44px targets.", ["Shell"]],
      ["breaking", "`accountShell()` now uses `appShell()` markup: a main region, `.ui-nav--side` navigation and `breadcrumbs()`. Update selectors for removed `.ui-side`, `.ui-shell`, `.ui-shell__crumbs`, `.ui-shell__page` and `.sub`; shell body and subtitle classes are now `.ui-app__body` and `.ui-app__sub`. The shell no longer emits `.ui-card-stack`, but that class still works in consumer markup; previous options and navigation tuples remain accepted.", ["Shell"]],
      ["breaking", "`ACCOUNT_NAV` entries are now `{ id, icon, label }` objects instead of tuples. Kit navigation accepts both forms, but update code that spreads or destructures entries directly.", ["Shell"]],
      ["breaking", "Pass raw text for navigation labels, such as `Access & agents`, instead of pre-escaped entities. All navigation primitives now escape labels, so `&amp;` would be escaped twice.", ["Shell"]],
      ["breaking", "`crumb` is now escaped text, not trusted HTML. Replace markup in breadcrumb labels with plain text; use an item’s `icon` through `appShell({ crumbs })` when needed.", ["Shell"]],
      ["changed", "The trusted-HTML `sub` slot now renders as a paragraph. Keep its content inline and move block elements into `body`.", ["Shell"]],
      ["removed", "The stylesheet no longer includes `.ui-side` or `.ui-shell`. No component emits that markup anymore.", ["Shell"]],
      ["fixed", "Rail and breadcrumb links now keep kit colours when a host stylesheet defines `a:link`."],
      ["fixed", "Badged rail rows now include their count in the accessible name at every width."],
      ["fixed", "The reader block now sits outside navigation, so screen readers no longer announce the email as a navigation entry."],
      ["fixed", "The shell no longer fills a missing account name with the demo person’s name.", ["Shell"]],
      ["changed", "Account-menu initials now use the display name when available and the address otherwise, matching the rail."],
      ["changed", "`ACCOUNT_NAV` now stores its ampersand as `&`, not `&amp;`. If you read the constant's labels yourself, they are raw text."],
    ],
  },
  {
    v: "0.10.0", date: "2026-08-12",
    changes: [
      ["breaking", "`drawer({ open: true })` now traps focus, makes the background inert and closes on Escape. Use `specimen: true` for an always-visible example without those interactions. Confirmations interpret `open: true` the same way."],
      ["added", "`confirm()` adds a focus-trapped confirmation dialog over a scrim. It starts on the safe answer, and Escape cancels."],
      ["fixed", "Opening a drawer now places focus inside the panel after it becomes visible.", ["Drawer"]],
      ["fixed", "Closing stacked drawers or confirmations out of order no longer leaves the page inert."],
    ],
  },
  {
    v: "0.9.1", date: "2026-08-09",
    changes: [
      ["changed", "The npm package now includes the source-comment updates made after 0.9.0. Rendering and APIs are unchanged."],
      ["fixed", "Merging a version bump now creates a tag and release from the changelog and starts publication. PRs that change shipped files without a bump fail a check; a daily check reports npm/main drift older than a day."],
    ],
  },
  {
    v: "0.9.0", date: "2026-08-09",
    changes: [
      ["breaking", "The inline-icon reset now uses `svg:where(:not([width]):not([height]))`, reducing specificity from (0,2,1) to (0,0,1). Consumer icon rules that previously lost to the reset now apply, so custom icon sizes may change."],
      ["added", "`footer()`, `success()`, `successCheck()` and `wireSuccess()` can now be imported from the package root. They existed in the source but were missing from the entry point, so they could not be imported."],
      ["added", "`empty.css` is now included through `/inline`. Empty-state styles therefore reach users who load the inline stylesheet instead of the built stylesheet."],
      ["fixed", "The theme control now reports the current theme, not the theme a click would produce. This applies to both the glyph and accessible name; the name is rewritten whenever the state changes.", ["Topbar"]],
      ["fixed", "`--pink` now clears the surfaces on which it is drawn in both themes. In light mode, the live pill and info badge also now meet AA contrast.", ["Badge", "Callout"]],
      ["fixed", "Glow washes now use a tint of the colour they carry. Values that had drifted have been aligned again, and a test keeps them aligned."],
      ["fixed", "The danger navigation row is quiet at rest and uses `--pink` on hover. This matches the destructive-actions guideline."],
      ["changed", "Contrast tests now measure every story in both themes against its resolved background. Accepted failures are recorded with reasons."],
    ],
  },
  {
    v: "0.8.1", date: "2026-08-07",
    changes: [
      ["fixed", "The zebra table recipe now keeps its end cells inside the container border. A striped row therefore no longer runs into that border.", ["Table"]],
      ["fixed", "The homepage audience switcher now announces and behaves as a tablist. It uses roving tabindex, arrow keys and `aria-selected`."],
      ["fixed", "The Storybook toolbar selector works again, and the workbench no longer composes stories from outside the kit."],
      ["fixed", "Releases can publish again because `npm publish` now receives the tarball as a file path. Previously, npm received a bare `a/b` path, interpreted it as owner/repo shorthand, resolved a repository instead of the file, and failed with a public-key error."],
    ],
  },
  {
    v: "0.8.0", date: "2026-08-07",
    changes: [
      ["added", "React components are now available from `@apliteni/apliteni-ui/react`. The package includes Button, Badge, Card, Icon, Modal and DataTable, with their own stylesheets and stories. The vanilla kit is unchanged and remains the source of truth for tokens."],
      ["added", "Storybook now contains a Guidelines area, beginning with destructive actions. Each rule cites the kit lines that implement it, and a test fails the build when a cited line no longer matches its reference."],
      ["added", "Storybook now switches themes with one click instead of a dropdown."],
      ["fixed", "Light-mode Phoenix and Emerald are now darker to meet WCAG AA. Both previously failed contrast requirements as text and as a button fill."],
      ["fixed", "Danger uses `--pink` everywhere, and components now get colour from tokens instead of scattered literal values."],
      ["fixed", "Field errors are now connected to their fields, decorative icons are hidden from assistive technology, and every icon-only control has a name. The accessibility gates intended to catch these problems now run.", ["Inputs"]],
      ["changed", "The icon set now uses canonical Feather/Lucide glyphs throughout. The same idea therefore uses the same drawing everywhere."],
      ["changed", "Storybook was upgraded from 8 to 10, and Vite from 5 to 6."],
    ],
  },
  {
    v: "0.7.2", date: "2026-07-24",
    changes: [
      ["changed", "The package license changed from proprietary/UNLICENSED to MIT."],
    ],
  },
  {
    v: "0.7.1", date: "2026-07-24",
    changes: [
      ["fixed", "Table-row hover no longer touches the container border. `.ui-table--hover` now draws the highlight as an inset, rounded pill, with a few px of space from the edge, instead of a full-bleed rectangle. Dense/zebra ledgers keep their existing full-bleed tint."],
      ["changed", "Homepage Copy buttons now show a checkmark after success, instantly under reduced motion. Icon tiles have larger glyphs, and footer links have a visible hover state plus a link to apliteni.com."],
    ],
  },
  {
    v: "0.7.0", date: "2026-07-24",
    changes: [
      ["added", "A new accessible Tabs component is available through `tabs({ items, active, name })`. It renders a tablist and panels as a framework-agnostic HTML string, and you connect its behavior with `initTabs()`. It follows the full WAI-ARIA pattern, including roving tabindex, Arrow/Home/End keys, and `aria-selected` and `aria-controls` wiring. See the new Components → Tabs story."],
    ],
  },
  {
    v: "0.6.1", date: "2026-07-23",
    changes: [
      ["changed", "The theme toggle is now one compact icon-only switch. It uses a sun/moon button without \"Light/Dark\" text and keeps its `aria-label`, so the accessible name remains available. This affects `topbar({ theme: true })` and the site chrome."],
    ],
  },
  {
    v: "0.6.0", date: "2026-07-23",
    changes: [
      ["removed", "The unused public `aurora()` export and `.ui-bg-aurora` backdrop were removed. Ambient `.ui-glow` blobs, spotlight, accent wash, grid and dots remain."],
      ["added", "The homepage bento now shows more of the kit and separates its content into panels. It includes live Icons and Motion cells; each block has its own hue and no card hover."],
    ],
  },
  {
    v: "0.5.0", date: "2026-07-23",
    changes: [
      ["added", "Added a token-driven motion library with reusable effects for entrances, interactions, attention, and scroll reveals. The plain classes include entrances (`.m-fade-in`, `.m-slide-up/-down/-left/-right`, `.m-scale-in`, `.m-blur-in`), micro-interactions (`.m-lift`, `.m-press`, `.m-skeleton`), attention effects (`.m-pulse`, `.m-shake`, `.m-draw`), and staggered scroll reveals (`[data-reveal]` plus the optional `initReveal()` hook). The library is demonstrated in Foundations → Motion with a live token table and a Replay playground."],
      ["added", "Added one global `prefers-reduced-motion` rule that disables every animation and transition in the kit. This closes the previous gaps affecting the badge pulse and smooth scroll, while allowing one-shot animations to finish on their final frame."],
      ["changed", "Connected motion tokens to the Apliteni design-system vocabulary. Durations and easings now sync from design-system (`--duration-*` / `--easing-*`); the kit's `--dur-*` / `--ease` tokens alias those values, and new `--delay-1…5` tokens support staggered effects."],
      ["changed", "The landing page’s people-and-agents grid now uses separate coloured cells without card-level hover animation."],
    ],
  },
  {
    v: "0.4.0", date: "2026-07-21",
    changes: [
      ["added", "Added an ambient aurora background with drifting glow blobs and optional paper grain. The `aurora()` function reads accent tokens, so it automatically re-themes across Nebula, Phoenix, Ocean, and Emerald without per-app CSS. It supports full-bleed `fixed` mode and respects `prefers-reduced-motion`."],
      ["added", "`npm test` now runs every story through axe for WCAG 2.0/2.1 A and AA checks."],
      ["added", "Added the Apliteni seedling to the Brand page beside the kit prism. Both marks now include a size ramp."],
      ["fixed", "Fixed the WCAG A/AA violations reported by the accessibility panel. Every input now has a real label, listboxes have names, and the `select()` factory is available."],
      ["fixed", "Separated the consent-card brand lockup so the mark no longer touches the label. `.brand` is now self-contained outside the topbar."],
      ["fixed", "Included the aurora CSS in the inline and server-render bundles. It is now available through the `/inline` export and the site's `kit.css`, not only through the bundler entry."],
      ["changed", "Reduced the visual intensity of the Storybook manager chrome. Purple now works as a limited accent instead of filling the interface."],
    ],
  },
  {
    v: "0.3.0", date: "2026-07-21",
    changes: [
      ["changed", "Light `--bg` and `--surface` are now #ffffff, with adjusted neutral colours."],
      ["added", "Added the finance data-table treatment and semantic status badges to the kit. The table classes are `.ui-table--dense/--zebra/--hover`, with `__num` and `__code` cell classes."],
      ["fixed", "Improved light cards and table overflow on white backgrounds. Cards now use a hairline border and soft shadow to read as panels, while an overly wide table scrolls inside its card instead of extending beyond the corners."],
    ],
  },
  {
    v: "0.2.4", date: "2026-07-20",
    changes: [
      ["fixed", "Moved the active segmented pill inside its track and added a tighter `--shadow-seg` token. The previous heavy card shadow extended beyond the edge and looked like overflow.", ["Segmented"]],
    ],
  },
  {
    v: "0.2.3", date: "2026-07-20",
    changes: [
      ["added", "Added a gradient-bars busy loader to buttons. The button is disabled while its operation is in progress.", ["Button"]],
      ["added", "Added a centered Google-SSO sign-in with a glow and separate idle and signing-in states."],
    ],
  },
  {
    v: "0.2.2", date: "2026-07-20",
    changes: [
      ["added", "Added the `--accent-strong` token so primary buttons meet WCAG AA contrast requirements.", ["Button"]],
      ["added", "Added the `--seg-active-bg` token so the active segmented pill remains clear in dark mode.", ["Segmented"]],
      ["added", "Added a sign-in story that supports Google SSO only."],
      ["fixed", "Fixed card-grid alignment by moving spacing to `.ui-card-stack`. The child margin had leaked into rows and caused misalignment.", ["Card"]],
      ["changed", "Removed the automatically generated Storybook \"Docs\" pages. The intro wordmark now reads apliteni-ui."],
    ],
  },
  {
    v: "0.2.1", date: "2026-07-20",
    changes: [
      ["fixed", "The landing-page hero now has more space, larger feature icons and aligned preview cards."],
      ["changed", "Moved the version into a navigation pill and removed the Strategy footer link."],
    ],
  },
  {
    v: "0.1.2", date: "2026-07-20",
    changes: [
      ["fixed", "Enlarged the consent-scope icons and app-chip icons."],
    ],
  },
  {
    v: "0.1.1", date: "2026-07-20",
    changes: [
      ["fixed", "Kept the account menu hidden until the session is confirmed. It becomes visible when `.acct.on` is active."],
    ],
  },
  {
    v: "0.1.0", date: "2026-07-20",
    changes: [
      ["added", "Published the first release with tokens, components, and the deck theme."],
      ["added", "Added the Nebula, Phoenix, Ocean, and Emerald accent sub-themes in both dark and light modes."],
      ["added", "Added the Storybook workbench and the ui.apli.tech landing page."],
    ],
  },
];

// Component display name → Storybook story id (title kebab + first export).
// A name absent here renders as a plain, unlinked chip.
const COMPONENTS = {
  Table:     'components-table--finance-data',
  Badge:     'components-badge-status--badges',
  Avatar:    'react-avatar--hues',
  Button:    'components-button--playground',
  Card:      'components-card--variants',
  Callout:   'components-callout-toast--callouts',
  Confirm:   'components-confirm--playground',
  'React Confirm': 'react-confirm--danger',
  'React FilterBar': 'react-filterbar--adding',
  CommandPalette: 'components-command-palette--playground',
  Drawer:    'components-drawer--playground',
  Inputs:    'components-inputs--text-fields',
  Segmented: 'components-segmented-control--playground',
  Snippet:   'components-code-snippet--shell',
  StatBand:  'components-stat-band--playground',
  Switch:    'components-switch-checkbox--switches',
  Tooltip:   'components-tooltip--playground',
  Topbar:    'components-topbar--full',
  Feedback:  'components-feedback--default',
};

const STORYBOOK = (id) => `/storybook/?path=/story/${id}`;

const TAG = {
  added: { label: 'Added', cls: 'added' },
  fixed: { label: 'Fixed', cls: 'fixed' },
  changed: { label: 'Changed', cls: 'changed' },
  removed: { label: 'Removed', cls: 'removed' },
  deprecated: { label: 'Deprecated', cls: 'changed' },
  breaking: { label: 'Breaking', cls: 'breaking' },
};

// GitHub handle map — resolves a commit email to an avatar + profile.
// Unknown authors fall back to an initials chip and plain name.
const AUTHORS = {
  'artur.sabirov@apliteni.com': { handle: 'asabirov', name: 'Artur Sabirov' },
};

const initialsOf = (name) =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

// Parse `git log --format=%an%x09%ae` output into deduped, bot-filtered contributors.
export const parseContributors = (logText, authors = AUTHORS) => {
  const seen = new Map(); // email → { name, count }
  for (const line of logText.split('\n')) {
    if (!line.trim()) continue;
    const [name, email] = line.split('\t');
    if (!name || !email) continue;
    if (/\[bot\]/i.test(name) || /\[bot\]/i.test(email)) continue;
    const key = email.toLowerCase();
    const cur = seen.get(key) || { name, count: 0 };
    cur.count += 1;
    seen.set(key, cur);
  }
  return [...seen.entries()]
    .map(([email, { name, count }]) => {
      const a = authors[email];
      const person = a
        ? {
            name: a.name, handle: a.handle,
            url: `https://github.com/${a.handle}`,
            avatar: `https://github.com/${a.handle}.png?size=48`,
            initials: initialsOf(a.name),
          }
        : { name, handle: null, url: null, avatar: null, initials: initialsOf(name) };
      return { person, count };
    })
    .sort((a, b) => b.count - a.count || a.person.name.localeCompare(b.person.name))
    .map(({ person }) => person);
};

// Per-release contributor row: avatar (photo or initials) + handle/name chip.
export const contributorChips = (people) => {
  if (!people || !people.length) return '';
  const who = (p) => {
    const av = p.avatar
      ? `<img class="av" src="${attr(p.avatar)}" alt="" width="22" height="22">`
      : `<span class="av ini">${fmt(p.initials)}</span>`;
    const label = p.handle ? `@${fmt(p.handle)}` : fmt(p.name);
    return p.url
      ? `<a class="who" href="${attr(p.url)}">${av}${label}</a>`
      : `<span class="who">${av}${label}</span>`;
  };
  return `<div class="contrib"><span class="people">${people.map(who).join('')}</span></div>`;
};

const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

// tiny inline-code + backtick formatter (no external md)
const fmt = (s) => s
  .replace(/[&<>]/g, (c) => HTML_ENTITIES[c])
  .replace(/`([^`]+)`/g, '<code class="ui-code">$1</code>');

// Escape a value for use inside a double-quoted HTML attribute.
const attr = (s) => String(s).replace(/[&"<>]/g, (c) => HTML_ENTITIES[c]);

// Per-change component chips: known → Storybook deeplink, unknown → plain pill.
export const componentChips = (names) => {
  if (!names || !names.length) return '';
  const chip = (n) => COMPONENTS[n]
    ? `<a class="comp" href="${STORYBOOK(COMPONENTS[n])}">${fmt(n)}</a>`
    : `<span class="comp plain">${fmt(n)}</span>`;
  return `<span class="chips">${names.map(chip).join('')}</span>`;
};

export const isBreakingRelease = (r) => r.changes.some(([t]) => t === 'breaking');

const BREAKING_BADGE = `<span class="ui-badge ui-badge--breaking">` +
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>` +
  `Breaking</span>`;

// The newest and oldest releases, derived. Both badges used to be a `tag` an
// entry carried, and nothing cleared the old one — eleven releases claimed
// Latest at once on the live page. A badge that names a superlative has to be
// computed from the whole list, or it is a second copy of the ordering that
// drifts the moment a release is prepended.
// Derive release badges from the list instead of storing flags.

/** A version may carry a prerelease (`-rc.1`) or build metadata (`+build.1`). */
const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

/**
 * Order two versions the way npm does.
 *
 * A naive `split('.').map(Number)` turns a suffixed patch like `2-rc` into
 * `NaN`, and `NaN > 0` is `false` — so `0.241.2-rc.1` read as "not newer than
 * 0.241.1" and slipped past a gate that asked exactly that. Prerelease and
 * build suffixes order here: the prerelease of a later patch is newer than the
 * release before it, and build metadata never moves the version.
 *
 * @returns {number} negative, zero or positive, like a subtract.
 */
export const cmpVersion = (a, b) => {
  const left = SEMVER.exec(String(a));
  const right = SEMVER.exec(String(b));
  if (!left || !right) {
    // Not semver: keep the old numeric reading. Every entry the site renders
    // is plain semver, so this path only guards a value nothing should ship.
    const [pa, pb] = [String(a), String(b)].map((v) => v.split('.').map(Number));
    return (pa[0] - pb[0]) || (pa[1] - pb[1]) || (pa[2] - pb[2]);
  }
  for (let i = 1; i <= 3; i += 1) {
    const d = Number(left[i]) - Number(right[i]);
    if (d) return d;
  }
  // No prerelease outranks any prerelease of the same core version.
  if (!left[4] && !right[4]) return 0;
  if (!left[4]) return 1;
  if (!right[4]) return -1;
  const idsL = left[4].split('.');
  const idsR = right[4].split('.');
  for (let i = 0; i < Math.max(idsL.length, idsR.length); i += 1) {
    const l = idsL[i];
    const r = idsR[i];
    if (l === undefined) return -1;
    if (r === undefined) return 1;
    const numL = /^\d+$/.test(l);
    const numR = /^\d+$/.test(r);
    if (numL && numR) {
      const d = Number(l) - Number(r);
      if (d) return d;
    } else if (numL !== numR) {
      return numL ? -1 : 1;
    } else if (l !== r) {
      return l < r ? -1 : 1;
    }
  }
  return 0;
};

/** `{ newest, oldest }` version strings over a release list. */
export const marksOf = (releases = RELEASES) => ({
  newest: releases.reduce((m, r) => (cmpVersion(r.v, m.v) > 0 ? r : m)).v,
  oldest: releases.reduce((m, r) => (cmpVersion(r.v, m.v) < 0 ? r : m)).v,
});

// The always-visible line is capped here. 40 is the longest summary the prose
// already carries — a ratchet pinned at today's worst case, not a target: it
// admits every one of the 143 changes written so far (14-word median, 32 at the
// 90th) and refuses the next one that runs longer. Raising it is a decision
// somebody has to make on purpose, which is the point of it being a number.
export const HEADLINE_MAX = 40;

const wordsIn = (s) => s.trim().split(/\s+/).filter(Boolean).length;

/** Offsets just past each sentence end and each clause break, ignoring
 *  anything inside a `code span` so `--panel-md` and `0.15s` are not breaks. */
function breaks(text) {
  const ends = [], clauses = [];
  let tick = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '`') { tick = !tick; continue; }
    if (tick) continue;
    // A break needs whitespace after it: that alone rules out `0.15s`, `2.5.8`
    // and every decimal, with no list of exceptions to keep.
    if (!/\s/.test(text[i + 1] || '')) continue;
    const rest = text.slice(i + 1).trimStart();
    if (!rest) continue;
    if ('.?!'.includes(c)) { if (/^[A-Z`("“]/.test(rest)) ends.push(i + 1); }
    else if (':;—'.includes(c)) clauses.push(i + 1);
  }
  return { ends, clauses };
}

/** Split a change into the `what` the page shows and the `why` it folds.
 *
 *  Both halves are slices of the input — this compresses the page by choosing
 *  what to show, never by rewriting. `site/changelog.test.js` asserts that over
 *  every change in RELEASES: only separator characters may fall between them. */
export const splitChange = (text) => {
  const { ends, clauses } = breaks(text);
  const at = (cut) => ({
    headline: text.slice(0, cut).replace(/[\s:;—]+$/, ''),
    why: text.slice(cut).trim(),
  });
  let split = ends.length ? at(ends[0]) : { headline: text.trim(), why: '' };
  // A first sentence over the ceiling is one that swallowed its own
  // enumeration. Cutting at its first clause break moves the enumeration into
  // the fold rather than deleting it, which keeps the slices lossless.
  if (wordsIn(split.headline) > HEADLINE_MAX) {
    const c = clauses.find((p) => p < (ends.length ? ends[0] : text.length));
    if (c) split = at(c);
  }
  return split;
};

/** One change: the tag chip, the summary, and its component chips. The
 *  reasoning after the first sentence is not rendered — see the file header. */
const change = ([t, text, comps]) => `<li><span class="tag tag--${TAG[t].cls}">${TAG[t].label}</span>`
  + `<span class="chg">${fmt(splitChange(text).headline)}${componentChips(comps)}</span></li>`;

const REPO = 'https://github.com/apliteni/apliteni-ui';

/** Issue and PR refs a release closed, read out of `git log --format=%s` over
 *  its tag range. Derived from the history rather than written beside the
 *  entry, for the same reason the Latest badge is: a hand-kept list of numbers
 *  is a second copy of something the repo already knows. Ascending, deduped. */
export const parseIssues = (logText) => [...new Set(
  (logText.match(/\(#(\d+)\)/g) || []).map((m) => Number(m.slice(2, -1))),
)].sort((a, b) => a - b);

/** The refs row under a release's changes. Nothing is capped: a release that
 *  closed twenty-four issues says so. */
export const issueChips = (nums) => {
  if (!nums || !nums.length) return '';
  const one = (n) => `<a class="iss" href="${REPO}/issues/${n}">#${n}</a>`;
  return `<p class="issues"><span class="issues__label">Issues</span>${nums.map(one).join('')}</p>`;
};

export const release = (r, contributors, marks = marksOf(), issues) => `
  <section class="rel">
    <div class="rel__rail"><span class="rel__dot${r.v === marks.newest ? ' is-latest' : ''}"></span></div>
    <div class="rel__body">
      <header class="rel__head">
        <span class="rel__v">v${r.v}</span>
        <span class="rel__date">${r.date}</span>
        ${r.v === marks.newest ? '<span class="ui-badge ui-badge--live">Latest</span>' : ''}
        ${r.v === marks.oldest ? '<span class="ui-badge ui-badge--soon">First</span>' : ''}
        ${isBreakingRelease(r) ? BREAKING_BADGE : ''}
      </header>
      <ul class="rel__list">
        ${r.changes.map(change).join('')}
      </ul>
      ${issueChips(issues)}
      ${contributorChips(contributors)}
    </div>
  </section>`;

export const changelogMain = (contributorsByVersion = {}, issuesByVersion = {}) => {
  const marks = marksOf();
  return RELEASES.map((r) => release(r, contributorsByVersion[r.v], marks, issuesByVersion[r.v])).join('');
};
