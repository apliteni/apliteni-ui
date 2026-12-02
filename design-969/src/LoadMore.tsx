import { useEffect, useRef } from 'react';
import { Button } from '../../react/src/primitives/Button';
import { Callout } from '../../react/src/primitives/Callout';

// Design draft for #969: the one part that both patterns share. "Load more" is this part
// with `auto` off. The infinite list is the same part with `auto` on: the button loads the
// next page when it comes into view, and it stays the keyboard path.

export type LoadMoreProps = {
  /** Rows on screen now. The part shows this count, as "75 requests". */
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
  /** Infinite list: load when the part comes into view. An error stops it until Retry. */
  auto?: boolean;
  /** The words at the end of the list. */
  endLabel?: string;
  /** Layout of the prototype variants. Not a prop of the proposed component. */
  layout?: 'row' | 'centre' | 'head';
};

const fmt = (n: number) => n.toLocaleString('en-US');

export function LoadMore({
  shown, noun = ['row', 'rows'], hasMore, loading = false, error = null, onLoad, auto = false, endLabel, layout = 'row',
}: LoadMoreProps) {
  const root = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLParagraphElement>(null);
  const retry = useRef<HTMLButtonElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const hadFocus = useRef(false);
  const count = `${fmt(shown)} ${shown === 1 ? noun[0] : noun[1]}`;

  // The infinite list. A new observer after each page, so a short page that leaves the
  // part in view loads the next one too. No observer while a page is in flight, after an
  // error or at the end.
  useEffect(() => {
    if (!auto || loading || error || !hasMore || !root.current) return undefined;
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

  if (!hasMore && shown === 0) return null;
  const keep = {
    onFocus: () => { hadFocus.current = true; },
    onBlur: (e: { relatedTarget: unknown }) => { if (e.relatedTarget) hadFocus.current = false; },
  };
  let action;
  if (!hasMore) action = <p ref={end} className="ui-pager__status proto-more__end" tabIndex={-1} {...keep}>{endLabel ?? `No more ${noun[1]}`}</p>;
  else if (error) action = <div className="proto-more__error"><Callout variant="danger" actions={<Button ref={retry} size="sm" onClick={onLoad} {...keep}>Retry</Button>}>{error}</Callout></div>;
  else action = <Button ref={more} size={layout === 'head' ? 'md' : 'sm'} block={layout === 'head'} busy={loading} completionMessage="" onClick={onLoad} {...keep}>Load more</Button>;
  return (
    <div ref={root} className={`ui-pager ui-pager--steps ui-pager--more proto-more proto-more--${layout}`}>
      {layout === 'head' ? null : <p className="ui-pager__status" aria-live="polite" aria-atomic="true">{count}</p>}
      {action}
    </div>
  );
}
