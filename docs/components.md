# Components (`@apliteni/apliteni-ui`)

This page tells you which component to use for a screen, how to call it and what the user sees.
[foundations.md](foundations.md) gives the tokens and the floors that every component keeps. The
design rules for a screen are in [the guidelines](../guidelines/overview.md). React's notes are in
[react/README.md](../react/README.md).

```tsx
import '@apliteni/apliteni-ui/css';
import '@apliteni/apliteni-ui/react/css';
import { Button } from '@apliteni/apliteni-ui/react';

<Button variant="primary" onClick={save}>Save</Button>
```

## Entry points

| Import | Use |
|--------|-----|
| `@apliteni/apliteni-ui/react` | The React components. Most screens need only this entry and the two stylesheets. |
| `@apliteni/apliteni-ui/css` | The whole kit stylesheet, for bundler and browser builds. |
| `@apliteni/apliteni-ui/react/css` | The styles that the React components add to the kit stylesheet. |
| `@apliteni/apliteni-ui` | The shared helpers: `icon`, `brand`, `esc`, `safeUrl`, the motion helpers and the shared logic. See [Shared helpers](#shared-helpers). |
| `…/inline` | The CSS as strings, for a server that inlines it (`tokensCss`, `topbarCss`, `cssText`, …). |
| `…/tokens`, `…/accents` | Only the tokens, or only the accent themes. |
| `…/motion` | The motion helpers. |
| `…/guidelines/*` | The guideline pages, as Markdown. |

The package has no runtime dependency and no build step, so you can ship it as it is. As a result,
the [breakpoints are literals](foundations.md#breakpoints). `…/css` and
the `cssText` of `…/inline` hold the same stylesheets in the same order. If you take single sheets
from `styles`, take every sheet that a component needs, after `tokensCss` and `baseCss`.

### Load both stylesheets

Import `@apliteni/apliteni-ui/css` first, then `@apliteni/apliteni-ui/react/css`. The React
stylesheet holds only what the React components add, and no second copy of the kit. So it cannot
override a kit rule when it loads later. Four sheets are in both stylesheets, because their order
cannot change the result: the reduced-motion net, the 16px field net, the tap-zone sheet and the
hover readout sheet. A page that loads only `react/css` still gets them.

## Themes and accents

Every colour is a CSS custom property. Two attributes on `<html>` select the values:

```html
<html data-theme="light" data-accent="phoenix">
```

- **`data-theme`** is `dark` or `light`. It sets the surfaces, the text, the borders and the
  signal colours.
- **`data-accent`** is `phoenix`, `ocean` or `emerald`. For the default, see
  [An absent attribute means dark](#an-absent-attribute-means-dark). The accent changes only the
  accent colours, so every accent works in both themes.

Neither attribute changes the type. `--font-display` is for headings and brand marks, `--font-sans`
for all text that the user reads, and `--font-mono` for code. The package does not ship the font
files, so your page loads them. See [Typefaces](foundations.md#typefaces).

[Theme choice](#theme-choice) says which theme control goes on a bar and which on a settings page.
Put `THEME_INIT_SCRIPT` in a `<script>` in the `<head>`, so the first paint has the
stored theme. The kit has no accent control. To offer one, set `data-accent` from your own control
and store the choice. `ACCENTS` from the root entry lists the accent names.

### An absent attribute means dark

`data-theme` and `data-accent` are optional. Without them, the kit shows dark **Nebula**, the purple
default accent.

```html
<html>                              <!-- dark, Nebula -->
<html data-accent="ocean">          <!-- dark, Ocean -->
<html data-theme="light">           <!-- light, Nebula -->
```

## Choose a component

Find the job in the left column. Each section gives the limits of the component, an example and
what the user sees.

| The job | Component | Section |
|---------|-----------|---------|
| Hold the page: navigation, title, account | `AppShell` | [Page shell](#page-shell) |
| Go up to the parent page | `BackLink` | [Back link](#back-link) |
| Switch between sibling routes | `NavTabs` | [Route tabs](#route-tabs) |
| A section list outside `AppShell` | `SidebarNav` | [Sidebar navigation](#sidebar-navigation) |
| The product band of a marketing page | `TopBar` | [Top bar](#top-bar) |
| A sign-in page | `AuthShell` | [Auth shell](#auth-shell) |
| Parents, the children of the selected parent, and the open child | `ThreeColumnPage` | [Three-column page](#three-column-page) |
| Values to check beside the document they came from | `SplitLayout` | [Split layout](#split-layout) |
| A site or app footer | `Footer` | [Footer](#footer) |
| Run an action | `Button` | [Button](#button) |
| An action that the user cannot undo | `Button hold` | [Hold to confirm](#hold-to-confirm) |
| Choose one value from a list, or open a menu of actions | `Dropdown` | [Dropdown](#dropdown) |
| Find and run anything with ⌘K | `CommandPalette` | [Command palette](#command-palette) |
| A labelled form control | `TextField`, `TextArea`, `SelectField`, `FileField`, `Field` | [Fields](#fields) |
| A value that the app proposes and the user applies or dismisses | `ProposedValue` | [Proposed value](#proposed-value) |
| Search a list from its toolbar | `SearchField` | [Search field](#search-field) |
| A yes or no, or a set of options | `Checkbox`, `CheckList`, `Switch` | [Checkbox and switch](#checkbox-and-switch) |
| A month, a date or a range | `DatePicker` | [Date picker](#date-picker) |
| Upload a file | `FileDrop` | [File drop](#file-drop) |
| Narrow a list or flip a setting | `Segmented` | [Segmented](#segmented) |
| Show one of several panels | `Tabs` | [Tabs](#tabs) |
| Filter the rows of a table | `FilterBar` | [Filter bar](#filter-bar) |
| Change the rows a reader selected | `SelectionBar` | [Selection bar](#selection-bar) |
| A row of controls above a list | `.ui-toolbar` | [Toolbar](#toolbar) |
| Group content on a surface | `Card` | [Card](#card) |
| A status or a label on a record | `Badge`, `Pill`, `StatusDot` | [Badge, pill and status dot](#badge-pill-and-status-dot) |
| A person | `Avatar` | [Avatar](#avatar) |
| A message inside the page | `Callout` | [Callout](#callout) |
| A short notice after an action | `Toast`, `useToast` | [Toast](#toast) |
| Confirm that a task is done | `Success` | [Success confirmations](#success-confirmations) |
| Content that is loading, or that the user may not see | `BusyRegion`, `Skeleton`, `Denied` | [Loading and denied states](#loading-and-denied-states) |
| A list, a table or a page with nothing in it | `EmptyState` | [Empty state](#empty-state) |
| Code that the user reads or copies | `Snippet` | [Snippet](#snippet) |
| The history of a record | `Timeline` | [Timeline](#timeline) |
| Ordered steps with a final action | `Wizard` | [Wizard](#wizard) |
| A line glyph | `Icon` | [Icon](#icon) |
| A form or a question over the page | `Modal` | [Modal](#modal) |
| Stop before a destructive action | `Confirm` | [Confirm](#confirm) |
| Look at or change one record without leaving the list | `Drawer` | [Drawer](#drawer) |
| Account and settings | `AccountWindow` | [Account window](#account-window) |
| A word or a value on hover and focus | `Tooltip` | [Tooltip](#tooltip) |
| Rows of records | `DataTable` | [Data table](#data-table) |
| Pages of a long list | `Pagination` | [Pagination](#pagination) |
| More rows under a list | `LoadMore` | [Load more](#load-more) |
| A row of key figures | `StatBand` | [Stat bands](#stat-bands) |
| Numbers over time, or parts of a whole | `Chart` | [Chart](#chart) |
| A number or a change in a cell | `NumericValue`, `DeltaValue`, `RowIdentity` | [Table values](#table-values) |

## Page structure

### Page shell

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
[toolbar](#toolbar). A band title ignores it.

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
  its parent. `onNavigate` routes a pick in the palette as [Command palette](#command-palette)
  says. A `palette` with its own `onNavigate` wins.
- `bandControl` stands under the sidebar head. `headControl` is one glyph control in the sidebar
  head, before the fold button.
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
  the drawer, as on the rail. A press on a section, Escape or a wider window closes the drawer, and
  the focus goes back to the menu button.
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
  In the topbar layout, a shell with one destination and no back link draws no sidebar, no fold
  control and no menu button, and the section stays in the command palette. The rail layout always
  draws the rail.
- In the topbar layout, the theme switch applies the stored theme when the shell mounts, or follows
  the system. A page that sets its own `data-theme` must also set `data-theme-choice`, or store the
  choice. Otherwise `<html data-theme="light">` on a dark system turns dark when the shell mounts.

**Keyboard and screen reader.** The shell draws one `<main>` landmark, and each navigation landmark
has its own name. The band is a `<header>` outside the navigation. The page title in the phone band
is hidden from screen readers, because the `h1` keeps the name.

**Room on the screen.** The rail is sticky and scrolls. A dropdown inside the rail opens out of it.
A folded rail at the right edge of a page adds 175px to the scroll width of the page.

### Back link

`BackLink`, or the `back` prop of `AppShell`, goes up from a subpage to the page that holds it. It
is not a history step. When a page takes one: [Going back](../guidelines/going-back.md).

```tsx
<AppShell back={{ href: '/invoices', label: 'Invoices' }} … />
```

**What the user sees.** A link with an arrow and the name of the parent page, as the sidebar writes
it, above the title in the place of a trail. In `AppShell` the arrow starts on the left edge of the
title. A long name is cut, not wrapped. For how the sidebar
marks the section of the parent page, see [Page shell](#page-shell). Without an `href`, it draws
nothing. For a `javascript:` address, see [Escaping and URLs](#escaping-and-urls). `as` lets a
router link draw it.

**Keyboard and screen reader.** It is an `<a href>`. The arrow is hidden from screen readers.

### Route tabs

Each `NavTabs` tab is a link to the address of a sibling route. For panels on one page, use
[`Tabs`](#tabs).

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

### Sidebar navigation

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
[dropdown](#dropdown) group label. It keeps 6.24:1 on the sidebar in dark and 6.11:1 in light, and
5.60:1 in the phone drawer in dark, under every accent.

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

### Top bar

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
system highlight. Its button's name is "Account". The
initials on the button are hidden from assistive technology, as the [Avatar](#avatar) mark is.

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

### Auth shell

`AuthShell` centres one card for a sign-in or sign-up page and puts the brand above it. `split` puts
the brand on the branded ground beside the task, which stands on the plain page with no card box.
`tagline` is the slogan under the brand. `brandAbove` stands the brand on the ground above the card
and centres the title with a line under it. The ground is `--ui-auth-ground`, a gradient that a
product may override with its own colour or gradient.

```tsx
<AuthShell brand={<img src="/logo.svg" alt="Example" />}><SignInForm /></AuthShell>
<AuthShell split tagline="Access the design system with your work account." brand={logo}><SignInForm /></AuthShell>
```

### Three-column page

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
`countLabel` is read as that label. When a move hides or removes the control that had the focus, the
focus goes to the title of the column at the depth, or to its menu button. A column's scroll box
shows the inward focus band on its four sides. The back link is named "Back to" and the column's
title. On a touch phone each list row and the title menu have a 44px target. A line that resizes is
a separator, named by the title of the column it sizes, with its width, limits and a "240 pixels"
text. Left and Right move it 16px, with Shift 48px, and Home and End take it to its limits. Escape
in a drag puts the widths back to where the drag started. A pointer gives the line the focus with no
ring, and a key shows the ring.

### Split layout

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
loading sheet says "Loading the preview". A zoom step that reaches its end turns off and gives the
focus to the other step. Try again gives the focus to the preview's title. The order is the content,
the preview, then the actions. On a touch phone each zoom control and each action has a 44px target.
A line that resizes is a separator named by `primaryLabel`, takes the three-column page's keys, and
is a Tab stop before the preview's tools.

### Footer

`Footer` ends a site page or an app page. `variant` is `full`, `slim` or `app`.

```tsx
<Footer variant="full" word="Ledger" tagline="Made for finance teams" legal="© 2026 Example Ltd" />
```

The `slim` and `app` footers draw only the legal row: `legal`, `legalLinks` and the `switcher`. The
`full` footer adds the brand, the `tagline`, the link `columns` and the `social` links. Its columns
stand side by side above the phone width and stack on a phone. `brand={false}` hides the whole brand
block. Set `word` and `legal`, because their defaults are `Strategy` and "© <year> Apliteni".

## Actions

### Button

`Button` runs an action. A list of actions takes a [`Dropdown`](#dropdown), and an action that the
user cannot undo takes [hold to confirm](#hold-to-confirm).

#### Choose the button for its task

<!-- rule: button-task -->

**Rule:** Use link buttons for secondary navigation or small row actions, and pills for commitments and primary actions.

**Why:** A row gives a small action its context. A visible boundary helps a reader find the action that commits a change.

**Do:** Use Edit, Add, or Connect to open a reversible step for one row. Use a pill for its final Save or Create. Use a link element for navigation and a button element for a local action.

**Don't:** Use a link button for the main action, a payment, deletion, or another disruptive change. Do not mix forms among peer actions.

**Except:** Put several actions for one object in a menu. Use hold to confirm when the user cannot undo an action.


```tsx
<Button variant="primary" icon="download" busy={exporting} onClick={exportRows}>Export</Button>
```

`variant` is `primary`, `secondary`, `soft`, `outline`, `ghost`, `ghost-danger`, `danger` or `link`. `soft` is the
quiet grey fill with no edge and body ink. `outline` draws an edge and no fill, so an icon-only
control keeps a boundary on a flat ground. On hover, `secondary` and `outline` take the quiet grey
fill and keep their edge, and `soft` goes one grey step darker. None of the three shows the accent
at rest, on hover or when pressed. A press shrinks every variant to 98% and keeps its box in place, on touch too. It also steps the fill one tone, under a pointer too. A `soft` button's hover fill is already the pressed grey, so its press mixes a tenth of the body ink into that grey. A `link` has no fill to step. Keyboard focus draws the kit's focus ring, as on every control.
`ghost` takes the same quiet grey fill and no edge on hover, as a field action's hover disc does. `ghost-danger` keeps the ghost's no-box rest and turns its ink `--pink` on hover and focus, for a quiet destructive button. `primary` takes the accent edge on hover, and `danger` takes its pink edge. A floating
dark panel takes `outline`, not `soft`, because the soft fill measures 1.04:1 on it. `size` is `xs`, `sm`, `md` or
`lg`. `icon` puts a glyph before the label and `iconRight` after it. `leading` puts your own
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

### Hold to confirm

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

### Dropdown

`Dropdown` with `variant="select"` chooses one value from a list. With `variant="menu"` it holds a
list of actions. When a choice stands alone on its row and its options must stay visible, use
[`Segmented`](#segmented). A filter may keep its tiles beside other controls, with a
[toolbar separator](#toolbar-separator) before the next control. Any other choice beside a control
takes a `ghost` select, the quiet dropdown. When a dropdown must have a search field:
[Component choice](../guidelines/component-choice.md).

```tsx
<Field label="Owner">{control => (
  <Dropdown {...control} variant="select" items={people} value={owner?.label}
    selectedValue={owner?.value} search={{ count: people.length }} onSelect={setOwnerById} />
)}</Field>
```

`items` is a list of rows. A row has `label`, and can have `value`, `description`, `icon`, `avatar`,
`badge`, `muted`, `selected`, `disabled`, `aside` and `unread`. `'---'` is a separator. `sections` groups rows under
group labels, with space before each next group. `header` and `footer` add content above and below
the rows. `onSelect` gets the value and the row. `open`, `defaultOpen` and `onOpenChange` control
the panel. `disabled` turns the trigger off: no keyboard stop, no panel and the disabled paint.
`size="sm"` gives the trigger the [small control height](#toolbar), for a toolbar beside a small
search field.

**Ghost trigger.** `ghost` draws the trigger with no edge and no ground at rest. It keeps the
chevron, the focus ring and the invalid edge. Off, it draws no box and shows the off ink. In a field
and as the first part of a table cell, its value starts on the column edge, and the pill hangs into
the room before it. The same holds where it starts a row: first in a toolbar, and on a phone first
in the title-row tools, under a full-width toolbar field, or stacked in a card row. A setting row
keeps its control beside the label. A trigger that a toolbar or a setting row wraps to a new line
for lack of room keeps its padding. In a row it stands on the centre of the first text line, so the row keeps its
height. In a field the panel fits its widest row, at least the trigger and at most the room in the
view, so a row keeps its words on one line. Without `ghost` the trigger keeps its edge.

**Trigger count.** A glyph trigger shows a count as a band action does in the
[Page shell](#page-shell). Put a `Badge` in a `<span className="ui-dropdown__count"
aria-hidden="true">` in `triggerContent`. The count is a red pill with no ring on the trigger's
top end corner. Give the trigger a name that holds the count, such as "Notifications, 3 unread".
A glyph trigger outside the page shell, such as a bell on a page, takes
`triggerClass="ui-btn--ghost"`: no edge at rest, the edge under the pointer and the focus ring.

**What the user sees.**

- The trigger shows only the chosen value or the placeholder. Put the name of the control in a
  [`Field`](#fields) label, or give `ariaLabel`. For the name in a filter row, see
  [Filter bar](#filter-bar).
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
- The panel is at least 240px wide where the view allows. Inside a Field, the panel takes the
  trigger's width instead, so a form control stays one column with its label. A long unbroken word,
  such as a file name or a URL, breaks in the middle, so one row cannot make the panel wider than
  the screen.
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
  in muted ink, at 5.60:1 on the panel in dark and 6.11:1 in light under every accent. It lines up with the row names.
- The panel has an 18px corner, and each row stands 6px inside the panel edge with a 12px corner.
  A hovered row takes a quiet grey ground and draws no edge. The chosen row paints no fill: a check
  at the row's end, after its description and its status word, in the selected ink, marks it, and under the pointer it takes the grey as any row
  does (see the one selected style in [foundations](foundations.md#elevation)). A focused row has the focus ring
  and no ground of its own. A destructive row turns `--pink` on hover and focus. In forced colours
  a separator stays a visible line, and the chosen row keeps the system highlight colours at rest,
  under the pointer and as the search cursor, and its focus ring takes the highlight text colour.
- A panel that scrolls shows the kit's scroll bar (see Scroll bars in
  [foundations](foundations.md#scroll-bars)). Its track stops short of the rounded corners.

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
matches says so. A panel with a search field is at least 280px wide, also inside a
[`Field`](#fields), so the field shows its search text. Inside a `Field` the panel is never wider
than the view less 8px at each side. In a `Modal` or a `Drawer` it is as wide as its trigger, or
280px when the trigger is narrower.

**Menu panel parts.** A `variant="menu"` panel, such as a notifications bell, has three parts of
its own (#970):

- `head={{ title, actions }}` puts the title at the start of the head and one or two small ghost
  buttons, with no edge at rest, at its end. The arrows reach the buttons before the rows. An action
  with `icon: 'checkCheck'` (Mark all read) or `icon: 'gear'` (Preferences) is wordless, and its
  `label` is its name and its hover title. Use `head` or `header`, not both. Under the pointer a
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
before it, else to the trigger. See [Dropdown](../guidelines/dropdown.md) and
[Notifications](../guidelines/notifications.md).

**Submenus.** For the Theme submenu of the `AppShell` account menu, see [Page shell](#page-shell).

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
never cuts it. For the name of a trigger in a field, see [Fields](#fields). Outside a field, give
`ariaLabel`. A select trigger then has that name and its value, such as "Unit: Engine team". A
placeholder is not a name.

### Command palette

`CommandPalette` lets the user find a page, a record or an action and run it with the keyboard.
In the topbar layout, [`AppShell`](#page-shell) draws one. It must not be the only way to reach a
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
and a Cmd- or Ctrl-held pick opens a new tab. `density` is `compact` or `roomy`.

**Destructive rows.** After `onSelect`, an item with `danger` calls its `onConfirm`, and the palette
stays open, so open your [`Confirm`](#confirm) there. A `danger` item without `onConfirm` is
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

## Forms and filters

### Fields

`TextField`, `TextArea`, `SelectField` and `FileField` are the labelled controls of a form. `Field`
gives the same label, hint and error to a control of your own, such as a `Dropdown` or a
`DatePicker`. Do not use a placeholder as the label.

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
title. The clear cross shows only while the field holds text, and a clear sends `onChange` and
puts the focus back in the field. The copy glyph turns to a check for 2 seconds, and a status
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
the rows under it. In vanilla markup, put one line for the placeholder and one for each option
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
[Colour and contrast](foundations.md#colour-and-contrast). A filter bar is the one exception.

### One control size in a form

A form has one control height: 50px. A text input, a select, a text area's first line, a field
dropdown and a file field are 50px high. A button of the default size in a form is also 50px high,
with a 15px label. You do not set a size for this.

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

### Proposed value

`ProposedValue` is a select with a value that the app proposes and the user decides on, such as a
category that a rule found for a payment. With no proposal, use a [`Dropdown`](#dropdown).

```tsx
<Field label="Category">{control => (
  <ProposedValue {...control} items={categories} value={category} proposed={suggested}
    onChange={setCategory} onDismiss={dropSuggestion} />
)}</Field>
```

**What the user sees.** The part has three states:

- **Set.** `value` holds an option. A [ghost select](#dropdown) shows its label.
- **Proposed.** `value` is empty, and an enabled option has the `proposed` value. The label shows in
  a still two-ink gradient, from the accent to the info ink, followed by a check button and a
  dismiss mark. Every point of the gradient has at least 4.5:1 on the page, card and table grounds,
  in both themes under each accent. In forced colours the value shows in the system ink with a
  dashed edge.
- **Empty.** A ghost select shows "None". `none` changes the word.

The check calls `onChange` with the proposed value and opens no menu. The dismiss mark calls
`onDismiss` and shows "None" until `proposed` changes. A dismissed proposal that comes back after
another one shows again. After either act the focus goes to the select. The menu has a None row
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

### Search field

`SearchField` is the search box that starts a toolbar above a list. A form takes
`TextField type="search"` with a label.

```tsx
<SearchField ariaLabel="Search invoices" size="sm" value={query} onChange={(e) => setQuery(e.target.value)} />
```

`ariaLabel` is required, because no visible label names the field. `size="sm"` is the field above a
dense table. It has the [small control height](#toolbar), with `--text-sm` with a mouse and 16px
text on a touch screen, because iOS zooms into a field with smaller text. `width` sizes the whole
group, icon included, for a field that fits its expected input instead of growing across the toolbar
row. Give it a CSS width such as `24ch`. While the field holds text, a cross at its end clears it,
sends `onChange` and puts the focus back in the field. The cross is named "Clear search". The kit
hides the browser's own clear button.

### Query search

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
puts the focus back in the field. The field is a combobox with a listbox, and the chips are a
group with a hidden legend.

**Room on the screen.** The panel opens under the chips, as wide as the field, and stops above
the bottom of the visible viewport. Its rows scroll. On a touch phone a chip's label and its
remove mark each reach 44px. The chip opens 11px between them, and the mark's layer takes that
room (`src/styles/tap-zone.css`, `.ui-query__chip`).

### Checkbox and switch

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

### Date picker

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
and the edge of the dialog, as a [Dropdown](#dropdown) panel does. It opens above its trigger when
the whole calendar does not fit below the trigger and the view has more room above it. A list
needs only 120px, but a reader needs the whole calendar. When neither side of the trigger has room
for the whole calendar, it opens as the bottom sheet that a phone uses, at any width. The 300px height cap
of a list does not apply to the calendar. The sheet grows to show the whole calendar, up to the
height of the view less 8px, and it is never lower than its drawer size.

**Keyboard and screen reader.** The grid has one Tab stop. The arrow keys move between cells, and
Home and End go to the ends of the row. Each cell says what it is in its own name. Escape closes only
the calendar, and the next Escape closes the dialog around it. [Fields](#fields) gives the name of
the trigger.

### File drop

`FileDrop` uploads a file in a form or a panel. With `title`, it is the empty page of a list that the
user fills by upload. A file field that matches the other fields of a form is a `FileField`. When a
page uses a row, a region or a dialog: [File drop](../guidelines/file-drop.md).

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
only while a file is over the region, over the content and not in place of it. Children of
`FileDrop` stand above the row, inside the same region, so a whole panel can take the drop. In a
parent that sizes to its content, the row is 420px wide or less. At a row of 352px or less the
type tile leaves.

With `title`, `FileDrop` is a dashed box with the title, the accepted types and an Upload button. The
button is the keyboard path, and a click on the box also opens the picker. A disabled drop accepts
nothing.

**A page that takes a file anywhere.** Put `.ui-drop--page` on `.ui-drop.ui-drop--area.is-dragging`
markup, and mount it only while a file is over the page. It is a fixed layer with the dashed accent
edge and an `EmptyState`, and it takes no pointer events. Your page owns the drag logic, and its
Upload button stays the keyboard path.

### Segmented

[Segmented or tabs?](#segmented-or-tabs) says when to use `Segmented`.

Use `Segmented` alone on its row. A filter, a choice that narrows the content, may share a toolbar
with other controls: put a [toolbar separator](#toolbar-separator) between its tiles and each control
beside them. Any other choice beside a control, such as a unit or a setting, uses a quiet dropdown: a
[`Dropdown`](#dropdown) with `variant="select"` and `ghost`, and `size="sm"` on a toolbar or a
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

### Theme choice

`ThemeChoice` is the theme control of a settings page. A bar takes `ThemeToggle`, and other
preferences take `Segmented`.

```tsx
<Card title="Theme"><ThemeChoice /></Card>
```

`label` names the group, `Theme` by default. The choice applies and is stored at once, as with
`ThemeToggle`, so the page needs no Save. In an [account window](#account-window), put the same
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

### Tabs

[Segmented or tabs?](#segmented-or-tabs) says when to use `Tabs`. When each choice is its own
address, use [`NavTabs`](#route-tabs).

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

### Filter bar

`FilterBar` is the row of filter chips above a table. Each chip narrows the rows by one field. When a
list of values needs more room than a chip gives, use a [`Dropdown`](#dropdown).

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
update, the focus goes to the new chip. `clearLabel`, `clearVariant` and `addLabel` change the words
and the look. `size="sm"` gives the chips, Filter and Clear all the
[small control height](#toolbar). Without `size`, a chip is 36px high.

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

**The menu and Clear all.** The open menu is at least 240px wide, or the width of the row when the
row is narrower. It stays inside the row and never makes the page wider. The menu marks the chip's
value as every dropdown does, with a check in the selected ink and no fill. Clear all clears every filter, and shows only when there
is a value to clear. It keeps its room while it does not show, so the content under the bar does
not move. Clear all draws no edge and no fill. On hover its words darken and take an underline,
with no accent. A disabled or busy bar answers nothing. A menu of your own in the bar that needs more than
240px, such as a catalogue with a search field, declares `--ui-filter-panel-ask` in your stylesheet.
It is then 320px wide where the row has the room, and the width of the row where it does not.

**Keyboard and screen reader.** The name of each filter reaches the user through the trigger name
and a hidden legend. When the user clears the last filter, the focus goes to the Filter control, or
else to the next control that Tab would reach.

**Room on the screen.** The bar stands on the page directly above its table card, with no card of
its own. Keep its search field live, because a disabled field is too faint on the page ground.

### Toolbar

`.ui-toolbar` is the row of controls above a list: a search field, then the filters, then the view
switch. Put a create action on its own row above the toolbar, at the left. On a page with a
compact head (`head="compact"` on the [page shell](#page-shell)), put the create action at the end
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

A small [query search](#query-search) takes `size="sm"`, and its chips are then a small filter bar.
In a toolbar the query search takes the free width up to 560px, and its chips grow it downwards. So Group by and the
view switch stay level with its field, and the view switch stands at the end of the row. Each
wordless view option is as wide as the row's control height: 32px. On a touch phone each option's
tap layer reaches the 44px floor itself.

**Room on the screen.** The row wraps only when the text field would be narrower than 6rem. At 560px
and below, each search field takes the full line and the other controls wrap under it. The toolbar
stands 8px above the block that it controls, on the page or inside its card, or 20px on a touch
phone below 560px.

#### Toolbar separator

`.ui-toolbar__sep` is a short vertical line between filter tiles and each control beside them on a
toolbar.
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

### Floating bar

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

### Selection bar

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
table's start edge. Keep a destructive action, such as Delete, off the bar, because the kit's danger
ink does not reach its contrast on the bar's ground. Put it in the row or behind a `Confirm` on the
page.

**What the user sees.** At 0 rows the bar is not drawn. Otherwise it is the other theme's bar, dark
on a light page and light on a dark page, in the page's accent family. See
[The inverse surface](foundations.md#the-inverse-surface). The count and Clear share one pill at the
start. Clear's fill on hover and press stands inside the pill, with an even gap and a corner that
follows the pill's corner. Each action follows as a button at its natural width, with its name. A
pick never changes the name or the width. A list opens above the bar in the page's own theme, with a
search field from ten rows. When the view has no room above the bar, the list opens below it. The
bar sticks 16px above the bottom of the view while rows scroll under it. At the end of the list it
stands in its own room under the last row and never covers it.

**Motion.** A bar that comes after the page has loaded rises 8px and fades in over 250ms. When the
selection goes back to none, the bar goes the same way, with its last count. A bar that comes with
the page is there at once. Under reduced motion the bar shows and goes at once.

**Each pick applies at once, and the rows stay selected.** The bar has no Apply step. Say what
changed in a [`Toast`](#toast), such as "Status: Ready" and "Updated 2 documents.", and set its
`bottomOffset` so the notice stands over the bar. Ask before an action that removes rows, with
[`Confirm`](#confirm).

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
When More goes, the focus goes to the first enabled action that came out of it, or to Clear when
none of them is enabled. A polite status line says each count, such as "2 documents selected", and
says "No documents selected" when the selection goes back to none.

## Content and status

### Card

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
the title line. On a touch phone the tools stand `--tap-gap` apart. [Chart](#chart) says which of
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
short shadow in light. For a stat tile, see [Stat bands](#stat-bands).

**The title's step.** The title of a soft or raised card stands 8px, `--space-2`, over what it
names, also when its rows have lines. A title row with tools stands 24px, `--space-6`, over it.

**A flat card.** `elevation="flat"`, or `.ui-card--flat`, groups the content with space alone, in
both themes. Its title, its rows and a table in it start on the column edge, as the page title
does. `pad="sm"` and `pad="lg"` do not give it an inset. A flat card is not tinted, so it does not
take `accent` or `live`.

**Flat groups on a page.** A flat group stands 32px, `--space-8`, from the block above it and
from the block below it. Its title is the quiet group title, the `card-title` rank, with a 1px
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
See [Choose the button for its task](#choose-the-button-for-its-task).

**Add to a group.** A round icon-only `plus` button at the end of a group's title row adds one
item to that group. Use it only beside a group title that names what it adds. Name it in full,
such as "Add account", in `aria-label` and `title`.

**Sections.** `CardSection`, or `.ui-card__section`, splits the body of a boxed card into parts
of different kinds, such as a figure, a list and a footer. A line from card edge to card edge
divides two sections, with 24px above it and below it. `title` gives a section the quiet group
title, an `h3`. A section follows the `rows` of its card, or it takes its own `rows`. Cards with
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
[table's scroll region](#data-table). Below 560px the card has no scrollbar. A control in the card that takes the focus by keyboard or by script scrolls fully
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

### Movable card

Use `MovableCard` for one record that a person moves to another column, such as a task on a
board. Use a [table](#data-table) for records that a person compares.

```tsx
<MovableCard title={<a href="/tasks/T-118">Match the October bank statement</a>}
  label="Match the October bank statement" action={<TaskMenu … />} held={held === id}>
  <TaskFacts … />
</MovableCard>
```

**What the user sees.** The card keeps its fill, edge and shadow in both themes, also on the light
page. The edge darkens under the pointer and turns accent while pressed. `action` stands on the
centre of the first title line. Draw its menu as a ghost button, with `ui-btn--ghost` on the
trigger. The title and each part under it, such as a row of facts and a status badge, stand 8px
apart, and a badge keeps its own width. While a person moves the card, `held` leaves its place as an empty sunken slot.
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
no scrollbar, as a table's card does. A column's title row stands 8px above its first card. Keep the
gap between two cards wider, such as 12px, and between two columns wider again, such as 24px, so each title
groups with its own column.

### Badge, pill and status dot

`Badge` is the status of a record, such as Paid or Overdue. `Pill` is a `live` or `soon` marker on a
product or a feature. `StatusDot` stands beside a word that says live or off. For a second status in
the same row, see [Data table](#data-table).

```tsx
<Badge variant="success">Paid</Badge> <Pill variant="live">Live</Pill> <StatusDot live /> Connected
```

None of them has an interactive role or a live region. The colour never carries the status alone.
In forced colours a badge keeps a 1px edge in the text colour, at the same size, so it still
differs from the plain text beside it. When a badge stands beside other facts, give each fact its own
look: "Give each kind of fact its own look" in [Labels and titles](../guidelines/labels-and-titles.md).

### Avatar

`Avatar` shows a person beside their name, never in place of the name.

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
beside it. It has no hover, focus or cursor of its own.

**Forced colours.** The fill goes, and the mark keeps a 1px edge in the text colour at the same size.
The empty mark keeps its dashed ring. The mark with the name is one look among the facts of a row:
"Give each kind of fact its own look" in [Labels and titles](../guidelines/labels-and-titles.md).

### Callout

`Callout` is a message that belongs to the page that the user is on, such as a warning above a form.
A short notice after an action is a [toast](#toast).

```tsx
<Callout variant="warn" actions={<Button size="sm">Review</Button>}>Two invoices have no due date.</Callout>
```

`variant` is `neutral`, `info`, `success`, `warn` or `danger`. Success, danger and warn take a
circled status glyph. Info and neutral take `info`. Pass `icon` when the tone does not say enough.

### Toast

A toast is a short notice that an action finished or failed. A message that the user must read
before going on is a [callout](#callout) or a [confirm](#confirm).

```tsx
<Toast collapse><App /></Toast>

const push = useToast();
push({ tone: 'success', title: 'Invoice sent', action: { label: 'Undo', onClick: undoSend } });
```

Use one `Toast` provider for each document. A notice has `title`, and can have `text`, `tone`,
`action`, `compact`, `dismissible` and `timer`. `compact` has no body text. `dismissible={false}`
hides the close button. `timer={false}` keeps the notice until the user closes it, and a number sets
the seconds. `limit` on the provider sets the most notices on screen. It has no limit by default.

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
notice does not move the focus.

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

### Success confirmations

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

A circled glyph reports a state, so use `circled` where [Iconography](../guidelines/iconography.md)
asks for a state mark.

### Loading and denied states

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

### Empty state

`EmptyState` says why a list, a table or a page has nothing to show, and gives the next step. It is
not for an error.

```tsx
<EmptyState variant="no-matches" actions={<Button onClick={clearFilters}>Clear filters</Button>} />
```

`variant` is `first-run`, `no-matches`, `not-found` or `not-yet-built`, and each has default words and
art. `title`, `sub`, `icon` and `art` replace them. The page keeps its own `h1`.

### Snippet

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

### Timeline

`Timeline` is the history of one record, such as who changed an invoice and when.

```tsx
<Timeline events={[{ id: 'e1', actor: 'Dana Reyes', dateTime: '2026-08-14T09:30', timestamp: '14 Aug, 09:30', description: 'Sent the invoice' }]} />
```

The events show from oldest to newest. Only the marker of the last event is filled. An event can have
`kind`, `meta` and `undo`. A new event in a list that is not empty plays an entrance.

### Wizard

`Wizard` holds ordered steps that end in one final action, such as the checks before a month closes.
When to use it: the [Wizard guideline](../guidelines/wizard.md).

```tsx
<Wizard label="Month checks" steps={[
  { id: 'sources', label: 'Sources', state: 'done' },
  { id: 'documents', label: 'Documents', state: 'blocked', content: <><p>A receipt is missing.</p><Button>Add</Button></> },
]} final={{ label: 'Finish', action: 'Close month', onAction: close, reason: 'Complete all checks to close this month.' }} />
```

A step's `state` is `done`, `current`, `blocked` or `to do` (`todo`). The final step's state comes
from the steps before it. Its action stays off, with `reason` above it, until each earlier step is
done. `final.done` marks the final step done and removes its action. One step is open. Without
`open`, the wizard opens the first current or blocked step, and follows that step when it moves on.
`onOpenChange` reports each change. Give a done step no content that only says it is done: the mark
and the word say it.

**What the user sees.** The open step stands on the kit's selected-control tint, with no edge and no
outline. To do is an empty grey circle, current is an accent circle with a dot, done is a grey circle
with a green check, and blocked is an alert circle in the danger ink. The state's word stands under
the step's name, so no state rests on colour alone.

**Keyboard and screen reader.** The steps are an ordered list. Each step is a button named "2.
Documents, Blocked, step 2 of 5", so the name starts with the words on screen. It has
`aria-expanded` and `aria-controls` for its content. The step to work on has `aria-current="step"`.
Up and Down move the focus between the steps and wrap, and Home and End go to the first and the last
step. Enter and Space open a step. When the step to work on moves on, the focus goes to it if the
focus was in the wizard or on the page body. When an action in the wizard goes away with the focus
on it, such as the final action, the focus goes to the open step.

### Icon

`Icon` is a line glyph beside words. A glyph in a button is `Button icon`.

```tsx
<Icon name="download" />
```

`iconNames` from the root entry lists the names. A glyph without a word is allowed only for the names
in `iconOnlyAllowed`. See [Icons and glyphs](foundations.md#icons-and-glyphs).

## Overlays

### Modal

`Modal` holds a short form or a question that must finish before the user goes on. A record beside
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
height as it leaves.

**On a phone.** At 560px and narrower, with a coarse pointer, each footer button has a 44px tap zone,
and the buttons keep their drawn size.

### Confirm

`Confirm` stops the page before a destructive action. When the user can confirm on the button
itself, use [hold to confirm](#hold-to-confirm).

```tsx
<Confirm open={open} title="Delete 3 invoices?" body="This cannot be undone." danger
  confirmLabel="Delete" cancelLabel="Keep" busy={deleting} onConfirm={remove} onCancel={close} />
```

It is an `alertdialog`. The safe action gets the focus and stands before the committing action.
`onConfirm` only reports the press. You save, show errors and close. The answers are the footer
buttons of a [`Modal`](#modal), with its phone tap zone.

### Drawer

`Drawer` shows or changes one record without leaving the list that opened it. A task with more than
one record takes a page. When a flow needs a drawer or a page: [Drawer](../guidelines/drawer.md).

```tsx
<Drawer open={open} title="Invoice INV-1162" onClose={close} footer={<Button>Edit</Button>}>
  <DrawerSection title="Details">
    <KeyValueList rows={[{ label: 'Customer', value: 'Northwind' }, { label: 'Due', value: '14 Aug 2026' }]} />
  </DrawerSection>
</Drawer>
```

`side` is `right`, `left`, `top` or `bottom`. `size` is `sm`, `md` or `lg`. `status` puts the state
of the record, such as one `Badge`, directly after the title. `headerActions` puts controls at the
end of the header, before the close button. `mark` puts a mark, such as a product logo, before the
title. Screen readers skip it, and the title stays the drawer's name. While the drawer closes, it
keeps the content that it showed while open, as a `Modal` does.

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

**Keyboard and screen reader.** A screen reader hears each label with its value. Escape that a
tooltip or a picker already used closes only that overlay. The next Escape closes the drawer.

### Account window

`AccountWindow` is an account area of several groups. An account area of only a profile and a few
preferences takes a Profile page and a Preferences page in the app shell, opened from the account
menu, with no second navigation column:
[Account and settings](../guidelines/account-and-settings.md).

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
mounts again, so a half-filled form does not follow the user. At 560px and below, the window floats
with a gap on each side and takes the full height of the screen, so a section change does not change
its height. On a phone the window opens on the section and shows one section. Its head row holds a
back button named Sections, the section title and the close control. The back button opens the
screen of sections, which holds the reader, the close control and the rail, with the open section
marked. The screen of sections fills the window with the panel's ground and draws no line. A press
on a section opens it.

**Keyboard and screen reader.** Each rail row is a button with `aria-current`. The section body is a
region named by the section title. On a phone, the back button moves focus to the marked section,
and a press on a section moves focus to the back button. Escape closes the window from each screen.

### Tooltip

`Tooltip` shows a word or a value when the user rests on or focuses a mark, such as the name of an
icon button or the value of a chart bar. Do not put a value only in a tooltip. When a value may be in
a readout: [Charts](../guidelines/charts.md).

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
a scroll or a resize. It never moves anything else on the page. On a touch screen, a tap opens the
readout and does not also run the mark's action.

**Keyboard and screen reader.** Keyboard focus opens the readout at once, and the trigger gets it as
its description. Escape closes only the readout and keeps the focus on the trigger. The next Escape
reaches the dialog around it.

### Notification panel

`NotificationPanel` is a bell popover whose rows carry the notification text as parts. The bell
shows a count of the unread rows. Each row holds the person's name, the object words, the time and
an Archive button.

```tsx
<NotificationPanel
  items={[{
    id: 'n1', unread: true, time: '09:12',
    avatar: { personKey: 'maya', name: 'Maya Lin' },
    parts: [{ kind: 'person', text: 'Maya Lin', href: '#/members/maya' }, ' ',
      { kind: 'open', text: 'assigned you a review', href: '#/reviews/42' }],
  }]}
  onOpen={(item) => open(item)}
  onOpenActor={(item) => open(item)}
  onArchive={(item) => archive(item)}
  onRemoveAll={() => clear()}
/>
```

`size` is `sm` or `md`. The panel keeps its own working copy of `items`, so it marks a row read,
archives and restores a row, and empties itself. The object words open the row's target with
`onOpen`, mark the row read, and close the panel. The person's name opens the person with
`onOpenActor` and leaves the row unread. A click or a tap on free row space opens the object too.
Archive removes the row and shows a toast with Undo, with no confirm. Remove all in the head asks
for a confirm and has no undo. With no rows, the panel shows an empty state. `error` shows the
message and a Retry button in the rows' place.

**What the user sees.** The panel floats under the bell, ends at the bell's far edge, and is a
medium panel wide. Its head holds the title and Remove all, and the list scrolls under the head.
An unread row shows every word and its time in bold, and a read row shows every word in the normal
weight. No row shows a dot. A link word has no underline and no bold of its own: the row's own
weight and ink are its look, and the hover fill and the focus ring are its signs. A row whose
object is gone shows the object words as plain text and takes no hover fill.

**On a phone.** At 560px and narrower the panel is fixed to the viewport, with a gap on each side.

**Keyboard and screen reader.** The panel takes focus when it opens. Tab walks the links and the
buttons, and Escape closes the panel. A screen reader hears ", unread" after an unread row's text.

## Tables and figures

### Data table

`DataTable` holds rows of records that the user compares, sorts or selects. The fields of one record
take a [`KeyValueList`](#drawer). Do not lay a table out as cards on a phone. The table rules:
[Dense tables](../guidelines/dense-tables.md).

```tsx
<DataTable caption="Invoices" scrollLabel="Invoices" selectable={false} pinnedIdentity
  columns={[{ key: 'name', label: 'Customer', cell: 'title', sortable: true },
    { key: 'amount', label: 'Amount', num: true, width: '12ch' }]}
  rows={invoices} />
```

Each row needs a `name`, which is also the key of a selection. A column has `key` and `label`, and
can have `num`, `sortable`, `render`, `cell`, `width`, `linked` and `rowHeader`. A `label` can hold
React content, such as a [`Tooltip`](#tooltip). `empty` is the text of a table with no rows, "No
rows" by default. `caption` names the table for assistive technology. `footer` takes totals rows.
`DataTable` takes no `className`. `stack` is deprecated and does nothing: a table scrolls sideways
on a phone.

**Columns.** `cell` is `title`, `code`, `long`, `strong` or `act`. A `title` column takes the free
width and is never narrower than 20 characters. A `width` such as `'12ch'` holds while the rows
reload or are empty, so the columns do not move when data arrives. Set the narrow columns and leave
the title column unset. `rowHeader` draws the body cells as `th scope="row"`. `linked` marks a column
whose cells hold one link and nothing else: the link then fills the cell and its ring is the cell.

**Look.** `zebra`, `hover` (on by default) and `density` (`dense`, `compact` or `comfortable`)
choose the look. A hover table that is not zebra or dense is a row table: rows 48px tall, 36px with
`compact` and 56px with `comfortable`, with no lines between rows. Every cell aligns its content to
the top, so other values stay level with the first line of a cell that wraps. A badge in a cell is
19px high and never makes its row taller. `rowState` marks a row `target` or `dead`. A dead row is
muted, so put the word that names its state in one of its cells.

**Row hover.** Under a mouse, a hovered row of a row table takes the grey `--surface-3` fill across
its full width, and its top and bottom rules turn to `--border-strong`. The fill and the rules
change at once. The row keeps its height, the text does not move, and a control in the row stays
at rest. The row's ends are square. A selected row keeps its own quiet fill. Keyboard focus draws the
kit's focus ring on the row. In forced colours the row takes a dotted outline. A touch screen shows
no hover.

**Status words.** A second status in the same row is an ink word: `.ui-status--success`, `--danger`,
`--warn`, `--info` or `--neutral`. Each is at least 4.5:1 on a plain or a selected row.

**Scrolling.** With `stickyHeader` or `pinnedIdentity`, the table stands in a named scroll region.
`scrollLabel` names the region, `Table` by default. Use the subject of the table, such as `Invoices`,
and name the gesture only when the columns overflow at every width. A table wider than its frame
scrolls sideways, and the page does not.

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
dense table marks a selected row only with its box.

**Links in cells.** A link in a cell, including a reference, uses the row's ink, gets no underline on
row hover or on its own hover, and keeps the ring on focus. A `.ui-table__sub` puts a second value under the first, such as an email
under a name. `.ui-table__pair` groups a reference and a status, and stacks them when the cell is
narrow.

**Keyboard and screen reader.** When its content overflows, the scroll region takes the focus and
draws the ring inside its edge, so the arrow keys, a trackpad and a finger reach the same columns.
When the content fits, also after a resize, the region is not a Tab stop. A control in the region
that takes the focus by keyboard or by script scrolls fully into view.

**In a card.** The table reaches the card's edges, and its end cells keep the card's text edge. A hovered row's fill and rules run to the card's edge, also in a scroll frame. At
560px and narrower, a row table's end cells pad by 16px, so its first column starts 8px outside the
card's text edge. The card keeps its 12px corners at the top too. To end the card at the table's
content, see [Card](#card).

**In a flat card.** A flat card has no side inset and draws no fill, edge or shadow, so its text
edge is the page's content edge, the edge of the page title and the tools above it. The first
column of a row table starts on that edge, and the last column ends on it, at every width. The
header rule starts and ends on that edge too. In an end action cell, the last button's box ends on
the edge, icon or labelled. Where the table scrolls down, a classic scroll bar takes its width from
the right end. Only a row's hover band and a selected row's band reach past the edge. A table, or
its scroll frame, reaches by its cell padding: 16px, 12px compact and 20px comfortable. At 560px and
narrower each table reaches 12px. Keep that much room beside the card, as the page's side padding
does. A selected row's band ends take the card's 12px corner. A hovered row's ends are square.

**Idle scroll bar.** On a screen that hovers, a table frame hides its scroll bar thumb while idle,
in a card or not. See [Scroll bars](foundations.md#scroll-bars).

### Pagination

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
bar and band. With reduced motion the page jumps and does not glide.

**Keyboard and screen reader.** The status is announced politely, as one message. It is the only
part of the pager that announces. In the `steps` pager a screen reader also hears the page, as
"4,812 Transactions, page 24 of 49", so a page turn still says where the reader is.

### Load more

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

**Load by itself.** With `auto`, the part loads the next page when it comes within 200px of the
view. Use it only for a feed with nothing under it. While a page loads, only the busy dots show,
with no button box. An error stops the loading until the reader presses Retry. The Load more button
stays the keyboard path.

**Keyboard and screen reader.** Load more, Retry and the end line take turns in one place. When
the part that has the focus goes, the part that takes its place takes the focus. When a page
lands, its rows stand where the part stood, and nothing scrolls, so the reader keeps the place. If
the focus was in the part, it goes to the first new row. The new rows, the error and the end line
fade in. While a page loads, the part and the table are busy: give the table your `loading` too. A
polite live region that only a screen reader hears says the rows on screen, such as "75
requests". At the start of a load, the busy button says "Load more: in progress" once. At the end
it says nothing, and the live region says the new count.

### Stat bands

`StatBand` is a row of key figures above a report, such as revenue and its change. The totals of a
list go in the table's footer rows, not in a stat band.

```tsx
<StatBand basis="vs. July" stats={[
  { label: 'Revenue', value: '€124,800', delta: { value: '+8.2%', tone: 'good' } },
  { label: 'Open invoices', value: '42' }]} />
```

`variant` is `tiles`, the default, with each figure on its own card, `band` on one card, or `open`
with no surface and its first figure's value larger. A figure has `label`, `value`, `caption`,
`delta` and `trend`. `trend` is a slot for a small chart, such as a `Chart variant="spark"`.
All figures read at one size, except the open band's leading figure, which reads at the display
size.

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

### Chart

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

**Variants.** `bars` is the default variant. Its old name `months` is deprecated and draws the same
chart, so change `variant="months"` to `variant="bars"` or remove it.

| `variant` | Data | `look` values | Default look |
| --- | --- | --- | --- |
| `bars` | `periods`, `series` | `columns`, a column per period with a line across them; `rows`, a bar across for each period with its full name above it | `columns` |
| `bridge` | `steps` | none: one period from a start total to a result | |
| `spark` | `periods`, `series` | none: one series at text size, for a stat band `trend` | |
| `line` | `periods`, `series` | `thin`; `points`, a point on each value; `labels`, the last value at the line's end | `thin` |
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
page. A dim cannot keep it, because `info` on the dark card is 3.15:1 at full strength. The change
is at once, with no transition. It is the same in every variant, look and tone, in both themes.
A flow band is the one mark that draws its fade at rest, so its full tone marks the active band;
a flow node draws its tone at rest and its hover step while active, like every other mark.

**Labels.** In `bridge`, the chart prints every step's `short` name under its step, and a name that
does not fit its column wraps at a word break. A bridge column is as wide as its widest word, so a
four-step bridge fits a 300px plot. Where one word alone is wider than the column, the bridge scrolls
so that word still fits. Give each bar a distinct `short` name, never one cut to a fixed length. In
the other variants, `bars` among them, where the period labels do not fit, the chart prints every
second, third or later label, counted from the first period that is not final, or from the latest
period. Use this for months, because a reader can infer a skipped month. Where the first step prints
the picked period's label, a pick keeps it printed, and a wider step counts from the pick. No two
printed labels overlap, whatever the name length or the width. A name wraps at the size the chart's
text is drawn at, `--text-xs`. A scale caption that does not fit beside its neighbour is left out,
and zero always prints. The readout and the table keep the full name.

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
room to its bars. `legend` shows the legend. A period with `estimated` keeps its solid mark in the
series ink. Set `estimated` to `'incomplete'` for the period that is still running, to `'projected'`
for a future period, or to `true` for any other estimate. Put the periods that are not final last. In
`bars`, one solid line stands before the first period that is not final, and the words "Not final"
stand over that group. The hover and keyboard readout and each table row say "Incomplete",
"Projected" or "Estimated", followed by the `note`. The readout of a period also compares it with the
period before it. Set `compare: false` on a period to show its value with no comparison text.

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

### Table values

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

## Shared helpers

The root entry `@apliteni/apliteni-ui` publishes the helpers that the React components use. Use them
for markup that you write yourself, or on a server that must give the same result.

| Name | Use |
|------|-----|
| `esc(s)` | Escape a text value for HTML that you write yourself. |
| `safeUrl(url, fallback?)` | Make an address safe. See [Escaping and URLs](#escaping-and-urls). |
| `icon(name, cls)`, `illo(name)`, `iconNames`, `illoNames`, `iconCategories` | Line glyphs and illustrations as SVG strings. `sun` and `moon` are also exported. |
| `iconOnlyAllowed`, `iconOnlyNames`, `iconMeanings` | The icon rules as data: which glyphs may stand without a word, and the words that each one may mean. |
| `seedling`, `prism`, `brand` | The brand mark. |
| `ACCENTS` | The accent names that `data-accent` takes. |
| `ACCOUNT_NAV` | The kit's default account navigation. |
| `AVATAR_HUES`, `avatarHue(key)`, `avatarInitials(name)` | The avatar hue and initials, for a mark that you draw yourself. |
| `calloutIcons` | The default glyph of each callout tone. |
| `hlCode`, `hlShell`, `codeTokens`, `codeLanguages` | Code highlighting. See [Snippet](#snippet). |
| `rankGroups`, `rankCommands`, `scoreCommand`, `SCORE`, `paletteHotkey()` | The command palette ranking, for a server that sorts the same way. |
| `dropdownMatch`, `dropdownFiltering` | The dropdown search match. |
| `dropdownAvail` | The room that a dropdown panel has below or above its trigger. |
| `filterChipText`, `filterChipName`, `filterChipUnset`, `filterChipItems`, `nextFocusStop`, `focusNextStop` | The filter bar logic, for a filter bar that you draw yourself. |
| `dropdownViewportFit`, `dropdownHeightFit`, `dropdownLift`, `dropdownReveal`, `dropdownRest`, `dropdownSnap`, `filterPanelFit`, `filterPanelRow`, `DD_MENU_FLOOR` | The dropdown placement, for a second dropdown that must place its panel as the kit does. |
| `observeNavFit(row)`, `revealCurrentNav(row)`, `revealFocusedNav(row, target)` | The route tab sizing and scrolling, for a tab row that you draw yourself. |
| `chartScale`, `bridgeWalk`, `pointTarget`, `CHART_FLOOR` | The chart arithmetic, with no DOM. |
| `formatNumericValue`, `formatDeltaValue` | Table values as plain text. |
| `PAGE_SIZES`, `DEFAULT_PAGE_SIZE`, `segmentedNextIndex`, `themeIcon` | Small shared values and helpers. |
| `prefersReducedMotion()`, `staggerDelay`, `initReveal`, `replay`, `playEntrance`, `transitionMs(el)`, `ENTRANCE_FALLBACK_MS` | The motion helpers. See [Motion](foundations.md#motion). |

The public surface is the set of names that the root entry exports. Other modules ship in the
package, but you cannot import them.

### Escaping and URLs

`Footer`, `NavTabs`, `TopBar` and `Card` send each address through `safeUrl`. `BackLink` draws
nothing for an address that starts with `javascript:`. The other components, such as `AppShell`,
`SidebarNav`, `Dropdown`, `Button`, `RowIdentity` and `Avatar`, write the address that you give.
Check an address that comes from a user before you pass it to one of them.

`safeUrl` replaces an address that starts with `javascript:`, `data:` or `vbscript:`, in any case,
with the fallback, `#` by default. Before it reads the scheme, it removes tabs and line breaks
everywhere, and spaces and control characters at the start. Other schemes, relative paths and
fragments stay as they are.

## What the kit does not do

- **No density system.** `.ui-table--dense`, `.ui-table--compact`, `.ui-table--comfortable` and
  `.ui-cmdk--roomy` are the only density modifiers, and each belongs to one component.
- **No container scale.** There is one `--container`.
- **No second bar for the glyph of a control.** 1.5 CSS px is the line for every stroked mark.
- **No spinner.** See [Loading and denied states](#loading-and-denied-states).
- **No support for a vertical writing mode.**

## Choices

### Segmented or tabs?

Ask what is behind the choice. If a choice shows a different block of content on the same page, that
content is a panel. Use [`Tabs`](#tabs). If a choice only narrows a list, flips a unit or sets a
preference, there is no panel. For short options alone on their row, use [`Segmented`](#segmented).
A filter keeps its tiles beside other controls with a [toolbar separator](#toolbar-separator). Any
other choice beside a control uses a quiet [`Dropdown`](#dropdown) with `variant="select"` and
`ghost`. For longer labels, use a
radio or checkbox [`CheckList`](#checkbox-and-switch), and blocks when an option needs a second
line. Each needs a name: `label` on `Segmented` and `Tabs`, `ariaLabel` on the dropdown.

---

Install, use and publish are in the [top-level README](../README.md).
