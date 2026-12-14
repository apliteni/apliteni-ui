# Slice 1, round 2

Designer: gpt-6-astra. These are review prototypes, not shipped components. No pull request was opened.

The audience is an app user reviewing transactions or completing setup. The owner reviews the proposed layouts and rules.
All names, transactions, counts and timelines are fabricated demo data. Values do not persist after reload.

## Open a criterion

Each HTML file contains its CSS, JavaScript and fonts. Open its fragment to select a variant.

| Criterion | File and fragment | Title | Summary and tradeoff | Recommendation |
| --- | --- | --- | --- | --- |
| t1a | `t1a.html#a` | Equal figures before filters | Three equal figures precede filters, with charts always present below the records. Long tables put charts below the fold. | A, as requested. |
| t1b | `t1b.html#a` | Bare checkmark | A bare check applies a suggestion. The reader must scroll the table to reach a category on a phone. | A, as requested. |
| t1c | `t1c.html#a` | Rows without an action | Three still rows follow the table head. This state explains the empty table without offering Import. | A, as requested. |
| t2a | `t2a.html#a` | Named views above filters | Named tiles expose the saved views above the filter group. More names need more space. | A for a short list. |
| t2a | `t2a.html#b` | Compact view menu | A quiet menu selects a view above the filters. Other views stay hidden until it opens. | B for many views. |
| s1 | `s1.html#a` | Compact step row | Steps take only the room their labels need. The row does not fill a wide reading column. | A. |
| s1 | `s1.html#b` | Equal step cells | Four steps divide the reading column equally. Wide cells leave more space between names. | B for equally weighted steps. |
| t2b | `t2b.html#a` | Amount panel | Amount opens two bounds beside its chip. Reading both bounds takes one action. | A, as requested. |
| s4 | `s4.html#a` | Wide day bars | Bar height shows activity and selecting a day filters the log. Phones page through seven days. | A, as requested. |
| s2 | `s2.html#a` | Return to the step | Edit opens the owning step, then Return to check restores the summary. Editing takes another screen. | A, as requested. |
| s3 | `s3.html#a` | Wait inside the step | Waiting stays in the review step, with the following step muted. The final action remains unavailable. | A, as requested. |
| menu | `menu.html#a` | Room for option names | Search filters a menu with room for its longest option. A wide menu occupies more of a phone. | A. |
| colour | `colour.html#a` | Kit selected colours | Both colours appear side by side, with the quiet variant first. Quiet selection gives the current step less emphasis. | A. |
| colour | `colour.html#b` | Accent fill | Both colours appear side by side, with the accent variant first. Accent selection competes with the primary action. | A remains recommended. |
| filters | `filters.html#a` | One pick adds a filter | The existing kit menu adds a filter and its value together. Long lists need search. | A, no new filter control. |
| start | `start.html#a` | Documentation as next step | The empty state links to an import guide. Starting an import requires another destination. | A, as requested. |

## Rules and measured values

The declared system is the repository kit. Its token values were checked in `src/tokens/tokens.css`.
The design skill's App screens, Layout, Components, Typography, Colour, Content and words, AI look and Picks pages were read.
Sketch, Anything to sketch and Diagrams were loaded. No new sketch capture or diagram was needed.
The previous prototypes supply the demo records, amount panel, day selection and timeline behavior.

### Spacing

“Use two gaps” on Spacing groups filters and their table. Its rule is: “Use the inner gap between parts of one group and the group gap between groups.”
The answer to photo `art_943a91aa7a9a` is **8px**, or **20px on a touch phone**.
Foundations defines `--space-2` as 8px and `--space-8` as 32px. `src/styles/layout.css` applies the inner gap to table toolbars.
The table header also has its own cell padding. That padding is not another gap between groups.

| Use | Token and value | Rule |
| --- | --- | --- |
| Title to content, toolbar to table, form parts | `--space-2`, 8px | Spacing: Use two gaps and Keep a title on its block |
| Independent groups, summaries to filters, chart groups | `--space-8`, 32px | Spacing: Use two gaps |
| Phone group with small controls | `--tap-gap`, 20px | Spacing: Widen inner gaps on a touch phone |
| Page side inset | `--space-4`, 16px | Layout: Use the spacing scale |
| Prototype toolbar padding | `--space-3`, 12px and `--space-4`, 16px | Layout: Use the spacing scale |
| Step inset and search clearance | `--space-2`, 8px | Layout: Use the spacing scale |
| Step mark to label and narrow step inset | `--space-1`, 4px | Layout: Use the spacing scale |
| Day labels to bars | `--space-1`, 4px | Layout: Use the spacing scale |
| Still bar height | `--space-3`, 12px | Layout: Use the spacing scale |
| Day plot height | Three `--space-6` steps, 72px | Layout: Use the spacing scale |

The page uses `--container` at 1120px. Setup uses `--measure` at 860px.
The category menu uses `--panel-md` at 420px, capped by the viewport with one 16px inset on each side.
Only the documented 560px breakpoint is added. Kit components retain their own responsive rules.

### Colour and type

| Role | Token and resolved light value | Rule |
| --- | --- | --- |
| Page and reading surfaces | `--surface`, white | Dense tables: Use the right surface |
| Body | `--text`, `#1a1e27` | Accessibility minimums: Body contrast |
| Heading | `--strong`, `#0c0e13` | Labels and titles: text uses ink |
| Chosen step | `--selected-fill`, `#eef0f5`; `--selected-ink`, `#0c0e13` | Colour and theming: Keep a chosen option quiet |
| Unavailable step | `--disabled-ink`, `#5c6270` | Accessibility minimums: Disabled control legibility |
| Accent comparison | `--accent-strong`, `#6a2dcc`; `--accent-contrast`, white | Colour and theming: Accent contrast |
| Still rows | `--surface-3`, `#eef0f5` | Proposed still-row part, below |
| Day bars | `--chart-accent`; hover uses `--chart-accent-hover` | Charts: data uses chart tones |
| Suggested value | Existing ProposedValue gradient | Accessibility minimums: proposed-value exception |
| Focus | `--ring`, 1px solid body ink | Accessibility minimums: Focus ring contrast |

Poppins supplies headings. IBM Plex Sans supplies controls, tables and body text. Both are embedded from the prior prototype assets.
Page headings use the kit heading rank. Section titles use 19px/24px semibold text. State words use 13px/20px regular text.
The default band gives every figure the same rank. It changes all three together at narrow widths.
Kit controls retain their own type ranks. No literal colour or new font token was added.

### Per-criterion kit rules

- t1a: Stat bands defines equal figures. Spacing groups filters with the table. Charts uses kit charts. Totals placement needs the proposal below.
- t1b: ProposedValue supplies the suggestion. Button labels permits a named check action. Component choice requires search in the category menu.
- t1c: Dense tables preserves the head. Empty states supplies the message. Still bars and the omitted action need the proposals below.
- t2a: Component choice uses tiles for filters without panels. A quiet dropdown handles longer lists. Spacing separates saved views from the filter group.
- s1: Wizard keeps one step open. State words distinguish Done, Current and To do. Colour and theming gives the current step quiet selection.
- t2b: Dense tables uses small toolbar controls. Component choice opens a panel at its control. State set connects the invalid bound to its message.
- s4: Dense tables preserves oldest-first records. Charts uses bar height for counts. Accessibility minimums preserves keyboard navigation and visible focus.
- s2: Wizard keeps one step open. KeyValueList presents facts. Edit returns to the owning step. Selection follows Colour and theming.
- s3: Wizard retains one active step. Accessibility minimums keeps unavailable text legible. The waiting wording needs the proposal below.
- menu: Component choice requires search. Dropdown keeps a chosen value in its trigger. The menu-width clarification is below.
- colour: Quiet selection follows Colour and theming. The accent alternative is an explicit proposal, not a kit correction.
- filters: Existing FilterBar implements Component choice's panel-at-control rule. Its search uses the proposed focus clearance below.
- start: EmptyState implements Empty states. The next action is a link under the proposed clarification below.

## Proposed rule changes

These proposals are limited to these review pages. No kit token, component or guideline was changed.

### Totals placement

Current, Components, Tables and figures: “The totals of a list go in the table's footer rows, not in a stat band.”

Proposed: “Put totals that guide filtering in a band before the filters. Keep all figures at the same rank. Put row-only totals in footer rows.”

The previous `open` band enlarged its first figure because Components explicitly requires that exception.
Use `band`, not `open`, for this criterion. No rule requires the previous Charts toggle.

### Empty-state next action

Current, Empty states: “Use the kit’s `emptyState()` or React `EmptyState` when there is no content. Say what is missing and include an action that helps the reader continue. Inline “no matches” text inside a dropdown or command palette is a result message, not an empty state.”

Proposed: “Use the kit's EmptyState when there is no content. Say what is missing. Where useful, offer one next step as a button or link. Omit an action when this surface has no useful next step. Inline ‘no matches’ text in a menu or command palette is a result message.”

The current rule requires an action, not specifically a button. The previous Import button was a composition choice.
The proposal permits documentation and the action-free table requested in photo `art_fdd71f114873`.

### Dropdown search and width

Current, Component choice: “Give a dropdown a search field at ten options, or whenever its options come from data, and size a form dropdown or native select to its longest option up to the field width.”

Proposed: “Give a dropdown search at ten options or when options come from data. Size its menu for the longest option, within the viewport. Keep that width while searching. Size a form trigger to its longest option within the field width.”

The trigger and menu have separate jobs. A narrow table cell must not force a narrow menu.

### Search focus clearance

Current, State set: “Show the kit ring on visible focus, and keep a focused field's border.”
Current Do: “Ring a button with a clear gap, and a field right outside its border.”

Proposed Rule: “Show the kit ring on visible focus, and keep the field's border. Leave the standard clear gap around a menu search field.”
Proposed Do: “Keep the ring clear of the menu edge. Reserve the gap inside the search area.”

Foundations currently puts a field's ring flush against its border. The two edges can look like a heavy doubled border.
The prototype reserves 8px around menu search and uses the existing 2px ring offset. It does not remove keyboard focus.

### Waiting text

Current, Wizard: “Give each step one of four states, done, current, blocked or to do, with a mark and a word.”

Proposed: “Give each step a done, current, blocked or to-do state. When the current step waits for a provider, say Waiting in its text. Keep later steps unavailable and legible.”

This adds no fifth workflow state. It names why the current step cannot advance.

### Current-step accent alternative

Current, Colour and theming: “Give a chosen tile, block or mark quiet fill and ink, not accent.”
Current, AGENTS.md: “A rule for a current or selected entry, or for a part in it, points at the two tokens and sets no colour value of its own.”

Proposed exception, if the owner chooses B: “A wizard's current step may use accent-strong ground and accent-contrast ink. Use no second accent mark on that step.”

Recommendation: keep the current quiet-selection rule. Correct Wizard's existing accent mix during implementation.

### Still rows

The kit has no static table-preview row. Its Skeleton represents loading and has motion.

Proposed component guarantee: “A still table preview keeps the table head and draws three noninteractive rows. It has no motion and announces no loading state.”

The prototype uses the existing quiet surface token, 12px bars and the existing small radius. No new colour is proposed.

## Review evidence and limits

All eight owner photos were inspected before composition. The prior tables and steps branches and the cut list were read.
Screenshots in `shots/` use the filename `<criterion>-<variant>-<width>.png`. `screen.png` shows the colour comparison.
Each requested width loads a fresh page. The kit holds an open search menu at its opening width until it reopens.
The browser check uses light Nebula. Other themes and accents are outside this prototype brief.

The first render exposed blank menu options and a clipped fourth step on phones. Both were corrected before the final capture.
The final summary uses the kit's setting rows, so its edit controls keep a common edge.
The unavailable step uses disabled ink for both its label and its help text.
A band can stack on a 390px viewport when its padded content falls below the kit's 19rem threshold. All figures retain equal size.

Manual contrast, using the resolved light tokens:

| Pair | Ratio | Result |
| --- | --- | --- |
| Body on white | 16.68:1 | Pass |
| Selected ink on selected fill | 16.93:1 | Pass |
| Disabled ink on white | 6.11:1 | Pass for unavailable text |
| White on accent-strong | 7.34:1 | Pass |

Axe cannot establish every contrast pair. Table scroll fades, chart SVG labels and the proposed-value gradient need manual or kit-specific checks.
The table text stands on white. Chart labels use the kit's axis ink. The proposed-value gradient remains the existing kit treatment.
The generic scan does not prove every point on that gradient. The repository's contrast tests provide the additional coverage.

The slop detector passed this report. Its source scan flagged five multiword controls, including false matches containing JSX expressions.
The rendered labels retain distinct targets: Save view and Return to check.
The final summary now uses the kit's Edit control. No slogan, decorative badge, repeated subtitle or invented endorsement was added.

### Design review

| Check | Result |
| --- | --- |
| One task, realistic demo content, clear headings | Yes |
| Kit colours, fonts and type ranks | Yes, with the named accent and focus proposals |
| Same layout grid and short reading column | Yes |
| All four wizard steps visible on a phone | Yes |
| Keyboard access and visible focus | Yes for the tested controls |
| Search, invalid amount and return-to-step recovery | Yes |
| Page overflow at requested widths | No overflow |
| No repeated information or unnecessary actions | Yes |
| Every app-screen rule followed without exceptions | No. Kit table rows contain edits, and the empty start action is a link by request. |
| All accessibility proved by axe alone | No. The incomplete contrast cases are listed above. |
| Independent design review | No. This is the designer's own check. |

The pages do not implement persistence, server requests, permissions or production workflow validation.
No code or rule in the shipped kit changed. Proposed exceptions require the owner's decision before implementation.

### Verification

- Axe 4.12.1 found no violations in 48 page, variant and viewport combinations. Incomplete contrast checks remain as described above.
- All 16 variants were checked at 390×844, 820×1180 and 1280×800. No page had horizontal overflow.
- The 13 default variants also had no page overflow at widths of 320px, 1440px and 2560px.
- Browser actions passed for suggestions, saved views, amount errors, added filters, search, guide links, day selection and summary edits.
- Keyboard, hover, pressed, disabled and reduced-motion states were checked. An iPhone 15 touch viewport also passed the wizard scan.
- `stories/story-css.test.js` passed all 26 tests. `react/src/story-css.test.ts` passed all 37 tests. Neither gate measures these disposable prototypes.
- `make check` passed. The kit suite passed 2,147 tests, with 16 skips and no failures.
- The React suite passed all 7,849 tests. Storybook and the site built successfully.
- Both suites exceeded their time budgets. The build also reported the existing Vite configuration and chunk-size warnings.
- Gitleaks found no secrets in the branch commits before the push. `git diff --check` passed.

`verification.json` contains the browser results. Screenshots include the default views and the tested open, error, focus and selected states.
