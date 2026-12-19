# Verification

Self-review verdict: **warn**. The design artifacts are ready for a choice. The repository check has a heap failure.

## Layout

Storybook was built from the stated base with `npm ci` and `npm run build-storybook`.
The baseline uses the built index's `react-timeline-days--busy-days` story ID.
Orca's headless browser captured the pages at 1× scale.

The coordinator's `check_sizes.py` measured 320, 390, 820, 1280, 1440, and 2560 px.
It checked both proposals, both themes, and both choice states.
A small command adapter sent its measurement script to the pinned Orca tab.
The checker itself was unchanged. No second browser was started.

There was no horizontal overflow or clipped content in either proposal.
Its overlap results concern existing Timeline markers.
Each marker extends 0.25 px into the preceding event's box. It covers no text.
The screenshots show this existing treatment unchanged.
The baseline also reports hidden calendar content and screen-reader text. These are scanner limits, not visible clipping.

The readout is below the plot and ends before the log starts at both requested screenshot widths.
The clear button is hidden with no choice and visible after a choice.
The default day is October 6, 2026. A zero-day capture uses October 8.

## Input and access

Both proposals passed the following checks in light and dark:

- Choose a day and filter the log.
- Dismiss the readout with Escape.
- Move to the previous and next day with keyboard arrows.
- Clear the choice and return focus to the Days button.
- Switch the theme in both directions.
- Choose a zero day and show the empty result.
- Move the visible period backward and forward.
- Open the date chooser and choose a day.

Both prototypes were also opened as local files. Day selection and theme changes passed there.
The prototypes make no external resource requests.
Their content policy blocks network resources. Embedded font data remains available offline.

Axe 4.12.1 found no violations in the default, chosen, and zero-day states, in both themes and proposals.
It reports one incomplete check for the closed calendar's `aria-controls` target.
Manual inspection confirms that the target exists. Its ID is `calendar`.
This check is incomplete, not a fully automated pass.

The design self-check ran at 390, 820, 1440, and 2560 px in both themes.
Its only breaks are the drawn 32 px kit buttons.
That script measures element rectangles and does not measure the kit's transparent tap layers.
On the phone, computed layers reach 44 px. Hit tests above each enabled button reach that button.
Next is disabled at the final period, so it does not accept a hit there.
The script also notes more than 80 words. This is a view of a log, not a task form.
The last raw output is in `self-check.json`.

| Pair | Light | Dark |
| --- | --- | --- |
| Chart fill against page | 5.31:1 | 4.47:1 |
| Chart fill against selected fill | 4.66:1 | 3.25:1 |
| Body text against page | 16.68:1 | 15.79:1 |
| Selected text against selected fill | 16.93:1 | 14.06:1 |

These are computed-color measurements under the default Nebula accent.
They do not measure other accents, Safari, Firefox, or assistive technology.
The proposals retain the kit's reduced-motion styles and add no animation.
Drag ranges and Shift ranges remain unimplemented in these visual prototypes.

## Slop review

The detector scanned the rendered main element for both proposals in both themes.
It found no errors and one warning per view: the two-word label `All days`.
The label states the current range and comes from the existing kit control.
Changing it to a verb would hide that state. It is retained as a documented rule conflict.
The owner-required `Show all days` label is also retained.
The visual review found no other actionable slop finding.

## Repository checks

- `npm ci`: passed.
- `npm run build-storybook`: passed.
- `node --test stories/story-css.test.js`: 26 passed.
- `npm test -w react -- story-css`: 37 passed.
- `make check`: failed in `stories/badge-tones.test.js`.

The root suite reported 2,105 passed, 38 skipped, and one failed file.
Its slow-test report was a warning, not the failure.
A separate run of `node --test stories/badge-tones.test.js` also failed.
Node printed `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory`.
The diagnostic log shows a heap near 2 GB.
No production code, test, or configuration was changed to suppress this failure.

The remaining targets passed through `make test-react storybook-order site`:

- React: 8,678 tests passed in 165 files.
- Built Storybook order: 10 tests passed.
- Site build: passed.

The React speed report warned that the suite exceeded its time budget. That warning did not fail the run.
The design tree passed gitleaks with the repository configuration.
The branch history is also scanned before push.

The scope remains design only. A production implementation still needs its own tests and review.
