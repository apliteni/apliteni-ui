// The readout's place inside a chart. The readout is the kit's tooltip. This
// module owns the geometry that opens it over a mark. That geometry is the
// anchor's screen box, the card's content box, and the flip above or below the
// mark. Chart.tsx holds the markup, the keyboard and the paint.
// why: docs/components/tables-and-figures.md#chart

/** The anchor's box on the screen. The anchor is a rect over the mark: from the
 *  mark's top, as tall as a bar, and zero tall for a point. WebKit collapses a
 *  zero-area SVG rect's bounding box to nothing at the svg's origin, which would
 *  pin the readout to the plot's top left. Its screen place is read from its own
 *  `x`/`y`/`width`/`height` through the svg's screen box instead, which every
 *  engine reports. why: #863 */
export function anchorScreenBox(mark: Element): { left: number; top: number; width: number; height: number } {
  const x = Number(mark.getAttribute('x')) || 0;
  const y = Number(mark.getAttribute('y')) || 0;
  const w = Number(mark.getAttribute('width')) || 0;
  const h = Number(mark.getAttribute('height')) || 0;
  const svg = mark.closest('svg');
  const [vbX = 0, vbY = 0, vbW = 0, vbH = 0] = (svg?.getAttribute('viewBox')?.split(/\s+/) ?? []).map(Number);
  const rect = svg?.getBoundingClientRect();
  if (rect && vbW > 0 && vbH > 0 && rect.width > 0 && rect.height > 0) {
    return {
      left: rect.left + (x - vbX) * (rect.width / vbW),
      top: rect.top + (y - vbY) * (rect.height / vbH),
      width: w * (rect.width / vbW),
      height: h * (rect.height / vbH),
    };
  }
  const fallback = mark.getBoundingClientRect();
  return { left: fallback.left, top: fallback.top, width: fallback.width, height: fallback.height };
}

export function placeChartTip(mark: Element, tip: HTMLElement) {
  const rect = anchorScreenBox(mark);
  const view = tip.ownerDocument.documentElement;
  const gap = parseFloat(getComputedStyle(tip).getPropertyValue('--ui-tip-gap')) || 8;
  // The readout floats over the page, so the view is its outer bound and the
  // card it opens in its inner one. It is bound by both at once: the view keeps
  // it on-screen when the card is scrolled out, and the card keeps it inside
  // the card's content box, inset by the card's padding. The box is their
  // intersection, and it is also the readout's width, so long text wraps to fit
  // a narrow card. A chart outside a card keeps only the view.
  // why: guidelines/charts.md#prefer-above-the-mark
  const card = mark.closest('.ui-card');
  const box = card ? cardContentBox(card, view)
    : { left: 0, right: view.clientWidth, top: 0, bottom: view.clientHeight };
  tip.style.maxWidth = `min(var(--prose-caption), ${box.right - box.left}px)`;
  // Room is measured inside the card's content box, not the view: a mark near
  // the card's top edge flips its readout below even where the view has room,
  // so the readout stays inside the card instead of covering the card's title.
  const above = rect.top - box.top;
  const below = box.bottom - (rect.top + rect.height);
  // A bar that hangs under zero opens its readout below its foot, in the
  // negative room, so the readout never covers a bar standing on zero.
  // why: guidelines/charts.md#prefer-above-the-mark
  const under = mark.getAttribute('data-under') !== null;
  // The cap wraps long text before either dimension is measured: a wrapped
  // readout is taller than its unwrapped self, and placing it with the pre-wrap
  // height would clip it above the card.
  const isBelow = under || (above < tip.offsetHeight + gap && below > above);
  tip.classList.toggle('is-below', isBelow);
  const ideal = rect.left + rect.width / 2 - tip.offsetWidth / 2;
  const left = Math.max(box.left, Math.min(ideal, box.right - tip.offsetWidth));
  // A readout below its mark opens under the mark's bottom, clear of the bar it
  // describes. Where the card is too short for that, it moves up no further
  // than it must to stay in the card, and never above the mark's top.
  const y = isBelow
    ? Math.max(rect.top, Math.min(rect.top + rect.height, box.bottom - gap - tip.offsetHeight))
    : rect.top;
  tip.style.setProperty('--ui-tip-x', `${rect.left + rect.width / 2}px`);
  tip.style.setProperty('--ui-tip-y', `${y}px`);
  tip.style.setProperty('--ui-tip-shift', `${left - ideal}px`);
}

/** A card's content box in view coordinates — its border box inset by its own
 *  border and padding — intersected with the viewport, so a card scrolled out
 *  of the view cannot push the readout off-screen. */
function cardContentBox(card: Element, view: HTMLElement) {
  const rect = card.getBoundingClientRect();
  const style = getComputedStyle(card);
  const top = rect.top + (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.paddingTop) || 0);
  const bottom = rect.bottom - (parseFloat(style.borderBottomWidth) || 0) - (parseFloat(style.paddingBottom) || 0);
  const left = rect.left + (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.paddingLeft) || 0);
  const right = rect.right - (parseFloat(style.borderRightWidth) || 0) - (parseFloat(style.paddingRight) || 0);
  return {
    left: Math.max(0, left), right: Math.min(view.clientWidth, right),
    top: Math.max(0, top), bottom: Math.min(view.clientHeight, bottom),
  };
}
