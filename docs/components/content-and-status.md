# Content and status

## Card

`Card` groups the content of one topic on a surface: a form, a table, a chart or a setting list. Do
not put a card in a card, and do not use a card only to add space.

```tsx
<Card title="Payments" sub="Last 30 days" tools={<Button size="sm" variant="ghost" icon="download" iconOnly>Download PDF</Button>}>
  <PaymentsTable />
</Card>
```

`title` is a heading one level under the page's: an `h2` by default, and `level` moves it to
`h3`–`h6`. `elevation` is `soft`, `raised` or `flat`, and it sets the card's box. `variant` is
`accent` or `live`, a tinted surface without a coloured edge. `rows` is `lines` or `space`, and
it sets what separates two rows. `headLine` draws a line under the title row. `pad="sm"` gives
less vertical space, and `pad="lg"` makes a centred landing card. `icon` adds a title chip. `href`
makes the whole card a link. A link card casts a deeper shadow on hover and shrinks to 98% while pressed. It never moves, and a touch screen shows no hover. `tools` puts small controls at the end of the title row, centred on
the title line. On a touch phone the tools stand `--tap-gap` apart. [Chart](tables-and-figures.md#chart) says which of
its controls stands there.

**Card levels.** Name the level of each card. Each level looks the same in both themes, except
the shadow, which only light casts.

| `elevation` | Class | What the user sees | Use it for | Do not use it for |
| --- | --- | --- | --- | --- |
| `soft` | `.ui-card--soft` | The fill and one soft line. No shadow. | A block of an overview that stands beside other blocks: a chart, a short list, a summary. | The list or the form that is the page itself. |
| `raised` | `.ui-card--raised` | The fill and the line. Light adds a faint short shadow. Dark draws a stronger line. | The head of a detail page above its list, or the one prompt of a page. | Each card of a page, or a list. |
| `flat` | `.ui-card--flat` | No fill, edge or shadow, and no inset. | Content that is the page itself, such as the groups of a settings page. | A group beside a boxed card in one row. |

The text of a soft card and of a raised card starts 24px in from the card's edge, and the card
does not hang outside its container. So nothing moves when the theme changes, or when a card
changes between the two levels. A tinted card takes `soft` or `raised`. A card that names no
level keeps its box from before the levels: its fill and its edge in both themes, and a faint
short shadow in light. For a stat tile, see [Stat bands](tables-and-figures.md#stat-bands).

**The title's step.** The title of a soft or raised card stands 8px, `--space-2`, over what it
names, also when its rows have lines. A title row with tools stands 24px, `--space-6`, over it.

**A flat card.** `elevation="flat"`, or `.ui-card--flat`, groups the content with space alone, in
both themes. Its title, its rows and a table in it start on the column edge, as the page title
does. `pad="sm"` and `pad="lg"` do not give it an inset. A flat card is not tinted, so it does not
take `accent` or `live`.

**Flat groups on a page.** A flat group stands 32px, `--space-8`, from the block above it and
from the block below it. Its title is a group title, the `section-title` rank, with a 1px
`--border` line under it. What follows the line stands 12px, `--space-3`, under it: a row, a
field, a `ThemeChoice`, a table or a paragraph. The band of a first open row meets the line, so
its text stands the same 12px under it. A description
under the title takes the line instead. Put a flat group above or below a boxed card, not beside
it. Two boxed cards keep 20px between them.

**The header line.** `headLine`, or `.ui-card__head--line` on the title row, draws a line under
the title row from card edge to card edge. The title row is then 56px high, and the body starts
24px under the line. Use it when the title row holds a tool for the whole card, such as Hide. A
card with no body draws no line. In a flat card, the line runs the column width.

**Rows.** `.ui-card__row` holds a label and its value or control. `rows` sets what separates two
rows, in both themes.

| `rows` | Class | What the user sees | Use it for | Do not use it for |
| --- | --- | --- | --- | --- |
| `lines` | `.ui-card--rows-lines` | A line between two rows, from text edge to text edge. | Rows that a reader compares down a column: records, or labels with a value at the far end. | A short list that a reader takes in at one look. |
| `space` | `.ui-card--rows-space` | No line and no row padding. 12px, `--space-3`, separates two rows. A row with a control is at least 32px high. | A list of 5 rows or fewer: labels with their values, or rows that each hold a control. | A long list of records. |

Rows that name no `rows` keep their separators from before the layouts: a line in dark and no
line in light.

A row keeps its label beside its value while the label has at least 8rem (128px). In a narrower
row the value moves under its label as one block, so the label does not wrap word by word. On a
screen 560px wide or narrower, every row stacks, except a setting row and an open row: a value stands 4px under its label, and a button
or a switch stands 20px under it, clear of the text. A value that is text, a plain link, a select
or a text field takes the 4px. In the app shell, `.ui-app__main`, at 720px or narrower, a row
keeps the shell's own 12px. A row that ends in a `.ui-card__glyph` keeps the glyph at its end at
every width, and its content wraps its own text.

The second line of a row, `.hint`, is body text, `--text-base` in body ink. The caption
under a figure stays 13px. `.ui-card__end` holds a row's value and its actions side by side, 16px
apart.

**Row actions.** A small row action, such as Edit, Add or Connect, is a link button:
`variant="link"` with `size="sm"`. A commit, the main action and a disruptive action are pills.
See [Choose the button for its task](actions.md#choose-the-button-for-its-task).

**Add to a group.** A round icon-only `plus` button at the end of a group's title row adds one
item to that group. Use it only beside a group title that names what it adds. Name it in full,
such as "Add account", in `aria-label` and `title`.

**Sections.** `CardSection`, or `.ui-card__section`, splits the body of a boxed card into parts
of different kinds, such as a figure, a list and a footer. A line from card edge to card edge
divides two sections, with 24px above it and below it. `title` gives a section a group title,
an `h3`. A section follows the `rows` of its card, or it takes its own `rows`. Cards with
sections in one row take one height, and the last section of each stands at the card's end. Do
not split a flat card into sections. Make two flat cards.

```tsx
<Card title="Money in" elevation="soft" rows="space">
  <CardSection><Figure /></CardSection>
  <CardSection title="Top sources"><TopSources /></CardSection>
  <CardSection title="Last 3 months average"><Average /></CardSection>
</Card>
```

**A table directly in a card.** A table wider than the card scrolls sideways inside the card, and
while it overflows the card is a named keyboard stop. `scrollLabel` names it, as it names the
[table's scroll region](tables-and-figures.md#data-table). Below 560px the card has no scrollbar. A control in the card that takes the focus by keyboard or by script scrolls fully
into view with its focus ring.

**A card that ends at its content.** `.ui-card--fit` ends the card at the width of its content, such
as one table. When the content is wider than the column, the card takes the full column width and
the content scrolls inside it. The card is as wide as the column in both themes.

**Setting rows.** A setting row keeps its choice on one line beside its label when it fits. On a
phone, the control stands under its label and hint, the first tile's edge on the row's text edge,
and tiles that do not fit go to a second row. `ui-card__row--tight-choice` has no effect now.
`ui-card__row--setting` keeps a label and one short control, such as a select, side by side
while the label has at least 8rem (128px), also on a phone. The control takes a third of the row,
and half of it at 560px or narrower. In a narrower row the control drops under its label whole.
Put the label in a `<label class="lab">` that names the control.

**Facts in setting rows.** `KeyValueList` with `form="settings"` draws its rows as card rows. Put
it in a `Card` with `rows="lines"`, one card for each group of a settings page. The page holds no
field, switch or Save button. Each row has a `label` and a `hint` at the start. The `value` stands
as text in a second column, and the row's link stands under it. On a phone the value
stands under the hint. An array `value` shows one line for each item, such as an address or a list
of emails.

```tsx
<Card elevation="flat" title="Account" rows="lines">
  <KeyValueList form="settings" rows={[
    { label: 'Display name', hint: 'Other people see this name.', value: name, onSave: saveName },
    { label: 'Legal name', value: 'Sam Rivera', locked: 'Support changes it.', onRequest: sendRequest },
    { label: 'Password', mask: '••••••••••', onEdit: openPasswordModal },
  ]} />
</Card>
```

- `onSave` puts an Edit link under the value, or Add when the row has no value. The link opens a
  `Modal` with a form. Its title names the fact, such as "Edit display name". The form holds one
  field with the row's label and hint, and the footer holds Cancel and Update.
- `type`, `inputMode` and `autoComplete` go to the field, so that a phone shows the right keyboard
  and fills a known value. `multiline` makes the field a `TextArea`. Enter updates, and
  Shift+Enter adds a new line.
- `parts` gives a fact of several parts, such as an address, one field for each part. A part with
  `options` is a select. A part with `width` set to `half` or `third` takes that part of the form,
  and the next short part stands beside it. At 560px or narrower each part takes the full width.
  `onSave` gets the typed text, and the text of each part in order.
- Escape and Cancel close the modal with no change. After Update or Cancel, the focus goes back to
  the link.
- To keep the modal open with an error line, return the error text from `onSave` at once, or throw
  an `Error` with that text.
- Otherwise Update closes the modal at once. Put the new value in `rows` before `onSave` returns.
  While the promise that `onSave` returns waits, the line of the link says "Saving…", and then
  "Saved". A promise that ends with an error text or rejects shows "Error: Not saved." and Retry
  on the same line. The row keeps the new value. Retry sends the same value again, and the focus
goes to the row's link, because the Retry button goes with it.
- The modal shows only an error that `onSave` gives at once. An error that comes later, from the
  promise, shows only on the row, because the modal is closed. Check a value that the screen can
  check before `onSave` returns.
- The status is a live region and keeps the row's height. A new save of the row replaces its
  status, and the row ignores the answer of an earlier save. The row itself shows no toast.
  After a setting saves, show a "Saved" notification in the stack. Give each setting a key,
  so "Saved" replaces an earlier "Not saved" for the same setting.
- `locked` puts an info button after the label. The button opens the note under the hint, and
  Escape or a press outside closes it. The row has no Edit link.
- `onRequest` on a `locked` row adds Request change. It opens a modal with one empty field and
  Send request. Send request waits for the promise, and keeps the modal open on an error. After
  the request, show a toast.
- `mask` with no `value` is a secret: the row shows the mask, and the page never has the value.
  The link says Change. `mask` with a `value` shows the mask, a show glyph shows the value, and a
  hide glyph hides it again. `copy` puts a copy glyph after the value.
- `onEdit` lets your screen own the modal, for a list or a group of switches, check boxes and
  radio buttons. Show the group as short lines, such as "A summary email every week". Set
  `status` to `saving`, `saved` or `failed` from your save, and give `onRetry`.
- A row with no value and no link shows a dash.

**An open row.** `ui-card__row--open` makes a whole row one link or button that opens its record,
such as a modal, a drawer or a detail page. Use an `<a>` or a `<button>`, with `<span>` parts inside. Its
end, a `.ui-card__end` with a status or a `.ui-card__glyph`, stands on the row's end edge at every
width. The row is one keyboard stop with the focus ring. Under the pointer the row takes the band
of a hover table in a card: `--surface-2`, or `--surface-3` in light so a neutral badge keeps 4.5:1, 16px past the text edge on each side, 12px at 560px or
narrower, with `--radius-md` ends. The text stays on the text edge, and in a flat group the band
reaches into the page's margin. A line between open rows runs from text edge to text edge, and a
hovered row drops it. Keep an open row to its name and one line that tells it apart, and put the
rest in the record that it opens.

**A row glyph.** `.ui-card__glyph` is a muted mark at the end of a card row, such as the chevron that
opens a detail page. It is 18px with a 2-unit stroke, so it clears the glyph floor. A granted check
is the bare `check` glyph in body ink. `.ui-link--quiet` is a name in the row that links to its
detail page: body ink at rest, and the same ink with a 1px underline under the pointer.

**A soft line between blocks.** The class `ui-hairline` draws a straight line across the column width
on the block's top edge, with one inner gap of air under it. Use it above a closing block, such as a
revoke or delete area, and between tight page blocks, such as a row of figures and the filter row
under it. The line is `--border` in light, on a block that draws no box, such as a flat card. A
boxed card is already separate, so it draws no line. Dark draws none.

**A document in a card.** Wrap a `.ui-toolbar` and a `.ui-table-scroll` in `.ui-card__viewer`, and
give the document `.ui-card__page`. The toolbar is a slim row between two lines. The page is a white
sheet with dark text in both themes, with A4 proportions at the least. For a document on a bare
full-bleed backdrop instead of a card, use `.ui-document-ground`.

## Movable card

Use `MovableCard` for one record that a person moves to another column, such as a task on a
board. Use a [table](tables-and-figures.md#data-table) for records that a person compares.

```tsx
<MovableCard label="Update the vendor list" action={<TaskMenu … />} held={held === id}>
  <MovableCard.Facts><Badge>To do</Badge></MovableCard.Facts>
  <MovableCard.Title><a href="/tasks/T-118">Update the vendor list</a></MovableCard.Title>
  <MovableCard.Facts>
    <span><Avatar personKey="lea" name="Lea Brandt" />Lea Brandt</span>
    <MovableCard.End><span className="ui-eyebrow ui-status--warn">3 days late</span></MovableCard.End>
  </MovableCard.Facts>
</MovableCard>
```

**Parts.** The card has three parts, and the app orders them. `MovableCard.Title` is the
heading, at the card's `level`. `MovableCard.Facts` is a row of facts, such as a status, a date
and a person, 12px apart and centred on one line. The row wraps when the column is narrow, and it
never clips or scrolls sideways. A long word, such as a long surname, breaks inside its fact, and
the facts in `MovableCard.End` wrap too. A fact that holds a mark and its text, such as an avatar and a
name, keeps them 8px apart. `MovableCard.End` pushes its facts to the end edge of the row, in a
left-to-right page and in a right-to-left page. Put it last, so that it stays on the last line
of a wrapped row. A card can hold more than one facts row, above or below the title. The kit has
no property for a label, a date or an avatar. Do not show the fact that names the column: a
status column shows no status, a person column shows no person, and a date column shows no date.
`title` stays: it puts the heading first, and the children follow it.

**What the user sees.** The card keeps its fill, edge and shadow in both themes, also on the light
page. The edge darkens under the pointer and turns accent while pressed. The title link shows no
underline in each state. The card edge under the pointer and the focus ring are its cues.
`action` stands on the centre of the first title line, also when a facts row comes before the
title. A facts row above the title takes the full width of the card. Draw its menu as a ghost button, with
`ui-btn--ghost` on the trigger. On a touch screen, the menu button takes a 44px tap zone
(`src/styles/tap-zone.css`). The title and each part under it, such as a row of facts and a
status badge, stand 8px apart, and a badge keeps its own width. While a person moves the card,
`held` leaves its place as an empty sunken slot with a dashed 1px `--muted` edge, so the slot shows
on the lane too.
`CardSlot` is a dashed accent slot that marks where the card lands. Give the copy that follows the
pointer `ui-card--lifted`, so it stays fixed above the page and takes no pointer.

**Keyboard and screen reader.** The card is one Tab stop, named by `label`, and the browser can
drag it. The page owns the move: mouse drag, a long press and drag on touch, and the same moves
in the card's menu for the keyboard. Say the target in a live region, because the slot has no
text. A move from the menu unmounts the card in its old column, so focus the menu button of the
moved card after it renders (`react/src/showcases/Tasks.tsx`, `refocus`).

**Room on the screen.** Put the columns side by side in one sideways scroll region. A column
never wraps under another. The region is `.ui-card-board`, with `role="region"`, a name and
`tabIndex={0}`. It takes the inward scroll band on keyboard focus. At 560px and below it shows
no scrollbar, as a table's card does. A column's title row stands 8px above its lane, so the first card sits 21px under the
title row, inside the lane's 1px edge and 12px padding. Keep the
gap between two cards wider, such as 12px, and between two columns wider again, such as 24px, so each title
groups with its own column.

**The column lane.** Put the cards of each column in `.ui-card-board__lane`, under the title row.
The lane is a sunken panel in `--surface-2`, with a 16px corner and 12px of padding, and it sets
the 12px gap between two cards. Make the column a flex column, so that its lane reaches the bottom
of the tallest column. A lane is at least 128px high. No text sits on the lane: the title and the
count stay above it on the page surface. An empty column shows the empty lane and the count 0, and
says "No tasks" to a screen reader only. While a card is over a column, give its lane `is-over`,
which draws a dashed 1px accent edge inside the lane. In forced colours the lane shows a 1px edge.

## Choice card

Use `ChoiceCard` for two or three ways to do one task, when a picture tells the ways apart, such as
Upload files, Forward by email and Invite your accountant. Put the cards in one `ChoiceCards` row.
For options of one setting, use a [`CheckList`](forms.md#checkbox-and-switch) with blocks.

```tsx
<ChoiceCards>
  <ChoiceCard title="Upload files" badge={<Badge variant="success">Ready now</Badge>} art="invoices"
    facts={['PDF, JPG and PNG files', 'Up to 50 files at one time']} primary action={{ label: 'Upload', onSelect: upload }} />
  <ChoiceCard title="Forward by email" art="inbox" facts={['No file limit']}
    action={{ label: 'Get the address', onSelect: showAddress }} link={{ label: 'How it works', href: '/help/email' }}
    blocked={onStarter ? { reason: 'Email import is not in the Starter plan.', link: { label: 'See plans', href: '/plans' } } : undefined} />
</ChoiceCards>
```

**What the user sees.** Each choice is a soft card. `art` stands first, on an accent-tinted band
across the top of the card. A string names a kit illustration, as in `EmptyState`. Any other node,
such as an `Avatar`, is drawn as it is. The title, which is an `h2` unless `level` says otherwise,
stands on one line with its `badge`. Up to 3 `facts` follow as plain lines. A fourth fact does not
show. `action` is a secondary button, or the primary button with `primary`. Give `primary` to the
first card only, so that the row has one primary action. `link` is a link button after it. The
actions stand at the end of the card, so the cards of one row end on one line. With `blocked`, the
card shows its reason and one link in place of the actions. A card with no actions, such as a
preview beside a form, shows no action row. Set `busy` on an action while its work runs, as on a
kit `Button`. The action keeps its label and its place.

**Keyboard and screen reader.** The card is not a control and takes no Tab stop. Only its buttons
and links take a press, with their own focus ring, hover, pressed and disabled states. Tab reaches
them in reading order. Each card is an `article` that its title names. The picture is hidden from
assistive technology. `onSelect` runs on a click. A button action also takes Enter and Space. An
action with `href` is a link, so it takes Enter, and Space scrolls the page. `onSelect` never runs
on a `disabled` or `busy` action. A busy action keeps its Tab stop and reports `aria-busy`.

**Room on the screen.** `ChoiceCards` puts each card in a column of at least 320px. Two or three
cards stand side by side when the row has room, and the next card wraps under them. On a phone, the
cards stand in one column. A long title or fact wraps inside its card.

## Row card

Use `RowCard` for a short list of ways to do one task, such as the payout methods of an account.
Each row is a soft card that is one link. Put the rows in a `RowCardList`, and give the list a
`label`. Do not put the list in a card, because each row is a card. For records that a person
compares, use a [table](tables-and-figures.md#data-table).

```tsx
<RowCardList label="Payout methods">
  <RowCard icon="bank" href="/payouts/bank" title="Bank transfer" line="Arrives in 1 to 2 working days."
    badge={<Badge variant="success">Lowest fee</Badge>} />
  <RowCard icon="wallet" onClick={openWallet} title="Wallet" />
  <RowCard icon="globe" title="International transfer" unavailable="Verify your company to use this method." />
</RowCardList>
```

**What the user sees.** The glyph of `icon` stands in a 36px round disc with an edge. The title
is semibold, in the strong ink. A `badge` stands after the title, and `line` stands under it. A chevron
stands at the end of the row. The rows stand 12px, `--space-3`, apart. A row casts a deeper
shadow on hover and shrinks to 98% while pressed, as a link card does. With reduced motion, a
pressed row turns its edge to the accent and does not shrink. A long title or line wraps, and
the row does not scroll sideways.

**A row that is not available.** Give `unavailable` the reason in place of `href` or `onClick`.
The row is then not a link and not a Tab stop, and it has no chevron. The reason stands in the
second line. The title and the glyph take the disabled ink, and the edge takes the disabled edge.

**Keyboard and screen reader.** `href` makes the row a link, and `onClick` without `href` makes
it a button. Each is one Tab stop with the kit focus ring. Enter opens a link row, and Enter or
Space presses a button row. The name of the row is its text: the title, the badge and the line.
The disc and the chevron are hidden from a screen reader. `RowCardList` is a navigation landmark
named by `label`.

## Tile

Use `Tile` for a rule or a feature that a reader sets up from a group of choices, such as the
automation rules of a product. A press opens the setup in a [`Modal`](overlays.md#modal). Put the
tiles in `TileGrid`, inside a soft [card](#card) with a title. For a choice that sets a value at
once, use [`Segmented`](forms.md#segmented): its options are also called tiles, but they are radio
or checkbox options of one control, and `Tile` is a button that opens a dialog.

```tsx
<Card elevation="soft" title="Start with a rule">
  <TileGrid>
    <Tile glyph="bell" name="Payment reminders" line="Email a client before an invoice is due."
      on={on.includes('reminders')} onOpen={() => setOpen('reminders')} />
    <Tile glyph="receipt" name="Receipt matching" line="Match each bank line to its receipt."
      disabledReason="Connect a bank account first." onOpen={() => setOpen('matching')} />
  </TileGrid>
</Card>
```

**What the user sees.** Each tile is a box with a 1px edge and the 6px `--radius-xs` corner of a
choice block. The glyph stands above the name, and one line stands under the name. A tile that is
on shows the green On badge in its top end corner. Under the pointer the tile takes the hover wash
of a `Segmented` option. A press takes the pressed fill and shrinks to `--press-scale`. A tile with
`disabledReason` shows the disabled edge, fill and ink on its glyph and name, and the reason in
place of its line, in the body ink. Above 860px the tiles stand in one row. From 860px down they
stand in 2 columns, and from 560px down in one column. A long name wraps, and the tile grows.

**Keyboard and screen reader.** Each tile is one Tab stop, a button with `aria-haspopup="dialog"`.
Enter, Space and a click call `onOpen`. The name comes from the content, so it holds each visible
word: the tile name, the On word when the tile is on, and the line. A person who says what they see
reaches the tile. A tile with `disabledReason` is a disabled button: it is not a Tab stop and calls
nothing, and its name holds the reason. The `Modal` gives the focus
back to the tile when it closes. Under reduced motion the press does not shrink the tile.

## Badge, pill and status dot

`Badge` is the status of a record, such as Paid or Overdue. `Pill` is a `live` or `soon` marker on a
product or a feature. `StatusDot` stands beside a word that says live or off. For a second status in
the same row, see [Data table](tables-and-figures.md#data-table).

```tsx
<Badge variant="success">Paid</Badge> <Pill variant="live">Live</Pill> <StatusDot live /> Connected
```

None of them has an interactive role or a live region. The colour never carries the status alone.
In forced colours a badge keeps a 1px edge in the text colour, at the same size, so it still
differs from the plain text beside it. When a badge stands beside other facts, give each fact its own
look: "Give each kind of fact its own look" in [Labels and titles](../../guidelines/labels-and-titles.md).

## Avatar

`Avatar` shows a person beside their name. With `alone`, it can stand in place of the name.

```tsx
<Avatar personKey={user.id} name="Dana Reyes" src={user.photo} size={32} />
```

**What the user sees.** A filled circle with the first and last initials, 24px, 32px or 48px. The
hue comes from `personKey`, the stable id of the person, so one person keeps one hue on every screen.
The letters are readable on each hue in both themes and under every accent. A name with no letters
shows the `user` glyph. `empty` shows a dashed ring for "no one". A `src` photo covers the letters,
and the letters show when the photo does not load. The top bar account button, its menu and the
shell's reader block show the same mark. A dropdown row takes `avatar: { key, name, src }`, and a
select shows the mark of the chosen row in its trigger.

**Keyboard and screen reader.** The mark is hidden from assistive technology, because the name stands
beside it. It has no hover, focus or cursor of its own. A mark with no name beside it, such as the
person on a board card, takes `alone`. Then it has the role `img`, and the name is its accessible
name and its title.

**Forced colours.** The fill goes, and the mark keeps a 1px edge in the text colour at the same size.
The empty mark keeps its dashed ring. The mark with the name is one look among the facts of a row:
"Give each kind of fact its own look" in [Labels and titles](../../guidelines/labels-and-titles.md).

## Callout

`Callout` is a message that belongs to the page that the user is on, such as a warning above a form.
A short notice after an action is a [toast](#toast).

```tsx
<Callout variant="warn" actions={<Button size="sm">Review</Button>}>Two invoices have no due date.</Callout>
```

`variant` is `neutral`, `info`, `success`, `warn` or `danger`. Success, danger and warn take a
circled status glyph. Info and neutral take `info`. Pass `icon` when the tone does not say enough.
`flush` drops the callout's padding, so a neutral note in a form pane lines its glyph up with the
fields around it.

### Banner

A banner tells the user about something new on the page, such as a feature that they have not
used. A `title` makes the callout a banner.

```tsx
<Callout title="Scheduled reports" level={2} onDismiss={hideBanner}
  actions={<Button size="sm">Schedule a report</Button>}
  media={<div aria-hidden="true" dangerouslySetInnerHTML={{ __html: illo('inbox') }} />}>
  Send a report to your team each Monday.
</Callout>
```

**What the user sees.** The banner stands on the raised card surface, with its edge and its
shadow. The heading is a card title, an `h2` unless `level` says otherwise. Under it are the text
and the actions. Keep the text to two lines and give one quiet button, because the page already
has its primary action. `media` stands at the end, and it leaves at 560px and below. A banner has
no tone and no glyph, so `variant` and `icon` do nothing on it.

**Close.** `onDismiss` adds a close button with the kit word for close. A press fades the banner
in 150ms, then folds its height in 250ms, so the content under it moves up one time. In a kit
stack, the fold also takes back the gap of the stack. Then the banner is gone, and the kit calls
`onDismiss`. Under reduced motion the banner goes at once. The focus moves
to the next block after the banner when that block takes the focus, or else to the first control
after the banner. To give the
focus to the whole next block, give it `tabIndex={-1}`, a name and the class
`.ui-focusable`, so that it wears the kit focus ring.

## Coachmark

`Coachmark` is a tip that names one new part of the page, such as a new button in the title row. It
has a title, one sentence, a close button and an optional link. A feature that is new to the whole
page is a [banner](#banner).

```tsx
const tipId = useId();
const exportButton = useRef<HTMLButtonElement>(null);

<div className="ui-app__title-row">
  <h1>Invoices</h1>
  <div className="ui-app__tools">
    <Button variant="secondary" icon="listFilter">Filters</Button>
    <Button ref={exportButton} variant="secondary" icon="download"
      aria-describedby={showTip ? tipId : undefined}>Export</Button>
  </div>
</div>
{showTip && <Coachmark id={tipId} target={exportButton} title="Export is new"
  text="Download this list as a CSV file or an Excel file."
  link={{ label: 'See the file format', href: '/help/export' }} onClose={hideTip} />}
```

**What the user sees.** The tip is an accent card in the page flow, directly under the title row.
It is 320px wide at the end of the column, and it takes the full column on a screen of 560px or
less. It covers nothing, and the content under it moves down. A 2px accent line goes up from the
tip to the middle of the part, and an 8px accent dot at its end stands 1px past the focus ring of
the part. The dot pulses every 2s until the tip closes. The tip stands 20px under the title row and 20px over
the content. When the part is not above the tip, the tip draws no line. Close is a ghost icon
button with the kit word for close. The link is a link button under the sentence.

**Close.** Close and Escape close the tip. Escape works when the focus is on the part or in the
tip. The tip, its line and its dot fade in 150ms. Then the tip folds its height in 250ms, so the
content under it moves up one time. Then the tip is gone, and the kit calls `onClose`. Under reduced motion the tip, the line and the dot go
at once, and the dot does not pulse.

**Keyboard and screen reader.** The tip has `role="note"`, and its title names it. Give the part
`aria-describedby` with the `id` of the tip while the tip shows, so a screen reader reads the title
and the sentence after the name of the part. The tip takes no focus when it shows. Put the tip
directly after the title row, and make the part the last control of the row, so the close button is
the next Tab stop after the part. When the tip closes with the focus in it, the focus goes back to
the part. While the tip closes, it is `inert`, so Tab cannot reach Close or the link. The line and the dot are hidden from assistive technology. In forced colours they take
the text colour.

## Toast

A toast is a short notice that an action finished or failed. A message that the user must read
before going on is a [callout](#callout) or a [confirm](overlays.md#confirm).

```tsx
<Toast collapse><App /></Toast>

const push = useToast();
push({ tone: 'success', title: 'Invoice sent', action: { label: 'Undo', onClick: undoSend } });
push({ tone: 'success', title: 'Address saved', key: 'address' });
```

Use one `Toast` provider for each document. A notice has `title`, and can have `text`, `tone`,
`action`, `compact`, `dismissible`, `timer` and `key`. `compact` has no body text. `dismissible={false}`
hides the close button. `timer={false}` keeps the notice until the user closes it, and a number sets
the seconds. A later notice with the same `key` replaces the earlier one in its place, with no second
entry. Give each setting its own key, so "Saved" replaces "Not saved" for that setting. `limit`
on the provider sets the most notices on screen. It has no limit by default.

While a kit dialog is open, the stack stays usable: a notice and its action take clicks and focus.
The rest of the page behind the dialog stays inert.

```tsx
<Toast limit={3}><App /></Toast>

push({ title: 'Mercado Verde set to Groceries', timer: 8, action: { label: 'Undo', onClick: undo } });
```

**What the user sees.** The stack is at the bottom right, with the newest notice at the bottom. A
notice without an action closes after five seconds. A notice with an action stays until the user
picks the action or closes it. If it also has `timer`, it closes when the time runs out, and its
action starts with a 16 px ring that empties as the time runs out, over a soft full-circle track.
Each notice keeps its own action. When a new notice goes over `limit`, the oldest notice closes, and
its change stays. All timers, lines and rings stop while the pointer or the focus is in the stack.
With `collapse`, the stack is a pile with the newest notice in front. The pile opens into a column
on hover and on focus. A ninth notice makes the pile no taller than a third. A device without hover
always shows the column. Under reduced motion the timer line is not drawn, and the ring moves one
step each second. In forced colours the ring stays, in the button colour, and its track takes the
grey text colour.

**Colour of the ring.** The ring takes the ink of its action. The track mixes 35% of the ring colour
into the notice ground. The ring keeps 3:1 on the notice ground, on the hover fill of its action and
on its track, in each tone, in both themes, under every accent. The lowest is the danger ring on its
track in light, at 3.35:1. The track shows on both grounds. In light the hover fill of the action is
`--surface-3`, because a mix of `--bg` does not show on the white notice.

**Keyboard and screen reader.** An ordinary notice is polite and a danger notice is assertive. A new
notice does not move the focus. When a focused notice leaves, the focus
moves to the next newer notice that has a control.

**Room on the screen.** The stack stands 16 px above the bottom of the view. A page with a bar at the
bottom sets `bottomOffset` on the provider to the whole inset, as a number in pixels or a CSS length:
the height of the bar, the gap under the bar and 16 px. The notices then stand 16 px above the bar.
Do not set the position of the stack with a selector on its class.

```tsx
<Toast bottomOffset={selected ? 88 : undefined}><App /></Toast>
```

The provider sets `--rx-toast-stack` on the document root to how far the stack reaches up from the
bottom of the view, or `0px` when it is empty. The reach includes `bottomOffset`. The provider sets
it again when `bottomOffset` changes and when the view changes size. A fixed page action can use it
to stay clear of the notices.

A stack that is taller than the room above its inset stops 16 px below the top of the view and
scrolls, and it shows its newest notice. While a control in the stack has the focus, the stack keeps
that control in view, also after a notice leaves. A pile does not scroll.

## Success confirmations

`Success` is the whole screen after a task, with somewhere to go next. The kit draws no confirmation
inside a page: the app writes its own there.

```tsx
<Success title="Payment sent" body="Dana will get an email." actions={<Button href="/payments">Back to payments</Button>} />
```

A confirmation has one title and at most one short line under it, and no eyebrow. It stands on a
plain elevated card. `Success` takes `layout` (`hero`, `split` or `compact`), `level`, `actions`,
`confetti`, and `countdown` with `onCountdownEnd` for a redirect. `SuccessCheck` is the mark alone.

`check` chooses the mark:

| `check` | Mark | Size | Motion |
| --- | --- | --- | --- |
| `line` (default) | the `check` glyph, in the success colour | 56px hero, 72px split, 28px compact | draws itself over `--dur-slow` |
| `circled` | the `circleCheck` glyph | 20px in every layout | none |

A circled glyph reports a state, so use `circled` where [Iconography](../../guidelines/iconography.md)
asks for a state mark.

## Loading and denied states

`BusyRegion` holds content that loads after the page, with `Skeleton` or `SkeletonTable` as its
placeholder. `Denied` stands in for content that the user may not see. Do not show a spinner for a
screen-sized wait.

```tsx
<BusyRegion busy={loading} label="Loading your report…" message={`${rows.length} rows`}
  placeholder={<SkeletonTable rows={4} />}>
  <ReportTable rows={rows} />
</BusyRegion>
```

**What the user sees.** While `busy`, the region shows the placeholder, which has the shape of the
content that comes. Then it shows the content.

**Keyboard and screen reader.** The region stays mounted and announces `label` while busy and
`message` when done. It is the one part of the kit that announces a pending state. A skeleton is
hidden from screen readers. `Denied` has no role of its own, so the region where you put it announces
it. Pass `need` to say what access the user needs.

## Empty state

`EmptyState` says why a list, a table or a page has nothing to show, and gives the next step. It is
not for an error.

```tsx
<EmptyState variant="no-matches" title="No invoices match" actions={<Button onClick={clearFilters}>Clear filters</Button>} />
```

`variant` is `first-run`, `no-matches`, `not-found` or `not-yet-built`, and each picks a default
icon. `title` is required; `sub` adds one line of guidance. `icon` replaces the default icon and
`art` replaces it with an illustration. The page keeps its own `h1`.

## Snippet

`Snippet` is a block of code that the user reads or copies, such as an API key or a command. To copy
one identifier where it stands, in a drawer row or a table cell, use an icon-only `Button` with the
`copy` glyph.

```tsx
<Snippet label="Install" code="npm install @apliteni/apliteni-ui" />
<Button variant="ghost" size="sm" icon="copy" iconOnly>Copy INV-1162</Button>
```

`label` is the head line, `shell` by default. `code` is the text. `children` can show other markup,
and copy still writes `code`. `reveal` hides the code until the user shows it. `copy={false}` removes
the copy button, and `copyLabel` names it.

**What the user sees.** The copy button has only a glyph. After a copy the glyph changes to a check
in the same box, and a hidden live region says the word. In a card, the block has the page ground. A
shade marks an edge with more code past it. The highlight colours are readable in both themes. In
light, keywords, flags and URLs are below AA where the shade is darkest. This is a known gap.

**Highlighting.** `hlCode(raw, lang)` from the root entry returns highlighted HTML for `shell`,
`json` and `ts`. `codeLanguages` lists them, and another name is read as shell. It colours short
snippets, not whole programs.

## Timeline

`Timeline` is the history of one record, such as who changed an invoice and when.

```tsx
<Timeline events={[{ id: 'e1', actor: 'Dana Reyes', dateTime: '2026-08-14T09:30', timestamp: '14 Aug, 09:30', description: 'Sent the invoice' }]} />
```

The events show in the order you supply. Only the marker of the last event is filled. An event can have
`kind`, `meta` and `undo`. A new event in a list that is not empty plays an entrance.

### Filter a log by day

Place `TimelineDays` above a log to show the number of actions each day. Give it consecutive
days in date order, with a `YYYY-MM-DD` date and a count for each day. Include days with zero
actions. An empty list of days hides the filter.

Use the same range to set `value` and to filter the log. `onChange` reports both dates in the
range, inclusive. A value of `null` shows all days.

The shown date range and the Previous days and Next days arrows sit above the day strip. Each
day column is at least 44 px wide, and a day with no actions prints 0 in place of a bar. At the
first or last days, that arrow is disabled, and the focus moves to the other arrow.

Click or tap a day to select it. Drag across several days to select a range. Use Left and Right
to select a day by keyboard. Hold Shift to extend the range. The Days calendar gives the
same choice. The readout shows the date and count on hover, focus and tap. It opens below the
day strip, into an 80 px band that the strip keeps free, so it never covers the filter buttons
or the log. Escape closes it and keeps focus on the day.

## Wizard

`Wizard` and its parts are deprecated, and a later version removes them. For ordered steps on separate
screens, use [`StepForm`](forms.md#step-form). A screen that uses `Wizard` keeps working until then.

`Wizard` holds ordered steps that end in one final action, such as the checks before a month closes.
When to use it: the [Wizard guideline](../../guidelines/wizard.md).

```tsx
<Wizard label="Month checks" steps={[
  { id: 'sources', label: 'Sources', state: 'done' },
  { id: 'documents', label: 'Documents', state: 'blocked', content: <><p>A receipt is missing.</p><Button>Add</Button></> },
]} final={{ label: 'Finish', action: 'Close month', onAction: close, reason: 'Complete all checks to close this month.' }} />
```

A step's `state` is `done`, `current`, `waiting`, `blocked` or `to do` (`todo`). Use `waiting` for a
step that an outside provider, such as a bank, completes. Give it content that says who acts and
how long it usually takes, and no action. The final step's state comes
from the steps before it. Its action stays off, with `reason` above it, until each earlier step is
done. `final.done` marks the final step done and removes its action. One step is open. Without
`open`, the wizard opens the first current or blocked step, or the first waiting step when no step
is current or blocked. It follows that step when it moves on.
`onOpenChange` reports each change. Give a done step no content that only says it is done: the mark
says it.

**What the user sees.** The open step stands on the kit's selected-control tint, with no edge and no
outline. To do is an empty grey circle, current is an accent circle with a dot, done is a grey circle
with a green check, waiting is a grey clock, and blocked is an alert circle in the danger ink. The
state's word is not on screen. It stays in the step's name for a screen reader, so no state rests on
colour alone. The final action shows only while the final step is open.

**Keyboard and screen reader.** The steps are an ordered list. Each step is a button named "2.
Documents, Blocked, step 2 of 5", so the name starts with the words on screen. It has
`aria-expanded` and `aria-controls` for its content. A waiting step reads as "3. Account review,
Waiting for provider, step 3 of 5". The step to work on has `aria-current="step"`.
Up and Down move the focus between the steps and wrap, and Home and End go to the first and the last
step. Enter and Space open a step. When the step to work on moves on, the
focus goes to it if the focus was on the page body. When an action in the wizard
goes away with the focus on it, such as the final action, the focus goes to the open step. With
`focusAfterAction` the focus also follows the step to work on while the focus stays on a visible
step head.

**A step row.** `form="row"` puts the steps in one line, each one a column with only its state
mark. A line joins the marks; it fills in the accent behind each done step and shows a short
accent part after the open step. A rule under the row opens the pane. Each mark carries the
step's number while it is to do or open; a done mark shows its check, and a waiting or blocked
mark keeps its glyph. The step's name reads from a tooltip on the mark, and the open step's name
is the panel's h2, one rank under the page title. Give a step `sub` to put one muted sentence
under that name. The open step's content and the final action stand under the line, one space
step below it. In a row, the open step is the current step, so the row and the content under it
always name one step. The open step takes the current mark, `aria-current="step"` and the
selected fill under its mark. An open blocked or waiting step keeps its own mark. A step that is
not open shows its own state, and a current step that is not open shows To do. Left and Right
move the focus between the steps and wrap. Pass `showFinalAction={false}` to leave the final
action out of the wizard, and render `WizardFinalAction` where the page wants it, with `ready`
and `final`; it shows the reason above the action while a step is not done, and nothing when
`final.done`.

**A final check.** Put `WizardCheck` in the final step's `content` to show the facts of the earlier
steps before the final action. Give it `groups`: each group has a `name`, its `facts` as label and
value pairs, and `onEdit`. Each group stands under the last, with its name and Edit in one line and
its facts in one list with one label column, as a drawer lists them. The check fills its panel.
A group name is an h3 by default, one level under the h2 that names the open step. Pass `level={2}`
where no h2 names the check, so the headings follow the page title.
Edit is a link button named "Edit" and the group's name, such as "Edit Business". Let `onEdit` open
that group's step through `open`. The focus then goes to the open step,
because the Edit that had it is hidden. A fact with no value shows a dash.

## Assistant dock

Use `AssistantDock` for the frame of an assistant chat. The app sends each question to its own
assistant and gives the turns back: the question, the steps, the answer or the error. On a page,
put `AssistantTools` in the `tools` of the title row. It holds History and New chat. On any other
page, `form="window"` shows the Ask assistant button in the corner, and the button opens the
small window.

```tsx
<AppShell title="Assistant" tools={<AssistantTools conversations={past} current={open}
  onOpen={openConversation} onNewChat={startChat} />} {...shell}>
  <AssistantDock turns={turns} placeholder="Ask about your invoices" starters={starters}
    onSend={ask} onStop={stop} onRetry={retry} />
</AppShell>

<AssistantDock form="window" pageHref="/assistant" turns={turns} placeholder="Ask about your invoices"
  onSend={ask} onStop={stop} onRetry={retry} />
```

A turn has `id`, `question`, `status` and, for its status, `steps`, `answer` or `error`. The status
is `thinking`, `answering`, `answered` or `error`. A step has `label` and `state`: `done`, `now` or
`next`. The error has `title` and `detail`.

**What the user sees.** With no turn, the starter questions stand above the message box. A press
on a starter sends it. Each question stands in a box at the end of the column. While the assistant
works, its steps show as a list: a check for a done step, a filled ring for the step in progress
and an empty ring for the next steps. The answer is plain text, with a block caret while it comes
in. A failed answer shows the danger `Callout` with Retry. Send stands in the message box, and it
is off while the box is empty. While the answer comes in, Stop stands in its place. The message box
sits in a flat `Card`, so the field stands on a kit surface, as [Forms](forms.md#fields) asks. Send
and Stop stand 12px inside the box. On a page the dock fills the screen under the title row, so the
message box rests 16px over the screen bottom in each state. When the thread is long, the message
box stays there as the page scrolls. When a turn is added, the thread scrolls to it. If the reader
scrolled up, the thread stays where it is until the reader scrolls back to the end. History has
the weight and the padding of New chat. On a touch screen each button of the dock has the kit
44px tap layer, as [Foundations](../foundations.md#a-tap-reaches-the-floor-on-a-touch-screen) asks. History opens a
[`Dropdown`](actions.md#dropdown) menu under its button, with a search field and the past
conversations. The open conversation is selected. New chat is off when no conversation is open.
The window floats 20px from the bottom end corner of the screen, 420px wide and at most 560px
high. Its head holds the title, Open page when `pageHref` is given, and Collapse. From 560px down
the window stands 8px from the screen edges. The window opens and closes with the kit fade and
rise, and it stays on the page, hidden and inert, until the motion ends.

**Keyboard and screen reader.** The message box is a `TextArea` named Message. Enter sends the
message, and Shift+Enter starts a new line. An Enter or an Escape that ends an input method
composition only ends it. After Send, Stop and Retry the focus is in the message
box. Each question starts with the hidden words "You asked:". The steps have `role="status"`,
the step in progress has `aria-current="step"`, and each step ends with its state in hidden words.
The answer is in a polite live region with `aria-busy` while it comes in. Under reduced motion the
answer shows in one piece when it is done, and the window opens and closes at once. The window is a
region named Assistant. When it opens, the focus goes to the message box. This is also true for
a window that is open at mount through `open` or `defaultOpen`, as for a `Modal` or a `Drawer`. Its thread is a Tab stop,
so the keyboard can scroll it, and it shows the scroll ring on keyboard focus. Escape and Collapse
close it, and the focus goes back to Ask assistant. `open`, `defaultOpen` and `onOpenChange`
control the window.

## Icon

`Icon` is a line glyph beside words. A glyph in a button is `Button icon`.

```tsx
<Icon name="download" />
```

`iconNames` from the root entry lists the names. A glyph without a word is allowed only for the names
in `iconOnlyAllowed`. See [Icons and glyphs](../foundations.md#icons-and-glyphs).
