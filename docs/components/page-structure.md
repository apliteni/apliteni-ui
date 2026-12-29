# Page structure

## Page shell

`AppShell` draws the navigation, the page title and the account around your page content. A
sign-in page takes [`AuthShell`](#auth-shell). Do not put a second shell or a second top band in it,
because a page has one band.

```tsx
<AppShell sections={sections} pathname={location.pathname} title="Invoices"
  account={{ name: 'Dana Reyes', email: 'dana@example.com' }} onSignOut={signOut}
  palette={{ groups: commands }} renderLink={(section, props) => <Link to={section.href} {...props} />}>
  <InvoiceTable />
</AppShell>
```

`sections` lists the destinations, each with `href`, `label`, `icon` and an optional `count`. A
section can hold sub-items in `items`, each with `href`, `label` and an optional `count`. That
section then opens its sub-items and is not a link itself. To sort the sections under group labels,
give `groups` in place of `sections`: each group has a `label` and its `sections`. A section or a
sub-item takes an optional `status`, as a [`SidebarNav`](#sidebar-navigation) row does, in both
layouts.
[Sidebar navigation](#sidebar-navigation) gives the limits of both and how the current row shows.

The longest `href` that matches `pathname` is the current section or sub-item. When `pathname` is
the row's own path, such as `/invoices`, the row is the page (`aria-current="page"`). When `pathname` is below it, such as
`/invoices/1042`, or the page has a `back` link, the row is the parent section
(`aria-current="true"`). The match is by path segment, so `/invoices-archive` is not below
`/invoices`. `word` names the product. Its default is `apliteni-ui`, so set it. `brand` replaces
the mark, and `brandHref` is its link, `/` by default. `renderLink` lets your router draw each
section and sub-item link.

**Two layouts.** `layout="topbar"`, the default, has a sidebar with the sections and a band with
the search trigger, the command palette and the theme switch. `layout="rail"` has only the side
rail, with the sections and the account at its foot. It has no search trigger, no command palette,
no Cmd+K, no theme switch and no section counts, and it takes no `bandControl` and no
`headControl`. `width="centered"` is the default. `width="wide"` removes the limit on the content
column. `width="full"` also removes the content column's padding, for a page whose parts reach its
edges. In the topbar layout with a sidebar, it also puts `title` in the band as the page's `h1`,
with `tools` after it.

**The title row.** `title` is the page's one `h1`, and `lede` is one line under it. `tools` puts
small tools for the whole page at the end of the title row, such as a version badge, a period
picker or a `size="sm"` button. Tools that do not fit go under the title. At 560px and below the
tools always stand under the title, so the page does not move when the fonts load. `actions` puts
the page's buttons in their own row under the title. `back` puts a [back link](#back-link) above
the title. `head="compact"` puts `actions` at the end of the title row, after `tools`. The next block
stands 32px under the row, the group gap. At 560px and below those actions stand under the title with the
tools. Use it for a list page with one create action, such as New task above a
[toolbar](bars.md#toolbar). A band title ignores it.

**Bookmarks.** `bookmarks` takes the person's list, `items`, and `onChange`. The kit stores no list:
keep it where your app keeps the person's settings, and give back the list that `onChange` sends. The
sidebar then ends with a Bookmarks group, as [Sidebar navigation](#sidebar-navigation) says, and a
round bookmark button stands directly after the title, also on a band title. Its name is "Add
bookmark". On a saved page the glyph is filled and the name is "Bookmarked. Remove bookmark". A
press adds the page, with its path and its title, at the end of the list. A press on a saved page
removes it and shows a toast with Undo and a ring for 8 seconds. Undo puts the bookmark back in its
old place. When the first or the last bookmark moves the button between the band and the page, the
focus goes to the button again, also through Undo. Put `AppShell`
inside `Toast`. A bookmark row is the current page when its path is the
page's path, and the current section of a deeper page, as a section row is. A page with
`title={null}` has no button.

**The account menu.** `accountItems` adds rows, such as Account settings and Support, at the top of
every account menu. A row takes `href` to go to a page, or `onSelect` to open something in place. A
row's `icon` is optional. If no row has an icon, the Theme row and Sign out show no icon either.
Give `external` to a row with an `href` to another site. The row opens in a new tab and ends with the
external-link glyph. A screen reader hears "opens in a new tab" after its name. Any dropdown row
takes the same `external`. A separator stands before Sign out. In the topbar layout, a Theme row opens a submenu with Auto,
Light and Dark. Right and Enter open it, Left and Escape close it, and the focus goes back to the
row. On a phone the submenu replaces the rows, under a back row. The account button's name is "Signed in as", the name and the address. It holds
each line of text that the button shows, and the menu has the same name.

**Topbar layout only.**

- `searchLabel` gives the words and the accessible name of the search trigger, at every width. Its
  default is "Search or run a command…". `searchShortLabel` is deprecated, and the shell does not
  draw it.
- `palette` gives the command palette its groups. Without it, the shell still draws the palette,
  and the palette lists the sections under their group labels, or each sub-item with the name of
  its parent. `onNavigate` routes a pick in the palette as [Command palette](actions.md#command-palette)
  says. A `palette` with its own `onNavigate` wins.
- `bandControl` stands under the sidebar head, and on a phone at the head of the menu drawer.
  `headControl` is one glyph control in the sidebar head, before the fold button.
- `bandActions` puts one or two glyph controls, such as a notification bell, at the right end of
  the band, in each sidebar structure and at every width. Give each one a hover title. With a
  sidebar, they stand before the menu button, and search keeps the centre of the band while it has
  room. Where the band is short of room, search moves off the centre and shrinks, and never goes
  under an action. With no sidebar, they stand before the theme switch. Each action is a 40px
  square with a 17px glyph, for a `Button` and a dropdown trigger alike. The glyph stays in the
  centre with or without a count. A count in a dropdown trigger is a red pill on the trigger's top
  end corner, with a 2px ring in the band's colour that cuts it from the glyph. The focus ring
  passes under it, so no ring line crosses the digits. A long count, such as 99+, grows over the
  glyph and stays clear of the next control. Give the trigger a name that holds the count, such as
  "Notifications, 99+ unread".

**What the user sees.**

- Above 720px a button folds and unfolds the sidebar or the rail. The shell stores the choice in
  the `apliteni-ui-rail` cookie, and `defaultCollapsed` sets the first state. For a folded row, see
  [Sidebar navigation](#sidebar-navigation). A folded rail takes clicks only on the glyph column, so
  a click beside it reaches the page.
- At 720px and below, the sidebar goes away and a 52px band shows. In the topbar layout, the band
  holds the brand mark, the page title on one line, the search trigger, the band actions and a menu
  button. In the rail layout, it holds only the menu button and the mark. The menu button opens the
  full section list in a drawer, from the side of the menu button: the right in the topbar layout
  and the left in the rail layout. `drawerSide` chooses the side in either layout. The drawer keeps
  two or more group labels, and leaves out the label of one group. The account stays at the foot of
  the drawer, as on the rail. A press on a section, Escape, a wider window or a new `pathname`
  closes the drawer, and the focus goes back to the menu button. So a pick in `bandControl` that
  changes `pathname`, such as a product switch, closes the drawer, and a pick that keeps it, such as
  a business switch, leaves the drawer open. A pick of an account row or Sign out also closes the
  drawer, before the row's `onSelect` or `onSignOut` runs. If that opens a dialog, the focus goes
  into the dialog.
- Below 560px each band control is a 40px glyph with no border. A band action keeps a 44 by 44px tap
  zone. The search trigger shows only its glyph and keeps the same accessible name.
- The open sidebar and the phone menu have two columns: the symbols, then the words. A sub-item
  keeps the indent of its list. A custom `brand` keeps its own width, so the product name moves
  with it. In the open sidebar, the product name stays on one line and ends where the fold button's
  gap starts. A longer name ends in an ellipsis, and the brand link keeps the full name in its
  accessible name and its `title`. The phone menu's head shows the logo before the product name. A
  folded sidebar puts each section icon and the avatar on one centre line. Hover and keyboard focus
  on the folded account button show its name beside the sidebar and move nothing in it. A name
  that shows beside the folded sidebar paints over the page, its band and its sticky bars. It
  paints under a menu in the page, a modal, a drawer and a toast. A menu in the band or in a
  sticky bar paints under the name where the two meet.
- The current section is one quiet fill behind its row. A row under the pointer has a lighter fill.
  In the topbar layout, a shell with one destination, no back link and no bookmark draws no
  sidebar, no fold control and no menu button, and the section stays in the command palette. The
  rail layout always draws the rail.
- In the topbar layout, the theme switch applies the stored theme when the shell mounts, or follows
  the system. A page that sets its own `data-theme` must also set `data-theme-choice`, or store the
  choice. Otherwise `<html data-theme="light">` on a dark system turns dark when the shell mounts.

**Keyboard and screen reader.** The shell draws one `<main>` landmark, and each navigation landmark
has its own name. The band is a `<header>` outside the navigation. The page title in the phone band
is hidden from screen readers, because the `h1` keeps the name.

**Room on the screen.** The rail is sticky and scrolls. A dropdown inside the rail opens out of it.
A folded rail at the right edge of a page adds 175px to the scroll width of the page.

## Back link

`BackLink`, or the `back` prop of `AppShell`, goes up from a subpage to the page that holds it. It
is not a history step. When a page takes one: [Going back](../../guidelines/going-back.md).

```tsx
<AppShell back={{ href: '/invoices', label: 'Invoices' }} … />
```

**What the user sees.** A link with an arrow and the name of the parent page, as the sidebar writes
it, above the title in the place of a trail. In `AppShell` the arrow starts on the left edge of the
title. A long name is cut, not wrapped. For how the sidebar
marks the section of the parent page, see [Page shell](#page-shell). Without an `href`, it draws
nothing. For a `javascript:` address, see [Escaping and URLs](shared-helpers.md#escaping-and-urls). `as` lets a
router link draw it.

**Keyboard and screen reader.** It is an `<a href>`. The arrow is hidden from screen readers.

## Route tabs

Each `NavTabs` tab is a link to the address of a sibling route. For panels on one page, use
[`Tabs`](forms.md#tabs).

```tsx
<NavTabs items={[{ id: 'open', label: 'Open', href: '/invoices/open', badge: 4 },
  { id: 'paid', label: 'Paid', href: '/invoices/paid' }]} active="open" />
```

`variant` is `underline`, the default, or `pill`. `renderLink` has the same signature as in
`AppShell`. Item ids must be unique. An item with no `href` uses its id as a fragment.

**What the user sees.** The tabs stay on one row and never wrap. When they are wider than the
column, the row scrolls inside itself, a shade marks each edge with more tabs, and the page does not
get wider. The current tab has an accent label, on a soft fill in the pill appearance and above an
accent bar in the underline appearance. A disabled item is text that the user cannot focus. A badge
of zero stays visible. A null or empty badge is not drawn.

**Keyboard and screen reader.** The tabs are native links, and the current one has
`aria-current="page"`. `ariaCurrent="location"` marks it instead, as a reading bar's section links do.
When the keyboard reaches a tab, the row scrolls to show the tab and its full
focus band, and the page does not move. A row that overflows and has only disabled tabs is one
keyboard stop. In forced colours, both appearances keep a visible mark on the current tab.

**Room on the screen.** The row sizes itself on mount, on a route change and on a resize, and it
keeps the user's scroll position.

## Sidebar navigation

`SidebarNav` is the section list for a layout of your own. [`AppShell`](#page-shell) draws this list
for a product page.

```tsx
<SidebarNav sections={[{ label: 'Billing', items: [{ id: 'inv', label: 'Invoices', href: '/invoices', badge: 4 }] }]}
  active="inv" />
```

It takes flat `items` or captioned `sections`, rows with sub-items, badges and `renderLink`. Nesting
stops at one level. A sidebar takes captions (group labels) or sub-items, never both. The types
refuse the mix, and in development `SidebarNav` warns. These rules also hold for the sidebar of
`AppShell`. When the current page comes into a group, the group opens, and its row shows as current.
A folded row keeps its name and its count for keyboard and pointer users. A caption looks like a
[dropdown](actions.md#dropdown) group label. It keeps 6.24:1 on the sidebar in dark and 6.11:1 in light, and
5.60:1 in the phone drawer in dark, under every accent.

**Bookmarks.** `bookmarks` adds a Bookmarks group as the last group. Each row shows the bookmark
glyph, the name and an optional one-line `value`, such as "3 waiting", in body ink. The value is part
of the row's name: "Late payouts, 3 waiting". An empty list draws no group: no title, no line and no
link. The bookmark button after the page title is how a person adds the first one. On a folded rail
a row shows its glyph alone, and the values go away. The group keeps its title with either form of
the sidebar, because the person builds it. Your app owns the list: `SidebarNav` only draws it.

```tsx
<SidebarNav sections={sections} active="mark-late"
  bookmarks={[{ id: 'mark-late', label: 'Late payouts', href: '/payouts/late', value: '3 waiting' }]} />
```

**A status sign.** A row takes `status`, with `text` and an optional `tone`: `danger`, the default,
or `warn`. Put the count in the text, such as "3 failed syncs". The row ends with a sign in the
status ink, before a group's caret, and its name ends with the text: "Workspace, 3 failed syncs".
Keyboard focus, a resting pointer and the first tap open the text in a readout. The next tap follows
the row or opens the group. On a folded rail the sign takes the place of the row's glyph. A closed
group shows its sign. An open group fades its sign out and leaves the status to its rows, so give
the same `status` to the row inside that it is about. An empty `text` and a disabled row show no sign.

```tsx
<SidebarNav items={[{ id: 'workspace', label: 'Workspace', icon: 'user', status: { text: '3 failed syncs' },
  items: [{ id: 'connections', label: 'Connections', href: '/connections', status: { text: '3 failed syncs' } }] }]} />
```

## Top bar

`TopBar` is the product band of a site or documentation page that has no `AppShell`, because
[a page has one band](#page-shell).

```tsx
<TopBar word="Strategy" view={<ViewSwitch items={views} active="deck" />}
  version={<VersionSwitcher versions={versions} value="v3" onChange={setVersion} />}
  theme={<ThemeToggle />} account={<AccountMenu name="Dana Reyes" email="dana@example.com" onSignOut={signOut} />} />
```

Each slot is optional. A bar with no account is the signed-out bar. On a phone the bar has two rows.
The current view in `ViewSwitch` has the neutral selected fill: the strong ink on the surface, never
the accent. The version button shows only the chosen name. Its menu shows each name with its badge
and a tick on the chosen one. They follow `value` until you change it. `AccountMenu` marks the page
named by `current` with the selected style: the strong ink on a quiet fill. Its glyph takes the
same ink, and the row keeps the fill under the pointer. In forced colours the row takes the
system highlight. Its button's name is the initials and then "Account", such as "DR Account", so
the name starts with the text that the button shows. Assistive technology reads the initials once,
in the name.

`reading` turns the bar into the reading bar of a documentation page: one row of 52px, two rows of
104px up to 720px, standing on the page column (`--measure`) and stuck to the top. Wrap the page in
`.ui-read`, and put its column in `.ui-read__col`, its title in `.ui-read__head` and each section in
`.ui-read__part`, with the text line `--prose-dense`. The `view` slot takes a `NavTabs` of the
sections, with `ariaCurrent="location"`. The caller sets `active` to the section in view as the reader scrolls. Its labels keep their room when the current link changes.
`hideOnScroll` hides the bar on scroll down and brings it back on scroll up, and returns it when the
keyboard reaches a control in it. `VersionSwitcher` takes `align="end"` so its menu stays in the
window at the bar's end. `AccountMenu` takes `withTheme` to add the Theme row, whose Auto, Light and
Dark submenu sits in the same panel.

```tsx
<div className="ui-read">
  <TopBar reading hideOnScroll word="Handbook" brandHref="#top"
    view={<NavTabs items={sections} active="mission" ariaCurrent="location" />}
    version={<VersionSwitcher versions={versions} value="v3" align="end" />}
    account={<AccountMenu name="Dana Reyes" email="dana@example.com" withTheme
      items={[{ label: 'Connect agent', value: 'agent', icon: 'plug' }, { label: 'Feedback', value: 'feedback', icon: 'chat' }]} />} />
  <main className="ui-read__col">
    <div className="ui-read__head"><h1 className="ui-page-title">Strategy</h1></div>
    <section className="ui-read__part" id="mission">…</section>
  </main>
</div>
```

## Auth shell

`AuthShell` centres one card for a sign-in or sign-up page and puts the brand above it. `split` puts
the brand on the branded ground beside the task, which stands on the plain page with no card box.
`tagline` is the slogan under the brand. `brandAbove` stands the brand on the ground above the card
and centres the title with a line under it. The ground is `--ui-auth-ground`, a gradient that a
product may override with its own colour or gradient.

```tsx
<AuthShell brand={<img src="/logo.svg" alt="Example" />}><SignInForm /></AuthShell>
<AuthShell split tagline="Access the design system with your work account." brand={logo}><SignInForm /></AuthShell>
```

## Three-column page

`ThreeColumnPage` shows a chain of three columns, such as folders, files and a file. Put it in
`AppShell` with `width="full"`, so its lines reach the band and the page's foot, and give `AppShell`
the page `title`, which the band shows.

```tsx
<AppShell width="full" title="Library" sections={sections} pathname="/library" account={account} onSignOut={signOut}>
  <ThreeColumnPage depth={depth} onDepthChange={setDepth} depthHref={(to) => libraryAddress(to)} columns={[
    { title: 'Folders', count: 5, countLabel: '5 folders', children: <FolderRows /> },
    { title: 'Shared', count: 3, countLabel: '3 files', menu: { sections: sortAndFilter, onSelect }, children: <FileRows /> },
    { title: 'Contacts', children: <div className="ui-columns__body"><FileFacts /></div> },
  ]} />
</AppShell>
```

`columns` holds the three columns. Leave out the third when the selected parent has no children:
the second column then takes its space and shows the empty state. Each column takes a `title`,
which is its `h2` and the words of a back link to it, an optional `count` with its spoken
`countLabel`, optional `tools`, and its `children`. While a filter is on, give the count as "2 of
3". A `menu` takes the rows of a `Dropdown` menu, and the title then opens the menu. Without it, the
title is plain text. A menu row with `selected`, true or false, is one choice of its group, and the
current choice shows the menu's tick. Put the actions in the first group and each set of choices in
a labelled group. A menu taller than 300px takes `scroll` with its height, so every row shows.

`depth` is 1, 2 or 3: how far down the chain the reader is. Pass `depth` with `onDepthChange`, or
let the page keep it from `defaultDepth`, which is 2. `children` can be a function that gets `open`.
In either case, a row calls `open` to take the reader one step down, to the next column.
`onDepthChange` hears the back link and `open`. Give `depthHref`, so that the back link goes to the
address of the depth above. The browser follows that address first, and then the page changes the
depth, so an app that reads the address lands on the parent.

`resizable`, off by default, lets the reader drag the line after column 1 and after column 2.
`onResize` gets the widths of column 1 and column 2 in px at each change, also during a drag. The
page keeps the widths until a reload. To keep them longer, save them from `onResize` and give them
back in `widths`.

A column's list uses the sidebar's rows (`ui-nav__item`) inside `.ui-columns__list`. A row ends with
`.ui-columns__end`, a count or a date. A row that opens a column ends with a `chevronRight` glyph in
`.ui-nav__ic.ui-columns__into`. Other content, such as an empty state or a skeleton in a busy
region, stands in `.ui-columns__body`, on the title's edge.

**What the user sees.**

- In a page area wider than 860px, three columns. Column 1 is 240px. Column 2 is 26% of the page
  area, from 260px to 320px. Column 3 takes the rest, at least 360px. Each column scrolls alone
  below its header row, and a 1px `--border` line from the band to the foot stands between two
  columns.
- In a page area of 860px or less, two neighbour columns: the parents and the children at depth 1
  and 2, and the children and the open child at depth 3. The first takes 40%, and at least 200px.
  So an open sidebar on a small laptop gives two columns, as a tablet does.
- In a window of 560px and less, only the column at the depth, and the page scrolls as one.
- With `resizable`, in a page area wider than 860px, the reader drags the line after column 1 or
  column 2. Column 1 takes 200px to 320px, column 2 takes 240px to 420px, and column 3 keeps at
  least 320px. With three columns, the first line trades width with column 2, so column 3 stays.
  The target is 12px wide over the full height, 44px on a touch screen, and shows the resize
  cursor. Under the pointer, in a drag and with the keyboard focus, the line turns 4px of
  `--muted`, never the accent. The columns follow the pointer with no motion. A double click puts
  that line back to its first width. In a page area of 860px or less no line moves. When a line
  goes with the focus on it, the focus goes to the open column's title.
- When a column before the first one on show is hidden, a back link above the columns names it.
- Each header row has one height, so the titles stand on one line. The title has the card title's
  size, and a long title ends in an ellipsis. The count follows it, and the tools stand at the row's
  end.
- A list's glyphs start on the title's edge. A step list and a table keep their own inset: the step
  mark stands 4px in, and a table's words stand in by the cell's inset, as in a card.

**Keyboard and screen reader.** Each column is a region named by its title. A count with a
`countLabel` is read as that label. When a move hides or removes the control that had the focus,
the focus goes to the title of the column at the depth, or to its menu
button. A column's scroll box
shows the inward focus band on its four sides. The back link is named "Back to" and the column's
title. On a touch phone each list row and the title menu have a 44px target. A line that resizes is
a separator, named by the title of the column it sizes, with its width, limits and a "240 pixels"
text. Left and Right move it 16px, with Shift 48px, and Home and End take it to its limits. Escape
in a drag puts the widths back to where the drag started. A pointer gives the line the focus with no
ring, and a key shows the ring.

## Split layout

`SplitLayout` checks values against their source document, such as the fields read from an invoice.
Put it in `AppShell` with `width="full"` and no `title`, so the page holds its own `h1` in the first
pane.

```tsx
<AppShell width="full" sections={sections} pathname="/invoices/1042" account={account} onSignOut={signOut}>
  <SplitLayout primaryLabel="Extracted fields"
    primary={<><h1>Review invoice 1042</h1><h2 className="ui-card__title ui-split__name">Extracted fields</h2><Fields /></>}
    preview={{ title: 'Document preview', children: <InvoiceSheet />, state, onRetry: reload }}
    actions={<Button variant="primary" onClick={next}>Continue to approval</Button>}
    zoom={zoom} onZoomChange={setZoom} />
</AppShell>
```

`primary` holds the title, the values and the totals. `primaryLabel` names that pane, `Details` by
default. `actions` holds
the buttons at the foot of the first pane, the committing one first. `preview` takes the pane's
`title`, the sheet's `children`, a `state` of `ready`, `loading` or `unavailable`, and `onRetry` for
the Try again button of the unavailable state. `zoom` is `fit`, `50`, `100`, `150` or `200`. Pass
`zoom` with `onZoomChange`, or let the layout keep it from `defaultZoom`, which is `fit`.
`resizable` works as on the [three-column page](#three-column-page), for the one line between the
panes: `onResize` gets the first pane's width, and `primaryWidth` gives it back. The layout holds no
data and no rules of its own.

**What the user sees.**

- Under the band, the page splits into two panes from the band to the foot. The first takes 60% and
  the preview 40%, with a 1px `--border` line between them. Neither pane is a card.
- With `resizable`, above 860px, the reader drags the line between the panes. The first pane takes
  320px to 860px, and the preview keeps at least 320px. A layout narrower than 640px, as beside an
  open sidebar, has no line. The line looks and moves as the three-column page's line, and a double
  click puts it back to 60%. When the line goes with the focus on it, the focus goes to the
  preview's title.
- The first pane holds the values that will be saved. A value in its key-value list or table is
  heavier than its label. Give the pane's own name the `ui-split__name` class, so it takes the
  accent. The preview takes neither the heavier value nor the accent name.
- The preview pane is the document ground, `--ui-document-ground`, from edge to edge. Its title and
  zoom tools stand on the page ground at its top, and the sheet is a kit page, 420px wide.
- Above 860px each pane scrolls on its own, and the sidebar and the band stay outside both. The
  action row stays at the foot of the first pane.
- Fit shows the whole sheet, however low the pane is, and never draws it above 100%. While Fit is on
  it has the selected fill, ink and weight. Zoom out and Zoom in step through 50%, 100%, 150% and
  200%, and a sheet larger than the pane scrolls inside it.
- At 860px and below, the panes stack in source order in one scroll. The preview tools stay at the
  top while the preview passes, and the action row stays at the foot of the screen. A control that
  the focus scrolls into view stops above the action row.
- While the preview loads, the sheet shows a skeleton and the zoom is off. An unavailable preview
  shows "Preview unavailable" and Try again in place of the sheet.

**Keyboard and screen reader.** The first pane is a region named by `primaryLabel`, and the preview
is a region named by its `h2`. A pane is a Tab stop only while it has something to scroll, and then
shows the inward focus band. The scale is read when it changes, Fit is a toggle button, and the
loading sheet says "Loading the preview". A zoom step that reaches its end turns off, and gives
the focus to the other step; Try again gives the focus to the
preview's title. The order is the content,
the preview, then the actions. On a touch phone each zoom control and each action has a 44px target.
A line that resizes is a separator named by `primaryLabel`, takes the three-column page's keys, and
is a Tab stop before the preview's tools.

## Footer

`Footer` ends a site page or an app page. `variant` is `full`, `slim` or `app`.

```tsx
<Footer variant="full" word="Ledger" tagline="Made for finance teams" legal="© 2026 Example Ltd" />
```

The `slim` and `app` footers draw only the legal row: `legal`, `legalLinks` and the `switcher`. The
`full` footer adds the brand, the `tagline`, the link `columns` and the `social` links. Its columns
stand side by side above the phone width and stack on a phone. `brand={false}` hides the whole brand
block. Set `word` and `legal`, because their defaults are `Strategy` and "© <year> Apliteni".

## Kit words

`KitWordsProvider` gives the kit the words of your language. Put it around your app once. Each key
that you leave out keeps its English text. A prop of a component, such as `searchLabel`,
`closeLabel`, `placeholder`, `label`, `empty` or `scrollLabel`, wins over the provider.

```tsx
import { KitWordsProvider, type KitWords } from '@apliteni/apliteni-ui/react';

const words: Partial<KitWords> = {
  signOut: 'Выйти',
  close: 'Закрыть',
  resultCount: (count) => (count === 0 ? 'Нет результатов' : `${count} ${plural(count)}`),
};

<KitWordsProvider words={words}><App /></KitWordsProvider>
```

A key that holds a value from the screen is a function, so each language puts the value where its
grammar needs it. `resultCount` gets the number of rows, so a language with more plural forms than
English can choose the correct form.

| Key | English text | Where it shows |
|-----|--------------|----------------|
| `signedInAs(name, email)` | Signed in as Dana Reyes, dana@example.com | The name of the account button in `AppShell` |
| `signOut` | Sign out | The last row of each account menu |
| `account` | Account | The name of `AccountWindow`, and the word after the initials in the name of the `AccountMenu` button |
| `theme` | Theme | The Theme row of the account menu and its submenu, and the name of `ThemeChoice` |
| `themeAuto`, `themeLight`, `themeDark` | Auto, Light, Dark | The theme names in the account menu and in `ThemeToggle`. `ThemeChoice` uses Light and Dark too |
| `themeSystem` | System | The first card of `ThemeChoice` |
| `themeSwitch(current, next)` | Theme: Dark. Switch to light. | The name of `ThemeToggle` |
| `themeShown(current)` | Dark theme | The words beside a `labelled` `ThemeToggle` |
| `backFrom(label)` | Back from Theme | The back row of the Theme submenu on a phone |
| `collapseSidebar`, `expandSidebar` | Collapse sidebar, Expand sidebar | The fold button of `AppShell` |
| `sidebar` | Sidebar | The name of the `AppShell` sidebar |
| `sections` | Sections | The `AppShell` section list, and the back button of `AccountWindow` on a phone |
| `menu` | Menu | The menu button of `AppShell` on a phone |
| `menuSections` | Menu sections | The section list in the `AppShell` menu drawer |
| `bookmarks` | Bookmarks | The title of the Bookmarks group of `SidebarNav` |
| `addBookmark` | Add bookmark | The name and the tooltip of the bookmark button of `AppShell` on a page that is not saved |
| `removeBookmark` | Remove bookmark | The tooltip of the bookmark button on a saved page |
| `bookmarked` | Bookmarked. Remove bookmark | The name of the bookmark button on a saved page |
| `bookmarkRemoved` | Bookmark removed | The toast after a bookmark is removed |
| `undo` | Undo | The action of that toast |
| `close` | Close | The close button of `Modal`, `AccountWindow` and `Drawer` |
| `search` | Search or run a command… | The `AppShell` search trigger and the `CommandPalette` field |
| `commandPalette` | Command palette | The name of the `CommandPalette` field |
| `paletteResults(label)` | Command palette results | The name of the `CommandPalette` list |
| `noMatches` | No matches | The `CommandPalette` text when no row matches |
| `resultCount(count)` | No results, 1 result, 4 results | The count that a screen reader hears in `CommandPalette` |
| `hintMove`, `hintRun`, `hintClose` | move, run, close | The key hints at the foot of `CommandPalette` |
| `table` | Table | The name of a `DataTable` that scrolls |
| `noRows` | No rows | The `DataTable` row when there are no rows |
| `loadingRows` | Loading rows… | The `DataTable` row while `loading` is on and there are no rows |
| `selectAllRows` | Select all rows on this page | The `DataTable` box that selects the page |
| `selectRow(name)` | Select Invoice 12 | The `DataTable` box of one row |
| `holdHint` | Hold to confirm | The words above a `hold` `Button` |
| `holdHelp` | Hold to confirm, or press twice. | The description of a `hold` `Button` |
| `fieldAction(verb, label)` | Show password, Hide password, Clear name, Copy payment link | The field action of `TextField` and the name of `CopyButton`. `verb` is `show`, `hide`, `clear` or `copy` |
| `copied`, `copyFailed` | Copied, Copy failed | The status after a copy in `CopyButton` and `Snippet` |
| `copyCode` | Copy code | The copy button of `Snippet` |
| `edit`, `add`, `change` | Edit, Add, Change | The link of a `KeyValueList` setting row that opens its modal. Add shows when the row has no value, and Change on a secret |
| `factTitle(verb, label)` | Edit billing email, Add phone | The title of the modal that a `KeyValueList` setting row opens. `verb` is `edit` or `add` |
| `update`, `cancel` | Update, Cancel | The buttons of the modal that a `KeyValueList` setting row opens |
| `saving`, `saved`, `notSaved` | Saving…, Saved, Error: Not saved. | The save status on the line of a `KeyValueList` setting row's link |
| `hidden` | Hidden | The spoken name of the mask of a secret on a `KeyValueList` setting row |
| `about(label)` | About legal name | The info button of a `locked` `KeyValueList` setting row |
| `requestChange`, `sendRequest` | Request change, Send request | The link of a `locked` setting row and the button of its request modal |
| `requestTitle(label)`, `newValue(label)` | Request a change to your legal name, New legal name | The title and the field of the request modal |
| `fileCount(count, limit, uploading)` | 2 of 5 files, 1 uploading | The count above the list of `FileField`. `limit` is `undefined` when the field has no limit |
| `removeAll` | Remove all | The button above the list of `FileField` |
| `remove`, `retry` | Remove, Retry | The buttons of a file row in `FileField` and `FileDrop`. `retry` is also the link after a failed save of a `KeyValueList` setting row |
| `uploading`, `uploadFailed` | Uploading, Upload failed | The state of a file row |
| `uploadProgress(status, percent, size)` | Uploading 40% of 2 MB | The second line of a file row while it uploads |
| `dragFile`, `dragFiles` | Drag a file here, Drag files here | The drop area of `FileField`, for one file and for more files |
| `orFile`, `orFiles` | or, or paste an image, or | The words between the drop text and the choose button |
| `dropFile`, `dropFiles` | Drop to replace, Drop to add files | The drop area of `FileField` while a file is over it |
| `chooseFile`, `chooseFiles` | Choose a file, Choose files | The choose button of `FileField` |
| `selectMonth`, `selectPeriod`, `selectDate`, `selectDates` | Select a month, Select a period, Select a date, Select dates | The `DatePicker` trigger with no value, for each `mode` |
| `dateFrom(date)`, `dateUntil(date)` | From 2 Mar 2026, Until 31 Mar 2026 | A `DatePicker` range with one end only |
| `previousYear(year)`, `nextYear(year)` | Previous year, 2025 | The step buttons of a `DatePicker` in month mode |
| `previousMonth(month)`, `nextMonth(month)` | Previous month, February 2026 | The step buttons of a `DatePicker` in day mode |
| `periodShortcuts` | Period shortcuts | The name of the preset group of `DatePicker` |
| `today`, `thisMonth` | today, this month | Added to the name of the current day or month in `DatePicker` |
| `selected`, `rangeStart`, `rangeEnd`, `inRange` | selected, range start, range end, in range | Added to the name of a `DatePicker` cell |
| `footer` | Footer | The name of the link list of `Footer` |
| `legal` | Legal | The name of the legal link list of `Footer` |
| `loading`, `loaded` | Loading…, Loaded | What a screen reader hears from `BusyRegion` |
| `noAccess` | You don’t have access | The title of `Denied` |
| `needs` | Needs | The word before the permission in `Denied` |
| `pagination` | Pagination | The name of `Pagination` |
| `firstPage`, `previousPage`, `nextPage` | First page, Previous page, Next page | The glyph steps of the `steps` pager |
| `pagerFirst`, `pagerPrev`, `pagerNext`, `pagerLast` | First, Prev, Next, Last | The steps of the `numbered` and `jump` pagers |
| `pageNumber(page)` | Page 3 | The status of a pager with no total |
| `pageOfPages(page, last)` | page 2 of 3 | What a screen reader hears after the count of the `steps` pager |
| `rowCount(count, shown)` | 1 row, 4,812 rows | The count of the `steps` pager. `shown` is the formatted number. A `totalLabel` prop wins |
| `rowRange(from, to, total)` | 41–50 of 95, 0 of 0 | The status of the `numbered` and `jump` pagers. `from` and `to` are the same on a page with one row |
| `jumpPage`, `jumpOf(last)` | Page, of 10 | The page box of the `jump` pager |
| `rowsPerPage` | Rows | The page size control of `Pagination` |
| `on` | On | The badge of a `Tile` that is on, and the end of its name |
| `assistant` | Assistant | The title and the name of the `AssistantDock` window |
| `askAssistant`, `openPage`, `collapse` | Ask assistant, Open page, Collapse | The corner button and the head of the `AssistantDock` window |
| `history`, `searchConversations`, `newChat` | History, Search the conversations, New chat | `AssistantTools` |
| `startWithQuestion`, `youAsked`, `message`, `send`, `stop` | Start with a question, You asked:, Message, Send, Stop | The thread and the message box of `AssistantDock` |
| `stepState(state)` | , done | The hidden end of each `AssistantDock` step: done, in progress or not started |
| `stepPosition(step, count)` | Step 2 of 3 | The line over the bar of `StepForm`. The count is the number of steps |
| `stepsCompleted`, `stepsComplete(done, count)` | Completed steps, 1 of 3 steps complete | The name and the value of the `StepForm` bar |
| `stepDone`, `stepBlocked` | Done, Blocked | The word at the end of that line |
| `stepIsBlocked(name, reason)` | Access is blocked. Enter a product URL to continue. | What a screen reader hears when a step of `StepForm` is blocked |
| `back`, `continue` | Back, Continue | The buttons of `StepForm` |

`DatePicker` takes the names of months and days from its `locale` prop, such as `locale="ru"`.

These words do not change with the provider:

- The key caps in the palette, such as `esc` and `Ctrl K`. They are the names on the keyboard.
- The brand words of `Footer`, such as Apliteni and the `word` prop. They are names.
- The numbers of `Pagination`. They have the English form, such as 4,812.
- The words of `QuerySearch`, `FilterBar`, `SearchField`, `Dropdown`, `SelectionBar`, `LoadMore`,
  `EmptyState`, `Success`, `Toast`, `Wizard`, `Timeline`, `SidebarNav`, `SplitLayout`,
  `KeyValueList`, `Chart`, and the `label` and `dropLabel` of `FileDrop`.
- The names View of `ViewSwitch` and Version of `VersionSwitcher` in `TopBar`, Tabs of `NavTabs`,
  and Zoom, Zoom in and Zoom out of the `SplitLayout` zoom buttons.

Issue 791 names other parts, so the provider does not cover the parts of the last two items yet.
