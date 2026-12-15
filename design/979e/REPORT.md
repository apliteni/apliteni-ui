# Setup variants

[designer] gpt-6-astra. This self-review covers the kept prototypes only. No kit code changed. The coordinator opens the owner round.

Open `index.html`. Each prototype accepts `?theme=light` or `?theme=dark`.

| Part | Kept files | Difference |
| --- | --- | --- |
| Step row | `1-step-row-a.html`, `1-step-row-b.html` | A scrolls to the current step. B keeps all names visible. |
| Final check | `2-final-check-b.html`, `2-final-check-c.html` | B edits each fact. C groups facts in columns on wide screens. |
| Waiting steps | `3-waiting-steps-b.html`, `3-waiting-steps-c.html` | B places details beside the steps. C places details first. |
| Dark picture | `4-dark-picture-fill-b.html`, `4-dark-picture-fill-c.html` | B uses surface-2. C uses bg-elevated. Both keep the original light fill. |

Each prototype shows one small disclosure that all data is fabricated.

Waiting steps use Done, Current, Blocked and To do, as the Wizard guideline and component specify.
Both waiting variants name the extra state Waiting for provider.
This extra state remains a proposed extension to the kit.

The picture dialogs reserve space inside the viewport edges, including the scrollbar edge.
The final check layouts have no design change.
The build and index include only the kept variants. The cut files remain unchanged.

Design reference: design skill, App screens. The review uses this repository's kit and existing tokens.
Prototype CSS proposes component changes. It is not a shipping showcase exception.

## Checks

The new evidence covers 390×844, 844×390 and 1280×800 in both themes.
See `evidence/kept-checks.json` for viewport, disclosure, current-step and dialog measurements.
Screens with those widths show the rebuilt files. Older evidence outside these widths belongs to the previous review.
All eight files remain self-contained and below 5 MiB.
Physical device and screen-reader checks remain for implementation.

`stories/story-css.test.js` passes all 26 tests.
`react/src/story-css.test.ts` passes after restoring access to its installed test dependency.
After building React, `make check` stops at four failures in selector-list, react-types and guideline refs tests.
The prototype changes do not modify those files. Full repository verification is incomplete.
The design self-check script throws a TypeError when it reads `trim` from an undefined value.
The rendered self-review found no further defect in the requested fixes.
Axe reports no WCAG A or AA violations in the eight initial views at 390×844, in both themes.
This scan does not cover every interaction state.
