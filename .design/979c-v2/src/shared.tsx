import '../../../src/index.css';
import './proto.css';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, Card, DataTable, FilterBar, NumericValue, SearchField, Segmented } from '../../../react/src';

export type Tx = { name: string; date: string; payee: string; category: string; account: string; amount: number; proposed?: string };

export const CATEGORIES = ['Sales', 'Software', 'Travel', 'Office supplies', 'Meals', 'Insurance', 'Shipping', 'Marketing', 'Equipment', 'Rent', 'Utilities', 'Training'];
export const ACCOUNTS = ['Main account', 'Card', 'Savings'];

export const TXS: Tx[] = [
  { name: 't01', date: '14 Dec', payee: 'Northwind Studio', category: 'Sales', account: 'Main account', amount: 4200 },
  { name: 't02', date: '12 Dec', payee: 'Juniper Cloud Hosting', category: '', proposed: 'Software', account: 'Main account', amount: -129 },
  { name: 't03', date: '11 Dec', payee: 'Harbor Lane Bakery', category: 'Meals', account: 'Card', amount: -38.4 },
  { name: 't04', date: '10 Dec', payee: 'Meridian Coastal Logistics', category: '', proposed: 'Shipping', account: 'Main account', amount: -612.75 },
  { name: 't05', date: '9 Dec', payee: 'Riverbend Cycles', category: 'Sales', account: 'Main account', amount: 1850 },
  { name: 't06', date: '8 Dec', payee: 'Stonegate Insurance', category: 'Insurance', account: 'Main account', amount: -240 },
  { name: 't07', date: '7 Dec', payee: 'Kestrel Print Co.', category: '', account: 'Card', amount: -318.2 },
  { name: 't08', date: '4 Dec', payee: 'City Transit Pass', category: 'Travel', account: 'Card', amount: -64 },
  { name: 't09', date: '3 Dec', payee: 'Cedar Hill Garden Supply', category: 'Office supplies', account: 'Card', amount: -92.15 },
  { name: 't10', date: '2 Dec', payee: 'Willow Park Florist', category: 'Sales', account: 'Savings', amount: 760 },
  { name: 't11', date: '2 Dec', payee: 'Orchard Lane Café', category: 'Meals', account: 'Card', amount: -21.6 },
  { name: 't12', date: '1 Dec', payee: 'Maple Court Pharmacy', category: 'Office supplies', account: 'Card', amount: -47.9 },
];
/** The same rows with every category set, for the screens that do not edit it. */
export const FILED: Tx[] = TXS.map(row => ({ ...row, category: row.category || row.proposed || 'Marketing' }));

const plain = new Intl.NumberFormat('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (value: number) => `${value < 0 ? '−' : ''}${plain.format(Math.abs(value))}`;
export const signed = (value: number) => `${value > 0 ? '+' : ''}${money(value)}`;
export const eur = (value: number) => `EUR ${money(value)}`;
export const eurAxis = (value: number) => `${Math.round(value / 100) / 10}k`;
export const Amount = ({ value, sign = true }: { value: number; sign?: boolean }) => <NumericValue value={sign ? signed(value) : money(value)} unit="EUR" />;

export const sums = (rows: Tx[]) => {
  const moneyIn = rows.filter(row => row.amount > 0).reduce((sum, row) => sum + row.amount, 0);
  const moneyOut = rows.filter(row => row.amount < 0).reduce((sum, row) => sum + row.amount, 0);
  return { moneyIn, moneyOut, net: moneyIn + moneyOut };
};

export const COLUMNS = [
  { key: 'payee', label: 'Payee', cell: 'title' as const },
  { key: 'date', label: 'Date' },
  { key: 'category', label: 'Category' },
  { key: 'account', label: 'Account' },
  { key: 'amount', label: 'Amount', num: true, render: (row: Tx) => <Amount value={row.amount} /> },
];

export const SECTIONS = [
  { href: '/home', label: 'Home', icon: 'home' },
  { href: '/transactions', label: 'Transactions', icon: 'receipt' },
  { href: '/reports', label: 'Reports', icon: 'chart' },
  { href: '/settings', label: 'Settings', icon: 'gear' },
];

export function Shell({ children, actions, tools, title = 'Transactions' }: { children: ReactNode; actions?: ReactNode; tools?: ReactNode; title?: string }) {
  return <AppShell word="Ledgerline" title={title} width="wide" pathname="/transactions" sections={SECTIONS} actions={actions} tools={tools}
    account={{ name: 'Demo Editor', email: 'editor@example.com' }} onSignOut={() => {}}>{children}</AppShell>;
}

const any = (label: string, values: string[]) => [{ label, value: '' }, ...values.map(value => ({ label: value, value }))];
export const CHIPS = [
  { id: 'category', label: 'Category', items: any('Any category', CATEGORIES) },
  { id: 'account', label: 'Account', items: any('Any account', ACCOUNTS) },
];
export const matches = (row: Tx, query: string, values: Record<string, string>) => row.payee.toLowerCase().includes(query.trim().toLowerCase())
  && (!values.category || row.category === values.category) && (!values.account || row.account === values.account);

/** The bar every variant keeps above the table: a small search field and the two chips. */
export function useBar(rows: Tx[], start: Record<string, string> = {}) {
  const [query, setQuery] = useState('');
  const [values, setValues] = useState<Record<string, string>>(start);
  const shown = rows.filter(row => matches(row, query, values));
  const search = <SearchField ariaLabel="Search transactions" placeholder="Search payees" size="sm" width="220px" value={query} onChange={event => setQuery(event.currentTarget.value)} />;
  const chips = <FilterBar label="Filters" size="sm" onClear={() => setValues({})} onChange={(id, value) => setValues(previous => ({ ...previous, [id]: value ?? '' }))}
    filters={CHIPS.map(chip => ({ ...chip, value: values[chip.id] ?? '' }))} />;
  return { shown, query, setQuery, values, setValues, search, chips, bar: <div className="ui-toolbar">{search}{chips}</div> };
}

export function Ledger({ rows, columns = COLUMNS, footer, empty, loading }: { rows: Tx[]; columns?: typeof COLUMNS | unknown[]; footer?: ReactNode; empty?: ReactNode; loading?: boolean }) {
  return <Card elevation="flat"><DataTable columns={columns as never} rows={rows} selectable={false} pager={false} scroll scrollLabel="Transactions" caption="Transactions, December 2026" footer={footer} empty={empty} loading={loading} /></Card>;
}
