# Dropdown alternatives

Four prototypes for [issue 1061](https://github.com/apliteni/apliteni-ui/issues/1061). The owner has not chosen an alternative.

## Compare

Open each HTML file directly. Its CSS, fonts, markup and scripts are inside the file. No network request is needed.

Each page starts with an open panel in light and dark. Search, select a row, reopen the panel, or use the arrow keys.
The state samples follow both panels. They show rest, hover, pressed, focus, selected, active search and disabled rows.
They also show the trigger and search states. A disabled trigger has no search field, as in the kit.

The comparison criteria were set before drawing. Distinguish selection from search focus, reduce competing shapes, retain status and description facts, and preserve keyboard use.

| ID | Title | Two-sentence summary | Tradeoff | Kit rule |
| --- | --- | --- | --- | --- |
| [now](now.html) | Current kit | The current row has a rounded fill and a trailing check. Status uses a chip, and the description sits below the name. | The chips distinguish status, but add filled shapes within the panel. | Follows Components, Dropdown, and Foundations, Elevation and Control corners. |
| [label](label.html) | Highlight the name | The current fill covers only the name, while the active search result keeps a full row fill. Status becomes plain text, and the description follows the name. | Less fill competes with the text. A long description wraps, and the smaller selection shape is easier to miss. | Proposes a change to the full-row selection shape in Components, Dropdown. Keeps the shared selected tokens and neutral check. |
| [band](band.html) | Use full-width bands | Selection and active search use a full-width band, with the current check at the start. Status becomes plain text, and the description keeps the label size. | The row is easy to follow across the panel. Descriptions make rows taller. | Proposes the existing flush menu-row shape for selectable rows. Keeps the selected pair, and aligns group titles with row names. |
| [detail](detail.html) | Move detail to the foot | The rounded selection stays, with the check at the start and the status below the name. A named panel foot carries the description, linked to its row. | The description is farther from its row. Several described rows would need more space in the foot. | Proposes a description foot in Components, Dropdown. Keeps the shared selected pair, the rounded row and the existing panel foot. |

No option is a recommendation or a rejected choice yet. The owner chooses the tradeoff.

## Rules kept and proposed changes

The declared system is the kit. The source pages are [foundations](../../docs/foundations.md), [components](../../docs/components.md) and [Dropdown](../../guidelines/dropdown.md).

- Every current-entry colour in the proposals uses `--selected-fill` or `--selected-ink`. No selected token is redefined.
- The current kit retains its existing neutral check and status exceptions. The proposals use the selected ink for their check and metadata.
- Group titles stay bold and muted. Their names also label their accessible groups.
- Trigger text contains only the chosen value. The visible field label stays outside the trigger.
- Descriptions keep full-strength ink. Each status keeps its word, so colour is never its only sign.
- Hover paint and selection change immediately. The panel uses the kit's 250ms transition and its easing.
- The focus ring, disabled paint, search field and panel corner remain kit parts.
- The native select is outside this comparison.

Proposed design-system change: none to token values. The three alternatives propose component rules and row composition only.
These are review prototypes, not approved exceptions for production stories. Their scoped CSS changes are inside their HTML files.

The name highlight changes the area of selection. The band changes the row corner and inset. The detail option changes the description location.
Each change is stated beside its prototype. All use existing token values.

## Earlier work and owner decisions

Research date: 5 December 2026. The requested search period starts on 1 October 2026.
The coordinator supplied the open and closed issue and PR search index.
That index includes titles containing Dropdown, menu or select. The broader search also found body mentions.
The material decisions below were checked against the issue and PR bodies, comments, and current code.
The named rounds are recorded in the linked GitHub records. They were not read directly in Amberstone.

| Record | Earlier decision or finding | Effect on these options |
| --- | --- | --- |
| [#546](https://github.com/apliteni/apliteni-ui/issues/546), [#483](https://github.com/apliteni/apliteni-ui/pull/483) | Round r25 chose variation 4, a soft accent wash, for filter menus only. The later kit-wide question was closed without extending that decision. | A filter-menu decision does not authorize a new Dropdown colour. |
| [#886](https://github.com/apliteni/apliteni-ui/issues/886), [#893](https://github.com/apliteni/apliteni-ui/pull/893) | `rev_568222ce59df/d16`: variant B, with “try to make bold and muted the labels”. `rev_c17796fca526/d24`: “Make disabled more pale?” | Every option keeps bold muted group titles and the distinct disabled-option ink. These group titles differ from the Live and EOL row labels. |
| [#919](https://github.com/apliteni/apliteni-ui/pull/919) | `rev_32e9894c9f71/d76`: B1, an 18px panel, 6px inset, 12px row corner, neutral check and ring-only focus. | `now`, `label` and `detail` keep the rounded panel. `band` explicitly proposes another row geometry. |
| [#919](https://github.com/apliteni/apliteni-ui/pull/919) | `rev_92b7f8a56703/d79`: neutral light hover. The coordinator adjusted the dark hover for contrast. | All options keep the kit's current hover token. No old colour value is copied into a prototype. |
| [#919](https://github.com/apliteni/apliteni-ui/pull/919) | `rev_550b6502339f/d86`: the owner rejected the grey chosen row and chose B, Soft tint. | This is earlier work on the exact highlight concern. It was later replaced by the shared selection work below. |
| [#877](https://github.com/apliteni/apliteni-ui/issues/877), [#981](https://github.com/apliteni/apliteni-ui/pull/981) | The owner requested the account window's selected style everywhere. The PR names `rev_0111c6df01d0/d1`. The kit now uses the shared pair without an accent. | This later rule takes precedence over d86. All proposals preserve it. |
| [#899](https://github.com/apliteni/apliteni-ui/issues/899), [#905](https://github.com/apliteni/apliteni-ui/pull/905), [#933](https://github.com/apliteni/apliteni-ui/pull/933) | The trigger label prefix was removed. | Keep “Release” outside the trigger. This does not settle the status labels inside rows. |
| [#970](https://github.com/apliteni/apliteni-ui/issues/970), [#1005](https://github.com/apliteni/apliteni-ui/pull/1005) | Menu-panel rounds 1–4 covered unread rows, head actions and row actions. Round 4 chose no accent ground for unread rows. Round 6 showed no panel because the prototype started closed. Round 7 accepted the result. | Keep this selector separate from notification read state. Start every prototype with its panel visible. |
| [#1046](https://github.com/apliteni/apliteni-ui/pull/1046), [#860](https://github.com/apliteni/apliteni-ui/issues/860) | `rev_3d9d6732c7f4/focus-style`: Ink ring. The result round led to issue 1061. | This PR merged into an integration branch. The checked default branch still has its earlier focus token. This comparison retains that baseline and does not reopen the separate ring decision. |

The current source confirms the result of these decisions. `src/styles/dropdown.css` supplies the rounded panel, group label, neutral hover, check and disabled row.
`src/tokens/tokens.css` resolves selection inside a floating panel to `--surface-2`, with `--strong` ink.
The resolved light pair is `#e9ecf3` and `#0c0e13`. The dark pair is `#161520` and `#ffffff`.
The prototype overrides never assign these values directly.

PR #919 uses an old issue reference to #888. The present #888 is a Toast request, so the PR's recorded rounds are the evidence here.
No separate approved redesign of row descriptions was found in the records inspected. The history does show substantial earlier work on highlight and group labels.

### Search index

These are the title matches supplied by the coordinator. “Closed PR” below means closed without merge.
The links preserve the wider search trail without treating every layout repair as an owner design decision.

| Area | Issues | PRs |
| --- | --- | --- |
| Current work | [#1061](https://github.com/apliteni/apliteni-ui/issues/1061), [#1064](https://github.com/apliteni/apliteni-ui/issues/1064) | |
| Component extraction and React | [#31](https://github.com/apliteni/apliteni-ui/issues/31), [#304](https://github.com/apliteni/apliteni-ui/issues/304), [#306](https://github.com/apliteni/apliteni-ui/issues/306) | [#291](https://github.com/apliteni/apliteni-ui/pull/291), [#416](https://github.com/apliteni/apliteni-ui/pull/416) (closed), [#436](https://github.com/apliteni/apliteni-ui/pull/436) |
| Highlight and status | [#466](https://github.com/apliteni/apliteni-ui/issues/466), [#475](https://github.com/apliteni/apliteni-ui/issues/475), [#546](https://github.com/apliteni/apliteni-ui/issues/546), [#580](https://github.com/apliteni/apliteni-ui/issues/580), [#595](https://github.com/apliteni/apliteni-ui/issues/595), [#757](https://github.com/apliteni/apliteni-ui/issues/757) | [#464](https://github.com/apliteni/apliteni-ui/pull/464), [#600](https://github.com/apliteni/apliteni-ui/pull/600), [#830](https://github.com/apliteni/apliteni-ui/pull/830), [#855](https://github.com/apliteni/apliteni-ui/pull/855), [#917](https://github.com/apliteni/apliteni-ui/pull/917), [#919](https://github.com/apliteni/apliteni-ui/pull/919), [#981](https://github.com/apliteni/apliteni-ui/pull/981) |
| Fit and placement | [#489](https://github.com/apliteni/apliteni-ui/issues/489), [#501](https://github.com/apliteni/apliteni-ui/issues/501), [#549](https://github.com/apliteni/apliteni-ui/issues/549), [#572](https://github.com/apliteni/apliteni-ui/issues/572), [#607](https://github.com/apliteni/apliteni-ui/issues/607), [#624](https://github.com/apliteni/apliteni-ui/issues/624), [#627](https://github.com/apliteni/apliteni-ui/issues/627), [#629](https://github.com/apliteni/apliteni-ui/issues/629), [#638](https://github.com/apliteni/apliteni-ui/issues/638), [#643](https://github.com/apliteni/apliteni-ui/issues/643), [#924](https://github.com/apliteni/apliteni-ui/issues/924), [#1006](https://github.com/apliteni/apliteni-ui/issues/1006) | [#484](https://github.com/apliteni/apliteni-ui/pull/484), [#574](https://github.com/apliteni/apliteni-ui/pull/574), [#641](https://github.com/apliteni/apliteni-ui/pull/641), [#667](https://github.com/apliteni/apliteni-ui/pull/667), [#671](https://github.com/apliteni/apliteni-ui/pull/671), [#890](https://github.com/apliteni/apliteni-ui/pull/890), [#1008](https://github.com/apliteni/apliteni-ui/pull/1008) |
| Focus and field naming | [#519](https://github.com/apliteni/apliteni-ui/issues/519), [#637](https://github.com/apliteni/apliteni-ui/issues/637), [#649](https://github.com/apliteni/apliteni-ui/issues/649), [#885](https://github.com/apliteni/apliteni-ui/issues/885), [#1018](https://github.com/apliteni/apliteni-ui/issues/1018) | [#533](https://github.com/apliteni/apliteni-ui/pull/533), [#681](https://github.com/apliteni/apliteni-ui/pull/681), [#897](https://github.com/apliteni/apliteni-ui/pull/897), [#978](https://github.com/apliteni/apliteni-ui/pull/978), [#1022](https://github.com/apliteni/apliteni-ui/pull/1022) |
| Shape and size | [#625](https://github.com/apliteni/apliteni-ui/issues/625), [#812](https://github.com/apliteni/apliteni-ui/issues/812), [#823](https://github.com/apliteni/apliteni-ui/issues/823) | [#813](https://github.com/apliteni/apliteni-ui/pull/813), [#829](https://github.com/apliteni/apliteni-ui/pull/829), [#831](https://github.com/apliteni/apliteni-ui/pull/831), [#909](https://github.com/apliteni/apliteni-ui/pull/909), [#912](https://github.com/apliteni/apliteni-ui/pull/912), [#1026](https://github.com/apliteni/apliteni-ui/pull/1026) |
| Group and trigger labels | [#886](https://github.com/apliteni/apliteni-ui/issues/886), [#899](https://github.com/apliteni/apliteni-ui/issues/899) | [#893](https://github.com/apliteni/apliteni-ui/pull/893), [#905](https://github.com/apliteni/apliteni-ui/pull/905), [#933](https://github.com/apliteni/apliteni-ui/pull/933) |
| Menu panel parts | [#970](https://github.com/apliteni/apliteni-ui/issues/970) | [#982](https://github.com/apliteni/apliteni-ui/pull/982), [#983](https://github.com/apliteni/apliteni-ui/pull/983), [#984](https://github.com/apliteni/apliteni-ui/pull/984), [#985](https://github.com/apliteni/apliteni-ui/pull/985), [#986](https://github.com/apliteni/apliteni-ui/pull/986), [#990](https://github.com/apliteni/apliteni-ui/pull/990), [#1002](https://github.com/apliteni/apliteni-ui/pull/1002), [#1005](https://github.com/apliteni/apliteni-ui/pull/1005), [#1007](https://github.com/apliteni/apliteni-ui/pull/1007), [#1010](https://github.com/apliteni/apliteni-ui/pull/1010), [#1014](https://github.com/apliteni/apliteni-ui/pull/1014), [#1017](https://github.com/apliteni/apliteni-ui/pull/1017), [#1021](https://github.com/apliteni/apliteni-ui/pull/1021) |
| Shell and other consumers | [#308](https://github.com/apliteni/apliteni-ui/issues/308), [#628](https://github.com/apliteni/apliteni-ui/issues/628), [#732](https://github.com/apliteni/apliteni-ui/issues/732), [#790](https://github.com/apliteni/apliteni-ui/issues/790), [#791](https://github.com/apliteni/apliteni-ui/issues/791), [#870](https://github.com/apliteni/apliteni-ui/issues/870), [#902](https://github.com/apliteni/apliteni-ui/issues/902) | [#690](https://github.com/apliteni/apliteni-ui/pull/690), [#737](https://github.com/apliteni/apliteni-ui/pull/737) (closed), [#751](https://github.com/apliteni/apliteni-ui/pull/751), [#880](https://github.com/apliteni/apliteni-ui/pull/880), [#911](https://github.com/apliteni/apliteni-ui/pull/911), [#960](https://github.com/apliteni/apliteni-ui/pull/960) |

At search time, issues 791, 1061 and 1064 were open. The other listed issues were closed.
The listed PRs were merged, except 416 and 737. No PR is opened for these prototypes.

## Build and verification

The baseline is `c6409de3`, package version `0.242.0`. A fresh `npm ci` built the React package.
The panel markup comes from that built React Dropdown, through server rendering. The complete kit CSS is bundled into each file.
The prototype harness handles search, selection, keys and opening. It is not a replacement implementation of the React component.

Both themes use the default Nebula accent. Poppins and IBM Plex Sans are embedded from Google Fonts. Each HTML file includes their SIL Open Font License notices.
The check and search glyphs come from the kit. All release names and descriptions are fabricated.

The preview uses a 420px panel cap, the `--panel-md` value, through the existing scroll option.
The panel stays in page flow for comparison. Placement over other app content is outside this visual review.
Static state samples freeze the kit's corresponding paints. The live panels use the real transition speed.

| Check | Result | Limit |
| --- | --- | --- |
| Orca browser size matrix | Pass at 390×844, 844×390, 820×1180, 1280×800 and 1920×1080. All four options were checked in both themes. | Chromium on Linux. No claim about every browser or device. |
| Layout and fonts | No horizontal page overflow or clipped preview frame. Both font families loaded from the HTML. | Pages scroll vertically to compare themes and states. |
| Search and keyboard | Arrow keys, Enter, Escape, selection, empty search and query reset pass in all eight live panels. | The prototype harness uses kit markup. It does not test the production React logic. |
| Pointer selection | Pass in all eight live panels. | Checked with browser mouse input. |
| Accessibility | Axe WCAG 2 A and AA scan: zero violations in all eight live panels. Missing embedded-document titles were fixed. | Automated checks do not replace a screen-reader review. State samples are inert visual references. |
| Motion | Normal panel duration is 250ms. Reduced motion resolves to 0.01ms. | Hover and selection keep the kit's immediate paint change. |
| Visual review | Checked panel and state screenshots. Fixed a horizontal scrollbar in the band and preview-frame overflow. | Default Nebula accent only. |
| `stories/story-css.test.js` | Pass, 26 tests. | Checks kit stories, not proposed review overrides. |
| `react/src/story-css.test.ts` | Pass, 37 tests. | Checks React stories, not these standalone files. |
| `npm run build-storybook` | Pass. | Builds the existing kit stories. |
| `node site/build.mjs` | Pass. | Builds the existing site. |
| `npm test` | Incomplete. The process ended with exit 143 before its result summary. | The full suite is not reported as passing. |
| `npm test -w react` | Incomplete. The process ended with exit 143 before its result summary. | The full suite is not reported as passing. |

The ai-slop-detector scan found no errors or medium findings. It reported two warnings per HTML file from the complete bundled kit CSS.
The selectors were `.ui-hero__title .grad` and `.ui-drop--page`. Neither selector matches an element in these prototypes.
These are unused inherited styles, not visible design defects. The kit CSS stays unchanged. The options text scan passed.

The prototype checks support a visual comparison. They do not approve a component change or replace the kit's production gates.
Only the four HTML prototypes and this document are changed. No PR was opened, and no kit file was changed.
