// The chart tests' shared data and queries: fabricated months, series and slices,
// one chart of every kind, and the plot, the frame, the painted parts and a hover
// on one mark.
import { fireEvent, screen } from '@testing-library/react';
import { Chart, type ChartLookSeries, type ChartPeriod, type ChartSeries, type ChartTone } from '../Chart';
import { TONE_CYCLE, type ChartSlice } from '../chart-looks';

export const MONTHS = ['Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026'];
export const INCOME = [1200, 1500, 1400, 900];
export const SPEND = [800, 900, 850, 500];
export const NET = INCOME.map((v, i) => v - SPEND[i]);

export const periods: ChartPeriod[] = MONTHS.map((label, i) => (i === 3
  ? { label, estimated: true, note: 'April is still running' }
  : { label }));
export const series: ChartSeries[] = [
  { id: 'income', name: 'Income', values: INCOME, shape: 'bars', tone: 'good' },
  { id: 'spend', name: 'Spend', values: SPEND, shape: 'bars-below', tone: 'bad' },
  { id: 'net', name: 'Net', values: NET, shape: 'line' },
];
export const eur = (n: number) => `${n < 0 ? '−' : ''}€${Math.abs(n).toLocaleString('en-US')}`;

/* Spend split two ways, for the line, area, stacked and donut looks. */
export const costs: ChartLookSeries[] = [
  { id: 'payroll', name: 'Payroll', values: [600, 600, 650, 400], tone: 'accent' },
  { id: 'hosting', name: 'Hosting', values: [200, 300, 200, 100], tone: 'info' },
];
export const slices: ChartSlice[] = [
  { id: 'payroll', name: 'Payroll', value: 600, tone: 'accent' },
  { id: 'hosting', name: 'Hosting', value: 200, tone: 'info' },
];
export const LOOKS = [
  ['line', 'thin'], ['line', 'points'], ['line', 'labels'], ['line', 'inline'],
  ['area', 'flat'], ['area', 'curves'], ['area', 'stacked'], ['area', 'share'],
  ['stacked', 'columns'], ['stacked', 'share'], ['stacked', 'rows'],
  ['donut', 'thin'], ['donut', 'table'], ['donut', 'labels'],
] as const;

export const frame = () => screen.getByRole('group', { name: /Arrow keys/ });
export const plot = () => screen.getByRole('img');
export const markEl = (id: string) => plot().querySelector(`[data-mark="${id}"] .ui-chart__hit`) as Element;
/** A pointer resting on one mark: the event is fired on the mark and bubbles. */
export const hover = (id: string) => fireEvent.mouseMove(markEl(id));

const signed = (tone: ChartTone) => [{ id: 'net', name: 'Net', values: [480, -64, 390, -71], tone }];
/** One chart of every kind, series tone and bar variant. why: #988 */
export const KINDS: [string, React.ReactElement][] = [
  ['months: two bar series, a line and a not-final period', <Chart title="K" periods={periods} series={series} format={eur} />],
  ...TONE_CYCLE.flatMap((tone) => (['columns', 'rows'] as const).map((look): [string, React.ReactElement] => [
    `months ${look}: one signed ${tone} series`, <Chart title="K" look={look} periods={periods} series={signed(tone)} format={eur} />])),
  ['bridge', <Chart variant="bridge" title="K" steps={[{ label: 'Open', value: 900 }, { label: 'Refunds', value: -150 },
    { label: 'Close', kind: 'total' }]} format={eur} />],
  ...(['bars', 'line'] as const).map((shape): [string, React.ReactElement] => [`spark: ${shape}`,
    <Chart variant="spark" title="K" periods={periods} series={[{ ...series[0], shape }]} format={eur} />]),
  ...LOOKS.map(([variant, look]): [string, React.ReactElement] => [`${variant} ${look}`, variant === 'donut'
    ? <Chart variant="donut" look={look as 'thin'} title="K" slices={slices} format={eur} />
    : <Chart variant={variant} look={look as 'thin'} title="K" periods={periods} series={costs} format={eur} />]),
];

/** Every painted part of the plot: an SVG shape with a tone class. */
export const painted = () => [...plot().querySelectorAll('[class*="ui-chart__tone--"]:not(linearGradient)')];
/** The strength a part is painted at: its opacity times the opacity of its fill or its stroke. */
export const strength = (el: Element) => {
  const style = getComputedStyle(el);
  const at = (name: string) => Number(style.getPropertyValue(name) || 1);
  return at('opacity') * Math.min(at('fill-opacity'), at('stroke-opacity'));
};
