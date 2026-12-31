import { useState, type RefObject } from 'react';
import { useIsoLayoutEffect } from './dialog';

const scroller = (panel: HTMLElement | null) => panel?.querySelector<HTMLElement>(':scope > .ui-dropdown__list') ?? panel;

export function useListTabIndex(open: boolean, select: boolean, search: unknown,
  panel: RefObject<HTMLDivElement | null>, trigger: RefObject<HTMLButtonElement | null>, count: number) {
  const enabled = open && select && !search;
  const [scrollable, setScrollable] = useState(false);
  useIsoLayoutEffect(() => {
    const list = scroller(panel.current);
    if (!enabled || !list) { setScrollable(false); return; }
    const measure = () => setScrollable(list.scrollHeight > list.clientHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [enabled, panel, count]);
  useIsoLayoutEffect(() => {
    if (enabled && scrollable && trigger.current === panel.current?.ownerDocument.activeElement) {
      scroller(panel.current)?.focus({ preventScroll: true });
    }
  }, [enabled, scrollable, panel, trigger]);
  return enabled && scrollable ? 0 : undefined;
}
