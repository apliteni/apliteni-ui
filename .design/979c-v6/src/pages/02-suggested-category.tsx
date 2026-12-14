import { useState } from 'react';
import { Avatar, Badge, Button, Card, DataTable, Icon, ProposedValue, sortTableRows, type TableSort } from '../../../../react/src';
import { Amount, CATEGORIES, dateOf, mount, Page, TXS, useVariant, type Tx } from '../shared';

const ITEMS = CATEGORIES.map(label => ({ label, value: label }));
const GLYPHS: Record<string, string> = { 'Bank transfer': 'transfer', Card: 'card', 'Card refund': 'arrowRight', 'Direct debit': 'arrowLeft' };
const ACCOUNT_NUMBERS: Record<string, string> = { 'Main account': '4821', Savings: '7730' };

function App() {
  useVariant();
  const [rows, setRows] = useState(TXS.slice(0, 8));
  const [sort, setSort] = useState<TableSort<Tx>>({ key: 'day', dir: -1 });
  const set = (name: string, change: Partial<Tx>) => setRows(now => now.map(row => (row.name === name ? { ...row, ...change } : row)));
  const columns = [
    { key: 'day', label: 'Date', sortable: true, render: dateOf },
    { key: 'payee', label: 'To or from', cell: 'title' as const, render: (row: Tx) => <span className="proto-party">
      <Avatar name={row.payee} /><a href="#a">{row.payee}</a>{row.status && <Badge variant="danger">{row.status}</Badge>}
    </span> },
    { key: 'amount', label: 'Amount', num: true, render: (row: Tx) => <Amount value={row.amount} /> },
    { key: 'account', label: 'Account', render: (row: Tx) => `${row.account} ••${ACCOUNT_NUMBERS[row.account]}` },
    { key: 'method', label: 'Method', render: (row: Tx) => <span className="proto-method"><Icon name={GLYPHS[row.method]} />{row.method}</span> },
    { key: 'category', label: 'Category', width: '232px', render: (row: Tx) => <span className="proto-cell"><ProposedValue applyVariant="ghost" ariaLabel={`Category of ${row.payee}`} items={ITEMS}
      value={row.category || undefined} proposed={row.proposed} onChange={value => set(row.name, { category: String(value ?? '') })} onDismiss={() => set(row.name, { proposed: undefined })} /></span> },
    { key: 'file', label: 'Attachment', cell: 'act' as const, render: (row: Tx) => (row.file ? <a href="#a">{row.file}</a>
      : <span className="proto-cell proto-cell--end"><Button variant="link" size="sm" icon="plus" aria-label={`Add an attachment to ${row.payee}`} onClick={() => set(row.name, { file: 'receipt.pdf' })}>Add</Button></span>) },
  ];
  return <Page title="Transactions">
    <Card elevation="flat"><DataTable columns={columns} rows={sortTableRows(rows, sort)} sort={sort} onSortChange={setSort} selectable={false} pager={false} rowState={row => (row.status ? 'dead' : undefined)}
      scroll scrollLabel="Transactions" caption="Transactions, November 2026" /></Card>
  </Page>;
}

mount(App);
