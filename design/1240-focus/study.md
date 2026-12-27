# Focus mark study: 10 kits

Read on 2026-12-27.

| Kit | Button | Input | State |
| --- | --- | --- | --- |
| Radix Themes | 2px outline, 2px gap, accent `--focus-8` [src](https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/_internal/base-button.css) | 2px outline on the edge, offset -1px [src](https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/components/text-field.css) | `:focus-visible`. Field: `:focus-within` |
| shadcn/ui | Edge takes `--ring`. 3px band at 50%, no gap. Neutral grey [src](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/button.tsx) [colour](https://github.com/shadcn-ui/ui/blob/main/apps/v4/app/globals.css) | Same [src](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/input.tsx) | `:focus-visible` |
| GitHub Primer | 2px outline inside, offset -2px, accent blue. Filled button adds a 3px inner line [src](https://github.com/primer/css/blob/main/src/support/mixins/misc.scss) [button](https://github.com/primer/react/blob/main/packages/react/src/Button/ButtonBase.module.css) | Accent edge and 2px outline, offset -1px [src](https://github.com/primer/react/blob/main/packages/react/src/internal/components/TextInputWrapper.module.css) | `:focus-visible`. Field: `:focus-within` |
| Atlassian | 2px outline, 2px gap, blue `border.focused` [src](https://unpkg.com/@atlaskit/focus-ring/dist/esm/focus-ring.js) [doc](https://atlassian.design/components/focus-ring) | Blue edge and 1px inner line [src](https://unpkg.com/@atlaskit/textfield/dist/esm/text-field.compiled.css) | `:focus-visible`. Field: `:focus` |
| IBM Carbon | 2px `$focus` edge and 1px inner line [src](https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/components/button/_mixins.scss) | 2px outline inside, offset -2px [src](https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/utilities/_focus-outline.scss) | `:focus` |
| Material 3 | 3px ring, 2px gap, `secondary` [src](https://github.com/material-components/material-web/blob/main/tokens/_md-comp-focus-ring.scss) | No ring. The outline goes to `primary` at 3px [src](https://github.com/material-components/material-web/blob/main/tokens/_md-comp-outlined-text-field.scss) | `:focus-visible`, by script |
| Apple, web | 2px outline, 1px gap, blue `#0071e3` [src](https://www.apple.com/v/homepage/a/styles/main.built.css) | Same rule | `:focus-visible` |
| Fluent 2 | 1px black edge and 1px inner line [src](https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-button/library/src/components/Button/useButtonStyles.styles.ts) | No ring. 2px brand line at the bottom [src](https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-input/library/src/components/Input/useInputStyles.styles.ts) | Keyboard only, by script. Field: `:focus-within` |
| Linear | 2px outline, 2px gap, indigo [src](https://linear.app/) | `outline: none` | `:focus-visible` |
| Vercel Geist | Shadow ring: 2px gap, then 2px blue [src](https://vercel.com/geist/input) | 1px grey edge and a 4px band of black at 16% | `:focus-visible`. Field: `:focus` |

macOS: the [HIG](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection) asks for a ring on a text or search field and a highlight in a list. It gives no width.

A switch takes the button mark (Radix, shadcn). A tab takes the ring inside (Radix). A menu item takes a fill, not a ring (Radix, shadcn). Primer, Carbon, Atlassian and Linear have an inside ring for a clipped box, such as a table row. No kit has a chip rule.

## Shared

- 2px: 8 of 10. Material and shadcn use 3px.
- Accent or brand colour: 8 of 10. shadcn and Fluent use a neutral.
- Button ring outside with a gap: 6. Inside: 3. Flush soft band: 1.
- Field mark on the edge, no gap: 5. Soft band: 2. Underline: 1. No mark: 1.
- `:focus-visible` on a button: 9.
- An invalid field keeps the danger colour in focus: Primer, shadcn, Geist. Others are not checked.

## Community preference

- By kit count: a solid 2px accent ring, outside a button and on the edge of a field.
- By use: the soft band. [npm](https://api.npmjs.org/downloads/point/last-week/shadcn) gives `shadcn` 19.2 million downloads last week, `@radix-ui/themes` 1.4 million and `@fluentui/react-components` 0.7 million.
- By guidance: a solid outline of 2px or 3px with a gap ([Soueidan](https://www.sarasoueidan.com/blog/focus-indicators/) and [Red Hat](https://ux.redhat.com/foundations/interactions/focus-indicators/)). Forced colours keep an outline and remove a shadow.

WCAG 2.2: 2.4.7 needs a visible mark. 2.4.11 needs the focused control not fully hidden. [2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html) needs the area of a 2px perimeter with a 3:1 change.

By my calculation, the shadcn edge is about 2.6:1 on white and its band about 1.5:1. No mark that meets 2.4.13 is lighter than a solid 2px line.

## Weak evidence

- I found no survey of preference. Kit count and downloads are proxies.
- The `shadcn` number counts installs of its tool, not apps.
- Linear has no public kit. Its values come from its site CSS.
- No star counts: the `gh api` call was refused.
