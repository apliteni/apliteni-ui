// A chart measures its words here, so a name prints only where it fits. A
// browser measures a word; where no canvas can (server-rendered, or a test
// environment) a figure is taken as 0.62 of the text size, which is wider than
// any figure of the kit's face, so an estimate never prints over its neighbour.
// why: docs/components/tables-and-figures.md#chart
import { useEffect, useMemo, useState, type RefObject } from 'react';

/** The text size the plot's words are drawn at: --text-xs. A measure reads the
 *  frame's own size, and this figure stands in only where nothing can measure. */
const TEXT_SIZE = 12;

/**
 * How wide a word is drawn in the chart's font, so a value or a period label is
 * printed only where it fits. The width is rounded up unless the caller asks for
 * the exact one: a collision check reads the exact drawn span, while a fit or an
 * edge decision keeps the conservative figure.
 */
export function useTextWidth(host: RefObject<HTMLElement | null>) {
  const [face, setFace] = useState<{ regular: string; medium: string; semibold: string } | null>(null);
  // A web font that arrives after the first draw changes every width.
  const [loaded, setLoaded] = useState(0);
  useEffect(() => {
    const el = host.current;
    if (!el || typeof OffscreenCanvas === 'undefined') return;
    const style = getComputedStyle(el);
    // The group label is drawn at --weight-medium and the picked period at
    // --weight-semibold; both are wider than the body weight.
    // The plot's words take the frame's size, --text-xs, which a consumer may set
    // other than 12px; a width measured at 12px would wrap a 13px name too late.
    const size = parseFloat(style.fontSize) || TEXT_SIZE;
    const font = (weight: string) => `${weight} ${size}px ${style.fontFamily}`;
    setFace({
      regular: font(style.fontWeight),
      medium: font(style.getPropertyValue('--weight-medium').trim() || '500'),
      semibold: font(style.getPropertyValue('--weight-semibold').trim() || '600'),
    });
    let live = true;
    el.ownerDocument.fonts?.ready.then(() => { if (live) setLoaded((n) => n + 1); });
    return () => { live = false; };
  }, [host]);
  return useMemo(() => {
    void loaded;
    const ctx = face ? new OffscreenCanvas(1, 1).getContext('2d') : null;
    return (text: string, weight: 'regular' | 'medium' | 'semibold' = 'regular', exact = false) => {
      if (!ctx || !face) return text.length * TEXT_SIZE * 0.62;
      ctx.font = face[weight];
      const width = ctx.measureText(text).width;
      return exact ? width : Math.ceil(width);
    };
  }, [face, loaded]);
}
