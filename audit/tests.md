# Test audit: what the tests prove and what they cost

This is a measurement. It removes nothing. It classifies every test file, lists the slow tests, and reports the totals against the targets. The owner chooses the groups to cut or speed up next.

Method: each suite ran once on the owner's Mac with a timing reporter. The reporter records the time of every file and every single test. The classification reads each file's own header, its imports and its assertions.

## Commands and results

| Command | Result |
|---|---|
| `npm ci` | 269 packages, react/dist built, success |
| `node --test --test-reporter=<timing reporter> 'src/**/*.test.js' 'stories/**/*.test.js' 'site/**/*.test.js' 'scripts/**/*.test.js'` | 195 files, 2220 test events, 0 failed |
| `npm test` | 2219 tests, 2120 pass, 99 skipped, 0 fail, wall 36.1 s |
| `npm test -w react` | 7775 tests, 140 files, 0 fail, wall 344.2 s (5 min 44 s) |

The earlier audit recorded the React suite at 266 s. This run took 344 s on a busier machine. The kit suite holds at about 36 s.

The CI "Unit tests" job runs `npm ci`, then `npm test`, then `npm test -w react`, all in one job. Its expected time is about 7 minutes: about 2 minutes of install, 36 s of the kit suite, and 266 to 344 s of the React suite.

## The five classes

1. **Proves behaviour.** It runs the shipped code and asserts an outcome. A pure function, a rendered component, a driven page, or a release or CI program.
2. **Proves a rule of the kit.** It reads the shipped CSS and tokens and checks a declared rule. Contrast, tap size, a token value, an ink, a ring, motion, elevation or typeface. It often substitutes tokens and resolves a cascade in JSDOM.
3. **Source-text check that a behaviour test already covers.** It greps source text in place of a behaviour that another test already asserts.
4. **Cannot fail.** Its assertion is always true.
5. **Duplicate.** The same behaviour is tested twice.

## Totals per class

| Class | Files | Lines | File seconds |
|---|---|---|---|
| 1 Proves behaviour | 151 | 36,162 | 117.1 |
| 2 Proves a rule of the kit | 183 | 52,463 | 199.8 |
| 3 Source-text already covered | 0 whole files; 1 test, see below | — | — |
| 4 Cannot fail | 1 | 5 | 0.0 |
| 5 Duplicate | 0 | — | — |
| Total | 335 | 88,630 | — |

File seconds are the sum of per-file times. The suites run files in parallel, so wall time is shorter: 36 s for the kit suite and 344 s for the React suite.

## What proves nothing

### Cannot fail

`react/src/smoke.test.ts` (5 lines) holds one test:

```
expect(1 + 1).toBe(2);
```

The assertion is always true. It cannot fail and it proves nothing about the kit. The vitest run itself already proves that the runner works. Remove the file. No other test covers it, and none needs to.

### Source-text check that a behaviour test already covers

One test, not one whole file.

`src/styles/toast-timer.test.js`, first test "the timer line and the ring pause under the pointer and under focus" (lines 9 to 16) greps `callout.css` text for the pause rule. The behaviour is already asserted by `react/src/Toast.test.tsx:68-87`, which resolves the real cascade in JSDOM and asserts `animation-play-state: paused`. The source-text check adds no proof over the behaviour test. The file's other two tests, reduced motion and forced colours, are not covered elsewhere; keep those.

### The 99 skipped browser halves

`npm test` reports 99 skipped tests in 16 files. Each is a browser half that runs only when a person sets its flag, such as `TAP_ZONES=1` or `ROW_HEIGHTS=1`. They prove nothing in CI and they cost no CI second, but they need a person and a Playwright run to earn their place. The 16 files are `stories/tap-zone.test.js`, `stories/signal-contrast.test.js`, `stories/three-column.test.js`, `stories/split-layout.test.js`, `stories/motion-missing-element.test.js`, `stories/dropdown-contain.test.js`, `stories/hover-paint.test.js`, `stories/filter-bar-fit.test.js`, `stories/nav-long-label.test.js`, `stories/guidelines/iconography.test.js`, `scripts/shipped-surface.test.js`, `src/styles/icon-size.test.js`, `src/styles/segmented.test.js`, `src/styles/table-focus.test.js`, `scripts/icon-size-surfaces.test.js` and `scripts/lib/icon-cascade.test.js`.

### Stale references to removed halves

Seven test files cite a vanilla or browser half that no longer exists. The comment is stale, not the test. Fix each comment when the file next changes.

| File | Names a missing file |
|---|---|
| `src/styles/segmented.test.js` | `stories/segmented-wrap.test.js` |
| `react/src/drawer-rules.test.tsx` | `stories/drawer-rules.test.js` |
| `react/src/filter-selected-mark.test.tsx` | `stories/filter-selected-mark.test.js` |
| `react/src/field-zoom.test.tsx` | `stories/field-zoom.test.js` |
| `react/src/dashboard-report-refs.test.tsx` | `stories/dashboard-report-refs.test.js` |
| `react/src/demo-images.test.tsx` | `stories/demo-images.test.js` |
| `react/src/focus-ring.test.tsx` | `stories/focus-ring.test.js` |

## Slow tests

A slow file is one whose file time is over 1 s. The reason and a faster way are listed for the top ones.

### Kit suite files over 1 s

34 files of 195.

| File | Seconds | Why it is slow | Faster way that keeps the proof |
|---|---|---|---|
| `scripts/tag-on-bump.test.js` | 35.0 | spawns a bash, node and gh stub per step, and runs each retry loop at its worst: 41 reads for the 600 s follow, 10-minute and 15-second ceilings | import the script's functions and call them in-process; prove each ceiling with one loop instead of the whole worst case |
| `stories/badge-tones.test.js` | 16.5 | computes the ratio for every badge and pill tone on every ground, theme and accent, and re-runs it for each planted fault | precompute one ratio table per token pair, then look up |
| `src/styles/muted-ink.test.js` | 8.8 | walks every muted and dim declaration across every sheet, then re-walks with each real exception note removed | run the mutation pass on one sheet, not the whole set |
| `scripts/icon-size-surfaces.test.js` | 7.7 | sweeps every surface and every icon-sizing rule in both themes | cache the parsed sheets and the resolved sizes |
| `src/styles/card-bleed.test.js` | 5.3 | resolves the cascade in JSDOM for every card part in both themes, twice for the mutation pass | run the mutation on one card |
| `stories/selected-fill.test.js` | 5.1 | walks every selected entry part and its ink, then the glyph-ink mutation re-walks | run the mutation on one entry |
| `src/styles/table.test.js` | 4.5 | resolves the hover-row and inset geometry for the whole table in both themes | cache the substituted sheets |
| `stories/rail-strip-hits.test.js` | 3.8 | hit-tests every folded-rail box against the strip in both themes | cache the sheet read |
| `src/styles/dropdown-trigger-edge.test.js` | 3.5 | resolves the edge cascade for every discovered scope and state, then the mutation re-walks | run the mutation on one scope |
| `scripts/release-publish.test.js` | 3.3 | packs and installs a real tarball for each publish path | keep; the pack is the proof |
| `src/styles/filter-bar.test.js` | 3.0 | resolves the control-row cascade at each width step | cache the cascade |
| `stories/scroll-ring.test.js` | 2.9 | resolves every scroll region's ring in both themes | cache the sheet read |
| `stories/rail-ring-room.test.js` | 2.8 | resolves the ring geometry for every rail row in both themes | cache the sheet read |
| `stories/select-chevron.test.js` | 2.7 | reads every select's chevron in every theme and accent | cache the sheet read |
| `src/styles/stat.test.js` | 2.6 | resolves the band cascade in both themes at several widths | cache the cascade |
| `scripts/react-types.test.js` | 2.5 | compiles the published React types twice for the mutation pass | keep; the compile is the proof |

The other 18 files over 1 s are between 1.0 s and 2.5 s: `src/styles/table-focus.test.js`, `stories/storybook-redirects.test.js`, `src/styles/dropdown-panel.test.js`, `scripts/packaging.test.js`, `src/styles/icon-size.test.js`, `src/styles/form-control-size.test.js`, `stories/nav-cascade.test.js`, `src/styles/check-partial.test.js`, `scripts/font-loading.test.js`, `src/styles/button-glyph.test.js`, `src/styles/typeface-roles.test.js`, `src/styles/table-identity.test.js`, `scripts/icon-size-react.test.js`, `stories/motion-coverage.test.js`, `scripts/lib/icon-cascade.test.js`, `stories/lib/contrast.test.js`, `src/exports.test.js` and `src/styles/focus-ring.test.js`. Their common cost is a full sweep plus a mutation-rejection re-run; the same caching and one-slice mutation applies.

### Kit suite slowest single tests

| Test | Seconds |
|---|---|
| `src/styles/card-bleed.test.js` — the bleed check rejects the hangs, bleeds, insets and lost box of 0.190.0 | 3.75 |
| `stories/badge-tones.test.js` — the measured set covers every theme, accent and ground | 3.06 |
| `stories/selected-fill.test.js` — the glyph-ink gate rejects a glyph that keeps another ink | 2.78 |
| `scripts/tag-on-bump.test.js` — every wait is well inside the job's own ceiling | 2.27 |
| `scripts/release-publish.test.js` — the workflow publishes a file path, not a git shorthand | 2.21 |
| `stories/badge-tones.test.js` — the ink check rejects accent ink on the neutral fill | 1.77 |
| `scripts/react-types.test.js` — the published surface compiles clean | 1.68 |
| `scripts/tag-on-bump.test.js` — a run that is still building is reported as still building | 1.66 |
| `src/styles/dropdown-trigger-edge.test.js` — disabled readings reject live paint in every scope | 1.64 |
| `scripts/tag-on-bump.test.js` — a publish still waiting at the follow deadline says so and goes green | 1.54 |

The `tag-on-bump` single tests are slow for the same reason the file is slow: each runs a real worst-case loop over stubbed subprocesses. `card-bleed`, `badge-tones` and `selected-fill` are slow because their mutation-rejection test re-runs the whole sweep.

### React suite files over 1 s

29 files of 140.

| File | Seconds | Why it is slow | Faster way that keeps the proof |
|---|---|---|---|
| `react/src/a11y.test.tsx` | 21.3 | runs axe over every mounted story, and axe re-scans per story | scan once per story after all its states, not per state |
| `react/src/inline-link-ring.test.tsx` | 11.8 | mounts every story 16 times, once per planted deletion of the element-wide rule | run the 16 plants on one story instead of the whole catalogue |
| `react/src/Dropdown.badges.test.tsx` | 11.2 | resolves the cascade for every dropdown story and every former tone | cache the sheet read |
| `react/src/contrast-8.test.tsx` | 5.3 | one shard of the contrast walk | see the contrast group below |
| `react/src/field-ground.test.tsx` | 5.1 | mounts every story and reads its structure | cache the story list |
| `react/src/DatePicker.test.tsx` | 5.0 | computes the ring ratio on every ground in both themes | precompute the ratio table |
| `react/src/contrast-5.test.tsx` | 4.9 | one shard of the contrast walk | see the contrast group |
| `react/src/contrast-4.test.tsx` | 4.6 | one shard | see the contrast group |
| `react/src/contrast-3.test.tsx` | 4.6 | one shard | see the contrast group |
| `react/src/contrast-6.test.tsx` | 4.5 | one shard | see the contrast group |
| `react/src/focus-ring.test.tsx` | 4.5 | walks the keyboard focus over every story | share the mount with the other gates |
| `react/src/contrast-7.test.tsx` | 4.3 | one shard | see the contrast group |
| `react/src/contrast.test.tsx` | 4.3 | one shard | see the contrast group |
| `react/src/Dropdown.test.tsx` | 4.2 | renders every shape snapshot and drives the keyboard | keep; the drive is the proof |
| `react/src/sign-in-flow.test.tsx` | 3.8 | walks a long session flow with fake timers | keep; the flow is the proof |
| `react/src/contrast-2.test.tsx` | 3.6 | one shard | see the contrast group |
| `react/src/link-underline.test.tsx` | 3.3 | mounts every story under the kit sheet | share the mount |
| `react/src/stat-basis.test.tsx` | 2.2 | walks every stat band story | cache the story list |
| `react/src/demo-images.test.tsx` | 2.2 | reads every story image and decodes it | cache the image list |
| `react/src/field-zoom.test.tsx` | 2.1 | mounts every story and measures the zoom net | share the mount |

The other 9 files over 1 s are `react/src/showcases/Tasks.test.tsx`, `react/src/DataTable.test.tsx`, `react/src/Chart.test.tsx`, `react/src/QuerySearch.test.tsx`, `react/src/Chart.contrast.test.tsx`, `react/src/filter-selected-mark.test.tsx`, `react/src/dashboard-cards.test.tsx`, `react/src/guidelines.test.tsx` and `react/src/KeyValueList.test.tsx`.

The eight contrast shards together take about 36 s. They are one walk split over eight files so that no one file grows past the size limit. The walk recomputes the ratio for each element; a ratio table per token pair would cut most of it.

The React suite also reports that import takes 45 percent of its 344 s. Storybook imports are the cost. That cost is shared by every gate that mounts stories, which is why the mounting gates above repeat the same import work.

## Groups the owner can choose

The groups are at most ten and each is a choice, not a plan.

1. **Cut `react/src/smoke.test.ts`.** It cannot fail and proves nothing. 5 lines, no CI time.
2. **Cut or wire the 99 skipped browser halves.** They prove nothing in CI. Choose which of the 16 files still earn a local run, and wire the valuable ones into CI or drop the rest.
3. **Speed up `scripts/tag-on-bump.test.js`.** 35.0 s, the whole kit wall. Run the script's functions in-process and prove each ceiling with one loop.
4. **Speed up the React story-mounting gates.** `a11y` (21.3 s), `inline-link-ring` (11.8 s), `Dropdown.badges` (11.2 s), `link-underline`, `field-ground`, `focus-ring`, `demo-images`, `field-zoom`, `stat-basis` and the others. Mount the story catalogue once per worker and share it.
5. **Speed up the contrast walks.** The eight shards (36 s) plus `Chart.contrast`, `ThemeToggle.contrast`, `accent-contrast` and `stories/lib/contrast`. Precompute a ratio table per token pair.
6. **Speed up the kit CSS sweep gates.** `badge-tones` (16.5 s), `muted-ink` (8.8 s), `icon-size-surfaces` (7.7 s), `card-bleed`, `selected-fill`, `table`, `rail-strip-hits`, `dropdown-trigger-edge`, `filter-bar`, `scroll-ring`, `stat`. Cache the sheets and run each mutation on one slice.
7. **Trim the one redundant source-text test.** `src/styles/toast-timer.test.js` first test duplicates `react/src/Toast.test.tsx:68-87`.
8. **Fix the seven stale references** to removed vanilla and browser halves.
9. **Review the 30 release, packaging and CI guards under `scripts/`.** 8,763 lines. They prove release, packaging and CI behaviour. Choose which guards still earn their run after the release tooling settles.

## Totals against the targets

The earlier audit set these targets: kit code 62,900 to 50,300 lines, tests 20 percent fewer, CI 7 to 5 minutes.

Measured test lines are 88,630. Twenty percent fewer is 70,904, a cut of 17,726 lines.

The classes show where the lines sit. Class 2 (kit rules) holds 52,463 lines and class 1 (behaviour) holds 36,162. Only 5 lines are in a class that proves nothing. So the cut cannot come from "tests that prove nothing" alone. It must come from whole rule gates and whole behaviour tests that the owner no longer needs, and from the slow tests being made faster.

The CI time is driven by the React suite (266 to 344 s) and the kit suite (36 s). Groups 3, 4, 5 and 6 are the paths to 5 minutes.

## Class 1 — Proves behaviour

| File | Lines | Seconds | What it proves |
|---|---|---|---|
| `react/src/AccountWindow.test.tsx` | 122 | 0.1 | // <AccountWindow>: what the window owns once a product gives it the r |
| `react/src/AppShell.account.test.tsx` | 37 | 0.1 |  |
| `react/src/AppShell.head.test.tsx` | 30 | 0.0 |  |
| `react/src/AppShell.status.test.tsx` | 35 | 0.1 |  |
| `react/src/AppShell.test.tsx` | 701 | 0.5 |  |
| `react/src/AuthShell.test.tsx` | 23 | 0.0 |  |
| `react/src/BackLink.test.tsx` | 131 | 0.0 | // Shape gate for <BackLink>. // // Every case below was compared with |
| `react/src/CardLayouts.test.tsx` | 34 | 0.0 |  |
| `react/src/chart-tip.test.tsx` | 62 | 0.1 | // The readout's place inside a chart card. These two cases measure th |
| `react/src/Chart.highlight.test.tsx` | 126 | 1.0 | // #988: the hover highlight on every chart kind, series tone and bar  |
| `react/src/Chart.test.tsx` | 2895 | 1.9 | // What the chart owes a reader who cannot see it, and a reader who ca |
| `react/src/Checkbox.test.tsx` | 207 | 0.3 |  |
| `react/src/CommandPalette.test.tsx` | 356 | 0.4 | // Shape and behaviour gate for <CommandPalette>. // // The first half |
| `react/src/Confirm.test.tsx` | 127 | 0.2 |  |
| `react/src/Crossfade.test.tsx` | 53 | 0.0 | // The count cross-fade: a value present at load stays still, and a va |
| `react/src/dashboard-cards.test.tsx` | 133 | 1.1 | // The Balance cards on the Charts guideline (#870, moved there by #87 |
| `react/src/dashboard-categories.test.tsx` | 59 | 0.1 | /* Rule: the dashboard's spend-by-category block is the kit Chart, dra |
| `react/src/DataTable.test.tsx` | 1174 | 1.9 |  |
| `react/src/DatePicker.dialog.test.tsx` | 143 | 0.1 | // A <DatePicker> in a Modal or a Drawer, split from DatePicker.test.t |
| `react/src/DatePicker.keyboard-story.test.tsx` | 19 | 0.0 | // The Keyboard story's own layout, read in JSDOM. JSDOM lays nothing  |
| `react/src/DatePicker.test.tsx` | 1639 | 5.0 | // DOM behavior, the period arithmetic, the ring coverage and the ink  |
| `react/src/dialog.test.tsx` | 78 | 0.1 | // What ./dialog gives Modal and Drawer alike: while a dialog leaves,  |
| `react/src/DiffPreview.test.tsx` | 122 | 0.1 |  |
| `react/src/DocumentReview.test.tsx` | 196 | 0.2 |  |
| `react/src/Drawer.test.tsx` | 583 | 0.4 | // <Drawer>: the class names and structure the vanilla drawer() agreed |
| `react/src/Dropdown.badges.test.tsx` | 77 | 11.2 | // A dropdown row's status word: plain text in the row's ink, no chip  |
| `react/src/Dropdown.cap.test.tsx` | 266 | 0.2 | // The cap of an open <Dropdown> panel, split from Dropdown.test.tsx f |
| `react/src/Dropdown.menu-panel.test.tsx` | 275 | 0.6 | // The menu panel parts of #970 on <Dropdown>: the error, the head, un |
| `react/src/Dropdown.test.tsx` | 1988 | 4.2 | // Shape gate for <Dropdown>, and the keyboard model under real key pr |
| `react/src/EmptyState.test.tsx` | 66 | 0.0 |  |
| `react/src/Field.test.tsx` | 555 | 0.3 |  |
| `react/src/FileDrop.test.tsx` | 500 | 0.1 | // What this does not check: the system picker it opens, whether a scr |
| `react/src/FileRow.test.tsx` | 23 | 0.0 | // What this does not check: the row's paint and its cut at a narrow w |
| `react/src/FilterBar.test.tsx` | 473 | 0.4 |  |
| `react/src/Finance.test.tsx` | 150 | 0.2 |  |
| `react/src/Footer.test.tsx` | 106 | 0.1 |  |
| `react/src/KeyValueList.test.tsx` | 361 | 1.0 |  |
| `react/src/lib/rail.test.ts` | 29 | 0.0 |  |
| `react/src/lib/toast-pile-sheet.test.ts` | 125 | 0.0 | /* The collapsed toast pile: what the script measures, what the sheet  |
| `react/src/lib/toast-stack.test.ts` | 133 | 0.0 | /* The pile's geometry, and the one number it shares with the styleshe |
| `react/src/Loading.test.tsx` | 76 | 0.0 |  |
| `react/src/LoadMore.test.tsx` | 198 | 0.2 | // LoadMore (#969): the part under a list that adds the next page unde |
| `react/src/Modal.test.tsx` | 422 | 0.3 |  |
| `react/src/MovableCard.test.tsx` | 37 | 0.0 |  |
| `react/src/NavTabs.test.tsx` | 257 | 0.1 | // DOM semantics and keyboard order; browser evidence covers shared CS |
| `react/src/Pagination.order.test.tsx` | 33 | 0.0 | // Where the parts of <Pagination> stand in its row, per kind (#877).  |
| `react/src/Pagination.scroll.test.tsx` | 91 | 0.1 | // The optional scroll back to the table after a page change (#953), f |
| `react/src/Pagination.status.test.tsx` | 51 | 0.1 | // The steps pager's status (#953): the total and the noun a consumer  |
| `react/src/Pagination.strip.test.tsx` | 79 | 0.6 | // The numbered strip's rules, held against the React <Pagination> its |
| `react/src/Pagination.test.tsx` | 495 | 0.5 | // Shape gate for <Pagination>. // // Every case below was compared wi |
| `react/src/primitives/Avatar.test.tsx` | 68 | 0.0 |  |
| `react/src/primitives/Badge.test.tsx` | 17 | 0.0 |  |
| `react/src/primitives/Button.test.tsx` | 451 | 0.2 |  |
| `react/src/primitives/Callout.test.tsx` | 81 | 0.1 |  |
| `react/src/primitives/Card.test.tsx` | 128 | 0.0 |  |
| `react/src/primitives/Icon.test.tsx` | 7 | 0.0 |  |
| `react/src/primitives/Pill.test.tsx` | 34 | 0.0 |  |
| `react/src/primitives/StatBand.test.tsx` | 250 | 0.1 | // Shape gate for <StatBand>. Every case below was compared with the v |
| `react/src/primitives/StatusDot.test.tsx` | 43 | 0.0 |  |
| `react/src/ProposedValue.test.tsx` | 160 | 0.2 |  |
| `react/src/query.test.ts` | 63 | 0.0 |  |
| `react/src/QuerySearch.test.tsx` | 304 | 1.6 |  |
| `react/src/SearchField.test.tsx` | 312 | 0.3 |  |
| `react/src/Segmented.test.tsx` | 154 | 0.3 |  |
| `react/src/SelectionBar.test.tsx` | 291 | 0.7 |  |
| `react/src/showcases/Notifications.test.tsx` | 185 | 0.6 |  |
| `react/src/showcases/SelectedRows.test.tsx` | 65 | 0.2 |  |
| `react/src/showcases/SplitLayout.test.tsx` | 100 | 0.1 |  |
| `react/src/showcases/task-mail.test.ts` | 58 | 0.0 |  |
| `react/src/showcases/TaskMail.test.tsx` | 20 | 0.1 |  |
| `react/src/showcases/Tasks.test.tsx` | 177 | 2.0 |  |
| `react/src/SidebarNav.test.tsx` | 262 | 0.1 | // DOM tests cover names, state and composition; browser evidence cove |
| `react/src/sign-in-flow.test.tsx` | 92 | 3.8 |  |
| `react/src/Snippet.test.tsx` | 221 | 0.1 |  |
| `react/src/SplitLayout.test.tsx` | 353 | 0.2 |  |
| `react/src/Success.test.tsx` | 234 | 0.1 |  |
| `react/src/Switch.test.tsx` | 92 | 0.1 |  |
| `react/src/TableValues.test.tsx` | 27 | 0.0 |  |
| `react/src/Tabs.test.tsx` | 99 | 0.1 | // DOM behavior only; Storybook captures cover the shared CSS and redu |
| `react/src/ThemeChoice.test.tsx` | 78 | 0.1 | // JSDOM checks the group, the stored choice and the keyboard. It pain |
| `react/src/ThemeToggle.test.tsx` | 210 | 0.2 | // JSDOM checks state and keyboard behavior; browser captures cover ap |
| `react/src/ThreeColumnPage.test.tsx` | 671 | 0.5 |  |
| `react/src/Timeline.test.tsx` | 216 | 0.2 |  |
| `react/src/Toast.reach.test.tsx` | 37 | 0.0 |  |
| `react/src/Toast.test.tsx` | 553 | 0.2 |  |
| `react/src/Tooltip.test.tsx` | 464 | 0.1 | // Geometry is supplied explicitly: JSDOM does not lay out the tooltip |
| `react/src/TopBar.test.tsx` | 152 | 0.2 | // DOM semantics, state and Escape; browser captures cover appearance. |
| `react/src/transactions.test.tsx` | 34 | 0.1 | /* Rule: the Transactions showcase sorts Amount by its value, not by i |
| `react/src/Wizard.test.tsx` | 146 | 0.2 |  |
| `react/test/inspector-toggle.test.jsx` | 74 | 0.0 | Storybook manager Inspector toggle behaviour |
| `react/test/manager-registration.test.jsx` | 92 | 0.0 | Storybook manager registration behaviour |
| `react/test/preview-globals.test.js` | 24 | 0.0 | Storybook preview globals behaviour |
| `react/test/theme-toggle.test.jsx` | 228 | 0.0 | Storybook manager theme toggle behaviour |
| `scripts/build-time.test.js` | 80 | 0.1 | /* Rule: the build-time gate times `npm run build` and rejects a build |
| `scripts/ci-build.test.js` | 132 | 0.3 | // CI build path — react/dist is built exactly once per job, by `npm c |
| `scripts/code-refs.test.js` | 338 | 0.2 | /* Rule: every file:line a comment or a story cites still says what th |
| `scripts/conflict-markers.test.js` | 107 | 0.2 | /* Rule: no tracked file ships a merge-conflict marker. |
| `scripts/doc-refs.test.js` | 228 | 0.9 | /* Rule: every documentation reference in the tree lands on a heading  |
| `scripts/filter-bar-callers.test.js` | 58 | 0.1 | /* Rule: a FilterBar takes no `onRemove` (#885), so no caller may pass |
| `scripts/font-loading.test.js` | 198 | 1.4 | /* Rule: every place that loads a font loads every family the tokens n |
| `scripts/guideline-index.test.js` | 64 | 0.1 | /* Rule: every guideline page has a row in guidelines/INDEX.md, and no |
| `scripts/icon-size-react.test.js` | 315 | 1.3 | /* Rule: an icon-sizing rule in the React workspace is measured too. |
| `scripts/icon-size-surfaces.test.js` | 387 | 7.7 | /* Rule: an icon-sizing rule is measured wherever the kit renders one  |
| `scripts/lib/box-shadow.test.js` | 98 | 0.1 | /* Rule: the reader that decides what is a cast shadow says so about t |
| `scripts/lib/icon-cascade.test.js` | 1368 | 1.2 | /* Rule: folding a logical declaration onto its physical counterpart l |
| `scripts/lib/selector-list.test.js` | 213 | 0.4 | /* Rule: a CSS selector list is split on its top-level commas and nowh |
| `scripts/no-site-links.test.js` | 56 | 0.1 | /* Rule: no page under guidelines/ or docs/ links to the deployed site |
| `scripts/packaging.test.js` | 593 | 1.8 | // Packaging guard — every subpath a consumer can import must ship, re |
| `scripts/pii-issue-scan.test.js` | 181 | 0.1 |  |
| `scripts/react-types.test.js` | 118 | 2.5 | /* Rule: React Button's published type surface keeps compiling for the |
| `scripts/registry-status.test.js` | 243 | 0.9 | // Registry guard — "is this version published?" has to have three ans |
| `scripts/release-notes.test.js` | 209 | 0.1 | // Release-notes gate — the changelog entry IS the release, and its ab |
| `scripts/release-policy.test.js` | 145 | 0.5 | // These tests exercise approval decisions; GitHub environment enforce |
| `scripts/release-publish.test.js` | 137 | 3.3 | // Release guard — the command that publishes has to work on a path wi |
| `scripts/release-tag.test.js` | 47 | 0.1 |  |
| `scripts/shipped-surface.test.js` | 561 | 0.1 | // Shipped-surface gate — a pull request that changes what the package |
| `scripts/site-drift.test.js` | 110 | 0.1 |  |
| `scripts/slow-tests.test.js` | 109 | 0.1 | /* The slow-test report's one promise: it reports, and it never fails  |
| `scripts/smell-check.test.js` | 169 | 0.1 | /* Rule: the React workspace's code size, complexity, repeats and impo |
| `scripts/stylesheet-manifest.test.js` | 162 | 0.1 | // Stylesheet manifest guard — the kit lists its stylesheets twice, in |
| `scripts/tag-on-bump.test.js` | 1937 | 35.0 | // Release automation — a failed publish must not become permanently g |
| `scripts/version-drift.test.js` | 202 | 0.4 | // Version-drift guard — the verdict has to be decidable without a net |
| `scripts/word-budget.test.js` | 198 | 0.1 | /* Rule: the word-budget tool measures every guideline page, and rejec |
| `site/audience-switcher.test.js` | 142 | 0.7 | // The landing page's Humans / Agents switcher — the rendered relation |
| `site/catalogue.test.js` | 54 | 0.1 | // Measures source-derived catalogue copy, not browser layout or API b |
| `site/changelog.test.js` | 296 | 0.1 |  |
| `site/color-switch.test.js` | 101 | 0.6 |  |
| `site/gutter.test.js` | 101 | 0.5 | // The page gutter survives whatever a section writes over it. // // ` |
| `site/segmented.test.js` | 286 | 1.0 | // The landing page's segmented strip, held against the kit's own. //  |
| `src/assets/icons.test.js` | 122 | 0.1 | // Every glyph the kit ships is decorative. This is the rule the rest  |
| `src/exports.test.js` | 43 | 1.1 |  |
| `src/html.test.js` | 59 | 0.5 | // The string helpers the package keeps (#429): what a caller passes c |
| `src/logic/avatar.test.js` | 71 | 0.1 | // The person mark's logic and its hues: the hash, the letters, and th |
| `src/logic/chart.test.js` | 300 | 0.1 | /* The chart's arithmetic: the band a series is drawn in, and the walk |
| `src/logic/code.test.js` | 146 | 0.1 | // codeTokens is the single source the vanilla highlighters and React  |
| `src/logic/command-palette.test.js` | 73 | 0.1 | // The command palette's shared logic: which key opens it, and how a q |
| `src/logic/dropdown-placement.test.js` | 491 | 0.1 | /* Rule: an open filter menu reaches the kit's menu floor without leav |
| `src/logic/dropdown.test.js` | 89 | 0.1 | // dropdownMatch() and dropdownFiltering() are the kit's answer to "do |
| `src/logic/filter-bar.test.js` | 16 | 0.0 | // The shared chip text: what a filter chip prints and what it is name |
| `src/logic/nav.test.js` | 231 | 0.1 | // Scroll arithmetic only; the browser evidence check measures real 39 |
| `src/logic/pagination.test.js` | 14 | 0.0 | // The kit's one page-size scale, which every pager starts on. |
| `src/logic/table-values.test.js` | 39 | 0.1 | // The shared value logic behind every table cell that prints a figure |
| `src/motion.test.js` | 164 | 0.6 |  |
| `src/stylelint.test.js` | 65 | 0.2 |  |
| `stories/lib/contrast.test.js` | 704 | 1.1 | /* Unit tests for the contrast resolver's mechanical half. |
| `stories/lib/css-at-width.test.js` | 58 | 0.3 |  |
| `stories/lib/field-zoom.test.js` | 11 | 0.1 |  |
| `stories/lib/focus-walk.test.js` | 188 | 0.4 | /* Unit tests for the focus walk's selector reading. |
| `stories/lib/job-pool.test.js` | 34 | 0.4 | /* The job pool hands results back in the order the jobs were asked, o |
| `stories/storybook-chrome.test.js` | 126 | 0.9 | // Storybook chrome guard — the flags in .storybook/main.js are asked  |
| `stories/storybook-redirects.test.js` | 97 | 2.0 | /* Rule: every link the vanilla Storybook published still opens a stor |

## Class 2 — Proves a rule of the kit

| File | Lines | Seconds | What it proves |
|---|---|---|---|
| `react/src/a11y.test.tsx` | 83 | 21.4 | // Accessibility gate for the React workspace. // // Mount React stori |
| `react/src/accessibility-floor.test.tsx` | 183 | 0.0 | /* The Accessibility minimums walks on the React stories (#429): the m |
| `react/src/account-pages.test.tsx` | 158 | 0.3 |  |
| `react/src/attribute-boundaries.test.tsx` | 44 | 0.0 | // The React components that pass a URL through the kit's safeUrl neve |
| `react/src/Chart.contrast.test.tsx` | 368 | 1.3 | // Contrast gate for the chart's series colours. Each tone is three fi |
| `react/src/command-palette-guideline.test.tsx` | 92 | 0.0 | // The command-palette guideline page, held against the React <Command |
| `react/src/contrast-2.test.tsx` | 4 | 3.6 | // Part 2 of 8 of the first part's walk. The walk and its ledger are i |
| `react/src/contrast-3.test.tsx` | 4 | 4.6 | // Part 3 of 8 of the first part's walk. The walk and its ledger are i |
| `react/src/contrast-4.test.tsx` | 4 | 4.7 | // Part 4 of 8 of the first part's walk. The walk and its ledger are i |
| `react/src/contrast-5.test.tsx` | 4 | 4.9 | // Part 5 of 8 of the first part's walk. The walk and its ledger are i |
| `react/src/contrast-6.test.tsx` | 4 | 4.5 | // Part 6 of 8 of the first part's walk. The walk and its ledger are i |
| `react/src/contrast-7.test.tsx` | 4 | 4.3 | // Part 7 of 8 of the first part's walk. The walk and its ledger are i |
| `react/src/contrast-8.test.tsx` | 4 | 5.3 | // Part 8 of 8 of the first part's walk. The walk and its ledger are i |
| `react/src/contrast-parts.test.ts` | 29 | 0.0 | // Guards the part entry points of the React contrast gate. The check  |
| `react/src/contrast.test.tsx` | 4 | 4.3 | // Part 1 of 8 of the React contrast gate. The walk and its ledger are |
| `react/src/dashboard-report-refs.test.tsx` | 676 | 0.7 | /* Rule (the React half of stories/dashboard-report-refs.test.js, #429 |
| `react/src/DataTable.ledger.test.tsx` | 91 | 0.1 |  |
| `react/src/demo-images.test.tsx` | 90 | 2.2 | // Demo-image gate for the one Storybook (#429, PR 4): every <img> a s |
| `react/src/drawer-rules.test.tsx` | 136 | 0.0 | // Drawer heading lines without borders around content, on the React s |
| `react/src/elevation.test.ts` | 152 | 0.1 | // The elevation rule, for the React workspace. // // why: docs/founda |
| `react/src/export-at-the-row-end.test.tsx` | 57 | 0.2 | /* Rule: a report's export sits at the end of its control row, not bes |
| `react/src/field-ground.test.tsx` | 525 | 5.1 | // Rule: a field this workspace's catalogue renders sits inside a card |
| `react/src/field-zoom.test.tsx` | 114 | 2.1 | // The touch-zoom net over the React workspace: same rule as // storie |
| `react/src/file-drop-guideline.test.tsx` | 34 | 0.1 | // The File drop guideline page: one switch above the on-drag pair set |
| `react/src/filter-selected-mark.test.tsx` | 481 | 1.2 | // The React half of stories/filter-selected-mark.test.js (#429): the  |
| `react/src/finance-kpis.test.tsx` | 57 | 0.1 | /* Rule: the report's figures are the kit's stat band, and so is the s |
| `react/src/flat-bar.test.tsx` | 196 | 0.0 | // The flat-bar gate, read from the output it would let onto a page in |
| `react/src/focus-ring.test.tsx` | 258 | 4.5 | // The keyboard walk for the React workspace. // // Share the calculat |
| `react/src/glyph-stroke.test.tsx` | 262 | 0.0 | /* Rule: every stroked glyph the kit renders paints at 1.5 CSS px or w |
| `react/src/guideline-anchors.test.tsx` | 85 | 0.6 | // Each rule heading on a guideline page carries its own anchor: the ` |
| `react/src/guideline-spacing.test.tsx` | 55 | 0.1 | // The Spacing guideline page and the page insets of every guideline p |
| `react/src/guidelines-motion.test.tsx` | 72 | 0.1 | // The Motion guideline page in React, apart from the other guideline  |
| `react/src/guidelines.charts.test.tsx` | 100 | 0.6 | // The Charts guideline page in React: its Chart and Table switch, its |
| `react/src/guidelines.test.tsx` | 442 | 1.1 | // The guideline pages in React (#429, PR 4): the checks the vanilla g |
| `react/src/inline-link-ring.test.tsx` | 181 | 11.8 | // Every link the kit renders answers the keyboard with the kit's own  |
| `react/src/letter-case.test.tsx` | 94 | 0.0 | /* Rule: a label or a chip renders the case its author wrote, and an a |
| `react/src/link-underline.test.tsx` | 271 | 3.3 | // Gate: a link in running text is underlined at rest, and a link in a |
| `react/src/microcopy-guideline.test.tsx` | 48 | 0.1 | // The Microcopy guideline page: each specimen prints the name a scree |
| `react/src/react-bundle-cascade.test.tsx` | 90 | 0.0 | /* Rule: react/dist/index.css must not change what the kit's own sheet |
| `react/src/reading-surface.test.tsx` | 224 | 0.0 | /* Rule: a guideline page's prose stands on the reading surface, never |
| `react/src/segmented-options.test.tsx` | 190 | 0.0 | // Tiles stand alone on their row, or as a filter with a toolbar separ |
| `react/src/snippet-stories.test.tsx` | 95 | 0.0 | // React Snippet takes display content as `children` and copies `code` |
| `react/src/stat-basis.test.tsx` | 304 | 2.2 | // Rule: every stat change says what it is measured against in reachab |
| `react/src/story-css.test.ts` | 502 | 0.0 | // A story places kit parts; it does not restyle them, and it paints n |
| `react/src/the-page.test.tsx` | 146 | 0.1 | /* Rule: every screen the kit draws keeps the page rules — the head in |
| `react/src/ThemeToggle.contrast.test.tsx` | 52 | 0.5 | // Measures source CSS in JSDOM, not antialiased pixels or host overri |
| `src/styles/avatar-trigger.test.js` | 105 | 0.1 | /* Rule: a picker trigger holding a mark is as high as a trigger witho |
| `src/styles/back.test.js` | 119 | 0.1 |  |
| `src/styles/button-disabled.test.js` | 294 | 0.1 | /* Rule: a disabled button is legible on every ground the kit paints,  |
| `src/styles/button-ghost-danger.test.js` | 79 | 0.9 | // A ghost-danger button keeps the ghost's no-box rest and takes the d |
| `src/styles/button-glyph.test.js` | 213 | 1.3 | // What button.css gives a button's glyphs at each size, a link button |
| `src/styles/button-hold.test.js` | 51 | 0.8 | // What button.css paints on a hold button's fill, by theme and by sta |
| `src/styles/button-press.test.js` | 35 | 0.6 | // A press reads 80ms (--dur-instant), the frame of feedback under a f |
| `src/styles/card-bleed.test.js` | 288 | 5.3 | /* Rule: a card and the parts in it keep one geometry in both themes,  |
| `src/styles/card-fit.test.js` | 205 | 0.0 |  |
| `src/styles/card-header.test.js` | 143 | 0.1 | /* Rule: the card header's two vertical gaps — title to description, d |
| `src/styles/card-open-row.test.js` | 72 | 0.1 | /* Rule: an open card row's band reaches past the text edge by the cel |
| `src/styles/card-page.test.js` | 92 | 0.5 | /* Rule: a document sheet is paper in both themes. A white page with d |
| `src/styles/card-row-edge.test.js` | 89 | 0.1 | /* Rule: a segmented choice stacked in a settings row puts its first t |
| `src/styles/check-disabled.test.js` | 301 | 0.5 | /* Rule: a disabled checkbox or radio reads as unavailable — and keeps |
| `src/styles/check-partial.test.js` | 273 | 1.4 | /* Rule: a checkbox with some of its group on reads as partly on — the |
| `src/styles/control-shape.test.js` | 237 | 0.3 | /* Rule: every button, dropdown trigger, filter chip and select is a p |
| `src/styles/dropdown-panel.test.js` | 474 | 2.0 | // The dropdown panel's stylesheet, read as text where the defect is a |
| `src/styles/dropdown-trigger-edge.test.js` | 639 | 3.5 | /* Rule: a live dropdown trigger never draws the line the kit paints a |
| `src/styles/field-trigger.test.js` | 243 | 0.4 | /* Rule: in a form field a dropdown trigger has the text input's heigh |
| `src/styles/filter-bar.test.js` | 532 | 3.0 | /** |
| `src/styles/focus-ring.test.js` | 197 | 1.1 |  |
| `src/styles/font-scale.test.js` | 117 | 0.1 | // Every component size is one step of the --text-* scale, with no pix |
| `src/styles/form-control-size.test.js` | 67 | 1.5 | /** |
| `src/styles/ghost-row-edge.test.js` | 176 | 0.1 | /* Rule: a ghost dropdown trigger that starts its row puts its value o |
| `src/styles/icon-size.test.js` | 261 | 1.6 | /* Rule: a component rule that sizes an icon is the rule that decides  |
| `src/styles/label-coverage.test.js` | 129 | 0.5 | /* Rule: every `__label` a workspace's shipped source names has a rule |
| `src/styles/muted-ink.test.js` | 155 | 8.8 | /* Every muted/dim colour path needs a local, closed-class exception n |
| `src/styles/pagination.test.js` | 237 | 0.1 |  |
| `src/styles/press.test.js` | 313 | 0.7 | /* Rule: a press shrinks the control to 98% and never moves its box, a |
| `src/styles/scrollbar.test.js` | 167 | 0.4 | /* Rule: every scroll area shows the kit's scroll bar, a thin, rounded |
| `src/styles/segmented.test.js` | 302 | 0.1 | // Source CSS contracts. Nothing here lays anything out: the rendered  |
| `src/styles/select-fit.test.js` | 226 | 0.0 | /* Rule: a native select in a form field fits its longest option, capp |
| `src/styles/stat.test.js` | 619 | 2.6 | // What stat.css guarantees. jsdom lays nothing out and resolves no @c |
| `src/styles/success.test.js` | 38 | 0.0 | // What success.css guarantees about a confirmation's mark: the tier t |
| `src/styles/table-focus.test.js` | 893 | 2.2 |  |
| `src/styles/table-identity.test.js` | 855 | 1.3 | /* Rule: from the phone step to the fold (561px to 720px) a pinned ide |
| `src/styles/table-selection-width.test.js` | 182 | 0.1 | /* Rule: a selectable table gives its selection column the width of it |
| `src/styles/table-title-width.test.js` | 161 | 0.0 | /* Rule: a title cell keeps a floor of 20 characters, or a pinned colu |
| `src/styles/table-top-align.test.js` | 144 | 0.0 | /* Rule: every cell, header and sort mark sits on the first line of it |
| `src/styles/table.test.js` | 1005 | 4.5 |  |
| `src/styles/task-page.test.js` | 104 | 0.1 | /** |
| `src/styles/toast-timer.test.js` | 32 | 0.1 | // What callout.css guarantees about a toast's timer line, read as tex |
| `src/styles/toolbar-sep.test.js` | 71 | 0.5 | // The toolbar separator: the short line between filter tiles and each |
| `src/styles/toolbar-split.test.js` | 94 | 0.1 | // What layout.css does with a split control row: its last control goe |
| `src/styles/tooltip.test.js` | 117 | 0.6 | // What tooltip.css guarantees about the hover readout, read as text a |
| `src/styles/topbar-rows.test.js` | 100 | 0.1 | // Rule: a phone top bar keeps every control inside two rows. Row one  |
| `src/styles/topbar-view-switch.test.js` | 42 | 0.1 | // Source CSS contract: the top bar's view switch is a view switch, so |
| `src/styles/trigger-press.test.js` | 142 | 0.1 | /** |
| `src/styles/type-ranks.test.js` | 363 | 0.5 | /* Rule: each rank in docs/foundations.md#labels-and-titles is held by |
| `src/styles/typeface-roles.test.js` | 340 | 1.3 | /* Rule: the kit's CSS never names a font family. It names a ROLE — di |
| `stories/accent-contrast.test.js` | 483 | 0.6 | /* Rule: --accent clears WCAG AA as text on every ground the kit paint |
| `stories/accent-swatch.test.js` | 405 | 0.5 | /* Rule: the site's accent picker swatch is made of the tokens that ac |
| `stories/accent-without-theme.test.js` | 134 | 0.9 | /* Rule: `data-accent` paints without `data-theme`, because the kit's  |
| `stories/account-window-phone.test.js` | 423 | 0.1 | /* Rule: at 560px and below the account window floats with a --space-4 |
| `stories/badge-tones.test.js` | 230 | 16.5 | /* Rule: every badge and pill tone paints ONE soft family. On each gro |
| `stories/band-actions.test.js` | 335 | 0.3 | /* Rule: the band's actions never stand on search, and with no sidebar |
| `stories/breakpoints.test.js` | 216 | 0.1 | /* Rule: a media query breaks at one of the kit's documented steps, an |
| `stories/card-tools-matrix.test.js` | 383 | 0.0 | /* Rule: the card tools and card rows of #987 hold in every story that |
| `stories/chart-fit.test.js` | 574 | 0.1 | /* Rule: a months chart, its rows look and a bridge of up to four step |
| `stories/chart-highlight.test.js` | 265 | 0.0 | /* Rule: on every chart kind, the mark that a hover, a key, a click or |
| `stories/chart-target.test.js` | 702 | 0.1 | /* Rule: every point of a React chart's line answers a tap over its wh |
| `stories/choices.test.js` | 320 | 0.0 | /* Rule: a choice is a row of tiles, a list of marks or a set of block |
| `stories/code-chip.test.js` | 625 | 0.6 | /* Rule: an inline code chip keeps a step on every painted ground the  |
| `stories/colour-tokens.test.js` | 100 | 0.1 | /* Rule: colour comes from a semantic token, never a literal. |
| `stories/control-height.test.js` | 120 | 0.1 | /* Rule: a small search field, filter chip, Filter add button, dropdow |
| `stories/control-row-edges.test.js` | 191 | 0.0 | /* Rule: a button and a field that stand in one row share one top and  |
| `stories/danger-colour.test.js` | 177 | 0.2 | /* Rule: a destructive control is quiet at rest and --pink on hover. |
| `stories/dashboard-card.test.js` | 203 | 0.1 | /* Rule: each card with a period menu on the Charts and the Dashboards |
| `stories/dashboard-fit.test.js` | 336 | 0.1 | /* Rule: the Dashboard showcase fits one desktop screen. At 1280×800 t |
| `stories/datepicker-keyboard-fit.test.js` | 129 | 0.1 | /* Rule: the DatePicker Keyboard story does not scroll the page sidewa |
| `stories/drawer-footer.test.js` | 470 | 0.1 | /* Rule: in a short drawer the footer stands directly under the last g |
| `stories/dropdown-contain.test.js` | 1495 | 0.0 | /* Rule: a dropdown panel stays inside the view it is laid out in, shu |
| `stories/dropdown-field-ground.test.js` | 125 | 0.4 | /* Rule: a field sunk into a floating panel is no deeper a well than a |
| `stories/dropdown-foot-role.test.js` | 109 | 0.7 | // Rule: a head or a foot holds what its panel's role may hold — a men |
| `stories/dropdown-row-states.test.js` | 309 | 0.6 | // Rule: a dropdown row and a version row show a hover step in both th |
| `stories/dropdown-tag-parity.test.js` | 249 | 0.7 | /* Rule: a dropdown row renders the same whether the page writes it as |
| `stories/elevation.test.js` | 622 | 0.8 | /* Rule: a surface casts a shadow only to say it is HIGHER, and the on |
| `stories/field-actions.test.js` | 518 | 0.1 | /* Rule: a field action is one named glyph at the end of a field (#979 |
| `stories/field-focus.test.js` | 304 | 0.1 | /* Rule: a field that takes keyboard focus keeps its border in the ink |
| `stories/file-drop-ground.test.js` | 88 | 0.4 | /* Rule: the words of the page drop layer stay at 4.5:1 over whatever  |
| `stories/filter-bar-fit.test.js` | 888 | 0.2 | /* Rule: every width floor the kit writes for a dropdown panel is answ |
| `stories/filter-chip-width.test.js` | 346 | 0.0 | /* Rule: a filter chip keeps its width through each key, click and rel |
| `stories/filter-row-edge.test.js` | 370 | 0.8 | /* Rule: chips and Add rest on quiet edges, while Clear has no visible |
| `stories/finance-composition.test.js` | 263 | 0.0 | /* Rule: the Finance Comparison and Pinned selection stories hold at e |
| `stories/forced-colors-regression.test.js` | 274 | 0.1 | // Browser only: Chromium paints forced system colours that JSDOM cann |
| `stories/form-controls-matrix.test.js` | 244 | 0.1 | /* Rule: the controls of a form hold at every size (#987). A Modal, a  |
| `stories/gradient-ink.test.js` | 178 | 0.6 | /* Rule: text that the kit draws in a gradient carries the owner's exc |
| `stories/guideline-specimens.test.js` | 341 | 0.0 | /* Rule: seven guideline specimens from #877 and the Pagination page f |
| `stories/guidelines/iconography.test.js` | 442 | 0.1 | /* Rule: a control goes wordless only for an action on the closed list |
| `stories/guidelines/letter-case.test.js` | 308 | 0.8 | /* Rule: text is never set in capitals by style. The author writes the |
| `stories/guidelines/motion-rule.test.js` | 31 | 0.0 | // The Motion page carries the #900 rule: every visible change of stat |
| `stories/guidelines/overview.test.js` | 155 | 0.1 | /* Rule: the Overview lists every guideline page, and every link it bu |
| `stories/guidelines/refs.test.js` | 487 | 0.7 | // Test-side mapping from guideline rules to their implementation. |
| `stories/hover-paint.test.js` | 286 | 0.8 | // Check that no hover fades its fill, ink or border: a hover change l |
| `stories/link-ink-matrix.test.js` | 188 | 0.1 | /* Rule: a link takes body ink (#1062). A link in running text has an  |
| `stories/load-more-matrix.test.js` | 288 | 0.1 | /* Rule: the LoadMore stories hold at every size (#969). Load more add |
| `stories/measure-tokens.test.js` | 269 | 0.1 | /* Rule: a width comes from a token, never a literal — and the unit pi |
| `stories/motion-coverage.test.js` | 176 | 1.3 | // Check that each discovered state change has motion or a stated exce |
| `stories/motion-missing-element.test.js` | 261 | 0.4 | /* Rule: a published motion helper whose declaration accepts a missing |
| `stories/motion-tokens.test.js` | 366 | 0.1 | /* Rule: a duration in the kit is a token, an easing is a token or `li |
| `stories/nav-cascade.test.js` | 636 | 1.5 | /* Rule: the sidebar rail's repaired declarations must keep reaching t |
| `stories/nav-edge-shade.test.js` | 147 | 0.1 | /* Browser paint regression for both tab appearances and themes at 390 |
| `stories/nav-long-label.test.js` | 343 | 0.0 |  |
| `stories/overlay-css.test.js` | 459 | 0.1 | // What the overlay stylesheets have to say, for the drawer, the comma |
| `stories/pagination-steps.test.js` | 312 | 0.0 | /* Rule: the steps pager's First, Previous and Next are square ghost g |
| `stories/panel-ring-room.test.js` | 631 | 0.7 | // Rule: a menu panel does not cut off its rows' focus ring. // // The |
| `stories/proposed-value.test.js` | 267 | 0.1 | /* Rule: a proposed value's check sets the value and opens no menu, an |
| `stories/rail-ring-room.test.js` | 381 | 2.8 | // Rule: a folded rail does not cut off its rows' focus ring. // // Th |
| `stories/rail-strip-hits.test.js` | 528 | 3.8 | // Rule: a folded rail takes the pointer only where it draws. // // Th |
| `stories/reduced-motion.test.js` | 170 | 0.1 | // Check reduced-motion rules and timer fallbacks for missing end even |
| `stories/reveal-focus.test.js` | 316 | 0.6 | // Rule: a surface the kit reveals and focuses into in the same frame  |
| `stories/ring-carrier.test.js` | 437 | 0.5 | // Rule: the kit's focus ring is ONE declaration, a real outline, and  |
| `stories/row-height.test.js` | 605 | 0.1 | /* Rule: a file drop's file row is a bordered two-line card. The name  |
| `stories/scroll-ring.test.js` | 586 | 2.9 | // What a scroll region's focus indicator IS, resolved from the source |
| `stories/select-chevron.test.js` | 359 | 2.7 | /* Rule: a select draws ONE chevron, anchored to its right edge, in ev |
| `stories/selected-fill.test.js` | 1412 | 5.1 | // Rule: a selected item is marked by a background highlight, and the  |
| `stories/selection-bar.test.js` | 512 | 0.1 | /* Rule: a pick on the selection bar applies at once and the rows stay |
| `stories/shell-rail-ring.test.js` | 34 | 0.1 | // Rule: the page shell's folded rail closes its rows to the strip, so |
| `stories/sidebar-edges.test.js` | 474 | 0.0 | /* Rule: the open sidebar has two columns, and the phone menu keeps th |
| `stories/sidebar-status.test.js` | 226 | 0.0 | /* Rule: a group row with a status keeps working with the keyboard, a  |
| `stories/signal-contrast.test.js` | 1085 | 0.7 | /* Rule: a signal colour's ink clears WCAG AA on the surface it actual |
| `stories/snippet-focus.test.js` | 125 | 0.8 | // Rule: a focused code region inside a Snippet draws ONE indicator, a |
| `stories/snippet-shade.test.js` | 254 | 0.0 | /* Rule: a code block keeps its #800 shape. It stands on its own groun |
| `stories/split-layout.test.js` | 412 | 0.0 | /* Rule: on a split layout, each key and click keeps the focus on a sh |
| `stories/stat-band-fit.test.js` | 297 | 0.0 | /* Rule: a band of three figures keeps one row above 19rem. At the low |
| `stories/story-css.test.js` | 540 | 0.1 | /* Rule: a showcase or component story places kit parts. It does not r |
| `stories/surface-spacing-sweep.test.js` | 222 | 0.1 | /* Browser-only: discover every built Storybook story and measure the  |
| `stories/table-card.test.js` | 424 | 0.0 | /* Rule: a table card keeps the card's 12px corners at the top. A flat |
| `stories/table-edge-shade.test.js` | 326 | 0.0 | /* Rule: a table scroll frame draws no shade on its edges, and a pinne |
| `stories/table-rhythm.test.js` | 204 | 0.1 | /* Rule: the table's row rhythm is steps of the spacing scale. Every p |
| `stories/tap-zone.test.js` | 1755 | 0.2 | /* Rule: below the phone step a coarse pointer gets 44x44 where the la |
| `stories/task-page.test.js` | 592 | 0.0 | /* Rule: the task page holds at every size. Each open part, the query  |
| `stories/theme-submenu-breakpoint.test.js` | 298 | 0.1 | /* Rule: an account menu open in the sidebar closes when the view cros |
| `stories/theme-toggle-scrollbar.test.js` | 54 | 0.1 | /* Rule: the viewport scrollbar's colour follows the theme across repe |
| `stories/three-column.test.js` | 326 | 0.0 | /* Rule: on the three-column page, each key, click, send and move betw |
| `stories/tip-contain.test.js` | 229 | 0.0 | /* Rule: an open readout shows whole, and opening it changes the size  |
| `stories/toast-stack.test.js` | 482 | 0.0 | /* Rule: an undo stack keeps at most three notices, newest at the bott |

## Class 4 — Cannot fail

| File | Lines | Seconds | What it proves |
|---|---|---|---|
| `react/src/smoke.test.ts` | 5 | 0.0 |  |
