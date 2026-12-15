import { useState, type ReactNode } from 'react';
import { TransactionViews } from './_transaction-views';
import { useTableFilters } from '../_table-filters';
import {
  Avatar, Button, Card, Chart, DataTable, Dropdown, EmptyState, NumericValue, ProposedValue, StatBand,
  type ChartTone, type Column,
} from '../../react/src';

export default { id: 'transaction-tables', title: 'Showcases/Transaction tables', parameters: { layout: 'fullscreen' } };

type Payment = {
  name: string; day: number; payee: string; amount: number; account: string; method: string;
  category?: string; proposed?: string; file?: string;
};

const ROWS: Payment[] = [
  { name: 'T01', day: 2, payee: 'Alder Studio', amount: 920, account: 'Main', method: 'Transfer', category: 'Sales', file: 'invoice.pdf' },
  { name: 'T02', day: 4, payee: 'Birch Paper', amount: -155, account: 'Main', method: 'Card', proposed: 'Supplies' },
  { name: 'T03', day: 6, payee: 'Cedar Works', amount: 410, account: 'Reserve', method: 'Transfer', category: 'Services' },
  { name: 'T04', day: 9, payee: 'Dune Print', amount: -85, account: 'Main', method: 'Card', category: 'Supplies' },
  { name: 'T05', day: 10, payee: 'Elm Freight', amount: -190, account: 'Main', method: 'Card', proposed: 'Transport' },
  { name: 'T06', day: 12, payee: 'Fern Studio', amount: 570, account: 'Main', method: 'Transfer', category: 'Sales' },
  { name: 'T07', day: 16, payee: 'Grove Tools', amount: -240, account: 'Reserve', method: 'Card', category: 'Equipment' },
  { name: 'T08', day: 17, payee: 'Hill Workshop', amount: 680, account: 'Reserve', method: 'Transfer' },
  { name: 'T09', day: 19, payee: 'Iris Market', amount: -76, account: 'Main', method: 'Card', category: 'Meals' },
  { name: 'T10', day: 23, payee: 'Juniper Design', amount: 480, account: 'Main', method: 'Transfer', category: 'Services' },
  { name: 'T11', day: 27, payee: 'Lark Hosting', amount: -64, account: 'Main', method: 'Card', category: 'Software' },
  { name: 'T12', day: 30, payee: 'Maple Systems', amount: 265, account: 'Reserve', method: 'Transfer', category: 'Sales' },
];

const currency = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const format = (amount: number) => currency.format(amount);
const COLUMNS: Column<Payment>[] = [
  { key: 'day', label: 'Date', width: '12ch', render: (row) => `${row.day} Nov` },
  { key: 'payee', label: 'To or from', cell: 'title', width: '20ch' },
  { key: 'category', label: 'Category', width: '18ch', render: (row) => row.category ?? 'None' },
  { key: 'amount', label: 'Amount', width: '14ch', num: true, render: (row) => <NumericValue value={format(row.amount)} /> },
];

const SERIES = [
  { id: 'net', label: 'Net change', tone: 'accent', count: (value: number) => value },
  { id: 'in', label: 'Money in', tone: 'accent-soft', count: (value: number) => Math.max(0, value) },
  { id: 'out', label: 'Money out', tone: 'neutral', count: (value: number) => Math.min(0, value) },
] satisfies { id: string; label: string; tone: ChartTone; count: (value: number) => number }[];

const WEEKS = [
  { end: 8, label: '2 to 8 Nov', short: '2 Nov' },
  { end: 15, label: '9 to 15 Nov', short: '9 Nov' },
  { end: 22, label: '16 to 22 Nov', short: '16 Nov' },
  { end: 29, label: '23 to 29 Nov', short: '23 Nov' },
  { end: 30, label: '30 Nov', short: '30 Nov' },
];

const OPTIONS = ['Totals', 'Lines'].map((label) => ({
  label,
  items: SERIES.map((series) => ({ label: series.label, value: `${label}-${series.id}` })),
}));

function Page({ tools, children, wide }: { tools?: ReactNode; children: ReactNode; wide?: boolean }) {
  return <main className={wide ? 'ui-app__main ui-app__main--wide' : 'ui-app__main'}>
    <div className="ui-app__title-row"><h1>Transactions</h1>{tools && <div className="ui-app__tools">{tools}</div>}</div>
    <div className="ui-app__body">{children}</div>
  </main>;
}

function SummaryTable() {
  const [picked, setPicked] = useState(() => new Set(OPTIONS.flatMap(({ items }) => items.map(({ value }) => value))));
  const { shown, bar } = useTableFilters(ROWS, {
    search: 'Search transactions', placeholder: 'Search', label: 'Transaction filters', size: 'sm',
    text: (row) => row.payee,
    facets: [{ id: 'account', label: 'Account', any: 'Any account', of: (row) => row.account }],
  });
  const series = SERIES.map(({ id, label, tone, count }) => {
    const values = WEEKS.map(({ end }) => shown.reduce((sum, row) => sum + (row.day <= end ? count(row.amount) : 0), 0));
    return { id, label, tone, values, total: format(values.at(-1) ?? 0) };
  });
  const stats = series.filter(({ id }) => picked.has(`Totals-${id}`)).map(({ label, total }) => ({ label, value: total }));
  const lines = series.filter(({ id }) => picked.has(`Lines-${id}`)).map((item) => ({ ...item, name: `${item.label} ${item.total}` }));
  const customize = <Dropdown variant="select" multiple align="end" triggerContent="Customize" ariaLabel="Customize"
    sections={OPTIONS.map(({ label, items }) => ({ label, items: items.map((item) => ({ ...item, selected: picked.has(item.value) })) }))}
    onSelect={(value) => setPicked((previous) => {
      const next = new Set(previous);
      const key = String(value);
      if (!next.delete(key)) next.add(key);
      return next;
    })} />;
  return <Page tools={customize}>
    {stats.length > 0 && <StatBand variant="band" label="Transaction totals" stats={stats} />}
    {lines.length > 0 && <Card elevation="flat" headLine title="Transactions by week">
      <Chart variant="line" title="Transactions by week" periods={WEEKS} series={lines}
        format={format} height={180} table={false} legend widePlot />
    </Card>}
    {/* Why: Keep the 8 px gap on touch screens, where the kit stack adds tap space. */}
    <div style={{ display: 'grid', gap: 'var(--space-2)', minWidth: 0 }}>
      {bar}
      <Card elevation="flat"><DataTable rows={shown} columns={COLUMNS} caption="Transactions"
        selectable={false} scroll pager={false} empty="No transactions match" /></Card>
    </div>
  </Page>;
}

const CATEGORIES = ['Equipment', 'Fees', 'Meals', 'Sales', 'Services', 'Software', 'Supplies', 'Transport']
  .map((label) => ({ label, value: label }));

function CategoryTable() {
  const [rows, setRows] = useState(ROWS.slice(0, 8));
  const change = (name: string, patch: Partial<Payment>) =>
    setRows((current) => current.map((row) => row.name === name ? { ...row, ...patch } : row));
  const columns: Column<Payment>[] = [
    COLUMNS[0],
    { ...COLUMNS[1], render: ({ payee, name }) => <span className="ui-identity">
      <Avatar name={payee} /><span className="ui-identity__name">{payee}{name === 'T02' && <span className="ui-table__sub">Office order</span>}</span>
    </span> },
    COLUMNS[3],
    { key: 'account', label: 'Account' },
    { key: 'method', label: 'Method' },
    { key: 'category', label: 'Category', width: '24ch', render: (row) => <ProposedValue
      applyVariant="ghost" ariaLabel={`Category for ${row.payee}`} items={CATEGORIES} value={row.category}
      proposed={row.proposed} onChange={(value) => change(row.name, { category: value == null ? undefined : String(value), proposed: undefined })}
      onDismiss={() => change(row.name, { proposed: undefined })} /> },
    { key: 'file', label: 'Attachment', cell: 'act', render: (row) => row.file ?? <Button size="sm" variant="link"
      aria-label={`Add attachment for ${row.payee}`} icon="plus" onClick={() => change(row.name, { file: 'receipt.pdf' })}>Add</Button> },
  ];
  // Why: Eight rows fit the short table exception in guidelines/dense-tables.md#give-a-long-table-its-filter-bar.
  return <Page><Card elevation="flat"><DataTable columns={columns} rows={rows}
    caption="Transactions with categories" scroll scrollLabel="Transactions" selectable={false} pager={false} /></Card></Page>;
}

function EmptyPayments({ preview = false }: { preview?: boolean }) {
  const message = <EmptyState icon="" title="Your payments show here" sub="The first payments arrive after the next bank statement." />;
  return <Page><Card elevation="flat">
    {/* Why: An empty preview has no rows to search. See guidelines/dense-tables.md#give-a-long-table-its-filter-bar. */}
    {preview
      ? <DataTable columns={COLUMNS} rows={[]} selectable={false} scroll pager={false} caption="Transactions" emptyPreview empty={message} />
      : message}
  </Card></Page>;
}

export const TotalsWithLines = { render: () => <SummaryTable /> };
export const SuggestedCategory = { render: () => <CategoryTable /> };
export const StillPreview = { render: () => <EmptyPayments preview /> };
export const EmptyMessage = { render: () => <EmptyPayments /> };

const viewRows = ROWS.map(row => ({ ...row, status: row.name === 'T09' ? 'Failed' : 'Completed' }));
export const SavedViews = { render: () => <Page wide><TransactionViews rows={viewRows} columns={COLUMNS} format={format} /></Page> };
