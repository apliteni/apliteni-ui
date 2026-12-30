# Actions

## Button

`Button` runs an action. A list of actions takes a [`Dropdown`](#dropdown), and an action that the
user cannot undo takes [hold to confirm](#hold-to-confirm).

### Choose the button for its task

<!-- rule: button-task -->

**Rule:** Use a pill for a commitment, and a link button for a small action in a row or a group. A link button is a word in body ink with an underline.

**Why:** The underline is the kit's mark for a word that acts, so a small action needs no accent and no box. The accent and the filled pill stay with the one action that commits.

**Do:** Use Edit, Add, or Connect to open a reversible step for one row. Put the word at the end of its row or under the name of its group. Keep its ink under the pointer and let its underline grow to 2px. Use a pill for the final Save or Create. Use a link element for navigation and a button element for a local action.

**Don't:** Do not give a small action the accent, a chevron or a box. Do not use a link button for the main action, a payment, deletion, or another disruptive change. Do not mix forms among peer actions.

**Except:** Put several actions for one object in a menu. Use hold to confirm when the user cannot undo an action. A foot of a dialog or a dropdown keeps its ghost button, because a foot holds only actions. A name that opens its record stays a quiet link with no underline.


```tsx
<Button variant="primary" icon="download" busy={exporting} onClick={exportRows}>Export</Button>
```

`variant` is `primary`, `secondary`, `soft`, `outline`, `ghost`, `ghost-danger`, `danger` or `link`. `soft` is the
quiet grey fill with no edge and body ink. `outline` draws an edge and no fill, so an icon-only
control keeps a boundary on a flat ground. On hover, `secondary` and `outline` take the quiet grey
fill and keep their edge, and `soft` goes one grey step darker. None of the three shows the accent
at rest, on hover or when pressed. A press shrinks every variant to 98% and keeps its box in place, on touch too. It also steps the fill one tone, under a pointer too. A `soft` button's hover fill is already the pressed grey, so its press mixes a tenth of the body ink into that grey. A `link` has no fill to step. A `link` takes body ink and an underline, and under the pointer and when pressed it keeps its ink and its underline grows to 2px. Keyboard focus draws the kit's focus ring, as on every control.
`ghost` takes the same quiet grey fill and no edge on hover, as a field action's hover disc does. `ghost-danger` keeps the ghost's no-box rest and turns its ink `--pink` on hover and focus, for a quiet destructive button. `primary` takes the accent edge on hover, and `danger` takes its pink edge. A floating
dark panel takes `outline`, not `soft`, because the soft fill measures 1.04:1 on it. `size` is `xs`, `sm`, `md` or
`lg`. With no `size`, a button is 36px high, and 50px in [a form](forms.md#one-control-size-in-a-form). A stated `md` is 36px everywhere. `icon` puts a glyph before the label and `iconRight` after it. `leading` puts your own
decorative content before the label, and it wins over `icon`. `block` fills the row.

**Links.** With `href`, the button is an `<a>` with the button classes. Without `href`, it is a
`<button type="button">`. Refs and native attributes go to the element that it draws.

**Icon-only buttons.** With `iconOnly`, the glyph is the whole button. The button copies its string
children, or else its icon name, into `aria-label` and `title`. An `aria-label` that you set is also
the `title`, unless you set a `title`. With neither, it has no name. Earn a wordless button on the
Button labels page of the guidelines.

**Busy.** `busy` shows three pulsing dots in place of the label, and the button keeps its size and
the focus. Clicks, Enter and Space do nothing while it is busy. A status region announces the
progress and then the completion. `completionMessage` sets the completion words. Set
`completionMessage=""` when a form error or another live region announces the result. Under reduced
motion the dots do not move.

**Extra small.** `size="xs"` draws a 13px glyph in a target of at least 24×24px. A labelled xs
button grows to fit its label.

**Your props and the button state.** `className` adds to the kit classes. The button state wins over
your spread props: `aria-disabled`, `aria-busy`, the `data-btn-*` hooks, the `role` of a link, and
the `href` and `tabIndex` that a disabled or busy button removes. Space is blocked only on a
`<button>`, because Space scrolls the page on a link.

## Hold to confirm

React `<Button hold>` is for one primary or danger action that the user cannot undo, such as a send
to many people or the deletion of a workspace. An action that the user can undo, a routine save and
a form submit take a plain button. A link takes no `hold`.

```tsx
<Button hold variant="danger" onConfirm={deleteWorkspace}>Delete workspace</Button>
```

Put the action in `onConfirm`. The button calls only `onConfirm`: a click does not call `onClick`,
and the button never submits its form.

**What the user sees.** The user presses the button and holds it for 1000 ms. A fill grows from the
start edge. A primary button fills with `--accent`. A danger button stays quiet at rest and shows
`--pink` only while it is hovered, focused or held. If the user releases before the end, the fill
goes back to empty and nothing happens. A press shorter than 300 ms shows "Hold to confirm" above
the button. A slide off the button does not stop the hold. Under reduced motion the fill moves in
four 250 ms steps, and the hold still takes 1000 ms. A busy or disabled button does not hold.

**Keyboard and screen reader.** Enter or Space held for 1000 ms confirms, as a pointer does. Two
presses within 3000 ms also confirm, which is the path for a screen reader user. The button adds
the description "Hold to confirm, or press twice." after any `aria-describedby` of your own.

**Room on the screen.** The hint shows over the content above the button, so the button does not
move. Leave room for one line above the button. An ancestor with `overflow: hidden` clips the hint.
If a result replaces the button after the confirm, give the result the focus, and give its row a
minimum height of `--btn-height-md`, so the row keeps the height of an md button.

## Dropdown

`Dropdown` with `variant="select"` chooses one value from a list. With `variant="menu"` it holds a
list of actions. When a choice stands alone on its row and its options must stay visible, use
[`Segmented`](forms.md#segmented). A filter may keep its tiles beside other controls, with a
[toolbar separator](bars.md#toolbar-separator) before the next control. Any other choice beside a control
takes a `ghost` select, the quiet dropdown. When a dropdown must have a search field:
[Component choice](../../guidelines/component-choice.md).

```tsx
<Field label="Owner">{control => (
  <Dropdown {...control} variant="select" items={people} value={owner?.label}
    selectedValue={owner?.value} search={{ count: people.length }} onSelect={setOwnerById} />
)}</Field>
```

`items` is a list of rows. A row has `label`, and can have `value`, `description`, `icon`, `avatar`, `logo`,
`badge`, `muted`, `selected`, `disabled`, `aside` and `unread`. `'---'` is a separator. `sections` groups rows under
group labels, with space before each next group. `header` and `footer` add content above and below
the rows. `onSelect` gets the value and the row. `open`, `defaultOpen` and `onOpenChange` control
the panel. `disabled` turns the trigger off: no keyboard stop, no panel and the disabled paint.
`size="sm"` gives the trigger the [small control height](bars.md#toolbar), for a toolbar beside a small
search field.

**Pinned row.** `pinned` takes one row, such as Nobody, and keeps it under the list. The search never
hides it. It is an option of the list and the last stop of the arrow keys. When no row matches, an arrow
key goes to it. Enter, Space or a click picks it. With `multiple` it is one more row to check: it shows a
checkbox, a pick calls `onSelect`, and the panel stays open with the focus inside it. When to use it:
[Dropdown](../../guidelines/dropdown.md).

**Product mark.** `logo: { key, name, src }` gives a row a square mark of the avatar size. With no image, or
when the image does not load, the mark shows the first letter of `name` on a quiet square. The square
stays visible in the panel and in the trigger, also under the pointer. The trigger of a select shows
the mark of the chosen row. A row takes `avatar` or `logo`, not both.

**Several values.** `multiple` lets the user check more than one row. Each row shows a checkbox and
has the role `menuitemcheckbox`. You own the chosen rows: mark each one `selected`, and answer
`onSelect`, which gets the value and the row of each toggle. The panel stays open after a toggle, and
the focus stays on the row. Space and Enter toggle the row, and Escape closes the panel. The trigger
shows the first chosen value and a count of the others, such as "Missing unit +1". Its name starts
with that text and then gives each value that the count holds, such as "Missing unit +1, Missing
category". Under the pointer an empty box takes the strong edge. In forced colours a checked box
takes the highlight colours, and an unavailable box takes the gray text colour. On a touch screen
each row is at least 44px high. When to use it: [Dropdown](../../guidelines/dropdown.md).

```tsx
<Dropdown multiple ariaLabel="Missing" placeholder="Missing"
  items={fields.map(f => ({ label: f, value: f, selected: missing.includes(f) }))}
  onSelect={value => toggleMissing(value)} />
```

**Ghost trigger.** `ghost` draws the trigger with no edge and no ground at rest. It keeps the
chevron, the focus ring and the invalid edge. Off, it draws no box and shows the off ink. In a field
and as the first part of a table cell, its value, or the mark before it, starts on the column edge, and the pill hangs into
the room before it. The same holds where it starts a row: first in a toolbar, and on a phone first
in the title-row tools, under a full-width toolbar field, or stacked in a card row. A setting row
keeps its control beside the label. A trigger that a toolbar or a setting row wraps to a new line
for lack of room keeps its padding. In a row it stands on the centre of the first text line, so the row keeps its
height. Without `ghost` the trigger keeps its edge.

**Trigger count.** A glyph trigger shows a count as a band action does in the
[Page shell](page-structure.md#page-shell). Put a `Badge` in a `<span className="ui-dropdown__count"
aria-hidden="true">` in `triggerContent`. The count is a red pill with no ring on the trigger's
top end corner. Give the trigger a name that holds the count, such as "Notifications, 3 unread".
A glyph trigger outside the page shell, such as a bell on a page, takes
`triggerClass="ui-btn--ghost"`: no edge at rest, the edge under the pointer and the focus ring.

**What the user sees.**

- The trigger shows only the chosen value or the placeholder. Put the name of the control in a
  [`Field`](forms.md#fields) label, or give `ariaLabel`. For the name in a filter row, see
  [Filter bar](bars.md#filter-bar).
- The trigger has a quiet button's grey fill under the pointer, while pressed and while its panel
  is open. Its edge takes a field's hover edge, as a search field does, and shows no accent. In those states a ghost trigger has the same
  fill and no edge. A trigger that a product draws
  with no edge or no ground, such as a band control or the account block, keeps its hover fill.
  Under the focus ring the edge keeps its width and goes transparent, so focus shows one line.
- The panel opens below the trigger, and `direction="up"` opens it above. `align` chooses the edge
  of the trigger that the panel hangs from. The panel keeps that edge where it fits, and moves along
  the row where it does not.
- The panel stays inside the view, open and closed, and never makes the page wider. It keeps
  `--ui-dropdown-edge` from the edge of the view. Set that property to 0 for a panel flush with the
  edge. At 720px and below, the gap is the 16px page margin, or the safe area of the phone when that
  is wider.
- A React dropdown menu fits its longest option, up to 420px and within the view. A menu that is
  not a field keeps a 240px minimum width; the field menu keeps its own zero minimum and still
  fits its longest value within the field width. A long option shows one line with an ellipsis
  and keeps its height. A cut option shows its full text in a readout on hover, on keyboard focus
  and on a long press. The first Escape closes the readout. The readout opens above the option, or
  below it when there is no room above.
- With a mouse, the React menu search uses the medium control height and the option text size.
  On a touch screen, the 16px text uses the light font weight.
- An open panel is never taller than the room between the trigger and the edge of the view. It
  scrolls inside, and the wheel stops at its end. By default the panel stops at 300px, in the middle
  of a row, so the user sees that the list continues. `scroll={n}` asks for another cap in px. A
  panel with fewer rows keeps its content height.
- When the room is less than 120px, a panel that can go to the other side flips there. Otherwise
  the page can grow so that the user can scroll to the last rows.
- In a Modal or a Drawer, the panel opens below the trigger, over the body and its footer, and the
  body does not scroll.
- A closed panel adds no scroll room at the end of a page or a body. Closing a panel does not move
  the field while the user is still scrolled into the room that the panel needed.
- The panel follows its trigger when the page moves the trigger: a new layout, a sideways scroll, a
  transition or a font that loads late.
- A row names its item in the body weight, as a native list does. An unread row is the one
  exception: its title is semibold (see Menu panel parts below). A group label is 13px, bold and
  in muted ink, at 5.60:1 on the panel in dark and 6.11:1 in light under every accent. It sits on
  one even 8px step on each side, and lines up with the row names.
- The panel has an 18px corner, and each row stands 6px inside the panel edge with a 12px corner.
  A hovered row takes a quiet grey ground and draws no edge. The chosen row paints no fill: a check
  at the row's end, after its description and its status word, in the selected ink, marks it, and under the pointer it takes the grey as any row
  does (see the one selected style in [foundations](../foundations.md#elevation)). A focused row has the focus ring
  and no ground of its own. A destructive row turns `--pink` on hover and focus. In forced colours
  a separator stays a visible line, and the chosen row keeps the system highlight colours at rest,
  under the pointer and as the search cursor, and its focus ring takes the highlight text colour.
  In forced colours the search cursor row, in the list or pinned, has a 2px edge in the highlight
  colour. On a chosen row the mark is a 2px line in the highlight text colour, inside the fill.
- A panel that scrolls shows the kit's scroll bar (see Scroll bars in
  [foundations](../foundations.md#scroll-bars)). Its track stops short of the rounded corners.

**Muted or disabled.** `muted` marks a row that the user can still pick but that is no longer
current, such as an archived unit for a late invoice. Give it the state word: `muted: 'Archived'`.
The row keeps its name in body ink, shows the word in plain text after it, and stays in the
keyboard order. After a pick, the trigger shows `Cedar Studio (Archived)`. `disabled` marks a row
that the user cannot pick now. A disabled row keeps the body weight and takes an ink paler than the
group label: 3.88:1 on the panel in light and 4.14:1 in dark, under every accent. The arrow keys
skip it.

**Search.** `search` adds a text field above the rows. Typing filters the rows, and the focus stays
in the field. The match is anywhere in the label, without case or accents. Descriptions are not
searched, so put the words that a user types in the label. `search={{ count, noun }}` names the size
of the set, for example "Search 214 people". Each open starts with the whole list. A query with no
matches says so. A React dropdown menu keeps its width during search and measures again when its options change.

**Form panel.** Use `dialog={{ label, content }}` for fields instead of menu options.
The panel opens on the first enabled control. Tab stays in the panel. Escape returns focus to the trigger.

**Menu panel parts.** A `variant="menu"` panel, such as a notifications bell, has three parts of
its own (#970):

- `head={{ title, actions }}` puts the title at the start of the head and one or two small ghost
  buttons, with no edge at rest, at its end. The arrows reach the buttons before the rows. An action
  with `icon: 'checkCheck'`, `icon: 'gear'`, or `icon: 'plus'` is wordless, and its
  `label` is its name and its hover title. Set `closeOnClick` to close the panel before the action runs. Use `head` or `header`, not both. Under the pointer a
  ghost button in the panel takes a menu row's hover ground and no accent edge. The last head action
  and a ghost button in `.ui-dropdown__foot` hang their padding out, so their glyph or label lines up
  with the panel title, and each draws the inward ring, `--ring-scroll`. On a phone the last head
  action does not hang out, each head action reaches 44px, and the panel does not scroll across.
- `error={{ message, onRetry }}` shows the message with a danger glyph and a small primary Retry in
  place of the rows. Retry is a menu item, and the message is its description. Retry keeps the panel
  open.
- A panel with head actions, unread rows or rows with parts fits its widest row, up to 420px and
  the room in the view, so a title keeps one line where it can.
- A row with `unread: true` has a semibold title, the accent dot under its `aside` and the hidden
  words ", unread". It has no tint. `aside` is a short fact at the row's end, such as a time.
  In forced colours the dot stays in the text colour.
- A row with `actions` or `onArchive` is a row with parts. The row is no link and shows no hand.
  Its title is the link or the item that picks it, and its `description` stays plain text.
  `actions` puts one or two small buttons under the text, such as Accept and a ghost Decline.
  `onArchive` puts a wordless Archive at the row's end, on the title line. The arrows reach the
  title, the actions and Archive in that order. The row takes the hover ground while the pointer
  is on the title, and the title's focus ring. In forced colours its title, its glyph, Archive and Archive's focus ring
  take the highlight text colour. On a phone the title takes the row as its tap zone, and each button
  reaches 44px.
- A choice in a menu marks its chosen row as a listbox does: a check at the row's end and no fill.
  Under `selectedValue` every row is a choice. Otherwise a row is a choice when its `selected` is
  set, true or false. A choice is a radio item, and the chosen one is checked for a screen reader.
  A row action or Archive stays a plain menu item. Every row name starts on the row's own edge. Once a menu has a choice,
  every row keeps the check's room at its end, so the status words line up.

When a head action or Retry removes itself, the focus goes to the first row, or to the trigger when
no row is left. When a row action removes its own button, the focus goes to that row's title. When
Archive or a row action removes its row, the focus goes to the next row's title, else to the row
before it, else to the trigger. See [Dropdown](../../guidelines/dropdown.md) and
[Notifications](../../guidelines/notifications.md).

**Submenus.** For the Theme submenu of the `AppShell` account menu, see [Page shell](page-structure.md#page-shell).

**Text trigger.** `triggerClass="ui-dropdown__trigger--text"` draws the trigger as its words and the
arrow, in body ink and weight, with no fill and no edge at rest. Its words start on the text edge of
the surface. It is for a choice that reads as part of a line, such as a chart's range. The hover
edge, the focus ring and the disabled paint are the same as on every trigger.

**Your own rows.** `row` lets you draw each row, for example as a native `<button>` or a router
link. It gets the row and the props that the row must spread: the class, the role, `tabIndex`,
`data-dd-item`, the selected and disabled state, the click handler and `children`, the kit's own
row content.

**Keyboard and screen reader.** The arrow keys move between rows. Escape closes only the panel and
sends the focus to the trigger. A click outside also closes it. A select panel is a `listbox` of
options and a menu panel is a `menu` of menu items. With `search`, the panel is a `dialog`, because
a listbox may own only options. The focus ring of a row is drawn inside the row, so the panel edge
never cuts it. For the name of a trigger in a field, see [Fields](forms.md#fields). Outside a field, give
`ariaLabel`. A select trigger then has that name and its value, such as "Unit: Engine team". A
placeholder is not a name.

## Command palette

`CommandPalette` lets the user find a page, a record or an action and run it with the keyboard.
In the topbar layout, [`AppShell`](page-structure.md#page-shell) draws one. It must not be the only way to reach a
page.

```tsx
<CommandPalette open={open} onClose={close} groups={groups}
  onNavigate={(href) => router.push(href)} />
```

`groups` holds your items. An item has `id` and `label`, and can have `description`, `icon`,
`keywords`, `shortcut`, `badge`, `amount` and `href`. `badge` is a chip for a status; `amount` is
a plain-text figure such as a price, drawn beside the badge. Your product names the groups and the kinds of result.
A group heading has the look and the contrast of a [dropdown](#dropdown) group label. Every pick
calls `onSelect` with the item first. Then the palette closes, and a row with `href` goes to the
address: `onNavigate` sends a same-tab pick to your router, so the page changes without a reload,
and a Cmd- or Ctrl-held pick opens a new tab. `density` is `compact` or `roomy`. A `roomy` row shows its
`icon` in a round neutral disc: give a record result the glyph of its kind, and name the kind in the
group heading. `hint` shows the key legend under the list, off by default.

**Destructive rows.** After `onSelect`, an item with `danger` calls its `onConfirm`, and the palette
stays open, so open your [`Confirm`](overlays.md#confirm) there. A `danger` item without `onConfirm` is
disabled. An item with `disabled` cannot be picked.

**Ranking.** The palette ranks rows by how the query matches. A whole label beats a prefix, a prefix
beats a word start, a word start beats a substring, a keyword beats a note, and initials come last.
Groups take the score of their best row. Equal scores keep your order. When a server ranks the
results, pass `rank={false}` and use `rankGroups` from the root entry on the server, so both sides
rank the same way. `onQueryChange` gives you the query.

**Keyboard and screen reader.** Cmd+K or Ctrl+K opens the palette. Ctrl+K inside another text box is
left alone. The arrow keys move the active row and wrap at both ends. Enter runs the row, and Escape
closes the top overlay. Tab stays in the panel. Home and End move the text caret. The palette opens
empty, with the focus in the text box, and the focus stays there, over an inert page. It stands
above a drawer and below a confirm.
