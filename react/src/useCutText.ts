import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

export function useCutText<T extends HTMLElement>(text: string, panel: RefObject<HTMLElement | null>, mounted = true) {
  const ref = useRef<T>(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const read = () => {
      const now = el.scrollWidth > el.clientWidth;
      // Why: React replaces the element when its readout goes, and a removed element drops the focus to the page.
      if (!now && el === el.ownerDocument.activeElement) panel.current?.focus();
      setCut(now);
    };
    const observer = new ResizeObserver(read);
    observer.observe(el);
    read();
    return () => observer.disconnect();
  }, [mounted, text, cut]);
  return { ref, cut };
}
