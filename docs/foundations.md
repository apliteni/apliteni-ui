# Foundations

Use this page when you write CSS of your own beside the kit, or when you need to know what a
component keeps on every screen. The kit ships these values, and every component meets these
minimums. [components.md](components.md) tells you which component to use and how. The design
rules for a screen are in [the guidelines](../guidelines/INDEX.md). The issue that settled a
number explains why it has that value.

Everything here is a CSS custom property that you can read and re-point. Take the tokens from
`@apliteni/apliteni-ui/tokens` and `/accents`, or take the full stylesheet from `/css`.

## Widths

```css
--container: 1120px;   /* the page, gutter to gutter */
--measure:    860px;   /* the reading column inside a track */
```

Use the first value for a box that bounds the page. Use the second for a box that bounds a line
of text. The kit does not write a page-scale width as a number.

The `width` of `AppShell` sets the content column. `centered` limits and centres it, and is the
default. `wide` removes that limit and fills the track beside the rail.

## Boxes below the page

```css
--panel-sm: 320px;   --prose-display: 14ch;   /* where a headline rags */
--panel-md: 420px;   --prose-caption: 44ch;   /* a sentence under a glyph */
--panel-lg: 560px;   --prose-lede:    54ch;   /* the line under a title */
                     --prose-body:    62ch;   /* a left-aligned column */
                     --prose-dense:   72ch;   /* reference prose below 13px */
```

The unit tells you which scale to use. A box holding a **component** uses a `--panel-*` step in
px. A box holding a **line** uses a `--prose-*` step in ch. Put a `--prose-*` step on the
paragraph, not on a wrapper. `ch` uses the font size of the element that carries it.

## Breakpoints

The kit has three breakpoints, and every media query it ships uses one of them.

| step    | what changes at it                                                                     |
| ------- | -------------------------------------------------------------------------------------- |
| `860px` | the page stops holding three tracks — a three-across grid drops to two, a side-by-side pair stacks |
| `720px` | the shell folds — the app rail becomes an icon strip, link columns halve, a secondary label drops out |
| `560px` | one column — every remaining grid is a single track, and a floating panel goes edge to edge, except the account window, which keeps a gap on each side |

A step describes a viewport class, not a preference for one surface. The values are written as
literals because a media query cannot read a custom property, and the kit has no build step to
inline one. `560` is also `--panel-lg`, and `860` is also `--measure`. This is arithmetic, not
a relationship. If you move the reading column, the steps stay where they are.

## Spacing and rhythm

Every padding, margin and gap in the kit is `0` or a `--space-*` step, including modifiers. A
density variant uses the same scale at a different index. When a value fell between two steps,
its purpose decided the direction: a dense table rounds down, and clearance rounds up.

**A padding modifier changes the vertical rhythm but keeps the horizontal inset**, so cards with
different padding can stack in one column while their text lines up. It also lets a dense or
zebra table inside a card start its first column at the card's own text edge.

**Two gaps space a page.** The inner gap, `--space-2` (8px), separates the parts of one group:
a title and what it names, a control row and the table it filters, a control row under content
in a card, wrapped rows of controls. The group gap, `--space-8` (32px), separates groups: the page
head and its first block, one section and the next. On a touch phone the inner gap of a group of
small controls is `--tap-gap` (20px), and the view strip wraps its rows `--space-1` (4px) apart.
A label starts on the text edge of the nearest drawn surface: the page column, a card, a panel or
a box.

## Control height ladder

Every control draws at one of four heights. **The steps:** xs 24px, sm 32px, md 36px and
lg 50px. xs is a button or an icon button in a table row. sm is for toolbars and dense
panels. md is the default outside a form. lg is for forms. On a touch screen a step under
50px keeps its height, and an invisible 44px layer takes the finger around it; lg already
reaches the floor and has no layer.

## Control corners

**Every control that a reader presses is a pill.** This covers each button size, each dropdown
trigger, also in a form, a filter chip and the filter bar's add control, a select, the back
link, and a notice's action and dismiss control. The corner is `--radius-pill`. A wordless button is square, so the pill makes it a circle.
The account button in the band is a 40px circle. In a toolbar beside a full field or a filter
bar, a wordless button takes the row's height and stays a circle. The kit's padding keeps text,
glyphs, units and the focus ring inside the rounded edge. Give a control of your own the same
corner.

**Every one-line field that a reader types into has the field corner, `--radius-lg`.** This covers
a text field, a search field of each size, the search field in a dropdown panel and the page
field of a pager. A text area and message box use `--radius-2xl`. In a form, a dropdown trigger
has the height of the text field beside it, but it keeps the pill and fits its longest option up to
the field width. Give a field of your own the same corner.

**Cards and floating panels use `--radius-md`.** This includes dialogs, callouts, toasts, success
surfaces, code blocks and hover readouts. The round corner is the fallback. Where the browser
supports it, these surfaces and typed fields use a squircle corner. A small field keeps the round
corner, so with a mouse its 32px height draws the same round end as the pills beside it.

**A dropdown panel is a rounded popover with the 18px `--radius-xl` corner.** This covers a
select, an action menu, a filter chip's menu, the date picker, the account menu and the version
switch. Its corner is round in every browser, never the squircle. Each row stands 6px inside the
panel edge with a 12px corner, so its curve follows the panel's.

These parts keep another corner:

- A choice tile and a choice block are boxes with the 6px `--radius-xs` corner. A pill starts an
  action, and a box holds an option, so the shape tells the two apart. A `Tile` is a box with the
  same corner, because it holds the setup of one option, such as a rule.
- A palette row and a date picker's day cell keep their small corner. They are rows and cells in
  a panel, not controls on the page.
- The account row in the side rail keeps the corner of the rail rows.
- The search line of the command palette is the top edge of the palette, so it follows the
  palette's corners.
- A file drop area keeps its large dashed corner. The button in it is a pill.
- The selection bar's corner is half the height of Clear, plus the bar's 4px padding and its 1px
  edge, so the curves of the bar and of a control share a centre. The bar measures the height of
  Clear, because it grows with the text (`react/src/SelectionBar.tsx`). While the count takes one
  line, the bar is a pill at every text size. When large text puts the count on two lines, the bar
  becomes a rounded box with the same corners. The bar holds no pill of its own.

## Typefaces

The kit uses two families, and the split is based on role:

```css
--font-display: 'Poppins', …;        /* headings, brand lockups, large readouts */
--font-sans:    'IBM Plex Sans', …;  /* text, tables, fields, chat — most of an app */
--font-mono:    ui-monospace, …;     /* code */
```

- **The element decides, never the size.** `h1`–`h6` use the display face. Everything else uses
  the text face from `body`. A card title and a group title use the display face. The title of a
  movable card on a board is a record name, so it stays 19px regular in the text face. A drawer title
  and a confirmation title are heading tags in the text face, and their own rules state this. The
  title menu of a three-column page shows its column's heading, so it uses the display face.
- **A brand mark is not text**: a wordmark keeps the display face at any size. This is the one
  exception.
- **`b` and `strong` are `--weight-semibold`.** 700 is still available by name.
- **Neither family is bundled.** Your page loads both. If a family named by a token is not
  loaded, the browser falls back silently.

**Each component size is one step of the `--text-*` scale, with no offset.** A host that
changes a step moves every part on it. Three kinds of size stay off the scale:

- A field is 16px on a touch screen. See
  [A field is 16px on a touch screen](#a-field-is-16px-on-a-touch-screen).
- Inline code is 0.9 of its sentence, and never smaller than `--text-xs`.

The smallest step, `--text-xs`, is 12px. No kit text is smaller.

**The size steps are in `rem`.** The table gives each step at a 16px root. A larger root in the
host page or in the reader's browser makes every step larger.

| token         | value              | at a 16px root |
| ------------- | ------------------ | -------------- |
| `--text-xs`   | `.75rem`           | 12px           |
| `--text-sm`   | `.8125rem`         | 13px           |
| `--text-base` | `.9375rem`         | 15px           |
| `--text-md`   | `var(--text-base)` | 15px           |
| `--text-lg`   | `1.1875rem`        | 19px           |
| `--text-xl`   | `1.4375rem`        | 23px           |
| `--text-2xl`  | `1.8125rem`        | 29px           |
| `--text-3xl`  | `2.3125rem`        | 37px           |
| `--text-4xl`  | `2.875rem`         | 46px. No kit part uses it. |

**Each text role has a line length.** The kit exports six line tokens in `rem`. Each one is a
multiple of 4px at a 16px root.

| token            | value     | at a 16px root | what takes it |
| ---------------- | --------- | -------------- | ------------- |
| `--line-detail`  | `1rem`    | 16px           | a detail, menu, button, badge or chart axis line |
| `--line-compact` | `1.25rem` | 20px           | a dense table, code or timeline line |
| `--line-body`    | `1.5rem`  | 24px           | body text, and a 19px compact heading |
| `--line-section` | `1.75rem` | 28px           | a section title, a display supporting line |
| `--line-page`    | `2.25rem` | 36px           | a page title, a standard figure |
| `--line-display` | `3.5rem`  | 56px           | a hero title, the leading figure |

The ratios `--leading-tight`, `--leading-snug` and `--leading-normal` stay for the callers that
read them.

## Labels and titles

**Text is never set in capitals by style.** No stylesheet in the kit changes the case of the
text it receives. It does not use `text-transform` or small capitals. A label is written in
sentence case and renders as written. A word that is capitalised in itself stays that way.

**Seven ranks, each under the one above it.**

| rank            | size          | weight              | line-height        | what takes it |
| --------------- | ------------- | ------------------- | ------------------ | ------------- |
| `page-title`    | `--text-2xl`  | `--weight-bold`     | `--line-page`      | the page's `h1` inside `AppShell`, a whole-page empty state's title, a rich-text `h1` |
| `section-title` | `--text-xl`   | `--weight-semibold` | `--line-section`   | a section title, a card's title, a flat card's title, a card section's title, a three-column page's title menu, a rich-text `h2` |
| `card-title`    | `--text-lg`   | `--weight-semibold` | `--line-body`      | a rich-text `h3`, a card's or section's title below 720px |
| `body`          | `--text-base` | `--weight-normal`   | `--line-body`      | running text |
| `label`         | `--text-sm`   | `--weight-medium`   | inherited          | an eyebrow, a table head, a footer column title |
| `caption`       | `--text-sm`   | `--weight-normal`   | inherited          | a sentence under a specimen, figure or screenshot; a code block's title |
| `chip`          | `--text-xs`   | `--weight-semibold` | inherited          | a badge, a pill, a version badge |

On the kit's scale, these are 29, 23, 19, 15, 13, 13 and 12px. When two ranks share a size,
their weight separates them: `label` and `caption` are both 13px. Words use body ink, including
labels and captions. See [Text ink](#text-ink). A group label is outside the ranks: a dropdown's
group label, a sidebar's section caption and a command palette's group heading. Each is 13px, bold
and in muted ink, so it stands apart from the rows under it. A drawer's group title is outside the
ranks too: 15px semibold on a 20px line in the display face, one step under the drawer's 19px
title, at every width.

**Below 720px, card and section titles step one size down.** The page title is 23px there. A
card's title, a card section's title and a section title become 19px. A drawer's group title
stays 15px. Rich text keeps its sizes, so its `h1` stays 29px.

**Help text and an error are 13px on a 20px line.** This covers the hint of a field, a box and a
setting row, and the error of a field. Each stands 4px under its label or control. A field label
is regular. A setting row's label and a group's legend are medium.

**Rich text takes `.ui-prose`.** Put the class on the box that holds the HTML of a text editor or
of Markdown. The text fills the width of that box, so set the width with the layout. Give it room
for at least about 45 characters a line. The headings `h1` to `h4` are 29, 23, 19 and 15px
in the display face. A list is indented 24px, and a nested list takes an en dash. A numbered list
and a table use tabular figures. Put a wide table in `.ui-prose__scroll` with `role="region"`, an
`aria-label` and `tabindex="0"`, so it scrolls in its own box.

**A card title is a heading, one level under the page's.** `<Card>` draws an `h2`. `level`
moves it to `h3`–`h6`. An eyebrow above a card title is a label, not a heading.

## Motion

**The drawer is the kit's default motion, and all other motion follows it.** A panel that
appears takes 250ms on `cubic-bezier(0.4, 0, 0.2, 1)`. It moves `transform` and `opacity`
only. Every duration is one of four tokens:

| token           | resolves to | what it times                                                        |
| --------------- | ----------- | -------------------------------------------------------------------- |
| `--dur-instant` | `80ms`      | a press: the control shrinks under a finger, too short to read as motion |
| `--dur-fast`    | `150ms`     | a control that moves: focus, a turning caret, a lift, a count or status line cross-fading. Never a hover's paint |
| `--dur-med`     | `250ms`     | a surface arriving or leaving — drawer, confirm, dropdown, menu, toast, scrim |
| `--dur-slow`    | `400ms`     | an entrance or a reveal: the motion library's effects, scroll reveals   |

Every easing is also a token. `--ease` is the default. The other options are `--ease-out`,
`--ease-in`, `--ease-sharp` and `--ease-spring`. `linear` is also available.

- **Any transition of `visibility` uses `linear`.**
- **Three state changes stay in one step: a hover, the focus ring and text typed in a field.** A hover changes its fill, ink and
  border at once. No `transition` gives a hover's `background`, `color`, `border-color`,
  `box-shadow` or `filter` a duration. No `transition` gives a duration to a custom property
  that `@property` registers and that a hover sets, because the paint that reads it fades too. A response within about 0.1s feels instant: Robert B.
  Miller, "Response time in man-computer conversational transactions", AFIPS Fall Joint
  Computer Conference, 1968, and Jakob Nielsen, *Usability Engineering*, 1993, chapter 5,
  "Response times: the 3 important limits". A 150ms fade ends after that limit, so the fill
  trails the pointer and reads as lag. The focus ring appears at once, so focus reaches a
  visible control without delay. Text typed in a field appears as the reader types it. A press, a turning caret and a lift keep
  their motion. A state sets a field's edge at once, and focus keeps that edge, so nothing on a
  field fades. A selected, checked or current fill that a hover also paints changes at once too,
  because it answers a click. A table row changes at once in every table form: plain, zebra,
  dense and selected.
- **A press shrinks the control and never moves its box.** A pressed button, field action,
  clickable card or tile scales to `--press-scale` (98%) in `--dur-instant`, on touch too. A button's fill
  also takes one tone step at once: `--press-fill` for a neutral fill, and an accent fill mixed
  with `--press-tone` (10%) of black. Under reduced motion `--press-scale` is 1, so the tone
  stays and nothing shrinks. In forced colours a pressed control draws a `Highlight` outline.
- **Anything that appears or leaves after the page has loaded moves.** Nothing animates on
  first render. Text that changes in place, such as a count or a range, cross-fades in 150ms.
- **A theme change cross-fades the whole page, its scrollbar and an open scrim together** in
  250ms on `--ease`, from the React theme control. Under reduced motion, and where the browser
  has no view transition, the change is one step.
- A `transition` always reads a duration token. An `animation` may keep its own number in two
  cases, named at the declaration: **ambient** motion with no interaction origin, and
  **choreographed** sequences timed against each other. There is no third kind.
- **Use `transitionMs(el)` to time a fallback for a fade.** It returns the transition time
  that the stylesheet gives `el`, in milliseconds: the longest duration plus its delay. Read it
  instead of copying a duration token. It returns `0` for a missing element, for anything that
  is not an element and where there is no window, so a timer for an unmounted ref fires at once.
  `playEntrance()` and `replay()` do nothing for a missing element. None of the three checks
  that the element is still in the document.

### Reduced motion travels with the stylesheet

With `prefers-reduced-motion: reduce`, nothing slides, fades or loops. A one-shot animation
settles on its final frame. The net is in one file, and **both** published stylesheets include
it. A consumer who takes only `@apliteni/apliteni-ui/react/css` therefore gets the net as
well as the motion styles. Taking both is harmless because every rule in the net is
idempotent.

The net turns every transition off, so a change is one step and a panel shows its final
geometry in its first frame. A one-shot animation is shortened to 0.01ms and still settles
on its final frame. Focus lands where it does when motion is enabled.

## Text ink

Words use `--text`, or the full-strength foreground of their surface, at every size. Do not
show hierarchy by fading descriptions, labels, captions, timestamps, counts, code comments
or enabled actions with `--muted`, `--dim` or opacity. Use size, weight and spacing for that
hierarchy. Signal colours still report status and errors. A link takes body ink, and the accent is an opt-in.
A quiet row of the popover is the named exception. It takes `--muted`.

**A time or a label stays plain text beside a badge or an avatar.** When facts of different kinds
share a row, each kind keeps its own look, and a time is plain text in body ink. See "Give each kind
of fact its own look" in [Labels and titles](../guidelines/labels-and-titles.md).

**A link in running text has an underline at all times.** Running text is a paragraph, a list
item, a caption or a hint. The link takes body ink, so the underline is the cue at rest. The kit
underlines each `a` element that has no kit class. A kit class starts with `ui-`, or is `brand`. A
link with an empty class or with your own class, such as `analytics-link`, gets the underline. On
hover the link keeps its ink and its underline grows to 2px, and the same on press. A hovered link
never takes the accent. The focus ring takes the accent. A link in a table cell and an identity
link get no underline, as "Links in cells" in [components](components.md) says; the focus ring is
their cue. A linked Stat band figure gets no underline. An anchor that is a kit control, such as a
nav row, a button, a menu row, a tab, the back link or a card, gets no underline. If your app has
its own anchor control with no kit class, give it `text-decoration: none`. Any class rule wins.
The notification row is the one exception: its link words have no underline and no bold, take the
row's own weight and ink, and show the hover fill and the focus ring as their signs.

**A link that stands alone has no underline at rest.** A lone link is not inside a sentence, such as
a View all link under a card or a link on its own line. Give it `ui-link--quiet`. It takes the ink
around it and no underline, and on hover it keeps that ink and shows a 1px underline. Only its
place tells it from text, as with a nav row or a table cell link. Use it only where the link stands
apart from words, because a link inside a sentence keeps its underline. The kit has no accent link at rest, so every
link in a product looks the same. A link button, such as a row's Edit, takes body ink and an underline too, and under
the pointer it keeps its ink and its underline grows to 2px.

Muted and dim ink have exactly four uses:

- **glyph** — a mark that is not words: an arrow, a chevron, a dismiss icon.
- **state** — colour reporting off, unset, disabled or archived, rather than rank.
- **placeholder** — a slot with no value, such as an empty field or cell.
- **chrome** — the furniture around a drawing: a chart's value axis, its period row
  and its legend. Exact data values must remain reachable at full strength through
  pointer readouts and keyboard announcements. The values table is optional and opens
  on request. A field's label, a caption and a timestamp keep body ink. Another use
  is the title of a supporting card, such as a document beside the data read from it:
  add `ui-card__title--muted` so it ranks below its neighbour. Its size and weight stay
  the card title's. A group label is chrome too: a dropdown's group label, a sidebar's
  section caption and a command palette's group heading. Each names the rows under it, and
  its group keeps the name as the group's accessible name.

An empty-state explanation is not an empty slot. A keyboard shortcut is language. A count is
not a status. Generic badges use body ink. Archive and disabled variants keep their state
ink. A dropdown badge asks for state ink with `tone: 'state'`. A neutral chip uses
`--chip-neutral-fill`, a low-alpha muted wash. Badge, pill, dropdown chip and archived
version badge all use that token when the tone carries no verdict. So does the letter mark of a product. The wash leaves its
ground in the same direction as status chip fills. It is lighter in dark and darker in light.
Its text still clears 4.5:1. The theme alphas differ because muted ink differs between themes.
The neutral fill separates from a card by about 1.22:1 in dark and 1.20:1 in light.

## Colour and contrast

**A status chip's ink and fill form one pair.** Change them together and check the result
on the page, a card and a floating panel in both themes. Keep text at least 4.5:1.
Light success has a stronger aim of **7:1** on its fill. It measures 7.17:1. The other light
status pairs meet 4.5:1 but do not all meet 7:1. Dark danger measures at least 6.30:1 on these
three grounds.

**A status word has its own ink in light.** A word with no fill stands on a selected row's accent
tint, so `--status-warn-ink`, `--status-info-ink` and `--status-danger-ink` are deeper than the
chip inks. They measure at least 7.74:1 on a plain and a selected row under
every accent. In dark they are the chip inks, at 7.42:1 or more.

**Archive has little contrast to spare.** Its muted ink measures 4.64:1 on the light page
and 4.56:1 on a dark floating panel. These are the narrowest Archive pairs.
Check both before changing muted ink, the neutral fill or a containing surface.
Do not fade Archive further or assume that a card measurement covers these grounds.

On the light page, warn and pending fills separate by only 1.043:1, and live by 1.047:1.
Their status ink also identifies them. The neutral fill separates by 1.188:1 on that ground.
These fill ratios describe separation, not text contrast.

- **The accent is measured against its own wash, not against the surfaces.** Every one of
  the eight theme × accent cells clears 4.5:1. The wash *is* the accent at low alpha, so
  changing one without the other is only a partial change.
- **A disabled control is painted, never faded.** Every disabled rule with a label under it
  uses `--disabled-ink` on `--disabled-surface` at full opacity. A ghost button paints no box
  and uses `--disabled-ink-bare`. A disabled option in a dropdown panel uses
  `--disabled-ink-option`, which is paler than the panel's muted group label and keeps 3.5:1.
  One rule still fades: the switch track, which has no label inside it.
- **The floor is 3:1, and a disabled control never shows the pair it shows enabled.** Contrast
  provides legibility. The paint provides the state. The kit keeps every disabled label at
  4.89:1 or more on the surface it sits on. A disabled dropdown option is the one exception: it
  keeps 3.5:1 or more, so it stays paler than the group label above it. If you repaint a
  disabled label, keep it at these figures.
- **An open field has no fill step, so the ground you put it on decides whether its box is seen.**
  `--field-bg` is `--surface` in both themes, so an open field is drawn by its edge. The light
  page is as white as the field's fill, so on the page ground only the edge draws the box. A
  disabled field takes `--disabled-surface-field`, the `--surface-2` fill, so it does not read
  as an open field (#1260).
  **Put forms in cards, drawer panels, modals, or filter panels.** A filter bar above a table is the one exception. See
  [Forms](components/forms.md#fields).
- **The box reports the state, so a field that is off draws the fainter edge of the two.** The
  same two tokens paint a button, so a button that is off drops a rung with the field.
- **A disabled select carries the kit's own paint and no fade**, also in Chromium, which fades
  a disabled select by default.
- **A dropdown trigger uses the live control edge while it is live.** It uses
  `--control-edge`, as `.ui-btn` does. When it is off, it uses `--disabled-border`,
  `--disabled-ink`, and `cursor: not-allowed`. Hover does not take the accent from an
  off trigger. A native disabled trigger also leaves the tab order and does not open.

## The inverse surface

**One bar can take the other theme.** The `--inverse-*` tokens are the other theme's ground and
inks: a near-black bar on a light page, and a white bar on a dark page. Use them only for one bar
that must stand out from the page.

| Token | Light page | Dark page | The other theme's |
|-------|------------|-----------|-------------------|
| `--inverse-bg` | `#0e0d14` | `#ffffff` | `--bg` |
| `--inverse-text` | `#e9e7f0` | `#1a1e27` | `--text` |
| `--inverse-strong` | `#ffffff` | `#0c0e13` | `--strong` |
| `--inverse-muted` | `#a29db6` | `#5c6270` | `--muted` |
| `--inverse-edge` | `#a29db6` | `#5c6270` | `--muted`, as an edge |
| `--inverse-hover` | `#2d293c` | `#eef0f5` | `--surface-3` |
| `--inverse-frame` | none | `--inverse-edge` | The bar's outer line |
| `--inverse-accent` | The accent's dark value | The accent's light value | `--accent` |

**The accent stays the page's family.** Each accent sets `--inverse-accent` to its own value in
the other theme, so an accent mark on a bar on an Ocean page stays Ocean.

**A list opened from the bar keeps the page theme.** Set an inverse ink on the part that shows
it, never on the bar itself, so a panel inside the bar does not inherit it.

**Each pair keeps its floor in all eight theme and accent cells.** Text, strong and muted ink
measure at least 4.5:1 on `--inverse-bg` and on `--inverse-hover`. The edge and the accent measure
at least 3:1 on `--inverse-bg`. A light page bar casts the floating drop and draws no frame. A dark
page bar draws the frame, and the drop does not show on the dark page.

## Scroll bars

**Every scroll area shows one scroll bar: a thin, rounded, neutral thumb on a clear track.** The
thumb is `--muted`, the bar is `--space-2` (8px) wide and the ends are `--radius-pill`. It is the
same rule in both themes, and it adds no token. The page itself keeps its themed bar, and it reserves
the scrollbar room at all times, so the page does not move sideways when a scrollbar comes. On a phone, at
560px and below, a table frame, a table card and a card board show no bar, because they scroll
under a finger. Wider, on a screen that hovers, a table frame and a table card hide the thumb while
they are idle and show it under the pointer and while focus is inside. The bar keeps its width, so
no column moves, and the thumb shows at once, with no motion. Forced colours keep the browser's bar.
A browser that cannot style the bar parts shows its own thin bar in the same colours. A native select menu belongs to the browser.

## Elevation

**A surface casts a shadow only to show that it is higher.** A level keeps its step on a
ladder of lightness in both themes. **A card names its level, and each level has its own use.**

| Card level | Light line | Light shadow | Dark line | Dark shadow | Use it for |
| --- | --- | --- | --- | --- | --- |
| soft | `--border`, one line | none | `--border-strong` | none | A block of an overview that stands beside other blocks. |
| raised | `--level-line`, one line | `--elev-rest` | `--border-strong` | none | The head of a detail page above its list, or the one prompt of a page. |
| flat | none | none | none | none | Content that is the page itself, such as the groups of a settings page. |

A soft card and a raised card have the same fill, inset, corner and line width. So no box
changes place or size when the theme changes, or when a card changes between the two levels.
Dark casts no shadow, so a raised card draws a stronger line there. A flat card is not a level:
it draws no fill, line or shadow in either theme, and it has no inset.

**A clickable card casts `--elev-hover` while the pointer is on it.** The shadow comes at once
and the card does not move. It is the one shadow that shows a state and not a level. Dark has
little room for a shadow, so its token adds a faint top edge, and the hover reads as a lighter
rim above a deeper shadow. A touch screen shows no hover. Forced colours draw a `Highlight`
outline, because they drop shadows. A flat card has no box and shows none.

A card that names no level keeps its box from before the levels: `--card-edge`, which is
`--level-line` in light and `--border` in dark, and `--elev-rest`. Name a level on each new card.

**Each level above the card draws a line. Light adds a shadow. Dark draws the line only.** In
light, the line is `--level-line`, half way between `--border` and `--border-strong`. A floating
surface in dark draws the outer line and an inner line, and it keeps `--elev-drop`.

| Level | Light line | Light shadow | Dark line | Dark shadow |
| --- | --- | --- | --- | --- |
| page | none | none | none | none |
| card | `--level-line`, one line | `--elev-rest` | `--border` | none |
| rail | `--level-line`, right side | `--elev-rail` | `--border` | none |
| menu, popover, drawer, toast | `--level-line`, one line | `--elev-drop` | `--border-strong` outside, `--border` inside | `--elev-drop` |
| modal | `--level-line`, one line | `--elev-drop` | none, the deep scrim separates it | `--elev-drop` |

Each level reads its line from one token in both themes: `--card-edge`, `--card-edge-soft`,
`--card-edge-raised`, `--rail-edge`, `--float-edge`, `--float-edge-inner` and `--modal-edge`.
Re-point the token to change the line of a level. The modal draws `--modal-edge` as an inset
line.

**A line inside a surface is not a level.** It is `--border` in both themes. Examples include
the line between two sections of a card, a card's header line, a flat group's title line, a
table's row rules, the rail's head band and the topbar's bottom rule. The rows of a card take a
line or space, as the card states. A field is not a level either because its edge says "type
here". A scroll shade is not a level. A table shades the edge where columns scroll under its
frame or its pinned column, in both themes. A step of lightness on its own has a contrast of
about 1.1, so a level never has only its step.

The ladder, from bottom to top:

| Token | The step | Dark | Light |
| --- | --- | --- | --- |
| `--bg` | the page | `#0e0d14` | `#ffffff` |
| `--surface-2` | non-text sunken marks and tracks | `#161520` | `#e9ecf3` |
| `--surface` | a card | `#211e2d` | `#ffffff` |
| `--bg-elevated` | floating — a menu, a panel, the drawer, a modal, a toast | `#2a2639` | `#ffffff` |
| `--surface-3` | non-text quiet fills | `#2d293c` | `#eef0f5` |
| `--float-row-fill` | a hovered row in a dropdown panel | `#221f2e` | `#f4f4f4` |
| `--selected-fill` | the current or selected entry of a list or menu | `#2d293c` | `#eef0f5` |
| `--selected-fill` in a floating panel | the same entry in a dropdown panel, the account menu, the version menu, the command palette or the phone menu | `#161520` | `#e9ecf3` |
| `--selected-ink` | the ink of that entry | `#ffffff` | `#0c0e13` |
| `--row-selected-tint` | the share of `--accent` in a checked table row, mixed on the table ground: `color-mix(in srgb, var(--accent) var(--row-selected-tint), var(--table-bg))` | `6%`: `#2a233a` on a card, `#181322` on the page | `6%`: `#f6f2fc` |
| `--heat-1` | the lowest tint of a high month in a table of amounts by month: `color-mix(in srgb, var(--chart-accent-soft) 16%, transparent)` | `16%`: `#223441` on a card, `#12262c` on the page | `16%`: `#d7efef` |
| `--heat-2` | the middle tint of a high month in a table of amounts by month: `color-mix(in srgb, var(--chart-accent-soft) 30%, transparent)` | `30%`: `#224752` on a card, `#153b41` on the page | `30%`: `#b4e0e1` |
| `--heat-3` | the highest tint of a high month in a table of amounts by month: `color-mix(in srgb, var(--chart-accent-soft) 46%, transparent)` | `46%`: `#235d66` on a card, `#195459` on the page | `46%`: `#8cd0d1` |

`--ui-document-ground` names the bare backdrop behind a document sheet, and aliases
`--surface-2` in both themes. Use the class `.ui-document-ground` to paint it, so a page reads
its own ground rather than re-declaring the token. #850

**The auth ground sits outside the ladder.** `--ui-auth-ground` is the gradient behind a
sign-in or consent page, and the auth card floats over it. The default split sign-in ground C
measures 1.60:1 to 1.51:1 in light and 1.08:1 to 1.04:1 in dark against the card, below the
3:1 floor, and the owner chose C with those figures.

**Text sits on the page, card or floating panel surface, never on a grey inset.** In both
themes, fields, code blocks, navigation labels and choice tiles use those reading
surfaces. `--surface-2` and `--surface-3` are for non-text fills and tracks. A status chip
is the named exception. It uses a soft fill, and neutral chip tones use
`--chip-neutral-fill`, which stays visible on a card and on a floating panel in both themes.
A code block in the light theme is the other exception: it keeps the quiet `--surface-3`
fill, because a reader never writes in one. Its ink clears 4.5:1 on that fill, with the
lowest value 5.22:1.

**A selected item is the one exception.** Selection is marked by a background highlight. An
enabled chosen tile takes `--selected-fill` with `--selected-ink` and drops its edge. A chosen
checkbox or radio block takes the same pair, keeps its resting `--control-edge` and lets its mark
say the state (#860). A chosen tile also sets its label in the semibold weight, and shows no check. The fill is 1.14:1 light
and 1.38:1 dark against the page, so the semibold label and the missing edge carry the state. The label reads 16.93:1 light and
14.06:1 dark. The neutral form is the default, so a view switch, a filter and a setting all stay off
the page's accent button. Only a product that asks for the accent form takes the primary button's
pair, `--accent-strong` with `--accent-contrast` ink, and a 1px `--accent` edge. A disabled chosen
tile and an underline tab take no edge. A disabled chosen tile keeps `--surface-3` and the disabled
ink.

**A checked table row takes the accent tint.** A checked row of every table look, and a checked
target row, takes 6% of `--accent` on its table ground, `--row-selected-tint`, with `--selected-ink`.
A current row keeps the grey `--selected-fill`, also when it is checked. Each text ink reads 5.46:1 or
more on the tint under every accent (#1208).

**A high month takes a chart tint.** In a table of amounts by month, your app decides which months
are high for their row, and which step each one takes. Paint the step on the cell with
`box-shadow: inset 0 0 0 100vmax var(--heat-1)`, or with `--heat-2` or `--heat-3`. The tint then stays
above the row hover fill in every table look. Do not paint it as a background, because the row hover
sets the background of the cell. The amount keeps `--text`, which reads 5.52:1 or more on each step,
also on a hovered row. A selected cell takes `--selected-fill` with `--selected-ink` and no step. Leave
the step off each cell of a checked or current row too. Forced colours drop the tint, and the amount
stays (#1278).

**A checkbox or radio mark is quiet ink.** A box or a circle has a 1px `--muted` edge, 6.11:1 light
and 6.24:1 dark on a card. A checked box keeps the field fill, and its edge and its mark take
`--strong`. The mark reads 19.30:1 light and 16.30:1 dark on that fill. The one exception is the
enabled box of a table row. When it is checked or partial, it takes the fill `--accent-strong`, the
edge `--accent` and the mark `--accent-contrast`. The mark reads 6.47:1 light and 5.70:1 dark on the
fill, and the edge reads 4.77:1 or more on a selected row (#1208).

**An off switch takes a 1px inner `--muted` edge in dark.** The quiet `--surface-3` fill is a
near-match for the dark surfaces a switch stands on, so the edge draws the control's boundary
and reads 5.38:1 or more on the page, a card, a dialog and a menu, against the 3:1 non-text floor.
In light the off edge is transparent, and the light look does not change. The on state keeps the
plain accent fill in both themes.

**A new item takes an 8px accent dot after its word.** The dot reads 7.34:1 light and 5.53:1 dark.
It marks news, not selection. When the reader opens the item, the dot goes and its room stays.

**What floats depends on the surface's job, not on its rung.** A floating surface has the
whole purpose of being temporarily above something else. It writes both devices as one
`box-shadow` list. The inset line comes first, followed by the drops. Each rung has one token
per theme: `--elev-rest` under a card, `--elev-rail` beside the rail, `--elev-drop` under a
floating surface, and `--elev-edge` to re-point the inner line:

```css
box-shadow: inset 0 0 0 1px var(--elev-edge, var(--float-edge-inner)), var(--elev-drop);
```

**The focus ring does not touch that list.** The band is an `outline`, so a focused panel keeps
the edge and the drop it rests on without restating them.

Inside a floating panel, rows keep a reading surface. In a dropdown panel, a hovered row takes one
quiet ground, `--float-row-fill`, and draws no outline. In light it is a neutral grey. In dark it
is one step darker than the panel, so a muted badge and an accent link on the row keep 4.5:1. It
is 1.10:1 on the panel in both themes. The chosen row paints no fill: a check at the row's end, in
the row's selected ink and never the accent, is the whole mark, so the choice is never colour
alone. Under the pointer the chosen row takes the hover ground as any row does. The row Enter would
pick takes the shared selected pair, `--selected-fill` and `--selected-ink`. The panel re-declares
the fill as `--surface-2`, 1.18:1 in light and 1.23:1 in dark, so it clears the 1.1:1 floor of a
selected fill. The text, the status word and the description keep 4.5:1 on the panel, on the hover
ground and on the fill. A focused row takes no ground of its own, and the focus ring marks it. Fields use the same field tokens as
elsewhere. A chip uses `--chip-neutral-fill` rather than the card surface. The floating panel is
itself lighter than a card in dark, so the card surface is the darker step there.

**A current or selected entry of a list or menu takes one style:** `--selected-ink` on
`--selected-fill`, with no accent and no edge. This covers the sidebar row, the account window
section, the TopBar account menu's current page, the command palette's active row, a dropdown's
search cursor row, the TopBar version menu's chosen row and the chosen ThemeChoice card. A
dropdown's chosen row takes `--selected-ink` and no fill, because its check marks it. Each glyph in the row takes the row's ink at full opacity: a leading icon, a trailing
external-link or submenu sign, a group's caret and the dot of a folded row that has no icon. Two
marks keep their own ink: a sidebar status sign keeps its status ink and
an avatar keeps its own disc. A text part with its own meaning keeps its own ink: a description, a
current value, a shortcut key, and a badge or a count. A dropdown's chosen row is the exception:
its status word and description join the label's selected ink. A disabled or destructive row keeps its
state ink. A hovered row takes half of the fill, and
the focus ring still marks focus. The fill is `--surface-3`, 1.16:1 on the dark card and 1.14:1 on
white. A floating panel re-declares it as `--surface-2`, because `--surface-3` is 1.04:1 on the
dark `--bg-elevated`. That is 1.23:1 in dark and 1.18:1 in light. A modal and a drawer panel are
floating panels, so a hovered check row there shows half of that: 1.12:1 in dark and 1.09:1 in light. Use the two tokens for a list of
your own, and set no colour value of your own on it. A segmented control, the TopBar view switch,
a wizard step, a pager page, a date picker day and a tab keep their own marks.

`--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-seg` and `--shadow-card` are still
published. All five are the transparent shadow `0 0 #0000` in both themes. They are
transparent rather than `none`, because `none` would invalidate any list in which it
appears. A zero-offset layer in a signal's own colour is a **glow**. `--glow-*` and `--sheen`
have that shape. `--ring` does not: it is an `outline` value, so no box-shadow answers focus.

**An inline code chip paints the reading surface that its container is not on.** The container
states which surface that is in `--code-bg`, and the chip reads that value. The chip never
declares it:

| The ground | What it hands a chip | Token |
| --- | --- | --- |
| the page | the card in dark, a quiet fill in light | `--code-bg: var(--code-chip-page)` on `:root` |
| a painted container | the page in dark, a quiet fill in light | `--code-bg: var(--code-chip-surface)` |
| a card on the page | the page in dark, a quiet fill in light | `--code-bg: var(--code-chip-surface)` |
| a table | the card in dark, the page in light | `--table-code-bg`, the pair of `--table-bg` |
| a tinted card or snippet | the card it is a variant of | `--code-bg: var(--surface)` |
| a translucent wash over any of them | the page in dark, the card in light | `--wash-code-bg` |

If you paint your own reading surface, give `--code-bg` the other surface. A table sets
`--table-bg` and `--table-code-bg` together. A wash that takes caller markup sets
`--code-bg: var(--wash-code-bg)`. The chip keeps at least 1.065 against every ground the kit
draws, in both themes.

**A tinted card stays above the page.** `.ui-card--accent` and `.ui-card--live` mix their
colour into `--surface` through `--card-tint`. Dark can spend 9%. Light can spend 5%. The
tint takes the place of the plain card's fill, and the tinted card keeps its box in both themes.

**The ladder is capped by ink.** `--muted` carries state and placeholder information. It
clears AA on every step that the ladder raises. It is re-picked against the top of the
ladder, rather than against the page.

## The focus ring

One indicator: a 2px solid band in the accent, drawn as a real `outline`, with 2px between it and the
control. There is no halo. The offset is left **unpainted**, so what shows in that 2px is
whatever surface the control is already standing on.

A link that breaks across two lines draws one band per line, because an `outline` follows each
line box it covers. This is the same thing the browser's own outline already did, so a link
gets no new limit by taking the kit's band instead.

A text link, and words that open a hover readout, get a 6px corner and 4px of room at each side
inside the band. Focus moves no word, because the margin gives that room back.
A short link button, such as Edit, keeps the pill band of a button with 8px of room at each side
of its text. Focus moves no word. The band reaches 4px past that room, so a row of controls with a
gap under 12px sets a smaller room in `--link-room`: 4px in a filter bar and a toolbar, and none in a
table action cell or a card header with more than one tool. Set it on a row of your own the same way.

```css
--ring-width: 2px;
--ring-color: var(--accent);
--ring-gap-width: 2px;
--ring: var(--ring-width) solid var(--ring-color);
--ring-offset: var(--ring-gap-width);
--ring-field-offset: -1px;
--ring-scroll: var(--ring);
--ring-scroll-offset: calc(-1 * var(--ring-width));
```

A consumer takes the band and the offset that places it. Take one without the other and the band
is drawn flush against the control, closing the gap it is read across:

```css
.my-control:focus-visible { outline: var(--ring); outline-offset: var(--ring-offset); }
```

Tune it at `--ring-width`, `--ring-color` and `--ring-gap-width`. The four values built from them
are declared once each, at `:root`, and **no surface recomposes any of them**: a direct `--ring`
override reaches every control. There is no gap colour to hand down. Only one box that takes the
other theme's palette computes `--ring-color` and `--ring` again, in the ink of its own ground,
because the accent of the page does not reach 3:1 there: the document sheet
(`.ui-card__page`) in `--text` (`src/tokens/tokens.css`).

**`--ring-scroll` is the indicator a box takes when its own edges are a surface's edges.** It uses
the same 2px band, and draws it flush inside the edge of the box, with no gap. A scroll region inside a surface is one such
box. A link filling a table cell is another, and so is a line of text inside a cell that clips.
A navigation rail row takes it too, because the rows stand 2px apart and an outward band covers
the next row. You need both values, or the band appears outside the box.

**Every focusable control the kit ships draws the band**, including a roving row the keyboard
reaches with an arrow key rather than Tab. None falls back to the browser's own outline, which
is black in both themes. **Every link draws it too,
including one of your own with no class on it.** The ring is claimed for the `a` element, so a
link in running text, a router link and a plain `<a>` used as an action all answer the keyboard
with the band and take nothing to opt into. A component that rings its own anchor — a table
cell's link or the footer's — is the more specific rule and keeps the shape and the
corner it already drew. **A control of your own wears `.ui-focusable`**, the kit's opt-in class,
for a focusable that is neither a link nor a kit control — a `div` or `span` you gave a
`tabindex`. **A heading with `tabindex="-1"` draws the band with no class**, so the title that a
script focuses after a step change shows the kit ring.

**A focused control draws the band and nothing beside it.** A boxed field keeps its border during
visible focus, in the ink of its state, and the band lies on that border: `outline-offset: -1px`,
which is `--ring-field-offset`. The band covers the border and 1px outside it, so the focused edge
is one 2px line in the accent. This covers the text field, text area, select, search field, date
picker trigger, the trigger of a select Dropdown, Dropdown search field and filter chip. An invalid
field takes `outline-offset: 0`, so its pink border stays inside the band. Every other control
keeps the 2px clear gap. A menu Dropdown's trigger, such as a row's actions button,
is a button and keeps the gap. If a hover rule would outrank focus, it stands aside with `:not(:focus-visible)`.
A drop zone still recolours its dashed edge while a file is over it. That edge marks the drop
target, not focus.

**An outline means focus; selection is a background highlight.** A selected, current or active
item is marked by its fill, its ink and its weight, never by an edge drawn around it — an edge on
a selected row is the band's own shape one pixel further in. One mark is a deliberate exception
and says so beside its rule: the date picker's current period keeps its accent hairline at rest,
which stands aside while the cell holds focus.

Controls use native `:focus-visible`, including inputs and invalid fields. An invalid field keeps
its error message and its pink border inside the band. **In forced colours a boxed field takes
`outline-offset: 0`**, because the system gives the border and the band one colour. For the same
reason `--ring-scroll` lies 1px further in, so a box with its own border shows the full 2px band
inside that border. Both offsets change at `:root` (`src/tokens/tokens.css`). The band is a real
outline, which is what the system repaints, so no consumer carries a transparent stand-in outline.
The ring uses no layout space, so an ancestor's overflow boundary can clip its 4px footprint.

**Migrating from the box-shadow ring.** `--ring` was a `box-shadow` value and is an `outline`
value. A sheet that writes `box-shadow: var(--ring)` draws nothing — the declaration is invalid —
and has to write the pair above instead. `--ring-gap` is gone with the painted gap it coloured; if
you set it on a painted container of your own, or recomposed `--ring` there, delete both.
`--ring-width`, `--ring-color` and `--ring-gap-width` are unchanged.

## A field is 16px on a touch screen

iOS Safari zooms the page into a focused field when its text is smaller than 16px. It does not
zoom back out.

- **One net, over elements rather than classes.** On a touch screen, every `input`, `select`
  and `textarea` is 16px, your own fields too. Both published stylesheets hold the net. Controls
  with nothing to type into keep their size, because they do not zoom. The net uses
  `!important`.
- **The size is real, never a scaled 16px.** The zoom uses the computed font size. A 16px field
  that is made smaller with a `transform` still zooms.
- **`font-size` and not the viewport.** `user-scalable=no` also stops the zoom. It removes
  pinch-zoom for every reader of the page, which fails WCAG 1.4.4.
- **It is a flat size rather than a floor**, so a host field *designed above 16px* — a 20px
  hero search — becomes smaller on a touch screen. Use your own `!important` rule, with higher
  specificity than the net, instead of repeating it:

```css
/* more specific than the net's bare element, so it wins whichever sheet loads first */
.hero-search input { font-size: 20px !important; }
```

A bare `input { font-size: 20px !important; }` has the same specificity as the net. It works
only while your stylesheet loads after the kit's.

**A small field keeps its size on a touch screen.** With a mouse, `SearchField size="sm"` is
32px high with `--text-sm`. On a touch screen it stays 32px high with 16px text, and the tap
layer reaches the floor around it. The small filter bar, dropdown and toolbar button stand the
same height, because each reads `--control-height-sm`: 32px. On a touch screen the small size
never takes a field under 16px text, and its layer never under 44px.

## A tap reaches the floor on a touch screen

A finger covers more area than a cursor. To a coarse pointer, the kit's own small controls
measure under 44px on at least one axis. **Two floors:** `--tap-min` is 44, the target the
sheet aims for, and `--tap-aa` is 24, WCAG 2.5.8, which the kit keeps at every width.

**The extra size goes outside the drawn shape**. The kit adds a transparent, centred layer for
each small-control family. **The control keeps the size it draws.** A layer never crosses a
neighbour's drawn edge. `--tap-clear-x` and `--tap-clear-y` define the clear space to the
nearest neighbour on each axis. A layer uses **half** of that space on each side and then
stops. The container declares the clamp because it is the only part that knows its own gap.
**Both default to zero**, so declare the clearance when you build a row of small controls.
Otherwise, their targets stay at the size they draw.

**Where the kit packs tighter than a zone needs, the gap opens** to `--tap-gap`, which is 20.
**The controls do not change size**. Only the space between them changes. A row opens down
unless it cannot overflow. Only a row whose marks are each a fixed square, a drawer header,
or a dense table's action cell opens across. Some families get no layer. The Accessibility
minimums page names all of them. Rows that share an edge have no space outside a row for a
layer. A field's layer sits on the wrapper around its input or select, because neither
generates a pseudo-element of its own.
A back link draws 32 high, and its layer reaches 6 above and 6 below it to make 44.
A filter chip draws 36 high and has no remove mark. Its trigger's layer reaches 4 past the chip
on each side to make 44.
The selection bar's Clear draws 32 high. Its layer reaches 6 above and 6 below it to make 44.
A wordless button that is a direct child of a toolbar draws 36 or 40 wide. Its layer reaches
into half of the toolbar's 10px gap on each side to make 44, and the gap does not open
(src/styles/tap-zone.css:221 `--tap-clear-x: 10px`). To give a lone small, default or
large button the floor, put it in a toolbar. An extra-small wordless button draws 24 wide, so its layer stays under 44.
Where a phone user taps it, use `size="sm"` or larger.
A drawer title that its ellipsis cuts is a target too. Its layer reaches up and down to make 44.
The title clips its own text, so the layer measures against the readout trigger around it.
A cut name or email in the account window is a target too. The two lines share an edge, so each
layer grows only away from the other line, and it stops at 24, not 44.
A chart's trend draws 19 high. On a touch phone its row is at least 32 high, with or without
a range menu, so its layer reaches 44 and stops at the figure above it.
A stat band's change with a tooltip has no layer. On a touch phone it is a 44 by 44 target
in the layout, so its figure is taller there.

The whole system applies to a coarse pointer, because a coarse pointer has no hover. The steps
of the `steps` pager keep the floor on every touch screen: the steps stand 12px apart, and each
layer reaches 6px past its 32px step. With a mouse the steps stand 4px apart at every width. A
field action, such as the eye or the clear cross, also keeps the floor on every touch screen. It
draws a 32px disc, and its layer reaches 6px past the disc to make 44. On a 32px or a 36px field
the layer reaches 6px or 4px past the field's edge. `--tap-min` is a token, and you can move it.

**A row that already has the room opens nothing.** The shell's band stays a 52px row, and its
controls reach 44px targets in the room that the band already has.

On a phone, the product topbar uses two rows with a 44px minimum height per row.
Brand, theme and account occupy the first row. The view and version switches occupy the
second row. Both rows use the same 12px side inset, with an 8px gap between rows. The theme switch
and the account end at that inset whatever the version label's width. A band with one row
stays 52px, as on a wide screen.
The theme switch stays 34px square and keeps its 44px target.

Both containers declare `--space-3` of clearance. Half of 12px gives each side 6px,
but the theme switch's layer stops at the 44px floor, 5px from its drawn edge.
The account button draws 32px with a 1px border, so it declares 2px more clearance, and its
layer reaches 6px past its edge to make 44. On a touch phone the gap before the account opens
from 8px to 12px, so the two layers do not meet. With a mouse the topbar keeps its single 52px row
and 14px gaps, and the transparent tap layer does not apply.

## Icons and glyphs

**A stroked glyph earns the graphic bar from its width.** A reader sees
`stroke-width × box ÷ viewBox`. So, when the same stroke is stated once and reused at a
second box, the result is two different marks. At or above **1.5 CSS px**, a mark is a graphic
and uses the 3:1 bar. Below that, it looks like a text stem and uses the 4.5:1 text bar instead.

**Every stroked glyph in the kit clears 1.5 CSS px.** The rule that sets a glyph's box also sets
its stroke. The two values stay together. There is **no second bar for a control's glyph**. A
glyph inside a button is not exempt because it is small.

**A brand mark is filled, not stroked.** The Brand group draws each vendor's own filled mark in
one colour. A filled mark has no stroke, so the 1.5 CSS px stroke floor does not apply to it; its
fill reads at the graphic bar in both themes. A brand mark draws in the body text ink (`--text`)
by default, not the accent; a consumer's own rule can re-colour it.

**A select draws one chevron on its right edge in every theme and state.** The glyph is a
background image. Its settings use three longhands: `background-image`, `-repeat` and
`-position`. Any `background` shorthand applied to the same element resets all three. A rule
that repaints this element sets `background-color`, not `background`. Controls that paint only
a colour keep the shorthand.

`iconOnlyAllowed` and `iconMeanings` publish the two icon rules as data. They state which
glyphs may appear without a word and what each glyph means. In or beside a field, `eye` shows its
value, `eyeOff` hides it, `x` clears it and `copy` copies it. Beside a field in a list of rows, `x` removes that row. `eye`, `eyeOff` and `x` use the
Lucide paths. A wordless Board view switch uses `kanban`, three columns in a frame, and its name
opens with Board. `grid` no longer stands without a word, because readers take it for a gallery.

**A status glyph is circled.** A circled glyph reports a state. A bare glyph names an action.
`Toast` and `Callout` use the circled status glyphs for success, danger and warning:
`circleCheck`, `circleX` and `circleAlert`. Info and neutral callouts use `info`. An explicit
`icon` still wins. A neutral toast still uses `bolt`, because it reports an event without a
verdict.
