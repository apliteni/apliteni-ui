# Pagination

## Use the server count

<!-- rule: counted-total -->

**Rule:** Use the server's total row count when it is available.

**Why:** Readers need an accurate total, while some APIs only report whether more rows exist.

**Do:** Show the server’s total and its noun, such as “4,812 Transactions”.

**Don't:** Discard a completed `COUNT(*)` result.

## Choose the main jump

<!-- rule: the-jump -->

**Rule:** Use steps to filter and sort, numbers for short lists such as changelogs, or jump to reach one page.

**Why:** Filtering and sorting usually need quick jumps, while short lists can use numbered pages.

**Do:** Use First, Previous and Next, so a ledger’s first page is one press away.

**Don't:** On page 25 of 49, show only 1, 24, 26 and 49.

## Disable ends in place

<!-- rule: ends-disable -->

**Rule:** Disable Previous and Next at each end without removing them.

**Why:** Fixed controls prevent layout shifts and tell screen-reader users about an end.

**Except:** On page one, First keeps its place hidden, so nothing else moves.

**Do:** Keep Previous in place and mark it unavailable; native `disabled` removes it from Tab order.

**Don't:** Remove Previous on page one.

## Hide one-page steps

<!-- rule: one-page -->

**Rule:** Do not show pagination steps when a table has one page.

**Why:** One-page controls provide no action.

**Do:** For 12 rows, show only the page-size control, or nothing if there are no sizes.

**Don't:** Show two permanently useless buttons.

## Keep page turns stable

<!-- rule: page-turn -->

**Rule:** Keep controls, rows, positions, and heights stable while the next page loads.

**Why:** Readers may press the same control twice during loading.

**Do:** Disable the controls, mark the pager busy, and keep the count readable.

**Don't:** Use a placeholder that collapses the pager or moves the next click target.

## Announce the count and page

<!-- rule: announce-range -->

**Rule:** Politely announce only the count and page, as “4,812 Transactions, page 26 of 49”.

**Why:** Rows change without moving focus, so repeated announcements add noise.

**Except:** HTML callers that replace the pager restore focus themselves. At an end, React moves focus from the body to the remaining step.

**Do:** Keep focus on the pressed control and announce the page once.

**Don't:** Announce one page change through the live region, page-size control, and every button.

## Offer consumer page sizes

<!-- rule: page-size -->

**Rule:** Offer a rows control only when readers need it, with 25, 50 and 100, starting at 100.

**Why:** An unused control takes room. Consumers can save a choice in a URL or profile.

**Except:** When the source sets the size or gives no total, keep one fixed size and no rows control.

**Do:** Use the pager's own rows control, or leave it out.

**Don't:** Start at 15 from a long menu of sizes that are not on the kit’s scale.

## Add rows with Load more

<!-- rule: load-more -->

**Rule:** When readers scan a list from the top, add each next page under the rows with Load more.

**Why:** Readers keep the rows that they already read.

**Except:** A ledger, or another table that readers jump through by page, keeps the page steps.

**Do:** Put Load more under the rows, and show Retry after an error.

**Don't:** Replace the rows on screen with the next 25.

## Load by itself only at the page end

<!-- rule: infinite-list -->

**Rule:** Load by itself only in a feed with nothing under it, and keep Load more for the keyboard.

**Why:** A list that grows by itself pushes away a footer or a form.

**Do:** Load an activity feed's next page at its end, and stop after an error until Retry.

**Don't:** Grow a list by itself above a footer.
