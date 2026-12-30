import { useEffect, useRef, useState } from 'react';
import {
  Badge, Button, DataTable, Drawer, DrawerSection, Dropdown, KeyValueList, LoadMore, SearchField, SelectField, TextField, type Column,
} from '../index';

type Status = 'Scheduled' | 'Awaiting second approval' | 'Paid' | 'Overdue';
type Invoice = { name: string; issued: string; due: string; status: Status; amount: string; cents: number };

const TONE: Record<Status, string> = { Scheduled: 'info', 'Awaiting second approval': 'warn', Paid: 'success', Overdue: 'danger' };
const STATUSES = Object.keys(TONE) as Status[];
const PAGE = 16;
const NOUN = ['invoice', 'invoices'] as const;
const SUPPLIER = 'Harbour Coffee Roasters';

const euro = (cents: number) => `€${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const day = (n: number) => new Date(Date.UTC(2026, 10, 30 - n * 5)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const INVOICES: Invoice[] = Array.from({ length: 40 }, (_, i) => {
  const cents = 18450 + ((i * 7919) % 90) * 1375;
  return { name: `INV-${2040 - i}`, issued: day(i), due: day(i - 6), status: STATUSES[(i * 3) % STATUSES.length], amount: euro(cents), cents };
});

const COLUMNS: Column<Invoice>[] = [
  { key: 'name', label: 'Invoice', cell: 'code', rowHeader: true },
  { key: 'issued', label: 'Issued' },
  { key: 'due', label: 'Due' },
  { key: 'status', label: 'Status', render: (row) => <Badge variant={TONE[row.status]}>{row.status}</Badge> },
  { key: 'amount', label: 'Amount', num: true },
];

function Invoices() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [count, setCount] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const found = INVOICES.filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()) && (!status || row.status === status));
  const rows = found.slice(0, count);
  const hasMore = rows.length < found.length;
  const load = () => {
    setLoading(true);
    timer.current = setTimeout(() => { setLoading(false); setCount((n) => n + PAGE); }, 600);
  };
  const total = <tr><th scope="row" colSpan={COLUMNS.length - 1}>Total</th><td className="ui-table__num">{euro(found.reduce((sum, row) => sum + row.cents, 0))}</td></tr>;

  return <DrawerSection title="Invoices">
    <div className="ui-toolbar">
      <SearchField size="sm" ariaLabel="Search invoices" placeholder="Invoice number" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
      <Dropdown size="sm" variant="select" align="end" ariaLabel="Status" value={status || 'All statuses'} selectedValue={status} onSelect={(value) => setStatus(String(value))}
        items={[{ label: 'All statuses', value: '' }, ...STATUSES.map((value) => ({ label: value, value }))]} />
    </div>
    <DataTable columns={COLUMNS} rows={rows} selectable={false} stickyHeader="parent" caption="Invoices" empty="No invoices match" loading={loading}
      footer={!hasMore && rows.length > 0 && total}
      pager={<LoadMore shown={rows.length} noun={NOUN} hasMore={hasMore} loading={loading} onLoad={load} focusAfterAction />} />
  </DrawerSection>;
}

export function SupplierDrawer() {
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const edit = useRef<HTMLButtonElement>(null);
  return <main className="ui-app__main">
    <h1>Suppliers</h1>
    <div className="ui-app__body"><div className="ui-toolbar"><Button onClick={() => setOpen(true)}>{SUPPLIER}</Button></div></div>
    <Drawer open={open} size="xl" title={SUPPLIER} status={<Badge variant="success">Active</Badge>} initialFocusRef={edit} onClose={() => setOpen(false)}
      headerActions={<Button size="sm" ref={edit} onClick={() => setEditing(true)}>Edit terms</Button>}>
      <DrawerSection title="Details">
        <KeyValueList rows={[{ label: 'Terms', value: '30 days' }, { label: 'Credit limit', value: '€25,000.00' }, { label: 'Contact', value: 'Mira Lane' }]} />
      </DrawerSection>
      <Invoices />
    </Drawer>
    <TermsDrawer open={editing} onClose={() => setEditing(false)} />
  </main>;
}

export function TermsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Drawer open={open} title="Payment terms" onClose={onClose}
    footer={<><Button size="md" variant="ghost" onClick={onClose}>Cancel</Button><Button size="md" variant="primary" onClick={onClose}>Save</Button></>}>
    <DrawerSection title="Terms">
      <div className="ui-stack">
        <SelectField size="md" label="Payment due" defaultValue="30"><option value="14">14 days</option><option value="30">30 days</option><option value="60">60 days</option></SelectField>
        <TextField size="md" label="Credit limit" before="€" style={{ width: '9rem' }} defaultValue="25,000.00" inputMode="decimal" />
      </div>
    </DrawerSection>
  </Drawer>;
}
