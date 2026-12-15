# Slice d, design variants, round 2, for issue 979

[designer] claude-fable-5-2. This branch holds round 2 of the design proposals for the slice d parts of issue 979. It changes no shipped component and no guideline.

Round 1 is in [../979d/notes.md](../979d/notes.md). The review cut of round 1 is on the branch `design/979d-review`, in `.design/979d-review/cut.md`. Round 2 answers the owner's notes on round 1.

The audience is the owner, who picks a form for each part, and the builder, who builds it. Each page is a self-contained HTML file with fabricated demo data, the light theme and the default accent. Each page reads `location.hash` at load and on `hashchange`. `#a` and `#b` open the variants. Page 04 also has `#c`.

Each design starts from a pattern of the sketch library. The template picture stands beside the design picture. A table gives each difference from the template and the kit rule that causes it.

Kind page of the design skill: `references/app-screens.md`. The review in this file is a self-review.

## The owner's notes and the answers

| # | The owner's note on round 1 | Round 2 |
| --- | --- | --- |
| 1 | The split dialog is accepted. "why you use the same font type everywhere? where the rule comes from" | No rule asks for one type. It came from the default of the kit `KeyValueList`. Page 01 shows 2 type forms. |
| 2 | "dont you think that radio everything look too huge? I like the window btw" | The window stays. The start choice is 124px or 100px high. In round 1 it was 208px high with a button below it. |
| 3 | "why? the both looks bad in the topbar" | No top bar form. The product switch stands at the head of the side band. |
| 4 | "i dont like the solution" (the Business row in the account menu) | The business switch is outside the account menu. Page 04 shows 3 places. |
| 5 | The Drawer is accepted. | No change. |

## Kit conflict

One variant asks for something that a kit rule does not allow. It is page 02, variant #b. Variant #a of that page follows the kit.

The rule is "Give a form one control size", on the Component choice page:

> **Rule:** Give a form's fields, selects and buttons one large step.
>
> **Why:** Mixed heights break the column the eye scans.
>
> **Do:** All at the large step.
>
> **Don't:** Small controls under a large field.
>
> **Except:** Bars follow Size the bar to the rows on the Dense tables page. Width follows Size a field to its input on the Text length page.

Variant #b puts 5 small tiles above a text field of the usual size. The rule "Choose the form of a choice" on the same page also says: "Long labels take radio buttons or checkboxes." The tile names have 2 to 4 words. There are two ways.

1. Follow the kit. The start choice is a group of radio buttons. Page 02 #a shows this way.
2. Change the kit. The exception of "Give a form one control size" gets this text: `**Except:** Bars follow Size the bar to the rows on the Dense tables page. Width follows Size a field to its input on the Text length page. A group of choice tiles that stands alone on its row above the fields may take the small step.` Page 02 #b shows this way.

### The two kit conflicts of round 1

- An explanation in a modal: the owner said that a dialog may explain something. So the build adds this sentence to the exception of "Interrupt with a question", as the review cut proposed: "A modal may hold an explanation that the reader opens from a button that names it."
- A business switch in the account menu: the owner rejected that form. The rule "Limit the account menu to identity and the way in" stays as it is. No variant of page 04 breaks it.

## Criteria

| # | File | Template | Variant | Title |
| --- | --- | --- | --- | --- |
| 1 | [01-split-dialog.html](01-split-dialog.html) | `onboarding/explainer-dialog` | #a | Small labels, strong values |
| 1 | [01-split-dialog.html](01-split-dialog.html) | `onboarding/explainer-dialog` | #b | Lead sentence, plain facts |
| 2 | [02-start-dialog.html](02-start-dialog.html) | `pickers/rule-start-dialog` | #a | Plain radio rows |
| 2 | [02-start-dialog.html](02-start-dialog.html) | `pickers/rule-start-dialog` | #b | Small choice tiles |
| 3 | [03-product-switcher.html](03-product-switcher.html) | `navigation/product-switcher` | #a | Product tiles at the band head |
| 3 | [03-product-switcher.html](03-product-switcher.html) | `navigation/product-switcher`, hard case "more than 4 products" | #b | Product menu at the band head |
| 4 | [04-business-switch.html](04-business-switch.html) | `navigation/account-menu`, variation `workspace` | #a | Business menu at the band head |
| 4 | [04-business-switch.html](04-business-switch.html) | `layouts/app-frame`, variation `side-list` | #b | Business menu above product tiles |
| 4 | [04-business-switch.html](04-business-switch.html) | The kit showcase `apps-entity-switcher` | #c | Business menu in the title row |
| 5 | [../979d/05-drawer-list.html](../979d/05-drawer-list.html) | `data/list-with-pane`, variation `pane-floats` | #a | Drawer over a kept list |

The final picture of each variant is `shots/<page>-<variant>-1280.png`. No separate `screen.png` exists.

## 1. Modal split form, the type

**Where the one type came from.** No kit rule asks for it. The kit `KeyValueList` draws a label and its value in the `body` rank: 15px, normal weight. Round 1 used that default. The intro was a paragraph in the same rank. The kit asks for the opposite on the Labels and titles page. "Use body ink" says: "use size, weight and spacing for hierarchy". "Give each kind of fact its own look" says: "Give facts that mean different things different looks side by side."

**What a good variant does.** The designer set these points before the variants:

1. The eye finds each value first, because the value is the answer.
2. Each role has its own look: the intro, the label and the value.
3. Each size and weight is a kit rank or a kit token. Each word keeps the body ink or the strong ink.
4. The title of the dialog stays the most visible text.

**#a, Small labels, strong values.** Each label takes the kit `label` rank and each value is semibold in the strong ink, so the 4 values are the first thing that the eye finds, and the intro stays plain.

**#b, Lead sentence, plain facts.** The intro takes the size of the kit `card-title` rank as a lead and each value is medium, so the dialog reads as a sentence with details, and the lead is as large as the title of the dialog.

| Template | Design #a | Design #b |
| --- | --- | --- |
| ![Template, 1280](../979d/template/explainer-dialog--dialog-open.png) | ![Design a, 1280](shots/01-a-1280.png) | ![Design b, 1280](shots/01-b-1280.png) |
| ![Template, 390](../979d/template/explainer-dialog--dialog-open-390.png) | ![Design a, 390](shots/01-a-390.png) | ![Design b, 390](shots/01-b-390.png) |

Measured type at 1280x800 and 390x844:

| Part | Round 1 | #a | #b |
| --- | --- | --- | --- |
| Title of the dialog | 19px, semibold, strong ink | Same | Same |
| Intro | 15px, normal | 15px, normal | 19px, normal |
| Label | 15px, normal | 13px, medium | 15px, normal |
| Value | 15px, normal | 15px, semibold, strong ink | 15px, medium |

The layout of the dialog is the accepted layout of round 1. The table of round 1 gives its differences from the template. These differences are new:

| Template | Design | Rule |
| --- | --- | --- |
| Each fact has a small label above a larger value. | #a: the label is smaller and stands beside its value, on one baseline. | Foundations, "Six ranks": the `label` rank is `--text-sm` with `--weight-medium`. Components, Drawer: "A value stays beside its label." |
| The value is the heavier part of a fact. | #a: the value is `--weight-semibold` in `--strong`. #b: the value is `--weight-medium`. | Content emphasis, "Follow the consequence": "each value heavier than its label". The kit `SplitLayout` already draws its values in `--weight-medium`. |
| The label is grey. | The label keeps the body ink in each variant. | Labels and titles, "Use body ink": "Use body ink for all words; use size, weight and spacing for hierarchy." |
| The intro is plain text of one size. | #a: same. #b: the intro is `--text-lg` with `--weight-normal` and `--line-body`. | Foundations, "Six ranks": these are the values of the `card-title` rank. The kit has no lead rank. No kit rule forces this. It is the designer's choice. |

Design skill rules for each choice:

- #a: Similarity, "Give different roles different styles." Hierarchy, "Make the most important thing the most visible". Typography, "Assign roles before sizes": the roles are body, label and value.
- #b: Typography, "Use size and weight for emphasis before decoration. Keep few text tiers in one block, usually two". The two tiers are the lead and the facts.

States:

| #a hover | #a focus on the action | #a focus on the close | #a closed, focus on the opener | #a 820 |
| --- | --- | --- | --- | --- |
| ![Hover](shots/01-a-1280-hover.png) | ![Focus](shots/01-a-1280-focus.png) | ![Focus on the close](shots/01-a-1280-focus-close.png) | ![Closed](shots/01-a-1280-closed.png) | ![820](shots/01-a-820.png) |

| #b hover | #b focus on the action | #b focus on the close | #b closed, focus on the opener | #b 820 |
| --- | --- | --- | --- | --- |
| ![Hover](shots/01-b-1280-hover.png) | ![Focus](shots/01-b-1280-focus.png) | ![Focus on the close](shots/01-b-1280-focus-close.png) | ![Closed](shots/01-b-1280-closed.png) | ![820](shots/01-b-820.png) |

| | Right when | Cost |
| --- | --- | --- |
| #a | The facts are the answer, and the reader scans them. | The label is 13px, the smallest text in the dialog. |
| #b | The sentence is the answer, and the facts are details. | The lead has the size of the title. At 390px it takes 4 lines, and the dialog is 20px higher. |

The designer's lean is #a. It meets the 4 points. #b does not meet point 4.

Proposed design-system change: `KeyValueList` gets a form whose label is in the `label` rank and whose value is `--weight-semibold` in `--strong`. Today the page CSS sets these 3 declarations. The nearest kit form is the default list, which is round 1.

Proposed design-system change: the type ranks get a `lead` rank for the first paragraph of a dialog, `--text-lg` with `--weight-normal`. Today #b takes the values of the `card-title` rank. The nearest kit form is the `body` rank, which is #a.

**Outcome.** A `Modal` shows a split form with a text half and a picture half. At 720px and less the picture half stands below the text and above the action. In the text half, a fact label and its value have different type, from the kit ranks.

**Tests.**
- A React test: the split form renders both halves, and assistive technology does not read the picture half.
- A keyboard test: Tab stays in the dialog, Escape closes it, and the focus returns to the opener.
- A story of the split form at 390x844, 820x1180 and 1280x800. At 390x844 the picture is below the text.
- A browser check on that story: the computed size and weight of the label differ from those of the value. A React test has no computed style.

## 2. Modal start choice

**What a good variant does.**

1. The choice takes less room than in round 1, and no option has its own frame and second line.
2. All starts stay visible with their full names.
3. The committing button stays the strongest control of the dialog.
4. The window stays as the owner saw it: the "or" line, the text field with its counter, and 2 buttons.

**#a, Plain radio rows.** The 5 starts are plain radio buttons of the kit `CheckList` in 2 columns, so each option is one quiet line, and the group still takes 3 lines.

**#b, Small choice tiles.** The 5 starts are small tiles of the kit `Segmented`, so the choice is the lowest form, and the tiles look like more buttons beside "Cancel" and "Create draft".

| Template | Design #a | Design #b |
| --- | --- | --- |
| ![Template, 1280](../979d/template/rule-start-dialog--dialog.png) | ![Design a, 1280](shots/02-a-1280.png) | ![Design b, 1280](shots/02-b-1280.png) |
| ![Template, kind chosen](../979d/template/rule-start-dialog--kind-chosen.png) | ![Design a, chosen](shots/02-a-1280-selected.png) | ![Design b, chosen](shots/02-b-1280-selected.png) |
| ![Template, described](../979d/template/rule-start-dialog--described.png) | ![Design a, described](shots/02-a-1280-described.png) | ![Design b, described](shots/02-b-1280-described.png) |
| ![Template, 390](../979d/template/rule-start-dialog--dialog-390.png) | ![Design a, 390](shots/02-a-390.png) | ![Design b, 390](shots/02-b-390.png) |

Measured height in px:

| Part | Round 1 | #a | #b |
| --- | --- | --- | --- |
| The choice group at 1280x800 | 208, and the "Empty form" button below it | 124 | 100 |
| The dialog at 1280x800 | 661 | 511 | 487 |
| The choice group at 390x844 | 332 | 196 | 140 |
| The dialog at 390x844 | 785 | 583 | 527 |
| The text field | 98 | 98 | 98 |

| Template | Design | Rule |
| --- | --- | --- |
| 4 toggle buttons, each with a glyph in a box. | #a: 5 radio buttons in 2 columns, and in 1 column at 560px and less. | Component choice, "Choose the form of a choice", Except: "Long labels take radio buttons or checkboxes." |
| 4 toggle buttons, each with a glyph in a box. | #b: 5 small tiles with no glyph. They take 2 lines at 1280px and 3 lines at 390px. | Component choice, "Choose the form of a choice": "Use tiles alone on their row". Button labels, "Let the glyph repeat the verb": no kit glyph depicts these 5 starts. See "Kit conflict" at the top for the small step. |
| A text link with a pencil, "Create custom rule". | "Empty form" is the fifth option of the group. Round 1 had a button for it. | Component choice, "Make the committing action stand out": the dialog has one committing button and no second one. |
| A line with the word "or". | The kit divider with the word "or". | No change. |
| A label with a sparkle glyph, and a sparkle on the main button. | The label and the button have words only. | As in round 1. No kit rule forces this. |
| The counter "0/1000 characters" stands below the field. | Same. The counter is the hint line of the kit `TextArea`. | No change. |
| "Generate rule" is disabled until the reader types. | "Create draft" is disabled until an option or a sentence exists. Then it is the primary button, and "Cancel" is a ghost button. | Component choice, "Make the committing action stand out". Accessibility minimums, "Disabled control legibility". |
| The template ends at the dialog. | The form opens in the same `Modal`, with "Back" and "Create rule". | As in round 1. Component choice, "Interrupt with a question", Except: a content-sized modal for a short form. |

Each start opens the form through "Create draft". If an option and a sentence both exist, the sentence fills the fields and the option gives the name. The page has one fixed sample draft for the sentence, because it has no service.

The page opens the dialog at load. So the first close has no opener to return to. Open the dialog from "New rule" to see the focus return.

States:

| #a hover | #a focus | #a option chosen | #a form from an option | #a empty form | #a 820 |
| --- | --- | --- | --- | --- | --- |
| ![Hover](shots/02-a-1280-hover.png) | ![Focus](shots/02-a-1280-focus.png) | ![Chosen](shots/02-a-1280-selected.png) | ![Form](shots/02-a-1280-form-template.png) | ![Empty form](shots/02-a-1280-form.png) | ![820](shots/02-a-820.png) |

| #b hover | #b focus | #b option chosen | #b form from an option | #b empty form | #b 820 |
| --- | --- | --- | --- | --- | --- |
| ![Hover](shots/02-b-1280-hover.png) | ![Focus](shots/02-b-1280-focus.png) | ![Chosen](shots/02-b-1280-selected.png) | ![Form](shots/02-b-1280-form-template.png) | ![Empty form](shots/02-b-1280-form.png) | ![820](shots/02-b-820.png) |

| #a chosen, 390 | #a form, 390 | #b chosen, 390 | #b form, 390 |
| --- | --- | --- | --- |
| ![a chosen, 390](shots/02-a-390-selected.png) | ![a form, 390](shots/02-a-390-form-template.png) | ![b chosen, 390](shots/02-b-390-selected.png) | ![b form, 390](shots/02-b-390-form-template.png) |

| | Right when | Cost |
| --- | --- | --- |
| #a | The names are long, or more starts come later. It follows each kit rule. | The group is 24px higher than #b at 1280px, and 56px higher at 390px. |
| #b | The dialog must be as low as possible. | It needs the kit change of "Kit conflict". The tiles read as buttons, and the last line of tiles is not full. |

The designer's lean is #a.

**Outcome.** A start dialog offers the starts as one group of one-line options, the templates and the empty form, and a sentence field. "Create draft" opens the form in the same dialog. With an option and a sentence, the sentence wins.

**Tests.**
- A React test for each start: a template, the empty form, a sentence, and an option with a sentence. Each test checks the callback and its value.
- A React test: "Create draft" is disabled until an option or a sentence exists.
- A keyboard test: the group is one Tab stop, the arrow keys move and choose in it, Tab stays in the dialog, and Escape closes it.
- A story of the start dialog and a story of the open form at 390x844, 820x1180 and 1280x800.

## 3. Product switch at the head of the side band

The switch stands in the `bandControl` slot of `AppShell`, under the head of the side band. On a phone the side band is the menu drawer, and the switch stands at its head.

**What a good variant does.**

1. The current product is clear at a glance.
2. The reader notices a new product without a press.
3. The form holds for the number of products of the app.
4. It works on a phone.

**#a, Product tiles at the band head.** The kit `Segmented` shows 3 products as small tiles with a glyph, and the new product has the kit dot, so each product is one press away, and the third tile goes to a second line in the 216px band.

**#b, Product menu at the band head.** The kit `Dropdown` names the current product on its button and lists 6 products with their glyphs, so the form holds for each number of products, and the other products and the word "New" show only after a press.

| Template | Design #a | Design #b |
| --- | --- | --- |
| ![Template, first product](../979d/template/product-switcher--first-product.png) | ![Design a, 1280](shots/03-a-1280.png) | ![Design b, 1280](shots/03-b-1280.png) |
| ![Template, second product](../979d/template/product-switcher--second-product.png) | ![Design a, second product](shots/03-a-1280-second.png) | ![Design b, menu open](shots/03-b-1280-open.png) |
| ![Template, not set up](../979d/template/product-switcher--not-set-up.png) | ![Design a, not set up](shots/03-a-1280-not-set-up.png) | ![Design b, not set up](shots/03-b-1280-not-set-up.png) |
| ![Template, 390](../979d/template/product-switcher--first-product-390.png) | ![Design a, 390, menu drawer](shots/03-a-390-drawer.png) | ![Design b, 390, menu drawer, list open](shots/03-b-390-drawer-open.png) |

| Template | Design | Rule |
| --- | --- | --- |
| A pale track of 2 to 4 products on one line. | #a: tiles with a gap and no track. 2 tiles stand on the first line. The third tile takes a second line. | The kit `Segmented` draws tiles that wrap. The 3 names need 258px without their glyphs, and the column is 216px. Component choice, "Choose the form of a choice": "Use tiles alone on their row". |
| The current product is a raised tile. | #a: the current tile has the neutral selected fill. #b: the button names the product, and its row has the selected fill and a tick. | Foundations: `--selected-fill` is for "the current or selected entry of a list or menu". Colour and theming, "Keep a chosen option quiet". |
| A new product has a dot until the reader opens it one time. | #a: same, with the kit dot, and assistive technology hears "new". #b: the row has the word "New". The button shows no mark. | Colour and theming, "Limit selection accents", Except: "A new item's dot is accent: it marks news." The kit `Dropdown` row has a `badge` and no dot. Dropdown, "Show only the value": the button shows only the product. |
| More than 4 products: "Use a menu at the head of the side list." | #b: a menu with 6 products and no search field. | Component choice, "Choose the form of a choice": "otherwise a quiet dropdown". "Add dropdown search", Except: "Search is optional at six to nine." |
| Each product has a glyph. | Same in each variant. Each tile keeps its name. | Button labels, "Earn a wordless button": a product glyph is not a glyph learned everywhere, so no tile is wordless. |
| A product that is not set up shows a page with one filled button to start and one lighter button, "Read more". | An `EmptyState` with "Set up Payroll" and "Read more". | Empty states, "Explain what is missing and show a useful next step". |
| On a phone the switch stands in a bar above the page. | The switch stands at the head of the menu drawer. A product pick closes the drawer. | The kit `AppShell` moves the side band into the menu drawer on a phone. The page, "Keep one shell". |

The tiles of #a are one radio group with the name "Product". It is one Tab stop, and the arrow keys move and choose. The button of #b has the name "Product: Banking".

States:

| #a hover | #a focus | #a after the start | #a dot gone | #a 820 | #a 390 | #a not set up, 390 |
| --- | --- | --- | --- | --- | --- | --- |
| ![Hover](shots/03-a-1280-hover.png) | ![Focus](shots/03-a-1280-focus.png) | ![Started](shots/03-a-1280-started.png) | ![Seen](shots/03-a-1280-seen.png) | ![820](shots/03-a-820.png) | ![390](shots/03-a-390.png) | ![Not set up, 390](shots/03-a-390-not-set-up.png) |

| #b hover | #b focus | #b open, focus on a row | #b open, hover | #b "New" gone | #b 820 | #b 820, open | #b 390 | #b 390, menu drawer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Hover](shots/03-b-1280-hover.png) | ![Focus](shots/03-b-1280-focus.png) | ![Open, focus](shots/03-b-1280-open-focus.png) | ![Open, hover](shots/03-b-1280-open-hover.png) | ![Seen](shots/03-b-1280-seen.png) | ![820](shots/03-b-820.png) | ![820, open](shots/03-b-820-open.png) | ![390](shots/03-b-390.png) | ![390, drawer](shots/03-b-390-drawer.png) |

| | Right when | Cost |
| --- | --- | --- |
| #a | The app has 2 to 4 products. The reader sees each product and the new mark at once. | The tiles take 2 lines for 3 or 4 products. The lone third tile is as wide as the band. |
| #b | The app has 5 or more products, or long product names. | A change takes 2 presses. The new product is not visible until the reader opens the menu. |

The designer's lean is #a for an app with at most 4 products, because it shows and does not ask the reader to open a list.

The designer did not build these forms:

- Tiles with a glyph and no name. They fit on one line, but they break "Earn a wordless button".
- The underline form of `Segmented`. The 3 names need about 252px, and it reads as tabs of the page.
- The kit `ViewSwitch`. It is a part of `TopBar`.
- A form in the top bar. The owner rejected it.

Proposed design-system change: `Segmented` gets a one-line form for a narrow column, in which the tiles share the width in equal parts and a long name is cut. Today the 3 names of #a need 258px without their glyphs, and the column is 216px. The nearest kit form is the wrapped line of #a.

Proposed design-system change: a row of `Dropdown` gets `isNew`, with the kit dot and the word "new" for assistive technology, as `Segmented` and `Tabs` have. The nearest kit form is the `badge` text "New" of #b.

**Outcome.** The `AppShell` has a product switch at the head of the side band, and at the head of the menu drawer on a phone. It marks the current product, and it marks a new product until the reader opens it one time.

**Tests.**
- A React test for each form: the switch callback gets the product, and the current product has its mark. The mark is the checked radio in #a and the selected row with the product name on the button in #b.
- A React test: the mark of a new product shows, assistive technology hears "new", and after the first open the mark is gone and no tile moves.
- A keyboard test of #a: the group is one Tab stop, and the arrow keys move and choose.
- A keyboard test of #b: Enter opens the menu, the arrow keys move, Enter chooses, and Escape closes the menu with the focus on its button.
- A showcase story of each form at 390x844, 820x1180 and 1280x800, with 3 products for #a and 6 products for #b, and a story of a product that is not set up.
- A browser check at 390x844: the switch is in the menu drawer, and a product pick closes the drawer. A React test has no layout.

## 4. Business switch outside the account menu

The switch is the kit `Dropdown` in its select form. Its button shows the open business, and its name is "Business: Linden Bakery". The list holds the businesses only. A pick changes the data and keeps the section. The account menu at the foot of the band keeps its kit rows.

**What a good variant does.**

1. The reader sees the open business on each page without a press.
2. The switch is outside the account menu.
3. It works with the product switch of criterion 3.
4. It works on a phone.

**#a, Business menu at the band head.** The business select stands alone at the head of the side band, as the template `workspace` has it, so the business is the first thing in the band, and on a phone it is inside the menu drawer.

**#b, Business menu above product tiles.** The business select stands above the product tiles of criterion 3 #a, so the band reads from business to product to section, and the head of the band holds 3 lines of controls.

**#c, Business menu in the title row.** The business select stands in the tools of the page title, as the kit showcase `apps-entity-switcher` has it, so it is visible on a phone with no press, and each page must carry it.

| Template | Design #a | Design #b | Design #c |
| --- | --- | --- | --- |
| ![Template, workspace closed](template/account-menu-workspace--workspace-closed.png) | ![Design a, 1280](shots/04-a-1280.png) | ![Design b, 1280](shots/04-b-1280.png) | ![Design c, 1280](shots/04-c-1280.png) |
| ![Template, workspace menu open](template/account-menu-workspace--workspace-menu-open.png) | ![Design a, open](shots/04-a-1280-open.png) | ![Design b, open](shots/04-b-1280-open.png) | ![Design c, open](shots/04-c-1280-open.png) |
| ![Template, app frame with a side list](template/app-frame-side-list--side-list-section-selected.png) | ![Design a, after the switch](shots/04-a-1280-switched.png) | ![Design b, after the switch](shots/04-b-1280-switched.png) | ![Design c, after the switch](shots/04-c-1280-switched.png) |
| ![Template, workspace menu open, 390](template/account-menu-workspace--workspace-menu-open-390.png) | ![Design a, 390, menu drawer, list open](shots/04-a-390-drawer-open.png) | ![Design b, 390, menu drawer, list open](shots/04-b-390-drawer-open.png) | ![Design c, 390, list open](shots/04-c-390-open.png) |

The template `layouts/app-frame`, variation `side-list`, puts the account menu above the product switcher at the head of the side list. Its phone state is [template/app-frame-side-list--side-list-menu-open-390.png](template/app-frame-side-list--side-list-menu-open-390.png). #b follows that order.

| Template | Design | Rule |
| --- | --- | --- |
| The head of the side list shows a square picture with the first letter of the business. | No picture. The button shows the name and a chevron. | Components, Avatar: "`Avatar` shows a person beside their name, never in place of the name." The kit has no mark for a business. |
| The head takes the place of the product name. | The kit head keeps the lockup and the fold button. The switch stands under it, in `bandControl`. | Components, Page shell: "`bandControl` stands under the sidebar head." The page, "Align the sidebar on one column". |
| The menu has a block with the name and the plan, 5 settings links, "Add a business", "Link a business", Help and Sign out. | The list holds the businesses only. The current one has the selected fill and a tick. | Account and settings, "Limit the account menu to identity and the way in": Support and Sign out stay in the account menu. A setting has its own page. An app adds "Add a business" as its own row. |
| The chevron shows on hover and on keyboard focus only. | The chevron always shows. | The kit `Dropdown` button. Dropdown, "Show only the value". |
| The account menu and the business menu are one menu at the head. | The account block stays at the foot of the band, with the kit account menu. | The kit `AppShell`. The owner rejected a business switch in the account menu. |
| #b: the template has no rule for the 2 switches together, only their order. | #b: the select stands on its own line, and the tiles stand below it with an 8px gap. | Component choice, "Choose the form of a choice": "Use tiles alone on their row". The 8px gap is `--space-2`. |
| #c: the templates have no business switch in the page. | #c: the small select stands at the end of the title row. At 390px it stands under the title. | The kit showcase `apps-entity-switcher` uses the `tools` slot with the small `Dropdown`. The page, "Keep one shell". |
| On a phone the head is a bar above the page, and the menu takes the width of the screen. | #a and #b: the switch stands at the head of the menu drawer. After a business pick the drawer stays open, and the focus is on the button. A product pick in #b closes the drawer. | The kit `AppShell` moves the side band into the menu drawer on a phone. |

States, #a:

| Hover | Focus | Open, focus on a row | Open, hover | 820 | 820, open | 390 | 390, menu drawer | 390, after the switch |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Hover](shots/04-a-1280-hover.png) | ![Focus](shots/04-a-1280-focus.png) | ![Open, focus](shots/04-a-1280-open-focus.png) | ![Open, hover](shots/04-a-1280-open-hover.png) | ![820](shots/04-a-820.png) | ![820, open](shots/04-a-820-open.png) | ![390](shots/04-a-390.png) | ![390, drawer](shots/04-a-390-drawer.png) | ![390, switched](shots/04-a-390-drawer-switched.png) |

States, #b:

| Hover | Focus | Open, focus on a row | Open, hover | Focus on a product | Second product | Product not set up |
| --- | --- | --- | --- | --- | --- | --- |
| ![Hover](shots/04-b-1280-hover.png) | ![Focus](shots/04-b-1280-focus.png) | ![Open, focus](shots/04-b-1280-open-focus.png) | ![Open, hover](shots/04-b-1280-open-hover.png) | ![Product focus](shots/04-b-1280-product-focus.png) | ![Second](shots/04-b-1280-second.png) | ![Not set up](shots/04-b-1280-not-set-up.png) |

| 820 | 820, open | 390 | 390, menu drawer | 390, after the switch |
| --- | --- | --- | --- | --- |
| ![820](shots/04-b-820.png) | ![820, open](shots/04-b-820-open.png) | ![390](shots/04-b-390.png) | ![390, drawer](shots/04-b-390-drawer.png) | ![390, switched](shots/04-b-390-drawer-switched.png) |

States, #c:

| Hover | Focus | Open, focus on a row | Open, hover | 820 | 820, open | 390 | 390, after the switch |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ![Hover](shots/04-c-1280-hover.png) | ![Focus](shots/04-c-1280-focus.png) | ![Open, focus](shots/04-c-1280-open-focus.png) | ![Open, hover](shots/04-c-1280-open-hover.png) | ![820](shots/04-c-820.png) | ![820, open](shots/04-c-820-open.png) | ![390](shots/04-c-390.png) | ![390, switched](shots/04-c-390-switched.png) |

| | Right when | Cost |
| --- | --- | --- |
| #a | The app has one product. The business is the frame of each page. | On a phone the business is not on the page. A change takes 3 presses: Menu, the button and the business. |
| #b | The app has more than one product and more than one business. | The same cost on a phone. The head of the band is 116px high before the first section. |
| #c | The business changes the data of some pages only, or the phone is the main device. | It reads as a filter of the page. Each page must carry it at the same place. |

The designer's lean is #b if criterion 3 takes the tiles, and #a for an app with one product. #c is the form that needs no new decision, because the kit showcase already has it.

The designer did not build these forms:

- A switch in the account block at the foot of the band. `AppShell` has no slot there. On a phone that block is at the foot of the menu drawer. The switch would also stand beside the account menu, which the owner rejected.
- A row in the account menu. The owner rejected it.

**Outcome.** A business switch outside the account menu names the open business. A pick changes the data of the page and keeps the section. The account menu keeps its kit rows.

**Tests.**
- A React test: the button has the name "Business" with the open business. A pick calls the switch callback with that business, and only the current business is selected.
- A keyboard test: Enter opens the list, the arrow keys move, Enter chooses, and Escape closes the list with the focus on the button.
- A showcase story at 390x844, 820x1180 and 1280x800. For #b the story also has the product tiles.
- A browser check at 390x844. For #a and #b the switch is in the menu drawer, and the drawer stays open after a pick. For #c the switch stands under the title. A React test has no layout.

## 5. Drawer over a kept list

The owner accepted the Drawer. This round changes nothing. The page is [../979d/05-drawer-list.html](../979d/05-drawer-list.html), and its pictures, its table of differences and its checks are in [../979d/notes.md](../979d/notes.md).

**Outcome 1.** While the Drawer is open, the row of the open record has the selected fill, and after the Drawer closes the list has the same scroll place and the focus is on the link of that row.

**Outcome 2.** The Drawer head and foot stay fixed while only the body scrolls.

**Tests.**
- A React test: the row of the open record has the current mark while the Drawer is open and no mark after it closes. After Escape, the focus is on the link of that row.
- A browser walk on the story, in the form of the pager scroll walk: the page scroll place is the same before the open, while open and after the close. A React test has no layout, so it cannot prove the scroll place.
- A story with a long body at 390x844 and 1280x800. The walk scrolls the body to its end and checks that the head and the foot do not move.

## Verification

The record is [verification.json](verification.json). It holds 101 states and the interaction checks.

| Page | States | Sideways scroll | axe violations |
| --- | --- | --- | --- |
| 01 | 14 | None | None |
| 02 | 22 | None | None |
| 03 | 24 | None | None |
| 04 | 41 | None | None |

Each variant has its 3 base states at 390x844, 820x1180 and 1280x800. The page width was equal to the viewport width in each state. Page 05 has no new state. Its record is in `../979d/verification.json`.

The axe finding of round 1 on page 03 does not occur. It was on the account button of the kit `TopBar`, and round 2 has no `TopBar`.

Interaction checks at 1280x800:

- Page 01: the Tab order is Close, the dialog body, "Got it", Close. After an open from the button, Escape closes the dialog and the focus is on the button.
- Page 02 #a: "Create draft" is disabled at load. The focus is on the first radio button. Arrow Down chooses "Repeat a transfer", and the button is enabled.
- Page 02 #b: the focus is on the first tile. Arrow Right chooses "Repeat a transfer", and the button is enabled. "Create draft" opens the form with "Back" and "Create rule".
- Page 03 #a: the tiles are one Tab stop. Arrow Right chooses Invoices, and the focus is on that tile. The first 2 tiles are 104px wide on one line, and the third is 216px wide on the next line.
- Page 03 #b: Enter opens the menu. Two presses of Arrow Down reach Invoices. Enter chooses it, the menu closes, and the focus is on the button, "Product: Invoices". Escape closes an open menu with the focus on the button.
- Page 04, each variant: Enter opens the list. Two presses of Arrow Down reach Linden Wholesale. Enter chooses it, the first row changes from 18,420.55 to 61,075.10, and the focus is on the button, "Business: Linden Wholesale".
- Page 04 #a at 390x844: after a pick in the menu drawer, the drawer is open, the table has the data of the new business, and the focus is on the button.
- Page 03 #a and #b, and page 04 #b, at 390x844: after a product pick in the menu drawer, the drawer is closed, the page shows the product, and the focus is on the Menu button.

Each page loads nothing from the network. The fonts, the styles and the script are inline.

These checks cover Chromium, the light theme and the default accent. They do not prove screen-reader behaviour, the dark theme, the other accents or forced colours.

### AI-look scan

The `ai-slop-detector` CLI gives `warn` with 3 warnings on each HTML file. All 3 are in the inlined kit stylesheet: the gradient text of `.ui-proposed__text` and `.ui-hero__title .grad`, and the blur of `.ui-drop--page`. A check of the drawn DOM of each variant found no element with one of these classes, no gradient text and no backdrop blur.

The copy scan of the sources warns on 3 button labels of more than one word: "Got it", "Set up Payroll" and "Read more". They stay. The template has "Got it" and "Read more", and "Set up Payroll" names its result. Page 02, `proto.css` and `shared.tsx` pass.

### Story CSS gates

`stories/story-css.test.js`: 26 tests pass. `react/src/story-css.test.ts`: 37 tests pass. These gates read the stories of the kit. They do not read `.design/`.

`src/proto.css` holds the page CSS of the prototypes. Most of it places kit parts. These declarations are type or paint, and a build moves each one into the kit or drops it:

- Page 01: the split grid of the `Modal` body and the `--surface-3` ground of the picture half, as in round 1.
- Page 01 #a: the size and weight of the label, and the weight and ink of the value.
- Page 01 #b: the size, weight and line height of the first paragraph, and the weight of the value.

The CSS of pages 02, 03 and 04 only places kit parts: the 2 columns of the radio group, the label above the tiles, the margin of the "or" line, and the stack of the 2 switches.

## Self-review

Verdict: `warn`. The builder of these pages made this review.

- P1, danger. Page 02 #b breaks "Give a form one control size". It needs the owner's answer to "Kit conflict" before a build. Page 02 #a has no finding.
- P2, warn. Page 01 #b: the lead is 19px, as the title of the dialog. Only the weight separates them. The Hierarchy law asks for the title as the largest text.
- P2, warn. Page 03 #a: the third tile takes its own line and the full width of the band, so the 3 tiles do not have one size. The proposed one-line form of `Segmented` removes this.
- P2, warn. Page 04 #a and #b at 390px: the open business is not on the page. The reader opens the menu drawer to see it.
- P2, warn. Page 02, the form: each field takes the full column of the dialog, also the Amount field. The build sizes it by "Size a field to its input" on the Text length page, as the review cut says.
- P3, warn. Page 04 #a and #b: the business button is 151px wide in the 216px column, and the product tiles below it fill the column.
- P3, warn. The small tiles are 32px high and the business button is 36px or 32px high. These are kit sizes. The Fitts law of the design skill asks for 44px, and the kit token wins.

Not seen: the dark theme, the other accents, forced colours, reduced motion, a screen reader, and a touch device.

## For the build

Pages 03 and 04 use kit parts only, so each one can be a Storybook showcase with no new component. These parts are missing in the kit. Each one is a proposal, not a decision.

- `Modal`: a split form with a text half, a picture half and the action in the text half, as in round 1.
- `KeyValueList`: the form of page 01 #a, or a `lead` rank for page 01 #b.
- `Segmented`: a one-line form for a narrow column.
- `Dropdown`: `isNew` on a row.
- A mark for a business, if the owner wants the square letter picture of the template. The kit `Avatar` is for a person.

## Kit rules

- Split dialog, the label and the value: "Use body ink" and "Give each kind of fact its own look", Labels and titles. "Follow the consequence", Content emphasis. "Six ranks", Foundations.
- Split dialog, the modal content: "Interrupt with a question", Component choice. The owner accepted the change.
- Start dialog, the options: "Choose the form of a choice", Component choice. "Give a form one control size", Component choice. Kit conflict for #b.
- Start dialog, the tiles of #b: "Let the glyph repeat the verb", Button labels.
- Start dialog, the buttons: "Make the committing action stand out", Component choice. "Disabled control legibility", Accessibility minimums.
- Start dialog, the form: "Interrupt with a question", Except, Component choice.
- Product switch, the tiles: "Choose the form of a choice", Component choice. "Earn a wordless button", Button labels. "Keep a chosen option quiet", Colour and theming.
- Product switch, the new mark: "Limit selection accents", Except, Colour and theming.
- Product switch, the menu: "Show only the value", Dropdown. "Add dropdown search", Except, Component choice.
- Product switch, the product that is not set up: "Explain what is missing and show a useful next step", Empty states.
- Product switch and business switch, the place: "Keep one shell" and "Align the sidebar on one column", The page.
- Business switch, the list: "Limit the account menu to identity and the way in", Account and settings. "Show only the value", Dropdown.
- Business switch, no letter picture: Avatar, Components.
- Business switch above the tiles: "Choose the form of a choice", Component choice.
- Each focus state: "Focus rings", The full state set. "Focus ring contrast", Accessibility minimums.
- Drawer: no change. The rules are in the notes of round 1.
