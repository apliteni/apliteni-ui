# Press and card hover alternatives

Choose one `press-*` option and one `hover-*` option independently.
Start with [now](now.html) to compare the current kit.
Download this folder and open `now.html` in a browser.
These pages propose behaviour changes. They do not change the kit.

## Choice criteria

- Keep the control and its text in the same position.
- Make the response visible with a pointer, touch, and keyboard input.
- Keep the kit's shapes, type, colours, and focus ring.
- Keep visible feedback under reduced motion and forced colours.
- Keep presses at 80ms and hover changes immediate.

## Options

| ID | Title | Summary | Tradeoff | Kit rule |
| --- | --- | --- | --- | --- |
| [now](now.html) | Current motion | Buttons drop by 1px over 80ms. Interactive cards rise by 2px over 150ms. | This preserves the movement the owner dislikes. | Foundations, Motion. Motion guideline, Match duration to motion. |
| [press-fill](press-fill.html) | Stronger fill | A press darkens the fill while the control stays in place. The primary button uses brand black during the press. | The response is clear, but the primary action briefly loses its accent fill. | Follows Match duration to motion and Honor reduced motion. Proposes fill feedback instead of button travel. |
| [press-inset](press-inset.html) | Inside edge | An inside edge appears during a press. The label and fill keep their usual colours. | The edge is clear, but adds a second boundary beside the keyboard focus ring. | Follows Match duration to motion and The focus ring. Proposes an inside press edge instead of button travel. |
| [press-label](press-label.html) | Label underline | An underline appears beneath the label during a press. The control keeps its fill and edge. | The response is quieter and can suggest a text link. | Follows Match duration to motion and Honor reduced motion. Proposes a label underline instead of button travel. |
| [hover-fill](hover-fill.html) | Quiet fill | The card takes the neutral hover fill. Its position and shadow stay the same. | The whole target responds, but the light-theme change is subtle. | Follows Change a hover at once and the neutral hover treatment in Elevation. Replaces the card lift. |
| [hover-border](hover-border.html) | Stronger border | The existing card border takes strong ink. Its width and the card position stay the same. | The target is clear, but a grid can look more strongly outlined. | Follows Change a hover at once. Extends the border feedback of Movable card to an interactive card. |
| [hover-title](hover-title.html) | Title underline | The card title gains an underline. The card keeps its surface, edge, and position. | It clearly suggests navigation, but only the title shows the response. | Follows Change a hover at once and Text ink. Extends the quiet-link underline to the card title. |

No option adds a token value. Each proposed behaviour uses the existing token files.
No option has been selected or rejected.

## Current rules and source

Source revision: `c6409de3`, package version `0.242.0`.
The source code below confirms the documented values.

| Subject | Source | Current value |
| --- | --- | --- |
| Button press timing | `src/styles/button.css:51` | `transform`, `--dur-instant`, `--ease` |
| Button press travel | `src/styles/button.css:66` | `translateY(1px)` |
| Interactive card timing | `src/styles/card.css:226` | `transform`, `--dur-fast`, `--ease` |
| Interactive card lift | `src/styles/card.css:230` | `translateY(-2px)` |
| Separate motion helpers | `src/styles/motion.css:69` | `.m-lift` moves by -3px. `.m-press` scales to 0.97. These pages do not apply either helper. |
| Duration aliases | `src/tokens/tokens.css:96` | Instant 80ms, fast 150ms, medium 250ms, slow 400ms |
| Brand durations | `src/tokens/brand.generated.css:14` | 80ms, 150ms, 250ms, 400ms |
| Easing alias | `src/tokens/tokens.css:90` | `--ease` uses `--easing-ease-in-out` |
| Brand easing | `src/tokens/brand.generated.css:23` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| Reduced-motion net | `src/styles/reduced-motion.css:12` | Transitions and animations use 0.01ms. Reveal transforms are removed. |
| Motion contract | `docs/foundations.md:171` | Shared timings and immediate hover paint |
| Reduced-motion contract | `docs/foundations.md:216` | No sliding, fading, or looping under reduced motion |
| Press guideline | `guidelines/motion.md:29` | Match duration to motion |
| Hover guideline | `guidelines/motion.md:41` | Change a hover at once |
| Reduced-motion guideline | `guidelines/motion.md:67` | Honor reduced motion |

The current reduced-motion net shortens the transition but does not remove button or card transforms.
Thus `now` still changes position immediately under reduced motion.
Every proposed option removes the transform entirely.

## Values used by the proposals

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--color-apliteni-primary-black` | `#121212` | `#121212` | Primary pressed fill |
| `--border-strong` | `#cdd2dc` | `#453f5c` | Other pressed fills |
| `--surface-3` | `#eef0f5` | `#2d293c` | Card hover fill |
| `--strong` | `#0c0e13` | `#ffffff` | Card hover border |
| `--ring-gap-width` | 2px | 2px | Inside press edge and press underline |
| `--ring-width` | 1px | 1px | Card underline |
| `--space-1` | 4px | 4px | Underline offset |

The tokens resolve through `package.json` exports `./tokens`, `./accents`, and `./brand`.
The pages use the default accent in both themes.
Other accents need a separate check before implementation.

## Prototype behaviour

Each HTML file contains the compiled kit CSS, the required fonts, and its own script.
It needs no server, package installation, or external request.
Keep the seven files together to use the option links.

Button and Card markup comes from the built React package.
The clickable row follows the open-row markup in `docs/components.md:1447`.
Separate documents preserve each theme's root tokens and stylesheet rules.
The preview layout uses kit spacing, width, and type tokens.

Each page shows light and dark examples, live controls, and labelled state pictures.
The pictures show rest, hover, pressed, focus, focus while pressed, and unavailable states.
These examples start actions or navigate, so they have no persistent selected or open state.
An unavailable card uses the kit's non-interactive Card markup.
The unavailable row keeps its disabled button and an explicit availability label.

Replay holds hover and pressed states for one second each.
That hold makes each state observable. It does not change the CSS transition speed.
The reduced-motion switch applies the same 0.01ms cap as the kit.
The operating-system preference also remains active.

In forced colours, every alternative adds an underline to its active label or hovered card title.
This keeps feedback when the browser removes fills or shadows.
Keyboard focus retains a separate system-colour outline.

The press-fill transition runs for 80ms on entry. Its release is immediate.
The other press transitions run for 80ms in both directions.
All three card hover changes are immediate.

## Review and verification

This is a self-review using the design skill's App screens reference and the repository's declared kit.
The comparison uses repeated state specimens because the brief requires each state.

| Check | Result |
| --- | --- |
| Required windows | Passed at 390×844, 844×390, 820×1180, 1280×800, and 1920×1080, in both themes |
| Additional widths | Passed at 320px, 1440px, and 2560px |
| Layout | No horizontal page overflow or clipped control labels at the checked sizes |
| Pointer and keyboard | Live buttons, rows, and cards activate. Focus remains visible. Alternatives have no transform at rest, hover, or press. |
| Touch | Each live control activates at 390×844 in Chromium touch emulation |
| Reduced motion | The manual switch and operating-system emulation cap transitions at 0.01ms. Proposed controls remain stationary. |
| Forced colours | Chromium media emulation preserves the label marks and focus outlines in all alternatives |
| Accessibility | Axe 4.12.1 reports no violations in the page or either theme document |
| Text contrast | Measured specimen text is at least 4.97:1, including disabled labels and the primary hover brightness filter |
| Root suite | `npm test` passed. 2,079 tests passed, 92 skipped, and none failed. Duration: 7m56s, above the 3m20s budget. |
| React suite | `npm test -w react` passed all 7,701 tests in 136 files. Duration: 25m16s, above the 1m40s budget. |
| Story CSS | `stories/story-css.test.js` passed within the root suite. `react/src/story-css.test.ts` passed all 37 tests. |
| Builds | `npm run build-storybook` and `node site/build.mjs` passed |
| Secret scan | Passed. Gitleaks scanned 9.18 MB and found no leaks. |

The page-level axe scan cannot inspect unregistered child documents by itself.
Each theme document therefore also received a separate axe scan, with no incomplete checks.

The secret scan used this command before the push:

```sh
/home/orca/.local/bin/gitleaks dir design-review/1063 --config .gitleaks.toml --redact --no-banner
```

It returned exit code 0. The branch adds only this folder.

The React run logged markup, act, and canvas warnings.
Its slowest file was `src/a11y.test.tsx` at 90.44s, above the 60s file budget.

The visual review corrected inline card snapshots, duplicate landmark names, missing document titles, and clipped button underlines.
Desktop and phone captures are in [screens](screens/).
A local-file check confirmed embedded fonts and the reduced-motion switch without the preview server.
The browser checks used Orca first, then Chromium for forced-colour emulation and pointer, keyboard, and touch measurements.

The AI slop detector scanned all 14 rendered theme documents.
It found no errors or medium findings.
Its 84 warnings have two causes:

- 56 warnings mark the two-word row label, including its unavailable state. The noun identifies the action's target and is retained.
- 28 warnings refer to unused gradient-text and backdrop-blur rules in the embedded kit CSS. Neither selector matches a specimen element.

The options text passed the detector without findings.
No visible decoration was added for either unused kit rule.

These are choice prototypes, not production components.
Safari, Firefox, Windows High Contrast, other accents, and busy-button transitions were not checked.
The selected effects still need implementation and the kit's component tests.

## Font sources

The pages embed IBM Plex Sans at weights 400, 500, and 600, and Poppins at weight 600.
The files came from Google Fonts. Each HTML file includes the font copyright notices and SIL Open Font License text.

- [IBM Plex Sans licence](https://github.com/google/fonts/blob/main/ofl/ibmplexsans/OFL.txt)
- [Poppins licence](https://github.com/google/fonts/blob/main/ofl/poppins/OFL.txt)
