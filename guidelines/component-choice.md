# Component choice

## Make the committing action stand out

<!-- rule: paired-actions -->

**Rule:** In a pair of actions, give the committing action more visual weight than the dismissing action.

**Why:** Equal weight hides which button commits.

**Do:** Use a primary Save button beside a ghost Cancel button.

**Don't:** Give Save and Cancel the same primary style.

## Interrupt with a question

<!-- rule: interrupt -->

**Rule:** Stop the page for a question; leave a statement on the page.

**Why:** A confirm keeps keyboard focus until answered; a callout does not interrupt.

**Except:** Use a content-sized modal or a drawer for a short form, and a page for a long one.

**Do:** Ask “Rotate this token?” in a confirm with “Keep token” and “Rotate token” buttons.

**Don't:** Put “Rotate this token?” in a callout with no answer buttons.

## Show lasting conditions

<!-- rule: transient -->

**Rule:** Use a toast for what happened and a callout for what is still true.

**Why:** A toast dismisses itself, so an active condition disappears too soon.

**Except:** A toast with an action may remain because something happened and can still be answered.

**Do:** Keep a standing warning on the page.

**Don't:** Let the same warning dismiss itself.

## Match controls to panels

<!-- rule: panels -->

**Rule:** Use tabs to switch panels and tiles for a choice that owns no panel.

**Why:** A tablist promises a panel and arrow keys.

**Except:** Links between locations are neither; the kit’s nav uses aria-current, not a tablist.

**Do:** Use tiles to filter one list by Any, Verified or Pending.

**Don't:** Give those filters tab roles.

## Choose the form of a choice

<!-- rule: choice-form -->

**Rule:** Draw two to five short options as tiles, and other choices as radio buttons or checkboxes.

**Why:** Tiles show every option at a glance, and long labels wrap and hide their order.

**Do:** Month, Quarter and Year as tiles.

**Don't:** Four sentences in four tiles.

**Except:** A second line needs a block. Above five, one choice takes a dropdown.

## Open a panel at its control

<!-- rule: panel-origin -->

**Rule:** A panel opens next to the control that opened it.

**Why:** The eye and pointer are already there.

**Except:** A dialog that asks a question opens in the screen centre.

**Do:** Open a drawer, menu or popover beside its button.

**Don't:** Open that drawer across the page from its button.

## Match confirmation scale

<!-- rule: scale -->

**Rule:** Use `successPanel()` for a confirmation inside a page and `success()` for a full-page confirmation or a next action.

**Why:** success() is a whole page that says where to go next.

**Except:** A block that needs somewhere to go next still uses success(); successPanel() takes two strings.

**Do:** Use `successPanel()` to confirm sent feedback inside a card.

**Don't:** Put the full-page `success()` layout inside that card.

## Add dropdown search

<!-- rule: dropdown-search -->

**Rule:** Give a dropdown a search field at ten options, or whenever its options come from data, and size a form dropdown or native select to its longest option up to the field width.

**Why:** Ten options need scrolling, and data lists need search; matching finds later words.

**Except:** Below six options, search adds a stop. At six to nine, authors decide.

**Do:** For 29 currencies, type “dollar”.

**Don't:** Show twenty-nine currencies with no search.

## Act on selected rows from a selection bar

<!-- rule: selection-bar -->

**Rule:** Put the actions for selected rows in a selection bar under the table, as the Selection bar page shows.

**Why:** A menu on each row repeats every action and never shows the count.

**Do:** Select two documents and set their status from the bar.

**Don't:** Put a Status menu on each of the two rows.
