# Sidebar bookmark variants

These prototypes are for the SidebarNav point of issue 979: "SidebarNav: add bookmarks for each person. Pattern: navigation/sidebar-bookmarks".
They change no component.
The carrier branch is `design-979-sidebar-bookmarks`. It must not merge.
The branch base is kit commit `85303658`. The sidebar, the shell and their styles are the same on main at `b0bb3b38`.

This set replaces the first set. The first set had Move up, Move down and Remove in the rail, and a Manage dialog. The issue and the pattern ask for none of them, so this set has none.

## Kit conflict

Three parts of the pattern do not agree with a kit rule. The owner decides each one. Each has two ways only.

### 1. A wordless bookmark button (variant A)

`guidelines/iconography.md`, "Icon-only controls":

> **Rule:** Remove a control’s label only for an action on the closed list.
>
> **Except:** New entries require a decision and pass Earn a wordless button on Button labels. Allowed: close, copy, overflow, expand, collapse, export, a field's show, hide and clear, and a locked setting's note (#979). Theme and sidebar toggles and collapsed-rail links have separate approval. Owner additions: Table beside Chart or Board (#742, #832), the avatar (#834), steps (#736, #953), a proposed-value check, a rule link (#877), menu panel Mark all read, Preferences and Archive (#970), Add beside a group title (#987), a phone AppShell search trigger for one light icon row (#729), and a notifications bell and count (#798). Phones show no title, so their sentence names the last two.

`guidelines/button-labels.md`, "Earn a wordless button":

> **Rule:** Drop a button’s words only for a listed glyph learned everywhere, named for assistive technology and in a hover title.

A bookmark button is not on the list.

- Follow the kit: variant B or variant C. The button has words.
- Change the kit: variant A. Add this entry to the owner additions of "Icon-only controls", before "and a notifications bell and count": `a bookmark button after a page title ([#979](https://github.com/apliteni/apliteni-ui/issues/979)),`

### 2. The control directly after the title (variants A and B)

`guidelines/the-page.md`, "Order page headings":

> **Rule:** Put the way back first, then the page title and a short introduction, with everything else below.
>
> **Except:** Small page-wide tools, such as a version badge, a period picker or a view action, stand at the end of the title row.

The pattern puts the button directly after the title, not at the end of the row.

- Follow the kit: variant C. The button is in the `tools` slot of `AppShell`, at the end of the title row.
- Change the kit: variant A or variant B. The exception becomes: `**Except:** Small page-wide tools, such as a version badge, a period picker or a view action, stand at the end of the title row. A bookmark control stands directly after the title.`

### 3. One line in an empty group (all variants)

`guidelines/empty-states.md`, "Explain what is missing and show the next step":

> **Rule:** Use the kit’s `emptyState()` or React `EmptyState` when there is no content. Say what is missing and include an action that helps the reader continue. Inline “no matches” text inside a dropdown or command palette is a result message, not an empty state.

The pattern shows one line in the empty group. The line says what is missing and how to add a bookmark. The "How to add" button in the title row of the group is the action. The line is not the `EmptyState` part.

- Follow the kit: the empty group shows the `EmptyState` part. No variant draws this. The part is a centred block with 48 px of padding above and below, made for a page or a card. The rail is 216 px wide.
- Change the kit: the variants as drawn. Add to the rule: `**Except:** An empty group of the sidebar shows one line that says what is missing and how to add the first item. The control in the title row of the group is the action.`

## Variants

The variants differ in one category only: **the control after the page title**.

| File | The control after the page title | Kit |
| --- | --- | --- |
| `variant-a.html` | A round bookmark button with no words, directly after the title. A tooltip names it: "Add bookmark", then "Remove bookmark". | The pattern as captured. Needs changes 1 and 2. |
| `variant-b.html` | A soft button with the glyph and words, directly after the title: "Add bookmark", then "Bookmarked". | Needs change 2. |
| `variant-c.html` | The same button as B at the end of the title row. At 560 px and below, it stands under the title. | The kit as it is today. |

Recommendation: A. The button stays next to the title at each width, and the filled glyph shows the saved state at a glance. If the owner keeps the closed list as it is, B is the nearest form.

All other parts are the same in each variant:

- A person adds and removes a bookmark only with the control of the page title. The rail only shows the bookmarks.
- The saved state is the same glyph with a fill. In A, the accessible name is "Bookmarked. Remove bookmark". In B and C, the name is the visible word "Bookmarked".
- Bookmarks is the last group of the rail. A new bookmark is the last row. No other row moves.
- Each row has the `bookmark` glyph and the page name. A row of a record shows one live value below the name, such as "3 open orders". A page shows its name only.
- "How to add" in the title row of the group opens the help window at the button, below it. The window has a picture, a heading and one sentence. Nothing in the picture takes a click or a key.
- A remove shows the kit `Toast` "Bookmark removed" with Undo and the time ring, for 8 seconds. Undo puts the bookmark back at its old place.
- At 720 px and below, the group is in the `AppShell` drawer, in the same order.
- No section row and no brand mark uses the `bookmark` glyph.

## States

Set the hash before the page loads, or change it while the page is open.
Each hash puts the sample back to a known state.
Set `data-theme` on `html` to `light` or `dark`. The prototypes have no theme control.

| Hash | Shows | At 720 px and below |
| --- | --- | --- |
| `list` | Four bookmarks. The open page, Pine Street Cafe, is not a bookmark. | The page. The rail is in the drawer. |
| `learn-open` | The help window, open at "How to add". | The drawer is open, with the help window at its button. |
| `added` | The open page is a bookmark: the control is filled, and the page is the last row and the current row. | The page with the filled control. |
| `empty` | No bookmark. The group shows its title, "How to add" and one line. | The drawer is open. |
| `opened` | A bookmark is open: Late orders. Its row is the current row. | The page with the filled control. |
| `long` | A fifth bookmark with a long name. The row cuts the name with an ellipsis. | The drawer is open. |
| `many` | 24 bookmarks. The rail scrolls, and the account stays at the foot. | The drawer is open, and its body scrolls. |
| `menu` | The same as `list`. | The drawer is open. |

Above 720 px, no hash opens the drawer.
The page names and the customer names are fabricated.

Hard cases:

- A title that fills the row: the control goes to the next line, at the left edge, in each variant.
- The folded rail: each bookmark shows its glyph only. Hover and keyboard focus show the name beside the rail, as for a section. "How to add" and the value lines are hidden.
- A remove from the page of the bookmark: the row goes away, and the section of the page becomes the current row again.

## Kit rules

| Part | Rule | Page |
| --- | --- | --- |
| Bookmark button in A | Icon-only controls. Earn a wordless button. See Kit conflict 1. | `guidelines/iconography.md`, `guidelines/button-labels.md` |
| Bookmark button in B and C | Keep the words. Let the glyph repeat the verb. | `guidelines/button-labels.md` |
| Place of the button | Order page headings. A and B: see Kit conflict 2. C: the exception as it is. | `guidelines/the-page.md` |
| Name of the saved state | Name the current state. A uses the exception for an icon-only toggle. | `guidelines/microcopy.md` |
| Bookmarks group | Group the sidebar one way. Align the sidebar on one column. | `guidelines/the-page.md` |
| "How to add" | Keep the words. Choose the shape: a link button for a small row action. | `guidelines/button-labels.md` |
| Help window | Open a panel at its control: "A panel opens next to the control that opened it." | `guidelines/component-choice.md` |
| Empty group | Explain what is missing and show the next step. See Kit conflict 3. | `guidelines/empty-states.md` |
| Remove | Choose confirmation or undo: one bookmark is undoable, so no confirmation. | `guidelines/destructive-actions.md` |
| Undo | Show lasting conditions, the exception for a toast with an action. Let the ring show the time left. | `guidelines/component-choice.md`, `guidelines/toast.md` |
| New `bookmark` glyph | Preserve glyph paths. | `guidelines/iconography.md` |
| Phone band and drawer | The `AppShell` band, menu button and drawer. | `docs/components/page-structure.md`, "Page shell" |

## Decisions of the designer

- The button of the group has words. The pattern has a wordless button with a glyph of three squares and a plus. That glyph is not in the kit and not on the closed list. The kit's round `plus` button "adds one item to that group" (`docs/components/content-and-status.md`, "Add to a group"). This button opens a help window and adds nothing, so the `plus` button does not fit.
- An open bookmark is the one current row. `AppShell` marks the row with the longest address that matches, so the section row loses its mark. On `added`, the mark goes from Customers to the new row.
- A row carries no `title`. A cut name has no hover text in the open rail, the same as each kit row today.
- The help window opens below its button, as the pattern's sketch says. It keeps 8 px to each edge of the window.

## For the build

The prototypes do not decide these points.

- The kit has no popover part for free content. The prototype uses the browser `popover` attribute with the surface tokens of the kit dropdown panel, and a script puts it at its button.
- The `bookmark` glyph is new. The path in `src/build.mjs` is from memory. Take the Lucide `bookmark` path unchanged.
- The saved state fills the glyph with `fill: currentColor`. A search for `fill: currentColor` in `src/styles` found no kit control with a filled glyph.
- The group title of the kit takes no pointer events (`.ui-nav__cap`). The group needs a title row that holds a button.
- The kit rule is "Give the sidebar group labels or sub-items, never both." A sidebar with sub-items has no group labels, so it needs its own decision for the Bookmarks label.
- The value below a name needs its own data source and its own text rule for each kind of record.
- Storage for each person is not in the prototypes. The state is in memory and goes back on reload.

## Construction

Each HTML file is one bundle of the real kit parts: `AppShell`, `Drawer`, `Toast`, `Tooltip`, `Button`, `DataTable`, `Card` and `EmptyState`, with the full kit CSS.
Only `SidebarNav` has a prototype copy, `src/SidebarNav.proto.tsx`. The copy adds the title row of the group, the value line and the empty line.
`src/proto.css` uses kit tokens only.
The three files differ only in `data-variant` on `html` and in the page title.
Build them from the repository root with `node design/979-sidebar-bookmarks/src/build.mjs`. The build needs `npm ci` first.
The prototype source is not type-checked.

The fonts are inline WOFF2 subsets of IBM Plex Sans and Poppins. Their OFL notices are in each HTML file. The font files came from the first set of prototypes, which took them from the finance2.apli.tech font assets.
The files request no outside resource.
Each file is 924 KiB.

## Pictures

- `screen-a.png`, `screen-b.png`, `screen-c.png`: `#list` at 1280 px, light.
- `states-a.png`, `states-b.png`, `states-c.png`: one sheet for each variant with the interactive states at 1280 px, light. The control of the page title: at rest, hover, keyboard focus, pressed, selected, selected with hover, selected with keyboard focus, and the toast after a remove. The group: a row with hover, the current row, a row with keyboard focus, a pressed row, and "How to add" with hover, with keyboard focus and open.

## Verification

All checks ran in the Orca browser on the final build.

- 192 captures: 3 variants, 8 states, 390, 820, 1280 and 1920 px, light and dark. No capture has a sideways scroll. The drawer is open only at 390 px, and only in `learn-open`, `empty`, `long`, `many` and `menu`. In `learn-open`, the help window is 8 px below its button and inside the window at each width.
- `#menu` at 1440 px in each variant: no drawer.
- 18 more captures at 1440 and 2560 px (`list`, `learn-open`, `many`): no finding. Three captures at 320 px: no sideways scroll.
- At 390 px the table of Late orders is wider than its card. It scrolls inside the card, which is the kit behaviour. The page does not scroll sideways.
- Driven in each variant at 1280 px: add, remove, the toast with the ring, Undo back to the old place, a row opens its page, and the folded rail. The help window opens and closes with a click on its button, with Escape and with a click outside. Escape puts the focus back on the button.
- Driven in each variant at 390 px: in the drawer, the first Escape closes only the help window and the second Escape closes the drawer. A remove shows the toast.
- axe-core 96 scans: each variant, each state, 1280 and 390 px, light and dark. No violation. axe could not measure the contrast of 26 node groups under the drawer, the help window or the account foot.
- Contrast, measured from the computed colours of 140 text pairs of the bookmark parts in both themes: the lowest is 4.96 to 1 ("How to add" in the drawer, dark). The value line on the current row is 5.36 to 1.
- The slop detector found nothing in this file and in four of the five source files. In `src/marks.tsx` it gave one warning, `multiword-control`, for the label "How to add". The label stays, because one word such as "Help" does not say what the window shows.

Not checked: a real phone, a screen reader, Safari and Firefox, forced colours, and reduced motion. The help window has no motion of its own.
`make check` did not run. The change is in `design/` only and never merges.

## Review

Kind: app screen. The page read is `references/app-screens.md` of the design skill, with the kit rules above. This is a self-review.

Checks that failed during the work, and the change for each:

- The help picture had no visible ground in the light theme. It now has the page ground with the card edge.
- The help window stood 3 px under the scrollbar gutter at 390 px. It now keeps 8 px inside the body width.
- A value row broke the name that the folded rail shows beside a glyph. The name is now a direct child of the row.
- axe found `label-content-name-mismatch` on a value row. The name and the value now have a space between them.
- The group had the kit's round `plus` button for the help window. It now has the words "How to add".

The kit's page title rule governs the page heading, so the heading is the page name and has no verb.
