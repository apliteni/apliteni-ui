# Wizard

## Show each step's state

<!-- rule: step-states -->

**Rule:** Give each step one of five states, done, current, waiting for provider, blocked or to do, with a mark. The word stays in the step's name for a screen reader.

**Why:** A shape keeps the state clear without colour.

**Do:** Show a check in a grey circle, with no visible word.

**Don't:** Show the state with colour alone.

## Name the row step once

<!-- rule: row-step-name -->

**Rule:** In a row of steps, keep each step's name out of the row. Read it from a tooltip on the mark, and show the open step's name as the pane's header.

**Why:** A name under each mark and again above the fields repeats the same words.

**Do:** Show the marks, and put the open step's name above its fields.

**Don't:** Write each step's name under its mark and again above its fields.

## Open one step

<!-- rule: one-open -->

**Rule:** Keep one step open, and open the step to work on first.

**Why:** The reader sees one step's words and action at a time.

**Do:** Open the next step when the reader finishes a step.

**Don't:** Open every step at once.

## Say why the final action waits

<!-- rule: final-action -->

**Rule:** Show the final action only while the final step is open. Keep it off until each earlier step is done, and say why above it.

**Why:** An action that is off does not tell the reader what to finish.

**Do:** Write "Complete all four checks to close this month." above Close month.

**Don't:** Show Close month while an earlier step is open.

## Show the final action busy while it runs

<!-- rule: final-busy -->

**Rule:** While the final action runs, mark its button busy and block a second press.

**Why:** A button that still works can run the action twice.

**Do:** Show the dots in Close month while it runs.

**Don't:** Leave Close month active while it runs.

## Name what blocks a step

<!-- rule: blocked-reason -->

**Rule:** Say what blocks a step, and give the action that removes the block.

**Why:** The word Blocked alone does not tell the reader what to do.

**Do:** Write "The receipt from Cedar Tools is missing." with an Add button.

**Don't:** Show Blocked with no reason.
