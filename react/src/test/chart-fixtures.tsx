// The chart tests' shared data and queries: fabricated months, series and slices,
// and the plot, the frame and a hover on one mark.
import { fireEvent, screen } from '@testing-library/react';
import type { ChartLookSeries, ChartPeriod, ChartSeries } from '../Chart';
import type { ChartSlice } from '../chart-looks';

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
  ['line', 'thin'], ['line', 'points'], ['line', 'labels'],
  ['area', 'flat'], ['area', 'curves'], ['area', 'stacked'], ['area', 'share'],
  ['stacked', 'columns'], ['stacked', 'share'], ['stacked', 'rows'],
  ['donut', 'thin'], ['donut', 'table'], ['donut', 'labels'],
] as const;

export const frame = () => screen.getByRole('group', { name: /Arrow keys/ });
export const plot = () => screen.getByRole('img');
export const markEl = (id: string) => plot().querySelector(`[data-mark="${id}"] .ui-chart__hit`) as Element;
/** A pointer resting on one mark: the event is fired on the mark and bubbles. */
export const hover = (id: string) => fireEvent.mouseMove(markEl(id));
