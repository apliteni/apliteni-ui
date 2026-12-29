# Microcopy and tone

## Name the current state

<!-- rule: state-not-destination -->

**Rule:** Name a control for its current state, and rename it when the state changes.

**Why:** A checked switch named “Turn off” describes the next action instead of its current state.

**Do:** Name the checked switch “In-app notifications, on.”

**Don't:** Name the checked switch “Turn off in-app notifications.”

**Except:** An icon-only toggle may add the result: “Theme: Dark. Switch to light.”

## Name every control

<!-- rule: never-nameless -->

**Rule:** Give every control a name, including controls without visible text.

**Why:** The glyph is aria-hidden, so the label is the control’s only accessible name.

**Do:** Name the button “Dismiss.”

**Don't:** Leave the icon button unnamed.

**Except:** An identifier is not a name: the `name` option of `segmented()` seeds a data hook and is never read aloud.

## Cut each word that adds nothing

<!-- rule: lean-words -->

**Rule:** Cut each word that adds nothing, and state each fact once.

**Why:** Extra words push the action down and train the reader to skip text.

**Do:** Name a field “Email” and leave it at that.

**Don't:** Repeat the label in a hint that says the same thing.

## A label names the action

<!-- rule: label-names-action -->

**Rule:** Make a label a verb that names its action.

**Why:** A bare “OK” names no action, so the reader must reread the box to know what it commits.

**Do:** Write “Save changes.”

**Don't:** Write “OK.”

## A dialog body holds only what the reader needs to act

<!-- rule: dialog-body-acts -->

**Rule:** Write a dialog body with only what the reader needs to decide, and say the consequence once.

**Why:** A long body hides the one consequence the reader must weigh.

**Do:** Write “This removes the invoice and every payment in it, and cannot be undone.”

**Don't:** Repeat the title in a longer body and ask the question the title already asks.
