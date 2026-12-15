# Slice d variant cut

[designer] claude-fable-5-2. Verdict: **warn**, plan review only.
Input: `design/979d` at `de63be15`. Paths are relative to that branch. Prototypes are unchanged.
The designer recommends nothing.

## 1. Split form

`.design/979d/01-split-dialog.html`

Keep **A: Text half beside picture half**. The dialog shows the text and its button beside a picture.
Tradeoff: On a phone the picture pushes the button lower.
Recommendation: build A. Only the story content depends on question 1.
Outcome: a `Modal` shows a text half and a picture half. At 720px and less, the picture stands below the text.
Test: a React test for both halves. A browser check at 390x844 for the picture place, because a React test has no layout.

## 2. Start choice

`.design/979d/02-start-dialog.html`

Keep **A: Template, empty form or sentence**. The dialog offers three ways to start, then opens the form in place.
Tradeoff: The reader meets 3 choices before the first field.
Recommendation: build A as a Storybook showcase, because it uses kit parts only (AGENTS.md, "Changes"). Size the Amount field by "Size a field to its input" (Text length).
Outcome: a choice reports its kind and value, and the form opens in the same dialog. The kit cannot read a sentence, so the story fills demo values. With both, the sentence wins.
Test: a React test for each start, for both together, and for "Create draft" disabled with no choice.

## 3. Product switcher

`.design/979d/03-product-switcher.html`

Keep **A: Product pills in the bar**. Up to 4 products stand as pills after the brand.
Tradeoff: On a phone the pills take a second row.
Keep **B: Product menu in the bar**. One button names the current product and opens the list.
Tradeoff: The other products show only after a press.
Recommendation: build neither as drawn. Both move the switch from the head of the side list to a top bar, against the template. Put the switch in the `bandControl` slot of `AppShell`, with `Segmented` (`icon`, `isNew`) or `Dropdown`. That build is a showcase with no prototype. A and B stay only for a yes to question 3.
Outcome: a product switch at the head of the side list marks the current product and each new one.
Test: a React test for the current mark and "new" in the name. A story with 6 products.

## 4. Business switch

`.design/979d/04-business-switch.html`

Keep **A: Business row with a list**. A row in the account menu shows the current business and opens the list.
Tradeoff: The current business is hidden while the menu is closed.
Recommendation: keep the kit-change way, subject to question 2, because the template and the issue put the switch there. Change the target to the account menu of `AppShell`, which already opens a list beside the row, and over the rows on a phone. With a no, build nothing: the showcase `apps-entity-switcher` has the switch.
Outcome: the `AppShell` account menu has a Business row that names the current business and opens a list with the current one ticked.
Test: the designer's React and keyboard tests, for both list forms.

## 5. Drawer

`.design/979d/05-drawer-list.html`

Keep **A: Drawer over a kept list**. A row opens its record in a drawer and stays marked.
Tradeoff: Unlike the template pane, the drawer covers the list.
Recommendation: change nothing in `Drawer`, which already keeps its head and foot fixed and returns the focus. Build a current-row state of `DataTable` and a showcase that sets `initialFocusRef`, because the default first focus scrolls a long body to its end.
Outcome: the row of the open record has the current mark while the drawer is open. After close, the page keeps its scroll place and the focus is on that row.
Test: a React test for the mark and the focus. A browser walk for the scroll place, because the React test of the accepted plan has no layout.

## Kit conflict questions

1. May a `Modal` hold an explanation? Component choice, "Interrupt with a question": "**Rule:** Stop the page for a question; leave a statement on the page." A yes adds to "**Except:** Use a content-sized modal or a drawer for a short form, and a page for a long one." the sentence "A modal may hold an explanation that the reader opens from a button that names it." It also changes `docs/components/overlays.md`: "`Modal` holds a short form or a question that must finish before the user goes on." Recommended: yes. The story `LongNotice` already does this.
2. May the account menu hold a business switch? Account and settings, "Limit the account menu to identity and the way in": "**Rule:** Keep the account menu to the reader, the ways in, Support and Sign out, and Theme only where no page holds it." A yes adds "the business switch" after "the reader", and: "**Except:** A business switch changes whose data the reader sees. It is not a setting, and it may open a list of the businesses in the menu." Recommended: yes.
3. The open point is a real conflict. May `TopBar` be the bar of a product app? Page structure: "`TopBar` is the product band of a site or documentation page that has no `AppShell`". Components: "The product band of a marketing page | `TopBar`". A yes changes both lines. Recommended: no.

## Axe finding

`label-content-name-mismatch` is real, but it is outside slice d: no outcome names the shipped `AccountMenu` button of `TopBar`. It needs its own issue.
