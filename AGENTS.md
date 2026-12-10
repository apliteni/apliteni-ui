# Agent rules

Human setup is described in [README.md](README.md#contribute). Before changing
components, read [foundations](docs/foundations.md), [components](docs/components.md)
and the [guidelines](guidelines/overview.md).

## Design review

A design review of this repository takes its system from this file. The declared system is the kit.
It has four parts. These are [foundations](docs/foundations.md), [components](docs/components.md),
the [guidelines](guidelines/overview.md) and the token files that the package exports as `./tokens`,
`./accents` and `./brand`. Resolve a token to its real value in those files.

A showcase or a component story may place kit parts with layout glue. Its own CSS for paint, type or
motion, a re-declared token, or a restyled kit class is a violation of the declared system. Report
it as a defect with the file and the declaration. Name the result of `stories/story-css.test.js` and
of `react/src/story-css.test.ts`. A glue entry in a gate's allow-list stands only with its reason.
A foundations page and a guideline page are not showcases. Their specimens may paint, because
`stories/story-css.test.js` leaves them out of the gate on purpose (#601).
[Changes](#changes) holds the rule itself.

## Data handling

This repository is public, so use fabricated demo data. Never include real customer or financial
data, personal contact details, credentials, or internal infrastructure identifiers in files,
issues, PRs, or evidence.

Run security checks on the branch's commits before pushing: removing a secret later does not
remove it from the history. Create scanner fixtures in temporary folders and remove them.
If you change security checkers, workflows, or pre-commit configuration, flag it in the PR so a
reviewer checks the protection itself.

## Verification

Before handoff, run `npm test` with `jq` installed, `npm test -w react`, `npm run
build-storybook`, and `node site/build.mjs`. Stage new files first so git-based tests can find
them, and add new test directories to both the guard and the glob in `npm test`.
`npm test` needs `react/dist`. `npm ci` builds it through the root `prepare` script. If your
checkout was installed without that script, run `npm run build` first. Otherwise
`scripts/packaging.test.js` and `site/segmented.test.js` fail at stories/lib/react-markup.js:54
`react/dist is not built`.

While you work, run `node --test <file>` for the files you changed. Run both suites once
for the pull request, on a Linux host where you have one. Their budgets on an 8-core Linux
host: `npm test` 3m20s, `npm test -w react` 1m40s. Measured at 3m02s and 1m30s. The budget
is a ceiling with room for a busier machine, not the best time anyone has seen; a run
outside it means the machine was loaded or the suite grew.

Each suite run ends with its ten slowest tests and files, and anything over budget: 5
seconds a test, 10 for a browser test, 60 for one file. That report never fails a run.
Keep a suite inside its budget by making its slowest tests faster. Do not serialise the
machine's test runs behind a lock.

The contrast walk is dealt to half the machine's cores. Set `CONTRAST_SHARDS=1` to walk in
one thread when you need the stack of a story that threw, and run
`CONTRAST_SHARD_PARITY=1 node --test stories/lib/contrast.test.js` when you change how it
is dealt.

Before handing over a guideline change run `npm run check:words`, which is not in CI and
fails a `guidelines/*.md` page that is over its word budget or has grown past its
recorded figure. Nothing in CI runs that command, so when you change what it counts also
run its CLI half and report the result in the PR:
`WORD_BUDGET_CLI=1 node --test scripts/word-budget.test.js`

New gates must discover their subjects, fail when cases are not measured, check coverage
counts, and prove rejection with a failing mutation. Share calculations across
workspaces, but keep their coverage checks separate. Read the source unless you are
testing the built package. State each test's limits beside it and keep those statements
current.

Review changed contrast measurements by hand. Never regenerate accepted-failure ledgers
automatically, and explain the cause and limitation of each accepted failure.

## Check accents locally

Before opening a PR that changes colours, tokens or theme/accent CSS, run:
`node --test stories/accent-contrast.test.js`
Report the result in the PR. It measures the accent tokens in all eight theme and accent cells.
The vanilla accent matrix went with the vanilla factories in #724, so no gate walks every story
under every accent. The contrast walk in `react/src/contrast-walk.tsx` uses the default accent.
Say in the PR which accent each changed colour was measured under.
`react/src/Chart.contrast.test.tsx` measures the chart tones under every accent.

## Check the phone tap floor locally

Before opening a PR that changes a control's size, a container's gap, or
`src/styles/tap-zone.css`, measure the tap zones in a real browser. First run
`npm run build-storybook` and `npm run build -w react`. The gate reads the stories from
`storybook-static`: stories/lib/tap-zone.js:47 `iframe.html is not built`. It renders
fixtures from `react/dist`: stories/lib/react-markup.js:85 `throw new Error(stale)`, with the
message "react/dist is not built". Set `UI_PLAYWRIGHT` to
the `index.mjs` file of a Playwright package, then run:
`UI_PLAYWRIGHT=…/playwright/index.mjs TAP_ZONES=1 node --test stories/tap-zone.test.js`
It also measures the steps pager at 820 with touch. Report the result in the PR. CI runs only this
gate's source half, so the measurement is yours.

## Check the press and the card hover locally

Before opening a PR that changes a control's `:active` rule, `--press-scale`, `--press-fill`,
`--elev-hover` or the hover rules of `.ui-card--interactive`, measure them in a real browser:
`PRESS=1 UI_PLAYWRIGHT=… node --test src/styles/press.test.js`
It measures a button, a field action and a link card in both themes, with a pointer, with touch,
under reduced motion and in forced colours. It reads the full computed shadow and the layout box.
Report the result in the PR. CI runs only the source half.

## Check the small control heights locally

Before opening a PR that changes `--control-height-sm`, a small size of a search field, filter
bar, dropdown or button, or a toolbar's height rules, measure the controls in a real browser.
Run `npm run build -w react` first, then:
`UI_PLAYWRIGHT=… CONTROL_HEIGHTS=1 node --test stories/control-height.test.js`
It measures them with a mouse and with touch, and the 44px tap floor at 390px.
Report the result in the PR. CI runs only the source half, in `react/src/SearchField.test.tsx`.

## Check the chart's point targets locally

Before opening a PR that changes a chart's point target, its plot height or
`src/styles/chart.css`, measure the targets in a real browser — a hit test is
something only an engine answers, and a rect's attributes certified a clipped
target once already:
`npm run build-storybook` (the root `package.json` script; the react workspace has none), then
`UI_PLAYWRIGHT=… CHART_TARGETS=1 node --test stories/chart-target.test.js`
Report the result in the PR. Playwright is not a dependency and CI runs only this
gate's source half.

## Check the chart fit locally

Before opening a PR that changes how a months chart or a bridge sizes its plot, or the
`--ui-chart-col` rules in `src/styles/chart.css`, open the charts in a real browser. Run
`npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js CHART_FIT=1 node --test stories/chart-fit.test.js`
Report the result in the PR. CI runs only the source half, in `react/src/Chart.test.tsx`.

## Check the chart highlight locally

Before opening a PR that changes how a chart marks its active mark, the hover step or the focus
ring rule in `src/styles/chart.css`, a `--chart-<tone>-hover` token, or the `is-active` parts that
React `<Chart>` draws, walk every chart kind in a real browser. Run `npm run build-storybook` first,
then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js CHART_HIGHLIGHT=1 node --test stories/chart-highlight.test.js`
It walks a hover, the keys, clicks and taps at 10 sizes and on 6 devices, in both themes. Report the result
in the PR. CI runs only the source half, in `react/src/Chart.highlight.test.tsx`.

## Check the dashboard card locally

Before opening a PR that changes a chart card with a period menu on the Charts or the Dashboards
and reports guideline, or `stories/guidelines/_chart-cards.tsx`, walk the period menus and switches
in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js DASHBOARD_CARD=1 node --test stories/dashboard-card.test.js`
It walks the keys, clicks and taps at 10 sizes and on 6 devices. Report the result in the PR.
CI runs only the source half, in `react/src/dashboard-cards.test.tsx`.

## Check the disabled field paint locally

Before opening a PR that changes a field's or a button's disabled paint, or
`src/styles/input.css`, run `npm test -w react -- field-ground` and measure the disabled paint
by hand in a real browser. Report both results in the PR. The browser half,
`stories/field-ground.test.js`, went with the vanilla galleries in #724, so no gate now reads
how Chromium fades a disabled select. `react/src/field-ground.test.tsx` reads the cascade in JSDOM.

## Check the link ink locally

Before opening a PR that changes the `a` rules or the `.ui-link--quiet` rules in
`src/styles/base.css`, walk the link states in a real browser. Run `npm run build-storybook`
first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js LINK_INK=1 node --test stories/link-ink-matrix.test.js`
It walks the rest, the hover, a tap, a press and the key at 10 sizes and on 6 devices, in both
themes. Report the result in the PR. CI runs only the source half, in `react/src/link-underline.test.tsx`.

## Check the field focus locally

Before opening a PR that changes a field's `:focus-visible` rule in `src/styles/input.css`,
`src/styles/dropdown.css` or `src/styles/filter-bar.css`, walk the
fields' Tab stops in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js FIELD_FOCUS=1 node --test stories/field-focus.test.js`
It walks every story of a field component at 1280 and 390, and must measure each field it marks.
It opens each search Dropdown. Report the result in the PR. CI runs only the
source half, in `src/styles/focus-ring.test.js`.

## Check the form select fit locally

Before opening a PR that changes the `.ui-field > .ui-select` width rule in `src/styles/input.css`, measure the
select in a real browser:
`SELECT_FIT=1 UI_PLAYWRIGHT=… node --test src/styles/select-fit.test.js`
Report the result in the PR. The source half runs in CI. Keep this check out of routine CI to save Actions
minutes.

## Check the fit card and the field dropdown locally

Before opening a PR that changes the `.ui-card--fit` rules in `src/styles/card.css`, or the
`.ui-field > .ui-dropdown` rules in `src/styles/dropdown.css`, measure them in a real browser:
`CARD_FIT=1 UI_PLAYWRIGHT=… node --test src/styles/card-fit.test.js`
`FIELD_TRIGGER=1 UI_PLAYWRIGHT=… node --test src/styles/field-trigger.test.js`
Report the result in the PR. The source halves run in CI.

## Check the ghost trigger's row edge locally

Before opening a PR that changes how a ghost dropdown trigger hangs in a toolbar, the title-row
tools or a card row in `src/styles/dropdown.css`, measure it in a real browser. Run
`npm run build -w react` first, then:
`GHOST_EDGE=1 UI_PLAYWRIGHT=… node --test src/styles/ghost-row-edge.test.js`
Report the result in the PR. CI runs only the source half.

## Check the card tools locally

Before opening a PR that changes a card's title row, `.ui-card__head--line` or the round + button
beside a group title, walk them in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_CHROME=… CARD_TOOLS=1 node --test stories/card-tools-matrix.test.js`
It walks the + button and Hide at 10 sizes and on 6 devices, in light and dark. The device list
needs a Playwright that knows the Galaxy Z Fold 7. Report the result in the PR. CI runs only the
source half, in `react/src/CardLayouts.test.tsx`.

## Check forced colours locally

Before opening a PR that changes a `@media (forced-colors: active)` rule of a dropdown, a table
scroll, a badge or an avatar, measure it in a real browser:
`FORCED_REGRESSION=1 UI_PLAYWRIGHT=… node --test stories/forced-colors-regression.test.js`
If the Playwright package has no browser of its own version, set `UI_CHROME` to a Chrome headless
shell. The gate passes it to the launch.
Report the result in the PR. CI skips this check because Playwright is not a dependency.

## Check the motion helpers' missing-element guard locally

Before opening a PR that changes `src/motion.js` or `src/motion.d.ts`, run the browser half:
`MOTION_GUARDS=1 UI_PLAYWRIGHT=… node --test stories/motion-missing-element.test.js`
Report the result in the PR. The source half runs in CI against a jsdom window; the engine a
consumer ships against is yours to measure, because Playwright is not a dependency.

## Check a panel's containment locally

Before opening a PR that changes `src/styles/dropdown.css`, the dropdown wiring's placement or
React `<Dropdown>`, measure the panels in a real browser:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js DROPDOWN_EDGES=1 node --test stories/dropdown-contain.test.js`
It needs `npm run build-storybook` first — React's fit is an effect, so it only exists
where React is running. It also walks the keys and clicks of a dropdown in a Modal and a
Drawer at 10 sizes and on 6 devices. Report the result in the PR. Keep this check out of routine CI to save
Actions minutes.

## Check the dropdown row width locally

Before opening a PR that changes the width or the inline margins of `.ui-dropdown__item` in
`src/styles/dropdown.css`, measure the rows in a real browser:
`TAG_PARITY=1 UI_PLAYWRIGHT=… node --test stories/dropdown-tag-parity.test.js`
It lays out a `<div>`, an `<a>` and a `<button>` row in a panel and in a search list. Report
the result in the PR. CI runs only the source half.

## Check the table selection column locally

Before opening a PR that changes the `.ui-table__selection` width rules in `src/styles/table.css`, measure
the column in a real browser — the source half reads declarations, not layout:
`SELECTION_WIDTH=1 UI_PLAYWRIGHT=… node --test src/styles/table-selection-width.test.js`
Report the result in the PR. CI runs only this gate's source half.

## Check the table's top alignment locally

Before opening a PR that changes a cell's `vertical-align` in `src/styles/table.css` or the
`.rx-sort` alignment in `react/src/DataTable.css`, measure the first lines in a real browser:
`TOP_ALIGN=1 UI_PLAYWRIGHT=… node --test src/styles/table-top-align.test.js`
Report the result in the PR. CI runs only the source half, in the table and DataTable tests.

## Check the title cell's width locally

Before opening a PR that changes the `.ui-table__title` width rules in `src/styles/table.css` or
how React `<DataTable>` writes a column's `width`, measure them in a real browser:
`TITLE_WIDTH=1 UI_PLAYWRIGHT=… node --test src/styles/table-title-width.test.js`
Report the result in the PR. CI runs only this gate's source half.

## Check the partial dash locally

Before opening a PR that changes the `:indeterminate::after` rule in `src/styles/input.css`, measure the dash
in a real browser:
`DASH_CENTRE=1 UI_PLAYWRIGHT=… node --test src/styles/check-partial.test.js`
Report the result in the PR. CI runs only this gate's source half.

## Check the phone table frame locally

Before opening a PR that changes `src/styles/table.css`'s `.ui-table-scroll` rules, measure the
phone frames in a real browser. The source half only checks that the frame paints no shade.
Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_CHROME=… UI_WEB_VITALS=…/web-vitals.iife.js EDGE_SHADE=1 node --test stories/table-edge-shade.test.js`
Without `UI_WEB_VITALS` the keyboard walk fails: stories/table-edge-shade.test.js:270
`point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js`
Report the result in the PR. CI runs only this gate's source half.

## Check the table card locally

Before opening a PR that changes the in-card rules of `src/styles/table.css`, a table card's corners
in `src/styles/card.css`, or the idle scroll bar rules in `src/styles/base.css`, walk the table cards
in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js TABLE_CARD=1 node --test stories/table-card.test.js`
It walks the keys, clicks and taps at 10 sizes and on 6 devices. It also finds every story with a
hover table in a card and measures its band, text edge and header rule at 1280 and 390. Report the
result in the PR. CI runs only the source halves, in `src/styles/card-bleed.test.js` and
`src/styles/scrollbar.test.js`.

## Check the code block's edge shade locally

Before opening a PR that changes `.ui-snippet` rules in `src/styles/code.css`, measure the block
in a real browser. The source half only reads the declarations. Run `npm run build-storybook`
first, then:
`UI_PLAYWRIGHT=… UI_CHROME=… SNIPPET_SHADE=1 node --test stories/snippet-shade.test.js`
Report the result in the PR. CI runs only this gate's source half.

## Documentation

Record a consumer guarantee in one of the two reader pages: a token or a floor in
[docs/foundations.md](docs/foundations.md), a component's promise in
[docs/components.md](docs/components.md), a rule for a screen in `guidelines/*.md`. Keep it short and
state it in words a consumer can act on, with no source-file references, no gate names and no
issue archaeology; a low-level guarantee belongs with the test that holds it. How a gate works
goes beside the gate, and why a number is what it is goes in the issue. See
[docs/README.md](docs/README.md#where-a-decision-gets-recorded).

[docs/contributing.md](docs/contributing.md) is the one page for a human working on the kit — the
tour of the parts and the commands. Keep it short, and put a rule that constrains your own work
here instead. A page under `docs/` or `guidelines/` never links to the deployed site. A page under `docs/` links the
file in the repository, or a Storybook path under it. A guideline page links no page, because Storybook
renders only `https` links and the guideline gates reject a source reference. It names the page and the
rule in plain words, for example "Earn a wordless button on the Button labels page".

## Annotations the gates read

A declaration a gate cannot judge on its own carries its reason beside it, in the shape the gate
parses. There is no unannotated exception.

- `/* muted-ink: glyph|state|placeholder|chrome — reason */` on every `color` or
  `-webkit-text-fill-color` that can reach muted or dim ink. The four classes are a closed list.
- `/* motion: still — why */` on a state rule that shows, hides or moves an element without
  moving; `/* motion: ambient — why */` or `/* motion: choreographed — why */` on an animation
  keeping its own number. There is no third kind.
- `/* rank: <name> */` inside the block that claims a type rank, with the longhands written out.
- `/* display: brand — why */` where a wordmark keeps the display face.

Every media query is at one of the three documented breakpoints. Where a spacing value sits
between two steps, say at the declaration what it is for.

## The guidelines collection

`guidelines/*.md` ships in the package and is the text Storybook renders, so a page is reading and
nothing else: a `#` title and its rules, with no introduction and no appendix.

- A rule is a short `##` title, a stable `<!-- rule: id -->` and a one-sentence `**Rule:**`, plus
  `**Why:**`, `**Do:**`, `**Don't:**`, `**Except:**` and `**Gap #123:**` where they earn their
  place. Each field stays on one source line.
- Guideline prose carries no file path, line number, test name, selector, token or function name.
  A measurement belongs in a reader page; a boundary belongs in `Except`. A citation points at a
  rule's heading, never at its id.
- A `Why` gives the reason the rule exists. It may not say the rule again in other words.
- Give every rule a rendered do-and-don't pair built from kit parts, and let the text say only
  what the picture cannot.
- A page is the reading surface, not a card and not the grey page ground.
- `references.json` and `accessibility-coverage.json` sit beside the gates that read them. Neither
  ships as guideline content, and no guideline imports either.
- Adding a page means updating the collection counts, the Overview and `storySort`.

## Storybook and the site

A story calls a factory and puts the returned string on the canvas; the decorator applies the
theme, the accent and `wireTopbar()`, so hand-wire none of the three. Check a new story id against
`storybook-static/index.json` rather than deriving it.

A changelog entry is the release text, written for someone using the kit. Use only the sections
Added, Changed, Removed and Fixed, and leave out empty ones. Write one short line for each change
that a user sees, saying what the user can now do or what works differently. Use plain words: no
file paths, no prop names, no internal ids, unless the user must use them. End each line with a
link to its pull request. Leave out README, CI and process changes. Add an Action line when the
user must act. Keep each line at 30 words or fewer.

A batch pull request puts its consumer text under "Changelog text" in its body. The batch release
pull request collects that text into one entry and bumps the version once. `site/changelog.mjs`
stays pure — no git and no filesystem; `site/build.mjs` owns the git calls. Keep deploy specifics
out of committed files.

## Check the band actions locally

Before opening a PR that changes the band actions' rules in `react/src/AppShell.css`, or the
band's title or search from 561px to 800px, measure the band in a real browser:
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… BAND_ACTIONS=1 node --test stories/band-actions.test.js`
Report the result in the PR. CI skips this check because Playwright is not a dependency.

## Check the sidebar edges locally

Before opening a PR that changes the open or folded sidebar's horizontal spacing, the phone menu's
rows or head, or the sidebar pair on the page guideline,
measure the edges in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… SIDEBAR_EDGES=1 node --test stories/sidebar-edges.test.js`
It measures every AppShell story at 1280 and 390 in both themes, and fails a case that it
does not measure. Report the result in the PR. CI runs only the source half, in `react/src/AppShell.test.tsx`.

## Check a sidebar row's status locally

Before opening a PR that changes a row's `status` in React `<SidebarNav>` or `<AppShell>`, the
`.ui-nav__sign` rules in `src/styles/nav.css` or `src/styles/layout.css`, or the `readoutFirst` tap of
React `<Tooltip>`, walk a group row's keys, clicks and taps in a real browser. Run
`npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js SIDEBAR_STATUS=1 node --test stories/sidebar-status.test.js`
It walks the open rail, the folded rail and the phone menu at 10 sizes and on 6 devices. Report the
result in the PR. CI runs only the source half, in `react/src/SidebarNav.test.tsx`.

## Check the account menu at the phone breakpoint locally

Before opening a PR that changes React `<AccountMenu>`, how it leaves with the sidebar, or the
folded sidebar's account button, cross the breakpoint in a real browser:
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js THEME_SUBMENU=1 node --test stories/theme-submenu-breakpoint.test.js`
It also walks the folded account button's hover, focus, Enter, click and Escape at 10 sizes and
on 6 devices. Report the result in the PR. CI skips this check because Playwright is not a dependency.

## Check the phone topbar rows locally

Before opening a PR that changes `src/styles/topbar.css`'s phone rules or the shell offset
`--ui-app-top`, measure the rows in a real browser:
`UI_PLAYWRIGHT=… TOPBAR_ROWS=1 node --test src/styles/topbar-rows.test.js`
Report the result in the PR. CI skips this check because Playwright is not a dependency.

## Check the reading bar rows locally

Before opening a PR that changes the reading bar's rows or the `--ui-app-top` rules in
`src/styles/topbar.css`, measure them in a real browser:
`UI_PLAYWRIGHT=… READING_ROWS=1 node --test src/styles/topbar-reading.test.js`
Report the result in the PR. CI skips this check because Playwright is not a dependency.

## Check the phone account window locally

Before opening a PR that changes the 560px rules of `react/src/AccountWindow.css` or React
`<AccountWindow>`, measure the window in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js ACCOUNT_PHONE=1 node --test stories/account-window-phone.test.js`
It also walks the keys and clicks of the window at 10 sizes and on 6 devices. Report the result
in the PR. CI runs only this gate's source half.

## Check the file drop row locally

Before opening a PR that changes `src/styles/file-drop.css` or React `<FileDrop>`, measure the rows
in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_CHROME=… ROW_HEIGHTS=1 node --test stories/row-height.test.js`
It also opens every file drop story as Storybook draws it. Report the result in the PR. CI runs
only this gate's source half.

## Check the filter chip width locally

Before opening a PR that changes `src/styles/filter-bar.css` or React `<FilterBar>`, walk a
filter bar's keys, clicks and reloads in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js CHIP_WIDTH=1 node --test stories/filter-chip-width.test.js`
Report the result in the PR. CI skips this check because Playwright and web-vitals are not dependencies.

## Check the three-column page locally

Before opening a PR that changes `react/src/ThreeColumnPage.css`, `react/src/Wizard.tsx` or React
`<ThreeColumnPage>`, walk the page's keys, clicks and columns in a real browser. Run
`npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js THREE_COLUMN=1 node --test stories/three-column.test.js`
Report the result in the PR. CI skips this check because Playwright and web-vitals are not dependencies.

## Check the split layout locally

Before opening a PR that changes `react/src/SplitLayout.css`, React `<SplitLayout>` or the
Document review showcase, walk the split's keys and clicks in a real browser. Run
`npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js SPLIT_LAYOUT=1 node --test stories/split-layout.test.js`
It walks the zoom, Try again and the step changes at 10 sizes and on 6 devices. Report the
result in the PR. CI runs only the source half, in `react/src/SplitLayout.test.tsx`.

## Check the drawer footer locally

Before opening a PR that changes the body or footer rules of `src/styles/drawer.css`, React
`<Drawer>` or the guideline `DrawerPicture` in `stories/_guideline.tsx`, walk the drawer's keys,
clicks and footer in a real browser. The same run walks Tab and End into each picture body that
scrolls on the Drawers guideline, and walks the keys of the header status stories. It also widens
the window while a cut title has the focus, and checks that the focus stays in the drawer. Run
`npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js DRAWER_FOOTER=1 node --test stories/drawer-footer.test.js`
Report the result in the PR. CI runs only the source half, in `react/src/Drawer.test.tsx`.

## Check the toast stack locally

Before opening a PR that changes `src/styles/callout.css`'s toast rules, `react/src/Toast.css` or
React `<Toast>`, walk an undo stack's keys and clicks in a real browser. The same run walks a page
with a bottom bar and checks that the stack stands 16px above the bar. It checks that five notices
stay inside the view at each size, and that the reach follows a resize of the view. Run
`npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js TOAST_STACK=1 node --test stories/toast-stack.test.js`
If the Playwright package has no browser of its own version, set `UI_CHROME` to a Chrome
headless shell. The gate passes it to the launch:
stories/toast-stack.test.js:166 `executablePath: process.env.UI_CHROME`
Report the result in the PR. CI runs only the source half, in `react/src/Toast.test.tsx`.

## Check the selection bar locally

Before opening a PR that changes `react/src/SelectionBar.css`, React `<SelectionBar>` or the
Selected rows showcase, walk the bar's keys and clicks in a real browser. Run
`npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js SELECTION_BAR=1 node --test stories/selection-bar.test.js`
Report the result in the PR. CI runs only the source half, in `react/src/SelectionBar.test.tsx`.

## Check the choices locally

Before opening a PR that changes `src/styles/segmented.css`, the checkbox, radio or block rules
of `src/styles/input.css`, the new-item dot, React `<Segmented>`, `<CheckList>` or `<Tabs>`, walk
the choices' keys, clicks and taps in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js CHOICES=1 node --test stories/choices.test.js`
It finds each kind of choice that a story draws, and fails a kind that no walk reaches. It walks
10 sizes and 6 devices. Report the result in the PR. CI runs only the source halves, in
`react/src/Segmented.test.tsx` and `src/styles/segmented.test.js`.

## Check the pagination steps locally

Before opening a PR that changes React `<Pagination>`'s steps or `src/styles/pagination.css`, walk
the steps' keys, clicks and taps in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js PAGER_STEPS=1 node --test stories/pagination-steps.test.js`
It walks 10 sizes and 6 devices. Report the result in the PR. CI runs only the source half, in
`react/src/Pagination.test.tsx`.

## Check the field actions locally

Before opening a PR that changes a field action in React `<TextField>`, `<SearchField>` or
`<QuerySearch>`, the `.ui-glyph-action` rules in `src/styles/input.css`, or the text before and
after a value in `react/src/Field.css`, walk the actions' keys, clicks and taps in a real browser.
Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js FIELD_ACTIONS=1 node --test stories/field-actions.test.js`
It finds each kind of field action that a story draws, and fails a kind that no walk reaches.
It measures the 8px gap between the value and the text before or after it.
It opens each Fields story with a row of fields at 390×844 with a 32px browser default font,
in both themes, and fails a page that scrolls sideways.
It walks 10 sizes and 6 devices. Report the result in the PR. CI runs only the source half, in
`react/src/Field.test.tsx`.

## Check the guideline specimens locally

Before opening a PR that changes the Drawers spaced rows, the File drop on-drag pair, the Going back
heads, the Account navigation pair, the Notifications bells or the Microcopy controls, walk them in a
real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js GUIDELINE_SPECIMENS=1 node --test stories/guideline-specimens.test.js`
It walks the keys and clicks at 10 sizes and on 6 devices. The device list needs a Playwright
that knows the Galaxy Z Fold 7. If that package has no browser of its own version, set `UI_CHROME`
to a Chrome headless shell. Report the result in the PR. CI runs only the source halves, in
`react/src/showcases/Notifications.test.tsx` and `react/src/guidelines.test.tsx`.

## Check the stat band fit locally

Before opening a PR that changes the compact band ranges of `src/styles/stat.css` or the
Transactions showcase, measure them in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_CHROME=… UI_WEB_VITALS=…/web-vitals.iife.js STAT_FIT=1 node --test stories/stat-band-fit.test.js`
Report the result in the PR. CI runs only the source halves, in `src/styles/stat.test.js` and
`react/src/transactions.test.tsx`.

## Check the dashboard fit locally

Before opening a PR that changes the Dashboard showcase, its period control or its blocks,
measure the page in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js DASHBOARD_FIT=1 node --test stories/dashboard-fit.test.js`
It measures the page end at 1280×800, the 32px group gap (`--space-8`) between the chart and the exceptions, the stacked
blocks on a phone and each period change, at 10 sizes and on 6 devices, and the layout shift when the fonts load. Report the result in the PR. CI runs only the source half, in `react/src/dashboard-categories.test.tsx`.

## Check the date picker keyboard story locally

Before opening a PR that changes the layout of the DatePicker Keyboard story or the width of
React `<DatePicker>`, measure the story in a real browser. Run `npm run build-storybook` first, then:
`UI_PLAYWRIGHT=… DATEPICKER_KEYBOARD=1 node --test stories/datepicker-keyboard-fit.test.js`
It measures 10 sizes and 6 devices. If the Playwright package has no browser of its own version,
set `UI_CHROME` to a Chrome headless shell. Report the result in the PR. CI runs only the source
half, in `react/src/DatePicker.keyboard-story.test.tsx`.

## Check the code smell limits locally

`.smells.json` records the limits of the React workspace's TypeScript: function lines, complexity,
file lines, local imports, repeats and import cycles. Before opening a PR that changes
`react/**/*.ts` or `react/**/*.tsx`, run the `code-smells` skill's check. It needs the skill, Go
and Bun. Set `SMELLS_SKILL` to the skill folder if it is not in `~/.agents/skills` or
`~/.claude/skills`. Then run:
`SMELLS=1 node --test scripts/smell-check.test.js`
With `SMELLS=1`, a missing skill, Go or Bun is a failure. Without it, the check half is skipped.
The check compares the caps with the `.smells.json` of `origin/main`, so run `git fetch origin main`
first (`scripts/smell-check.test.js`, `mainLimits`).
If code grows past a limit, split it. Do not raise its cap. Report the result in the PR. CI runs
only the source half, which reads `.smells.json`.

## Changes

No new factories, no parity tests for new React work. See #429.

Add a general, composable kit component only when both checks are true:

- Existing components cannot provide it without copying their markup or logic.
- It contains no domain-specific data or rules.

Otherwise, build the UI by composition and add a Storybook showcase. Keep the vanilla kit's
existing look.

A showcase is a screen that Storybook shows and an app copies. The npm package does not ship
showcases. A showcase shows a general case that almost all apps need, and never a
product-specific flow.

Keep explicit Storybook IDs stable. Give every React component a test and a story. Run the slop
detector on new example pages. When overriding styles, check every existing state. Remove
obsolete guideline `unmet` markers when closing an issue.

A showcase and a component story use kit classes. Their own CSS — a `<style>` block, a `style=`
attribute, or a stylesheet only a story imports — may only place kit parts: a glue declaration,
and a kit class named only with a reason in the allow-list beside the gate.
Paint, type, motion or a re-declared token is a shadow kit — fix it, or file the part the kit is
missing. Treat local CSS in a showcase as a defect to justify in review, not a style choice.
Foundations and guideline pages are outside this rule. See #601.

Write the colour values of `--selected-fill` and `--selected-ink` only in `src/tokens/tokens.css`.
A rule for a current or selected entry, or for a part in it, points at the two tokens and sets no
colour value of its own. `stories/selected-fill.test.js` holds both rules, and lists each part of
an entry with the ink that it takes.

Change generated brand tokens and marks in `apliteni/design-system`, then sync them here. Use
unmodified Lucide paths for glyphs, recording the Lucide source name when it differs from the kit
name and explaining any hand-drawn path. Name and group glyphs by what they depict, and use the
vendor's artwork for brand marks.

Keep comments short. Record design decisions in the issue, including rejected choices and who
made the decision.

## Releases

Check `Shipped surface vs version` even when branch protection does not require it. It runs on
pull requests into `main` only. A pull request into an `integration/` branch carries no version
bump and no changelog entry. Choose the version based on its impact on consumers. Fetch
`origin/main` before pushing, and use the next unused version. Do not create release tags or
publish manually. Merging a version bump into `main` starts the release workflow.

One release pull request per batch, from the `integration/` branch into `main`, bumps the version
once and writes one changelog entry for the whole batch. A batch pull request puts its consumer
text under "Changelog text" in its body; the release pull request collects that text into the
entry.

A merge or tag does not prove publication: after any merge to `main`, check the Release workflow
and npm's `latest`. For a waiting run the coordinator gives Artur the run URL, version and
current `latest` through Amberstone, or the visual companion if Amberstone is down, and only the
coordinator approves the exact run Artur confirms, after reading its pending deployments.

Compare every waiting version with `latest`, and report stale runs instead of approving them.
Retry a canceled release only when it is still needed, on `main` with the version tag as input.
Never weaken the main-only environment restriction or remove npm's environment binding.
`.github/workflows/release.yml` records how that boundary is configured and why.
