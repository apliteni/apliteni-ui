// The readout's place inside a chart card. These two cases measure the vertical
// room against the card's content box instead of the view, and open a bar that
// hangs under zero below its foot, clear of the standing bars. JSDOM has no
// layout, so the viewport and the boxes are given, the way Chart.test.tsx gives
// them.
// why: guidelines/charts.md#prefer-above-the-mark
import { afterEach, expect, it, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { Chart } from './Chart';
import { Card } from './primitives/Card';
import { stubPopover } from './test/popover';
import { eur, hover, periods, series } from './test/chart-fixtures';

afterEach(cleanup);

const box = (top: number, bottom: number, left: number, right: number) =>
  ({ top, bottom, left, right, width: right - left, height: bottom - top }) as DOMRect;

/** Opens the readout over one mark in a chart inside a card, with the viewport
 *  and the boxes given, and reports whether the readout opened below the mark.
 *  The popover stub is restored after the readout is read. */
const opensBelow = (anchorId: string, anchorBox: DOMRect) => {
  const layer = stubPopover();
  try {
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1280, configurable: true });
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 800, configurable: true });
    const { container } = render(
      <Card title="Income and spend">
        <Chart title="Income and spend by month" periods={periods} series={series} format={eur} />
      </Card>,
    );
    const card = container.querySelector<HTMLElement>('.ui-card')!;
    const tip = container.querySelector<HTMLElement>('.ui-tip')!;
    const anchor = container.querySelector(`[data-anchor="${anchorId}"]`)!;
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(box(200, 800, 16, 304));
    vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(anchorBox);
    vi.spyOn(tip, 'offsetHeight', 'get').mockReturnValue(60);
    vi.spyOn(tip, 'offsetWidth', 'get').mockReturnValue(120);

    hover(anchorId);
    return tip.classList.contains('is-below');
  } finally {
    layer.restore();
  }
};

it('flips the readout below a mark near the card\'s top edge, not only the view\'s', () => {
  // The card's content box begins 200px down the view, so the view has room
  // above, but a mark 20px under that top edge has no room for the readout
  // inside the card. The card's top edge is the ceiling, so the readout flips
  // below instead of covering the card's title.
  expect(opensBelow('income-0', box(220, 240, 100, 132)),
    'the card\'s top edge flips the readout below').toBe(true);
});

it('opens a bar that hangs under zero below its foot, clear of the standing bars', () => {
  // A bar below the zero line opens its readout under its foot, in the negative
  // room, so the readout never covers a bar standing on zero. The view has room
  // above, but above the zero line is where the standing bars live.
  expect(opensBelow('spend-0', box(600, 690, 60, 76)),
    'a bar under zero opens its readout below, not over the standing bars').toBe(true);
});
