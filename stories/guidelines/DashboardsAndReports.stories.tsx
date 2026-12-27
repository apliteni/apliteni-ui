// The shape of a rule and the gates that walk this page: docs/components.md
import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { GuidelinePage, Raw, noop } from '../_guideline';
import { Badge } from '../../react/src/primitives/Badge';
import { Button } from '../../react/src/primitives/Button';
import { Card } from '../../react/src/primitives/Card';
import { StatBand } from '../../react/src/primitives/StatBand';
import { FilterBar } from '../../react/src/FilterBar';
import { RestingFilters } from '../_table-filters';
import { Chart, type ChartLookSeries } from '../../react/src/Chart';
import {
  BalanceCard, BalanceTableCard, CARD_CSS, HALVES, KindCard, LineCard, MONTHS, MonthBlock, NET_BY_MONTH, Period,
  change, kEur, netK, periodsOf, type KindHead,
} from './_chart-cards';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { ESTIMATED, LEDGER, SPEC_CSS, SPEND } from './_dashboards-and-reports.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { salesHref } from '../apps/_finance-nav.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { cashflowStats } from '../apps/_finance-data.js';

const content = await loadGuideline('dashboards-and-reports.md', new URL('../../guidelines/dashboards-and-reports.md', import.meta.url));

// One made-up portal supplies every specimen, and the Report showcase
// prints the same sales with the same fees and nets: the ledger is the one
// LEDGER export that react/src/dashboard-report-refs.test.tsx holds in step.
const Stage = ({ children }: { children: ReactNode }) => <div className="gd-stage">{children}</div>;
type Tone = 'success' | 'pending' | 'danger';

// Cashflow for the year, from the dashboard's own call, so a specimen cannot drift
// from the showcase it draws. Two figures, because a specimen cell is under 28rem.
type Figure = { label: string; value: string; delta: { value: string; tone?: 'good' | 'bad' }; trend: string };
const Cashflow = ({ id }: { id: string }) => {
  const basisId = `${id}-basis`;
  return <>
    <p className="ui-sr" id={basisId}>against the prior year</p>
    <StatBand id={id} basisId={basisId} stats={(cashflowStats('1Y', true) as Figure[]).slice(0, 2)
      .map(figure => ({ ...figure, delta: { ...figure.delta, tooltip: 'against the prior year' }, trend: <Raw html={figure.trend} /> }))} />;
  </>;
};

const LedgerTable = ({ label = 'Sales' }: { label?: string }) => <div className="ui-table-scroll" role="region" aria-label={label} tabIndex={0}>
  <table className="ui-table ui-table--dense ui-table--zebra">
    <thead><tr><th>Reference</th><th className="ui-table__num">Fees</th><th className="ui-table__num">Net (EUR)</th><th>Status</th></tr></thead>
    <tbody>{(LEDGER as string[][]).map(([ref, , fees, net, tone, label]) => <tr key={ref}>
      <td>{ref}</td><td className="ui-table__num">{fees}</td><td className="ui-table__num ui-table__num--strong">{net}</td>
      <td><Badge variant={tone}>{label}</Badge></td>
    </tr>)}</tbody>
  </table>
</div>;

// The rows that need a decision, which is all a dashboard carries of a ledger.
// `onward={false}` removes the row links, so the Don't offers no way in. Its filter
// bar sits directly above it, as on the dashboard.
const EXCEPTIONS: [string, string, Tone, string][] = [
  ['SAL-1046', '14,496.62', 'danger', 'Failed'],
  ['SAL-1044', '14,082.69', 'pending', 'Pending'],
  ['SAL-1039', '2,180.00', 'danger', 'Refunded'],
];
const Attention = ({ onward = true }: { onward?: boolean }) => <div className="ui-card-stack"><RestingFilters search="Search exceptions" placeholder="Reference"
  label="Exception filters" chips={[{ id: 'status', label: 'Status', any: 'Any status', values: ['Failed', 'Pending', 'Refunded'] }]} />
<Card title="Needs a decision">
  <table className="ui-table ui-table--dense">
    <thead><tr><th>Reference</th><th className="ui-table__num">Net (EUR)</th></tr></thead>
    <tbody>{EXCEPTIONS.map(([ref, net, tone, label]) => <tr key={ref}>
      <td><span className="ui-table__pair">{onward ? <a href={salesHref(ref)}>{ref}</a> : ref}<Badge variant={tone}>{label}</Badge></span></td>
      <td className="ui-table__num ui-table__num--strong">{net}</td>
    </tr>)}</tbody>
  </table>
</Card></div>;
// The whole ledger, under the bar every long table has.
const LedgerFilters = () => <RestingFilters search="Search sales" placeholder="Reference" label="Sale filters"
  chips={[{ id: 'status', label: 'Status', any: 'Any status', values: ['Paid', 'Pending', 'Failed'] }]} />;

// The two line cards of a long dashboard, each with its key and last values.
const SPEND_SERIES: ChartLookSeries[] = [
  { id: 'spend', name: 'Spend', tone: 'accent', values: SPEND }, { id: 'estimated', name: 'Estimated', tone: 'accent-soft', values: ESTIMATED }];
const INCOME_SERIES: ChartLookSeries[] = [
  { id: 'revenue', name: 'Revenue', tone: 'accent', values: [46.2, 45.1, 47.9, 46.8, 49.3, 48.2] },
  { id: 'expenses', name: 'Expenses', tone: 'accent-soft', values: [32.9, 33.4, 32.8, 34.0, 34.1, 31.9] },
];

// Offered, not applied: the rows below are every sale, so no chip may read as
// a value a reader would then look for in the table.
const FILTERS = [
  { id: 'status', label: 'Status', items: [{ label: 'Any status', value: '' }, { label: 'Paid', value: 'Paid' }, { label: 'Pending', value: 'Pending' }, { label: 'Failed', value: 'Failed' }] },
  { id: 'currency', label: 'Currency', items: [{ label: 'Any currency', value: '' }, { label: 'EUR', value: 'EUR' }, { label: 'USD', value: 'USD' }] },
];

// One card for each chart kind of the kit, each with every part that its kind takes.
// The halves are the period menu's two ranges. The figures are worked out from the
// drawn values, so a card's figure, change and plot cannot disagree.
const LATE_2025 = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HALF_MONTHS = [periodsOf(MONTHS), periodsOf(LATE_2025, 2025)];
const sum = (values: readonly number[]) => Math.round(values.reduce((a, b) => a + b, 0) * 10) / 10;
const kFig = (n: number) => `${n.toLocaleString('en-US', { maximumFractionDigits: 1 })}k €`;
const NET = [NET_BY_MONTH, [376, 390, 401, 388, 420, 445]];
const REGIONS = ['Northern region', 'Southern region', 'Eastern region', 'Western region'];
const REGION_NET = [[128.4, 96.2, 74.9, 61.5], [119.0, 90.8, 70.1, 64.2]];
const BALANCE_K = [[212, 224, 219, 238, 246, 251], [180, 188, 195, 190, 201, 209]];
const CHANNELS = [{ Ads: [21, 23, 22, 25, 27, 26], Events: [8, 6, 9, 12, 7, 10] },
  { Ads: [18, 19, 21, 20, 22, 24], Events: [5, 7, 6, 8, 9, 11] }];
const TEAMS = [{ Product: [41, 42, 44, 43, 45, 46], Sales: [22, 24, 23, 25, 26, 27], Support: [12, 12, 13, 13, 14, 14] },
  { Product: [38, 39, 39, 40, 41, 42], Sales: [20, 21, 21, 22, 23, 24], Support: [11, 11, 12, 12, 12, 13] }];
const CATEGORIES = [{ Payroll: 412, Marketing: 138, Hosting: 96, Travel: 41 }, { Payroll: 398, Marketing: 121, Hosting: 88, Travel: 52 }];
// Each half opens on the balance the other closes on, and closes on the balance line's last value.
const CASH_STEPS = [{ Opening: 209, Sales: 412, Refunds: -38, Payroll: -275, Hosting: -57 },
  { Opening: 176, Sales: 380, Refunds: -31, Payroll: -262, Hosting: -54 }];
const SALES_K = [52.4, 55.1, 54.3, 57.8, 59.6, 61.2];
const SALES_LATE_2025 = 318.2;
const seriesOf = (rows: Record<string, number[]>): ChartLookSeries[] => Object.entries(rows).map(([name, values]) => ({ id: name.toLowerCase(), name, values }));
const total = (rows: Record<string, number[]>) => sum(Object.values(rows).flat());
const closing = (steps: Record<string, number>) => sum(Object.values(steps));

const NetCard = ({ donut = false }: { donut?: boolean }) => <KindCard title="Net settled by month" totals={[sum(NET[0]), sum(NET[1]), 2250]} format={kFig}
  chart={(head: KindHead, h) => donut
    ? <Chart variant="donut" title="Net settled by month, as a donut" {...head} totalLabel="Net settled" format={kFig}
      slices={HALF_MONTHS[h].map((period, i) => ({ id: period.short, name: period.label, value: NET[h][i] }))} />
    : <Chart variant="bars" title="Net settled by month, as bars" {...head} grouping="Month" periods={HALF_MONTHS[h]}
      series={[{ id: 'net', name: 'Net settled', values: NET[h], tone: 'accent' }]} format={netK} />} />;
const KINDS = () => <div className="gd-stage">
  <NetCard />
  <KindCard title="Net by region" totals={[sum(REGION_NET[0]), sum(REGION_NET[1]), 318.0]} format={kFig}
    chart={(head, h) => <Chart look="rows" title="Net by region, as rows" {...head} grouping="Region"
      periods={REGIONS.map(label => ({ label, compare: false }))} series={[{ id: 'net', name: 'Net', values: REGION_NET[h], tone: 'accent' }]} format={kEur} />} />
  <KindCard title="Cash balance" totals={[BALANCE_K[0][5], BALANCE_K[1][5], CASH_STEPS[1].Opening]} format={kFig}
    chart={(head, h) => <Chart variant="line" look="labels" title="Cash balance, as a line" {...head} grouping="Month" periods={HALF_MONTHS[h]}
      series={[{ id: 'balance', name: 'Cash balance', values: BALANCE_K[h], tone: 'accent' }]} format={netK} />} />
  <KindCard title="Spend by channel" totals={[total(CHANNELS[0]), total(CHANNELS[1]), 160]} format={kFig}
    chart={(head, h) => <Chart variant="area" legend title="Spend by channel, as areas" {...head} grouping="Month" periods={HALF_MONTHS[h]}
      series={seriesOf(CHANNELS[h])} format={netK} />} />
  <KindCard title="Costs by team" totals={[total(TEAMS[0]), total(TEAMS[1]), 520]} format={kFig}
    chart={(head, h) => <Chart variant="stacked" legend title="Costs by team, as stacked bars" {...head} grouping="Month" periods={HALF_MONTHS[h]}
      series={seriesOf(TEAMS[h])} format={netK} />} />
  <KindCard title="Spend by category" totals={[closing(CATEGORIES[0]), closing(CATEGORIES[1]), 640]} format={kFig}
    chart={(head, h) => <Chart variant="donut" title="Spend by category, as a donut" {...head} totalLabel="Total spend" format={netK}
      slices={Object.entries(CATEGORIES[h]).map(([name, value]) => ({ id: name.toLowerCase(), name, value }))} />} />
  <KindCard title="Cash from opening to closing" totals={[closing(CASH_STEPS[0]), closing(CASH_STEPS[1]), CASH_STEPS[1].Opening]} format={kFig}
    chart={(head, h) => <Chart variant="bridge" title="Cash from opening to closing, as a bridge" {...head} format={netK}
      steps={[...Object.entries(CASH_STEPS[h]).map(([label, value]) => ({ label, value })), { label: 'Closing', kind: 'total' as const }]} />} />
  {/* The kit draws a spark only as the trend of a stat figure, so it has no head and no switch. */}
  <StatBand id="gd-kind-spark" stats={[{ label: 'Sales', value: kFig(sum(SALES_K)),
    delta: { value: change(sum(SALES_K), SALES_LATE_2025), tone: 'good', basis: `against ${HALVES[1].toLowerCase()}` },
    trend: <Chart variant="spark" title="Sales by month, as a spark" periods={HALF_MONTHS[0]}
      series={[{ id: 'sales', name: 'Sales', values: SALES_K, shape: 'line', tone: 'accent' }]} format={netK} /> }]} />
</div>;

const specimens = [
  // The figures are a year, so the period control stands on 1Y. The Don't puts
  // three blocks between the figures and the exceptions, and the note says where
  // the first screen ends, which a picture in a page cannot.
  { id: 'fast-glance',
    do: () => <Stage><Period /><Cashflow id="gd-fast-do" /><Attention /></Stage>,
    dont: () => <Stage><Period /><Cashflow id="gd-fast-dont" /><MonthBlock view="chart" chartLabel="below the fold" />
      <LineCard title="Spend against estimate" series={SPEND_SERIES} legend chartLabel="long page" />
      <LineCard title="Revenue against expenses" series={INCOME_SERIES} legend chartLabel="long page" />
      <div className="gl-cursor">The first screen has ended. The exceptions start here</div><Attention /></Stage> },
  { id: 'figures-and-exceptions',
    do: () => <Stage><Cashflow id="gd-glance-do" /><Attention /></Stage>,
    dont: () => <Stage><div className="ui-card-stack"><LedgerFilters /><Card title="Sales"><LedgerTable label="Sales ledger" /><p className="ui-card__sub">{'Fees rose with volume this quarter, and the one\n        refund from June is still with the bank.'}</p></Card></div></Stage> },
  // Each part is shown once present and once absent. The page period stands for
  // the card that has no menu of its own, and on 1Y it sets the card's year.
  { id: 'card-parts',
    do: () => <Stage><BalanceCard chartLabel="every part" />
      <Period /><BalanceCard menu={false} range="year" chartLabel="no period menu" />
      <BalanceCard table={false} chartLabel="no switch" /><BalanceTableCard /></Stage>,
    dont: () => <Stage><Period /><BalanceCard chartLabel="page and card periods" /></Stage> },
  { id: 'chart-kind', do: KINDS, dont: () => <Stage><NetCard donut /></Stage> },
  { id: 'soft-lines-between-blocks',
    do: () => <Stage><Cashflow id="gd-soft-do" /></Stage>,
    dont: () => <Stage><div className="gd-no-lines"><Cashflow id="gd-soft-dont" /></div></Stage> },
  { id: 'link-to-the-report', do: () => <Stage><Attention /></Stage>, dont: () => <Stage><Attention onward={false} /></Stage> },
  { id: 'report-depth',
    do: () => <Stage><div className="ui-card-stack"><LedgerFilters /><Card title="Sales"><LedgerTable label="Sales report rows" /></Card></div></Stage>,
    dont: () => <Stage><StatBand id="gd-depth-dont" stats={[
      { label: 'Sales', value: '5' }, { label: 'Fees', value: '3,390.07 €' }, { label: 'Net', value: '94,633.87 €' }]} /></Stage> },
  // The export is at the far end of the row, where the report puts it: it acts on
  // the ledger, and the filters narrow it. The Don't carries the period in its
  // title, which is what "fixed by whoever built the page" looks like on a screen.
  { id: 'report-offers',
    do: () => <Stage><div className="ui-card-stack"><div className="ui-toolbar ui-toolbar--split">
      <FilterBar filters={FILTERS} label="Sale filters" clearLabel="Clear all" onClear={noop} onChange={noop} />
      <Button icon="download" iconOnly>Export rows</Button>
    </div><Card title="Sales"><LedgerTable label="Sales with filters" /></Card></div></Stage>,
    dont: () => <Stage><Card title="Sales, 2026"><LedgerTable label="Sales, 2026" /></Card></Stage> },
  // "Download PDF" does not start with "Export", so export-at-the-row-end does not count this row.
  { id: 'export-icon',
    do: () => <Stage><div className="ui-toolbar ui-toolbar--split">
      <FilterBar filters={FILTERS} label="Report filters" clearLabel="Clear all" onClear={noop} onChange={noop} />
      <Button icon="download" iconOnly>Download PDF</Button>
    </div></Stage>,
    dont: () => <Stage><div className="ui-toolbar ui-toolbar--split">
      <FilterBar filters={FILTERS} label="Report filters" clearLabel="Clear all" onClear={noop} onChange={noop} />
      <Button icon="download">Download PDF</Button>
    </div></Stage> },
];

const meta: Meta = { title: 'Guidelines/Dashboards and reports', parameters: { layout: 'fullscreen' } };
export default meta;

export const DashboardsAndReports: StoryObj = {
  name: 'Dashboards and reports',
  render: () => <GuidelinePage content={content} specimens={specimens} css={`${SPEC_CSS}${CARD_CSS}`} />,
};
