# Forms

## Fields

`TextField`, `TextArea`, `SelectField` and `FileField` are the labelled controls of a form. `Field`
gives the same label, hint and error to a control of your own, such as a `Dropdown` or a
`DatePicker`. Do not use a placeholder as the label. One exception applies. A message box under a
title that names it can have no visible label. Its name then shows as the placeholder, and the box
takes ariaLabel, as SearchField does.

```tsx
<TextField label="Invoice number" hint="As printed on the invoice" error={errors.number} required />
<Field label="Due date">{control => <DatePicker {...control} mode="day" value={due} onChange={setDue} />}</Field>
```

**What the user sees.** The label stands above the control, then the hint. An error marks the
control invalid and stands before the hint, so a hint with consent, safety or legal words stays on
the screen. A required field shows a decorative marker, and the control has the native `required`
attribute. `TextField` takes `icon`. `FileField` takes many files from the picker, a
drop or a paste, and holds them in a list of two-line rows with a count and Remove all. `accept`
only filters the system picker, so check the file before you upload it.

**Text before and after the value.** `TextField` takes `before` and `after`: a short text inside
the field, such as `before="EUR"` or `after="per month"`. The names are not `prefix` and `suffix`,
because React's input attributes already hold `prefix`. The text is in body ink, and it goes to the
disabled ink with the field. The value starts or ends 8px from the text. A leading `icon` comes
first, then the text before the value. The control's description reads the text, so a screen
reader says "EUR" with the amount. A number field's `unit` is the same text after the value.

**Field actions.** `TextField` takes `action`: `reveal` shows and hides a password, `clear` empties
the field, and `copy` copies its value. The action is one glyph with no outline at the end of the
field. Its name is the verb and the label, such as "Show password", and it is also the pointer
title. The clear cross shows only while the field holds text, and a clear sends `onChange`. A
clear moves the focus back to the field, because the cross goes with the text it cleared. Reveal and
copy move the focus back to the field only with `focusAfterAction`; by default the
focus stays on their mark, and a direct tap on the field still focuses it. The copy glyph turns to a check for 2 seconds, and a status
region says "Copied" or "Copy failed". A disabled field turns its action off. A field with a text
after the value, or a `unit`, takes no action. On a touch screen the glyph has a 44px tap zone
inside the field. The field keeps the room of its action while no action shows, so it never
changes width, and a placeholder runs into that room. In Firefox a placeholder stops at the room.
Every other action next to a field keeps a worded button.

**Copy after a value.** `CopyButton` puts the same copy glyph right after a value that the user
cannot edit, such as an account number in a details list. `label` names what it copies, so
`label="Account"` gives "Copy account". The glyph stands 8px after the last word, on the centre line
of the text, and it never wraps to a line of its own. It adds no height to the value's line, so
the label stays on the value's first line. On a touch screen a details row with a copy glyph is
44px high, so two rows of copy glyphs keep their tap zones apart.

```tsx
<TextField label="Password" type="password" action="reveal" />
<KeyValueList rows={[{ label: 'Account', value: <>{account}<CopyButton label="Account" value={account} /></> }]} />
```

**`Field` with your own control.** The child function gets the `id`, `required`, `aria-invalid` and
`aria-describedby`. Spread them on the control. A dropdown or date picker trigger then has the label
and the value as its name. An example is "Due date, August 2026". In a `Field` with an error, the
trigger has the invalid edge.
In a field, a dropdown trigger has the height of a text input and keeps the pill corner. It fits its
longest option up to the field width, so a value change does not change its width. It also makes
room for each row's badge and check, so a row label in its panel stays on one line. A native select
has the same width rule, and keeps one height while a web font loads, so a hover does not move
the rows under it. A dropdown or a native select fits its longest option by default. `fill` on
`SelectField` or `Field` grows the control to its column's edge, as a text field
does. In vanilla markup, put one line for the placeholder and one for each option
in the hidden `ui-dropdown__fit` element. Each line holds the words and the option's badge or state
badge. Add a line with the shown words, such as "Cedar Studio (Archived)", for a muted option. A
long value stays on one line and ends with an ellipsis.

**Corners.** A one-line field has the 16px field corner. A text area and message box have the 24px
message corner. Cards and floating panels have the 12px surface corner. A dropdown panel has the
18px popover corner. Where supported, the field, message and surface corners use the squircle
shape. Other browsers use round corners. The popover corner is round in every browser.

**A list of options in `SelectField`.** The browser draws the open list, so the kit does not style
an `<option>`. For an option that the user can still pick but that is no longer current, write the
state word in its text: `<option>Cedar Studio (Archived)</option>`. Do not disable it. Name a group
with `<optgroup label="Studios">`, not with a disabled option.

**Keyboard and screen reader.** The component makes the ids and points the label, the hint and the
error at the control. The error has `role="alert"`, so a new error is announced and the focus does
not move.

**Room on the screen.** Put a form on a card, not on the page ground. A field is drawn by its edge,
and on the page ground that edge is too faint. See
[Colour and contrast](../foundations.md#colour-and-contrast). A filter bar is the one exception.

**An error on its own.** `FieldError` draws the field's error, alert glyph and all, under a control
that `Field` does not wrap, such as a `FileDrop` with no file yet or an action in a list. Give it an
`id`, put the `id` in the control's `aria-describedby`, and set `aria-invalid` on the control. The
error has `role="alert"`, as a field error does.

## One control size in a form

A form has one control height: 50px. A text input, a date input, a select, a text area's first
line, a field dropdown and a file field are 50px high. A button of the default size in a form is
also 50px high, with a 15px label. You do not set a size for this. A date input drops the browser's
extra wrapper padding, so it is the same height as a text input in Chrome.

The kit reads its own form parts: a `Modal`, a `Drawer`, a `Card` and the sign-in card. When one of
them holds a field, its default-size buttons take the large size. A `<form>` element of your own
does not start the rule. Put the form on a card, or give its buttons `size="lg"`.

These keep their own size in a form:

| Control | Size in a form |
| --- | --- |
| A button with `size="sm"` or `size="xs"` | The size it states. Use it for a compact group of its own, such as the actions of a `FileDrop` row. |
| A wordless button and a link button | Their own size. |
| A button in a `Toolbar` or a `FilterBar` | The toolbar's small size, so the group stays one row of equal controls. |

Outside a form, a button keeps the default 36px size. A card with no field, such as a report card,
keeps it too.

## Proposed value

`ProposedValue` is a select with a value that the app proposes and the user decides on, such as a
category that a rule found for a payment. With no proposal, use a [`Dropdown`](actions.md#dropdown).

```tsx
<Field label="Category">{control => (
  <ProposedValue {...control} items={categories} value={category} proposed={suggested}
    onChange={setCategory} onDismiss={dropSuggestion} />
)}</Field>
```

**What the user sees.** The part has three states:

- **Set.** `value` holds an option. A [ghost select](actions.md#dropdown) shows its label.
- **Proposed.** `value` is empty, and an enabled option has the `proposed` value. The label shows in
  a still two-ink gradient, from the accent to the info ink, followed by a check button and a
  dismiss mark. Every point of the gradient has at least 4.5:1 on the page, card and table grounds,
  in both themes under each accent. In forced colours the value shows in the system ink with a
  dashed edge.
- **Empty.** A ghost select shows "None". `none` changes the word.

The check calls `onChange` with the proposed value and opens no menu. The dismiss mark calls
`onDismiss` and shows "None" until `proposed` changes. A dismissed proposal that comes back after
another one shows again. After either act the focus goes to the select, because the check and the
dismiss mark go with the proposal. The menu has a None row
first, which calls `onChange(undefined)`. The None row uses the value `''`, so give each option
another value. `applyVariant="ghost"` draws the check with no outline, as the dismiss mark is drawn.
The default `secondary` keeps its outline. A proposal that no enabled option has shows the empty
state, so the check never sets a disabled option. A long value ends in an ellipsis, and its pointer
title shows it in full.

**Size.** In a `Field` the part has the height of a text input. Elsewhere it has the 32px size of a
row control, and as the first part of a table cell its value starts on the column edge. On a touch
screen, the check and the dismiss mark keep a 44px tap zone. The part stays on one line.
In a table, set the column's `width` to its widest state, the value with its check and dismiss mark,
so an act moves no column and no row.

**Keyboard and screen reader.** The proposed state is a group. In a field the label and the word
"suggested" name it. Outside a field it takes `ariaLabel` and then "suggested", and the select reads
`ariaLabel` and then its value. An invalid field keeps `aria-invalid` in each state. The check is
named "Apply" and the value, and the dismiss mark "Dismiss" and the value. Both names are also the
pointer titles.

## Search field

`SearchField` is the search box that starts a toolbar above a list. A form takes
`TextField type="search"` with a label.

```tsx
<SearchField ariaLabel="Search invoices" size="sm" value={query} onChange={(e) => setQuery(e.target.value)} />
```

`ariaLabel` is required, because no visible label names the field. `size="sm"` is the field above a
dense table. It has the [small control height](bars.md#toolbar), with `--text-sm` with a mouse and 16px
text on a touch screen, because iOS zooms into a field with smaller text. `width` sizes the whole
group, icon included, for a field that fits its expected input instead of growing across the toolbar
row. Give it a CSS width such as `24ch`. While the field holds text, a cross at its end clears it
and sends `onChange`. A clear puts the focus back in the field, because the cross goes with the
text; a direct tap on the field still focuses it.
The cross is named "Clear search". The kit hides the browser's own clear button.

## Query search

Use `QuerySearch` for a list search that reads typed filters, such as `state:open` and `@name`
for a person. Use [`SearchField`](#search-field) when a search reads only words.

```tsx
<QuerySearch keys={TASK_KEYS} value={query} onChange={setQuery} ariaLabel="Search tasks" size="sm"
  placeholder="Search tasks, state: or @name" />
```

`keys` gives each key, its other names, its values and a hint. A key with `kind: 'person'` also
reads `@name`, and its `self` value, such as Me, comes first after `assignee:`. `value` holds the
chips and the text in the field. Keep it in the URL, so a reload and a view change keep the query.
`parseQuery`, `readQuery` and `matchQuery` read the same query for the list.

**What the user sees.** The field offers the keys, then the values or the people. A menu row
shows its name and hint on one left edge, and the key's badge at the right edge. A chosen
condition becomes a chip under the field. Only a known key with a valid value, or a known
person, becomes a chip. Title words stay in the field and match the titles. An unknown key or
person gives no chip. A click on a chip's label puts it back in the field after the title words,
and its mark removes it. A side that holds OR goes in parentheses there, so the matches stay the
same. A query with AND, OR or a parenthesis stays one chip when each of its conditions is a
filter. A group with title words stays in the field. A query that does not read shows its
error under the field, with words that say what to change.
`peopleStatus` shows Searching people, or People did not load with Retry. The field reads the
last condition apart from the conditions before it, so `state:open @ma` offers people.

**Keyboard and screen reader.** The field keeps the focus. Up and Down move the active row and
wrap. Enter or Tab takes it. Enter with no active row makes chips of the known filters in the
text. Escape closes the menu, and a click in the field opens it again. Backspace in an empty field removes the last chip. On a
focused chip, Backspace or Delete removes it, and Escape goes back to the field. When people did
not load, Tab goes from the field to Retry and the menu stays open. Enter on Retry retries and
puts the focus back in the field. Removing a chip or pressing Clear all
also puts the focus back in the field, because the chip or the Clear all button goes with it. The
field is a combobox with a listbox, and the chips are a
group with a hidden legend.

**Room on the screen.** The panel opens under the chips, as wide as the field, and stops above
the bottom of the visible viewport. Its rows scroll. On a touch phone a chip's label and its
remove mark each reach 44px. The chip opens 11px between them, and the mark's layer takes that
room (`src/styles/tap-zone.css`, `.ui-query__chip`).

## Checkbox and switch

`Checkbox` is an option that the user turns on or off and then submits. `type="radio"` is one choice
of a few that all stay visible. `CheckList` groups options under a legend. `Switch` is a setting
that takes effect at once. `appearance="blocks"` on `CheckList` draws each option as a box, with its
`hint` as a second line inside the box.

```tsx
<CheckList legend="Notify me">
  <Checkbox label="Paid invoices" hint="One email for each payment" defaultChecked />
  <Checkbox label="Overdue invoices" />
</CheckList>
```

**What the user sees.** A resting box has the field fill and a 1px edge that is clear on the page,
a card, a menu and a hovered row. A checked box, a partial box and a checked radio keep the field
fill, and take a strong edge and a strong mark, with no accent. Under the pointer, the box and its
label are one target: a light grey fill, half the selected fill, shows behind both, checked or not,
and an unchecked box takes the strong edge. The fill does not cover the hint. A disabled option
shows no hover, and a touch screen shows none. In blocks, the whole box toggles the option, and a
block keeps its own hover. A chosen block has the grey selected fill and keeps its resting edge,
and the focus ring goes around the block. `Checkbox` has no `indeterminate` prop. Set the DOM property
through a ref, and the box shows a short dash. `hint` stands under the label and describes the box.
A disabled box has the disabled paint of every other control, and dims its hint.

## Range slider

`RangeSlider` picks one number between `min` and `max`, such as a balance. Use it when the facts
next to it change at each step, so the user sees the result while the handle moves. For an exact
number that the user knows, use a `TextField` with `type="number"`.

```tsx
<RangeSlider label="Balance" min={10000} max={250000} step={1000} value={balance} onChange={setBalance}
  format={euro} valueText={value => `${euro(value)}, estimated earnings ${euro(earnings(value))} in a year`} />
```

**What the user sees.** The label stands at the start and the value at the end of one line above
the track. `format` writes the value. The track is 8px high, and its filled part has the accent,
as an on `Switch` has. The handle is the round 24px knob of the switch. Under the pointer the
handle edge takes the accent. A press shrinks the handle and gives it the pressed fill. A
disabled slider has the disabled paint, and `hint` stands under it, such as the reason. A touch
screen shows no hover.

**Keyboard and screen reader.** The control is a native `input type="range"`, 44px high, so the
whole height is the tap target. Tab stops on it once, and the kit focus ring goes around the
handle. The track opens a gap of the ground around the focused handle, so the ring never
crosses the accent fill. The arrow keys move one `step`, Page Up and Page Down move 10 steps, and Home and End go
to `min` and `max`. A screen reader reads `valueText`, or the `format` text when there is no
`valueText`. Put the changed facts in `valueText`, because the visible value is not a live region.
With `hideLabel` the label and the value do not show, and the label is the name of the slider.
`onChange` gets a number.

## Date picker


`DatePicker` chooses a month, a range of months, a date or a range of dates. It has no time.

```tsx
<Field label="Period">{control => (
  <DatePicker {...control} mode="range" range={period} onRangeChange={setPeriod} max="2026-12" />
)}</Field>
```

`mode` is `month`, `range`, `day` or `day-range`. A single period uses `value` and `onChange`, and a
range uses `range` and `onRangeChange`. Values are ISO strings in the grain of the mode: `2026-08` or
`2026-08-14`. A value in the other grain still counts: a month in day grain is the whole month.
`min`, `max` and `disabledPeriods` block periods. `presets`, `locale`, `weekStartsOn` and `today` are
optional. `placeholder` is the trigger text while nothing is chosen, "Select a date" by default.
`ariaLabel` names the trigger and the title of the phone sheet. In a `Field`, the label of the
field is the sheet title, but `ariaLabel` wins over it. Outside a `Field` and without `ariaLabel`,
the placeholder is the sheet title.

**What the user sees.** The panel opens like a dropdown and holds a grid. The panel is as wide as
the calendar, also in a `Field`, so the month name and the weekday names keep one line. A blocked cell has a struck
label and refuses a press, but the keyboard can still reach it. A range covers everything between
its ends, also blocked periods. The current period has an accent hairline. Below 560px the panel is
a sheet from the bottom of the screen, which opens with the chosen period in view and the focus on
it. In a Modal, a Drawer or another body that scrolls, the panel opens over the body, its footer
and the edge of the dialog, as a [Dropdown](actions.md#dropdown) panel does. It opens above its trigger when
the whole calendar does not fit below the trigger and the view has more room above it. A list
needs only 120px, but a reader needs the whole calendar. When neither side of the trigger has room
for the whole calendar, it opens as the bottom sheet that a phone uses, at any width. The 300px height cap
of a list does not apply to the calendar. The sheet grows to show the whole calendar, up to the
height of the view less 8px, and it is never lower than its drawer size.

**Keyboard and screen reader.** The grid has one Tab stop. The arrow keys move between cells, and
Home and End go to the ends of the row. Each cell says what it is in its own name. Escape closes only
the calendar, and the next Escape closes the dialog around it. [Fields](#fields) gives the name of
the trigger.

## File drop

`FileDrop` uploads a file in a form or a panel. With `title`, it is the empty page of a list that the
user fills by upload. A file field that matches the other fields of a form is a `FileField`. When a
page uses a row, a region or a dialog: [File drop](../../guidelines/file-drop.md).

```tsx
<FileDrop label="Upload invoice" note="PDF up to 10 MB" accept=".pdf"
  file={upload} onFile={startUpload} onRemove={clearUpload} onRetry={retryUpload} />
```

You own the upload. `FileDrop` sends a chosen or dropped file to `onFile` and shows the `file` that
you pass back: `name`, `size`, `status`, `progress`, `error` and `retryable`. A file with no `status` is
uploading, so the kit never shows success that you did not report. `onFiles` gets every dropped
file. `multiple` lets the picker take more than one.

**What the user sees.** At rest, one row with the button that opens the picker and your note beside
it. A file becomes a bordered two-line row: a 40px type tile, then the name over its second line —
the size, or the word and percent while the upload is measurable — then Remove. A long name keeps
its extension. A done file shows its size only; an uploading file writes its percent beside a
full-width track; a refused file shows its reason on a line of its own under the name and the
actions. Remove shows when you pass `onRemove`. Retry shows only for an error you mark `retryable` —
a lost connection — and a too-large or wrong-type file shows Remove alone. The drop target shows
only while a file is over the region, over the content and not in place of it. Give the target its
words with `dropLabel`. Children of
`FileDrop` stand above the row, inside the same region, so a whole panel can take the drop. In a
parent that sizes to its content, the row is 420px wide or less. At a row of 352px or less the
type tile leaves.

With `title`, `FileDrop` is a dashed box with the title, the accepted types and an Upload button. The
button is the keyboard path, and a click on the box also opens the picker. A disabled drop accepts
nothing.

**A page that collects several files.** Pass `files`, and `FileDrop` keeps a dashed zone above
their list. The zone says "Drag files here or paste an image, or" with Choose files, and your note
stands once under it. Files arrive by drop, by the picker, and by paste while the focus is in the
part. A pasted image without a name becomes `pasted-image-1.png`, then 2 and 3. While a file is
over the part, only the edge and the words of the zone change, and the list stays in place. Above
the list, a count says "8 of 10 files, 5 uploading".

```tsx
<FileDrop files={receipts} limit={10} maxSize={10 * 1024 * 1024} accept=".pdf,.png,.jpg"
  note="PDF, PNG or JPEG, up to 10 files of 10 MB each." onFiles={startUploads}
  onCancel={cancel} onRetry={retry} onReplace={replace} onRemove={remove} onRemoveAll={clear} />
```

The zone checks each file before it reaches `onFiles`: the type against `accept`, the size against
`maxSize`, a name already in the list, and the room under `limit`. A refused file gets no row. An
error under the zone names the file and its fault, and the next add clears it. At `limit` files the
zone takes nothing and says "Limit reached. Remove a file to add another."

Each row shows the actions you pass for its state, and each action gets the file of its row. An
uploading row shows Cancel, a failed row Retry when `retryable` and Remove, and a done row Replace
and Remove. Remove is a quiet button that turns red on hover and focus.
Replace opens the picker for one file, checks it like an add, and gives you the old file and the
new one, so you put the new file in the old row's place. From 3 files, Remove all stands beside
the count and asks first: the question names how many files go and how many uploads stop, and the
safe answer Keep files has the focus. After a remove, the focus moves to
the next row, or to Choose files when no row is left.

You own the files and the undo. Show a `Toast` with an Undo of 8 seconds after a remove. When the
user presses Undo, put the file back with `restoreFile(files, file, at, limit)`. Pass the list as
it is at the Undo, not the list at the remove. If the list holds a file with the same name or holds
`limit` files, `restoreFile` returns your list unchanged and the fault, `duplicate` or `limit`.
Tell the user the fault in a toast. `FileDrop` cannot do this for you, because the file list and
the upload are yours. A status line that only a screen reader reads says when an upload is
cancelled and when a new file replaces an old one.

**A page that takes a file anywhere.** Put `.ui-drop--page` on `.ui-drop.ui-drop--area.is-dragging`
markup, and mount it only while a file is over the page. It is a fixed layer with the dashed accent
edge and an `EmptyState`, and it takes no pointer events. Your page owns the drag logic, and its
Upload button stays the keyboard path.

## Segmented

[Segmented or tabs?](../components.md#segmented-or-tabs) says when to use `Segmented`.

Use `Segmented` alone on its row. A filter, a choice that narrows the content, may share a toolbar
with other controls: put a [toolbar separator](bars.md#toolbar-separator) between its tiles and each control
beside them. Any other choice beside a control, such as a unit or a setting, uses a quiet dropdown: a
[`Dropdown`](actions.md#dropdown) with `variant="select"` and `ghost`, and `size="sm"` on a toolbar or a
title row. One exception: a wordless view switch of 2 options may stand beside a search.

```tsx
<Segmented label="Period" value={period} onChange={setPeriod}
  options={[{ value: 'm', label: 'Month' }, { value: 'q', label: 'Quarter' }, { value: 'y', label: 'Year' }]} />
```

`appearance` is `pill`, the default, which draws tiles, or `underline`. `multiple` lets the user
choose several tiles: `value` is then a list of values, and `onChange` gets the new list. An
option's `isNew` puts the new-item dot after its label. `size="sm"` makes the tile smaller. The
underline keeps one 13px type size in both sizes, so `size` does not change it. `block` fills the
row. `neutral` is a deprecated no-op kept for compatibility, and goes at the next major. An option's
`icon` draws a glyph before its label. With `iconOnly`, the glyph is the whole button, and the label
is its name and its hover title. The wordless choice draws a 32px tile around the 20px view icon,
which is larger than the 16px lead of a labelled option. Below the phone step it keeps a 44px tap
zone outside the tile, as the back link does. A small wordless switch on a toolbar is 32px, and on
a touch screen its tap layer gives 44px.

**What the user sees.** Each option is a square-cornered tile with a 1px edge. By default the
chosen tile has the grey selected fill, no edge and a semibold label, with no accent. It shows no
check. A chosen wordless option has the fill, so a view switch stays quieter than the field
and the main button beside it. When a product needs the accent, `accent` gives the chosen tile the
accent fill of a primary button. In vanilla CSS the class is `.ui-seg--accent`. The chosen underline tab is its
label with a 2px strong bar under it and no box. With `accent` the bar is the accent. Hover changes
only the ink. When the options do not fit, they wrap onto more rows, so the strip never makes the
column wider. A long label wraps inside its own option.

**Keyboard and screen reader.** One choice is a named radio group with one Tab stop. The arrow
keys move and choose, wrap at the ends and skip disabled options. Home and End go to the first and
last enabled option. With `multiple`, it is a named group of checkboxes: each tile is a Tab stop,
and Space or Enter turns it on or off. In forced colours the chosen option uses the system highlight colours.

## Theme choice

`ThemeChoice` is the theme control of a settings page. A bar takes `ThemeToggle`, and other
preferences take `Segmented`.

```tsx
<Card title="Theme"><ThemeChoice /></Card>
```

`label` names the group, `Theme` by default. The choice applies and is stored at once, as with
`ThemeToggle`, so the page needs no Save. In an [account window](overlays.md#account-window), put the same
`ThemeChoice` in a Preferences section under a Theme heading.

**What the user sees.** Three cards in one row at every width: System, Light and Dark. Each card is a
small picture of a page in that theme, drawn from the theme's tokens, with its name under it. System
is half light and half dark. The chosen card has a fill, and its name is in strong, heavier ink.
Hover gives another card half that fill. The first and last pictures sit on the card's text edges.
The fill extends 8 px into the card's padding. The focus ring extends 3 px more. So put the group in
a padded container, such as `Card`.

**Keyboard and screen reader.** One named radio group, with one Tab stop on the chosen card. The
arrow keys move and choose. The focus ring is the kit's band around the card, and nothing else. In
forced colours the chosen card's name takes the system highlight colour.

## Tabs

[Segmented or tabs?](../components.md#segmented-or-tabs) says when to use `Tabs`. When each choice is its own
address, use [`NavTabs`](page-structure.md#route-tabs).

```tsx
<Tabs label="Invoice" value={tab} onChange={setTab}
  items={[{ value: 'lines', label: 'Lines', count: 12, panel: <Lines /> }, { value: 'notes', label: 'Notes', panel: <Notes /> }]} />
```

It draws a tablist and the panel of the chosen tab. Content of the other panels is not mounted. The
tablist has one Tab stop, and a screen reader says "tab, 1 of 3". The arrow keys, Home and End move
between tabs and choose them.

An item's `isNew` puts the 8px accent dot after its label, and a screen reader hears "new". Set it
to `false`, not `undefined`, when the user opens the tab: the dot goes and its room stays, so the
tabs do not move.

## Step form

`StepForm` shows a form one step at a time, such as the details, the access and the review of a new
product. Use it for a short form with a fixed order. Do not use it for steps that a person can do in
any order. When to use its words: the [Wizard guideline](../../guidelines/wizard.md).

```tsx
<StepForm label="New product" step={step} onStepChange={setStep} steps={[
  { id: 'details', name: 'Details', content: <TextField label="Product name" size="lg" required /> },
  { id: 'access', name: 'Access', content: <AccessFields />, blocked: url ? undefined : 'Enter a product URL to continue.' },
  { id: 'review', name: 'Review', content: <KeyValueList rows={facts} /> },
]} action="Create" onAction={create} busy={creating} result={created ? { title: 'Product created' } : undefined} />
```

You hold the open step, and Continue and Back send the `id` of the step to show. Keep the values of the
fields in your state too, because a step leaves the page when another one opens. Continue checks the
fields of the open step as the browser does, and a field that is not valid keeps the step open. For a
check of your own, leave `step` as it is and show the error on the field. `blocked` is the reason why
the person cannot continue. Give the form an `id`, and the reason has that id with `-reason` after it, so
the field at fault can name it in `aria-describedby`. `description` adds one sentence under the step's
name. Set `busy` while the final action runs, and `result` after it succeeds. When it fails, turn `busy`
off and show the error in the step. `level` sets the heading level of the step's name, 2 by default.

**What the user sees.** "Step 2 of 3" stands over a bar, and one raised card under it holds the step's
name and its fields. The bar fills by finished steps, so it is empty on the first step. Back stands on
the left under the card and Continue on the right. The first step has no Back, and only the last step
shows the final action. A word stands at the end of the position line in two cases: Blocked, with the
reason under the fields, and Done. While the final action runs, it shows the busy dots and Back is off.
Then the bar fills and turns green, and the result takes the place of the fields and the actions.

**Motion.** After a step changes, the bar slides to its new width in 250ms, and the number and the
fields cross-fade in 150ms. The first screen does not move. Under reduced motion each change is one step.

**Keyboard and screen reader.** Enter in a field continues. After each step and after the final
action, the focus goes to the heading in the card, unless it was outside the form. A screen reader hears
the position and the step's name, a block with its reason, the final action in progress, and the title of
the result. The bar reads as "Completed steps, 1 of 3 steps complete". The words come from
[Kit words](page-structure.md#kit-words).
