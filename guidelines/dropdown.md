# Dropdown

## Set group labels apart

<!-- rule: group-labels -->

**Rule:** Show a group label in bold muted ink at the size of its options, and do not indent the options.

**Why:** In the dark theme, a label like an option reads as one more option.

**Do:** Show HR in bold grey above Staff training and Job adverts.

**Don't:** Show HR in the ink and weight of its options.

## Show only the value

<!-- rule: trigger-value -->

**Rule:** Show only the chosen value or the placeholder in a dropdown trigger.

**Why:** A name before the value reads as part of it, as in Unit Engine team.

**Do:** Put Unit in the field label above Engine team, or show Unit in a filter chip only until a unit is chosen.

**Don't:** Show Unit before Engine team inside the trigger.

## Choose several values

<!-- rule: multiple -->

**Rule:** Set `multiple` when a reader can choose more than one value of one field.

**Why:** Checkbox rows stay open, so one visit picks every value.

**Do:** Check Missing unit and Missing category in one chip, shown as Missing unit +1.

**Don't:** Add a chip for each missing field.

## Show a failed load in the panel

<!-- rule: panel-error -->

**Rule:** When the rows of a menu panel fail to load, set `error`. The panel then shows the message and Retry.

**Why:** Retry is a menu item that the arrows reach, and the focus stays in the panel.

**Do:** Show “Notifications did not load.” with Retry.

**Don't:** Show “No notifications” after a failed load.

## Put panel actions in the head

<!-- rule: panel-head -->

**Rule:** Put the panel title and its one or two actions in `head`.

**Why:** The arrows reach the actions before the rows, and the focus stays in the panel when an action goes.

**Do:** Show Notifications with Mark all read and Preferences at the end of the head.

**Don't:** Put Mark all read under the rows.

## Mark unread rows

<!-- rule: unread-rows -->

**Rule:** In a panel that tracks read state, set `unread` on every row and give each row its time in `aside`.

**Why:** An unread row then has a semibold title and the accent dot, and a screen reader hears “unread”.

**Do:** Set the two new events in semibold, each with its dot under its time.

**Don't:** Show unread rows like read rows.

## Give a row its own buttons

<!-- rule: row-parts -->

**Rule:** Put a row's answer in `actions` and its Archive in `onArchive`. Keep the title the one link.

**Why:** Each button is its own menu item, the description stays plain text, and the reader answers in the panel.

**Do:** Show Accept and Decline under an invite, and Archive at each row's end.

**Don't:** Tell the reader to open the record to answer.
