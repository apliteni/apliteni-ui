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
import type { ChartLookSeries } from '../../react/src/Chart';
import { CARD_CSS, LineCard, MonthBlock, Period } from './_chart-cards';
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
// LEDGER export that stories/dashboard-report-refs.test.js holds in step.
const Stage = ({ children }: { children: ReactNode }) => <div className="gd-stage">{children}</div>;
type Tone = 'success' | 'pending' | 'danger';

// Cashflow for the year, from the dashboard's own call, so a specimen cannot drift
// from the showcase it draws. Two figures, because a specimen cell is under 28rem.
type Figure = { label: string; value: string; delta: { value: string; tone?: 'good' | 'bad' }; trend: string };
const Cashflow = ({ id }: { id: string }) => <StatBand id={id} stats={(cashflowStats('1Y', true) as Figure[]).slice(0, 2)
  .map(figure => ({ ...figure, delta: { ...figure.delta, basis: 'vs prior year' }, trend: <Raw html={figure.trend} /> }))} />;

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
  { id: 'soft-lines-between-blocks',
    do: () => <Stage><Cashflow id="gd-soft-do" /></Stage>,
    dont: () => <Stage><div className="gd-no-lines"><Cashflow id="gd-soft-dont" /></div></Stage> },
  { id: 'link-to-the-report', do: () => <Stage><Attention /></Stage>, dont: () => <Stage><Attention onward={false} /></Stage> },
  { id: 'report-depth',
    do: () => <Stage><div className="ui-card-stack"><LedgerFilters /><Card title="Sales"><LedgerTable label="Sales report rows" /></Card></div></Stage>,
    dont: () => <Stage><StatBand id="gd-depth-dont" stats={[
      { label: 'Sales', value: '214' }, { label: 'Fees', value: '68,412.00 €' }, { label: 'Net', value: '3,118,904.00 €' }]} /></Stage> },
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
