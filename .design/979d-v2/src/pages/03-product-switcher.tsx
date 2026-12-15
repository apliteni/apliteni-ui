import { useState } from 'react';
import { AppShell, Button, Card, DataTable, Dropdown, EmptyState, NumericValue, Segmented } from '../../../../react/src';
import { mount, useVariant } from '../shared';

type Row = { name: string; first: string; second: string; amount: string };
type Section = { id: string; label: string; icon: string; heads: [string, string, string]; rows: [string, string, string][] };
type Product = { id: string; label: string; icon: string; sections: Section[]; isNew?: boolean };

const BANKING: Product = { id: 'banking', label: 'Banking', icon: 'bank', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Account', 'Updated', 'Balance'], rows: [['Main account', 'Today', '18,420.55'], ['Savings', '11 Dec', '42,000.00'], ['Tax reserve', '1 Dec', '9,310.20']] },
  { id: 'accounts', label: 'Accounts', icon: 'wallet', heads: ['Account', 'Kind', 'Balance'], rows: [['Main account', 'Current', '18,420.55'], ['Savings', 'Deposit', '42,000.00'], ['Tax reserve', 'Deposit', '9,310.20']] },
  { id: 'payments', label: 'Payments', icon: 'transfer', heads: ['Payee', 'Sent', 'Amount'], rows: [['Harbor Print', '14 Dec', '412.00'], ['Northside Rent', '1 Dec', '1,200.00'], ['Linden Supplies', '28 Nov', '86.40']] },
] };
const INVOICES: Product = { id: 'invoices', label: 'Invoices', icon: 'doc', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Invoice', 'Due', 'Amount'], rows: [['Atlas Studio', '18 Dec', '2,400.00'], ['Marlow Cafe', '21 Dec', '640.00'], ['Pine Street Clinic', '2 Jan', '1,150.00']] },
  { id: 'invoices', label: 'Invoices', icon: 'doc', heads: ['Customer', 'Sent', 'Amount'], rows: [['Atlas Studio', '4 Dec', '2,400.00'], ['Marlow Cafe', '7 Dec', '640.00'], ['Pine Street Clinic', '12 Dec', '1,150.00']] },
  { id: 'customers', label: 'Customers', icon: 'user', heads: ['Customer', 'Last invoice', 'Unpaid'], rows: [['Atlas Studio', '4 Dec', '2,400.00'], ['Marlow Cafe', '7 Dec', '640.00'], ['Pine Street Clinic', '12 Dec', '1,150.00']] },
] };
// Why: the kit AppShell draws no sidebar for one destination, so the new product has 2 sections from the start.
const PAYROLL: Product = { id: 'payroll', label: 'Payroll', icon: 'wallet', isNew: true, sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Pay run', 'Pay day', 'Net pay'], rows: [['December salaries', '30 Dec', '7,480.00']] },
  { id: 'employees', label: 'Employees', icon: 'user', heads: ['Employee', 'Pay day', 'Net pay'], rows: [['Mira Costa', '30 Dec', '2,640.00'], ['Jon Albrecht', '30 Dec', '2,310.00'], ['Tessa Lind', '30 Dec', '2,530.00']] },
] };
const EXPENSES: Product = { id: 'expenses', label: 'Expenses', icon: 'receipt', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Expense', 'Paid', 'Amount'], rows: [['Train to Porto', '12 Dec', '64.00'], ['Team lunch', '9 Dec', '118.30'], ['Printer paper', '3 Dec', '27.90']] },
  { id: 'receipts', label: 'Receipts', icon: 'receipt', heads: ['Receipt', 'Added', 'Amount'], rows: [['Train to Porto', '12 Dec', '64.00'], ['Team lunch', '10 Dec', '118.30'], ['Printer paper', '3 Dec', '27.90']] },
] };
const CARDS: Product = { id: 'cards', label: 'Cards', icon: 'card', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Card', 'Last used', 'Spent'], rows: [['Office card', 'Today', '842.15'], ['Travel card', '12 Dec', '311.00'], ['Online card', '8 Dec', '96.99']] },
  { id: 'limits', label: 'Limits', icon: 'shield', heads: ['Card', 'Resets', 'Limit'], rows: [['Office card', '1 Jan', '2,000.00'], ['Travel card', '1 Jan', '1,500.00'], ['Online card', '1 Jan', '500.00']] },
] };
const TAXES: Product = { id: 'taxes', label: 'Taxes', icon: 'sheet', sections: [
  { id: 'home', label: 'Home', icon: 'home', heads: ['Return', 'Due', 'To pay'], rows: [['VAT, quarter 4', '20 Jan', '3,870.00'], ['Income tax, quarter 4', '30 Jan', '2,140.00'], ['Annual summary', '28 Feb', '0.00']] },
  { id: 'returns', label: 'Returns', icon: 'sheet', heads: ['Return', 'Filed', 'Paid'], rows: [['VAT, quarter 3', '18 Oct', '3,512.40'], ['Income tax, quarter 3', '19 Oct', '1,980.00'], ['VAT, quarter 2', '17 Jul', '3,204.10']] },
] };

const SETS: Record<string, Product[]> = { a: [BANKING, INVOICES, PAYROLL], b: [BANKING, INVOICES, EXPENSES, CARDS, TAXES, PAYROLL] };

const columns = ([first, second, amount]: Section['heads']) => [
  { key: 'first' as const, label: first, cell: 'title' as const },
  { key: 'second' as const, label: second },
  { key: 'amount' as const, label: amount, num: true, render: (row: Row) => <NumericValue value={row.amount} unit="€" /> },
];

function App() {
  const variant = useVariant(['a', 'b']);
  const [path, setPath] = useState('/banking/home');
  const [seen, setSeen] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const products = SETS[variant];
  const [, productId, sectionId] = path.split('/');
  const product = products.find((item) => item.id === productId) ?? products[0];
  const section = product.sections.find((item) => item.id === sectionId) ?? product.sections[0];
  const fresh = (item: Product) => item.isNew ? !seen.includes(item.id) : undefined;
  const go = (id: string) => { setPath(`/${id}/home`); setSeen((list) => list.includes(id) ? list : [...list, id]); };
  const setUp = product.id !== 'payroll' || started;
  const switcher = variant === 'a'
    ? <Segmented label="Product" size="sm" block value={product.id} onChange={go}
      options={products.map((item) => ({ value: item.id, label: item.label, icon: item.icon, isNew: fresh(item) }))} />
    : <Dropdown variant="select" ariaLabel="Product" selectedValue={product.id}
      items={products.map((item) => ({ label: item.label, value: item.id, icon: item.icon, selected: item.id === product.id, ...(fresh(item) && { badge: 'New' }) }))}
      onSelect={(picked) => { if (picked != null) go(String(picked)); }} />;
  return <AppShell word="Business" brandHref="#" pathname={`/${product.id}/${section.id}`} title={setUp ? section.label : product.label}
    sections={product.sections.map((item) => ({ href: `/${product.id}/${item.id}`, label: item.label, icon: item.icon }))}
    renderLink={(link, props) => <a {...props} onClick={(event) => { props.onClick?.(event); event.preventDefault(); setPath(link.href); }} />}
    bandControl={switcher} account={{ name: 'Dana Reyes', email: 'dana@example.com' }} onSignOut={() => {}}>
    {setUp
      ? <Card elevation="flat"><DataTable key={`${product.id}-${section.id}`} columns={columns(section.heads)} selectable={false} pager={false} scroll scrollLabel={section.label}
        rows={section.rows.map(([first, second, amount], i) => ({ name: `${section.id}-${i}`, first, second, amount }))} /></Card>
      : <EmptyState variant="first-run" art="invoices" level={2} title="Pay your team from Banking"
        sub="Payroll works out each payslip and sends the salaries from your Main account on pay day."
        actions={<><Button variant="primary" onClick={() => setStarted(true)}>Set up Payroll</Button><Button variant="secondary">Read more</Button></>} />}
  </AppShell>;
}

mount(App);
