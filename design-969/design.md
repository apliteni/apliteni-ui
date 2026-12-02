# Design for #969: a fixed page size with Load more or an infinite list

Issue: apliteni/apliteni-ui#969. This folder is a design step. No PR ships it.

## Three answers first

- **Why is this necessary?** The pagination page says only how to page with a rows control and page steps. A source that sends 25 rows and no total, such as the Lepsto Support source of the apli.tech Support page, cannot follow it. Its page then shows controls that do nothing.
- **How often does the problem occur?** The issue records 1 case: the apli.tech Support page review of 1 Dec 2026. I do not know of other cases. I did not search the other apps.
- **Is there a simpler option?** Yes, partly. The kit already has the open steps pager (`total={null}` and `hasMore`). It shows "Page 3" with Previous and Next. That pager is correct for a table that readers page through. It is wrong for a list that readers scan from the top, because each page turn removes the rows that the reader already read. A guideline text alone without a kit part would make each app write the same focus and loading logic. The "Component or showcase" section gives the details.

## Draft guideline text

These three rules go after "Offer consumer page sizes" on the Pagination page. Each field is one source line, as "The guidelines collection" in `AGENTS.md` says. With them the page has 10 rules. `npm run check:words` on a copy of the page with these rules gives 598 words, within the budget of 600.

```md
## Keep a fixed size when the source sets it

<!-- rule: fixed-size -->

**Rule:** Keep one fixed page size, with no rows control, when the source sets the size or gives no total.

**Why:** A control that the source cannot follow does nothing.

**Do:** Load support requests 25 at a time, and show “50 requests”.

**Don't:** Offer 25, 50 and 100 rows over a source that always sends 25.

## Add rows with Load more

<!-- rule: load-more -->

**Rule:** When readers scan a list from the top, add each page under the rows with React `LoadMore`.

**Why:** Readers keep the rows that they read.

**Except:** A table that readers sort or filter keeps the steps pager.

**Do:** Show “50 requests” and Load more, then Retry after an error.

**Don't:** Replace the rows on screen with the next 25.

## Load by itself only at the page end

<!-- rule: infinite-list -->

**Rule:** Load the next page by itself only in a feed with nothing under it.

**Why:** A growing list pushes away a footer or a form.

**Except:** Keep the Load more button for the keyboard, and stop after an error until Retry.

**Do:** Use React `LoadMore` with `auto` on an activity feed.

**Don't:** Grow a list by itself above a footer.
```

Kit part for each pattern:

| Pattern | Kit part |
| --- | --- |
| Load more | React `LoadMore` |
| Infinite list | React `LoadMore` with `auto` |
| A table with either pattern | React `DataTable` with `LoadMore` in its pager place (`pager={<LoadMore … />}`) |

Each rule gets its rendered do-and-don't pair from kit parts, as `AGENTS.md` asks. The build step adds them to `stories/guidelines/Pagination.stories.tsx`.

## Component or showcase

The "Changes" rules of `AGENTS.md` add a kit component only when both checks are true.

1. **Existing components cannot give it without a copy of markup or logic.** True. `Button`, `Callout` and the pager classes give the look. Each app would copy this logic:
   - Load more, Retry and the end line take turns in one place. When the part that has the focus goes, the next part must take the focus. Without this, the focus falls to the page body after each failed or last load. The prototype shows the fix in 8 lines.
   - The infinite list needs an observer that does not load twice, starts again after each page, and stops after an error and at the end.
   - One polite live region says the count. The busy button must not say a second message (`completionMessage=""`).
2. **It holds no domain data or rules.** True. The caller gives the noun and the rows.

Decision: **one new component, `LoadMore`, for both patterns.** No new showcase. The component gets its story and test, as the "Changes" rules ask. The guideline pairs show it in a table.

Proposed props:

| Prop | Type | Meaning |
| --- | --- | --- |
| `shown` | `number` | Rows on screen. The part shows "75 requests". |
| `noun` | `[one, many]` | The noun for one and for many. Default `['row', 'rows']`. |
| `hasMore` | `boolean` | The source has a page after the rows on screen. |
| `loading` | `boolean` | A page is in flight. The button keeps its size and the focus, and shows the busy dots. |
| `error` | `string \| null` | The last load failed. A danger `Callout` with the words and Retry takes the place of the button. |
| `onLoad` | `() => void` | Load the next page. Retry calls it too. |
| `auto` | `boolean` | Infinite list: load when the part comes into view. |

States: Load more, loading, error with Retry, and the end line "No more requests". With no rows and no next page it renders nothing, because the list shows its empty state.

### Other options that I did not choose

- **A `more` variant of `Pagination`.** Rejected. `Pagination` replaces the rows and says the page. `LoadMore` adds rows and says the count. A variant would put a special case in each branch of `Pagination`.
- **A showcase only, with no component.** Rejected. Each app would copy the focus and observer logic above. That fails check 1.
- **Stop the infinite list after a number of pages.** Not proposed. The infinite-list rule allows no content under the list, so nothing needs to stay in reach.

## System-design finding: a table with no pager cuts at 100 rows

`DataTable` with `pager={false}` and no `page` still cuts the rows to the kit's default page size of 100 (`react/src/data-table/paging.ts`, `const slice = owned ? ordered.slice((page - 1) * size, page * size) : ordered`, and `DEFAULT_PAGE_SIZE = 100` in `src/logic/pagination.js`). The prop comment says that `false` is "for a surface that supplies its own" pager, but the reader cannot reach row 101. A Load more list passes 100 rows after 4 pages and hits this cut.

The change that removes the problem for all callers: a `DataTable` that draws no strip of its own shows every row that it gets. The `pager` prop also takes a node, such as `<LoadMore … />`, and puts it where its pager goes, with the same space above it. 10 story calls use `pager={false}` today. The build step checks that each has fewer than 100 rows, so that none of them changes.

`DataTable` owns its paging, so the change goes in `react/src/data-table/paging.ts` and `react/src/DataTable.tsx`. This changes a public interface, so it needs the owner's yes in this round.

## Variants: where the count and the end line sit

Each variant has its own file.

| Variant | Count | Load more and Retry | End line |
| --- | --- | --- | --- |
| **A: count row** (recommended) | At the start of the row under the table | Right after the count | "No more requests" in the place of the button |
| B: centred | Under the button, centred | Centred under the table | Centred, above the count |
| C: count on top | Over the table, at its start | A full-width button under the table | At the start, in the place of the button |

I recommend **A**. The reasons:

- It is the layout of the steps pager: the count first, the control right after it, as one group at the start of the row ("Choose the main jump" and the steps layout of `Pagination`). A reader who knows the pager finds the control in the same place.
- Alignment law of the design rules: blocks start on one left edge. B breaks it.
- Proximity law: the count stays next to the control that changes it. C puts the table between them, and its button is 1,600 px wide at 1920.

## Prototypes

The pages use the real kit components (`AppShell`, `DataTable`, `Button`, `Callout`, `Badge`, `Checkbox`) and the kit's built CSS. The data is fabricated: 87 support requests, 25 at a time, and the source gives no total.

| File | Pattern and variant |
| --- | --- |
| `load-more-a.html` | Load more, variant A |
| `load-more-b.html` | Load more, variant B |
| `load-more-c.html` | Load more, variant C |
| `infinite-list-a.html` | Infinite list, variant A. In the `live` state it loads when the button comes within 200 px of the view. |

The hash selects the state: `#live`, `#idle` (50 rows), `#loading`, `#error` or `#end` (87 rows). With no hash, the page opens `live`. The page also changes the state on `hashchange`, with no reload. The fixed states are still pictures. They do not load by themselves.

In the `live` state, the "Fail the next load" checkbox at the end of the title row makes the next load fail, so you can try Retry.

The theme follows `data-theme` on `<html>`.

`build.mjs` builds the four files from `src/`: `node design-969/build.mjs`. `src/LoadMore.tsx` is the draft of the component. `src/glue.css` holds only layout glue for the variants.

The prototype puts the part in the `rx-table-pager` box inside the card. That is the place where `DataTable` draws its own pager today. It is only for the prototype: the build step uses the `pager` node above.

## Pictures

`screen.png` is variant A of Load more at 1280, idle. `screens/` holds the end of the list for each picture. The names are `<pattern>-<variant>-<state>-<width>.png`:

- Load more, variant A: each state at 390, 844, 820, 1280 and 1920.
- Load more, variants B and C: each state at 390 and 1280.
- Infinite list, variant A: each state at 390 and 1280.
- `focus-idle-390.png`, `focus-error-390.png`, `hover-idle-390.png` and `pressed-idle-390.png`: the button states.
- `load-more-A-error-1280-dark.png`: the error in the dark theme.

## Checks of the prototypes

- Each state of the four files at the five sizes, in the light and the dark theme, after a `hashchange`: no sideways scroll, and the expected rows and parts. The pages also load with no errors in a frame with `sandbox="allow-scripts"`.

- Widths 390×844, 844×390, 820×1180, 1280×800 and 1920×1080, in each state, and in each variant at 390 and 1280: no horizontal page scroll. The table scrolls inside its own frame at 390, as the Data table rules say.
- axe-core on each state at the same sizes, in the light theme, and on variant A at 390 in the dark theme: no violations.
- Keyboard walk at 390 in Live: Enter on Load more keeps the focus on it while it loads. After a failed load, Retry has the focus. After Retry, Load more has the focus again. After the last page, the end line "No more requests" has the focus. The page body never gets it.
- Infinite list at 1280 in Live: a scroll to the end loads the next page. A failed load stops the loading by itself until Retry. The list then loads to the end (87 rows).
- State pictures at 390: hover, press and keyboard focus on Load more, and keyboard focus on Retry.

## Slop check

I ran the `ai-slop-detector` skill on this text and on the rendered DOM of each state of both pages.

- Fixed: the first draft made the page 101 words over its budget. I cut them to 598 words.
- Kept: "Load more" is a two-word button label. The issue names the pattern with these words, and "More" alone does not say the action.
- Not mine: the kit's AppShell buttons, such as "Collapse sidebar", and two rules of the kit's CSS for parts that these pages do not show (`.ui-hero__title .grad` and `.ui-drop--page`).

## Kit rules

| Screen part | Rule | Page |
| --- | --- | --- |
| The list's paging | Use the server count (no count exists here, so the count of rows on screen shows) | Pagination |
| The count and the control | Choose the main jump, and the steps layout: the count first, the control after it | Pagination |
| Loading the next page | Keep page turns stable: the busy button keeps its size and the focus | Pagination |
| The count | Announce the count and page: one polite region | Pagination |
| No rows control | Offer consumer page sizes | Pagination |
| The failed load | Callout: a danger callout with Retry, as the Tasks showcase does | Components, Callout |
| The table | Dense tables: a row table that scrolls inside its frame on a phone | Dense tables |
| The busy button | Button: busy keeps the size and the focus | Components, Button |

## Open questions for the owner

1. Is one component, `LoadMore`, for both patterns correct, or do you want a showcase only?
2. Which variant: A, B or C?
3. Is the `DataTable` change correct: no cut without a pager, and `pager` takes a node?
4. Is the end text "No more requests" correct?
