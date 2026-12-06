# Destructive actions

## Quiet destructive controls

<!-- rule: colour -->

**Rule:** Keep destructive controls quiet at rest and turn them `--pink` on hover.

**Why:** `--accent` makes a destructive control look ordinary.

**Except:** `--pink` also marks a seen error, not an impending action.

**Do:** Hover makes the danger row `--pink`.

**Don't:** Hover repaints the row `--accent`.

## Quiet destructive buttons

<!-- rule: button -->

**Rule:** Give a quiet destructive action the ghost-danger button: no box at rest, and `--pink` ink on hover and focus.

**Why:** A Remove button stands beside a primary action, so it stays quiet until the reader points at it.

**Do:** Remove stays boxless at rest and turns `--pink` under the pointer.

**Don't:** Remove wears `--pink` before the reader points at it.

## Name both actions

<!-- rule: wording -->

**Rule:** Name the action that destroys and the action that does not.

**Why:** “OK” explains nothing; “Revoke access” names the cost.

**Except:** Use “Cancel” when there is nothing to keep yet, such as a new form or upload.

**Do:** Pair “Revoke access” with “Keep access”.

**Don't:** Pair “OK” with “Cancel” under “Are you sure?” without naming the action.

## Choose confirmation or undo

<!-- rule: undo -->

**Rule:** Choose confirmation or undo based on reversibility; never use both.

**Why:** Confirmation adds a click to undoable actions, while undo is an empty promise for actions that cannot be restored.

**Except:** Confirm actions affecting many items: one row is undoable with one click, but a whole selection is not.

**Do:** Ask first when nothing can be restored.

**Don't:** Offer undo for an already-gone workspace.
