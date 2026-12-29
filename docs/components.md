# Components (`@apliteni/apliteni-ui`)

This page tells you which component to use for a screen, how to call it and what the user sees.
[foundations.md](foundations.md) gives the tokens and the floors that every component keeps. The
design rules for a screen are in [the guidelines](../guidelines/INDEX.md). React's notes are in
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
| `@apliteni/apliteni-ui` | The shared helpers: `icon`, `brand`, `esc`, `safeUrl`, the motion helpers and the shared logic. See [Shared helpers](components/shared-helpers.md#shared-helpers). |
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

[Theme choice](components/forms.md#theme-choice) says which theme control goes on a bar and which on a settings page.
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
| Hold the page: navigation, title, account | `AppShell` | [Page shell](components/page-structure.md#page-shell) |
| Go up to the parent page | `BackLink` | [Back link](components/page-structure.md#back-link) |
| Switch between sibling routes | `NavTabs` | [Route tabs](components/page-structure.md#route-tabs) |
| A section list outside `AppShell` | `SidebarNav` | [Sidebar navigation](components/page-structure.md#sidebar-navigation) |
| The product band of a marketing page | `TopBar` | [Top bar](components/page-structure.md#top-bar) |
| A sign-in page | `AuthShell` | [Auth shell](components/page-structure.md#auth-shell) |
| Parents, the children of the selected parent, and the open child | `ThreeColumnPage` | [Three-column page](components/page-structure.md#three-column-page) |
| Values to check beside the document they came from | `SplitLayout` | [Split layout](components/page-structure.md#split-layout) |
| A site or app footer | `Footer` | [Footer](components/page-structure.md#footer) |
| Run an action | `Button` | [Button](components/actions.md#button) |
| An action that the user cannot undo | `Button hold` | [Hold to confirm](components/actions.md#hold-to-confirm) |
| Choose one value from a list, or open a menu of actions | `Dropdown` | [Dropdown](components/actions.md#dropdown) |
| Find and run anything with ⌘K | `CommandPalette` | [Command palette](components/actions.md#command-palette) |
| Ask an assistant on its own page or in a corner window | `AssistantDock`, `AssistantTools` | [Assistant dock](components/content-and-status.md#assistant-dock) |
| A labelled form control | `TextField`, `TextArea`, `SelectField`, `FileField`, `Field` | [Fields](components/forms.md#fields) |
| A value that the app proposes and the user applies or dismisses | `ProposedValue` | [Proposed value](components/forms.md#proposed-value) |
| Search a list from its toolbar | `SearchField` | [Search field](components/forms.md#search-field) |
| A yes or no, or a set of options | `Checkbox`, `CheckList`, `Switch` | [Checkbox and switch](components/forms.md#checkbox-and-switch) |
| One number in a range, with facts that change at each step | `RangeSlider` | [Range slider](components/forms.md#range-slider) |
| A month, a date or a range | `DatePicker` | [Date picker](components/forms.md#date-picker) |
| Upload a file | `FileDrop` | [File drop](components/forms.md#file-drop) |
| Narrow a list or flip a setting | `Segmented` | [Segmented](components/forms.md#segmented) |
| Show one of several panels | `Tabs` | [Tabs](components/forms.md#tabs) |
| Filter the rows of a table | `FilterBar` | [Filter bar](components/bars.md#filter-bar) |
| Change the rows a reader selected | `SelectionBar` | [Selection bar](components/bars.md#selection-bar) |
| A row of controls above a list | `.ui-toolbar` | [Toolbar](components/bars.md#toolbar) |
| Group content on a surface | `Card` | [Card](components/content-and-status.md#card) |
| Two or three ways to do one task, each with a picture and its own action | `ChoiceCard`, `ChoiceCards` | [Choice card](components/content-and-status.md#choice-card) |
| A short list of ways to do one task, each row one link | `RowCard`, `RowCardList` | [Row card](components/content-and-status.md#row-card) |
| Open the setup of a rule or a feature from a group of choices | `Tile`, `TileGrid` | [Tile](components/content-and-status.md#tile) |
| A status or a label on a record | `Badge`, `Pill`, `StatusDot` | [Badge, pill and status dot](components/content-and-status.md#badge-pill-and-status-dot) |
| A person | `Avatar` | [Avatar](components/content-and-status.md#avatar) |
| A message inside the page | `Callout` | [Callout](components/content-and-status.md#callout) |
| Point at one new part of the page, under the title row | `Coachmark` | [Coachmark](components/content-and-status.md#coachmark) |
| News that the user can close | `Callout title` | [Banner](components/content-and-status.md#banner) |
| A short notice after an action | `Toast`, `useToast` | [Toast](components/content-and-status.md#toast) |
| Confirm that a task is done | `Success` | [Success confirmations](components/content-and-status.md#success-confirmations) |
| Content that is loading, or that the user may not see | `BusyRegion`, `Skeleton`, `Denied` | [Loading and denied states](components/content-and-status.md#loading-and-denied-states) |
| A list, a table or a page with nothing in it | `EmptyState` | [Empty state](components/content-and-status.md#empty-state) |
| Code that the user reads or copies | `Snippet` | [Snippet](components/content-and-status.md#snippet) |
| The history of a record | `Timeline`, `TimelineDays` | [Timeline](components/content-and-status.md#timeline) |
| A form in ordered steps, one step on each screen | `StepForm` | [Step form](components/forms.md#step-form) |
| Ordered steps with a final action, all on one screen | `Wizard`, deprecated | [Wizard](components/content-and-status.md#wizard) |
| Setup steps that wait for a provider, such as a bank | `Wizard` with a `waiting` step, deprecated | [Wizard](components/content-and-status.md#wizard) |
| Steps in one row, and a final check of each fact with one Edit for each group | `Wizard` with `form="row"`, and `WizardCheck`, deprecated | [Wizard](components/content-and-status.md#wizard) |
| A line glyph | `Icon` | [Icon](components/content-and-status.md#icon) |
| A form, a question or an explanation over the page | `Modal` | [Modal](components/overlays.md#modal) |
| Stop before a destructive action | `Confirm` | [Confirm](components/overlays.md#confirm) |
| Look at or change one record without leaving the list | `Drawer` | [Drawer](components/overlays.md#drawer) |
| Account and settings | `AccountWindow` | [Account window](components/overlays.md#account-window) |
| A word or a value on hover and focus | `Tooltip` | [Tooltip](components/overlays.md#tooltip) |
| Rows of records | `DataTable` | [Data table](components/tables-and-figures.md#data-table) |
| Pages of a long list | `Pagination` | [Pagination](components/tables-and-figures.md#pagination) |
| More rows under a list | `LoadMore` | [Load more](components/tables-and-figures.md#load-more) |
| A row of key figures | `StatBand` | [Stat bands](components/tables-and-figures.md#stat-bands) |
| Numbers over time, or parts of a whole | `Chart` | [Chart](components/tables-and-figures.md#chart) |
| A number or a change in a cell | `NumericValue`, `DeltaValue`, `RowIdentity` | [Table values](components/tables-and-figures.md#table-values) |

## Component pages

- [Page structure](components/page-structure.md) — page shell, back link, route tabs, sidebar, top bar, auth shell, three-column page, split layout, footer, kit words.
- [Actions](components/actions.md) — button, hold to confirm, dropdown, command palette.
- [Forms](components/forms.md) — fields, proposed value, search, query search, checkbox and switch, range slider, date picker, file drop, segmented, theme choice, tabs, step form.
- [Bars](components/bars.md) — filter bar, toolbar, floating bar, selection bar.
- [Content and status](components/content-and-status.md) — card, movable card, choice card, row card, tile, badge and avatar, callout, banner, coachmark, toast, success, loading, empty state, snippet, timeline, wizard, assistant dock, icon.
- [Overlays](components/overlays.md) — modal, confirm, drawer, account window, tooltip, popover.
- [Tables and figures](components/tables-and-figures.md) — data table, pagination, load more, stat bands, chart, table values.
- [Shared helpers](components/shared-helpers.md) — escaping and URLs.

## What the kit does not do

- **No density system.** `.ui-table--dense`, `.ui-table--compact`, `.ui-table--comfortable` and
  `.ui-cmdk--roomy` are the only density modifiers, and each belongs to one component.
- **No container scale.** There is one `--container`.
- **No second bar for the glyph of a control.** 1.5 CSS px is the line for every stroked mark.
- **No spinner.** See [Loading and denied states](components/content-and-status.md#loading-and-denied-states).
- **No support for a vertical writing mode.**

## Choices

### Segmented or tabs?

Ask what is behind the choice. If a choice shows a different block of content on the same page, that
content is a panel. Use [`Tabs`](components/forms.md#tabs). If a choice only narrows a list, flips a unit or sets a
preference, there is no panel. For short options alone on their row, use [`Segmented`](components/forms.md#segmented).
A filter keeps its tiles beside other controls with a [toolbar separator](components/bars.md#toolbar-separator). Any
other choice beside a control uses a quiet [`Dropdown`](components/actions.md#dropdown) with `variant="select"` and
`ghost`. For longer labels, use a
radio or checkbox [`CheckList`](components/forms.md#checkbox-and-switch), and blocks when an option needs a second
line. Each needs a name: `label` on `Segmented` and `Tabs`, `ariaLabel` on the dropdown.

---

Install, use and publish are in the [top-level README](../README.md).
