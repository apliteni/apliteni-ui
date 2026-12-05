# Second set of motion alternatives

Choose one press option and one card hover option.
The first set remains unchanged.
These are review prototypes. They do not change the shipped kit.

The choice criteria are a visible response, no vertical travel, clear input fallbacks, and an identified source.
Each file embeds its CSS, JavaScript, and fonts. Each is below 5 MiB.
Open any file directly. Its Option control can show all six proposals without another file or a network request.

## Options

| ID | Title | What the user sees | Source | Tradeoff | Kit rule and token change |
| --- | --- | --- | --- | --- | --- |
| [press-mercury](press-mercury.html) | Mercury press | The primary fill deepens on hover and again on press. The button stays still. | [Measured Mercury button](https://mercury.com/) | It is still a fill approach. The measured 300ms transition is slower than the kit's press. | Changes Foundations Motion and Motion: Match duration to motion, Change a hover at once. Needs three fill tokens and a 300ms duration token. |
| [press-scale](press-scale.html) | Small scale | The button contracts to 98% and changes tone during press. | [Measured Linear button](https://linear.app/) | The label also contracts. This adapts Linear's 97% scale to 98%. | Keeps Foundations Motion and Motion: Match duration to motion at 80ms. Proposes a scale token and a 10% tone-mix token. |
| [press-ripple](press-ripple.html) | Soft ripple | A short wave starts at the pointer. A content-colour layer remains during press. | [Material Web state tokens](https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-state.scss) | The wave may be hard to see at 80ms. It needs pointer coordinates and animation code. | Keeps the 80ms press and kit easing from Foundations Motion. Proposes 12% state-layer and 14% ripple-opacity tokens. |
| [hover-border-light](hover-border-light.html) | Border spotlight | A bright section of the 1px border follows the pointer. The card stays still. | [Community border spotlight](https://dev.to/ibelick/creating-an-interactive-spotlight-border-with-css-and-react-1bda) | The active edge is local. It needs pointer tracking and CSS masking. | Keeps Motion: Change a hover at once and Honor reduced motion. Proposes gradient size and stop tokens. Extends the card's hover rule. |
| [hover-fill-light](hover-fill-light.html) | Fill glow | A soft pool of light follows the pointer inside the card. Text stays in place. | [Community masked glow](https://blog.master.dev/glowing-hover-effect/) | More of the card changes. The glow needs a text-contrast check and pointer tracking. | Keeps immediate hover and reduced-motion rules. Proposes a 240px radius and 14% glow strength. Extends the card's hover rule. |
| [hover-linear](hover-linear.html) | Linear brightness | The card becomes 3% brighter, with the exact measured filter and timing. | [Measured Linear customer card](https://linear.app/) | It is subtle. White surfaces cannot become whiter, and the filter also affects text. | Changes Foundations Motion and Motion: Change a hover at once. Needs a 1.03 brightness token, a 160ms duration, and the measured easing curve. |

Recommendation: compare Small scale with Soft ripple for press, and Border spotlight with Fill glow for card hover.
The two exact website references explain the community's choices, including their costs.
No option is selected.

## Kit conflicts for the decision

The brief requests measured alternatives. These isolated prototypes show the exceptions for review.
They do not approve new design-system values.

Motion: Match duration to motion states:

> Use 80ms for presses, 150ms for focus and a turning caret, 250ms for surfaces, and 400ms for entrances.

Motion: Change a hover at once states:

> Change a hover at once; it does not fade.

The exact Mercury and Linear options conflict with those rules.
The owner can keep the kit timings, record a limited exception, or change the shared rules and tokens.
Keeping kit timings would create an adaptation, not the exact measured transition.

Proposed design-system change: give each selected value a semantic token before production implementation.
The prototype's `--proposal-*` properties mark values that are not approved kit tokens.
The source kit remains the declared system in AGENTS.md.

## Input behaviour

Each page reads `location.hash` on load and on `hashchange`.
For example, `#press-scale?state=pressed&reduced=1` shows the still press fallback.
An unknown option falls back to the file's own option.
The State control holds Live, Hover, Pressed, or Focus for comparison.
The state pictures also show focus during press and unavailable controls.

Light and dark examples sit beside each other on a wide screen and stack on a phone.
There is no device frame and no theme switch.
The operating-system reduced-motion setting always wins over the manual switch.

| Input | Response |
| --- | --- |
| Mouse | Live press or hover effect. Glow coordinates follow the pointer only when hover is available. |
| Keyboard | Native button or link activation. The kit focus ring stays visible. The ripple starts at the centre. |
| Touch | A still tone or edge. No scale, moving ripple, or pointer-following glow. |
| Reduced motion | No travel, scale, ripple, pointer tracking, or filter animation. Press keeps its tone or layer. Card hover keeps a still edge. |
| Forced colours | The browser paints a visible system-colour outline. Focus has an outer outline. The active sign is inset. |

Click feedback uses fabricated guide content and a local status message.
The prototypes do not save data or open a real guide.
The ripple uses kit black to keep white labels readable. Its state layer uses the content colour.
Buttons use the kit's 44px tap-floor token, including when a ripple clips its own contents.

## Source kit

Base revision: `249d7f71`. The embedded kit and font payloads come from the first set's `now.html`.
The prototype preserves the kit's spacing, typography, corners, focus ring, and elevation.
Only the candidate effects and the review controls differ.
The Mercury option keeps the exact measured fill colours in both themes, with a 44px button height.
The Linear option keeps the exact measured filter, duration, and curve, while using kit card paint.

The current code confirms these rules:

- `src/styles/button.css` uses `translateY(1px)` and `--dur-instant` for a press.
- `src/styles/card.css` uses `translateY(-2px)` and `--dur-fast` for an interactive card hover.
- `src/tokens/brand.generated.css` defines the 80ms, 150ms, 250ms, and 400ms duration values.
- `src/tokens/tokens.css` resolves `--ease` to `cubic-bezier(0.4, 0, 0.2, 1)`.
- `src/styles/reduced-motion.css` caps animation and transition duration under reduced motion.

Default-accent colours used by the new effects:

| Token | Light | Dark |
| --- | --- | --- |
| `--accent` | `#6a2dcc` | `#b479ff` |
| `--accent-strong` | `#6a2dcc` | `#7c3aed` |
| `--surface` | `#ffffff` | `#211e2d` |
| `--strong` | `#0c0e13` | `#ffffff` |

## Evidence

[Research](research.md) records the source measurements and their limits.
[Screens](screens/) contains desktop, phone, complete phone-page, and forced-colour captures for each option.
The phone viewport pictures show the active comparison. The complete phone pages show all state pictures.
[Verification](verification.md) records the checks and unresolved limits.

The embedded fonts and their licence notices are unchanged from the first set.
They are IBM Plex Sans and Poppins, under the SIL Open Font License.
The pages embed no external images or customer data.

## Kit rules

- Press: Foundations Motion and Motion: Match duration to motion.
- Hover: Foundations Motion and Motion: Change a hover at once.
- Input fallback: Motion: Honor reduced motion.
- Card structure: Components: Card and Foundations: Elevation.
- Focus: Foundations: The focus ring.
