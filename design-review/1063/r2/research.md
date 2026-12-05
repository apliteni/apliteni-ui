# Measured community behaviour

Measured on 5 December 2026 in Orca's headless Chromium, at 1280 × 800 and a device scale of 1.
These are public website measurements. They do not establish how the products behave after sign-in.

## Method

Each target received real pointer movement and a held left mouse button.
The samples record rest, hover, and active states after finite animations finish.
The pointer moved outside the target before release, so the measurement did not activate an account or purchase action.
Each accepted hover sample matched `:hover`. Each accepted press sample matched `:active`.
Hidden duplicate links were excluded and measured again with a visible selector.

The records include computed styles for the target, both pseudo-elements, and its first five direct children.
The eight JSON files in [measurements](measurements/) hold the exact values, selectors, URLs, and measured bounds.
Page text was treated as data. No page instructions were followed.

## Primary buttons

| Site and selector | Rest fill | Hover fill | Press fill | Movement | Transition |
| --- | --- | --- | --- | --- | --- |
| [Mercury](https://mercury.com/), `button.bg-surface-primary.w-fit` | `rgb(82, 102, 235)` | `rgb(67, 84, 200)` | `rgb(52, 66, 166)` | `transform: none`, `scale: none`, `translate: none` in all three states | Colour properties, `0.3s`, `cubic-bezier(0, 0, 0.2, 1)` |
| [Untitled UI](https://www.untitledui.com/), `a.button[href="/figma"]` | `rgb(127, 86, 217)` | `rgb(105, 65, 198)` | Same as hover | `transform: none`, `scale: none`, `translate: none` in all three states | `background-color`, `0.2s`, `ease` |
| [Linear](https://linear.app/), `a.S36ykG_variant-invert[href="/signup"]` | `rgb(229, 229, 230)` | `rgb(255, 255, 255)` | Same as hover | Press: `matrix(0.97, 0, 0, 0.97, 0, 0)` | Border, fill, ink, shadow, opacity, filter, transform: `0.16s`, `cubic-bezier(0.25, 0.46, 0.45, 0.94)` |
| [Vercel](https://vercel.com/), `main a[href="/signup"]` | `rgb(23, 23, 23)` | `rgb(56, 56, 56)` | Same as hover | `transform: none`, `scale: none`, `translate: 0px` | `all`, `0.15s`, `cubic-bezier(0.4, 0, 0.2, 1)` |

Mercury keeps white text, no shadow, no filter, zero border width, and a 32px corner radius in all three states.
Its measured button is 40px high. The prototype keeps the kit's control dimensions instead.
Its three fill values are `#5266eb`, `#4354c8`, and `#3442a6`.

Untitled UI keeps white text and an 8px corner radius.
Its 1px border follows the fill colour.
Its gradient stays `linear-gradient(rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0))`.
Its shadow stays `rgba(255, 255, 255, 0.12) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.05) 0px 1px 2px 0px`.
The homepage is a different implementation from the React component source mentioned in the brief.
The measured homepage transition is 200ms, not 100ms.

## Clickable cards

| Site and selector | Measured change | Timing | Movement |
| --- | --- | --- | --- |
| [Mercury Blog](https://mercury.com/blog), `main div.w-full.relative:has(> a#link-overlay)` | No fill, border, shadow, opacity, or filter change on the clickable content wrapper | `0s` | None |
| [Untitled UI](https://www.untitledui.com/), `a.products_card[href="/react"]` | White fill becomes `rgb(250, 250, 250)` | Background colour, `0.2s linear` | None |
| [Linear](https://linear.app/), `a.Ey56KW_customerCard[href="/customers/openai"]` | `filter: none` becomes `brightness(1.03)` | Filter, `0.16s`, `cubic-bezier(0.25, 0.46, 0.45, 0.94)` | None |
| [Vercel](https://vercel.com/), `main a[href="/sandbox"]` | The `::after` border changes from `rgba(0, 0, 0, 0.08)` to `rgba(0, 0, 0, 0.21)` | Colour properties, `0.15s`, `cubic-bezier(0.4, 0, 0.2, 1)` | None |

Mercury's homepage did not expose a whole clickable card in this scan.
The blog sample is the content region with its stretched link, not the separate image region.
The finding does not cover the title link's separate hover behaviour.

Untitled UI keeps its `rgb(229, 229, 229)` border at 1px, its radius at 16px, and its shadow at `none`.
Its card press keeps the hover appearance.

Linear's sampled card has an 8px radius and no border or shadow.
Its two background gradients stay unchanged during hover.
The prototype copies the measured filter and timing onto the kit card, without copying its customer content or background artwork.

Vercel's card background stays `rgb(250, 250, 250)`.
Its decorative first child changes opacity from `0.8` to `1`, with `0.3s cubic-bezier(0, 0, 0.2, 1)`.
The card itself has no transform or shadow.

## What the sources support

- The [border spotlight article](https://dev.to/ibelick/creating-an-interactive-spotlight-border-with-css-and-react-1bda) describes a pointer-positioned border effect.
- The [Master.dev article](https://blog.master.dev/glowing-hover-effect/) describes a masked overlay that follows pointer coordinates.
- [Material Web's state tokens](https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-state.scss) specify 8% hover and 12% press opacity.

The brief's 10% Material press figure does not match that source. This proposal uses 12%.
The 80ms ripple is a kit adaptation, not a measured Material animation.
The scale proposal uses 0.98. Linear's measured value is 0.97.
No SwiftUI timing claim is needed for this proposal.
No shadcn/ui source was used.

Neither the sampled Linear card nor the sampled Vercel card used a pointer spotlight.
The two spotlight options come from the linked community articles, not from an unverified claim about either product.
The gradient size and strength are prototype proposals.

## Limits

These measurements cover one primary button and one card region per website, in one desktop browser session.
The sites can change. Selectors containing generated class names can also change.
A missing active difference on one target does not prove that the entire site has no active styles.
External site touch states, keyboard states, reduced motion, and forced colours were not measured.
The prototype checks cover those cases separately.
