import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { AppShell, type AppShellBookmark, type AppShellProps } from './AppShell';
import { Toast } from './Toast';
import { Card } from './primitives/Card';
import { Badge } from './primitives/Badge';
import { Button } from './primitives/Button';
import { DataTable, type Column } from './DataTable';
import { FilterBar } from './FilterBar';
import { SearchField } from './SearchField';

const sections = [
  { href: '/overview', label: 'Overview', icon: 'chart' },
  { href: '/campaigns', label: 'Campaigns', icon: 'card' },
  { href: '/reports', label: 'Reports', icon: 'table' },
  { href: '/agents', label: 'Access & agents', icon: 'user' },
  { href: '/prefs', label: 'Preferences', icon: 'gear' },
];
const marks: AppShellBookmark[] = [
  { href: '/payouts/late', label: 'Late payouts', value: '3 waiting' },
  { href: '/reports/quarter-close', label: 'Quarter close' },
  { href: '/clients/northwind', label: 'Northwind Traders', value: '2 open invoices' },
];
const longMark = { href: '/reports/revenue-by-region', label: 'Monthly revenue by client group and delivery region' };
const manyMarks: AppShellBookmark[] = [...marks,
  ...['Globex', 'Initech', 'Umbrella', 'Hooli', 'Stark Industries', 'Wayne Enterprises', 'Acme', 'Soylent', 'Tyrell']
    .map(name => ({ href: `/clients/${name.toLowerCase().replace(/ /g, '-')}`, label: name }))];

const rows = [
  { name: 'Northwind Traders', day: '2026-09-11', net: '4,200.00', status: 'Paid' },
  { name: 'Globex', day: '2026-09-10', net: '860.00', status: 'Pending' },
  { name: 'Initech', day: '2026-09-09', net: '1,975.50', status: 'Pending' },
  { name: 'Umbrella', day: '2026-09-08', net: '312.40', status: 'Paid' },
];
const columns: Column<typeof rows[number]>[] = [
  { key: 'name', label: 'Client' },
  { key: 'day', label: 'Arrival' },
  { key: 'net', label: 'Net (EUR)', num: true },
  { key: 'status', label: 'Status', render: (row) =>
    <Badge variant={row.status === 'Paid' ? 'success' : 'warning'}>{row.status}</Badge> },
];
const status = { id: 'status', label: 'Status', items: [{ label: 'Any status', value: '' }, { label: 'Paid', value: 'Paid' }, { label: 'Pending', value: 'Pending' }] };

type Args = Partial<AppShellProps> & { start?: AppShellBookmark[] };
function Example({ start = marks, ...args }: Args) {
  const [items, setItems] = useState(start);
  const [pathname, setPathname] = useState(args.pathname ?? '/reports');
  const [query, setQuery] = useState('');
  const [state, setState] = useState('');
  const term = query.trim().toLowerCase();
  const shown = rows.filter(row => (!state || row.status === state) && row.name.toLowerCase().includes(term));
  const title = items.find(link => link.href === pathname)?.label ?? 'Payouts';
  return <Toast>
    <AppShell sections={sections} title={title} word="Finance" lede="Two of the four that arrived this week are waiting for a second approval."
      account={{ name: 'Ada Lovelace', email: 'ada@apliteni.com' }} onSignOut={() => {}}
      renderLink={(link, props) => <a {...props} onClick={(event) => {
        props.onClick?.(event);
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); setPathname(link.href);
      }} />}
      {...args} pathname={pathname} bookmarks={{ items, onChange: setItems }}>
      <div className="ui-toolbar">
        <SearchField ariaLabel="Search payouts" placeholder="Client" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
        <FilterBar filters={[{ ...status, value: state }]} label="Payout filters"
          onChange={(_, value) => setState(value ?? '')} onClear={() => setState('')} />
      </div>
      <Card title="Payouts this week">
        <DataTable columns={columns} rows={shown} selectable={false} pager={false} dense zebra hover={false} scrollLabel="Payouts" />
      </Card>
      <Card title="What the width does">
        <p>This screen is the <b>{args.width === 'wide' ? 'wide' : 'centered'}</b> column. The wide column fills the well; the centered one is capped and sits in the middle of it.</p>
      </Card>
    </AppShell>
  </Toast>;
}

const desktop = { viewport: { value: 'desktop', isRotated: false } };
const phone = { viewport: { value: 'phone', isRotated: false } };
const meta: Meta<Args> = {
  id: 'react-appshell-bookmarks',
  title: 'Components/AppShell bookmarks',
  parameters: { layout: 'fullscreen', viewport: { options: {
    phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
    desktop: { name: 'Desktop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
  } } },
  render: (args) => <Example {...args} />,
  globals: desktop,
};
export default meta;
type Story = StoryObj<Args>;

const openMenu: Story['play'] = async ({ canvasElement }) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Menu' }));
  await expect(within(document.body).getByRole('dialog')).toBeVisible();
};
const openHelp: Story['play'] = async ({ canvasElement }) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'How to add' }));
  await waitFor(() => expect(within(document.body).getByRole('dialog', { name: 'Add bookmarks from each page' })).toBeVisible());
};
const openMenuHelp: Story['play'] = async (context) => {
  await openMenu!(context);
  const drawer = within(document.body).getByRole('dialog');
  await waitFor(() => expect(drawer.contains(document.activeElement)).toBe(true));
  await userEvent.click(await within(drawer).findByRole('button', { name: 'How to add' }));
  await waitFor(() => expect(within(document.body).getByRole('dialog', { name: 'Add bookmarks from each page' })).toBeVisible());
};

export const Bookmarks: Story = {};
export const Saved: Story = { args: { start: [...marks, { href: '/reports', label: 'Payouts' }] } };
export const Opened: Story = { args: { pathname: '/payouts/late', back: { href: '/payouts', label: 'Payouts' } } };
export const Empty: Story = { args: { start: [] } };
export const Long: Story = { args: { start: [...marks, longMark] } };
export const Many: Story = { args: { start: manyMarks } };
export const Help: Story = { play: openHelp };
export const Folded: Story = { args: { pathname: '/payouts/late', defaultCollapsed: true } };
export const Tools: Story = { args: { lede: undefined, tools: <><Badge>v3</Badge><Button size="sm" icon="layout">Customize</Button></> } };
export const Phone: Story = { globals: phone };
export const PhoneMenu: Story = { globals: phone, play: openMenu };
export const PhoneHelp: Story = { globals: phone, args: { start: [] }, play: openMenuHelp };
