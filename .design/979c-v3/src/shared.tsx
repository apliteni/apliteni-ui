import '../../../src/index.css';
import './proto.css';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Card, DataTable, NumericValue } from '../../../react/src';

export type Tx = { name: string; day: number; payee: string; category: string; proposed?: string; account: string; method: string; amount: number; status?: 'Failed' | 'Blocked'; file?: string };

export const CATEGORIES = ['Sales', 'Software', 'Travel', 'Office supplies', 'Meals', 'Insurance', 'Shipping', 'Marketing', 'Equipment', 'Rent', 'Taxes', 'Training'];
export const ACCOUNTS = ['Main account', 'Savings'];
export const METHODS = ['Bank transfer', 'Card', 'Card refund', 'Direct debit'];

export const TXS: Tx[] = [
  { name: 't01', day: 30, payee: 'City Tax Office', category: '', proposed: 'Taxes', account: 'Main account', method: 'Direct debit', amount: -2480 },
  { name: 't02', day: 27, payee: 'Harbor Print', category: '', account: 'Main account', method: 'Card', amount: -310, status: 'Failed' },
  { name: 't03', day: 25, payee: 'Corner Bakery', category: '', account: 'Main account', method: 'Card refund', amount: 86.5 },
  { name: 't04', day: 24, payee: 'Meridian Coastal Logistics', category: '', proposed: 'Shipping', account: 'Main account', method: 'Bank transfer', amount: -1240 },
  { name: 't05', day: 21, payee: 'Lena Ortiz Design Studio and Partners', category: '', account: 'Savings', method: 'Bank transfer', amount: -900 },
  { name: 't06', day: 20, payee: 'Juniper Cloud Hosting', category: 'Software', account: 'Main account', method: 'Direct debit', amount: -80, status: 'Blocked' },
  { name: 't07', day: 18, payee: 'Riverbend Cycles', category: 'Sales', account: 'Main account', method: 'Bank transfer', amount: 1850 },
  { name: 't08', day: 16, payee: 'Stonegate Insurance', category: 'Insurance', account: 'Main account', method: 'Direct debit', amount: -240, file: 'policy-2026.pdf' },
  { name: 't09', day: 12, payee: 'Northwind Studio', category: 'Sales', account: 'Main account', method: 'Bank transfer', amount: 4200, file: 'invoice-0412.pdf' },
  { name: 't10', day: 10, payee: 'Kestrel Print Co.', category: 'Office supplies', account: 'Main account', method: 'Card', amount: -318.2 },
  { name: 't11', day: 6, payee: 'City Transit Pass', category: 'Travel', account: 'Main account', method: 'Card', amount: -64 },
  { name: 't12', day: 4, payee: 'Willow Park Florist', category: 'Sales', account: 'Savings', method: 'Bank transfer', amount: 760 },
  { name: 't13', day: 3, payee: 'Harbor Lane Bakery', category: 'Meals', account: 'Main account', method: 'Card', amount: -38.4 },
  { name: 't14', day: 2, payee: 'Cedar Hill Garden Supply', category: 'Office supplies', account: 'Main account', method: 'Card', amount: -92.15 },
];
export const FILED: Tx[] = TXS.map(row => ({ ...row, category: row.category || row.proposed || 'Marketing' }));
export const dateOf = (row: Tx) => `${row.day} Nov`;

const plain = new Intl.NumberFormat('en-IE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (value: number) => `${value < 0 ? '−' : ''}${plain.format(Math.abs(value))}`;
export const signed = (value: number) => `${value > 0 ? '+' : ''}${money(value)}`;
export const eur = (value: number) => `EUR ${money(value)}`;
export const eurAxis = (value: number) => `${value < 0 ? '−' : ''}${Math.abs(Math.round(value / 100) / 10)}k`;
export const Amount = ({ value, sign = true }: { value: number; sign?: boolean }) => <NumericValue value={sign ? signed(value) : money(value)} unit="EUR" />;

export const sums = (rows: Tx[]) => {
  const moneyIn = rows.filter(row => row.amount > 0).reduce((sum, row) => sum + row.amount, 0);
  const moneyOut = rows.filter(row => row.amount < 0).reduce((sum, row) => sum + row.amount, 0);
  return { moneyIn, moneyOut, net: moneyIn + moneyOut };
};

export const COLUMNS = [
  { key: 'date', label: 'Date', render: dateOf },
  { key: 'payee', label: 'To or from', cell: 'title' as const },
  { key: 'category', label: 'Category' },
  { key: 'amount', label: 'Amount', num: true, render: (row: Tx) => <Amount value={row.amount} /> },
];

const read = (allowed: string[]) => {
  const key = location.hash.slice(1);
  return allowed.includes(key) ? key : allowed[0];
};

export function useVariant(allowed: string[] = ['a']) {
  const [variant, setVariant] = useState(() => read(allowed));
  useEffect(() => {
    const onHash = () => setVariant(read(allowed));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [allowed]);
  return variant;
}

export function Page({ title, tools, children }: { title: string; tools?: ReactNode; children: ReactNode }) {
  return <main className="ui-app__main proto-page">
    {tools ? <div className="ui-app__title-row"><h1>{title}</h1><div className="ui-app__tools">{tools}</div></div> : <h1>{title}</h1>}
    <div className="ui-app__body">{children}</div>
  </main>;
}

export function Ledger({ rows, columns = COLUMNS, footer, empty }: { rows: Tx[]; columns?: unknown[]; footer?: ReactNode; empty?: ReactNode }) {
  return <Card elevation="flat"><DataTable columns={columns as never} rows={rows} selectable={false} pager={false} scroll scrollLabel="Transactions"
    caption="Transactions, November 2026" footer={footer} empty={empty} /></Card>;
}

export const mount = (App: ComponentType) => createRoot(document.getElementById('root')!).render(<App />);
