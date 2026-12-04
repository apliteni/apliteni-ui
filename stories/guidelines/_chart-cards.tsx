// The chart cards that two guideline pages draw: Dashboards and reports shows a card's
// optional parts and each chart kind, and Charts gives each part its rule. One module,
// so the two pages cannot draw the same card two ways.
import { useId, useState, type ReactNode } from 'react';
import { segmentedNextIndex } from '@apliteni/apliteni-ui';
import { noop } from '../_guideline';
import { Card } from '../../react/src/primitives/Card';
import { StatBand } from '../../react/src/primitives/StatBand';
import { Dropdown } from '../../react/src/Dropdown';
import { Chart, type ChartLookSeries, type ChartRange, type ChartTrend } from '../../react/src/Chart';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
export const NET_BY_MONTH = [412, 455, 430, 498, 520, 505];
// The kit's months chart draws the bar and its month under it, so the pages keep
// one bar style across the switch and the label specimens.
export const netK = (n: number) => `${n}k €`;
export const kEur = (n: number) => `${n.toFixed(1)}k €`;
// The chart's title is never drawn, so each specimen names itself distinctly for
// a reader listing the landmarks, without changing what the page shows. The
// months, their net and the span are the caller's, so the chart-table-switch Do
// can name the first four months and keep every bar labelled on the narrowest phone.
export const periodsOf = (months: string[], year = 2026) => months.map(month => ({ label: `${month} ${year}`, short: month }));
export const PERIODS = periodsOf(MONTHS);

export const MonthChart = ({ months = MONTHS, net = NET_BY_MONTH, span = 'first half of the year', chartLabel }:
  { months?: string[]; net?: number[]; span?: string; chartLabel?: string }) => <Chart variant="bars"
  title={`Net settled by month, ${span}${chartLabel ? `, ${chartLabel}` : ''}`}
  periods={periodsOf(months)} series={[{ id: 'net', name: 'Net settled', values: net, tone: 'accent' }]}
  format={netK} table={false} />;
export const MonthTable = ({ months = MONTHS, net = NET_BY_MONTH }: { months?: string[]; net?: number[] }) => (
  // No filter bar: the chart's Table view holds only the chart's own points. why: guidelines/dense-tables.md#give-a-long-table-its-filter-bar
  <table className="ui-table ui-table--dense">
    <thead><tr><th>Month</th><th className="ui-table__num">Net settled (k €)</th></tr></thead>
    <tbody>{months.map((month, i) => <tr key={month}><td>{month}</td><td className="ui-table__num ui-table__num--strong">{net[i]}</td></tr>)}</tbody>
  </table>
);

// One block, one view at a time: the switch shares the title's row and opens on Chart.
// Small underline tabs, not pills — the neutral form is the default, the way the Chart
// component's own switch draws: a view switch keeps off the page's accent.
// Table replaces the chart, so each view is a panel: the kit's underline strip with
// tab roles, because the kit's Tabs cannot sit in a block's title row.
// The wrapper keeps the row's baseline, which the strip's own stretch would drop.
// The table's panel is the kit's scroll box, which keeps the dense table's bleed to the card edge.
const VIEWS = [{ label: 'Chart', value: 'chart', box: 'ui-tabs__panel' },
  { label: 'Table', value: 'table', box: 'ui-table-scroll ui-tabs__panel' }];
export const MonthBlock = ({ view: initial, chartLabel, months, net, span }:
  { view: string; chartLabel?: string; months?: string[]; net?: number[]; span?: string }) => {
  const [view, setView] = useState(initial);
  const id = useId();
  // The panel closes over this block's chart label, so each specimen names itself.
  const panels = [<MonthChart chartLabel={chartLabel} months={months} net={net} span={span} />,
    <MonthTable months={months} net={net} />];
  return <Card><div className="gd-block-head">
    <h3 className="ui-card__title">Net settled by month</h3>
    <div><div className="ui-seg ui-seg--sm ui-seg--underline" role="tablist" aria-label="Net settled by month view">
      {VIEWS.map((option, i) => <button key={option.value} type="button" role="tab" id={`${id}-tab-${i}`} aria-controls={`${id}-panel-${i}`}
        className={option.value === view ? 'is-active' : undefined} aria-selected={option.value === view} tabIndex={option.value === view ? 0 : -1}
        onClick={() => setView(option.value)} onKeyDown={e => {
          const next = segmentedNextIndex(e.key, i, VIEWS.length);
          if (next == null) return;
          e.preventDefault();
          (e.currentTarget.parentElement!.children[next] as HTMLButtonElement).focus(); setView(VIEWS[next].value);
        }}>{option.label}</button>)}
    </div></div>
  </div>{VIEWS.map((option, i) => <div key={option.value} className={option.box} role="tabpanel" id={`${id}-panel-${i}`}
    aria-labelledby={`${id}-tab-${i}`} tabIndex={0} hidden={option.value !== view}>{option.value === view ? panels[i] : null}</div>)}</Card>;
};

// The kit's line chart. `legend` draws the key that names the lines. The labels
// look adds each line's last value at its end, and the thin look writes no value.
export const LineCard = ({ title, series, look = 'labels', legend = false, span = 'first half of 2026', periods = PERIODS, chartLabel }:
  { title: string; series: ChartLookSeries[]; look?: 'thin' | 'labels'; legend?: boolean; span?: string; periods?: typeof PERIODS; chartLabel?: string }) =>
  <Card title={title}>
    <Chart variant="line" look={look} legend={legend}
      title={`${title}, ${span}, thousands of euros${chartLabel ? `, ${chartLabel}` : ''}`}
      periods={periods} series={series} format={kEur} />
  </Card>;

// The balance card of #870: a figure, its period menu, the change and one line
// with its latest value. Each range has its own figure and plot. The period menu,
// the switch and the chart are optional, so the table-alone card draws the same
// figure as a stat. On Charts the switch rule draws Savings and the range rule
// Balance, so no two rules show the same chart. why: #877, owner round r12 d2
type LineRange = { label: string; days: string[]; values: number[]; trend: string };
export type LineData = { name: string; ranges: Record<string, LineRange> };
export const BALANCE: LineData = { name: 'Balance', ranges: {
  30: { label: 'Last 30 days', days: ['1 Nov', '6 Nov', '12 Nov', '18 Nov', '24 Nov', '30 Nov'],
    values: [18000, 21500, 19700, 23800, 22100, 25000], trend: '+38.9%' },
  90: { label: 'Last 90 days', days: ['1 Sep', '16 Sep', '1 Oct', '16 Oct', '1 Nov', '30 Nov'],
    values: [14200, 15900, 16800, 18000, 19700, 25000], trend: '+76.1%' },
  year: { label: 'This year', days: ['1 Jan', '1 Mar', '1 May', '1 Jul', '1 Sep', '30 Nov'],
    values: [9800, 11400, 12900, 13600, 15900, 25000], trend: '+155.1%' },
} };
export const SAVINGS: LineData = { name: 'Savings', ranges: {
  30: { label: 'Last 30 days', days: ['1 Nov', '6 Nov', '12 Nov', '18 Nov', '24 Nov', '30 Nov'],
    values: [6200, 6900, 6600, 7400, 7900, 8400], trend: '+35.5%' },
  90: { label: 'Last 90 days', days: ['1 Sep', '16 Sep', '1 Oct', '16 Oct', '1 Nov', '30 Nov'],
    values: [5100, 5600, 6000, 6600, 7300, 8400], trend: '+64.7%' },
  year: { label: 'This year', days: ['1 Jan', '1 Mar', '1 May', '1 Jul', '1 Sep', '30 Nov'],
    values: [3200, 4100, 4800, 5600, 6900, 8400], trend: '+162.5%' },
} };
const rangesOf = (data: LineData) => Object.entries(data.ranges).map(([value, { label }]) => ({ value, label }));
const euro = (n: number) => `${n.toLocaleString('en-US')} €`;
const eurK = (n: number) => `${n / 1000}k €`;
const lineTrend = (r: LineRange) => ({ value: r.trend, basis: `Compared with the opening balance of ${euro(r.values[0])}` });
// `menu={false}` leaves the period menu out, for a card under the page's period
// control, which then sets `range`.
export const BalanceCard = ({ data = BALANCE, table = true, menu = true, range: initial = '30', chartLabel }:
  { data?: LineData; table?: boolean; menu?: boolean; range?: string; chartLabel: string }) => {
  const [range, setRange] = useState(initial);
  const shown = data.ranges[range];
  return <Card title={data.name} level={3}>
    <Chart variant="line" look="labels" title={`${data.name}, ${chartLabel}`} grouping="Day" figure={euro(shown.values[shown.values.length - 1])}
      trend={lineTrend(shown)} {...menu ? { ranges: rangesOf(data), range, onRangeChange: setRange } : {}}
      periods={shown.days.map(day => ({ label: `${day} 2026`, short: day }))}
      series={[{ id: data.name.toLowerCase(), name: data.name, tone: 'accent', values: shown.values }]}
      format={euro} formatAxis={eurK} table={table} />
  </Card>;
};
// No chart, so no switch: the period menu, the figure as a stat, then its rows.
export const BalanceTableCard = ({ data = BALANCE }: { data?: LineData }) => {
  const [range, setRange] = useState('30');
  const shown = data.ranges[range];
  const trend = lineTrend(shown);
  const basisId = useId();
  return <Card><div className="gd-stage">
    <div className="ui-chart__range"><Dropdown variant="select" triggerClass="ui-dropdown__trigger--text" ariaLabel={`${data.name}, table alone, range`}
      align="start" value={shown.label} selectedValue={range} items={rangesOf(data)}
      onSelect={value => setRange(String(value))} /></div>
    {/* The tooltip shows the basis, and the hidden line reads it with the change. */}
    <p className="ui-sr" id={basisId}>{trend.basis}</p>
    <StatBand variant="open" basisId={basisId} stats={[{ label: data.name, value: euro(shown.values[shown.values.length - 1]), delta: { value: trend.value, tooltip: trend.basis } }]} />
    {/* No filter bar: the table holds only the card's own six points. why: guidelines/dense-tables.md#give-a-long-table-its-filter-bar */}
    <div className="ui-table-scroll gd-fit" role="region" aria-label={`${data.name}, table alone`} tabIndex={0}>
      <table className="ui-table ui-table--dense">
        <thead><tr><th>Day</th><th className="ui-table__num">{data.name}</th></tr></thead>
        <tbody>{shown.days.map((day, i) => <tr key={day}><td>{day}</td><td className="ui-table__num">{euro(shown.values[i])}</td></tr>)}</tbody>
      </table>
    </div>
  </div></Card>;
};

// A card of any chart kind with every part the kind takes: its figure, a period
// menu of two half years, the change against the half before, and the Chart and
// Table switch that the kit's Chart draws. `totals` are the figures of the two
// halves and of the half before them, so each change is worked out, not typed.
export const HALVES = ['First half of 2026', 'Second half of 2025', 'First half of 2025'];
export type KindHead = { figure: string; trend: ChartTrend; ranges: ChartRange[]; range: string; onRangeChange: (value: string) => void };
export const change = (now: number, then: number) => `${now < then ? '−' : '+'}${(Math.abs(now - then) / then * 100).toFixed(1)}%`;
export const KindCard = ({ title, totals, format, chart }:
  { title: string; totals: [number, number, number]; format: (n: number) => string; chart: (head: KindHead, half: 0 | 1) => ReactNode }) => {
  const [range, setRange] = useState('0');
  const half = range === '1' ? 1 : 0;
  return <Card title={title} level={3}>{chart({
    figure: format(totals[half]),
    trend: { value: change(totals[half], totals[half + 1]), basis: `Compared with ${format(totals[half + 1])} in the ${HALVES[half + 1].toLowerCase()}` },
    ranges: HALVES.slice(0, 2).map((label, i) => ({ value: String(i), label })), range, onRangeChange: setRange,
  }, half)}</Card>;
};

// The page's period control. A wrapper, so the stage's column does not stretch the
// control across the cell.
// A quiet dropdown keeps three periods in one short control in the title row. #987
export const Period = () => <div><Dropdown variant="select" ghost size="sm" ariaLabel="Period" value="1Y" selectedValue="1Y"
  items={['1M', '3M', '1Y'].map(label => ({ label, value: label }))} onSelect={noop} /></div>;

export const CARD_CSS = `
  <style>
    .gd-stage { display: flex; flex-direction: column; gap: var(--space-4); }
    /* A block's title and its Chart and Table switch share one row, at phone
       width too: the title takes what the switch leaves and wraps, and baseline
       alignment keeps its first line on the switch's text. The margin is the
       title's own step, kept below a switch taller than the title. */
    .gd-block-head { display: flex; align-items: baseline; column-gap: var(--space-4);
      margin-bottom: var(--space-2); }
    .gd-block-head > :first-child { flex: 1 1 0; min-width: 0; }
    /* The table-alone card takes the width of its longest cells, as the
       Chart's own table does. why: guidelines/dense-tables.md#size-the-table-to-its-content */
    .gd-fit { width: fit-content; max-width: 100%; }
  </style>`;
