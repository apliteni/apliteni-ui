# How current UI kits offer a flexible card

Read on 28 December 2026. The study answers one question: how does an app place a label, an avatar and actions on a card?

| Kit | Parts or slots | Label, avatar and actions | Source | Weak evidence |
| --- | --- | --- | --- | --- |
| shadcn/ui | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter` | `CardAction` sits at the top right of the header grid. The app puts a label and an avatar in the content or the footer. | [card.tsx](https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/card.tsx) | The docs page needs JavaScript. I read the source only. |
| Radix Themes | `Card` with `size`, `variant` and `asChild`. `Inset` puts content flush to the edge. | No slots. The app composes `Flex`, `Text`, `Avatar` and `Badge`. `asChild` makes the whole card a link or button. | [Card](https://www.radix-ui.com/themes/docs/components/card) | None found. |
| GitHub Primer | `Card.Icon` or `Card.Image`, `Card.Heading`, `Card.Description`, `Card.Metadata`, `Card.Action`, `Card.Link` | One `Card.Action` control at the top right. `Card.Link` can cover the whole card. No avatar or label slot. | [Card](https://primer.style/product/components/card/) | The page marks the component experimental. The API can change. |
| Atlassian Design System | No card component in the list. It has `Box`, `Inline`, `Stack`, `Flex`, `Grid`, `Pressable`, `Avatar`, `Lozenge` and `Tag`. | The app composes a card from primitives. | [Components](https://atlassian.design/components) | I found no board card example. This row rests on the component list. |
| IBM Carbon | `Tile` in four kinds: base, clickable, selectable, expandable. | No slots. A base tile holds links or buttons in free content. The guide says not to mix kinds in one group. | [Tile usage](https://carbondesignsystem.com/components/tile/usage/), [code](https://carbondesignsystem.com/components/tile/code/) | None found. |
| Material 3 | `Card`, `ElevatedCard`, `OutlinedCard` with one content slot and an `onClick` form | No header, action or avatar slot. The app puts a `Column` in the card. | [Compose cards](https://developer.android.com/develop/ui/compose/components/card) | The m3.material.io spec needs JavaScript. Its anatomy guide is unverified. |
| Fluent 2 | `Card`, `CardPreview`, `CardHeader`, `CardFooter`. `CardHeader` has the slots `image`, `header`, `description` and `action`. | An avatar goes in `image`. One action goes in `action` at the end. Buttons go in the footer. There is no label slot. | [Card usage](https://fluent2.microsoft.design/components/web/react/core/card/usage), [CardHeader types](https://raw.githubusercontent.com/microsoft/fluentui/master/packages/react-components/react-card/library/src/components/CardHeader/CardHeader.types.ts) | The usage page was read as text. I did not run the component. |
| Linear | No public kit. A board card is a product object. | The person picks the properties on the card in Display properties: status, assignee, labels, priority, due date. | [Board layout](https://linear.app/docs/board-layout), [Display options](https://linear.app/docs/display-options) | The pages describe behaviour, not an API. They support the idea of an app choice only. |

## What the study shows

- No kit has a label slot. Each of the eight leaves the label to the app.
- Only Fluent has a slot for an avatar. The other kits leave the avatar to the app.
- shadcn, Primer and Fluent give the card one action place at the end of the header. The other kits give none.
- Radix, Carbon, Material and Atlassian give a surface and leave the inside free. They need no kit class for the inside, because their apps write their own layout.
- Linear shows the same idea from the product side: the person, not the kit, decides which facts a card shows.

The apps of this kit cannot write their own layout CSS. The story gate forbids it. So the kit must supply the layout classes that other kits leave to the app.
