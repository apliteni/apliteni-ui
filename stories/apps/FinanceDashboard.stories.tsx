// The dashboard showcase in React, under the vanilla page's title and id.
import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { FinanceShell } from './_finance-shell';
import { Dropdown } from '../../react/src/Dropdown';
import { StatBand } from '../../react/src/primitives/StatBand';
import { Badge } from '../../react/src/primitives/Badge';
import { Card } from '../../react/src/primitives/Card';
import { Chart } from '../../react/src/Chart';
import { Button } from '../../react/src/primitives/Button';
// @ts-expect-error -- plain JS story module
import { cashflowStats, PERIODS, periodBasis } from './_finance-data.js';
// @ts-expect-error -- plain JS story module
import { reportHref, salesHref } from './_finance-nav.js';

const meta: Meta = { title: 'Showcases/Dashboard', id: 'apps-finance-dashboard', parameters: { layout: 'fullscreen' } };
export default meta;

const PERIOD_BASIS = 'fd-period-basis';
type Figure = { label: string; value: string; delta?: { value: string; tone?: 'good' | 'bad' }; trend?: string };

// Which row, what is wrong with it and how much: the order of the decision, not of
// the ledger. The status rides in the reference's cell, because a third column did
// not fit at 320. The dates and the filters went to the report, so the dashboard fits
// one screen. why: guidelines/dashboards-and-reports.md, #505, #870
const EXCEPTIONS: [string, string, 'danger' | 'pending', string][] = [
  ['SAL-1046', '14,496.62', 'danger', 'Failed'],
  ['SAL-1044', '14,082.69', 'pending', 'Pending'],
  ['SAL-1039', '2,180.00', 'danger', 'Refunded'],
];

// Fabricated spend split four ways over the six recent months. The chart shows only
// these six, and no other screen shows older months. The period control changes the
// figures above the chart, not the chart.
// why: #850 round 42, #870 option A
const CATEGORY_MONTHS = ['Jun 2025', 'Jul 2025', 'Aug 2025', 'Sep 2025', 'Oct 2025', 'Nov 2025'];
const CATEGORY_PERIODS = CATEGORY_MONTHS.map((label) => ({ label }));
const CATEGORY_PAYROLL = [18400, 18400, 18400, 18900, 18900, 19400];
const CATEGORY_HOSTING = [6240, 6380, 6450, 6610, 6720, 6880];
const CATEGORY_MARKETING = [5640, 5980, 5310, 5770, 5810, 5900];
const CATEGORY_OFFICE = CATEGORY_PAYROLL.map((_, i) => 34880 - CATEGORY_PAYROLL[i] - CATEGORY_HOSTING[i] - CATEGORY_MARKETING[i]);
const categoryEur = (value: number) => `€${value.toLocaleString('en-US')}`;
const categoryEurAxis = (value: number) => (value === 0 ? '€0' : `€${Math.round(value / 1000)}k`);
const CATEGORIES = [
  { id: 'payroll', name: 'Payroll', values: CATEGORY_PAYROLL, tone: 'accent' as const },
  { id: 'hosting', name: 'Hosting', values: CATEGORY_HOSTING, tone: 'accent-soft' as const },
  { id: 'marketing', name: 'Marketing', values: CATEGORY_MARKETING, tone: 'info' as const },
  { id: 'office', name: 'Office', values: CATEGORY_OFFICE, tone: 'warn' as const },
];

// The page fits one desktop screen: the period stands in the title row, and the chart
// stands beside the exceptions, one group gap apart, so no line is needed between them.
// The chart's card is wide enough for its six-column Table view, so the table fits from
// 1280 up. The pair stacks where both do not fit. why: guidelines/dashboards-and-reports.md,
// guidelines/dense-tables.md#scroll-instead-of-squeezing, #870, #953
const Dashboard = () => {
  const [period, setPeriod] = useState('1Y');
  const tools = <>
    {/* A quiet dropdown keeps four periods in one short control in the title row. #987 */}
    <Dropdown variant="select" ghost size="sm" align="end" ariaLabel="Period" value={period} selectedValue={period}
      items={(PERIODS as string[]).map(p => ({ label: p, value: p }))} onSelect={v => setPeriod(String(v))} />
    <p className="ui-sr" id={PERIOD_BASIS} data-period-basis="">{periodBasis(period)}</p>
  </>;
  return <FinanceShell active="dashboard" title="Dashboard" tools={tools}>
    <StatBand id="fd-cashflow" variant="open" basisId={PERIOD_BASIS} stats={(cashflowStats(period, true) as Figure[])
      .map(figure => ({ ...figure, trend: figure.trend && <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: figure.trend }} /> }))} />
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 'var(--space-8)' }}>
      <div style={{ flex: '1 1 32rem', minWidth: 0 }}><Card title="Spend by category">
        <Chart variant="stacked" look="columns" legend title="Spend by category and month, last 6 months"
          periods={CATEGORY_PERIODS} series={CATEGORIES} format={categoryEur} formatAxis={categoryEurAxis} />
      </Card></div>
      {/* No filter bar: three exceptions, and the report holds the filters and the dates. why: guidelines/dense-tables.md#give-a-long-table-its-filter-bar, #870 */}
      <div style={{ flex: '1 1 18rem', minWidth: 0 }}><Card title="Needs a decision" tools={<Button href={reportHref()} size="sm" variant="ghost">Full report</Button>}>
        <table className="ui-table ui-table--dense ui-table--hover">
          <thead><tr><th>Reference</th><th className="ui-table__num">Net (EUR)</th></tr></thead>
          <tbody>{EXCEPTIONS.map(([ref, net, tone, label]) => <tr key={ref}>
            <td><span className="ui-table__pair"><a href={salesHref(ref)}>{ref}</a><Badge variant={tone}>{label}</Badge></span></td>
            <td className="ui-table__num ui-table__num--strong">{net}</td>
          </tr>)}</tbody>
        </table>
      </Card></div>
    </div>
  </FinanceShell>;
};

export const Default: StoryObj = { render: () => <Dashboard /> };
