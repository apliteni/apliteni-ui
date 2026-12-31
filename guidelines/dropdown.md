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

**Rule:** When a menu panel's rows fail to load, set `error` to show the message and Retry.

**Why:** Retry is a menu item that the arrows reach, and the focus stays in the panel.

**Do:** Show “Notifications did not load.” with Retry.

**Don't:** Show “No notifications” after a failed load.

## Put panel actions in the head

<!-- rule: panel-head -->

**Rule:** Put the panel title and its one or two actions in `head`.

**Why:** The arrows reach the actions before the rows, and the focus stays in the panel when an action goes.

**Do:** End the Notifications head with Mark all read and Preferences.

**Don't:** Put Mark all read under the rows.

## Pin the one row that search must not hide

<!-- rule: pinned-row -->

**Rule:** Put a row that must stay available whatever the search says, such as Nobody, in `pinned`.

**Why:** The search hides rows and the arrows walk only rows. A button in `footer` is reached by neither, so a keyboard reader cannot pick it.

**Do:** Show Nobody in `pinned` under the people list of Transfer.

**Don't:** Put a Nobody button in `footer`.

## Give a product its logo, a person a photo

<!-- rule: row-mark -->

**Rule:** Set `avatar` on a row for a person and `logo` on a row for a product. Show the first letter when there is no image.

**Why:** A square logo and a round photo tell the reader at once what kind of thing the row is.

**Do:** Show Invoicer with its logo, and Formcraft with an F, in a product filter.

**Don't:** Draw a product in an `avatar` ring.

## Mark unread rows

<!-- rule: unread-rows -->

**Rule:** In a panel that tracks read state, set `unread` on every row and give each row its time in `aside`.

**Why:** An unread row has a semibold title and the accent dot, and a screen reader hears “unread”.

**Do:** Set the two new events in semibold, with a dot under each time.

**Don't:** Show unread rows like read rows.

## Give a row its own buttons

<!-- rule: row-parts -->

**Rule:** Put a row's answer in `actions` and its Archive in `onArchive`. Keep the title the one link.

**Why:** Each button is its own menu item, the description stays plain text, and the reader answers in the panel.

**Do:** Show Accept and Decline under an invite, and Archive at each row's end.

**Don't:** Tell the reader to open the record to answer.
