# Overlays

## Modal

`Modal` holds a short form, a question that must finish before the user goes on, or an explanation
that the user opens from a button that names it. A record beside
its list takes a [drawer](#drawer), and a destructive question takes [`Confirm`](#confirm).

```tsx
<Modal open={open} title="Rename workspace" onClose={close}
  footer={<><Button onClick={close}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}>
  <TextField label="Name" defaultValue={name} />
</Modal>
```

**What the user sees.** A raised surface over a deep scrim, at most 96% of the viewport high. The
body scrolls and is a keyboard stop, so a keyboard reader can reach it with Tab and scroll it. The
title, the close control and the footer stay visible. The title is an `h2`. `initialFocusRef`
chooses the first focus. `size="sm"` gives a 360px panel for a short sign-in form. Without `size`,
the panel has the default wide size. While it closes, it keeps the title, the body and the footer
that it showed while open. So a form that clears its state on close does not change the panel's
height as it leaves. While the dialog is open, the page behind it is inert, but a toast in the
stack stays usable: a notice and its action take clicks and focus.

**An explanation with a picture.** `art` gives the split form: the body text and the footer on the
left, and the picture on the right. At 720px and narrower, the picture stands below the text and
above the footer. A string is the name of a kit illustration. Screen readers skip the picture. The
picture stands on `--surface-3` in light and on the sunken `--surface-2` in dark. The
panel is up to 860px wide, and the footer scrolls with the body. Put the facts in a `KeyValueList`
with `form="strong"`: each label is 13px medium, and each value is semibold in the strong ink.

```tsx
<Modal open={open} title="How payouts work" onClose={close} art="invoices"
  footer={<Button variant="primary" onClick={close}>Got it</Button>}>
  <p>Each working day we send the sales that cleared before the cut-off as one payout.</p>
  <KeyValueList form="strong" rows={[{ label: 'Cut-off', value: '17:00' }]} />
</Modal>
```

**On a phone.** At 560px and narrower, with a coarse pointer, each footer button has a 44px tap zone,
and the buttons keep their drawn size.

## Confirm

`Confirm` stops the page before a destructive action. When the user can confirm on the button
itself, use [hold to confirm](actions.md#hold-to-confirm).

```tsx
<Confirm open={open} title="Delete 3 invoices?" body="This cannot be undone." danger
  confirmLabel="Delete" cancelLabel="Keep" busy={deleting} onConfirm={remove} onCancel={close} />
```

It is an `alertdialog`. The safe action gets the focus and stands before the committing action.
`onConfirm` only reports the press. You save, show errors and close. The answers are the footer
buttons of a [`Modal`](#modal), with its phone tap zone.

## Drawer

`Drawer` shows or changes one record without leaving the list that opened it. A task with more than
one record takes a page. When a flow needs a drawer or a page: [Drawer](../../guidelines/drawer.md).

```tsx
<Drawer open={open} title="Invoice INV-1162" onClose={close} footer={<Button>Edit</Button>}>
  <DrawerSection title="Details">
    <KeyValueList rows={[{ label: 'Customer', value: 'Northwind' }, { label: 'Due', value: '14 Aug 2026' }]} />
  </DrawerSection>
</Drawer>
```

`side` is `right`, `left`, `top` or `bottom`. `size` is `sm`, `md`, `lg` or `xl`. From
the left or the right, the panel is 320, 420, 560 or 860px wide, and never wider than the screen. From
the top or the bottom, `xl` is as high as `lg`. The drawer is modal at each size, so the page behind it
is never usable beside it. `status` puts the state
of the record, such as one `Badge`, directly after the title. `headerActions` puts controls at the
end of the header, before the close button. `mark` puts a mark, such as a product logo, before the
title. Screen readers skip it, and the title stays the drawer's name. While the drawer closes, it
keeps the content that it showed while open, as a `Modal` does. While a drawer is open, the page
behind it does not scroll. A wheel on the scrim, or past the end of the body, leaves the page where it is.

**A drawer over a list.** While the drawer is open, give the row of its record `rowState` `current`
on the `DataTable`. The first focus goes to the first control in the body. In a long body that
control can be a field at the end, and the body then scrolls to its end. In that case, set
`initialFocusRef` to a control in the head, such as "Copy link". On close, the focus goes back to
the link that opened the drawer, and the page keeps its scroll place. The Project drawer showcase
shows this.

**A long title.** The title stays on one line. A long title ends in an ellipsis before the status,
and the status, the actions and the close button stay whole. A cut title is a Tab stop. On hover, on
focus and on a tap, it shows the full title in a readout below it. The dialog keeps the full title as
its name. If a focused title fits again, such as after the window widens, the focus moves to the
panel.

**What the user sees.** The panel slides in over a scrim. The body groups by heading.
`DrawerSection` puts a heading on a 1px line, and groups stand 32px apart. `KeyValueList` shows label
and value pairs, in one or two columns. A value stays beside its label. An icon button at the end of
a value, such as a copy button, stays on the value's line. Nothing in a drawer draws a card, a row
rule or an `<hr>`. The actions stay outside the scrolling body. Under reduced motion the panel does
not slide.

**Save next to the form.** The body takes only the height of its content. In a short drawer the
footer stands directly under the last group, so put the form in the last group and its Save in
`footer`. A long body fills the panel and scrolls, and the footer stays at the panel's end. The space
below the footer of a short drawer is the panel's surface.

**A key figure.** Put a `<dl class="ui-drawer__figure">` in a first group with no heading. Its `<dd>`
holds a `.ui-drawer__figure-value` at 23px, with a status badge beside it.

**A table in a drawer.** It takes the 13px text of the drawer, a semibold head and no lines between
rows. Its first and last columns line up with the drawer text.
For a long table, set `stickyHeader="parent"` on the `DataTable` and put it directly in a `DrawerSection`.
The drawer body is then the only scroll, and the table head stays below the drawer header. In a drawer
narrower than the table, the table moves sideways, and the headings, a toolbar and the other groups stay in place.
The Supplier drawer showcase shows a table in a drawer.

**Keyboard and screen reader.** A screen reader hears each label with its value. Escape that a
tooltip or a picker already used closes only that overlay. The next Escape closes the drawer.

## Account window

`AccountWindow` is an account area of several groups. An account area of only a profile and a few
preferences takes a Profile page and a Preferences page in the app shell, opened from the account
menu, with no second navigation column:
[Account and settings](../../guidelines/account-and-settings.md).

```tsx
<AccountWindow open={open} onClose={close} reader={{ name: 'Dana Reyes', email: 'dana@example.com' }}
  sections={[{ id: 'profile', label: 'Profile', icon: 'user', content: <Profile /> }]} />
```

You give the reader and the sections. The window draws the scrim, the close control, the section
title and the rail. `section` with `onSectionChange` controls the open section. `defaultSection`
leaves it to the window.

**What the user sees.** A window 1024px wide and 76% of the viewport high, with a rail of sections
and the reader at the top. The rail is a panel from the top edge to the bottom edge, with one line
toward the section. In dark its ground is the card, one step under the window. In light the window
and the card are both white, so the line and the full height show the panel. The open section has
the strong ink on a quiet fill, with no accent. When the section changes, the pane
mounts again, so a half-filled form does not follow the user. The rail is as wide as its section rows
plus its padding, for a short and a long name or email. A name or email that does not fit ends with
an ellipsis, and a readout shows its full text on hover and on keyboard focus. The readout opens above
the two lines, or below them when the view has no room above, and covers neither line. Each cut line has a
target at least 24px high. When the window itself has the focus, the ring is inside its edge.

At 560px and below, the window floats with a gap on each side and takes the full height of the
screen, so a section change does not change its height. On a phone the window opens on the section
and shows one section. Its head row holds a back button named Sections, the section title and the
close control. The back button opens the screen of sections, which holds the reader, the close control and the rail, with the open section
marked. The screen of sections fills the window with the panel's ground and draws no line. A press
on a section opens it.

**Keyboard and screen reader.** Each rail row is a button with `aria-current`. The section body is a
region named by the section title. On a phone, the back button moves focus to the marked section,
and a press on a section moves focus to the back button, because the screen change hides the
control that had the focus. When the focused control stays in view, the window moves the focus only
with `focusAfterAction`. In the wide window both columns show, so a press on a row keeps the focus
on the row. A cut name or email is a Tab stop. Escape closes an open readout first, and then the
window, from each screen.

## Tooltip

`Tooltip` shows a word or a value when the user rests on or focuses a mark, such as the name of an
icon button or the value of a chart bar. Do not put a value only in a tooltip. When a value may be in
a readout: [Charts](../../guidelines/charts.md).

```tsx
<Tooltip control text="Download PDF"><Button variant="ghost" icon="download" iconOnly>Download PDF</Button></Tooltip>
<Tooltip label="Revenue" value="€12,400" detail="August 2026"><span tabIndex={0}>€12.4k</span></Tooltip>
```

`label`, `value` and `detail` are the parts, and empty parts are hidden. `text` is a short form of
`label`. `placement` is `top` or `bottom`. Use `control` when the child is one control that names
itself: the readout then adds no Tab stop and no description. With `readoutFirst`, the first touch or pen tap on
the control opens the readout and does not run the control. The next tap runs it. A readout with no
words does not open, and it does not hold a tap.

**What the user sees.** A pointer that rests for 300ms opens the readout, and it closes at once when
the pointer leaves. Within 300ms after one closes, the next opens at once. The readout is in the top
layer, over a sticky cell. It stays inside the viewport, at least 8px from each edge, and moves with
a scroll or a resize. A word that is longer than the readout, such as an email, breaks onto the next
line. The readout opens above the mark, and below it when the view has no room above and more room
below. A scroll region around the mark does not change the side. It never moves anything else on the page. On a touch screen, a tap opens the
readout and does not also run the mark's action.

**Keyboard and screen reader.** Keyboard focus opens the readout at once, and the trigger gets it as
its description. Escape closes only the readout and keeps the focus on the trigger. The next Escape
reaches the dialog around it.

## Popover

`Popover` is a floating panel that opens from a trigger. The kit owns the panel, its place and its
keys. The app composes the rows, the read state, the count on the trigger and every word.

```tsx
<Popover ref={popover} label="Notifications" size="md" align="end" trigger={<Bell count={unread} />}>
  <Popover.Head title="Notifications" actions={[{ label: 'Mark all read', icon: 'checkCheck', onClick: readAll }]} />
  <Popover.Body>
    {items.map((n) => (
      <Popover.Row key={n.id} id={n.id} title={n.title} text={n.text} lead={<Icon name={n.icon} />}
        aside={n.time} quiet={!n.unread} onSelect={() => open(n)} />
    ))}
  </Popover.Body>
</Popover>
```

`label` is the accessible name of the panel. `trigger` is the content of the trigger button, and it
names the button. `size` is `sm`, `md` or `lg`, a small, medium or large panel. `align` is `start` or
`end`, and `side` is `below` or `above`. `open`, `defaultOpen` and `onOpenChange` control the panel.

| Part | The app passes | The kit does |
| --- | --- | --- |
| `Popover.Head` | `title`, and one or two `actions`: a label, an optional glyph and `onClick` | Lays out the title and the small ghost buttons. |
| `Popover.Body` | The rows | Scrolls under the head. |
| `Popover.Row` | `id`, `lead`, `title`, `text`, `aside`, `actions`, `end`, `quiet`, and `href` or `onSelect` | Draws the row of a menu panel: the grid, the hover ground, the focus ring and the tap zone. |
| `Popover.Foot`, `Popover.Empty` | Any content | Give the foot and the empty state their place. |

The kit writes no word in the panel. It keeps no read state, no count and no Archive. The ref gives
`focusRow(id)`, which moves the focus to the title of the row with that id, and `focusTrigger()`.
When no row has the id, `focusRow` does nothing.

**What the user sees.** The panel opens under the trigger. When the view has no room below and
more room above, it opens above. With `align="end"`, its end edge is on the end edge of the trigger.
The panel stays inside the view, and at 390px the page does not scroll sideways. The panel uses the
paint of the menu panel. A row takes the hover ground of a menu row and the kit focus ring, and
neither moves the row. A `quiet` row sets its title, its text and its aside in the muted ink. A row
without `quiet` keeps the full ink. A cut title or text shows in full in a readout, as a cut
[Dropdown](actions.md#dropdown) option does.

**Keyboard and screen reader.** The focus moves into the panel when it opens. The arrow keys, Home
and End walk the row titles and the controls in the rows. A field or a control with its own keys,
such as a text field, a select or a slider, keeps these keys. Tab leaves the panel in reading order,
and the panel closes. A row with `href` or `onSelect` is one tab stop, and each control in `actions`
or `end` is its own stop. On a coarse pointer, each has a 44px tap zone. Escape closes the panel
and gives the focus back to the trigger. An Escape that another part already handled, such as an
open tooltip, does not close the panel. The panel takes its Escape before a modal around it, so one
Escape closes only the panel. A press outside closes the panel and leaves the focus
where the press put it. A press on a toast keeps the panel open, so Undo works.
