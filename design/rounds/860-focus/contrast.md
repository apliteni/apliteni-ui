# Focus band contrast

Kit floor: 3:1 for a focus indicator against each ground that it reaches (Accessibility floor, "Focus ring contrast").
Each number is a WCAG contrast ratio between two painted pixels. `measure.mjs` states the method and its limits.

## Ink ring

Band colour: light `#1a1e27`, dark `#e9e7f0`.

| Ground | Light | Dark |
| --- | --- | --- |
| Page | 16.68:1 | 15.79:1 |
| Card | 16.68:1 | 13.32:1 |
| Table row | 16.68:1 | 15.79:1 |
| Table row under the pointer | 14.63:1 | 11.48:1 |
| Selected entry | 14.63:1 | 11.48:1 |
| Selected entry in a menu | 14.10:1 | 14.76:1 |

Each stop of the Tab key. "Outside" and "inside" are the colours that touch the band on each side.

| Stop | Band | Light outside | Light inside | Dark outside | Dark inside |
| --- | --- | --- | --- | --- | --- |
| switch (Ink ring) | 1px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| switch (Light) | 1px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| text field (Customer) | 1px, offset 0px | `#ffffff` 16.68:1 | `#cdd2dc` 11.00:1 | `#211e2d` 13.32:1 | `#332f45` 10.50:1 |
| select (Currency) | 0.75px, offset 0px | `#ffffff` 16.68:1 | `#cdd2dc` 11.00:1 | `#211e2d` 13.32:1 | `#332f45` 10.50:1 |
| dropdown trigger (30 daysSelect…14 days30 days60 days) | 0.75px, offset 0px | `#ffffff` 16.68:1 | `#cdd2dc` 11.00:1 | `#211e2d` 13.32:1 | `#332f45` 10.50:1 |
| menu row (14 days) | 1px, offset -3px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#2a2639` 11.96:1 | `#2a2639` 11.96:1 |
| chosen menu row (30 days) | 1px, offset -3px | `#e9ecf3` 14.10:1 | `#e9ecf3` 14.10:1 | `#161520` 14.76:1 | `#161520` 14.76:1 |
| radio (Email) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| checkbox (Send a copy to me) | 1px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| segmented (Without tax) | 1px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| primary button (Create) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| soft button (Save draft) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| ghost button (Cancel) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| link (Read the payment rules) | 1px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| tab (Open) | 1px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| tab panel | 1px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| row action (Open INV-2041) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| row action (Open INV-2042) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| row action (Open INV-2043) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| row action (Open INV-2044) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| pager step (Next page) | 0.75px, offset 2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |

## Ink edge

Band colour: light `#1a1e27`, dark `#e9e7f0`.

| Ground | Light | Dark |
| --- | --- | --- |
| Page | 16.68:1 | 15.79:1 |
| Card | 16.68:1 | 13.32:1 |
| Table row | 16.68:1 | 15.79:1 |
| Table row under the pointer | 14.63:1 | 11.48:1 |
| Selected entry | 14.63:1 | 11.48:1 |
| Selected entry in a menu | 14.10:1 | 14.76:1 |
| Fill of the main button | 2.27:1 **under the floor** | 4.65:1 |

Each stop of the Tab key. "Outside" and "inside" are the colours that touch the band on each side.

| Stop | Band | Light outside | Light inside | Dark outside | Dark inside |
| --- | --- | --- | --- | --- | --- |
| switch (Ink edge) | 2px, offset 0px | `#ffffff` 16.68:1 | `#eef0f5` 14.63:1 | `#0e0d14` 15.79:1 | `#2d293c` 11.48:1 |
| switch (Light) | 2px, offset 0px | `#ffffff` 16.68:1 | `#eef0f5` 14.63:1 | `#0e0d14` 15.79:1 | `#2d293c` 11.48:1 |
| text field (Customer) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#cdd2dc` 11.00:1 | `#211e2d` 13.32:1 | `#332f45` 10.50:1 |
| select (Currency) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#cdd2dc` 11.00:1 | `#211e2d` 13.32:1 | `#332f45` 10.50:1 |
| dropdown trigger (30 daysSelect…14 days30 days60 days) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#cdd2dc` 11.00:1 | `#211e2d` 13.32:1 | `#332f45` 10.50:1 |
| menu row (14 days) | 2px, offset -2px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#2a2639` 11.96:1 | `#2a2639` 11.96:1 |
| chosen menu row (30 days) | 2px, offset -2px | `#ffffff` 16.68:1 | `#e9ecf3` 14.10:1 | `#2a2639` 11.96:1 | `#161520` 14.76:1 |
| radio (Email) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#0c0e13` 1.16:1 **under the floor** | `#211e2d` 13.32:1 | `#ffffff` 1.22:1 **under the floor** |
| checkbox (Send a copy to me) | 2px, offset 0px | `#ffffff` 16.68:1 | `#0c0e13` 1.16:1 **under the floor** | `#211e2d` 13.32:1 | `#ffffff` 1.22:1 **under the floor** |
| segmented (Without tax) | 2px, offset 0px | `#ffffff` 16.68:1 | `#eef0f5` 14.63:1 | `#211e2d` 13.32:1 | `#2d293c` 11.48:1 |
| primary button (Create) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#6a2dcc` 2.27:1 **under the floor** | `#211e2d` 13.32:1 | `#7c3aed` 4.65:1 |
| soft button (Save draft) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#eef0f5` 14.63:1 | `#211e2d` 13.32:1 | `#2d293c` 11.48:1 |
| ghost button (Cancel) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| link (Read the payment rules) | 2px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#211e2d` 13.32:1 | `#211e2d` 13.32:1 |
| tab (Open) | 2px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| tab panel | 2px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| row action (Open INV-2041) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| row action (Open INV-2042) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| row action (Open INV-2043) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| row action (Open INV-2044) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |
| pager step (Next page) | 1.75px, offset 0px | `#ffffff` 16.68:1 | `#ffffff` 16.68:1 | `#0e0d14` 15.79:1 | `#0e0d14` 15.79:1 |

## Purple ring

Band colour: light `#6a2dcc`, dark `#b479ff`.

| Ground | Light | Dark |
| --- | --- | --- |
| Page | 7.34:1 | 6.55:1 |
| Card | 7.34:1 | 5.53:1 |
| Table row | 7.34:1 | 6.55:1 |
| Table row under the pointer | 6.44:1 | 4.77:1 |
| Selected entry | 6.44:1 | 4.77:1 |
| Selected entry in a menu | 6.21:1 | 6.13:1 |

Each stop of the Tab key. "Outside" and "inside" are the colours that touch the band on each side.

| Stop | Band | Light outside | Light inside | Dark outside | Dark inside |
| --- | --- | --- | --- | --- | --- |
| switch (Purple ring) | 1px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |
| switch (Light) | 1px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |
| text field (Customer) | 1px, offset 0px | `#ffffff` 7.34:1 | `#cdd2dc` 4.84:1 | `#211e2d` 5.53:1 | `#332f45` 4.36:1 |
| select (Currency) | 0.75px, offset 0px | `#ffffff` 7.34:1 | `#cdd2dc` 4.84:1 | `#211e2d` 5.53:1 | `#352f47` 4.32:1 |
| dropdown trigger (30 daysSelect…14 days30 days60 days) | 0.75px, offset 0px | `#ffffff` 7.34:1 | `#cdd2dc` 4.84:1 | `#211e2d` 5.53:1 | `#352f47` 4.32:1 |
| menu row (14 days) | 1px, offset -3px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#2a2639` 4.96:1 | `#2a2639` 4.96:1 |
| chosen menu row (30 days) | 1px, offset -3px | `#e9ecf3` 6.21:1 | `#e9ecf3` 6.21:1 | `#161520` 6.13:1 | `#161520` 6.13:1 |
| radio (Email) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#211e2d` 5.53:1 | `#211e2d` 5.53:1 |
| checkbox (Send a copy to me) | 1px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#211e2d` 5.53:1 | `#211e2d` 5.53:1 |
| segmented (Without tax) | 1px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#211e2d` 5.53:1 | `#211e2d` 5.53:1 |
| primary button (Create) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#211e2d` 5.53:1 | `#211e2d` 5.53:1 |
| soft button (Save draft) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#211e2d` 5.53:1 | `#211e2d` 5.53:1 |
| ghost button (Cancel) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#211e2d` 5.53:1 | `#211e2d` 5.53:1 |
| link (Read the payment rules) | 1px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#211e2d` 5.53:1 | `#211e2d` 5.53:1 |
| tab (Open) | 1px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |
| tab panel | 1px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |
| row action (Open INV-2041) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |
| row action (Open INV-2042) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |
| row action (Open INV-2043) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |
| row action (Open INV-2044) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |
| pager step (Next page) | 0.75px, offset 2px | `#ffffff` 7.34:1 | `#ffffff` 7.34:1 | `#0e0d14` 6.55:1 | `#0e0d14` 6.55:1 |

## System high-contrast mode

Chromium emulated the mode with its light palette and its dark palette. The system repaints the band, so a style keeps only its width and its offset.

| Style | Palette | Page | Band colours, each against the colour outside it | Band width | Offset |
| --- | --- | --- | --- | --- | --- |
| Ink ring | light | `#ffffff` | `#37336d` 11.31:1, `#ffffff` 11.31:1, `#000000` 21.00:1 | 0.75, 1, 2px | -3, 0, 2px |
| Ink ring | dark | `#000000` | `#00b8cc` 8.73:1, `#000000` 8.73:1, `#ffffff` 21.00:1 | 0.75, 1, 2px | -3, 0, 2px |
| Ink edge | light | `#ffffff` | `#37336d` 11.31:1, `#ffffff` 21.00:1, `#000000` 21.00:1 | 1.75, 2, 2.75, 3, 7px | -2, 0px |
| Ink edge | dark | `#000000` | `#00b8cc` 8.73:1, `#000000` 21.00:1, `#ffffff` 21.00:1 | 1.75, 2, 2.75, 3, 7px | -2, 0px |
| Purple ring | light | `#ffffff` | `#37336d` 11.31:1, `#ffffff` 11.31:1, `#000000` 21.00:1 | 0.75, 1, 2px | -3, 0, 2px |
| Purple ring | dark | `#000000` | `#00b8cc` 8.73:1, `#000000` 8.73:1, `#ffffff` 21.00:1 | 0.75, 1, 2px | -3, 0, 2px |
