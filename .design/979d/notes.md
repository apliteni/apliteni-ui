# Slice d, design variants for issue 979

[designer] claude-fable-5-2. This branch holds design proposals for the slice d parts of issue 979. It changes no shipped component and no guideline.

The audience is the owner, who picks a form for each part, and the builder, who builds it. Each page is a self-contained HTML file with fabricated demo data, the light theme and the default accent. Each page reads `location.hash` at load and on `hashchange`. `#a` opens the first variant. Page 03 also has `#b`.

Each design starts from a pattern of the sketch library. The template picture stands beside the design picture. A table gives each difference from the template and the kit rule that causes it.

Kind page of the design skill: `references/app-screens.md`. The review in this file is a self-review.

## Kit conflict

Two criteria ask for something that a kit rule does not allow. Each prototype shows the second way, the kit change. The build of these two parts waits for the owner's answer.

### Criterion 4, the business switch in the account menu

The rule is "Limit the account menu to identity and the way in", on the Account and settings page:

> **Rule:** Keep the account menu to the reader, the ways in, Support and Sign out, and Theme only where no page holds it.
>
> **Why:** A setting answered inside a menu has no address to link, search or come back to.
>
> **Do:** Name the reader, then Profile, Preferences and Support.
>
> **Don't:** Answer the settings in the menu, a row per setting.

The rule lists no business switch. There are two ways.

1. Follow the kit. The business switch stays out of the account menu. It stands in the tools of the page shell, as the Entity switcher showcase shows (`apps-entity-switcher`), or at the head of the side list. The sketch template has that second form as its `workspace` variation.
2. Change the kit. The rule gets this text: `**Rule:** Keep the account menu to the reader, the business switch, the ways in, Support and Sign out, and Theme only where no page holds it.` The rule also gets this line: `**Except:** A business switch changes whose data the reader sees. It is not a setting, and it may open a list of the businesses in the menu.` Page 04 shows this way.

### Criterion 1, an explanation in a modal

The rule is "Interrupt with a question", on the Component choice page:

> **Rule:** Stop the page for a question; leave a statement on the page.
>
> **Why:** A confirm keeps keyboard focus until answered; a callout does not interrupt.
>
> **Except:** Use a content-sized modal or a drawer for a short form, and a page for a long one.
>
> **Do:** Ask "Rotate this token?" in a confirm with "Keep token" and "Rotate token" buttons.
>
> **Don't:** Put "Rotate this token?" in a callout with no answer buttons.

The template `onboarding/explainer-dialog` shows an explanation with one button, "Got it". That is a statement in a modal. The split layout itself breaks no rule. There are two ways.

1. Follow the kit. The split form of `Modal` holds a short form or a question. An explanation stays on the page.
2. Change the kit. The exception gets this text: `**Except:** Use a content-sized modal or a drawer for a short form, and a page for a long one. A modal may hold an explanation that the reader opens from a button that names it.` Page 01 shows this way.

## Criteria

| # | File | Template | Title |
| --- | --- | --- | --- |
| 1 | [01-split-dialog.html#a](01-split-dialog.html) | `onboarding/explainer-dialog` | Text half beside picture half |
| 2 | [02-start-dialog.html#a](02-start-dialog.html) | `pickers/rule-start-dialog` | Template, empty form or sentence |
| 3 | [03-product-switcher.html#a](03-product-switcher.html) | `navigation/product-switcher`, `layouts/app-frame` | Product pills in the bar |
| 3 | [03-product-switcher.html#b](03-product-switcher.html) | `navigation/product-switcher`, hard case "more than 4 products" | Product menu in the bar |
| 4 | [04-business-switch.html#a](04-business-switch.html) | `navigation/account-menu`, variation `in-top-bar` | Business row with a list |
| 5 | [05-drawer-list.html#a](05-drawer-list.html) | `data/list-with-pane`, variation `pane-floats` | Drawer over a kept list |

The final picture of each page is `shots/<page>-a-1280.png`. Page 03 also has `shots/03-b-1280.png`. No separate `screen.png` exists.

## 1. Modal split form

**Summary and tradeoff.** The kit `Modal` shows the text at the left and the picture at the right, and the kit head with its close replaces the round close over the picture, so the picture starts below the head and not at the top edge of the dialog.

| Template | Design |
| --- | --- |
| ![Template, 1280](template/explainer-dialog--dialog-open.png) | ![Design, 1280](shots/01-a-1280.png) |
| ![Template, 390](template/explainer-dialog--dialog-open-390.png) | ![Design, 390](shots/01-a-390.png) |

| Template | Design | Rule |
| --- | --- | --- |
| A round close button stands over the top right corner of the picture. The title stands in the text half. | The kit `Modal` head holds the title and the close, above both halves. | Components, Modal: "The title, the close control and the footer stay visible." A build keeps the one kit head. |
| On a narrow screen the picture is gone. | At 720px and less the order is text, picture, action. | Criterion 1 of the brief: "On a narrow screen the picture goes below the text." 720px is a kit breakpoint. |
| 4 facts stand in 2 columns, each with a small label above its value. | `KeyValueList` shows one column, each value beside its label. | Components, Drawer: "A value stays beside its label." The two-column form of the kit list does not fit. The list is 459px wide at 1280x800, and two columns leave about 85px for each value. |
| The page behind is pale and blurred. | The kit scrim covers the page. | Components, Modal: "A raised surface over a deep scrim". |
| The one button stands in the text half. | Same. The button is in the dialog body, not in the `Modal` footer. | The footer of the kit `Modal` spans the full width. It would cut the picture half. |
| The opener is a text button with no border and no fill. | Same: a ghost `Button`, "How payouts work". | No change. |
| The dialog has 2 controls: the button and the close. | The dialog body is one more Tab stop. | Components, Modal: "The body scrolls and is a keyboard stop". |

States:

| Hover | Focus on the action | Focus on the close | Closed, focus on the opener | 820 |
| --- | --- | --- | --- | --- |
| ![Hover](shots/01-a-1280-hover.png) | ![Focus](shots/01-a-1280-focus.png) | ![Focus on the close](shots/01-a-1280-focus-close.png) | ![Closed](shots/01-a-1280-closed.png) | ![820](shots/01-a-820.png) |

The page opens the dialog at load. So the first close has no opener to return to. Open the dialog from the button to see the focus return.

**Outcome.** A `Modal` shows a split form with a text half and a picture half, and at 720px and less the picture half stands below the text and above the action.

**Tests.**
- A React test: the split form renders both halves, and assistive technology does not read the picture half.
- A keyboard test: Tab stays in the dialog, Escape closes it, and the focus returns to the opener.
- A story of the split form at 390x844, 820x1180 and 1280x800. At 390x844 the picture is below the text.

## 2. Modal start choice

**Summary and tradeoff.** One dialog offers 4 templates, an empty form and a sentence, and the choice opens the form in the same dialog, so the form has no address of its own.

| Template | Design |
| --- | --- |
| ![Template, 1280](template/rule-start-dialog--dialog.png) | ![Design, 1280](shots/02-a-1280.png) |
| ![Template, kind chosen](template/rule-start-dialog--kind-chosen.png) | ![Design, template chosen](shots/02-a-1280-selected.png) |
| ![Template, described](template/rule-start-dialog--described.png) | ![Design, described](shots/02-a-1280-described.png) |
| ![Template, 390](template/rule-start-dialog--dialog-390.png) | ![Design, 390](shots/02-a-390.png) |

| Template | Design | Rule |
| --- | --- | --- |
| 4 toggle buttons, each with a glyph in a box. | 4 radio blocks in 2 columns, and in 1 column at 560px and less. Each block has a second line. No glyph, because the kit block has a label and a hint only. | Component choice, "Choose the form of a choice": "Long labels take radio buttons or checkboxes." Components, "Segmented or tabs?": blocks when an option needs a second line. |
| A text link with a pencil, "Create custom rule". | A secondary `Button`, "Empty form", with no glyph. | Button labels, "Keep the words": "Give every button words, and add a glyph only to help them." The words name the result, so the designer left the glyph out. |
| A line with the word "or". | The kit divider with the word "or". | No change. |
| A label with a sparkle glyph, and a sparkle on the main button. | The label and the button have words only. | The label of the kit `TextArea` takes no glyph. The kit has a `sparkle` glyph for a button. The designer left it out, because "Create draft" also opens the form from a template, and the app writes nothing in that case. No kit rule forces this. |
| The counter "0/1000 characters" stands below the field. | Same. The counter is the hint line of the kit `TextArea`. | No change. |
| "Generate rule" is disabled until the reader types. | "Create draft" is disabled until a template or a sentence exists. Then it is the primary button, and "Cancel" is a ghost button. | Component choice, "Make the committing action stand out". Accessibility minimums, "Disabled control legibility". |
| The template ends at the dialog. | The form opens in the same `Modal`, with "Back" and "Create rule". | Criterion 2 of the brief: "One choice opens the form." Component choice, "Interrupt with a question", Except: a content-sized modal for a short form. |

"Empty form" opens the form at once. A template or a sentence opens it through "Create draft". If both exist, the sentence fills the fields and the template gives the name. The page has one fixed sample draft for each sentence, because it has no service.

States:

| Hover | Focus | Empty form | Form from a template | Empty form, 390 | 820 |
| --- | --- | --- | --- | --- | --- |
| ![Hover](shots/02-a-1280-hover.png) | ![Focus](shots/02-a-1280-focus.png) | ![Form](shots/02-a-1280-form.png) | ![Form from a template](shots/02-a-1280-form-template.png) | ![Form, 390](shots/02-a-390-form.png) | ![820](shots/02-a-820.png) |

**Outcome.** A start dialog offers three starts, a template, an empty form or a sentence, and one choice opens the form in the same dialog.

**Tests.**
- A React test for each start: a template, the empty form and a sentence. Each test checks the callback and its value.
- A React test: "Create draft" is disabled until a template or a sentence exists.
- A keyboard test: the arrow keys move in the template group, Tab stays in the dialog, and Escape closes it.
- A story of the start dialog and a story of the open form at 390x844, 820x1180 and 1280x800.

## 3. TopBar product switcher

The template has two real forms. Its base form shows up to 4 products side by side. Its hard case says that more than 4 products need a menu.

**Summary and tradeoff, #a.** The kit `ViewSwitch` lists 3 products as pills in the bar and fills the current one, so each product is one press away, and the bar has room for 4 products at most.

**Summary and tradeoff, #b.** A menu in the form of the kit `VersionSwitcher` names the current product on its button and lists 6 products with a tick, so it has room for more than 4 products, and a change takes two presses.

| Template | Design #a | Design #b |
| --- | --- | --- |
| ![Template, first product](template/product-switcher--first-product.png) | ![Design a, 1280](shots/03-a-1280.png) | ![Design b, menu open](shots/03-b-1280-open.png) |
| ![Template, second product](template/product-switcher--second-product.png) | ![Design a, second product](shots/03-a-1280-second.png) | ![Design b, 1280](shots/03-b-1280.png) |
| ![Template, not set up](template/product-switcher--not-set-up.png) | ![Design a, not set up](shots/03-a-1280-not-set-up.png) | ![Design b, 820, menu open](shots/03-b-820-open.png) |
| ![Template, 390](template/product-switcher--first-product-390.png) | ![Design a, 390](shots/03-a-390.png) | ![Design b, 390, menu open](shots/03-b-390-open.png) |

The frame of the page is the template `layouts/app-frame`, variation `top-bar`:

| Template, app frame | Template, app frame, section selected | Template, app frame, 390 |
| --- | --- | --- |
| ![App frame](template/app-frame-top-bar--top-bar-panel-closed.png) | ![App frame, section selected](template/app-frame-top-bar--top-bar-section-selected.png) | ![App frame, 390](template/app-frame-top-bar--top-bar-menu-open-390.png) |

| Template | Design | Rule |
| --- | --- | --- |
| The switch stands below the brand, at the head of a side list. | The switch stands in the bar, directly after the brand. | Issue 979 asks for a product switcher in the `TopBar`. The kit bar has the `view` slot for it. |
| The app frame holds the sections in the bar. The product template holds them in a side list. | The sections are `NavTabs` under the bar, above the page title. | The bar holds the products. Components, "Switch between sibling routes": `NavTabs`. Colour and theming, "Limit selection accents": an underline tab's bar. |
| The current product is a raised tile. | #a: the current pill has the strong fill of the kit `ViewSwitch`. #b: a tick, and the name on the button. | Components, Top bar: "The current view in `ViewSwitch` has the neutral selected fill". Colour and theming, "Keep a chosen option quiet". |
| The current product has a lead icon. | No icon. | `ViewSwitch` and the version menu have no icon. |
| A new product has a dot until the reader opens it one time. | Same, with the kit dot for a new item. | Colour and theming, "Limit selection accents", Except: "A new item's dot is accent: it marks news." |
| A product that is not set up shows a page with one filled button to start and one lighter button, "Read more". | An `EmptyState` with "Set up Payroll" and "Read more". After the start, the product has one tab and an empty table. | Empty states, "Explain what is missing and show a useful next step". |
| On a phone the frame has a "Menu" button and a bar at the bottom. | #a: the pills stand on the second row of the bar. #b: the menu stays in the first row. | Components, Top bar: "On a phone the bar has two rows." |

The product links of #a are navigation links with `aria-current="page"`. The rule "Match controls to panels" has this exception: "Nav links are neither, and use aria-current."

States:

| #a hover | #a focus | #a after the start | #a not set up, 390 | #a 820 |
| --- | --- | --- | --- | --- |
| ![Hover](shots/03-a-1280-hover.png) | ![Focus](shots/03-a-1280-focus.png) | ![Started](shots/03-a-1280-started.png) | ![Not set up, 390](shots/03-a-390-not-set-up.png) | ![820](shots/03-a-820.png) |

| #b focus | #b open, focus on a row | #b open, hover | #b 390 | #b 820 |
| --- | --- | --- | --- | --- |
| ![Focus](shots/03-b-1280-focus.png) | ![Open, focus](shots/03-b-1280-open-focus.png) | ![Open, hover](shots/03-b-1280-open-hover.png) | ![390](shots/03-b-390.png) | ![820](shots/03-b-820.png) |

**Outcome.** The `TopBar` has a product switcher that lists the products, marks the current one, and marks a new product with the dot for a new item.

**Tests.**
- A React test for each form: the switch callback gets the product, and the current product has its mark. The mark is `aria-current="page"` in #a and the selected row in #b.
- A React test: the dot shows for a new product and assistive technology hears "new".
- A keyboard test of #a: Tab reaches each product link, and Enter opens it.
- A keyboard test of #b: Enter opens the menu, the arrow keys move, Enter selects, and Escape closes the menu with the focus on its button.
- A story of each form at 390x844, 820x1180 and 1280x800, and a story of a product that is not set up.

## 4. AccountMenu business switch

**Summary and tradeoff.** A Business row in the account menu shows the current business and opens the list of businesses in the same panel, so the switch works the same at each width, and the reader does not see the other rows while the list is open.

| Template | Design |
| --- | --- |
| ![Template, closed](template/account-menu-in-top-bar--in-top-bar-closed.png) | ![Design, 1280](shots/04-a-1280.png) |
| ![Template, menu open](template/account-menu-in-top-bar--in-top-bar-menu-open.png) | ![Design, menu open](shots/04-a-1280-menu.png) |
| ![Template, submenu open](template/account-menu-in-top-bar--in-top-bar-theme-open.png) | ![Design, list open](shots/04-a-1280-submenu.png) |
| ![Template, submenu open, 390](template/account-menu-in-top-bar--in-top-bar-theme-open-390.png) | ![Design, list open, 390](shots/04-a-390-submenu.png) |

The template sketch lists the themes in its submenu. Its `pattern.md` says that the source lists the workspaces there. The design lists the businesses.

| Template | Design | Rule |
| --- | --- | --- |
| On a wide screen the submenu opens beside its row. On a 390px screen it shows over the rows. | The list replaces the rows in the same panel at each width, under a back row. | Components, Top bar: "`AccountMenu` takes `withTheme` to add the Theme row, whose Auto, Light and Dark submenu sits in the same panel." The Business row copies the Theme row. |
| One press of Escape closes the submenu and the menu together. The template asks to keep this part. | Escape or Left closes only the list, and the focus goes to the Business row. A second Escape closes the menu, and the focus goes to the trigger. | Components, Page shell, on the Theme row: "Right and Enter open it, Left and Escape close it, and the focus goes back to the row." The Business row and the Theme row are the same kind of row, so they behave the same. |
| The menu does not name the member. | The head of the menu names the member and the address. | Account and settings, "Limit the account menu to identity and the way in": "Name the reader". |
| The current choice of the submenu has a check. | Same. The current business also takes the selected fill and ink of the kit, and the Business row shows its name. | Foundations: `--selected-fill` is for "the current or selected entry of a list or menu". |
| The menu has a submenu row for the theme. | The menu has a submenu row for the business. | See "Kit conflict" at the top. |

The trigger takes its name from its content, "Signed in as Dana Reyes, dana@example.com", as the account trigger of `AppShell` does.

States:

| Focus on the trigger | Menu, hover | Menu, focus on the Business row | List, focus on the current business | List, focus on a second business |
| --- | --- | --- | --- | --- |
| ![Focus](shots/04-a-1280-focus.png) | ![Menu hover](shots/04-a-1280-menu-hover.png) | ![Menu focus](shots/04-a-1280-menu-focus.png) | ![List focus](shots/04-a-1280-submenu-focus.png) | ![List focus, second](shots/04-a-1280-submenu-focus-second.png) |

| List closed, focus on the row | After the switch, menu | After the switch, page |
| --- | --- | --- |
| ![List closed](shots/04-a-1280-submenu-closed.png) | ![Switched, menu](shots/04-a-1280-switched-menu.png) | ![Switched](shots/04-a-1280-switched.png) |

| 390 | Menu, 390 | 820 | Menu, 820 | List, 820 |
| --- | --- | --- | --- | --- |
| ![390](shots/04-a-390.png) | ![Menu, 390](shots/04-a-390-menu.png) | ![820](shots/04-a-820.png) | ![Menu, 820](shots/04-a-820-menu.png) | ![List, 820](shots/04-a-820-submenu.png) |

**Outcome.** The `AccountMenu` has a Business row that shows the current business and opens a list of the businesses with a tick on the current one.

**Tests.**
- A React test: a press on a business calls the switch callback with that business, and only the current business is checked.
- A keyboard test: Right or Enter on the Business row opens the list with the focus on the current business. Left or Escape closes only the list, and the focus is on the Business row. A second Escape closes the menu, and the focus is on the trigger.
- A story of the menu and a story of the open list at 390x844, 820x1180 and 1280x800.

## 5. Drawer over a kept list

**Summary and tradeoff.** The kit `Drawer` opens over the list, the page keeps its scroll place and marks the open row, and the head and the foot stay while the body scrolls, so the reader closes the Drawer before the next record.

| Template | Design |
| --- | --- |
| ![Template, list](template/list-with-pane-pane-floats--pane-floats-list.png) | ![Design, 1280](shots/05-a-1280.png) |
| ![Template, pane open](template/list-with-pane-pane-floats--pane-floats-detail-open.png) | ![Design, open](shots/05-a-1280-open.png) |
| ![Template, second record](template/list-with-pane-pane-floats--pane-floats-detail-second.png) | ![Design, body at its end](shots/05-a-1280-open-end.png) |
| ![Template, 390](template/list-with-pane-pane-floats--pane-floats-detail-open-390.png) | ![Design, open, 390](shots/05-a-390-open.png) |

| Template | Design | Rule |
| --- | --- | --- |
| The pane floats with no scrim. A press on a second row changes the record. | The kit `Drawer` is a dialog over a scrim. The reader closes it before the next record. | Drawers, "One-record drawer": "Open a drawer to view or change one record without leaving its list." The kit `Drawer` is a dialog. |
| The head holds the title and the close. | The head also holds one status badge after the title and "Copy link". A long title is cut. | Drawers, "Status after the title". |
| The rows have the label at the left and the value at the right end. | The value stands beside its label, and space separates the rows. | Drawers, "Spaced label rows". |
| Notes and Attachments each have a small label. The rows above them have no heading. | The groups are Details, Notes, Attachments and Comments, each under a heading on a line. | Drawers, "Grouped content" and "Header and group dividers". |
| The Notes part is a text field, and the Attachments part is a drop zone. | The reader only reads the Notes and the Attachments. The one form is the new comment, in the last group. | Drawers, "Drawer or page": "A drawer may show groups a reader only reads." Drawers, "Save under the form". |
| The fixed foot holds the comment field, a hint "Press Enter to send." and 3 wordless buttons: link, flag and more. | The fixed foot holds "Cancel" and "Send". "Send" is disabled until the comment has text. "Copy link" has words and stands in the head. Flag and More are not in the design. | Button labels, "Earn a wordless button". Component choice, "Make the committing action stand out". Drawers, "Header and group dividers": "Leave the footer unfilled and without a rule." |
| The open row has a grey fill. | Same. The open row takes the selected fill and ink of the kit while the Drawer is open. | Foundations: `--selected-fill` is for "the current or selected entry of a list or menu". |
| The row name is an underlined link. | The row name is the kit text link. Its focus ring is around the words. | The full state set, "Focus rings". |

The focus starts on "Copy link", the first control of the head. So the body starts at its top.
The address does not change when a record opens, because the hash is the variant key in this prototype. A build gives the open record its address.

States:

| Row hover | Focus on a row link | Open, focus in the Drawer | Open, comment typed | Closed, focus on the row link |
| --- | --- | --- | --- | --- |
| ![Row hover](shots/05-a-1280-row-hover.png) | ![Link focus](shots/05-a-1280-link-focus.png) | ![Open focus](shots/05-a-1280-open-focus.png) | ![Comment](shots/05-a-1280-open-comment.png) | ![Closed](shots/05-a-1280-closed.png) |

| 390 | Open, body at its end, 390 | 820 | Open, 820 |
| --- | --- | --- | --- |
| ![390](shots/05-a-390.png) | ![Open end, 390](shots/05-a-390-open-end.png) | ![820](shots/05-a-820.png) | ![Open, 820](shots/05-a-820-open.png) |

**Outcome 1.** While the Drawer is open, the row of the open record has the selected fill, and after the Drawer closes the list has the same scroll place and the focus is on the link of that row.

**Outcome 2.** The Drawer head and foot stay fixed while only the body scrolls.

**Tests.**
- A React test: the row of the open record has the current mark while the Drawer is open and no mark after it closes. After Escape, the focus is on the link of that row.
- A browser walk on the story, in the form of the pager scroll walk: the page scroll place is the same before the open, while open and after the close. A React test has no layout, so it cannot prove the scroll place.
- A story with a long body at 390x844 and 1280x800. The walk scrolls the body to its end and checks that the head and the foot do not move. At 820x1180 the body of this page fits, so that size does not prove the scroll.

## Verification

The record is [verification.json](verification.json). It holds 65 states and 7 interaction checks.

| Page | States | Sideways scroll | axe violations |
| --- | --- | --- | --- |
| 01 | 7 | None | None |
| 02 | 10 | None | None |
| 03 | 18 | None | 1 in each state, see below |
| 04 | 17 | None | None |
| 05 | 13 | None | None |

Each page has its 3 base states at 390x844, 820x1180 and 1280x800. The page width was equal to the viewport width in each state.

The axe finding on page 03 is `label-content-name-mismatch` (serious) on the account button of the kit bar `AccountMenu`. Its name is "Account" and its visible text is the initials. Page 03 uses the kit part with no change, so the finding is in the kit. Page 04 names the button from its content and has no finding.

Interaction checks at 1280x800:

- Page 01: the Tab order is "Got it", Close, the dialog body, "Got it". After an open from the button, Escape closes the dialog and the focus is on the button.
- Page 04: Enter opens the menu. Right on the Business row opens the list with the focus on the current business. Escape closes only the list. A choice of Linden Wholesale changes the page title and the table.
- Page 05: the page scroll place was 420 before the open, while open and after Escape. The current link was `open-p-110` while open and none after the close. The focus was on "Copy link" at the open and on `open-p-110` after Escape.
- Page 05: the body was 880px long in a 653px frame and scrolled to 227. At 390x844 it was 928px long in a 697px frame and scrolled to 231.

Each page loads nothing from the network. The fonts, the styles and the script are inline.

These checks cover Chromium, the light theme and the default accent. They do not prove screen-reader behaviour, the dark theme, the other accents or forced colours.

### AI-look scan

The `ai-slop-detector` CLI gives `warn` with 3 warnings on each HTML file. All 3 are in the inlined kit stylesheet, on classes that no page renders: the gradient text of `.ui-proposed__text` and `.ui-hero__title .grad`, and the blur of `.ui-drop--page`. The scan read the files, not the drawn DOM.

The copy scan of the sources warns on 5 button labels of more than one word: "Got it", "Empty form", "Set up Payroll", "Read more" and "Copy link". They stay. The template has "Got it" and "Read more", and each other label names its result. Page 04, `proto.css` and `shared.tsx` pass.

### Story CSS gates

`stories/story-css.test.js`: 26 tests pass. `react/src/story-css.test.ts`: 37 tests pass. These gates read the stories of the kit. They do not read `.design/`.

`src/proto.css` holds the page CSS of the prototypes. Most of it places kit parts. These declarations are paint or a kit proposal, and a build moves each one into the kit or drops it:

- Page 01: the split grid of the `Modal` body, and the `--surface-3` ground of the picture half.
- Page 03 #a: the focused link keeps its pill, and the track gets an 8px gap and a 4px edge.
- Page 03 #b: on a phone the menu stays in the first row of the bar.
- Page 05: the selected fill and ink on the row of the open record.

## Self-review

Verdict: `warn`. The builder of these pages made this review.

- P1, danger. The two kit conflicts at the top need the owner's answer before a build.
- P2, danger. The axe finding on the account button of the kit bar, in each state of page 03.
- P2, warn. Page 02, the form: each field takes the full column of the dialog, also the Amount field. The kit has no field width step, so the page does not follow the Field width law.
- P2, warn. Page 01: the picture half has a grey ground with no text on it. The rule "Keep text off grey fills" allows it. The owner can prefer a picture from edge to edge, as in the template.
- P3, warn. Page 03 #a on a phone: the pills take a second bar row, so the bar is 104px high. In #b it is 52px high.

Not seen: the dark theme, the other accents, forced colours, reduced motion, a screen reader, and a touch device.

## For the build

These parts are missing in the kit. Each one is a proposal, not a decision.

- `Modal`: a split form with a text half, a picture half and the action in the text half.
- `ViewSwitch`: the dot for a new item. Today the page adds `NewDot` through `renderLink`.
- `ViewSwitch`: the focused link changes its padding and its corner today. The ring is 3px out from the link, and the kit track has a 2px gap and a 3px edge, so the ring touches the next pill and the track line.
- `VersionSwitcher`: its menu draws a badge in each row. A product menu needs rows with no badge.
- `TopBar`: on a phone a menu in the `view` slot can stay in the first row.
- Bar `AccountMenu`: a Business row with its list, and a name from the content of the button.
- `DataTable`: a current state for the row of the open record.
- `DataTable`: the focus ring of a `linked` cell is around the cell, and it ends directly before the text of the next column. Page 05 uses a plain text link for this reason.

Open point for the owner: the template puts the product switch at the head of a side list. `AppShell` has the `bandControl` slot at that place, and `Segmented` has the dot for a new item since 0.241.0. Issue 979 names the `TopBar`, so the pages show the bar form only.

## Kit rules

- Split dialog, the modal content: "Interrupt with a question", Component choice. Kit conflict.
- Split dialog and start dialog, the buttons: "Make the committing action stand out", Component choice. "Keep the words", Button labels.
- Start dialog, the templates: "Choose the form of a choice", Component choice.
- Start dialog, the disabled button: "Disabled control legibility", Accessibility minimums.
- Start dialog, the form: "Interrupt with a question", Except, Component choice.
- Product switcher, the pills: "Match controls to panels", Except, Component choice. "Keep a chosen option quiet", Colour and theming.
- Product switcher, the dot and the tabs: "Limit selection accents", Colour and theming.
- Product switcher, the product that is not set up: "Explain what is missing and show a useful next step", Empty states.
- Product menu, the button: "Show only the value", Dropdown.
- Account menu, the Business row: "Limit the account menu to identity and the way in", Account and settings. Kit conflict.
- Drawer: "One-record drawer", "Drawer or page", "Status after the title", "Save under the form", "Grouped content", "Header and group dividers" and "Spaced label rows", Drawers.
- Drawer, the head and foot buttons: "Earn a wordless button", Button labels.
- Tables: "Use the right surface" and "Scroll instead of squeezing", Dense tables.
- Each focus state: "Focus rings", The full state set. "Focus ring contrast", Accessibility minimums.
