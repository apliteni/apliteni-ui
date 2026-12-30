# Tables and figures

## Data table

`DataTable` holds rows of records that the user compares, sorts or selects. The fields of one record
take a [`KeyValueList`](overlays.md#drawer). Do not lay a table out as cards on a phone. The table rules:
[Dense tables](../../guidelines/dense-tables.md).

Pass `group.by` to group the current page of rows. The table has one column header row and a table body for each group. Rows keep their sort order within each group. The first row of each group sets its position. Use `group.heading` and `group.total` for the label and total of the visible rows. An empty page shows the usual empty, loading or preview state.

```tsx
<DataTable caption="Invoices" scrollLabel="Invoices" selectable={false} pinnedIdentity
  columns={[{ key: 'name', label: 'Customer', cell: 'title', sortable: true },
    { key: 'amount', label: 'Amount', num: true, width: '12ch' }]}
  rows={invoices} />
```

Each row needs a `name`, which is also the key of a selection. A column has `key` and `label`, and
can have `num`, `sortable`, `render`, `cell`, `width`, `className`, `linked` and `rowHeader`. A
`label` can hold React content, such as a [`Tooltip`](overlays.md#tooltip). `empty` is the text of
a table with no rows, "No rows" by default. `caption` names the table for assistive technology. `footer` takes totals rows.
`DataTable` takes no `className`. `stack` is deprecated and does nothing: a table scrolls sideways
on a phone.

Set `emptyPreview` to keep the column headings above four still rows when an empty table is ready.
The preview rows have no controls and are hidden from assistive technology. The empty message
appears below them. Omit the preview to show the empty message on its own.

**Columns.** `cell` is `title`, `code`, `long`, `strong` or `act`. A `title` column takes the free
width and is never narrower than 20 characters. A `width` such as `'12ch'` holds while the rows
reload or are empty, so the columns do not move when data arrives. Set the narrow columns and leave
the title column unset. `className` adds your class to the header cell and the body cells of the
column. `rowHeader` draws the body cells as `th scope="row"`. `linked` marks a column
whose cells hold one link and nothing else: the link then fills the cell and its ring is the cell.

**Look.** `zebra`, `hover` (on by default) and `density` (`dense`, `compact` or `comfortable`)
choose the look. A hover table that is not zebra or dense is a row table: rows 48px tall, 36px with
`compact` and 56px with `comfortable`, with no lines between rows. Every cell aligns its content to
the top, so other values stay level with the first line of a cell that wraps. A badge in a cell is
19px high and never makes its row taller. `rowState` marks a row `target`, `dead` or `current`. A dead row is
muted, so put the word that names its state in one of its cells. A current row is the row of the
record that is open, such as in a `Drawer`. It takes the grey `--selected-fill`, the selected ink and
`aria-current="true"`, also when it is checked.

**Row hover.** Under a mouse, a hovered row of a row table takes the grey `--surface-3` fill across
its full width, and its top and bottom rules turn to `--border-strong`. The fill and the rules
change at once. The row keeps its height, the text does not move, and a control in the row stays at
rest. The row's ends are square, except in a flat card. A selected row keeps its accent tint. Keyboard
focus draws the kit's focus ring on the row. In forced colours the row takes a dotted outline. A
touch screen shows no hover. The row that says the table has no rows takes no hover fill. In your
own table markup, give that row the `ui-table__empty` class.

**Status words.** A second status in the same row is an ink word: `.ui-status--success`, `--danger`,
`--warn`, `--info` or `--neutral`. Each is at least 4.5:1 on a plain or a selected row.

**Scrolling.** With `scroll`, `stickyHeader` set to `true`, or `pinnedIdentity`, the table stands in a named scroll
region. `scroll` gives a plain table the region alone, with no sticky header and no pinned column.
Use it for a wide table that is not the direct child of a card, so that on a phone the table
scrolls and the page does not. `scrollLabel` names the region, `Table` by default. Use the subject of
the table, such as `Invoices`, and name the gesture only when the columns overflow at every width. A
table wider than its frame scrolls sideways, and the page does not. Only a region with
`stickyHeader` caps its height, at 70% of the window or at `--ui-table-height`, because the header
sticks inside the region. Any other region grows with its rows, so a long table scrolls with the
page and has no second scroll.

`stickyHeader="parent"` draws no region of its own, also with `scroll` or `pinnedIdentity`. The head
sticks to the top of the nearest box that scrolls, such as the body of a
[`Drawer`](overlays.md#drawer), so the panel has one scroll. In your own scroll box with padding, set
`--ui-table-stick-top` to its top padding, so the head reaches the top edge.

`pinnedIdentity` pins the first column, or the column whose key you give. The pinned column draws its
divider only when the region can scroll. When the region is scrolled, the next column's text stops
one cell padding short of the divider. With a selection column, the boxes of a pinned table start on
the same edge as the words of an unpinned one, and the next column's words keep half a cell gap from
the boxes' divider. From 561px to 720px a pinned cell keeps one line and is cut at
`--ui-table-identity-max`. Lower that cap for a table with a selection column. Above 720px a
pinned title whose cell holds only its link keeps one line too. It is cut between `--panel-sm`
and `--panel-lg`, so the pin does not cover the other columns. At 560px and below,
the phone breakpoint, no column is pinned and the frame has no scrollbar. The pinned column and the
selection column scroll with the other columns, and a pinned cell keeps its whole text. You do not
need to remove `pinnedIdentity` for a phone.

**Sorting and paging.** A table either controls its sort with `sort` and `onSortChange`, or leaves
the sort to the table, and keeps that mode while it is on the page. The default sort is the first
sortable column, descending. Equal values keep your order, and your array is never reordered. A
controlled pager (`page`, `onPageChange`, `total` or `hasMore`) shows all the rows that you give. With
`pager={false}` the table draws no pager and shows every row that you give. `pager` also takes a
node, such as a Load more part, and puts it where the pager goes, 16px under the table. A
sortable header label is cut with an ellipsis before its sort mark is.

**Selection.** Pass `selected`, `onToggle` and `onTogglePage`, or `selectable={false}`. The selection
boxes are kit checkboxes. The header box shows the dash when some rows of the page are selected. A
checked row takes the accent tint, `--row-selected-tint`, in every table look, and its box takes the
accent fill. A row that is also current keeps the grey current fill.

**Links in cells.** A link in a cell, including a reference, uses the row's ink, gets no underline on
row hover or on its own hover, and keeps the ring on focus. A `.ui-table__sub` puts a second value under the first, such as an email
under a name. `.ui-table__pair` groups a reference and a status, and stacks them when the cell is
narrow.

**Keyboard and screen reader.** When its content overflows, the scroll region takes the focus and
draws the ring inside its edge, so the arrow keys, a trackpad and a finger reach the same columns.
When the content fits, also after a resize, the region is not a Tab stop. A control in the region
that takes the focus by keyboard or by script scrolls fully into view.

**In a card.** The table reaches the card's edges, and its end cells keep the card's text edge. A hovered row's fill and rules run to the card's edge, also in a scroll frame. A scroll frame in a
`BusyRegion` in a card reaches the card's edges in the same way. At
560px and narrower, a row table's end cells pad by 16px, so its first column starts 8px outside the
card's text edge. The card keeps its 12px corners at the top too. To end the card at the table's
content, see [Card](content-and-status.md#card).

**In a flat card.** A flat card has no side inset and draws no fill, edge or shadow, so its text
edge is the page's content edge, the edge of the page title and the tools above it. The first
column of a row table starts on that edge, and the last column ends on it, at every width. The
header rule starts and ends on that edge too. In an end action cell, the last button's box ends on
the edge, icon or labelled. Where the table scrolls down, a classic scroll bar takes its width from
the right end. Only a row's hover band and a selected row's band reach past the edge. A table, or
its scroll frame, reaches by its cell padding: 16px, 12px compact and 20px comfortable. At 560px and
narrower each table reaches 12px. Keep that much room beside the card, as the page's side padding
does. A selected row's band ends take the card's 12px corner, and a hovered row's band ends take it
too. Adjacent selected rows join into one block, and only the block's outer corners round. The hovered row's rules turn round its ends. In forced colours a hovered row's ends stay square.

**Idle scroll bar.** On a screen that hovers, a table frame hides its scroll bar thumb while idle,
in a card or not. See [Scroll bars](../foundations.md#scroll-bars).

## Pagination

`Pagination` stands under a table or a list that is too long for one page. `DataTable` draws one for
you when you give it a page.

```tsx
<Pagination page={page} pageSize={50} total={total} onPageChange={setPage} onPageSizeChange={setSize} />
```

**What the user sees.** The pager shows a page that you already have. When you do not know the total,
pass `total={null}` and `hasMore`. The pager then offers the step before and the step after and does
not show a page count. A control that would leave the result is disabled and stays in its place. One
page of content gets no steps. `variant` is `steps`, the default, `numbered` or `jump`.

The `steps` pager shows the total and what it counts, such as "4,812 Transactions". Give the noun in
`totalLabel`, or a pair such as `['transaction', 'transactions']` for a total of 1. Without it the
pager counts rows, as "4,812 rows" and "1 row". `DataTable` takes it as `pagerTotalLabel`. When you
do not know the total, the pager shows "Page 3". The `numbered` and `jump` pagers show the row range,
such as "2,301–2,400 of 4,812", and take no noun.

The `steps` pager shows First, Previous and Next as circular glyph buttons with no border and no Last.
The steps stand right after the total, as one group at the start of the row. On page 1 First keeps
its place but does not show, so Previous and Next do not move. Each step
has the name "First page", "Previous page" or "Next page", and the same name as its hover title. On
a touch screen each step keeps the 44px tap floor at every width: the steps stand 12px apart and
keep their 32px size. With a mouse they stand 4px apart. In `numbered` and `jump`, First, Prev, Next and
Last are outlined secondary buttons with words, and the page numbers are ghost buttons. Prev shows a
chevron before its word and Next shows one after it.

Without `pageSizes` the pager shows no rows select. Give `pageSizes` to offer sizes from the kit's
scale. In the `steps` pager the rows select stands at the far end of the row. In `numbered` and
`jump` it stands between the count and the steps. `loading` keeps the numbers readable, marks the pager busy and stops input.

The `steps` pager keeps one row at every width. The steps and the rows select do not wrap or shrink.
A total too long for the row takes more lines in its own place. A word too long for its room
breaks inside the word, with a hyphen where the browser can hyphenate the page language. So the
row fits a 320px view. At 560px and below the parts stand 8px apart, and the word "Rows" does not
show but stays the select's accessible name. The rows select draws no edge and no ground at rest, as
a ghost button does. It takes the quiet fill under the pointer and keeps the focus ring.

**Scroll back to the table.** Set `scrollOnPageChange` to bring the start of the table into view
after a press on a step, a page number or the jump box. It is off by default. `true` uses the element
just before the pager. A ref uses its own element. `DataTable` takes the same prop, and `true` uses
its table. The page scrolls only when the start is above the view, and it clears the AppShell's top
bar and band. With reduced motion the page jumps and does not glide. A pager that is `loading` keeps
that place: when the page arrives, the page does not move.

**Focus after an action.** When a press runs into an end, the focus moves to the remaining live
step, and after a load it moves back to the pressed step.

**Keyboard and screen reader.** The status is announced politely, as one message. It is the only
part of the pager that announces. In the `steps` pager a screen reader also hears the page, as
"4,812 Transactions, page 24 of 49", so a page turn still says where the reader is.

## Load more

`LoadMore` stands under a list and adds the next page under the rows that the reader already has.
Use it when the source gives a fixed page size or no total. Give it to `DataTable` as `pager`, and
the table shows every row that you give.

```tsx
<DataTable columns={columns} rows={rows} loading={loading} pager={
  <LoadMore shown={rows.length} noun={['request', 'requests']} hasMore={hasMore}
    loading={loading} error={error} onLoad={loadNext} />} />
```

**What the user sees.** A small Load more button under the rows. While a page loads, the button
keeps its size and its focus and shows the busy dots. After an error, a danger `Callout` with your
words and a Retry button takes its place. `onLoad` also does the retry. At the end, a thin line
closes the list, and screen readers hear "No more" and the plural noun, such as "No more requests".
An empty list with no more pages shows nothing. The part shows no row count.

**A total under the rows.** Show Load more or the total, never both. Give `footer` to the table only
when `hasMore` is false, so the total is the last row of the full list:
`footer={!hasMore && total}`. Keep `LoadMore` in place at the end, so the focus and the "No more"
message have a place.

**Load by itself.** With `auto`, the part loads the next page when it comes within 200px of the
view. Use it only for a feed with nothing under it. While a page loads, only the busy dots show,
with no button box. An error stops the loading until the reader presses Retry. The Load more button
stays the keyboard path.

**Keyboard and screen reader.** Load more, Retry and the end line take turns in one place. When a
page lands, its rows stand where the part stood, and nothing scrolls, so the reader keeps the place.
The new rows, the error and the end line fade in. While a page loads, the part and the table are
busy: give the table your `loading` too. A polite live region that only a screen reader hears says
the rows on screen, such as "75 requests". At the start of a load, the busy button says "Load more:
in progress" once. At the end it says nothing, and the live region says the new count.

**Focus after an action.** When the part changes under the focus, the focus moves into the part —
to Retry after an error, to the end line, or to the first new row after a load. When the pressed
control stays, the focus stays on it.

## Stat bands

`StatBand` is a row of key figures above a report, such as revenue and its change. Use an optional
`band` before the filters for totals that help readers filter a list. Use table footer rows for
totals that only summarize the rows.

```tsx
<StatBand basis="against July" stats={[
  { label: 'Revenue', value: '€124,800', delta: { value: '+8.2%', tone: 'good' } },
  { label: 'Open orders', value: '42' }]} />
```

`variant` is `tiles`, the default, with each figure on its own card, `band` on one card, or `open`
with no surface and its first figure's value larger. A figure has `label`, `value`, `caption`,
`delta`, `trend` and `meter`. `trend` is a slot for a small chart, such as a `Chart variant="spark"`.
All figures read at one size, except the open band's leading figure, which reads at the display
size.

**Show how much of a limit is in use.** Give a figure a `meter` with its `value`, its `limit` and an
optional `tone`, `warn` or `bad`. You decide the tone, because the kit holds no threshold. A thin
bar shows under the value and the caption. Put the share and the limit in the caption, such as
`62% of €5,000`. Over the limit, the bar stops full, so the caption says the amount over, such as
`€640 over €5,000`. The bar fills with a gradient from the faded step of its chart tone to the
tone: the data tone with no `tone`, the warning tone for `warn` and the danger tone for `bad`. A
screen reader reads the bar as a meter with the figure's label, the value and the caption. When
the value changes, the bar grows or shrinks to the new length, and it does not move when the user
asks for reduced motion. In a band of three figures on a narrow screen, each bar stops short of the
next figure, so the bars do not read as one bar.

**What the user sees.** A value never wraps and is never cut. The words under it give way first. A
change shows an arrow from the sign that you print, and its colour follows your `tone` only. A figure
with nothing to compare shows no change row, never `+0%`. A figure shows at most one line under its
value. Use a caption only for a unit, a period or a limit that the figure cannot say. A row of tiles
keeps a soft line around each tile, as a lone card does. An open
band draws no rule and no line between figures, on a page or in a card: space and the value divide
the figures.

**Say what a change compares with.** Put it once for the band in `basis`, or with `basisId` point at
text before the figures. A caption comes before the figures. A hover `title` does not count. When a
period control already states the window, do not repeat it. To show no caption, put the basis in the
`tooltip` of each `delta`, and with `basisId` point at screen-reader-only text that says it. The
arrow and the change are one target, so the tooltip opens from either on hover, focus and tap. On a
touch phone, the change is a 44 by 44px target in the layout, in every variant and container, and
the figure is taller by the difference. With a mouse, the figure keeps its size.

**Room on the screen.** A band folds by its own width, not the window's, so give it a width in a
flex row or an `auto` grid track. Above 35rem each figure keeps the width of its content, and the
figures start at the band's start edge with a 40px gap between them, in every variant. A tile keeps its line and
its padding around that width. When the figures do not fit on one row, the band stacks them, one
figure to a row, so no figure stands alone on a second row. On a page, a `StatBand` closes a section. The next block, such as
the controls for its table or a card, stands one group gap below the figures. A toolbar directly before an open band keeps 24px to the figure
labels, in the page body and in a card stack, also on a touch phone.

| Layout | Four fold two by two at | An odd count stacks at | One column at | Smaller value below |
|---|---|---|---|---|
| Band | 56rem | 42rem | 28rem | 14rem |
| Tiles | 64rem | 48rem | 28rem | 14rem |
| Open | 66rem | 50rem | 32rem | 15rem |

A `band` of up to three figures keeps them in one row above 19rem and stacks them at 19rem or below.
In place of the folds above, its value steps down one rank at a time and the columns close up. At the
lower edge of each range, three values of `−€9,999,999` fit in one row in both themes, also when the
text has hinted glyphs, as on Linux:

| Band width | Value | Gap between figures |
|---|---|---|
| Above 42rem | 29px | 40px |
| Above 35rem, to 42rem | 23px | 40px |
| Above 28rem, to 35rem | 19px | 16px |
| Above 22rem, to 28rem | 15px | 8px |
| Above 19rem, to 22rem | 15px | 4px |
| 19rem or below | As the table above gives | One figure per row |

**Keyboard and screen reader.** The band is a description list, so a screen reader reads each figure
as one statement.

## Chart

`Chart` shows numbers over periods or the parts of a whole. One figure takes a
[stat band](#stat-bands). Exact values that the user reads side by side take a [table](#data-table).

```tsx
<Chart variant="line" title="Revenue" format={eur} formatAxis={eurShort}
  periods={[{ label: 'June 2026', short: 'Jun' }, { label: 'July 2026', short: 'Jul' }]}
  series={[{ id: 'rev', name: 'Revenue', values: [118400, 124800] }]} />
```

`title` names the plot, the table and the switch, and is not drawn, because the card around the
chart has the title. `format` prints exact values in the readout, the live region and the table.
`formatAxis` prints the axis ticks, which are whole units. `grouping` says what one period is, such
as `month` or `week`. It heads the first column of the table, and is `Period` by default.

On a line chart, `widePlot` keeps the plot at least 560px wide. If the plot overflows, only
its region scrolls. A visible legend stays outside it. Use `legend` and include each total
in its series name when readers compare totals.

**Variants.** `bars` is the default variant. Its old name `months` is deprecated and draws the same
chart, so change `variant="months"` to `variant="bars"` or remove it.

| `variant` | Data | `look` values | Default look |
| --- | --- | --- | --- |
| `bars` | `periods`, `series` | `columns`, a column per period with a line across them; `rows`, a bar across for each period with its full name above it | `columns` |
| `bridge` | `steps` | none: one period from a start total to a result | |
| `spark` | `periods`, `series` | none: one series at text size, for a stat band `trend` | |
| `line` | `periods`, `series` | `thin`; `points`, a point on each value; `labels`, the last value at the line's end; `inline`, the line and its fill at text size, for a table row | `thin` |
| `area` | `periods`, `series` | `flat`, each series from zero; `curves`, each series from zero as a smooth curve with a point on each value; `stacked`; `share`, each column is 100% | `stacked` |
| `stacked` | `periods`, `series` | `columns`; `share`, each column is 100%; `rows`, a bar for each period | `columns` |
| `donut` | `slices` | `thin`, the total in the centre; `table`, a list of the shares beside the ring; `labels`, the name, value and share at each slice | `table` |
| `flow` | `flows` | none: sources on the left, uses on the right, one band per flow | |

`area`, `stacked` and `donut` take only values of 0 or more. A negative value throws a `RangeError`.
A stacked look reads a missing value as zero. The readout of a stacked or a share look lists each
series of the column and the total, and the table adds a `Total` column. `totalLabel` names the
whole, `Total` by default. A share look shows the parts as percentages, and its table keeps your
values. Use `curves` for two or three series that the user compares by shape, not by total. A donut
slice says its value and its share of the whole. A donut has no `selectable`. A point on a line or
an area is a ring of its series colour around the card's ground. The active value of the `points`
look has a larger ring.

**The flow chart.** `flows` is a list of `{ source, use, value }`, which is one whole: the money in
is the money out. The chart draws the sources on the left and the uses on the right, and one band
joins each source to each use, with the band's width as the flow's value. `order` names the order
the nodes are drawn in: `value` puts the largest first, `input` keeps the order of `flows`. `maxNodes`
is the most nodes a side keeps, from 3 to 7. The smallest nodes join one node on each side, named
`otherLabel`, `Other` by default. `nodeWidth` and `nodeGap` set the node width and the gap between
nodes, both 8px by default, and are clamped so no label overlaps another or a band. `selectable`,
`selected` and `onSelect` pick a node: `selected` is the node's id, `source:Name` or `use:Name`, and
a band is never picked. The joined node's id is reserved and can never equal a node's name, so a node
named like `otherLabel` never collides with it. The readout of a node or a band
says its amount and its share of the whole.
The table shows one row for each flow, and keeps the chart's height: it scrolls inside a named
region with a sticky header, and that region is a Tab stop only while it overflows.

**The head.** `figure` puts the main figure over the plot, at the size of a stat band's value.
`ranges`, `range` and `onRangeChange` add a range picker under it: the words and an arrow, with no
pill. Open, it is the kit menu, and the picked range has the check. On a phone, a tap reaches the
picker 44px high, and its target stays off the figure and the plot. Give the figure and the plot for
the range you pick. `trend` is `{ value, basis }`. The value stands at the end of the picker's row.
The basis, such as "Compared with the 6 months before", is its tooltip, reachable by Tab. On a phone,
a tap reaches the trend 44px high, and its target stays off the picker, the figure and the plot. With
a mouse, the trend keeps its size. The trend is never drawn on the plot. With none of the three, the chart has no head.

**Series.** A series is `{ id, name, values }`, with an optional `tone`. In `bars`, its `shape` is
`bars`, `bars-below` or `line`. `bars` stand on the zero line. `bars-below` takes positive values and
hangs them under the line.

**Tones.** A series without `tone` takes the next of `accent`, `accent-soft`, `info`, `warn`, `good`,
`bad` and `neutral`. The product accent does not change them. Each full tone is at least 3:1 on the
card and the page in both themes. Each tone has a hover step, `--chart-<tone>-hover`: the tone mixed
25% towards black in light, and 25% towards white in dark, where a lighter shade reads as stronger on
the dark card. Each hover step is at least 3:1 on the card and the page in both themes, and more than
its tone.

**Bars and lines.** A `bars` chart fits its card, does not scroll and draws every bar. A bar is one
flat tone, the full tone of its series, with a small corner at its measured end: `--radius-xs` or a
quarter of the bar's width, whichever is smaller. Its foot stays square on the zero line. It takes
two thirds of its column, and at most 48px. A `line` chart fills under each line with its tone, at
20% at the line's highest value and fading to nothing at the plot's floor. A 1px band of the chart's
ground runs along each side of each line, so the line keeps 3:1 where it crosses a fill. An `area`
keeps its own fill.

**The highlight.** A hover, a tap or the arrow keys make one mark active: a bar, a slice, a point of
a line, or a column of a `line`, `area` or `stacked` chart. The active bar, stacked part, slice or
point takes the hover step of its own tone, and draws no ring. The active slice draws over the slice
after it. In a `line` or `area` chart, the points of the active column take the hover step. A `line`
series in `bars`, and a `spark`, draw a point on the active value. A `bars` chart or a `spark` with a
line keeps 5px free at the top and the floor of its plot, so the plot does not cut that point. While
keyboard focus is in the chart, the active bar, stacked part or slice also takes a 2px ring of
`--strong`, so the focus has a mark of its own. No other mark changes or dims: every mark draws at
full strength at rest and while another mark is active, so every tone keeps 3:1 on the card and the
page. The light fill of a projected period is the one exception to the 3:1: its edge keeps 3:1, and
its fill does not. A dim cannot keep 3:1, because `info` on the dark card is 3.15:1 at full strength. The change
is at once, with no transition. It is the same in every variant, look and tone, in both themes.
A flow band is the one mark that draws its fade at rest, so its full tone marks the active band;
a flow node draws its tone at rest and its hover step while active, like every other mark.

**The active period.** Pass `onActiveChange` to follow the period a reader makes active. A hover,
a focus or a tap reports its index; mouse leave, blur, Escape, a page scroll or a tap outside reports
`null`. It reports only when the index changes, so a move between two series of one period stays quiet.

**Labels.** In `bridge`, the chart prints every step's `short` name under its step, and a name that
does not fit its column wraps at a word break. A bridge column is as wide as its widest word, so a
four-step bridge fits a 300px plot. Where one word alone is wider than the column, the bridge scrolls
so that word still fits. Give each bar a distinct `short` name, never one cut to a fixed length. In
the other variants, `bars` among them, where the period labels do not fit, the chart prints every
second, third or later label, counted from the first projected period, or from the latest
period. Use this for months, because a reader can infer a skipped month. Where the first step prints
the picked period's label, a pick keeps it printed, and a wider step counts from the pick. No two
printed labels overlap, whatever the name length or the width. A name wraps at the size the chart's
text is drawn at, `--text-xs`. A scale caption that does not fit beside its neighbour is left out,
and zero always prints. The readout and the table keep the full name.

**In a table row.** Set `look="inline"` on a `line` chart to show a trend beside a figure in a table
row. The chart draws the line and its fill, 24px high and 24px wide for each period. It has no axis,
no period labels, no table switch and no scroll. On a phone with a touch screen, a tap reaches the
chart over 44px of height, but the chart keeps 24px in the row, so the row stays at most 60px. The line runs from edge to edge, 5px inside the chart. A missing value
breaks the line, and its period has no readout. Keyboard focus opens the readout on the first period
with a value. The chart writes no value on the line, so put the
latest value in the cell next to the chart. A hover or a tap shows the period and its value. The
readout opens above or below the whole chart, so it covers neither the line nor the row's figure.

**Out of the Tab order.** Set `focusable={false}` to keep a chart out of the Tab order, for example
when each row of a table has a chart. The chart then has no focus ring and no keyboard readout, also after a tap. A
screen reader reads the chart's name once, followed by each period and its value. A hover or a tap
still opens the readout. A chart that scrolls keeps its scroll area in the Tab order. A `flow` chart
has no `focusable`.

**Rows.** For categories, such as units with a signed margin, set `look="rows"`. Each row prints its
full `label` above a bar that grows right from zero, or left for a negative value, and the bars use
the full width of the card. A name wider than the card wraps at its spaces. The rows look takes one
`bars` or `bars-below` series, prints no `values`, and throws a `RangeError` for a second series or a
line. Up and Down also step its rows. A key that steps to a row outside the view scrolls that row
into view, with its readout.

**Values and estimates.** Set `values` to print each bar's value past its end, in `formatAxis`: over
a bar that grows up from zero, and under a bar that grows down. A value takes at most half the space
to the next value, at the 12px text size, and stays inside the plot. A value that does not fit there
is left out, and the readout and the table always show it. A chart that prints no value gives that
room to its bars. `legend` shows the legend. Set `estimated` to `'incomplete'` for the period that is
still running, to `'projected'` for a future period, or to `true` for any other estimate. Put the
periods that are not final last. A period with `'incomplete'` or `true` keeps its solid mark in the
series ink. A `'projected'` period is the one exception: it draws as a ghost mark. A bar draws a
dashed edge in the series ink over the light fill of its tone, and a line draws dashed into that
period. Both clear 3:1 at the edge in light and dark. A projected bar narrower than 8px draws its edge
solid at 1px, so the edges of two bars do not merge. The active projected bar also mixes its fill a
quarter of the way to the text colour. Under keyboard focus it takes the same solid 2px ring as a
solid bar. In `bars`, one solid line stands before the
first projected period, and the word "Projected" stands over the projected periods. Where the word
does not fit there, the chart keeps room for it right of the plot. A running period
stays outside that group. The hover and keyboard readout and each table row say "Incomplete",
"Projected" or "Estimated", followed by the `note`. The readout of a period also compares it with the
period before it. Set `compare: false` on a period to show its value with no comparison text.
The readout of a `spark` puts its amount first by size: the period is 13px medium, the amount is
19px semibold and the change is 13px normal. All three keep body or strong ink.

**The table switch.** A switch at the top right shows the same numbers as a chart or as a table. The
table has dense rows, and each column is as wide as its longest cell, so a value stands next to its
period. In a `Card`, the first column starts on the edge of the chart's title, figure and range
menu. In a titled `Card`, the switch stands in the card's title row. `table={false}` removes the
switch and the table. `selectable` with `selected` and `onSelect` lets the user pick a column, which
gets a band behind it.

**Room on the screen.** A `line`, `area` or `stacked` chart or a bridge that is wider than its card
scrolls, and the value axis stays. A chart of periods that is wider than its card opens at its latest
period. A bridge opens at its opening total.

**Keyboard and screen reader.** The switch is the first Tab stop and the chart is the second. A head
adds the range picker and the trend between them in a titled `Card`, and before the switch without
one. Left, Right, Home and End move between columns and announce each one. Enter picks a column when
`selectable` is set. A plot that scrolls adds one more Tab stop for the scroll box. On a touch
screen, the first tap on a mark opens its readout and does not call `onSelect`. After Escape, a new
tap on the same mark opens its readout again. Every value is reachable at full strength by pointer
or keyboard. A readout in a scrolling region stays fully visible over the region and opens above its
mark when that space is available. Where it opens below, it clears the bar it describes. When a tap
or Tab moves the page to show the chart, the readout stays open and its row comes into view, for at
most one second. When the page is still scrolling as a tap opens a readout, the readout stays open
and follows its mark until the page stops, for at most one second. A wheel, a touch move or a scroll
key by the reader stops that move, and the reader's scroll closes the readout.

## Table values

`NumericValue` and `DeltaValue` are a number and a change in a table cell. `RowIdentity` is a company
cell with a logo.

```tsx
<NumericValue value={1250.5} unit="EUR" missing="No amount" />
<DeltaValue value="-3.1%" tone="danger" basisId="basis" />
<RowIdentity symbol="NWD" name="Northwind" logo={logoUrl} href="/companies/nwd" />
```

`NumericValue` tells a missing value from zero. `DeltaValue` prints your sign and uses your `tone`.
The colour never supplies the sign. `RowIdentity` shows the first letter of `symbol` when the logo
does not load. `formatNumericValue` and `formatDeltaValue` from the root entry give the same result as
plain text.
