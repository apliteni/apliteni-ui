import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { AppShell, type AppShellBookmark, type AppShellProps } from './AppShell';
import { Toast } from './Toast';
import { Card } from './primitives/Card';
import { Badge } from './primitives/Badge';
import { Button } from './primitives/Button';

const sections = [
  { href: '/overview', label: 'Overview', icon: 'chart' },
  { href: '/payouts', label: 'Payouts', icon: 'card' },
  { href: '/reports', label: 'Reports', icon: 'table' },
  { href: '/prefs', label: 'Preferences', icon: 'gear' },
];
const marks: AppShellBookmark[] = [
  { href: '/payouts/late', label: 'Late payouts', value: '3 waiting' },
  { href: '/reports/quarter-close', label: 'Quarter close' },
  { href: '/clients/northwind', label: 'Northwind Traders', value: '2 open invoices' },
];
const longMark = { href: '/reports/revenue-by-region', label: 'Monthly revenue by client group and delivery region' };

type Args = Partial<AppShellProps> & { start?: AppShellBookmark[] };
function Example({ start = marks, ...args }: Args) {
  const [items, setItems] = useState(start);
  const [pathname, setPathname] = useState(args.pathname ?? '/payouts');
  const title = [...sections, ...items].find(link => link.href === pathname)?.label ?? 'Payouts';
  return <Toast>
    <AppShell sections={sections} title={title} lede="Two of the four that arrived this week are waiting for a second approval."
      account={{ name: 'Ada Lovelace', email: 'ada@example.com' }} onSignOut={() => {}}
      renderLink={(link, props) => <a {...props} onClick={(event) => {
        props.onClick?.(event);
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); setPathname(link.href);
      }} />}
      {...args} pathname={pathname} bookmarks={{ items, onChange: setItems }}>
      <Card title="Payouts this week">
        <p>Four payouts arrived this week. Two wait for a second approval.</p>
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
  await userEvent.click(within(drawer).getByRole('button', { name: 'How to add' }));
  await waitFor(() => expect(within(document.body).getByRole('dialog', { name: 'Add bookmarks from each page' })).toBeVisible());
};

export const Bookmarks: Story = {};
export const Saved: Story = { args: { start: [...marks, { href: '/payouts', label: 'Payouts' }] } };
export const Opened: Story = { args: { pathname: '/payouts/late', back: { href: '/payouts', label: 'Payouts' } } };
export const Empty: Story = { args: { start: [] } };
export const Long: Story = { args: { start: [...marks, longMark] } };
export const Help: Story = { play: openHelp };
export const Folded: Story = { args: { pathname: '/payouts/late', defaultCollapsed: true } };
export const Tools: Story = { args: { lede: undefined, tools: <><Badge>v3</Badge><Button size="sm" icon="layout">Customize</Button></> } };
export const Phone: Story = { globals: phone };
export const PhoneMenu: Story = { globals: phone, play: openMenu };
export const PhoneHelp: Story = { globals: phone, args: { start: [] }, play: openMenuHelp };
