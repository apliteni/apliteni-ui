// DESIGN ROUND #904, round 2, not for merge: the refined look of the steps pager under a real DataTable.
// The page is the Transactions showcase with a server-paged table. Every record is fabricated.
import type { Meta, StoryObj } from '@storybook/react';
import { useState, type ReactElement } from 'react';
import { DemoShell, type DemoNavItem } from '../apps/_demo-shell';
import { DataTable, sortTableRows, type Column, type TableSort } from '../../react/src/DataTable';
import { FilterBar } from '../../react/src/FilterBar';
import { Pagination, PagerLook, type PagerLookName } from '../../react/src/Pagination';
import { SearchField } from '../../react/src/SearchField';
import { Card } from '../../react/src/primitives/Card';

const meta: Meta = { title: 'Showcases/Transactions pager', id: 'design-904-pager', parameters: { layout: 'fullscreen' } };
export default meta;

const NAV: DemoNavItem[] = [
  { id: 'overview', icon: 'grid', label: 'Overview' },
  { id: 'transactions', icon: 'table', label: 'Transactions' },
  { id: 'accounts', icon: 'wallet', label: 'Accounts' },
  { id: 'reports', icon: 'chart', label: 'Reports' },
];

const TOTAL = 4812;
const SIZES = [25, 50, 100];
const WHAT = ['Invoice', 'Office rent', 'Cloud hosting', 'Software licences', 'Equipment', 'Travel', 'Insurance', 'Payroll'];

type Row = { name: string; date: string; description: string; account: string; amount: number };
// Stands in for a server: row `i` of the whole result, newest first. The same index gives the same row.
const rowAt = (i: number): Row => {
  const what = WHAT[(i * 5) % WHAT.length];
  const income = what === 'Invoice';
  const date = new Date(Date.UTC(2026, 10, 26) - Math.floor(i / 3) * 86_400_000).toISOString().slice(0, 10);
  const description = income ? `Invoice ${6200 - i}` : what;
  const amount = income ? 12_000 + ((i * 7919) % 90_000) : -(240 + ((i * 3571) % 4_800));
  return { name: `${i}`, date, description, account: income || what === 'Payroll' ? 'Operating' : 'Card', amount };
};

const money = (n: number) => `${n < 0 ? '−' : '+'}€${Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const COLUMNS: Column<Row>[] = [
  { key: 'date', label: 'Date', sortable: true, render: row => day(row.date) },
  { key: 'description', label: 'Description', sortable: true, cell: 'title' },
  { key: 'account', label: 'Account', sortable: true },
  { key: 'amount', label: 'Amount', num: true, sortable: true, render: row => money(row.amount) },
];
const ACCOUNTS = [{ label: 'Operating', value: 'Operating' }, { label: 'Card', value: 'Card' }];

function Transactions({ look }: { look: PagerLookName | null }) {
  const [page, setPage] = useState(24);
  const [size, setSize] = useState(100);
  const [query, setQuery] = useState('');
  const [account, setAccount] = useState('');
  const [sort, setSort] = useState<TableSort<Row>>({ key: 'date', dir: -1 });
  const last = Math.ceil(TOTAL / size);
  const at = Math.min(page, last);
  const from = (at - 1) * size;
  const rows = sortTableRows(Array.from({ length: Math.min(size, TOTAL - from) }, (_, i) => rowAt(from + i)), sort);
  return <PagerLook.Provider value={look}>
    <DemoShell nav={NAV} active="transactions" word="Finance" title="Transactions" width="wide">
      <div className="ui-toolbar">
        <SearchField size="sm" ariaLabel="Search" placeholder="Description" value={query} onChange={e => setQuery(e.currentTarget.value)} />
        <div><FilterBar label="Filters" filters={[{ id: 'account', label: 'Account', value: account, items: ACCOUNTS }]}
          onChange={(_, value) => setAccount(value ?? '')} onClear={() => setAccount('')} /></div>
      </div>
      <DataTable caption="Transactions" scrollLabel="Transactions" columns={COLUMNS} rows={rows} selectable={false}
        pinnedIdentity="description" stickyHeader sort={sort} onSortChange={setSort} page={at} total={TOTAL} pageSize={size} pageSizes={SIZES}
        pagerLabel="Transaction pages" pagerTotalLabel="Transactions" scrollOnPageChange
        onPageChange={setPage} onPageSizeChange={(next) => { setSize(next); setPage(1); }} />
    </DemoShell>
  </PagerLook.Provider>;
}

export const Refined: StoryObj = { render: () => <Transactions look="soft" /> };
// The pager of the kit today, for the measurement of the wrap.
export const Current: StoryObj = { render: () => <Transactions look={null} /> };

// The states of the look, one pager under each title. A flat card has no inset, so each pager
// has the room that it has on the page.
const noop = () => {};
const counted = { pageSize: 100, total: TOTAL, totalLabel: 'Transactions', pageSizes: SIZES, onPageChange: noop, onPageSizeChange: noop };
const STATES: { title: string; pager: (key: string) => ReactElement }[] = [
  { title: 'Middle page', pager: key => <Pagination id={key} page={24} {...counted} /> },
  { title: 'First page', pager: key => <Pagination id={key} page={1} {...counted} /> },
  { title: 'Last page', pager: key => <Pagination id={key} page={49} {...counted} /> },
  { title: 'Loading', pager: key => <Pagination id={key} page={24} {...counted} loading /> },
  { title: 'One page', pager: key => <Pagination id={key} page={1} {...counted} total={38} /> },
  { title: 'Unknown total', pager: key => <Pagination id={key} page={3} total={null} hasMore totalLabel="Transactions" onPageChange={noop} /> },
  { title: 'Large total', pager: key => <Pagination id={key} page={24} {...counted} total={1_204_812} /> },
  { title: 'Pointer on Next page', pager: key => <Pagination id={key} label="Hover" page={24} {...counted} /> },
  { title: 'Keyboard focus on Previous page', pager: key => <Pagination id={key} label="Focus" page={24} {...counted} /> },
  { title: 'Pressed Next page', pager: key => <Pagination id={key} label="Pressed" page={24} {...counted} /> },
];
const States = ({ look }: { look: PagerLookName | null }) => <PagerLook.Provider value={look}>
  <div className="ui-card-stack">
    {STATES.map((state, i) => <Card key={state.title} elevation="flat" title={state.title}>{state.pager(`p${i}`)}</Card>)}
  </div>
</PagerLook.Provider>;
const PADDED = { layout: 'padded' };
export const RefinedStates: StoryObj = { parameters: PADDED, render: () => <States look="soft" /> };
