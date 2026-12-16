import { useEffect, useLayoutEffect, useRef } from 'react';
import { Button } from './primitives/Button';
import { Callout } from './primitives/Callout';

// The part under a list that adds the next page under the rows (#969). With `auto` the same
// part also loads by itself when it comes near the view, for a feed with nothing under it.
// Its button stays the keyboard path. Give it to DataTable as `pager={<LoadMore … />}`.
// why: docs/components/tables-and-figures.md#load-more

export type LoadMoreProps = {
  /** Rows on screen now. Only a screen reader hears the count, as "75 requests". */
  shown: number;
  /** The noun for one and for many, as `['request', 'requests']`. */
  noun?: readonly [one: string, many: string];
  /** Whether the source has a page after the rows on screen. */
  hasMore: boolean;
  /** A page is in flight. */
  loading?: boolean;
  /** The last load failed. The words say what did not load. */
  error?: string | null;
  /** Load the next page. Also the retry after an error. */
  onLoad: () => void;
  /** Load the next page when the part comes within 200px of the view. An error stops it until Retry. */
  auto?: boolean;
  focusAfterAction?: boolean;
};

export function LoadMore({ shown, noun = ['row', 'rows'], hasMore, loading = false, error = null, onLoad, auto = false, focusAfterAction = false }: LoadMoreProps) {
  const root = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLParagraphElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const hadFocus = useRef(false);

  // A new observer after each page, so a short page that leaves the part in view loads the
  // next one too. No observer while a page is in flight, after an error or at the end.
  useEffect(() => {
    if (!auto || loading || error || !hasMore || !root.current || typeof IntersectionObserver === 'undefined') return undefined;
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) onLoad();
    }, { rootMargin: '0px 0px 200px 0px' });
    seen.observe(root.current);
    return () => seen.disconnect();
  }, [auto, loading, error, hasMore, shown, onLoad]);

  // Load more, Retry and the end line take turns in one place. When the part that had the
  // focus goes, the part that takes its place takes the focus, so it does not fall to the
  // page body. A blur from a removal has no next target, so it keeps the mark.
  useEffect(() => {
    if (!hadFocus.current || document.activeElement !== document.body) return;
    (retry.current ?? more.current ?? end.current)?.focus();
  });

  // A load that ends brings rows, an error or the end. What it brings fades in, so nothing fades
  // on first render. Its rows go above the part, where the part stood. If the focus was in the
  // part, it goes to the first new row without a scroll, so the reader keeps the place and reads
  // on from there. The focus does not follow the part down. The rows are the table's, the
  // sibling before the part's box.
  const last = useRef({ shown, loading });
  useLayoutEffect(() => {
    const was = last.current;
    last.current = { shown, loading };
    if (!was.loading || loading || !root.current) return;
    const list = root.current.parentElement?.previousElementSibling;
    const rows = [...(list?.querySelectorAll<HTMLElement>('tbody > tr') ?? [])].slice(was.shown, shown);
    for (const row of rows) row.dataset.arrived = '';
    if (error || !hasMore) (root.current.lastElementChild as HTMLElement).dataset.arrived = '';
    const focused = document.activeElement;
    const inside = root.current.contains(focused);
    const lost = hadFocus.current && focused === document.body;
    if (!rows[0] || !(inside || lost)) return;
    if (inside && !focusAfterAction) return;
    hadFocus.current = false;
    rows[0].tabIndex = -1;
    rows[0].focus({ preventScroll: true });
  }, [shown, loading, error, hasMore, focusAfterAction]);

  if (!hasMore && shown === 0) return null;
  const keep = {
    onFocus: () => { hadFocus.current = true; },
    onBlur: (e: { relatedTarget: unknown }) => { if (e.relatedTarget) hadFocus.current = false; },
  };
  let action;
  // At the end, a thin line closes the list. Only a screen reader hears its words.
  if (!hasMore) action = <p ref={end} className="ui-pager__end" tabIndex={-1} {...keep}><span className="ui-sr">No more {noun[1]}</span></p>;
  else if (error) action = <Callout variant="danger" actions={<Button ref={retry} size="sm" onClick={onLoad} {...keep}>Retry</Button>}>{error}</Callout>;
  // While a page loads by itself, the button shows only the busy dots, with no box.
  else action = <Button ref={more} size="sm" variant={auto && loading ? 'ghost' : 'secondary'} busy={loading} completionMessage="" onClick={onLoad} {...keep}>Load more</Button>;
  return (
    <div ref={root} className="ui-pager ui-pager--steps ui-pager--more" aria-busy={loading || undefined}>
      <p className="ui-sr" aria-live="polite" aria-atomic="true">{shown.toLocaleString('en-US')} {shown === 1 ? noun[0] : noun[1]}</p>
      {action}
    </div>
  );
}
