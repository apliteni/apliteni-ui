// #988: the hover highlight on every chart kind, series tone and bar variant. While
// a pointer, a tap or the keyboard makes a mark active, it takes its tone's hover
// step: a bar, a stacked part, a slice and a point of a line, an area or a spark.
// No mark takes a ring under the pointer. While keyboard focus is in the chart, the
// active bar, stacked part or slice also takes a ring of --strong. Every painted
// part keeps full strength, at rest and while a mark is active, so each tone keeps
// its 3:1. Chart.contrast.test.tsx measures the tones and the hover steps.
//
// Limits. JSDOM reads the cascade of src/styles/chart.css but paints nothing, so
// this reads each painted part's computed paint, ring and strength and not the
// colour a reader sees. A painted part is an SVG shape with a tone class.
// JSDOM matches :focus-visible on every focus, so the pointer
// half here holds no focus.
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Chart } from './Chart';
import { TONE_CYCLE } from './chart-looks';
import { KINDS, eur, frame, hover, painted, periods, plot, series, strength } from './test/chart-fixtures';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const sheet = read('../../src/styles/chart.css');

afterEach(() => { cleanup(); vi.restoreAllMocks(); document.head.replaceChildren(); });

/* JSDOM resolves a var() only when its value is set, so each tone, each hover step
   and the ring get a colour that nothing else takes. */
const RING = 'rgb(1, 2, 3)';
const TONES: readonly string[] = TONE_CYCLE;
const TONE = (i: number) => `rgb(10, 20, ${i})`;
const HOVER = (i: number) => `rgb(30, 40, ${i})`;
const PALETTE = `:root { --strong: ${RING}; ${TONES.map((t, i) => `--chart-${t}: ${TONE(i)}; --chart-${t}-hover: ${HOVER(i)};`).join(' ')} }`;
const ringed = (el: Element) => getComputedStyle(el).getPropertyValue('stroke') === RING;
const FILLED = /\bui-chart__(bar|segment)\b/;
/** The colour a part paints with: a bar, a part or a slice fills, a point's ring strokes. */
const paint = (el: Element) => getComputedStyle(el).getPropertyValue(FILLED.test(el.getAttribute('class')!) ? 'fill' : 'stroke');
const toneOf = (el: Element) => TONES.indexOf(/ui-chart__tone--([\w-]+)/.exec(el.getAttribute('class')!)![1]);
/** The parts that do not paint the hover step of their own tone, or the parts that do. */
const wrong = (els: Element[], hovered: boolean) => els
  .filter((el) => (paint(el) === HOVER(toneOf(el))) !== hovered).map((el) => `${paint(el)} ${el.outerHTML}`);

it.each(KINDS)('darkens the active mark by hover and by key, and rings it only under focus: %s', (_, chart) => {
  const style = document.createElement('style');
  style.textContent = `${PALETTE}\n${sheet}`;
  document.head.append(style);
  // The rows looks lay out against the plot's width, which JSDOM leaves at zero.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
  render(chart);
  const weak = () => painted().filter((el) => strength(el) !== 1).map((el) => el.outerHTML);
  /** The active parts, once the checks that they take the hover step and that nothing else changes pass. */
  const lit = (focus: boolean) => {
    const active = painted().filter((el) => el.classList.contains('is-active'));
    expect(active.length, 'the active mark has a painted part').toBeGreaterThan(0);
    expect(wrong(active, true), 'each active part takes the hover step of its own tone').toEqual([]);
    expect(wrong(painted().filter((el) => !el.classList.contains('is-active')), false),
      'and no other part does').toEqual([]);
    expect(active.filter((el) => FILLED.test(el.getAttribute('class')!) && ringed(el) !== focus).map((el) => el.outerHTML),
      focus ? 'under keyboard focus each active bar, stacked part and slice takes the ring' : 'a hover draws no ring').toEqual([]);
    expect(painted().filter((el) => !el.classList.contains('is-active') && ringed(el)).map((el) => el.outerHTML),
      'no other part takes the ring').toEqual([]);
    expect(weak(), 'every part keeps full strength while a mark is active').toEqual([]);
    if (plot().closest('.ui-chart--donut')) {
      expect(painted().at(-1)!.classList.contains('is-active'), 'the active slice draws last, so the slice '
        + 'after it does not cover its edge').toBe(true);
    }
    return active.map((el) => el.outerHTML).join();
  };
  expect(wrong(painted(), false), 'every part paints its own tone at rest').toEqual([]);
  expect(painted().filter(ringed).map((el) => el.outerHTML), 'no part has the ring at rest').toEqual([]);
  expect(weak(), 'every part is at full strength at rest').toEqual([]);
  const ids = [...plot().querySelectorAll('[data-mark]')].map((g) => g.getAttribute('data-mark')!);
  const seen = ids.map((id) => { hover(id); return lit(false); });
  expect(new Set(seen).size, 'each mark lights its own parts').toBe(ids.length);
  fireEvent.mouseLeave(plot());
  expect(wrong(painted(), false), 'every part paints its own tone once the pointer leaves').toEqual([]);
  act(() => frame().focus());
  lit(true);
  fireEvent.keyDown(frame(), { key: 'End' });
  lit(true);
});

it('sets no strength on a mark, and darkens it at once, with no transition', () => {
  const rules = [...sheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*)\{([^}]*)\}/g)];
  expect(rules.filter(([, head, body]) => /ui-chart__(bar|segment|area|line|isolated|dot)/.test(head)
    && /(^|[\s;-])opacity:|filter:/.test(body)).map(([head]) => head.trim()),
    'a mark draws at full strength in every state').toEqual([]);
  expect(rules.filter(([, head, body]) => /ui-chart__(bar|segment|area|line|dot)/.test(head)
    && /transition|animation/.test(body)), 'a hover changes the marks at once').toEqual([]);
});

/* #993: the point on the active value of a line series in bars, or of a spark, is a ring on a
   casing of the ground, and the plot cuts what reaches past its height. A line at the scale's
   floor or top is the case that reaches furthest. Limits: this reads the casing's attributes
   and its stroke in the cascade, not a painted box. stories/chart-target.test.js measures the
   spark stories in Chromium. The points of a line or an area look are not in this check. */
const reach: [string, React.ReactElement][] = [
  ['months: final bars [50, 50] and a line [100, 0]', <Chart title="K" periods={[{ label: 'Jan' }, { label: 'Feb' }]}
    series={[{ id: 'b', name: 'B', values: [50, 50], shape: 'bars' }, { id: 'l', name: 'L', values: [100, 0], shape: 'line' }]}
    format={eur} />],
  ['months: two bar series, a line and a not-final period', <Chart title="K" periods={periods} series={series} format={eur} />],
  ['spark: line', <Chart variant="spark" title="K" periods={periods} series={[{ ...series[0], shape: 'line' }]} format={eur} />],
];
it.each(reach)('keeps the point on the active value inside the plot: %s', (_, chart) => {
  const style = document.createElement('style');
  style.textContent = sheet;
  document.head.append(style);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
  const { container } = render(chart);
  const height = Number.parseFloat((container.querySelector('.ui-chart') as HTMLElement).style.getPropertyValue('--ui-chart-h'));
  let measured = 0;
  const cut = [...plot().querySelectorAll('[data-mark]')].flatMap((g) => {
    const id = g.getAttribute('data-mark')!;
    hover(id);
    const casing = plot().querySelector('.ui-chart__dot.is-active')?.previousElementSibling;
    if (!casing) return plot().querySelector('.ui-chart__bar.is-active') ? [] : [`${id}: no point`];
    measured += 1;
    const [cy, r] = ['cy', 'r'].map((a) => Number(casing.getAttribute(a)));
    const edge = r + Number.parseFloat(getComputedStyle(casing).getPropertyValue('stroke-width')) / 2;
    return cy - edge < 0 || cy + edge > height ? [`${id}: ${cy - edge} to ${cy + edge} in ${height}px`] : [];
  });
  expect(measured, 'each value of the line is measured').toBeGreaterThanOrEqual(2);
  expect(cut, 'the plot cuts no active point').toEqual([]);
});

it('can keep a wide line plot inside its scroller with three named totals outside', () => {
  let scrollWidth = 600;
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(() => scrollWidth);
  const compared = [
    { id: 'net', name: 'Net change €20', values: [10, 20], tone: 'accent' as const },
    { id: 'in', name: 'Money in €50', values: [30, 50], tone: 'accent-soft' as const },
    { id: 'out', name: 'Money out −€30', values: [-20, -30], tone: 'neutral' as const },
  ];
  const view = (values: typeof compared) => <Chart variant="line" title="Cash by week" periods={periods.slice(0, 2)}
    series={values} format={eur} table={false} legend widePlot />;
  const { container, rerender } = render(view(compared));
  const chart = container.querySelector('.ui-chart--wide-plot');
  expect(chart?.querySelector('.ui-chart__scroll > .ui-chart__plot')).toBeInTheDocument();
  expect(chart?.querySelectorAll('line.ui-chart__line')).toHaveLength(3);
  const keys = screen.getByRole('list');
  expect(keys.closest('.ui-chart__scroll')).toBeNull();
  expect(within(keys).getAllByRole('listitem').map((item) => item.textContent)).toEqual(compared.map(({ name }) => name));
  expect(chart?.querySelector('.ui-chart__scroll')).toHaveAttribute('tabindex', '-1');

  scrollWidth = 630;
  rerender(view(compared.slice(0, 2)));
  expect(screen.getByRole('region', { name: /Cash by week. Scroll/ })).toHaveAttribute('tabindex', '0');

  scrollWidth = 600;
  rerender(view(compared));
  expect(chart?.querySelector('.ui-chart__scroll')).toHaveAttribute('tabindex', '-1');
});
