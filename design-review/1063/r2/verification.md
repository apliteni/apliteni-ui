# Prototype verification

Self-review on 5 December 2026. Verdict: **warn**.
The prototypes are ready for a choice. Exact website timings still need a kit decision.
The repository's root suite also has one existing failure in the preserved first set.

## Browser checks

The checks used Orca's own headless Chromium 156.0.8078.100 at device scale 1.
CDP provided touch, reduced-motion, and forced-colour emulation on the same task tab.
The timezone was UTC.
The [verification record](verification.json) contains the measured states, scan summaries, contrast results, and local-file results.

| Check | Result and limit |
| --- | --- |
| Six standalone files | Each opens from a local file, embeds its fonts, and makes no external asset request. Each is about 1.28 MB. |
| URL state | All six options work at load and on `hashchange`. Unknown hashes use the file's default. The reduced-motion switch updates the hash. |
| Viewports | No horizontal document overflow at widths 320, 390, 820, 1280, 1440, and 2560. Both theme documents were measured. |
| Required captures | Six 1280×800 pictures and six 390×844 pictures. Phone pictures use a narrow viewport with hover available to show the proposed effect. |
| State captures | Six complete phone-page pictures show rest, hover, pressed, focus, focus during press, and unavailable states in both themes. |
| Transient ripple | One extra picture holds the real pointer-started animation at 12ms. The prototype's duration remains 80ms. |
| Pointer | Both themes activate. Mercury reaches its measured press colour. Scale reaches 0.98. Ripple reaches its 12% state layer. Cards do not move. |
| Pointer tracking | Two pointer positions produce different gradient coordinates. The glow remains inside the card or its 1px edge. |
| Keyboard | Native buttons and links activate with the keyboard. The focus ring remains separate from the press sign. |
| Touch | Real emulated touch events activate every option. Hover media is false. No scale or ripple remains during the touch hold. |
| Reduced motion | The manual switch and operating-system emulation remove scale, ripple, moving light, and filter animation. Still feedback remains. |
| Forced colours | Both themes keep a solid system-colour outline. Six additional pictures record this emulation. Native Windows High Contrast was not tested. |
| Accessibility | Axe 4.12.1 reported no violations across 30 document scans. Fixed state pictures were included. |

The accessibility scans covered the parent page and all four theme documents for each option.
The first parent scan could not certify its frames. Each frame therefore received its own scan.
Axe left contrast checks incomplete for pseudo-elements, gradient effects, and select chevrons.
These are not reported as automatic passes.

The App screens, Motion, Components, Colour, Layout, Typography, Content and words, Picks, and AI look references guided this self-review.
State specimens intentionally repeat controls because the brief asks for a comparison.
No independent design review was performed.

## Contrast calculations

The calculations use browser-computed colours and the WCAG relative-luminance formula.
The glow calculation uses its strongest centre. The ripple calculation composites the 12% layer over the button fill.
The dark ripple wave improves white-label contrast rather than reducing it.
The Linear calculation applies the measured brightness filter to both the background and the text.

| Active sample | Light ratio | Dark ratio |
| --- | --- | --- |
| Mercury pressed | 8.48:1 | 8.48:1 |
| Small scale pressed | 8.24:1 | 6.53:1 |
| Soft ripple pressed layer | 5.72:1 | 4.61:1 |
| Border spotlight, supporting text | 16.68:1 | 13.32:1 |
| Fill glow centre, supporting text | 13.26:1 | 10.75:1 |
| Linear brightness, supporting text | 16.51:1 | 14.02:1 |

Mercury's rest and hover ratios are 4.71:1 and 6.29:1.
These checks use the default accent only. Other accents need measurement before implementation.
Disabled text and native forced-colour paint are outside this calculation.

## Repository checks

| Command or suite | Result |
| --- | --- |
| `npm ci` | Passed and built `react/dist`. No lockfile or dependency change. |
| `npm test` | 2,079 passed, 92 skipped, one failed. Duration: 225.42s, above the 200s budget. |
| Root failure | `scripts/code-refs.test.js` rejects source citations in the existing `design-review/1063/options.md`. The brief forbids changing that first set. |
| `npm test -w react` | All 7,701 tests passed in 136 files. Duration: 809.25s, above the 100s budget. |
| `stories/story-css.test.js` | All 26 tests passed in a separate run. |
| `react/src/story-css.test.ts` | All 37 tests passed within the React suite. |
| `npm run build-storybook` | Passed. |
| `node site/build.mjs` | Passed. |
| `git diff --check` | Passed. |
| `gitleaks dir design-review/1063/r2 --config .gitleaks.toml --redact --no-banner` | Passed with no leaks before push. |

The root and React suites cover the kit. They do not execute the disposable HTML prototypes.
The browser checks above cover the prototypes.
No new test directory, production component, token file, or guideline was added.
The React run logged existing DOM nesting, React act, and canvas warnings.
The cause of the suite budget overruns was not established.

## Review corrections

- Named each frame landmark so assistive technology can tell the examples apart.
- Stacked card state pictures at narrow widths after the 320px check found overflow.
- Kept a 44px button height so the ripple's clipping cannot reduce its touch target.
- Removed the type override that reduced kit card titles.
- Used a dark ripple wave after a white wave failed the dark-theme text-contrast calculation.

The AI slop detector found no errors or medium findings in 30 rendered documents.
It reported 60 warnings from two unused selectors in the embedded kit CSS: `.ui-hero__title .grad` and `.ui-drop--page`.
Neither selector matched a rendered specimen. Their source rules remain unchanged.
The options and research prose passed without findings.

The self-review inspected the desktop and phone captures, including the forced-colour and transient-state pictures.
The design uses no external imagery, customer records, financial records, contact details, or infrastructure identifiers.

## Remaining work

The owner chooses a press effect and a card hover effect.
The selected effect needs production implementation, approved semantic tokens, and the affected component gates.
Exact Mercury and Linear timing needs the rule decision described in [options](options.md).
Firefox, Safari, native Windows High Contrast, hybrid pointer devices, and non-default accents remain untested.
