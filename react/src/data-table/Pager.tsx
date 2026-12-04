import { useContext, type ReactNode, type RefObject } from 'react';
import { Pagination, PagerLook, type PaginationProps } from '../Pagination';
import type { useTablePaging } from './paging';
import type { usePagerStrip } from './frame';

export type TotalLabel = PaginationProps['totalLabel'];
type Paging = Pick<ReturnType<typeof useTablePaging<unknown>>, 'owned' | 'ordered' | 'page' | 'size' | 'goTo' | 'onSizeChange'>;

export function TablePager({ paging, strip: { holdPagerBox, strip }, total, hasMore, pageSizes, loading, pagerLabel, totalLabel, scrollOnPageChange = false, table }: {
  paging: Paging; strip: ReturnType<typeof usePagerStrip>;
  total: number | null | undefined; hasMore: boolean; pageSizes: readonly number[] | null; loading: boolean; pagerLabel?: string;
  totalLabel?: TotalLabel;
  // `true` scrolls back to the table itself.
  scrollOnPageChange?: boolean | RefObject<HTMLElement | null>; table: RefObject<HTMLElement | null>;
}) {
  return (
    <PagerBox strip={{ holdPagerBox, strip }} kit>
      <Pagination page={paging.page} pageSize={paging.size} total={paging.owned ? paging.ordered.length : total ?? null}
        hasMore={hasMore} pageSizes={pageSizes} loading={loading} totalLabel={totalLabel}
        scrollOnPageChange={scrollOnPageChange === true ? table : scrollOnPageChange}
        {...(pagerLabel === undefined ? {} : { label: pagerLabel })}
        onPageChange={paging.goTo}
        onPageSizeChange={paging.onSizeChange} />
    </PagerBox>
  );
}

/** The place under the rows where the kit's pager, or the caller's own part, stands. */
export function PagerBox({ strip: { holdPagerBox, strip }, kit = false, children }: { strip: ReturnType<typeof usePagerStrip>; kit?: boolean; children: ReactNode }) {
  // #904, round 2: with the look, the strip also ends where the frame's side band starts, so
  // the pager and the line above it end on one edge when the table is wider than the room.
  const look = useContext(PagerLook);
  if (children == null || typeof children === 'boolean') return null;
  return (
    // The strip that pages a table may not be wider than the rows it pages (#504).
    // The two are siblings, and no selector sizes one to the other, so the width is
    // measured: a cap rather than a width, so a pager wider than the table wraps
    // inside it and a table wider than the room still leaves the strip in the room.
    <div className={kit ? 'rx-table-pager' : 'rx-table-pager rx-table-pager--part'} ref={holdPagerBox}
      style={strip ? { maxWidth: strip.width, marginInlineStart: strip.inset || undefined, marginInlineEnd: (look && strip.inset) || undefined } : undefined}>
      {children}
    </div>
  );
}
