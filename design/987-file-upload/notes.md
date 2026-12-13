# File upload variants

These prototypes propose layouts for the kit FileDrop in issue 987.
They rebuild the part from the sketch pattern `data/file-field`.
They do not change a component.
The carrier branch is `design-987-file-upload` and must not merge.
The kit source is commit `b0bb3b38`.

The owner round shows variants A and B.
Variant C is out of the round and stays as the first round left it.
It has the first 7 states only, and its count does not name the refused rows.

## Kit conflict

The pattern keeps a dashed drop zone on the page at all times.
That breaks four rules of the kit page File drop (`guidelines/file-drop.md`).
Variant B shows the pattern as it was captured, so that the owner can see it.
Variants A and C follow the kit.

The four rules, word for word:

1. Spend one row at rest. "At rest, a file drop is one row: the button that opens the picker and the accepted types beside it." Its Don't line: "Draw a tall dashed box that stacks a glyph, an invitation and a button." Its Except line: "A page that only receives one file may use the labelled field-sized picker. An empty page may show a dashed drop area until the first file arrives."
2. Paint the target only while a file is over it. "Show the drop target while a file is over the region that accepts it, and nowhere else."
3. Fail in place. "A refused file keeps its place, says what went wrong under the name, and offers Retry only when fixable."
4. State the limits once. "Name the accepted types and the size limit once, beside the button, in the product's own words."

There are two ways.

**Follow the kit.** Pick A or C. No kit text changes.

**Change the kit.** Pick B. The page File drop then gets these four lines. Each one replaces or adds an Except line.

| Rule | Except line after the change |
| --- | --- |
| Spend one row at rest | A page that only receives one file may use the labelled field-sized picker. An empty page may show a dashed drop area until the first file arrives. A page whose task is to collect several files may keep a dashed drop zone above its list. |
| Paint the target only while a file is over it | A page that takes files anywhere may cover the whole page, slightly transparent and blurred over a table. A drop zone above a list of several files stays visible, and only its edge changes while a file is over it. |
| Fail in place | A file that a drop zone refuses before the upload starts gets no row. An error under the zone names the file and its fault. |
| State the limits once | Under a drop zone, the limits stand once, under the zone. |

## Variants

The owner's choice is one question: when does the page show a drop zone?

| File | Difference |
| --- | --- |
| `variant-a.html` | Never. The part is one row at all times: the Upload button and the limits beside it. The drop target shows only while a file is over the part. A refused file is a row with its reason. |
| `variant-b.html` | Always. A dashed zone with "Drag files here or paste an image, or" and Choose files stays above the list. The limits stand under the zone. A refused file gets no row, and an error under the zone names it. |
| `variant-c.html` | Only while the list is empty. The empty part is a dashed first-run area with a primary Upload button. From the first file, the part is the same as A. |

These criteria were set before the variants were drawn:

- The page keeps its height for the list of files.
- A person who does not know that drag and paste work can find them.
- A refused file stays visible until the person removes it.
- The kit text stays as it is.

| Variant | When it is right | What it costs |
| --- | --- | --- |
| A | Files arrive now and then, and the list is the content of the page. | The empty part is 32 px high at 1440 px. No words say that drag and paste work. |
| B | The task of the page is to collect files, and people drag them often. | The zone and its hint take 123 px at 1440 px and 155 px at 390 px, in every state. Four kit rules change. A refused file leaves no row, and its error goes at the next add. |
| C | The first visit needs an invitation, and later visits need the list. | The empty area is 294 px high at 1440 px. The layout changes when the first file arrives, and again when the last file leaves. No words say that paste works. |

All variants share these parts:

- A row for each file, with the name, the size, and the progress while the file uploads.
- Cancel on a row that uploads. Retry and Remove on a row that failed. Replace and Remove on a row that is done.
- Replace opens the picker for one file. The new file takes the place of the old row.
- Remove has a toast with a timed Undo of 8 seconds.
- Remove all shows from 3 rows. It asks first, because the kit confirms an action on many items.
- A count above the rows, such as "8 of 10 files, 5 uploading".
- Rejects for a wrong type, a file larger than 10 MB, a file that is already in the list, and files over the limit of 10.
- At 10 files, the picker is off, and the page says "Limit reached" and "Remove a file to add another". A has the words beside Upload, where the limits text was. B has them in the zone. The words stay until a file leaves.
- A pasted image becomes a row named `pasted-image-1.png`.
- A drop, the picker and a paste all add several files at one time.

The examples use fabricated file names.
Each upload is a timer and sends nothing.
A new upload always succeeds. Open `#error` to see a failed row.

## States

Set the hash before loading, or change it while the page is open.
Each hash resets the sample to a repeatable state.
A direct state starts no upload.

| State | What it shows |
| --- | --- |
| `empty` | No file. A has the Upload row, B has the zone, C has the first-run area. |
| `dragging` | A file is over the empty part. A shows the "Drop to upload" target. B changes the edge of the zone and says "Drop to add files". C changes the edge of the area. |
| `dragging-filled` | A and B only. A file is over a list of 3 done rows. In A, the "Drop to upload" target covers the Upload row, the count and the 3 rows: 758 x 308 px at 1280 px. In B, the rows stay visible, and only the zone changes its edge and says "Drop to add files". |
| `uploading` | 3 rows: 1 done, 2 with progress at 70% and 30%. |
| `done` | 3 rows, each with its size, Replace and Remove. |
| `error` | The second row failed with "Lost connection". It has Retry and Remove. |
| `many` | 8 rows: 3 done and 5 with progress. One row has a long name. The count says "8 of 10 files, 5 uploading". |
| `limit` | A and B only. 10 done rows, and the count says "10 of 10 files". In A, Upload is off, and the text beside it says "Limit reached. Remove a file to add another." In B, the zone is off and says the same words. |
| `rejected` | A ZIP file and a PNG file of 14.2 MB were refused. A and C show 2 refused rows after 2 done rows. In A, the count says "2 of 10 files, 2 not added". B shows 2 error lines under the zone and 2 done rows. |

In A, a refused row is named apart from the files.
A refused file is not in the record and uses no place of the limit of 10.
So the count gives the files first and then the refused rows, such as "2 of 10 files, 2 not added".
Remove all asks "Remove all 2 files?" and says below "This also clears the 2 files that were not added."
With 1 refused row, it says "This also clears the file that was not added."
The toast after it says "2 files removed".
When the list has only refused rows, Remove all clears them and does not ask.

Set `data-theme` on `html` to `light` or `dark`.
The address `?theme=dark` sets it for a review, for example `variant-a.html?theme=dark#many`.
There is no theme control in the prototypes.

To see the other parts, use the page:

- Click Remove on a row for the Undo toast.
- Click Remove all in `#many` for the confirmation. In A, click it in `#rejected` for the line about the refused rows.
- Add 11 files in `#empty` for the limit message. In A, it is a toast, and the reason beside Upload stays after the toast leaves.
- Click Remove in `#limit` to see the picker come back.
- Add the same file two times for the duplicate message.
- Copy an image and press Ctrl+V or Cmd+V for the pasted row.

## Kit rules

All variants follow these rules, except where the Part column names a variant.

| Part | Page | Rule |
| --- | --- | --- |
| Upload row in A and C | File drop | Spend one row at rest |
| First-run area in C | File drop | Spend one row at rest, empty page exception |
| First-run words in C | Empty states | Explain what is missing and show the next step |
| Drop target in A and C | File drop | Paint the target only while a file is over it |
| Zone in B | File drop | Breaks 4 rules. See Kit conflict. |
| Upload and Choose files buttons | File drop | Offer a button, not only a drag |
| Limits text | File drop | State the limits once |
| File row | File drop | Keep the file in the row it arrived in |
| Failed and refused rows in A and C | File drop | Fail in place |
| Error text and its glyph | The full state set | Marked errors |
| Row buttons | Button labels | Keep the words |
| Retry glyph, plain Remove | Button labels | Let the glyph repeat the verb |
| Remove, Remove all | Destructive actions | Quiet destructive buttons |
| Undo after Remove | Destructive actions | Choose confirmation or undo |
| Confirmation of Remove all | Destructive actions | Choose confirmation or undo, many items exception |
| Keep files, Remove all in the dialog | Destructive actions | Name both actions |
| Confirmation dialog | Component choice | Interrupt with a question |
| Removal toast, limit toast in A and C | Component choice | Show lasting conditions |
| Limit reason beside Upload in A, in the zone in B | Component choice | Show lasting conditions |
| Limit reason in place of the limits text in A | File drop | Spend one row at rest. State the limits once |
| Undo ring | Toast | Let the ring show the time left |
| Focus rings | The full state set | Focus rings |
| Tab order, picker by keyboard | Accessibility minimums | Keyboard first |
| Button size, 32 px high | Accessibility minimums | Minimum target size |
| Names of row buttons | Microcopy and tone | Name every control |
| Page title | The page | Use one page title |
| Flat group around the part | Cards | Leave the page's own content flat |

## Differences from the kit row today

The kit `FileRow` has Retry and Remove.
A builder must add these parts for any variant:

- Replace on a done row. It is new.
- Cancel on a row that uploads. Today that row has Remove.
- Remove as the ghost-danger button. Today it is the ghost button. The rule Quiet destructive buttons asks for ghost-danger.
- A list of several rows with a count and Remove all. The kit `FileField` already has both.

Variant B reuses the zone, the count and the hint of the kit `FileField` with no change.

## Differences from the pattern

- A and C show a refused file as a row. The pattern shows an error under the hint and no row.
- Remove shows a toast with Undo. The pattern shows a status line only.
- Remove all asks first. The pattern removes at once.
- After Remove, the focus goes to the next row. The pattern sends it to the zone.
- An image row keeps the type tile. The kit row has no thumbnail part, so no thumbnail is drawn.
- The single-file field and the submit states of the pattern are not drawn. They belong to a form.
- The page has no sidebar. The choice is about the part.

## Construction

Each HTML file includes the repository's full CSS with its local imports expanded, and the React sheets `Field.css`, `Toast.css` and `Modal.css`.
Local CSS has 5 rules. They only place kit parts and use the spacing tokens of the kit.
No kit selector is restyled.
Font files are inline WOFF2 subsets for IBM Plex Sans and Poppins.
Their OFL notices are inside each HTML file.
Glyph paths come unchanged from the kit's icon module.
There are no external resource requests.
Each file is 937 KB or 938 KB.

State is held in memory and resets on reload or hash change.
The prototypes read only the name, the type and the size of a chosen file.
They do not read or write localStorage.
Each row button has a name with its file, such as "Remove team-dinner.jpg".
Each bar is a progress bar named by its file.
An error has `role="alert"`.
A cancel, a paste, a replace and the end of all uploads go to a status line for a screen reader.
The dialog traps focus, closes with Escape and returns focus to Remove all.

## Review

This is a self-review by the designer who built the prototypes.
It used the App screens, Components and Picks references of the design skill.
The audience is a person who adds receipts to a record in a work app.

Findings:

- At 390 px, a done row keeps 155 px for the name, because Replace and Remove stand beside it. The stem of the name is cut, and the extension stays. The full name is in the title.
- Row buttons are 32 px high. That is above the kit minimum of 24 px. No touch pointer was tested.

The slop detector found 2 warnings in each source file: gradient text and backdrop blur.
Both come from rules of the embedded kit CSS, and neither selector occurs in the prototype markup.
On the rendered DOM of `#many` and `#rejected`, it found the warning `repeated-text-button` for Replace, Remove and Cancel.
The words repeat on each row because the rule Keep the words requires them. Each button has its own accessible name.
The rendered DOM of `#empty` had no finding.

## Verification

The Orca browser checked all 7 states of each variant at 320, 390, 820, 1440 and 2560 px in the light theme.
All 105 measurements had no document overflow, no target below 24 px and no cut status text.
axe-core 4.13.0 scanned 9 views of each variant in both themes: the 7 states, the toast and the dialog.
All 54 scans found no violation.
An earlier scan read one toast during its fade and reported low contrast. The scan after the fade found none.
axe could not measure contrast for the text under the drop target in A, because the target covers it.

These checks passed in all three variants, with synthetic drop and paste events:

- A drop of 4 files adds 2 rows and refuses 2 files, for type and for size.
- A second drop of the same file is refused.
- A paste of an image adds `pasted-image-1.png`.
- Cancel removes the row. Remove shows the toast, and Undo puts the row back in its place.
- A drop of 12 more files stops at 10 files and names the count that was not added.
- Remove all opens the dialog on Keep files. Escape closes it with all rows kept. Remove all clears the list.
- Retry in `#error` starts the row again, and the row ends as done.
- C returns to its first-run area after the last file leaves.

Replace and the picker were tested with real files in A and B.
The tab order was read with real key presses in A and B: the picker control, Remove all, then each row's buttons in order.
The captures cover light, dark, hover, keyboard focus, pressed, the toast and the dialog.
The captures stay outside the repository.

Not checked:

- A drag from the desktop and a paste from the system clipboard.
- A screen reader. Names and roles were read from the DOM and by axe.
- A touch pointer, and the reduced-motion setting.
- `make check`. The branch adds only this folder, changes no kit file and never merges.

## Second round

A plan review found 3 defects in A and B. This round fixed them and changed no other part.

- `dragging-filled` is new in A and B.
- In A, the count and the Remove all question now name the refused rows. Before, the count said "2 of 10 files" above 4 rows.
- `limit` is new in A and B. In A, the reason was only in a toast that left after 8 seconds.

A and B share one script. Variant C has the script of the first round.

The Orca browser checked all 9 states of A and B at 390, 820, 1280 and 1920 px, in the light and dark themes.
All 144 measurements had no document overflow, no element outside the viewport, no cut text and no target below 32 px.
The longest count, "8 of 10 files, 5 uploading, 2 not added", stays on one line beside Remove all at 390 px.
axe-core 4.13.0 scanned `dragging-filled`, `limit` and `rejected` of A and B in both themes, and the Remove all dialog of A in `rejected`.
All 14 scans found no violation.
In `dragging-filled` of A, axe could not measure the contrast of 19 texts, because the target covers them.

These checks passed with synthetic drag and drop events:

- A drag over a row in `#done` gives the same picture as `#dragging-filled`, in A and in B. In A, the target has the size of the part.
- A drop of 2 files on a filled list adds 2 rows.
- In `#limit`, a drag shows no target, and a drop adds nothing.
- In `#limit`, Remove turns the picker on and brings the limits text back. Undo turns the picker off and brings the reason back.
- A drop of 4 files at 8 files adds 2 rows. A then shows the toast and the reason beside Upload. B shows the error line and the reason in the zone.
- In `#rejected` of A, Remove all asks about 2 files, names the 2 refused rows, and clears all 4 rows.

Not checked in this round: hover, focus and pressed pictures of the new states, a real drag from the desktop, a touch pointer, a screen reader, and 320, 1440 and 2560 px.
The captures stay outside the repository.
