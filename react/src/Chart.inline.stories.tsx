import type { Meta, StoryObj } from '@storybook/react';
import { Chart, type ChartPeriod } from './Chart';
import { Card } from './primitives/Card';
import { DataTable } from './DataTable';
import { NumericValue } from './TableValues';

const meta: Meta<typeof Chart> = { title: 'Components/Chart in a table row', component: Chart, id: 'react-chart-inline' };
export default meta;

const eur = (value: number) => `€${value.toLocaleString('en-US')}`;

const WEEKS: ChartPeriod[] = ['16 to 22 Nov', '23 to 29 Nov', '30 Nov to 6 Dec', '7 to 13 Dec'].map((label) => ({ label }));
const products = [
  { name: 'Harbor CRM', mrr: 4870, weeks: [4120, 4310, 4590, 4870] },
  { name: 'Quill Forms', mrr: 2480, weeks: [2940, 2810, 2650, 2480] },
  { name: 'Lumen Docs', mrr: 140, weeks: [Number.NaN, Number.NaN, 96, 140] },
];
const productTable = (focusable: boolean) => (
  <Card>
    {/* Why: three rows need no search, see guidelines/dense-tables.md#give-a-long-table-its-filter-bar */}
    <DataTable caption="Products with their MRR and its last 4 weeks" rows={products} selectable={false} pager={false} scroll
      columns={[
        { key: 'name', label: 'Product', rowHeader: true, cell: 'title' },
        { key: 'mrr', label: 'MRR', num: true, render: (row) => <NumericValue value={row.mrr.toLocaleString('en-US')} unit="EUR" /> },
        { key: 'weeks', label: 'Last 4 weeks', render: (row) => (
          <Chart variant="line" look="inline" focusable={focusable} title={`${row.name} MRR, last 4 weeks`} periods={WEEKS}
            series={[{ id: 'mrr', name: 'MRR', values: row.weeks, tone: 'accent' }]} format={eur} />
        ) },
      ]} />
  </Card>
);

export const LineInline: StoryObj = { render: () => productTable(true) };
export const NoTabStop: StoryObj = { render: () => productTable(false) };
