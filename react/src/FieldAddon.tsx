import { useLayoutEffect, useRef, type CSSProperties } from 'react';

const SIDES = [['before', 'ui-input-addon__before'], ['after', 'ui-input-addon__after']] as const;

/**
 * The room of a short text inside a field, before or after the value. The first paint
 * reserves 1ch for each character. Then the drawn width replaces it, also when a font
 * loads or a touch screen sets 16px text. why: docs/components/forms.md#fields
 */
export function useAddonRoom(before?: string, after?: string) {
  const group = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = group.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      for (const [side, name] of SIDES) {
        const text = node.querySelector(`:scope > .${name}`);
        if (text) node.style.setProperty(`--ui-addon-${side}`, `${text.getBoundingClientRect().width}px`);
      }
    });
    node.querySelectorAll(':scope > .ui-input-addon__before, :scope > .ui-input-addon__after').forEach(text => observer.observe(text));
    return () => observer.disconnect();
  }, [before, after]);
  const style = { '--ui-addon-before': before && `${before.length}ch`, '--ui-addon-after': after && `${after.length}ch` } as CSSProperties;
  return { group, style };
}
