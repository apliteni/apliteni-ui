import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../src/index.css';
import { AppShell } from '../../../react/src/AppShell';
import { DataTable, type Column } from '../../../react/src/DataTable';
import { EmptyState } from '../../../react/src/EmptyState';
import { Card } from '../../../react/src/primitives/Card';
import { Toast, useToast } from '../../../react/src/Toast';
import { GROUP, MarkControl, MarksContext } from './marks';
import './proto.css';

type Order = { id: string; customer: string; due: string; amount: string };
type Page = { title: string; back?: string; table?: string; orders?: Order[]; customers?: boolean };

const CUSTOMERS = ['Pine Street Cafe', 'Lakeside Books and Stationery', 'Harbor Lane Bakery', 'Cedar Hill Garden Supply',
  'Maple Court Pharmacy', 'Old Mill Hardware', 'Riverbend Cycles', 'Stonegate Print Shop', 'Willow Park Florist',
  'Northfield Pet Supply', 'Quarry Road Auto Parts', 'Elm Square Optics', 'Foxglove Yarn and Fabric', 'Copper Kettle Tea House',
  'Birchwood Music School', 'Sunny Slope Dairy', 'Marsh End Boatyard', 'Highfield Toy Store', 'Ivy Bridge Dental Lab',
  'Juniper Court Catering', 'Kestrel Hill Outfitters', 'Larkspur Lane Bookbinding', 'Meadow View Vet Clinic', 'Orchard Row Wine Shop'];
const OPEN_ORDERS = [1, 3, 0, 2];
const slug = (name: string) => `/customers/${name.toLowerCase().replaceAll(' ', '-')}`;
const orders = CUSTOMERS.flatMap((customer, at) => Array.from({ length: OPEN_ORDERS[at % OPEN_ORDERS.length] }, (_, n): Order => ({
  id: `SO-${2100 + at * 7 + n}`, customer, due: `${String(4 + ((at * 5 + n * 9) % 24)).padStart(2, '0')} Dec 2026`,
  amount: (180 + ((at * 137 + n * 59) % 900)).toFixed(2),
})));

const pages: Record<string, Page> = {
  '/': { title: 'Home' },
  '/customers': { title: 'Customers', table: 'All customers', customers: true },
  '/orders': { title: 'Orders', table: 'Open orders', orders },
  '/orders/late': { title: 'Late orders', back: '/orders', table: 'Orders past their due date', orders: orders.filter(order => order.due < '08') },
  '/invoices': { title: 'Invoices' },
  '/invoices/open': { title: 'Open invoices', back: '/invoices' },
  '/reports': { title: 'Reports' },
  '/reports/quarter-close': { title: 'Quarter close', back: '/reports' },
  '/reports/revenue-by-group': { title: 'Monthly revenue by customer group and delivery region', back: '/reports' },
  ...Object.fromEntries(CUSTOMERS.map(name => [slug(name), { title: name, back: '/customers', table: 'Open orders', orders: orders.filter(order => order.customer === name) }])),
};
const count = (name: string) => orders.filter(order => order.customer === name).length;
const openOrders = (total: number) => total === 0 ? 'No open orders' : total === 1 ? '1 open order' : `${total} open orders`;
const values = Object.fromEntries(CUSTOMERS.map(name => [slug(name), openOrders(count(name))]));

const sections = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/customers', label: 'Customers', icon: 'user' },
  { href: '/orders', label: 'Orders', icon: 'doc' },
  { href: '/invoices', label: 'Invoices', icon: 'receipt' },
  { href: '/reports', label: 'Reports', icon: 'chart' },
];
const BASE = ['/invoices/open', '/orders/late', '/reports/quarter-close', slug(CUSTOMERS[1])];
const OPEN_PAGE = slug(CUSTOMERS[0]);
const STATES: Record<string, { marks: string[]; pathname?: string; help?: boolean; menu?: boolean }> = {
  list: { marks: BASE },
  'learn-open': { marks: BASE, help: true, menu: true },
  added: { marks: [...BASE, OPEN_PAGE] },
  empty: { marks: [], menu: true },
  opened: { marks: BASE, pathname: '/orders/late' },
  long: { marks: [...BASE, '/reports/revenue-by-group'], menu: true },
  many: { marks: [...BASE.slice(0, 3), ...CUSTOMERS.slice(1, 22).map(slug)], menu: true },
  menu: { marks: BASE, menu: true },
};

const orderColumns: Column<Order>[] = [
  { key: 'id', label: 'Order' },
  { key: 'customer', label: 'Customer' },
  { key: 'due', label: 'Due' },
  { key: 'amount', label: 'Amount (EUR)', num: true },
];
type Customer = { name: string; open: number };
const customerColumns: Column<Customer>[] = [
  { key: 'name', label: 'Customer', render: row => <a href={slug(row.name)}>{row.name}</a> },
  { key: 'open', label: 'Open orders', num: true },
];

function Body({ page }: { page: Page }) {
  if (page.customers) return <Card title={page.table}>
    <DataTable columns={customerColumns} rows={CUSTOMERS.map(name => ({ name, open: count(name) }))} selectable={false} pager={false} scrollLabel={page.table} />
  </Card>;
  if (page.orders?.length) return <Card title={page.table}>
    <DataTable columns={page.back === '/customers' ? orderColumns.filter(column => column.key !== 'customer') : orderColumns} rows={page.orders}
      selectable={false} pager={false} scrollLabel={page.table} />
  </Card>;
  if (page.orders) return <EmptyState title="No open orders" sub="New orders of this customer show here." icon="" />;
  return <EmptyState variant="not-yet-built" />;
}

function Screen({ state }: { state: string }) {
  const start = STATES[state] ?? STATES.list;
  const [marks, setMarks] = useState(start.marks);
  const [pathname, setPathname] = useState(start.pathname ?? OPEN_PAGE);
  const [help, setHelp] = useState(Boolean(start.help));
  const toast = useToast();
  const page = pages[pathname];
  const saved = marks.includes(pathname);

  useEffect(() => {
    const menu = document.querySelector<HTMLButtonElement>('.ui-app__menu');
    if (start.menu && menu?.getClientRects().length) menu.click();
  }, [start]);

  const toggle = () => {
    if (!saved) return setMarks([...marks, pathname]);
    const at = marks.indexOf(pathname);
    setMarks(marks.filter(mark => mark !== pathname));
    toast({ title: 'Bookmark removed', timer: 8, action: { label: 'Undo',
      onClick: () => setMarks(now => now.includes(pathname) ? now : [...now.slice(0, at), pathname, ...now.slice(at)]) } });
  };
  const follow = (event: MouseEvent) => {
    const href = (event.target as Element).closest('a')?.getAttribute('href');
    if (!href?.startsWith('/')) return;
    event.preventDefault();
    if (pages[href]) setPathname(href);
  };
  const context = useMemo(() => ({ values, pathname, help, setHelp }), [pathname, help]);

  return <MarksContext.Provider value={context}>
    <div onClick={follow}>
      <AppShell word="Fernhill" pathname={pathname} title={page.title} onNavigate={item => { if (item.href && pages[item.href]) setPathname(item.href); }}
        groups={[{ label: '', sections }, { label: GROUP, sections: marks.map(href => ({ href, label: pages[href].title, icon: 'bookmark' })) }]}
        back={page.back ? { href: page.back, label: pages[page.back].title } : undefined}
        tools={<MarkControl saved={saved} onToggle={toggle} />}
        account={{ name: 'Dana Reyes', email: 'dana@example.com' }} onSignOut={() => {}}>
        <Body page={page} />
      </AppShell>
    </div>
  </MarksContext.Provider>;
}

function App() {
  const read = () => location.hash.slice(1) || 'list';
  const [load, setLoad] = useState({ state: read(), run: 0 });
  useEffect(() => {
    const reload = () => setLoad(now => ({ state: read(), run: now.run + 1 }));
    window.addEventListener('hashchange', reload);
    return () => window.removeEventListener('hashchange', reload);
  }, []);
  return <Toast key={load.run}><Screen state={load.state} /></Toast>;
}

const html = document.documentElement;
const keepTheme = () => {
  const theme = html.getAttribute('data-theme');
  if (theme && html.getAttribute('data-theme-choice') !== 'auto' && html.getAttribute('data-theme-choice') !== theme) html.setAttribute('data-theme-choice', theme);
};
keepTheme();
new MutationObserver(keepTheme).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
createRoot(document.getElementById('root')!).render(<App />);
