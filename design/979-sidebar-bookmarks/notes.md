# Sidebar bookmark variants

These prototypes propose layouts for the SidebarNav item in issue 979.
They do not change the component.
The carrier branch is `design-979-sidebar-bookmarks` and must not merge.
The kit source is commit `85303658`.

## Variants

| File | Difference |
| --- | --- |
| `variant-a.html` | An overflow button opens movement and removal controls below one bookmark. |
| `variant-b.html` | Edit shows movement and removal controls below every bookmark. |
| `variant-c.html` | Manage opens a dialog with all bookmarks and their controls. |

All variants add the current page beside its title.
Each bookmark opens its page.
Move up and Move down work with a pointer or keyboard.
Remove has Undo and does not delete the page.
The menu contains the same bookmarks on a phone.
The examples use fabricated page names.

## States

Set the hash before loading or change it while the page is open.
Each hash resets the sample to a repeatable state.

| State | Title |
| --- | --- |
| `list` | Saved pages |
| `learn-open` | Bookmark help |
| `added` | Current page saved |
| `empty` | No bookmarks |
| `manage` | Edit bookmarks |
| `opened` | Saved page open |
| `long` | Long page name |
| `many` | Many saved pages |
| `menu` | Navigation menu |

On phones, empty, long, many, and inline management states open the navigation menu.
Set `data-theme` on `html` to `light` or `dark`.
There is no theme control in the prototypes.

## Kit rules

All variants follow these rules.

| Part | Page | Rule |
| --- | --- | --- |
| Sidebar groups | The page | Group the sidebar one way |
| Sidebar icons | The page | Align the sidebar on one column |
| Page title | The page | Use one page title |
| Bookmark action | Button labels | Keep the words |
| Overflow in A | Button labels | Earn a wordless button |
| Movement controls | Button labels | Keep the words |
| Remove | Destructive actions | Quiet destructive buttons |
| Undo | Destructive actions | Choose confirmation or undo |
| Empty group | Empty states | Explain what is missing and show the next step |
| Management dialog in C | Component choice | Interrupt with a question, short-form exception |

The kit has no bookmark glyph.
These variants use its existing star glyph and retain the word Bookmarks.
The page action keeps words because bookmarking is not on the approved wordless-control list.
No kit rule or token change is proposed.

Help stays on the page rather than interrupting reading with a dialog.
The captured pattern's help picture and live record value are absent from this page-only example.
These are layout proposals, not approved additions to the kit.

## Construction

Each HTML file includes the repository's full CSS with its local imports expanded.
Local CSS only places existing kit parts and uses existing spacing tokens.
No kit selector is restyled.
Font files are inline WOFF2 subsets for IBM Plex Sans and Poppins.
Their OFL notices are inside each HTML file.
The font files came from the existing finance2.apli.tech font assets.
Glyph paths come unchanged from the kit's icon module.
There are no external resource requests.
Each file is below 5 MiB.

State is held in memory and resets on reload or hash change.
The prototype does not read or write localStorage.
Account storage and server persistence remain implementation work.
Long names have a full title and accessible text.
Dialogs trap focus and close with Escape.

## Review

The design review used the App screens, Layout, Components, and AI look references.
The audience is a person returning to saved pages in a work app.
The page title leads the content, and navigation stays beside it until the phone breakpoint.
The kit's page-title rules take precedence over a generic instruction to use a verb in every heading.
The layout uses the kit's existing control heights and tap-zone rules.

The slop detector found two unused rules in the embedded kit CSS: gradient text and backdrop blur.
Neither selector occurs in the prototype markup.
The kit CSS remains unchanged.
The rendered review found missing glyphs, which were replaced with existing kit glyphs.

## Verification

The Orca browser checked nine states in both themes at 320, 390, 820, 1280, 1440, 1920, and 2560 pixels.
All 378 measurements had no document overflow.
The default accent was used.
All three variants passed add, open, reorder, remove, Undo, and help checks.
Phone navigation uses the existing left drawer.
The screenshots cover light, dark, selected, hover, keyboard focus, pressed, and management states.

The standalone story CSS gate passed all 26 tests.
The accent contrast gate passed all 20 tests across its eight theme and accent cells.
No accepted contrast failures were changed.
The prototypes do not add story CSS, component code, or runtime dependencies.

The full `make check` was stopped during React tests on the coordinator's instruction.
The kit suite passed 2,133 tests, skipped 14, and failed none.
Its speed report exceeded the suite budget.
The React suite has no final result, including `react/src/story-css.test.ts`.
The Storybook and site build stages did not run.
The coordinator waived the full check because this design-only carrier never merges.
The standalone prototype checks above completed before handoff.
