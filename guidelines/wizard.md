# Wizard

## Show each step's state

<!-- rule: step-states -->

**Rule:** Give each step one of five states, done, current, waiting for provider, blocked or to do, with a mark. The word stays in the step's name for a screen reader.

**Why:** A shape keeps the state clear without colour.

**Do:** Show a check in a grey circle, with no visible word.

**Don't:** Show the state with colour alone.

## Number the row marks, keep the names out

<!-- rule: row-step-name -->

**Rule:** In a row of steps, number each mark, keep the name out, read it from a tooltip, and show the open step's name as the pane's header.

**Why:** A name under a mark and above the fields repeats; a number keeps the order.

**Do:** Show numbered marks, and put the open step's name above its fields.

**Don't:** Write each step's name under its mark and again above its fields.

## Say what the open step is for

<!-- rule: step-description -->

**Rule:** Under the open step's name, write one muted line that says what it is for.

**Why:** The name names the step, and the line tells the reader what it asks for.

**Do:** Write "How the member signs in and appears to the team." under Person.

**Don't:** Repeat the step's name as its description.

## Fill the line as the steps finish

<!-- rule: step-line -->

**Rule:** Join the row's marks with a line that fills in the accent behind each done step, and a short accent part after the open step.

**Why:** The filled line shows the reader's place, and the rule under the row opens the pane.

**Do:** Fill the line behind the first two marks, and half after the open mark.

**Don't:** Leave every line grey, or fill past the open step.

## Open one step

<!-- rule: one-open -->

**Rule:** Keep one step open, and open the step to work on first.

**Why:** The reader sees one step's words and action at a time.

**Do:** Open the next step when the reader finishes a step.

**Don't:** Open every step at once.

## Keep the actions in one row under the card

<!-- rule: actions-row -->

**Rule:** Put Back on the left and the step's main action on the right, in one row under the card, with no Back on the first step.

**Why:** The card holds the fields, so the actions sit under it where the reader finishes.

**Do:** Show Back on the left and Continue, then Add member, on the right.

**Don't:** Put Back and the main action in different rows, or reverse them.

## Say why the final action waits

<!-- rule: final-action -->

**Rule:** Show the final action only while the final step is open. Keep it off until each earlier step is done, and say why above it.

**Why:** An action that is off does not tell the reader what to finish.

**Do:** Write "Complete all four checks to close this month." above Close month.

**Don't:** Show Close month while an earlier step is open.

## Show the final action busy while it runs

<!-- rule: final-busy -->

**Rule:** While the final action runs, mark its button busy, block a second press, and disable Back.

**Why:** A button that still works can run the action twice.

**Do:** Show the dots in Close month while it runs.

**Don't:** Leave Close month active while it runs.

## Name what blocks a step

<!-- rule: blocked-reason -->

**Rule:** Say what blocks a step, and give the action that removes the block.

**Why:** The word Blocked alone does not tell the reader what to do.

**Do:** Write "The receipt from Cedar Tools is missing." with an Add button.

**Don't:** Show Blocked with no reason.
