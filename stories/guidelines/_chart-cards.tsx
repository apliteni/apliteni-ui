// The chart cards that two guideline pages draw: Dashboards and reports puts them on a
// long page in a Don't, and Charts gives each its rule. One module, so the two pages
// cannot draw the same card two ways.
import { useId, useState } from 'react';
import { segmentedNextIndex } from '@apliteni/apliteni-ui';
import { noop } from '../_guideline';
import { Card } from '../../react/src/primitives/Card';
import { Segmented } from '../../react/src/Segmented';
import { Chart, type ChartLookSeries } from '../../react/src/Chart';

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
export const periodsOf = (months: string[]) => months.map(month => ({ label: `${month} 2026`, short: month }));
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

// The page's period control. A wrapper, so the stage's column does not stretch the
// control across the cell.
export const Period = () => <div><Segmented label="Period" size="sm" value="1Y" onChange={noop}
  options={['1M', '3M', '1Y'].map(label => ({ label, value: label }))} /></div>;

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
  </style>`;
