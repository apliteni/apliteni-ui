import { useState } from 'react';
import { Segmented } from '../Segmented';
import { EmptyState } from '../EmptyState';
import { Button } from '../primitives/Button';
import { BandFrame, BandTable, type Heads, type Rows } from './band-frame';

type Section = { id: string; label: string; icon: string; heads: Heads; rows: Rows };
type Product = { id: string; label: string; icon: string; sections: Section[]; isNew?: boolean };

const BANKING: Product = { id: 'banking', label: 'Banking', icon: 'bank', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Account', 'Updated', 'Balance'], rows: [['Main account', 'Today', '18,420.55'], ['Savings', '11 Dec', '42,000.00'], ['Tax reserve', '1 Dec', '9,310.20']] },
  { id: 'accounts', label: 'Accounts', icon: 'wallet', heads: ['Account', 'Kind', 'Balance'], rows: [['Main account', 'Current', '18,420.55'], ['Savings', 'Deposit', '42,000.00'], ['Tax reserve', 'Deposit', '9,310.20']] },
  { id: 'payments', label: 'Payments', icon: 'transfer', heads: ['Payee', 'Sent', 'Amount'], rows: [['Harbor Print', '14 Dec', '412.00'], ['Northside Rent', '1 Dec', '1,200.00'], ['Linden Supplies', '28 Nov', '86.40']] },
] };
const INVOICES: Product = { id: 'invoices', label: 'Invoices', icon: 'doc', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Invoice', 'Due', 'Amount'], rows: [['Atlas Studio', '18 Dec', '2,400.00'], ['Marlow Cafe', '21 Dec', '640.00'], ['Pine Street Clinic', '2 Jan', '1,150.00']] },
  { id: 'customers', label: 'Customers', icon: 'user', heads: ['Customer', 'Last invoice', 'Unpaid'], rows: [['Atlas Studio', '4 Dec', '2,400.00'], ['Marlow Cafe', '7 Dec', '640.00'], ['Pine Street Clinic', '12 Dec', '1,150.00']] },
] };
const PAYROLL: Product = { id: 'payroll', label: 'Payroll', icon: 'wallet', isNew: true, sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Pay run', 'Pay day', 'Net pay'], rows: [['December salaries', '30 Dec', '7,480.00']] },
  { id: 'employees', label: 'Employees', icon: 'user', heads: ['Employee', 'Pay day', 'Net pay'], rows: [['Mira Costa', '30 Dec', '2,640.00'], ['Jon Albrecht', '30 Dec', '2,310.00'], ['Tessa Lind', '30 Dec', '2,530.00']] },
] };
const EXPENSES: Product = { id: 'expenses', label: 'Expenses', icon: 'receipt', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Expense', 'Paid', 'Amount'], rows: [['Train to Porto', '12 Dec', '64.00'], ['Team lunch', '9 Dec', '118.30'], ['Printer paper', '3 Dec', '27.90']] },
  { id: 'receipts', label: 'Receipts', icon: 'receipt', heads: ['Receipt', 'Added', 'Amount'], rows: [['Train to Porto', '12 Dec', '64.00'], ['Team lunch', '10 Dec', '118.30']] },
] };
const CARDS: Product = { id: 'cards', label: 'Cards', icon: 'card', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Card', 'Last used', 'Spent'], rows: [['Office card', 'Today', '842.15'], ['Travel card', '12 Dec', '311.00'], ['Online card', '8 Dec', '96.99']] },
  { id: 'limits', label: 'Limits', icon: 'shield', heads: ['Card', 'Resets', 'Limit'], rows: [['Office card', '1 Jan', '2,000.00'], ['Travel card', '1 Jan', '1,500.00']] },
] };
const TAXES: Product = { id: 'taxes', label: 'Taxes', icon: 'sheet', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Return', 'Due', 'To pay'], rows: [['VAT, quarter 4', '20 Jan', '3,870.00'], ['Income tax, quarter 4', '30 Jan', '2,140.00']] },
  { id: 'returns', label: 'Returns', icon: 'sheet', heads: ['Return', 'Filed', 'Paid'], rows: [['VAT, quarter 3', '18 Oct', '3,512.40'], ['VAT, quarter 2', '17 Jul', '3,204.10']] },
] };

const SETS = { 3: [BANKING, INVOICES, PAYROLL], 6: [BANKING, INVOICES, EXPENSES, CARDS, TAXES, PAYROLL] };

export type ProductSwitchProps = {
  products?: keyof typeof SETS;
  defaultProduct?: string;
  onProduct?: (product: string) => void;
};

export function ProductSwitch({ products = 3, defaultProduct = 'banking', onProduct }: ProductSwitchProps) {
  const list = SETS[products];
  const [path, setPath] = useState(`/${defaultProduct}/home`);
  const [seen, setSeen] = useState([defaultProduct]);
  const [started, setStarted] = useState(false);
  const [, productId, sectionId] = path.split('/');
  const product = list.find((item) => item.id === productId) ?? list[0];
  const section = product.sections.find((item) => item.id === sectionId) ?? product.sections[0];
  const setUp = product.id !== PAYROLL.id || started;
  const go = (id: string) => {
    setPath(`/${id}/home`);
    setSeen((ids) => (ids.includes(id) ? ids : [...ids, id]));
    onProduct?.(id);
  };
  const tiles = <Segmented label="Product" size="sm" block value={product.id} onChange={go}
    options={list.map((item) => ({ value: item.id, label: item.label, icon: item.icon, isNew: item.isNew ? !seen.includes(item.id) : undefined }))} />;
  return <BandFrame word="Business" pathname={`/${product.id}/${section.id}`} title={setUp ? section.label : product.label}
    sections={product.sections.map((item) => ({ href: `/${product.id}/${item.id}`, label: item.label, icon: item.icon }))}
    bandControl={tiles} onPath={setPath}>
    {setUp
      ? <BandTable id={`${product.id}-${section.id}`} label={section.label} heads={section.heads} rows={section.rows} />
      : <EmptyState variant="first-run" art="invoices" level={2} title="Pay your team from Banking"
        sub="Payroll works out each payslip and sends the salaries from your Main account on pay day."
        actions={<><Button variant="primary" onClick={() => setStarted(true)}>Set up Payroll</Button><Button variant="secondary">Read more</Button></>} />}
  </BandFrame>;
}
