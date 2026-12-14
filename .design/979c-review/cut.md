# Slice 1 variant cut

[designer] gpt-6-astra. Verdict: **warn**, plan review only.
Inputs: `design/979c-tables` at `e28d838e` and `design/979c-steps` at `aa2331f5`.
Paths are relative to those branches. Unlisted variants are cut. Prototypes are unchanged.

## Tables branch

### 1a. Totals and charts

`.design/979c-tables/1a-totals-charts.html`

Keep **A: Footer totals**. Totals stay below the records, with a button that opens charts.
Tradeoff: Long tables require scrolling.
Keep recommendation A. B and C break the footer rule in Components, Tables and figures.
No new component: compose DataTable footer, Button and Chart.

### 1b. Category select

`.design/979c-tables/1b-category-select.html`

Keep **B: Suggested category**. A cell shows a proposed category that the reader can accept or dismiss.
Tradeoff: Its twelve-option menu lacks required search.
Keep recommendation B, subject to question 1.
A omits proposals. C hides them inside the menu.

### 1c. Empty table rows

`.design/979c-tables/1c-skeleton-rows.html`

Keep **A: Rows before the message**. Still rows show the table shape above its first action.
Tradeoff: The rows push Import lower on a phone.
Keep recommendation A: rows follow the head. B separates them. C covers rows.
Add still bars in the kit, not local showcase paint.

### 2a. Saved views

`.design/979c-tables/2a-saved-views.html`

Keep **A: View beside filters**. A dropdown chooses the saved filter values.
Tradeoff: Other views stay hidden until the menu opens.
Keep recommendation A: proximity helps. B grows with every view. C merely moves the menu.
No new component: compose Dropdown and FilterBar. The app owns saving.

### 2b. Amount filter

`.design/979c-tables/2b-amount-filter.html`

Keep **A: Amount panel**. One chip opens minimum and maximum amount fields.
Tradeoff: Reading or editing both bounds needs an extra action.
Keep recommendation A: it saves space. B crowds the bar. C adds unsupported presets.
Add a range filter to the kit.

### 2c. More filters

`.design/979c-tables/2c-more-filters.html`

Keep **B: Pick a filter value**. One menu pick adds a filter with its value.
Tradeoff: Long value lists need search.
Keep recommendation B: FilterBar already supplies it. No separate build. A adds another pick. C covers chips and lacks search.
Keep Amount visible pending menu integration.

### 3. First start

`.design/979c-tables/3-first-start.html`

Keep **A: One start action**. A short message explains the empty page and offers Import.
Tradeoff: It does not preview the later steps.
Keep recommendation A: EmptyState supplies it. No build. B and C add unnecessary information.

## Steps branch

### 1. One-line wizard

`.design/979c-steps/1-wizard-step-row.html`

Keep **A: Marks on one line**. Four step marks stay in one row above the open step.
Tradeoff: Long names wrap within their steps.
Keep recommendation A: B and C wrap on phones.
Build the row in Wizard. Correct its selected paint as stated below.

### 2. Final check

`.design/979c-steps/2-wizard-final-check.html`

Keep **A: Edit one fact**. Each editable fact opens a modal.
Tradeoff: Complex corrections cannot fit one field.

Keep **B: Return to the step**. Edit opens the full step that owns the facts.
Tradeoff: The reader must return to the check.

Keep recommendation A for simple facts, but retain B for complex corrections.
C adds unnecessary ticks.
No new fact component: use KeyValueList and Modal. The step row belongs to criterion 1.

### 3. Waiting steps

`.design/979c-steps/3-waiting-steps.html`

Keep **A: Wizard with waiting**. The provider step shows Waiting and explains when work resumes.
Tradeoff: A fifth state changes the kit rule.
Keep recommendation A, subject to question 2.
B changes Timeline's meaning. C adds unnecessary layout.
With Current and waiting text, the existing Wizard needs no build.

### 4. Busy days

`.design/979c-steps/4-timeline-busy-days.html`

Keep **B: Wide day bars**. Each labelled day selects the corresponding log rows.
Tradeoff: A phone shows only seven days before paging.
Change recommendation C to B. It needs no new count-color scale.
A has small targets and duplicate controls. C has weak tones and new color meanings.
Keep the existing oldest-first log order.

## Kit conflicts and corrections

1. Change Component choice's search rule for B? Current: “Give a dropdown a search field at ten options, or whenever its options come from data, and size a form dropdown or native select to its longest option up to the field width.” **No, recommended:** add search to ProposedValue. **Yes:** add “Except: ProposedValue may omit search.”

2. Change Wizard's state rule? Current: “Give each step one of four states, done, current, blocked or to do, with a mark and a word.” **No:** use Current with waiting text. **Yes:** replace with “Give each step one of five states, done, current, waiting, blocked or to do, with a mark and a word.”

3. Keep accent-filled step selection in steps 1 and 2? AGENTS.md says: “A rule for a current or selected entry, or for a part in it, points at the two tokens and sets no colour value of its own.” **No, recommended:** remove the local accent mix. **Yes:** add “Except: Wizard steps may use an accent fill.”

Local paint remains a defect: tables `src/proto.css` sets `.proto-total__label` type and `.proto-ghost__bar` background. Steps `src/proto.css` sets `.proto-row__step--a.is-active` background. Use kit styles or approved kit additions, never copy these into showcases.

Review limits: read Design's App screens page. Captured default variants at 390 and 1440. Other widths and interactions remain unverified. Axe found duplicate banners in every tables variant at 1440. Remove the prototype bar's banner role. DOM slop findings need state-specific review. `stories/story-css.test.js`: 26 passed. `react/src/story-css.test.ts`: blocked by missing Vitest. `make check`: 71 failures without installed dependencies. These gates do not cover `.design` prototypes.
