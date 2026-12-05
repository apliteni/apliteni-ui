# Third set of card hover options

Choose one card hover option. The first and second sets remain unchanged.
These are review prototypes. They do not change the shipped kit.
No option moves the card up. Each option keeps the card in its place in the layout.

Each file embeds its CSS, JavaScript and fonts, and is about 1.3 MiB. Open any file directly.
Its Option control shows all six proposals. Light and dark examples sit side by side.
The page reads `location.hash` at load and on `hashchange`.
For example, `#hover-sweep?state=hover&reduced=1` shows the still fallback.

## Options

| ID | Title | What the user sees | Source | Tradeoff | Kit rule and new token or script |
| --- | --- | --- | --- | --- | --- |
| [hover-shadow](hover-shadow.html) | Deeper shadow | The card casts a deeper shadow at once. It does not move. In dark, a faint top edge helps the shadow read. | [Supabase product cards](https://supabase.com/): measured on 2026-12-05, the shadow goes from none to `0 4px 6px -1px` at 10% black plus a second layer. | The kit says a shadow shows a higher level. A hovered card then looks higher than its neighbours. Dark has little room for a shadow. | Changes Foundations Elevation ("A surface casts a shadow only to show that it is higher"). Keeps Motion: Change a hover at once. Needs two shadow tokens, one for each theme. No script. |
| [hover-arrow](hover-arrow.html) | Corner arrow | A Lucide arrow appears at the top right corner and slides 4px into place in 150ms. Touch always shows the arrow. | [Leeds University design system arrow link](https://designsystem.leeds.ac.uk/components/preview/uol-arrow-link--fade.html): measured, the arrow fades in over 300ms with no slide. [American Express link spec](https://designinternet-qaeusw1green.americanexpress.com/components/navigation/link/specs) pairs a hover underline with an animated chevron; not measured. The 4px slide is a kit adaptation. | It adds a glyph that the card does not have at rest. The title needs a reserved end margin. On touch, the arrow is a permanent mark. | The slide keeps `--dur-fast`, the lift step in Motion: Change a hover at once ("Except: a lift keeps its motion"). The arrow appears at once. Needs a 4px travel token. No script. |
| [hover-bar](hover-bar.html) | Edge bar | A 3px accent bar grows from left to right along the bottom edge in 250ms. The card clips it to its corners. | [Aceternity feature cards](https://ui.aceternity.com/blocks/feature-sections/simple-with-hover-effects): the page describes a left edge bar that grows from 6px to 8px and turns blue in 200ms; not measured. A full-length bar is a kit adaptation. | Accent colour shows state, which the kit allows. A bar on one edge can read as a selected row. | Changes Motion: Change a hover at once, and uses `--dur-med` for the growth, a surface duration. Needs a bar thickness token. No script. |
| [hover-zoom](hover-zoom.html) | Picture zoom | The picture grows 5% inside a still card in 400ms and takes its full tone. The text and the card do not move. | [Apple Newsroom](https://www.apple.com/newsroom/): measured on 2026-12-05, the tile image goes to `scale(1.03)` in 0.4s on `cubic-bezier(0.4, 0, 0.25, 1)`. [Stripe customer cards](https://stripe.com/) also move their media, in 0.8s; measured. This option uses 5%, so a still frame shows it. | It needs a picture or icon, and the kit card has none. The prototype draws a fabricated chart. A card with no picture gets no sign. | Changes Motion: Change a hover at once, and uses `--dur-slow`, an entrance duration, for a hover. Needs a zoom token and a picture tone token. No script. |
| [hover-sweep](hover-sweep.html) | Border sweep | A ring of accent draws once clockwise around the edge in 400ms, then stays. It goes at once when the pointer leaves. | [web.dev, CSS border animations](https://web.dev/articles/css-border-animations): an `@property` angle drives a conic gradient. The one-turn draw is a kit adaptation. A looping version is rejected, because the kit allows a loop only for ambient motion. | It is the boldest border. It needs `@property` and a mask, and the ring ignores `corner-shape` in older engines. | Changes Motion: Change a hover at once. Uses `--dur-slow` and `--ease-out` in an animation, not a transition on the registered property. Needs a ring thickness token. No script. |
| [hover-tilt](hover-tilt.html) | Pointer tilt | The card turns up to 5 degrees toward the pointer, and eases back in 150ms. Without a pointer, the edge turns accent. | [Apple tvOS focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection): a focused item uses a parallax effect to show depth. Not measured on the web. | It is the boldest motion. The text moves in 3D and can blur at the edges. It conflicts with the kit's rule that a card never moves in a way that shifts a menu it opens. | Changes Motion: Change a hover at once. Needs a tilt limit token and a perspective token. Needs a script of about ten lines for the pointer position. |

Not built: a title in accent ink, and a fading dot pattern.
The first breaks the kit rule that titles use ink, never the accent. The second repeats the grey fill that the owner has seen.

## Shared behaviour

The owner chose a 98% press for buttons, in 80ms. Every card here shares it, with the kit's `--ease`.

| Input | Response |
| --- | --- |
| Mouse | The live hover. The card keeps its box. The layout does not move. |
| Keyboard | The kit focus ring. No option changes the ring. The hover sign does not show on focus. |
| Touch | A still sign or none. Arrow: always visible. Bar and sweep: whole at once. Zoom: full tone. Tilt: an accent edge. Shadow: the shadow. |
| Reduced motion | No slide, growth, zoom, sweep, tilt or press scale. Each option keeps its still sign. A press turns the edge accent. |
| Forced colours | The browser paints a 2px `Highlight` outline on hover and press. The pseudo-elements are hidden. The arrow stays. |

Text keeps its kit colours in every state, so the kit contrast floors hold.
Only the arrow, the bar, the ring and the picture use accent or ink. None carries text.

## Evidence

[Screens](screens/) holds each option at 1280x800 and 390x844 with the hover state held. It also holds the full phone page, and a forced-colours capture.
[Verification](verification.json) holds computed values for rest, hover, reduced motion and touch, and whether the card's box moved.
In every case the card's box stayed in place: the top moved by less than 8px and the height by less than 2px.
The measured values for Supabase, Apple and Stripe come from public pages in one headless Chromium session at 1280x800.
They do not show how a product behaves after sign-in. A selector that holds a generated class name can change.
Hover, press and focus are drawn from state attributes in the state pictures. A real pointer was used only for the verification file.
Not checked: Safari and Firefox, a real touch device, and a screen reader.

## Kit rules

- Hover: Foundations Motion, and Motion: Change a hover at once. Every option except the shadow changes the rule.
- Durations: Motion: Match duration to motion. Press 80ms, arrow 150ms, bar 250ms, zoom and sweep 400ms.
- Reduced motion: Motion: Honor reduced motion.
- Elevation: Foundations Elevation, for the shadow option.
- Focus: Foundations, The focus ring.

Proposed design-system change: give each chosen value a semantic token before production. The prototypes mark them as `--proposal-*`.
