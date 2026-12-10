# Dead-code audit

This is a measurement. It removes nothing. It lists dead code and reports totals against the targets.

Method: `npx knip@6.55.0` (not added to package.json) and a CSS selector search. The selector search extracts every class selector and every custom-property name from the shipped sheets. It greps each name across every other sheet and across every source file. The knip run and the selector search both ran on commit `4694b1f3`.

The three app repos were shallow-cloned to `/tmp/apliteni-ui-audit/apps`. Their imports give the app usage. The app repos are `apli.tech`, `finance2.apli.tech` and `handbook`.

## Group 1: dead files

Seven files are dead. Nothing imports or runs them. They are 786 lines together.

| File | Lines | Proof |
|---|---|---|
| `stories/_gallery.js` | 19 | no import of `_gallery` in the repo |
| `stories/lib/accent-paint.js` | 102 | its six exports are imported nowhere; its consumers left in #724 |
| `scripts/evidence/layouts.mjs` | 116 | no README, workflow, test or script names it |
| `scripts/evidence/navigation-scroll.mjs` | 219 | no README, workflow, test or script names it |
| `scripts/evidence/segmented-states.mjs` | 73 | no README, workflow, test or script names it |
| `scripts/evidence/selection.mjs` | 193 | no README, workflow, test or script names it |
| `scripts/evidence/story.mjs` | 64 | no README, workflow, test or script names it |

`stories/lib/accent-paint.js` has one other reference. `scripts/lib/selector-list.test.js:153` lists it as a subject. Remove that entry when the file goes.

## Group 2: dead CSS classes

Three class rules are dead. No sheet, story, doc or guideline page uses them. No test asserts them.

| Class | File:line |
|---|---|
| `.ui-container` | `src/styles/base.css:173` |
| `.ui-card__section--rows-lines` | `src/styles/card.css:340` |
| `.ui-hero__eyebrow` | `src/styles/layout.css:835` |

`.ui-card__section--rows-lines` is the second half of a grouped selector. The first half, `.ui-card--rows-lines`, is live. Remove only the dead half.

## Group 3: dead CSS tokens

Thirty custom properties are dead. No sheet reads them with `var()`. No source file reads them with `getPropertyValue()` or a dataset name. No story, doc or guideline page names them.

`src/tokens/tokens.css` has seven dead tokens.

| Token | Line |
|---|---|
| `--purple-900` | 10 |
| `--purple-700` | 11 |
| `--purple-400` | 13 |
| `--cyan-500` | 14 |
| `--green-500` | 15 |
| `--tracking-normal` | 89 |
| `--tracking-wide` | 90 |

`src/styles/footer.css` has one dead token: `--footer-title` at line 14.

`src/tokens/brand.generated.css` has 22 dead tokens. They are a theme pair that the semantic tokens do not read. The semantic tokens write literal values instead. Removal must go through `apliteni/design-system` and `scripts/sync-brand-tokens.mjs`.

The dead brand tokens are the theme pair. The dark set is `--color-apliteni-theme-dark-{accent,accent-hover,accent-subtle,background,border,border-subtle,surface,surface-raised,text-disabled,text-muted,text-primary}` at lines 99 to 110. The light set is the same names with `-light-` at lines 101 and 111 to 120.

The brand ramps and supporting inks are live. `stories/foundations/BrandPrimitives.stories.tsx` shows them, and `scripts/brand-drift.mjs` reads some. They are not in this list.

The deprecated shadow tokens are not in this list. `--shadow-sm`, `--shadow-md`, `--shadow-lg`, `--shadow-seg` and `--shadow-card` stay published on purpose. `stories/foundations/Elevation.stories.tsx:83` states that a consumer may still read them.

## Group 4: unused exports

Knip reports 91 unused exports and 9 unused exported types. Most are an `export` keyword on a symbol used only inside its own module. Remove the keyword. That saves about one line each. Examples: `wrapName` in `react/src/chart-looks.tsx:183`, `tabKeyIndex` in `react/src/Tabs.tsx:15`, `pileCards` in `react/src/lib/toast-stack.ts:54`.

A few symbols are never used anywhere. `CONTRAST_PARTS` at `react/src/contrast-walk.tsx:166` re-exports the value that `react/src/contrast-parts.ts` already owns. The exports in `stories/lib/bundle-cascade.js`, `stories/lib/drawer-rules.js` and `stories/lib/field-ground.js` are test-helper internals that no gate imports.

Removing exports touches two gates. `src/exports.test.js` and `scripts/react-types.test.js` read the public surface.

## Group 5: knip false positives

Do not remove these.

- `react/src/Dropdown.types.tsx`, `react/src/primitives/Button.types.tsx`, `react/src/SidebarNav.types.tsx`. `tsconfig.types.json` and the type gate read them.
- 21 evidence scripts under `scripts/evidence/`. README or AGENTS.md documents each as a local check.
- `site/build.mjs`. The docs name it as the site build.
- `stories/foundations/sub-themes.d.ts`. It types `sub-themes.js`.
- `@storybook/addon-a11y` in `react/package.json:17` is a duplicate declaration. The root `package.json:81` already declares it. `.storybook/main.js` uses the root one. Remove only the react one.

Knip also lists 126 unlisted dependencies. Almost all are `@storybook/react` and `@storybook/icons` imports in stories and tests. They resolve from the root `node_modules`. They are not dead code.

## Group 6: app usage of public exports

The react entry exports 81 values. Fifty of them are used by at least one app. Thirty-one are used by no app.

Used by no app (31): `Pill`, `CardSection`, `CommandPalette`, `sortTableRows`, `LoadMore`, `PAGE_SIZES`, `DEFAULT_PAGE_SIZE`, `ProposedValue`, `RowIdentity`, `SelectionBar`, `Timeline`, `Wizard`, `FileField`, `CopyButton`, `QuerySearch`, `parseQuery`, `readQuery`, `matchQuery`, `findQueryKey`, `QueryError`, `MovableCard`, `CardSlot`, `SplitLayout`, `Footer`, `Success`, `SuccessCheck`, `SidebarNav`, `TopBar`, `ViewSwitch`, `VersionSwitcher`, `AccountMenu`.

An export with no app use is not dead. The kit may still use it internally. It is a candidate to make internal.

The vanilla entry exports 69 values. Six are used by an app: `icon`, `avatarInitials`, `themeIcon`, `transitionMs`, `playEntrance`, `dropdownSnap`. The other 63 are consumed by the react workspace, not by the apps.

The three apps import this many react symbols: `apli.tech` 45, `finance2.apli.tech` 62, `handbook` 9. The full per-app lists sit in `/tmp/apliteni-ui-audit/apps/app-usage.json`.

## Group 7: tests of candidates and duplicate tests

Tests that must change when a candidate is removed:

- `scripts/lib/selector-list.test.js:153` names `stories/lib/accent-paint.js`. Remove that entry with the file.
- `src/exports.test.js` and `scripts/react-types.test.js` fail if a public export is removed or made internal.
- `src/styles/type-ranks.test.js` governs the type tokens. The dead `--tracking-normal` and `--tracking-wide` are outside its table. Their removal does not touch the test.
- `stories/motion-tokens.test.js` governs only the `--dur-*` vocabulary. None of the dead tokens is inside it.
- The brand tokens are generated. Removing them needs a change in `apliteni/design-system` and a re-sync with `scripts/sync-brand-tokens.mjs`.

No duplicate test was found. Two near-identical sets are intentional. The eight contrast shard files (`contrast.test.tsx` and `contrast-2` through `contrast-8`) are shards of one walk, one part each. The browser half in `stories/*.test.js` and the source half in `src/styles/*.test.js` or `react/src/*.test.tsx` cover different depths, as AGENTS.md states.

## Group 8: slowest 30 files of `npm test`

The run had 2219 tests in 195 files. Wall time was 33.6 seconds.

| File | Time |
|---|---|
| `scripts/tag-on-bump.test.js` | 33.39s |
| `stories/badge-tones.test.js` | 15.08s |
| `src/styles/muted-ink.test.js` | 7.90s |
| `scripts/icon-size-surfaces.test.js` | 6.98s |
| `stories/selected-fill.test.js` | 4.65s |
| `src/styles/card-bleed.test.js` | 4.45s |
| `src/styles/table.test.js` | 3.77s |
| `stories/rail-strip-hits.test.js` | 3.44s |
| `scripts/release-publish.test.js` | 3.14s |
| `src/styles/dropdown-trigger-edge.test.js` | 3.02s |
| `stories/scroll-ring.test.js` | 2.58s |
| `src/styles/filter-bar.test.js` | 2.48s |
| `scripts/react-types.test.js` | 2.45s |
| `stories/select-chevron.test.js` | 2.41s |
| `stories/rail-ring-room.test.js` | 2.41s |
| `src/styles/stat.test.js` | 2.08s |
| `stories/storybook-redirects.test.js` | 1.85s |
| `src/styles/table-focus.test.js` | 1.82s |
| `src/styles/dropdown-panel.test.js` | 1.68s |
| `scripts/packaging.test.js` | 1.68s |
| `scripts/font-loading.test.js` | 1.60s |
| `src/styles/form-control-size.test.js` | 1.38s |
| `scripts/lib/icon-cascade.test.js` | 1.34s |
| `scripts/icon-size-react.test.js` | 1.34s |
| `stories/nav-cascade.test.js` | 1.28s |
| `src/exports.test.js` | 1.27s |
| `src/styles/icon-size.test.js` | 1.26s |
| `src/styles/button-glyph.test.js` | 1.21s |
| `src/styles/check-partial.test.js` | 1.19s |
| `site/segmented.test.js` | 1.13s |

## Group 9: slowest 30 files of `npm test -w react`

The run had 7775 tests in 140 files. Wall time was 266 seconds.

| File | Time |
|---|---|
| `react/src/a11y.test.tsx` | 16.85s |
| `react/src/inline-link-ring.test.tsx` | 10.37s |
| `react/src/Dropdown.badges.test.tsx` | 9.59s |
| `react/src/contrast-6.test.tsx` | 4.72s |
| `react/src/contrast-5.test.tsx` | 4.51s |
| `react/src/DatePicker.test.tsx` | 4.47s |
| `react/src/contrast-8.test.tsx` | 4.44s |
| `react/src/field-ground.test.tsx` | 4.42s |
| `react/src/contrast-4.test.tsx` | 4.11s |
| `react/src/contrast-7.test.tsx` | 4.09s |
| `react/src/Dropdown.test.tsx` | 4.02s |
| `react/src/contrast-3.test.tsx` | 3.78s |
| `react/src/sign-in-flow.test.tsx` | 3.75s |
| `react/src/contrast.test.tsx` | 3.69s |
| `react/src/contrast-2.test.tsx` | 3.34s |
| `react/src/link-underline.test.tsx` | 1.93s |
| `react/src/Chart.test.tsx` | 1.89s |
| `react/src/focus-ring.test.tsx` | 1.87s |
| `react/src/stat-basis.test.tsx` | 1.81s |
| `react/src/DataTable.test.tsx` | 1.68s |
| `react/src/Tasks.test.tsx` | 1.64s |
| `react/src/demo-images.test.tsx` | 1.47s |
| `react/src/field-zoom.test.tsx` | 1.46s |
| `react/src/Chart.contrast.test.tsx` | 1.10s |
| `react/src/filter-selected-mark.test.tsx` | 1.03s |
| `react/src/guidelines.test.tsx` | 0.85s |
| `react/src/KeyValueList.test.tsx` | 0.85s |
| `react/src/QuerySearch.test.tsx` | 0.77s |
| `react/src/dashboard-cards.test.tsx` | 0.68s |
| `react/src/Notifications.test.tsx` | 0.55s |

## Group 10: totals against targets

Measured line counts, build outputs excluded:

| Area | Non-test | Test |
|---|---|---|
| `src` | 12,800 | 14,056 |
| `react/src` | 22,888 | 29,934 |
| `stories` | 14,747 | 34,479 |
| `scripts` | 10,979 | 8,763 |
| `site` | 3,803 | 980 |
| `.storybook` | 855 | 0 |
| Total | 66,072 | 88,212 |

Target for kit code: 62,900 to 50,300 lines, a cut of 12,600. The closest measured set to the 62,900 baseline is `src` plus `react/src` plus `stories` plus `scripts`, which is 61,414 non-test lines. The same set must fall to about 49,100 for a 20 percent cut.

Target for tests: 20 percent fewer. Measured test lines are 88,212. Twenty percent fewer is 70,570, a cut of 17,642.

Target for CI: 7 to 5 minutes. Local test wall time is 33.6 seconds for `npm test` and 266 seconds for `npm test -w react`. That is about 5 minutes of test time. The rest of the CI minute is build and setup.

The dead code found here is small: 786 file lines, 3 class rules, 30 tokens and 91 export keywords. It does not reach the 12,600-line target by itself. The remaining cut must come from showcases, stories and tests, not from dead code alone.

## Commands and results

- `npx knip@6.55.0`: 33 unused files, 91 unused exports, 9 unused exported types, 1 unused devDependency, 126 unlisted dependencies. This file separates the true findings from the false positives.
- CSS selector search: a script extracted every class selector and custom-property name, then grepped each name across the other sheets and the source files. It found 3 dead classes and 30 dead tokens.
- `npm test` with a timing reporter: 2219 tests in 195 files, wall 33.6 seconds.
- `npm test -w react` with a timing reporter: 7775 tests in 140 files, wall 266 seconds.
- `gh repo clone` of `apliteni/apli.tech`, `apliteni/finance2.apliteni.tech` and `apliteni/handbook` on their default branch: the import lists that give Group 6.
