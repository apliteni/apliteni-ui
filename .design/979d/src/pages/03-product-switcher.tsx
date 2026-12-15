import { useState } from 'react';
import { icon } from '@apliteni/apliteni-ui';
import { AccountMenu, Button, Card, DataTable, Dropdown, EmptyState, NavTabs, NumericValue, TopBar, ViewSwitch } from '../../../../react/src';
import { NewDot } from '../../../../react/src/primitives/StatusDot';
import { mount, useVariant } from '../shared';

type Row = { name: string; first: string; second: string; amount: string };
type Section = { id: string; label: string; heads: [string, string, string]; rows: [string, string, string][] };
type Product = { id: string; label: string; sections: Section[]; isNew?: boolean };

const BANKING: Product = { id: 'banking', label: 'Banking', sections: [
  { id: 'home', label: 'Home', heads: ['Account', 'Updated', 'Balance'], rows: [['Main account', 'Today', '18,420.55'], ['Savings', '11 Dec', '42,000.00'], ['Tax reserve', '1 Dec', '9,310.20']] },
  { id: 'accounts', label: 'Accounts', heads: ['Account', 'Kind', 'Balance'], rows: [['Main account', 'Current', '18,420.55'], ['Savings', 'Deposit', '42,000.00'], ['Tax reserve', 'Deposit', '9,310.20']] },
  { id: 'payments', label: 'Payments', heads: ['Payee', 'Sent', 'Amount'], rows: [['Harbor Print', '14 Dec', '412.00'], ['Northside Rent', '1 Dec', '1,200.00'], ['Linden Supplies', '28 Nov', '86.40']] },
] };
const INVOICES: Product = { id: 'invoices', label: 'Invoices', sections: [
  { id: 'home', label: 'Home', heads: ['Invoice', 'Due', 'Amount'], rows: [['Atlas Studio', '18 Dec', '2,400.00'], ['Marlow Cafe', '21 Dec', '640.00'], ['Pine Street Clinic', '2 Jan', '1,150.00']] },
  { id: 'invoices', label: 'Invoices', heads: ['Customer', 'Sent', 'Amount'], rows: [['Atlas Studio', '4 Dec', '2,400.00'], ['Marlow Cafe', '7 Dec', '640.00'], ['Pine Street Clinic', '12 Dec', '1,150.00']] },
  { id: 'customers', label: 'Customers', heads: ['Customer', 'Last invoice', 'Unpaid'], rows: [['Atlas Studio', '4 Dec', '2,400.00'], ['Marlow Cafe', '7 Dec', '640.00'], ['Pine Street Clinic', '12 Dec', '1,150.00']] },
] };
const PAYROLL: Product = { id: 'payroll', label: 'Payroll', isNew: true, sections: [] };
const EXPENSES: Product = { id: 'expenses', label: 'Expenses', sections: [
  { id: 'home', label: 'Home', heads: ['Expense', 'Paid', 'Amount'], rows: [['Train to Porto', '12 Dec', '64.00'], ['Team lunch', '9 Dec', '118.30'], ['Printer paper', '3 Dec', '27.90']] },
  { id: 'receipts', label: 'Receipts', heads: ['Receipt', 'Added', 'Amount'], rows: [['Train to Porto', '12 Dec', '64.00'], ['Team lunch', '10 Dec', '118.30'], ['Printer paper', '3 Dec', '27.90']] },
] };
const CARDS: Product = { id: 'cards', label: 'Cards', sections: [
  { id: 'home', label: 'Home', heads: ['Card', 'Last used', 'Spent'], rows: [['Office card', 'Today', '842.15'], ['Travel card', '12 Dec', '311.00'], ['Online card', '8 Dec', '96.99']] },
  { id: 'limits', label: 'Limits', heads: ['Card', 'Resets', 'Limit'], rows: [['Office card', '1 Jan', '2,000.00'], ['Travel card', '1 Jan', '1,500.00'], ['Online card', '1 Jan', '500.00']] },
] };
const TAXES: Product = { id: 'taxes', label: 'Taxes', sections: [
  { id: 'home', label: 'Home', heads: ['Return', 'Due', 'To pay'], rows: [['VAT, quarter 4', '20 Jan', '3,870.00'], ['Income tax, quarter 4', '30 Jan', '2,140.00'], ['Annual summary', '28 Feb', '0.00']] },
  { id: 'returns', label: 'Returns', heads: ['Return', 'Filed', 'Paid'], rows: [['VAT, quarter 3', '18 Oct', '3,512.40'], ['Income tax, quarter 3', '19 Oct', '1,980.00'], ['VAT, quarter 2', '17 Jul', '3,204.10']] },
] };

const SETS: Record<string, Product[]> = { a: [BANKING, INVOICES, PAYROLL], b: [BANKING, INVOICES, EXPENSES, CARDS, TAXES, PAYROLL] };

const columns = ([first, second, amount]: Section['heads']) => [
  { key: 'first' as const, label: first, cell: 'title' as const },
  { key: 'second' as const, label: second },
  { key: 'amount' as const, label: amount, num: true, render: (row: Row) => <NumericValue value={row.amount} unit="€" /> },
];

function ProductPage({ product, onStart }: { product: Product; onStart: () => void }) {
  const [section, setSection] = useState('home');
  const sections = product.sections.length ? product.sections : [{ id: 'overview', label: 'Overview' }];
  const open = product.sections.find((item) => item.id === section) ?? product.sections[0];
  return <main className="ui-app__main proto-page proto-suite">
    <NavTabs aria-label={`${product.label} sections`} items={sections} active={open?.id ?? 'overview'}
      renderLink={(item, props) => <a {...props} onClick={() => setSection(item.id)} />} />
    <h1>{open ? open.label : product.label}</h1>
    <div className="ui-app__body">
      {open
        ? <Card elevation="flat"><DataTable columns={columns(open.heads)} selectable={false} pager={false} scroll scrollLabel={open.label}
          rows={open.rows.map(([first, second, amount], i) => ({ name: `${open.id}-${i}`, first, second, amount }))} /></Card>
        : <EmptyState variant="first-run" art="invoices" level={2} title="Pay your team from Banking"
          sub="Payroll works out each payslip and sends the salaries from your Main account on pay day."
          actions={<><Button variant="primary" onClick={onStart}>Set up Payroll</Button><Button variant="secondary">Read more</Button></>} />}
    </div>
  </main>;
}

function App() {
  const variant = useVariant(['a', 'b']);
  const [current, setCurrent] = useState('banking');
  const [seen, setSeen] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const products = SETS[variant].map((item) => item.id === 'payroll' && started
    ? { ...item, sections: [{ id: 'home', label: 'Home', heads: ['Employee', 'Pay day', 'Net pay'] as Section['heads'], rows: [] }] } : item);
  const product = products.find((item) => item.id === current)!;
  const fresh = (item: Product) => item.isNew ? !seen.includes(item.id) : undefined;
  const go = (id: string) => { setCurrent(id); setSeen((list) => list.includes(id) ? list : [...list, id]); };
  const switcher = variant === 'a'
    ? <ViewSwitch label="Product" active={current} items={products.map(({ id, label }) => ({ id, label }))}
      renderLink={(item, props) => <a {...props} onClick={() => go(item.id)}>{item.label}<NewDot isNew={fresh(products.find((p) => p.id === item.id)!)} /></a>} />
    : <div className="vsw">
      <Dropdown variant="select" triggerClass="vsw__btn" panelClass="vsw__menu" selectedValue={current} chevron={false}
        ariaLabel={`Product — ${product.label}`}
        triggerContent={<><span className="cur">{product.label}</span><span className="car" aria-hidden="true" /></>}
        items={products.map((item) => ({ label: item.label, value: item.id, selected: item.id === current }))}
        row={(item, props) => <div {...props} className={`${props.className} vopt`}>
          <span className="vname">{item.label}<NewDot isNew={fresh(products.find((p) => p.id === item.value)!)} /></span>
          <span className="vtick" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon('check') }} />
        </div>}
        onSelect={(picked) => { if (picked != null) go(String(picked)); }} />
    </div>;
  return <>
    <TopBar className="proto-bar" word="Business" brandHref="#" view={switcher} account={<AccountMenu name="Dana Reyes" email="dana@example.com" />} />
    <ProductPage key={`${variant}-${current}-${started}`} product={product} onStart={() => setStarted(true)} />
  </>;
}

mount(App);
