# Default link alternatives

The owner chooses a default link style for [#1062](https://github.com/apliteni/apliteni-ui/issues/1062).
These prototypes change no kit source file.

## Comparison

The criteria are neutral default ink, an underline in running text, visible hover and focus, and sufficient contrast in both themes.
Each page shows running text, a card, a table cell, and a standalone link.
Each context has live links and pictures of rest, hover, pressed, focus, visited, and disabled states.
Links have no open or selected state.

| Order | ID | Title | Best use | Cost |
| --- | --- | --- | --- | --- |
| Current | [now](now.html) | Current links | Compare the shipped baseline | Purple remains the default |
| A | [secondary-underline](secondary-underline.html) | Secondary underline | Keep links quiet with a clear hover cue | No visited distinction |
| B | [secondary-fill](secondary-fill.html) | Secondary fill | Match the secondary button's hover fill | A fill adds weight inside a sentence |
| C | [secondary-history](secondary-history.html) | Secondary history | Show browsing history without purple ink | Visited ink resembles disabled ink |

I recommend A as the smallest change that meets the request.
B and C remain options for the owner's decision.
No option has been approved or rejected.

## What secondary means today

Source revision: `c6409de3d75e1036459e95092e1554a2c96ba6aa`, package `0.242.0`.

| Kit part | Verified source | Meaning |
| --- | --- | --- |
| Secondary button | `src/styles/button.css:30`, `src/styles/button.css:48`, `src/styles/button.css:56` | Body ink on the surface, then strong ink on the quiet fill |
| Button promise | `docs/components.md:541` | Secondary and outline buttons keep their edge on hover |
| Quiet link | `src/styles/base.css:84`, `docs/components.md:1459` | Inherited ink, with an underline only on hover |
| Default text link | `src/styles/base.css:73`, `src/styles/base.css:82` | Accent ink and a persistent underline |
| Link button | `src/styles/button.css:119`, `docs/components.md:526` | Secondary navigation is still accent ink today |
| Table link | `src/styles/table.css:124`, `src/styles/table.css:128`, `docs/components.md:1954` | Inherited row ink, strong hover ink, and no underline |
| Text rule | `docs/foundations.md:229` | Full-strength text at every size, with size and spacing for hierarchy |
| Focus rule | `docs/foundations.md:524`, `src/styles/base.css:201` | One accent outline, 1px wide, with a 2px gap |

There is no exported token named secondary ink.
The closest existing meaning is `--text`, as used by the secondary button.
`--muted` is restricted to glyph, state, placeholder, and chrome roles.
It is not a default ink for enabled actions.

The quiet link does not replace the default running-text link unchanged.
Running text must retain its underline, under `docs/foundations.md:235`.

## now: Current links

Links outside tables use the product accent in every text state. Table links already use the row's neutral ink.

**Tradeoff:** The default remains visually strong and purple under the default accent.
A bare text link has no distinct hover or pressed paint.
A plain anchor has no disabled paint rule.
The disabled picture removes its destination and exposes `aria-disabled`, but keeps the current paint.

**Kit rule:** This is the current Text ink rule and Links in cells rule.
The focus picture copies the existing outline and spacing.
The table hover picture copies the existing row fill and strong ink.

**Issue #952:** No. Unvisited and visited links outside tables both use purple.

## secondary-underline: Secondary underline

Links use the secondary button's body ink and retain the underline. Hover and press use strong ink and a thicker underline.

**Tradeoff:** A link is quiet within a sentence, but browsing history has no separate colour.
Table links retain the existing row fill, strong hover ink, and no underline.

**Kit rule:** Follows Text ink, Links in cells, Focus rings, and Give accents a job.
It changes the default link colour in `src/styles/base.css:73`.

**Proposed design-system change:** Default links use `--text`, then `--strong` on hover or press.
The hover underline uses `calc(2 * var(--ring-width))`, which is 2px today.
This adds a link-state rule, with no new token value.

**Issue #952:** Yes for default links. Neither an unvisited nor a visited link uses purple ink.
A product can still request accent ink.

## secondary-fill: Secondary fill

Links use body ink and retain the underline. Hover and press add the secondary button's quiet fill and strong ink.

**Tradeoff:** The hover is easy to see, but the fill adds weight within a sentence.
The fill adds no padding and moves no word.
Table links retain their existing row hover and no underline.

**Kit rule:** Follows Text ink, Links in cells, and Focus rings.
It reuses the secondary button pair from `src/styles/button.css:56` for link hover.

**Proposed design-system change:** Default links use `--text`.
Hover and press use `--strong` on `--surface-3`.
The flat fill has no added corner, edge, or padding.
These are existing values with a proposed use on text links.

**Issue #952:** Yes for default links. Browsing history does not change neutral link ink.
A product can still request accent ink.

## secondary-history: Secondary history

Unvisited links use body ink, and visited links use muted state ink. Hover and press use strong ink and the thicker underline.

**Tradeoff:** A reader can see browsing history, but visited ink is close to disabled ink.
A browser controls visited status and can suppress it for privacy.
No task should depend on this colour distinction.

**Kit rule:** Follows persistent underlines and Focus rings.
It would change the Text ink state exception and Links in cells.
Visited table links would no longer inherit the row's ink.

**Proposed design-system change:** Permit `--muted` for visited link history, including table links.
This is an additional state use, not a way to reduce text rank.
It meets the 4.5:1 text floor, but the light visited ink falls below the guideline's near-7:1 aim.
No new colour value is proposed.

**Issue #952:** Yes for default links. Both new and visited links use neutral ink.
The kit focus ring stays purple under the default accent because it indicates focus, not history.

## Shared behaviour

All alternatives retain the kit's accent focus ring and keep accent links available as an explicit product choice.
The final example on each page shows that choice.
These prototypes do not propose a public component API.

All alternatives use `--disabled-ink-bare` for an unavailable link.
The destination is absent, `aria-disabled` is true, and the link is outside the Tab order.
Running-text underlines remain present, including on disabled examples.
Table links remain without an underline.

Hover, press, and focus change immediately, as `docs/foundations.md:188` requires for this paint.
These links have no movement to animate.
Their live rows use native hover, active, focus-visible, and visited selectors.
The labelled pictures use matching review selectors.
The visited picture is a simulation because browsers hide actual visited colours from script.
It does not prove that a browser has stored a visit.

## Contrast

The measurements use WCAG relative luminance from sRGB colours: `(lighter + 0.05) / (darker + 0.05)`.
The table includes every ink used by the samples against every ground they can reach.
Browser measurements also check each sample's computed ink and actual opaque ground.

Enabled link text keeps at least 4.5:1.
The focus indicator keeps at least 3:1.
The disabled samples exceed the kit's documented 4.89:1 label minimum on these grounds.
Body ink also exceeds the near-7:1 aim from Accessibility minimums.

Grounds come from `src/tokens/tokens.css:142`, `:162`, `:164`, `:450`, `:462`, and `:464`.

| Theme | Page and standalone | Card | Hover fill and hovered table row |
| --- | --- | --- | --- |
| Light | `--bg` = `#ffffff` | `--surface` = `#ffffff` | `--surface-3` = `#eef0f5` |
| Dark | `--bg` = `#0e0d14` | `--surface` = `#211e2d` | `--surface-3` = `#2d293c` |

The standalone table in each prototype uses the page ground at rest.
The extra card column below also covers a table placed inside a card.

| Theme | Ink and value | Token source line | Page | Card | Hover fill |
| --- | --- | --- | --- | --- | --- |
| Light | Text: `--text` = `#1a1e27` | `src/tokens/tokens.css:499` | 16.68:1 | 16.68:1 | 14.63:1 |
| Light | Strong: `--strong` = `#0c0e13` | `src/tokens/tokens.css:500` | 19.30:1 | 19.30:1 | 16.93:1 |
| Light | Muted: `--muted` = `#5c6270` | `src/tokens/tokens.css:502` | 6.11:1 | 6.11:1 | 5.36:1 |
| Light | Disabled bare ink: `--disabled-ink-bare` = `#585e6c` | `src/tokens/tokens.css:520` | 6.50:1 | 6.50:1 | 5.70:1 |
| Light | Accent: `--accent` = `#6a2dcc` | `src/tokens/tokens.css:524` | 7.34:1 | 7.34:1 | 6.44:1 |
| Dark | Text: `--text` = `#e9e7f0` | `src/tokens/tokens.css:209` | 15.79:1 | 13.32:1 | 11.48:1 |
| Dark | Strong: `--strong` = `#ffffff` | `src/tokens/tokens.css:210` | 19.33:1 | 16.30:1 | 14.06:1 |
| Dark | Muted: `--muted` = `#a29db6` | `src/tokens/tokens.css:215` | 7.40:1 | 6.24:1 | 5.38:1 |
| Dark | Disabled bare ink: `--disabled-ink-bare` = `#a39eb7` | `src/tokens/tokens.css:247` | 7.49:1 | 6.31:1 | 5.44:1 |
| Dark | Accent: `--accent` = `#b479ff` | `src/tokens/tokens.css:256` | 6.55:1 | 5.53:1 | 4.77:1 |

### State mapping

| Prototype | Rest and focus | Hover and pressed | Visited | Disabled |
| --- | --- | --- | --- | --- |
| now, outside tables | Accent | Accent | Accent | Accent, no defined disabled paint |
| now, table | Text | Strong on hover fill | Text | Text, no defined disabled paint |
| secondary-underline | Text | Strong, thicker underline outside tables | Text | Disabled bare ink |
| secondary-fill | Text | Strong on hover fill | Text | Disabled bare ink |
| secondary-history | Text | Strong, thicker underline outside tables | Muted | Disabled bare ink |

A hovered table row can put visited or disabled ink on the hover fill before the pointer reaches the link.
The contrast table covers those combinations too.
For all options, the focus ring uses Accent against the surrounding ground.
The accent opt-in uses the same Accent measurements as the current text link.

Only the default purple accent is shown and measured in these prototypes.
Neutral values do not depend on the accent.
A later implementation must check the focus ring and accent opt-in under every supported accent.

## Build and review evidence

Each HTML file contains the built kit CSS, embedded fonts, layout code, and its proposed state rules.
Each theme has its own document so the kit's original root selectors work unchanged.
No network connection is needed to open a prototype.
The content is fabricated sample material.

The kit CSS was built with `esbuild src/index.css --bundle --minify` at the source revision above.
Its SHA-256 is `ee082434c1ea251f83a21691cec1e47302925d086b4005b3bd12e2d11a73f9f4`.
Fonts are IBM Plex Sans and Poppins from Google Fonts, embedded as subsets for the sample text.
Each HTML file includes their copyright notices and SIL Open Font License 1.1.

The review used the design skill's App screens page.
This is a self-review of state specimens, not an independent review or an approved product screen.
The design task requires repeated state pictures, so the page exceeds the app-screen word limit.
The review uses the kit page title, card title, and label classes.
The only kit paint overrides are the explicitly proposed link rules and the labelled state pictures.

The Orca browser checked 390x844, 844x390, 820x1180, 1280x800, and 1920x1080.
Extra layout checks covered 320x800, 1440x900, and 2560x1440.
Each option kept its content inside the viewport in both themes.

Live checks passed for pointer hover, mouse press, Tab, Enter, destination focus, table focus, unavailable links, and reduced motion.
The browser recorded 224 computed link states across the four pages and two themes.
Visited colours were measured from the labelled samples, not from private browser history.

Axe checked the parent page and both theme documents against WCAG A and AA rules through WCAG 2.2.
The earlier scan found disabled text links without underlines.
The corrected pages retain those underlines.
The final scan found no A or AA violations in any of the twelve documents.

The AI slop review checked the rendered DOM and this document.
Its first visual pass flagged rounded hover fills as nested cards.
The fill option now uses a flat highlight with no added corner.
The last scan reported no findings.

The live navigation check found that fragment links could reload the parent page inside a theme frame.
Each theme document now sets its fragment base explicitly.
The repeated check reached the destination and moved focus correctly.

Repository checks:

| Check | Result |
| --- | --- |
| `npm test` | Passed: 2079 passed, 92 skipped, 0 failed, 505.76 seconds |
| `npm test -w react` | Failed: 7698 passed, 3 timed out, 1624.60 seconds |
| Focused React rerun | Passed: all 3 previous failures, 10.80 seconds |
| `npm run build-storybook` | Passed |
| `node site/build.mjs` | Passed |
| `stories/story-css.test.js` | Passed: 26 tests |
| `react/src/story-css.test.ts` | Passed: 37 tests |
| `gitleaks dir design-review/1062 --config .gitleaks.toml --redact` | Passed: no leaks |

The root suite exceeded its 200-second budget on this shared host.
The React suite exceeded its 100-second budget.
Both suites tested unchanged source files.

The React failures were 5-second timeouts at `react/src/Chart.test.tsx:1372` and `react/src/DatePicker.test.tsx:1352`.
They cover chart category names and the date picker current-period ring in both themes.
All three passed separately with the same 5-second timeout and no source change.
The full React suite result remains failed.

Focused command: `npm test -w react -- src/Chart.test.tsx src/DatePicker.test.tsx -t 'prints no two category names|current-period ring clears'`.
The story CSS gates do not cover this design-review folder.
Their results do not approve the proposed overrides.

Review limits: Chromium only, default accent only, and no screen-reader session.
The prototypes do not test application routing, persisted history, or every product surface.
The current baseline still lacks a distinct plain-link hover and disabled paint.
The history option needs an explicit rule change before implementation.

## Screenshots

These screenshots show both themes at a 1280x800 viewport.
The HTML files provide the live interactions and smaller layouts.

- [Current links](now-screen.png)
- [Secondary underline](secondary-underline-screen.png)
- [Secondary fill](secondary-fill-screen.png)
- [Secondary history](secondary-history-screen.png)
