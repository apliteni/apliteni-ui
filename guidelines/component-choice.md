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

**Except:** Use a content-sized modal or a drawer for a short form, and a page for a long one. A modal may hold an explanation that the reader opens from a button that names it.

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

**Except:** Nav links are neither, and use aria-current.

**Do:** Use tiles to filter one list by Any, Verified or Pending.

**Don't:** Give those filters tab roles.

## Choose the form of a choice

<!-- rule: choice-form -->

**Rule:** Use tiles alone on their row, or as a filter with a separator before the next control, and otherwise a quiet dropdown.

**Why:** Without a line, tiles read as more buttons.

**Do:** Team and Personal as filter tiles, a separator, then All filters.

**Don't:** No separator between them.

**Except:** A 2-option wordless view switch may stand beside a search, dropdown or filter bar. Long labels take radio buttons or checkboxes.

## Name both states of a two-way choice

<!-- rule: choice-two-way -->

**Rule:** Segmented tiles may replace a switch for a choice between two named states, such as Open and Closed. Keep a switch for on and off.

**Why:** Tiles name both states, and a switch names one.

**Do:** Open and Closed as two tiles.

**Don't:** On and Off as two tiles.

## Give a form one control size

<!-- rule: form-control-size -->

**Rule:** Give a form's fields, selects and buttons one step: the large step, or the medium step when the app states it on each control.

**Why:** Mixed heights break the column the eye scans.

**Do:** All at the large step, or all at the medium step.

**Don't:** Small controls under a large field.

**Except:** Bars follow Size the bar to the rows on the Dense tables page. Width follows Size a field to its input on the Text length page.

## Open a panel at its control

<!-- rule: panel-origin -->

**Rule:** A panel opens next to the control that opened it.

**Why:** The eye and pointer are already there.

**Except:** A dialog that asks a question opens in the screen centre.

**Do:** Open a drawer, menu or popover beside its button.

**Don't:** Open that drawer across the page from its button.

## Add dropdown search

<!-- rule: dropdown-search -->

**Rule:** Add search for ten options or options from data.

**Except:** Skip search below six options. Search is optional at six to nine.

**Why:** Search finds words anywhere in a long list.

**Do:** Show twenty-nine currencies with a search field.

**Don't:** Show twenty-nine currencies with no search.

## Fit the dropdown to its options

<!-- rule: dropdown-width -->

**Rule:** Fit the menu to its longest option before search, within the medium panel width and the available screen width.

**Do:** Keep the room for a long category name when a search finds only Bank fees.

**Don't:** Let the same search shrink the menu to fit Bank fees.

**Why:** A stable width keeps the menu in place while the user types.

## Act on selected rows from a selection bar

<!-- rule: selection-bar -->

**Rule:** Put the actions for selected rows in a selection bar under the table, as the Selection bar page shows.

**Why:** A menu on each row repeats every action and never shows the count.

**Do:** Select two documents and set their status from the bar.

**Don't:** Put a Status menu on each of the two rows.
