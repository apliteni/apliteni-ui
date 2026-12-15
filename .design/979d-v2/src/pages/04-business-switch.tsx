import { useState } from 'react';
import { AppShell, Button, Card, DataTable, Dropdown, EmptyState, NumericValue, Segmented } from '../../../../react/src';
import { mount, useVariant } from '../shared';

type Row = { name: string; first: string; second: string; amount: string };
type Table = [string, string, string][];
type Section = { id: string; label: string; icon: string; heads: [string, string, string] };
type Product = { id: string; label: string; icon: string; sections: Section[]; isNew?: boolean };
type Business = { id: string; label: string; tables: Record<string, Table> };

const BANKING: Product = { id: 'banking', label: 'Banking', icon: 'bank', sections: [
  { id: 'accounts', label: 'Accounts', icon: 'wallet', heads: ['Account', 'Kind', 'Balance'] },
  { id: 'payments', label: 'Payments', icon: 'transfer', heads: ['Payee', 'Sent', 'Amount'] },
] };
const INVOICES: Product = { id: 'invoices', label: 'Invoices', icon: 'doc', sections: [
  { id: 'invoices', label: 'Invoices', icon: 'doc', heads: ['Customer', 'Due', 'Amount'] },
  { id: 'customers', label: 'Customers', icon: 'user', heads: ['Customer', 'Last invoice', 'Unpaid'] },
] };
// Why: the kit AppShell draws no sidebar for one destination, so the new product has 2 sections from the start.
const PAYROLL: Product = { id: 'payroll', label: 'Payroll', icon: 'wallet', isNew: true, sections: [
  { id: 'runs', label: 'Pay runs', icon: 'calendar', heads: ['Pay run', 'Pay day', 'Net pay'] },
  { id: 'employees', label: 'Employees', icon: 'user', heads: ['Employee', 'Pay day', 'Net pay'] },
] };
const PRODUCTS = [BANKING, INVOICES, PAYROLL];

const BUSINESSES: Business[] = [
  { id: 'bakery', label: 'Linden Bakery', tables: {
    accounts: [['Main account', 'Current', '18,420.55'], ['Savings', 'Deposit', '42,000.00'], ['Tax reserve', 'Deposit', '9,310.20']],
    payments: [['Harbor Print', '14 Dec', '412.00'], ['Northside Rent', '1 Dec', '1,200.00'], ['Mill Road Flour', '28 Nov', '86.40']],
    invoices: [['Atlas Studio', '18 Dec', '2,400.00'], ['Marlow Hotel', '21 Dec', '640.00']],
    customers: [['Atlas Studio', '4 Dec', '2,400.00'], ['Marlow Hotel', '7 Dec', '640.00']],
    runs: [['December salaries', '30 Dec', '7,480.00']],
    employees: [['Mira Costa', '30 Dec', '2,640.00'], ['Jon Albrecht', '30 Dec', '2,310.00'], ['Tessa Lind', '30 Dec', '2,530.00']],
  } },
  { id: 'wholesale', label: 'Linden Wholesale', tables: {
    accounts: [['Main account', 'Current', '61,075.10'], ['Supplier account', 'Current', '12,640.00']],
    payments: [['Mill Road Flour', '12 Dec', '5,310.00'], ['Quay Transport', '9 Dec', '940.00']],
    invoices: [['Linden Bakery', '20 Dec', '3,180.00'], ['Pine Street Cafe', '27 Dec', '1,265.50'], ['Marlow Hotel', '3 Jan', '4,020.00']],
    customers: [['Linden Bakery', '6 Dec', '3,180.00'], ['Pine Street Cafe', '13 Dec', '1,265.50'], ['Marlow Hotel', '20 Dec', '4,020.00']],
    runs: [['December salaries', '30 Dec', '11,920.00']],
    employees: [['Omar Reed', '30 Dec', '3,050.00'], ['Lena Fischer', '30 Dec', '2,870.00']],
  } },
  { id: 'cafe', label: 'Pine Street Cafe', tables: {
    accounts: [['Main account', 'Current', '4,902.35'], ['Tips', 'Current', '318.00'], ['Tax reserve', 'Deposit', '2,150.00']],
    payments: [['Linden Wholesale', '13 Dec', '1,265.50'], ['Pine Street Rent', '1 Dec', '1,850.00']],
    invoices: [['Harbor Print', '19 Dec', '280.00']],
    customers: [['Harbor Print', '5 Dec', '280.00']],
    runs: [['December salaries', '30 Dec', '4,410.00']],
    employees: [['Ivo Marsh', '30 Dec', '2,180.00'], ['Sara Pohl', '30 Dec', '2,230.00']],
  } },
];

const columns = ([first, second, amount]: Section['heads']) => [
  { key: 'first' as const, label: first, cell: 'title' as const },
  { key: 'second' as const, label: second },
  { key: 'amount' as const, label: amount, num: true, render: (row: Row) => <NumericValue value={row.amount} unit="€" /> },
];

function App() {
  const variant = useVariant(['a', 'b', 'c']);
  const [businessId, setBusinessId] = useState('bakery');
  const [path, setPath] = useState('/banking/accounts');
  const [seen, setSeen] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const business = BUSINESSES.find((item) => item.id === businessId)!;
  const [, productId, sectionId] = path.split('/');
  const product = (variant === 'b' && PRODUCTS.find((item) => item.id === productId)) || BANKING;
  const section = product.sections.find((item) => item.id === sectionId) ?? product.sections[0];
  const setUp = product.id !== 'payroll' || started;
  const go = (id: string) => { setPath(`/${id}`); setSeen((list) => list.includes(id) ? list : [...list, id]); };
  const businesses = (size?: 'sm') => <Dropdown variant="select" ariaLabel="Business" size={size} align={size ? 'end' : 'start'} selectedValue={business.id}
    items={BUSINESSES.map((item) => ({ label: item.label, value: item.id, selected: item.id === business.id }))}
    onSelect={(picked) => { if (picked != null) setBusinessId(String(picked)); }} />;
  const products = <Segmented label="Product" size="sm" block value={product.id} onChange={go}
    options={PRODUCTS.map((item) => ({ value: item.id, label: item.label, icon: item.icon, isNew: item.isNew ? !seen.includes(item.id) : undefined }))} />;
  return <AppShell word={variant === 'b' ? 'Business' : 'Banking'} brandHref="#" pathname={`/${product.id}/${section.id}`} title={setUp ? section.label : product.label}
    sections={product.sections.map((item) => ({ href: `/${product.id}/${item.id}`, label: item.label, icon: item.icon }))}
    renderLink={(link, props) => <a {...props} onClick={(event) => { props.onClick?.(event); event.preventDefault(); setPath(link.href); }} />}
    bandControl={variant === 'a' ? businesses() : variant === 'b' ? <div className="proto-head">{businesses()}{products}</div> : undefined}
    tools={variant === 'c' ? businesses('sm') : undefined}
    account={{ name: 'Dana Reyes', email: 'dana@example.com' }} onSignOut={() => {}}>
    {setUp
      ? <Card elevation="flat"><DataTable key={`${business.id}-${section.id}`} columns={columns(section.heads)} selectable={false} pager={false} scroll scrollLabel={section.label}
        rows={business.tables[section.id].map(([first, second, amount], i) => ({ name: `${section.id}-${i}`, first, second, amount }))} /></Card>
      : <EmptyState variant="first-run" art="invoices" level={2} title="Pay your team from Banking"
        sub={`Payroll works out each payslip and sends the salaries from the Main account of ${business.label} on pay day.`}
        actions={<><Button variant="primary" onClick={() => setStarted(true)}>Set up Payroll</Button><Button variant="secondary">Read more</Button></>} />}
  </AppShell>;
}

mount(App);
