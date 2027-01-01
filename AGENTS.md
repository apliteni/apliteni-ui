# Agent rules

Human setup is described in [README.md](README.md#contribute). Before changing
components, read [foundations](docs/foundations.md), [components](docs/components.md)
and the [guidelines](guidelines/INDEX.md).

## Design review

A design review of this repository takes its system from this file. The declared system is the kit.
It has four parts. These are [foundations](docs/foundations.md), [components](docs/components.md),
the [guidelines](guidelines/INDEX.md) and the token files that the package exports as `./tokens`,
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

Before handoff, run both `make check` and `make check-slow`, with `jq` installed. CI runs no tests, so
these two targets are the only full run. Each check runs in exactly one of them:

- `make check` runs the fast checks: `npm test` and `node site/build.mjs`. The owner's limit for it is
  60 seconds.
- `make check-slow` runs `npm run test:slow`, `npm test -w react`, `npm run build-storybook`, the built
  sidebar order check and the kit rule check. The kit rule check needs `UI_PLAYWRIGHT`.

The site build copies `storybook-static` only when it exists. To check that copy too, run
`make check-slow` before `make check`.

`npm run test:slow` runs the kit test files that the `SLOW` list in `scripts/kit-tests.mjs` names.
`npm test` runs all other kit test files. If `make check` gets near its limit, move the slowest file of
its speed report to that list. Stage new files first so git-based tests can find them, and add a new
test directory to `TREES` in `scripts/kit-tests.mjs`.
`npm test` needs `react/dist`. `npm ci` builds it through the root `prepare` script. If your
checkout was installed without that script, run `npm run build` first. Otherwise
`scripts/packaging.test.js` and `site/segmented.test.js` fail at stories/lib/react-markup.js:54
`react/dist is not built`.

While you work, run `node --test <file>` for the files you changed. Run both suites once
for the pull request, on a Linux host where you have one. Each suite ends with
a speed report that prints WARN lines for slow files and for a suite over its budget. The
budgets live in `scripts/slow-tests.mjs`. A warning never fails the run, and the kit suite
is over its budget on purpose until the speed PR lands. Keep a suite inside its budget by
making its slowest tests faster. Do not serialise the machine's test runs behind a lock.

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

## Check the reading bar rows locally

Before opening a PR that changes the reading bar's rows or the `--ui-app-top` rules in
`src/styles/topbar.css`, measure them in a real browser:
`UI_PLAYWRIGHT=… READING_ROWS=1 node --test src/styles/topbar-reading.test.js`
Report the result in the PR. CI skips this check because Playwright is not a dependency.

## Check the pager scroll locally

Before opening a PR that changes the pager's focus return, `scrollOnPageChange`, or the focus
reveal of a table in a card, build Storybook with `npm run build-storybook`. Then run:
`UI_PLAYWRIGHT=… PAGER_SCROLL=1 node --test stories/pager-scroll.test.js`
Report the result in the PR. CI runs only its source half because Playwright is not a dependency.

## Check the setting rows locally

Before opening a PR that changes the setting rows of `KeyValueList`, run its device walk in a real
browser on a fresh `npm run build-storybook`:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js KV_SETTINGS=phone node --test stories/kv-settings.test.js`
`KV_SETTINGS=phone` runs the phone in portrait and landscape. `KV_SETTINGS=full` adds the iPad, the
ten review sizes, the Galaxy Z fold and flip devices and the iPhone Duo. Set `UI_CHROME` when the
Chromium of that Playwright is not installed. The walk reads Chromium only, in the light theme with
the default accent. Report the result in the PR. CI skips this check because Playwright is not a
dependency.

## Check the choice cards locally

Before opening a PR that changes `ChoiceCard` or `ChoiceCards`, run its device walk in a real
browser on a fresh `npm run build-storybook`:
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js CHOICE_CARD=phone node --test stories/choice-card.test.js`
`CHOICE_CARD=phone` runs the phone in portrait and landscape. `CHOICE_CARD=full` adds the iPad, the
ten review sizes, the Galaxy Z fold and flip devices and the iPhone Duo. Set `UI_CHROME` when the
Chromium of that Playwright is not installed. The walk reads Chromium only, in the light theme with
the default accent. Report the result in the PR. CI skips this check because Playwright is not a
dependency.

## Check the theme button locally

Before opening a PR that changes the Storybook globals in `.storybook/preview.js` or the toolbar
theme button, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… THEME_TOGGLE=1 node --test stories/theme-toggle.test.js`.
It clicks the button from Dark to Light and back, and checks the story's theme after each click.
Report the result in the PR. CI runs only its source half in `react/test/preview-globals.test.js`,
because Playwright is not a dependency. It checks Chromium only, one story, the default accent and
a laptop viewport.

## Check the banner close locally

Before opening a PR that changes the Callout banner or its close, close it in a real browser:
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js CALLOUT_BANNER=1 node --test stories/callout-banner.test.js`.
It closes the banner by key, by pointer and under reduced motion at the 10 PR sizes, on the
iPhone Duo inner screen of 890×626 and on the
Galaxy Z Fold 7, Fold 7 Cover, Flip 7 and Flip 7 Cover. `CALLOUT_BANNER=phone` runs the phone
in portrait and landscape only. Report the result in the PR. CI skips this check because
Playwright is not a dependency.
It checks Chromium only, in the light theme with the default accent. The banner holds no focus,
so Escape does nothing to it. The story has no fixed element. `onCLS` leaves out a shift within
500ms after an input, so the layout-shift check covers the load and the page at rest.

## Check the bookmarks locally

Before opening a PR that changes the bookmark button of `AppShell` or the Bookmarks group of
`SidebarNav`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js BOOKMARKS=1 node --test stories/bookmarks.test.js`.
It adds, removes and restores a bookmark by key, by pointer and under reduced motion, on the same
devices as the banner walk. `BOOKMARKS=phone` runs
the phone in portrait and landscape only. Set `UI_CHROME` when the Chromium of that Playwright is
not installed. Report the result in the PR. CI skips this check because Playwright is not a
dependency.
The walk itself checks Chromium only, in the light theme with the default accent. `onCLS` leaves out a shift
within 500ms after an input, so the layout-shift check covers the load and the page at rest. It
compares a fixed element at its centre line and its anchored edge, because the toast stack grows up
from its bottom and a tooltip centres its new text.

## Check the rule start dialog locally

Before opening a PR that changes the Rule start showcase, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js RULE_START=1 node --test stories/rule-start.test.js`.
It opens the dialog, chooses a start, writes a sentence, opens the form, goes back and creates the
rule by key, by pointer and under reduced motion. It runs at the 10 PR sizes, on the iPhone Duo inner
screen of 890×626, on the iPad Pro 11 in portrait and landscape, and on the Galaxy Z Fold 7, Fold 7
Cover, Flip 7 and Flip 7 Cover. `RULE_START=phone` runs the phone in portrait and landscape only.
Set `UI_CHROME` when the Chromium of that Playwright is not installed. Report the result in the PR.
CI skips this check because Playwright is not a dependency.
It checks Chromium only, in the light theme with the default accent. `onCLS` leaves out a shift
within 500ms after an input, so the layout-shift check covers the load and the page at rest.

## Check the project drawer locally

Before opening a PR that changes the Project drawer showcase or the current row of `DataTable`, run
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js PROJECT_DRAWER=1 node --test stories/project-drawer.test.js`.
It closes the drawer, opens a record from the list, sends a comment and closes with Escape, by key,
by pointer and under reduced motion. It checks the selected fill of the current row, the page scroll
place before the open, while open and after the close, and the focus on the row after the close. At
390×844 and 1280×800 it scrolls the drawer body to its end and checks that the head and the foot do
not move. It also runs axe at the load and on the list. It runs on the same devices as the rule start
walk. `PROJECT_DRAWER=phone` runs the phone in portrait and landscape only. Set `UI_CHROME` when the
Chromium of that Playwright is not installed. Report the result in the PR. CI skips this check
because Playwright is not a dependency.
It checks Chromium only, in the light theme with the default accent. `onCLS` leaves out a shift
within 500ms after an input, so the layout-shift check covers the load and the page at rest.

## Check the split dialog locally

Before opening a PR that changes the split form of `Modal`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js SPLIT_DIALOG=1 node --test stories/split-dialog.test.js`.
It opens the Explanation story of `Modal` and closes it with Got it, Close and Escape, by key, by
pointer and under reduced motion. At each step it checks the place of the picture, the type of the
labels and the values, and the tap layers to a coarse pointer. It runs at the same sizes and devices
as the rule start check. `SPLIT_DIALOG=phone` runs the phone in portrait and landscape only. Set
`UI_CHROME` when the Chromium of that Playwright is not installed. Report the result in the PR. CI
skips this check because Playwright is not a dependency. It checks Chromium only, in the light theme
with the default accent.

## Check the account window focus locally

Before opening a PR that changes the screens or the focus of `AccountWindow`, run
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js ACCOUNT_WINDOW=1 node --test stories/account-window-focus.test.js`.
It opens the Playground story of `AccountWindow`, by key, by pointer and under reduced motion. Where
the window shows one screen, it presses Sections and then Security. Wider, it presses Security in the
rail. Then Escape closes the window. At each step it checks that the focus is on a shown control
inside the window, that no fixed element moves more than 1px, that the layout shift stays below 0.1
and that the page does not scroll sideways. In the Long name and email story, it opens the readout of
the cut name and of the cut email by Tab, by hover and by touch. The first Escape must close only the
readout, and the next Escape the window. It checks that the readout shows the full text inside its box
and inside the view, and that it opens above both lines, or below both when there is no room above. At
820×1180 and 1280×800, in both themes, it checks that the navigation column is as wide as its section
rows plus its padding, for a short and a long reader. At 390×844 too, it checks that the readout covers no
line, that the ring of a line does not cross the other line, that each line has a target of at least 24px,
and that the rings of the lines and of the window reach 3:1. It adds its values to
`ui-evidence/report.json` as `accountWindow`, and pictures beside it. `node scripts/kit-rules.mjs` writes
that file again, so run the walk after it. It runs on the devices of the rule start
dialog check. `ACCOUNT_WINDOW=phone` runs the phone in portrait and landscape only. Set `UI_CHROME` when the Chromium of that Playwright is not installed. CI skips this
check because Playwright is not a dependency. It checks Chromium only, in the light theme with the
default accent.

## Check the popover focus locally

Before opening a PR that changes `Popover` or its stories, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js POPOVER=1 node --test stories/popover-focus.test.js`.
It opens the Full ink when opened story of `Popover`, by key, by pointer and under reduced motion. It
presses Retry, Archive and Mark all read, and then Escape closes the panel. At each step it checks that
the focus is on a shown control inside the panel, that the panel stays inside the view, that no fixed
element moves more than 1px, that the layout shift stays below 0.1 and that the page does not scroll
sideways. A fixed element can grow from its bottom edge, as the toast stack does, so the check compares
the edge that stays. It runs at the sizes of the account window check and on the Galaxy Z Fold 7 and
Flip 7 and their cover screens. `POPOVER=phone` runs the phone in portrait and landscape only. Set
`UI_CHROME` when the Chromium of that Playwright is not installed. CI skips this check because
Playwright is not a dependency. It checks Chromium only, in the light theme with the default accent.

## Check the cut options locally

Before opening a PR that changes the rows of `Dropdown`, `Popover` or `QuerySearch`, or the readout of
a cut option, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js DROPDOWN_READOUT=1 node --test stories/dropdown-readout.test.js`.
It opens the Cut options story of `Dropdown width`: a menu, a select, a multiple select and a search
panel, by key and by mouse or touch. It also opens the cut row in the Full ink when opened story of
`Popover` and the cut suggestion in the Search Values story of the Tasks showcase. The phone, the
tablet and the laptop run in light, in dark with reduced motion, and in forced colours. The other
devices run in light. It checks that no option moves and that
the panel keeps its size. After a pick, the open multiple select can change its height by 1px, because
the kit measures the half row again. It checks that the readout shows the full text inside the view and
covers no trigger and no search field. It checks that the readout is 8px from its option, also when
ArrowDown is pressed 2 times while the panel still opens. A readout at the edge of the view can be
nearer. It checks that the readout is above its option, or below it when there is no room above or when
it would cover the trigger or the search field. It checks the pick, the long press, both Escapes, the focus,
sideways scroll, layout shift and fixed elements. In the Tasks showcase, the layout shift counts from
the end of the load. It runs on the devices of the popover focus check.
`DROPDOWN_READOUT=phone` runs the phone in portrait and landscape only. Set `UI_CHROME` when the
Chromium of that Playwright is not installed. Report the result in the PR. CI skips this check because
Playwright is not a dependency. It checks Chromium only, with the default accent, and it sends touch
events, not a real finger.

## Check the pinned row locally

Before opening a PR that changes the `pinned` row or the `logo` mark of `Dropdown`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js DROPDOWN_PINNED=1 node --test stories/dropdown-pinned.test.js`.
It opens the Pinned row, Pinned row without search and Several people stories of `Dropdown pinned row and logos`, by
key, by pointer or touch, in dark with reduced motion, and in dark with forced colours. In forced colours it checks
that only the search cursor row has a 2px edge in `Highlight`, not the 1px of a hovered row. On a chosen row with the
cursor it checks a 2px `HighlightText` line with the `Highlight` fill on both sides. It checks that only a chosen row
has that fill, and that the edge of a mark is `HighlightText` on it and `CanvasText` on any other row. It does not
check the dashed ring of a row that is not chosen. In each run it checks that no row text moves with
the cursor. In Several people it moves the cursor over the
chosen rows, clears one, and checks that the panel stays open. With a search, it goes to the pinned row with no text, with
a text that matches and with a text that matches no row. It picks the row, and closes the panel with Escape. It checks
that the pinned row is whole, inside the panel and under the list, that the list scrolls and the pinned row does not,
that the focus stays in the panel, and that Escape and a pick give the focus to the trigger. It checks that the pinned
row stands 6px from the panel edge and that the line stands 5px under the list. It checks that the page does not
scroll sideways, that the layout shift stays below 0.1 and that a fixed element moves at most 1px. It runs axe on each
open panel. In the Product logos,
Letter logo chosen, Small marks and Ghost marks stories it checks that each mark is 24px square, that a mark in a ghost
trigger starts on the text edge, and that a mark stands in the middle of a 32px trigger. It checks that each trigger of
the last two stories has a 44px tap layer to a coarse pointer. It checks that the square of a letter logo is at least
1.1:1 on the panel, on an active row, on a row under the pointer, and on the trigger at rest, under the pointer, pressed
and open. It runs on the devices of the popover focus check. `DROPDOWN_PINNED=phone` runs the phone in portrait and landscape
only. Set `UI_CHROME` when the Chromium of that Playwright is not installed. Report the result in the PR. CI skips this
check because Playwright is not a dependency. It checks Chromium only, with the default accent.

## Check the repositories dialog locally

Before opening a PR that changes the Edit repositories showcase, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js EDIT_REPOSITORIES=1 node --test stories/edit-repositories.test.js`.
It adds, types, removes, saves, cancels and closes with Escape by key, by pointer and under reduced
motion, on the same devices as the banner walk and on a tablet in landscape. `EDIT_REPOSITORIES=phone`
runs the phone in portrait and landscape only. Report the result in the PR. CI skips this check because
Playwright is not a dependency.
It checks Chromium only, in the light theme with the default accent. After Remove the dialog does not
move the focus, so the walk checks that the focus stays where the browser puts it and that Tab returns
it to the dialog.

## Check the band switches locally

Before opening a PR that changes the Product switch or Business switch showcase, or the band control
of `AppShell`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js BAND_SWITCHES=1 node --test stories/band-switches.test.js`.
It picks a product and a business by key, by pointer and under reduced motion, in the side band or
in the menu drawer. It checks that a product pick closes the drawer, that a business pick keeps it
open, that Sign out in the drawer's account menu closes the drawer, that the new dot goes with no
tile moving, and that each switch has a 44px tap layer to a coarse pointer. It runs on the devices of the rule start dialog check. `BAND_SWITCHES=phone` runs
the phone in portrait and landscape only. CI skips this check because Playwright is not a
dependency. It checks Chromium only, in the light theme with the default accent.

## Check the payout setup locally

Before opening a PR that changes the Payout setup showcase or the step states of `Wizard`, run
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js PAYOUT_SETUP=1 node --test stories/payout-setup.test.js`.
It opens the blocked step, presses Upload, presses Escape, opens the Check step and presses Edit
Business, by key, by pointer and under reduced motion. It checks that the steps take the full width
of the card, that the waiting step shows Sent and Reference with no wrap, that the focus stays in
the steps, that the open step is the current step, and that each button of the wizard has a 44px
target to a coarse pointer. It runs on the devices of the rule start dialog check.
`PAYOUT_SETUP=phone` runs the phone in portrait and landscape only. Set `UI_CHROME` when the
Chromium of that Playwright is not installed. Report the result in the PR. CI skips this check
because Playwright is not a dependency. It checks Chromium only, in the light theme with the
default accent. The steps hold no overlay, so Escape changes nothing.

## Check the chart in a table row locally

Before opening a PR that changes the `inline` look of the `line` chart or the `focusable` option of
`Chart`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js CHART_INLINE=1 node --test stories/chart-inline.test.js`.
It opens a readout by key and by pointer, and closes it with Escape. It checks that Tab skips a chart
with `focusable={false}`, that a tap and a key leave no focus on it, that the readout covers no part
of the 24px chart, and that each table row stays at most 60px high. It runs at the 10 PR sizes,
on the iPhone Duo inner screen of 890×626, on the iPad Pro 11 in portrait and landscape, and on the
Galaxy Z Fold 7, Fold 7 Cover, Flip 7 and Flip 7 Cover. `CHART_INLINE=phone` runs the phone in
portrait and landscape only. Report the result in the PR. CI skips this check because Playwright is
not a dependency. It checks Chromium only, in the light theme with the default accent.

## Check the row cards locally

Before opening a PR that changes `RowCard`, `RowCardList` or `src/styles/row-card.css`, run
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js ROW_CARD=1 node --test stories/row-card.test.js`.
It opens the Payout methods story by key, by pointer and under reduced motion, each once more in
forced colours. It checks the Tab stops, the kit focus ring, Enter, Escape, a click on the row that
is not available, the hover shadow where the device has hover, and the press. In forced colours, a
hovered or pressed row must show the 2px `Highlight` outline in place of the shadow and the accent
edge. After each step it checks that each row is as
wide as its list and at least 44px high, that no page scrolls sideways, that `onCLS` stays below
0.1 and that a fixed element moves at most 1px. It runs on the devices of the rule start dialog
check. `ROW_CARD=phone` runs the phone in portrait and landscape only. Set `UI_CHROME` when the
Chromium of that Playwright is not installed. Report the result in the PR. CI skips this check
because Playwright is not a dependency. It checks Chromium only, in the light theme with the
default accent. The rows hold no overlay, so Escape changes nothing.

## Check the board lanes locally

Before opening a PR that changes the board lane or the Board of the Tasks showcase, run
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js BOARD_LANES=1 node --test stories/board-lanes.test.js`.
It moves a card by Move to with the keyboard, by mouse drag, and by a long press and drag on
touch, where Escape stops the drag. After the mouse drop, Enter opens the card menu and Escape
closes it. Under reduced motion and forced colours it moves the card by
keys again. It checks that each lane has the kit fill, corner and padding, holds no text, is at
least 128px high and ends at the bottom of the tallest column. It checks that an empty column
shows the count 0, that only the lane under the card shows the dashed accent edge, and that in
forced colours each lane shows a 1px edge. During each drag it checks that the source slot shows a
dashed 1px edge of at least 3:1 on its lane, in light and dark. After each step it checks that a fixed element moves
at most 1px, that `onCLS` stays below 0.1 and that the page does not scroll sideways. It runs on
the devices of the rule start dialog check. `BOARD_LANES=phone` runs the phone in portrait and
landscape only. Set `UI_CHROME` when the Chromium of that Playwright is not installed. Report the
result in the PR. CI skips this check because Playwright is not a dependency. It checks Chromium
only, in the light theme with the default accent, except the source slot check.

## Check the tile walk locally

Before opening a PR that changes `Tile`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js TILE_WALK=1 node --test stories/tile.test.js`.
It opens the setup of a tile, turns the rule on, opens it again and closes it with Escape, by key,
by pointer, and under reduced motion with forced colours, where it holds the pointer down and checks
the Highlight outline of the pressed tile. It runs at the 10 PR sizes, on the iPhone Duo inner screen of
890×626, on the iPad Pro 11 in portrait and landscape, and on the Galaxy Z Fold 7, Fold 7 Cover,
Flip 7 and Flip 7 Cover. `TILE_WALK=phone` runs the phone in portrait and landscape only.
Set `UI_CHROME` when the Chromium of that Playwright is not installed. Report the result in the PR.
CI skips this check because Playwright is not a dependency.
It checks Chromium only, in the light theme with the default accent. `onCLS` leaves out a shift
within 500ms after an input, so the layout-shift check covers the load and the page at rest.

## Check the assistant dock walk locally

Before opening a PR that changes `AssistantDock`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js ASSISTANT_DOCK=1 node --test stories/assistant-dock.test.js`.
On the page, it sends a question, waits for the whole answer, opens History and closes it with
Escape. In the corner window, it opens the window, sends, stops, closes it with Escape, opens it
again and closes it with Collapse. It does this by key, by pointer and under reduced motion. It runs
at the 10 PR sizes, on the iPhone Duo inner screen of 890×626, and on the Galaxy Z Fold 7, Fold 7
Cover, Flip 7 and Flip 7 Cover. `ASSISTANT_DOCK=phone` runs the phone in portrait and landscape only.
Set `UI_CHROME` when the Chromium of that Playwright is not installed. Report the result in the PR.
CI skips this check because Playwright is not a dependency.
It checks Chromium only, in the light theme with the default accent. It reads the page after the
fonts load and after each animation ends, so a fixed element is compared at rest.

## Check the coachmark walk locally

Before opening a PR that changes `Coachmark`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js COACHMARK_WALK=1 node --test stories/coachmark.test.js`.
It closes the tip by key with Escape from the tip, by pointer with Close, and under reduced motion.
It checks that the tip takes no focus, that Close is the next Tab stop after the part, that the focus
goes back to the part, that the line meets the middle of the part, that the tip covers nothing, and
that the dot pulses in the accent, but not under reduced motion. It also checks the width of the tip,
that the dot leaves the focus ring of the part whole, that the line still shows in the first frame of
the close, and that the line reaches 3:1 at 1x in both themes and the 4 accents. It runs at the 10 PR sizes, on the
iPhone Duo inner screen of 890×626, on the iPad Pro 11 in portrait and landscape, and on the Galaxy Z
Fold 7, Fold 7 Cover, Flip 7 and Flip 7 Cover. `COACHMARK_WALK=phone` runs the phone in portrait and
landscape only. Set `UI_CHROME` when the Chromium of that Playwright is not installed. Report the
result in the PR. CI skips this check because Playwright is not a dependency.
It checks Chromium only, in the light theme with the default accent. `onCLS` leaves out a shift
within 500ms after an input, so the layout-shift check covers the load and the page at rest.

## Check the focus mark locally

Before opening a PR that changes the focus ring tokens or a focus rule, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js FOCUS_MARK=1 node --test stories/focus-mark.test.js`.
It moves the focus by Tab to the md and lg input, the sm search field, a button, an invalid input,
a filter chip, a switch, a tab and a table row. It checks that each one draws a 2px solid ring in the
accent at the offset of its kind, and that focus does not move or resize the part. It opens the chip
menu with ArrowDown, checks that the menu holds the focus, closes it with Escape and checks that the
chip gets its ring back. It checks that a pointer click on a tab shows no ring. It does this in both themes, each once more in forced colours. After each step it
checks that no page scrolls sideways, that `onCLS` stays below 0.1 and that a fixed element moves at
most 1px. It runs at the 10 PR sizes, on the iPhone Duo inner screen of 890×626, and on the Galaxy Z
Fold 7, Fold 7 Cover, Flip 7 and Flip 7 Cover. `FOCUS_MARK=phone` runs the phone in portrait and
landscape only. Set `UI_CHROME` when the Chromium of that Playwright is not installed. Report the
result in the PR. CI skips this check because Playwright is not a dependency. It checks Chromium only,
with the default accent.

## Check the selected rows locally

Before opening a PR that changes the paint of a table row or a row box, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js SELECTED_ROW_FILL=1 node --test stories/selected-row-fill.test.js`.
It checks that a checked row and a checked target row take the accent tint in each table look, at rest
and under the pointer, and that a current row keeps the grey fill. It checks the accent fill, edge and
mark of a checked row box. It ticks and clears a row box in each table of the Row states story of
`DataTable`, by key and by pointer or touch, in both themes. At each step it checks the tint, the focus,
sideways scroll, layout shift and fixed elements. It runs at the 10 PR sizes, on the iPhone Duo inner
screen of 890×626, on the iPad Pro 11 in portrait and landscape, and on the Galaxy Z Fold 7, Fold 7
Cover, Flip 7 and Flip 7 Cover. `SELECTED_ROW_FILL=phone` runs the phone in portrait and landscape
only. Set `UI_CHROME` when the Chromium of that Playwright is not installed. Report the result in the
PR. CI skips this check because Playwright is not a dependency. It checks Chromium only, with the
default accent.

## Check the month tints locally

Before opening a PR that changes the `--heat-*` tokens, the row hover of a table or the month table of the
Dense tables guideline, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js MONTH_TINTS=1 node --test stories/month-tints.test.js`.
It reads the pixels of each tint on a hovered row in four table looks and both themes, and checks that a
tint painted as a background image is refused. At 1280×800 it hovers the row of the selected cell. The cell
must keep `--selected-fill` in both themes, and `Highlight` with `HighlightText` in forced colours. At
390×844, 820×1180 and 1280×800, in both themes, it measures the tints, the selected cell, the unit, the right
edge and the numerals of each amount, the type size, each month column, and the table and its frame. A wrong
value of each one must fail. Then it opens the month table by key, by pointer or touch, and in reduced motion
with forced colours. It checks the three tints, the selected cell, the held row, the focus, Escape, sideways
scroll, layout shift and fixed elements. It runs at the 10 PR sizes, on the tablet in landscape, on the
iPhone Duo inner screen of 890×626, and on the Galaxy Z Fold 7, Fold 7 Cover, Flip 7 and Flip 7 Cover.
`MONTH_TINTS=phone` limits this device part to the phone in portrait and landscape. Set `UI_CHROME` when the
Chromium of that Playwright is not installed.
The walk adds its values to `ui-evidence/report.json` as `monthTable`. `node scripts/kit-rules.mjs` writes
that file again, so run the walk after it. Report the result in the PR. CI skips this check because
Playwright is not a dependency. It checks Chromium only, with the default accent. A dense cell is 13px and a
cell of normal density is 15px. The check holds the month cells to 13px, `--text-sm`, the small text rank of
the rule, and it records both sizes.

## Check the day grid pictures locally

Before opening a PR that changes the day grid pictures of the Charts guideline, run
`npm run build-storybook`, then `UI_PLAYWRIGHT=… DAY_GRID=1 node --test stories/day-grid.test.js`.
It measures the day target, the shades, the open day outline, the names and the total at 390×844,
820×1180 and 1280×800, in both themes, and adds them to `ui-evidence/report.json` as `dayGrid`. Run it
after `node scripts/kit-rules.mjs`, which writes that file again. Set `UI_CHROME` when the Chromium of that
Playwright is not installed. Report the result in the PR. CI skips this check because Playwright is not a
dependency. It checks Chromium only, with the default accent, and presses nothing.

## Check the selection bar locally

Before opening a PR that changes `SelectionBar`, run `npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js SELECTION_BAR=1 node --test stories/selection-bar.test.js`.
It opens the Selected rows showcase. In both themes it checks that the bar has the ground, the drop
shadow and the height of a floating bar, with no edge, and that it is a pill on one line. It checks that the
count is plain semibold `--text` and that each word on the bar reaches 4.5:1. It checks one line,
hidden from a screen reader, with the same token step to Clear and to the first action. At 560px and
below it checks that the bar fills its room and shows Clear, the first action and More. The phone
and the laptop also run the four accents. Then it walks the bar by key, by pointer or touch, and
under reduced motion. By key it goes by Tab to Clear, which wears the page's focus ring, then to
Status. ArrowDown opens the list, the first Escape closes it, and the second clears the selection.
By pointer it picks Ready from Status, checks the notice, checks that More lists each hidden action
by name, and presses Clear. After each step it checks that no page scrolls sideways, that `onCLS`
stays below 0.1, and that the bar and each fixed element move at most 1px. The notice stack follows
the bar down when the bar goes, so the last step leaves it out. The walk runs at the 10 PR sizes, the
tablet in landscape, the iPhone Duo inner screen of 890×626, and the Galaxy Z Fold 7, Fold 7 Cover,
Flip 7 and Flip 7 Cover. `SELECTION_BAR=phone` runs the phone in portrait and landscape only. Set
`UI_CHROME` when the Chromium of that Playwright is not installed. Report the result in the PR. CI
skips this check because Playwright is not a dependency. It checks Chromium only.

## Check the reduced-motion first frame locally

Before opening a PR that changes the reduced-motion net in `src/styles/reduced-motion.css`, run
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… REDUCED_MOTION=1 node --test stories/reduced-motion-walk.test.js`.
It opens the Modal Playground under `prefers-reduced-motion: reduce` and checks that the panel and
the focused field's ring show their final state in the first painted frame, not the start state a
`transition-duration: 0.01ms` net would paint. `REDUCED_MOTION=phone` runs the phone in portrait
only. Report the result in the PR. CI skips this check because Playwright is not a dependency.
It checks Chromium only, in the light theme with the default accent.

## Check the supplier drawer locally

Before opening a PR that changes the `xl` size of `Drawer`, the `parent` head of `DataTable`, the
one-line toolbar on a phone, the medium form or the Supplier drawer showcase, run
`npm run build-storybook`, then
`UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js SUPPLIER_DRAWER=1 node --test stories/supplier-drawer.test.js`.
It loads all rows, scrolls the drawer body, opens the terms form and closes both drawers with Escape, by
key, by pointer and under reduced motion. It checks that the panel is 860px or the screen width, that the
head meets the drawer header, that only the table moves sideways, that the body has no sideways room when
the table fits, that Load more and the total never show together, and that each control of the form is
36px high with a 44px tap layer to a coarse pointer. Then it opens the Toolbar: search and one filter
story of `SearchField`, opens the status menu, closes it with Escape and picks a long status. It checks
that the field and the menu button stay on one line, that a long value and the placeholder end in an
ellipsis on a phone, that the open menu is whole and inside the view, and that Escape gives the focus back.
It runs axe at each load, with all rows and on the form. At 390, 820 and 1280px it checks that the
tables in the pictures of the Drawers guideline fit their frames. It runs on the devices of the rule start dialog check.
`SUPPLIER_DRAWER=phone` runs the phone in portrait and landscape only. Set `UI_CHROME` when the
Chromium of that Playwright is not installed. Report the result in the PR. CI skips this check because
Playwright is not a dependency. It checks Chromium only, with the default accent: the pointer run in
the dark theme, the other two in the light theme.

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
colour value of its own. A checked table row is the one exception: it mixes `--accent` into the
table ground by `--row-selected-tint`, also only in `src/tokens/tokens.css`.
`stories/selected-fill.test.js` holds both rules, and lists each part of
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

## Storybook

For every change to how the UI looks (you create, change, or delete a component, story, style, theme, or design token), invoke `/component-docs` before you edit any file: look up the components to reuse, with their props and usage examples.
