# Bars

## Filter bar

`FilterBar` is the row of filter chips above a table. Each chip narrows the rows by one field. When a
list of values needs more room than a chip gives, use a [`Dropdown`](actions.md#dropdown).

```tsx
<FilterBar filters={filters} add={addable}
  onChange={(id, value) => setFilter(id, value)} onClear={clearFilters}
  onAdd={(id, value) => addFilter(id, value)} />
```

You control the bar. A filter has `id`, `label`, `items` and an optional `value`. A chip has no
remove mark (×). To let the user clear one filter, make the first row of its `items` an "Any …" row
with an empty value. A pick and Clear all call your handlers, and never change your filters. `add`
and `onAdd` add a Filter control after the chips. Its menu holds one section for each filter that
the bar does not show, with a search field from ten values. When you add the filter in the same
update, the focus goes to the new chip; while filters remain to add, the focus stays on the Filter
control. `clearLabel`, `clearVariant` and `addLabel` change the words
and the look. `size="sm"` gives the chips, Filter and Clear all the
[small control height](#toolbar). Without `size`, a chip is 36px high.

**Several values.** A filter with `multiple: true` holds a list of values in `value`. Its menu shows a
checkbox on each row and stays open after each toggle. Such a filter must have its own
`onChangeValues`, and a toggle calls it with the new list, in the order of its rows. A row with an empty value clears the list.
The chip shows the first value and a count of the others, such as "Missing unit +1". When the chip
is too narrow, the first value ends with an ellipsis and the count stays. Clear all calls
`onClear`, so set the list to `[]` there.

**What the user sees.** A chip shows only the chosen value, or the filter name without a value. Each
chip takes the width of its longest value, up to its cap. The cap is 128px, with the chip's edge,
padding and chevron. A value change does not change that width, and a reload that turns the bar off
and on does not change it. A value longer than the cap ends with an ellipsis. The hover title, the
name that a screen reader reads and the open menu keep the full value. Under the pointer, while
pressed and while its menu is open, a chip has a field's hover edge, as a search field does. The chevron is at the right edge of
the chip.

**Set the cap.** Give a filter `maxWidth`, in CSS pixels, to change the cap of its chip, for example
`{ id: 'category', label: 'Category', maxWidth: 160, items }`. Keep enough room for the filter name.
A `maxWidth` that is not a positive number keeps the default. To change the cap of every chip, set
`--ui-filter-chip-max` in your stylesheet on the bar or on a box around it, such as the toolbar.

**Form panels.** Give a chip `panel` content and a `value` that describes the active filter.
Use `summaries` to reserve chip width for longer values. For more filters, pass `more` with a
label, glyph, panel and selected count for each kind. The bar shows one kind at a time.
Filter kind labels match dropdown option text. On a phone, choose the kind from a select.
The page owns all values.

**The menu and Clear all.** The open React menu fits its longest option, up to the medium panel width. It stays inside the row and never makes the page wider. The menu marks the chip's
value as every dropdown does, with a check in the selected ink and no fill. Clear all clears every filter, and shows only when there
is a value to clear. It keeps its room while it does not show, so the content under the bar does
not move. Clear all draws no edge and no fill. On hover its words darken and take an underline,
with no accent. A disabled or busy bar answers nothing.

**Keyboard and screen reader.** The name of each filter reaches the user through the trigger name
and a hidden legend. When the user clears the last filter, the focus
goes to the Filter control, or else to the next control that Tab would reach.

**Room on the screen.** The bar stands on the page directly above its table card, with no card of
its own. Keep its search field live, because a disabled field is too faint on the page ground.

## Toolbar

`.ui-toolbar` is the row of controls above a list: a search field, then the filters, then the view
switch. Put a create action on its own row above the toolbar, at the left. On a page with a
compact head (`head="compact"` on the [page shell](page-structure.md#page-shell)), put the create action at the end
of the title row instead, as on the task page.

```tsx
<div className="ui-toolbar">
  <SearchField ariaLabel="Search invoices" size="sm" />
  <FilterBar size="sm" … />
  <Dropdown size="sm" … />
  <Segmented label="View" size="sm" … />
  <Button size="sm" iconOnly icon="download">Export rows</Button>
</div>
```

**What the user sees.** Each control on a toolbar line has the same height, so a button beside a
field has the same top and bottom edge. Do not change the size of a control to make it fit. A small
row gives each control `size="sm"`: the search field, the filter bar, a dropdown, a Segmented and a
button. They are 32px high, and on a touch screen the tap layer gives each 44px. A wordless small
button is a circle of that height. The size prop sets the height, not the page structure. So a search field or a
filter bar in a wrapper, or on a line of its own outside the toolbar, keeps it. On a touch screen a
small button or Segmented keeps 32px as a direct child of `.ui-toolbar`, and its tap layer gives 44px. Without React, the classes are `.ui-input--sm`, `.ui-filter-bar--sm`, `.ui-dropdown--sm`, `.ui-seg--sm` and `.ui-btn--sm`, and the medium step is `.ui-input--md`, `.ui-dropdown--md` and so on.
A field without React wraps its input in `.ui-tap`, the wrapper that carries the 44px layer:
`<span class="ui-tap"><input class="ui-input ui-input--sm"></span>`. The small search field stops at 320px. `.ui-toolbar--split` puts the last control at the end of the row,
also on a phone.

A small [query search](forms.md#query-search) takes `size="sm"`, and its chips are then a small filter bar.
In a toolbar the query search takes the free width up to 560px, and its chips grow it downwards. So Group by and the
view switch stay level with its field, and the view switch stands at the end of the row. Each
wordless view option is as wide as the row's control height: 32px. On a touch phone each option's
tap layer reaches the 44px floor itself.

**Room on the screen.** The row wraps only when the text field would be narrower than 6rem. At 560px
and below, each search field takes the full line and the other controls wrap under it. A search field
with exactly one `Dropdown` or `Button` is the exception: both stay on one line, the control takes at
most half of it, and a long text or placeholder ends in an ellipsis. A `FilterBar` and a `Segmented` are groups of
controls, so they wrap. The toolbar
stands 8px above the block that it controls, on the page or inside its card, or 20px on a touch
phone below 560px.

Use the [wide page layout](page-structure.md#page-shell) when saved views, filters, groups and sort share a toolbar.
The search field uses the space left by the other controls on its row.

### Toolbar separator

`.ui-toolbar__sep` is a short vertical line between filter tiles and each control beside them on a
toolbar. It also goes between 2 groups of controls in a floating row, such as the address and the
actions of a link popover.
It is a 1px `--border` line that stands 8px inside the row's top and bottom, so it is always 16px
shorter than the tallest control in the row. It takes the toolbar's gap on each side. It reads 1.24:1 in light and
1.27:1 to 1.50:1 in dark, as every line inside a surface. It is decoration, so give it
`aria-hidden="true"`. The tiles carry their own name for a screen reader. It is a border, so forced
colours keep it.

```tsx
<div className="ui-toolbar">
  <Segmented label="Scope" … />
  <span className="ui-toolbar__sep" aria-hidden="true" />
  <Button icon="filter">All filters</Button>
</div>
```

At 560px and below, a search field takes the whole line, so the separator after it is hidden.
Limit: when the row wraps for another reason, the line can start a new line or end one.

## Floating bar

`.ui-float-bar` is a slim control row that docks at the bottom of its scroll region and floats over
the content above it, such as a viewer's page steps and zoom, or a sheet's primary actions. It stays
visible while the content scrolls.

```tsx
<div className="ui-float-bar">
  <Button variant="ghost" iconOnly icon="minus" aria-label="Zoom out" />
  <span>100%</span>
  <Button variant="ghost" iconOnly icon="plus" aria-label="Zoom in" />
</div>
```

**What the user sees.** The bar is a centred pill on the kit's floating surface, so it reads above
the content it floats over. Put it last in a column and pin it with `margin-top: auto`, so it docks
at the column's foot. It never wraps, and it sits one spacing step above the edge it docks to.

## Selection bar

`SelectionBar` stands under a table with selectable rows. It shows the count of selected rows and
the actions for those rows. To narrow the rows, not change them, use [`FilterBar`](#filter-bar).

```tsx
<DataTable … selected={selected} onToggle={toggle} onTogglePage={togglePage} />
<SelectionBar count={selected.size} noun="documents" onClear={clearSelection}
  actions={[{ id: 'status', label: 'Status', items: statuses }, { id: 'archive', label: 'Archive' }]}
  onAction={(id, value) => change(id, value)} />
```

Put the bar directly after the table, in a block that has the table's width. The bar reads that
width to decide which actions go into More. An action with `items` opens a list, and a pick calls
`onAction` with the action's `id` and the value. An action without `items` is a button that calls
`onAction` with the `id` only. The bar is centred by default, and `place="start"` puts it on the
table's start edge. Keep a destructive action, such as Delete, off the bar. Put it in the row or
behind a `Confirm` on the page.

**What the user sees.** At 0 rows the bar is not drawn. Otherwise it is one pill on the floating
surface of the page's theme, with the shadow of the [floating bar](#floating-bar) and its height.
The bar draws no edge. The count and Clear stand at the start as plain text and a text button, and a separator
sets them off from the actions. The count is semibold `--text`, and it does not wrap. The separator
is the [toolbar separator](#toolbar-separator), 8px from Clear and 8px from the first action at
every width and pointer. A control under the pointer takes the row fill of a floating panel, and
the keyboard focus takes the kit's focus ring. Each action follows as a button at its natural
width, with its name. A pick never changes the name or the width. A list opens above the bar in the
page's own theme, with a search field from ten rows. When the view has no room above the bar, the list opens below it. The
bar sticks 16px above the bottom of the view while rows scroll under it. At the end of the list it
stands in its own room under the last row and never covers it.

**Motion.** A bar that comes after the page has loaded rises 8px and fades in over 250ms. When the
selection goes back to none, the bar goes the same way, with its last count. A bar that comes with
the page is there at once. Under reduced motion the bar shows and goes at once.

**Each pick applies at once, and the rows stay selected.** The bar has no Apply step. Say what
changed in a [`Toast`](content-and-status.md#toast), such as "Status: Ready" and "Updated 2 documents.", and set its
`bottomOffset` so the notice stands over the bar. Ask before an action that removes rows, with
[`Confirm`](overlays.md#confirm).

**Room on the screen.** The bar stays one line. When the actions do not fit, the first actions that
fit stay on the bar, and More at the end holds the rest. More lists the actions by name. A button's
row runs the action. A list's row opens that action's own list from More, under the action's name,
and the focus goes into it. On a phone the bar takes the row, with the count at the start and More
at the end. With large text the count and Clear can take two lines, so the bar stays in the view. A
bar first drawn with large text is as tall as a bar whose text grows after it is drawn, with the
same corners. The page never scrolls sideways.

**Keyboard and screen reader.** The bar is a region named "Selected rows", from `noun`. The Tab order
is Clear, the actions, then More. The count is not a stop. Escape closes an open list first, and a
second Escape calls `onClear`. Your `onClear` moves the focus, such as to the Select all box, because
the bar leaves with the selection. When the focused action goes into More, the focus goes to More.
When More goes, the focus goes to the first enabled action that came
out of it, or to Clear when none of them is enabled. A polite status line says each count, such as "2 documents selected", and
says "No documents selected" when the selection goes back to none.
