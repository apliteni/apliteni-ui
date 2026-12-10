# Shared helpers

The root entry `@apliteni/apliteni-ui` publishes the helpers that the React components use. Use them
for markup that you write yourself, or on a server that must give the same result.

| Name | Use |
|------|-----|
| `esc(s)` | Escape a text value for HTML that you write yourself. |
| `safeUrl(url, fallback?)` | Make an address safe. See [Escaping and URLs](#escaping-and-urls). |
| `icon(name, cls)`, `illo(name)`, `iconNames`, `illoNames`, `iconCategories` | Line glyphs and illustrations as SVG strings. `sun` and `moon` are also exported. |
| `iconOnlyAllowed`, `iconOnlyNames`, `iconMeanings` | The icon rules as data: which glyphs may stand without a word, and the words that each one may mean. |
| `seedling`, `prism`, `brand` | The brand mark. |
| `ACCENTS` | The accent names that `data-accent` takes. |
| `ACCOUNT_NAV` | The kit's default account navigation. |
| `AVATAR_HUES`, `avatarHue(key)`, `avatarInitials(name)` | The avatar hue and initials, for a mark that you draw yourself. |
| `calloutIcons` | The default glyph of each callout tone. |
| `hlCode`, `hlShell`, `codeTokens`, `codeLanguages` | Code highlighting. See [Snippet](content-and-status.md#snippet). |
| `rankGroups`, `rankCommands`, `scoreCommand`, `SCORE`, `paletteHotkey()` | The command palette ranking, for a server that sorts the same way. |
| `dropdownMatch`, `dropdownFiltering` | The dropdown search match. |
| `dropdownAvail` | The room that a dropdown panel has below or above its trigger. |
| `filterChipText`, `filterChipName`, `filterChipUnset`, `filterChipItems`, `nextFocusStop`, `focusNextStop` | The filter bar logic, for a filter bar that you draw yourself. |
| `dropdownViewportFit`, `dropdownHeightFit`, `dropdownLift`, `dropdownReveal`, `dropdownRest`, `dropdownSnap`, `filterPanelFit`, `filterPanelRow`, `DD_MENU_FLOOR` | The dropdown placement, for a second dropdown that must place its panel as the kit does. |
| `observeNavFit(row)`, `revealCurrentNav(row)`, `revealFocusedNav(row, target)` | The route tab sizing and scrolling, for a tab row that you draw yourself. |
| `chartScale`, `bridgeWalk`, `pointTarget`, `CHART_FLOOR` | The chart arithmetic, with no DOM. |
| `formatNumericValue`, `formatDeltaValue` | Table values as plain text. |
| `PAGE_SIZES`, `DEFAULT_PAGE_SIZE`, `segmentedNextIndex`, `themeIcon` | Small shared values and helpers. |
| `prefersReducedMotion()`, `staggerDelay`, `initReveal`, `replay`, `playEntrance`, `transitionMs(el)`, `ENTRANCE_FALLBACK_MS` | The motion helpers. See [Motion](../foundations.md#motion). |

The public surface is the set of names that the root entry exports. Other modules ship in the
package, but you cannot import them.

## Escaping and URLs

`Footer`, `NavTabs`, `TopBar` and `Card` send each address through `safeUrl`. `BackLink` draws
nothing for an address that starts with `javascript:`. The other components, such as `AppShell`,
`SidebarNav`, `Dropdown`, `Button`, `RowIdentity` and `Avatar`, write the address that you give.
Check an address that comes from a user before you pass it to one of them.

`safeUrl` replaces an address that starts with `javascript:`, `data:` or `vbscript:`, in any case,
with the fallback, `#` by default. Before it reads the scheme, it removes tabs and line breaks
everywhere, and spaces and control characters at the start. Other schemes, relative paths and
fragments stay as they are.
