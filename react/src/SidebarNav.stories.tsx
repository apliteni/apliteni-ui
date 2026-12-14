import type { Meta, StoryObj } from '@storybook/react';
import { SidebarNav, type SidebarNavBlock, type SidebarNavBookmark, type SidebarNavGroup } from './SidebarNav';
import { Icon } from './primitives/Icon';

const meta: Meta<typeof SidebarNav> = { id: 'react-sidebarnav', title: 'Components/SidebarNav', component: SidebarNav, render: args => <SidebarNav {...args} /> };
export default meta;

// A sidebar takes group labels or sub-items, never both (#843). These are the two forms.
const groups: SidebarNavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'home', icon: 'chart', label: 'Dashboard' },
      { id: 'activity', icon: 'bolt', label: 'Activity', badge: 4 },
      { id: 'inbox', icon: 'mail', label: 'Inbox', badge: { text: 12, tone: 'accent' } },
    ],
  },
  {
    label: 'Finance',
    items: [
      { id: 'revenue', icon: 'chart', label: 'Revenue' },
      { id: 'payouts', icon: 'card', label: 'Payouts' },
      { id: 'invoices', icon: 'doc', label: 'Invoices', badge: { text: 'due', tone: 'danger' } },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { id: 'members', icon: 'user', label: 'Members' },
      { id: 'keys', icon: 'key', label: 'API keys' },
      { id: 'settings', icon: 'gear', label: 'Settings', disabled: true },
    ],
  },
];
const nested: SidebarNavBlock[] = [{
  items: [
    { id: 'home', icon: 'chart', label: 'Dashboard' },
    { id: 'inbox', icon: 'mail', label: 'Inbox', badge: { text: 12, tone: 'accent' } },
    {
      id: 'payouts', icon: 'card', label: 'Payouts',
      items: [
        { id: 'payouts-pending', label: 'Pending', badge: 3 },
        { id: 'payouts-history', label: 'History' },
        { id: 'payouts-methods', label: 'Methods' },
      ],
    },
    { id: 'invoices', icon: 'doc', label: 'Invoices', badge: { text: 'due', tone: 'danger' } },
    { id: 'settings', icon: 'gear', label: 'Settings', disabled: true },
  ],
}];

const footer = <a className="ui-nav__item is-danger" href="#logout" aria-label="Sign out">
  <span className="ui-nav__ic"><Icon name="logout" /></span><span className="ui-nav__label">Sign out</span>
</a>;
// Sub-items under no group label. The current sub-item shows, and its parent is current.
export const Sidebar: StoryObj<typeof SidebarNav> = {
  args: { sections: nested, active: 'payouts-pending', 'aria-label': 'Primary', footer },
};
// Group labels over rows with no sub-items.
export const Groups: StoryObj<typeof SidebarNav> = {
  args: { sections: groups, active: 'payouts', 'aria-label': 'Primary', footer },
};
// The folded rail holds its caps, labels and counts at opacity 0, so the rail alone
// renders no text a contrast walk can judge. The vanilla gallery's specimen caption
// is what gives its own collapsed story a pair; this is that caption, in the story
// rather than a decorator, because the contrast gate calls `render` and not the
// decorators around it. The rail itself is unchanged.
export const SidebarCollapsed: StoryObj<typeof SidebarNav> = {
  args: { ...Sidebar.args, collapsed: true },
  render: args => <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
    <div className="ui-eyebrow">
      Icon-only rail. Each icon keeps its label as a tooltip.
    </div>
    <SidebarNav {...args} />
  </div>,
};
export const ActiveBadge: StoryObj<typeof SidebarNav> = {
  args: { sections: [groups[0]], active: 'inbox', 'aria-label': 'Overview' },
};
export const RouterLink: StoryObj<typeof SidebarNav> = {
  args: { ...Sidebar.args, renderLink: (item, props) => <a {...props} data-route={item.id} /> },
};
// A closed group shows the sign of a row inside it. The readout and the row's name hold the count (#965).
const syncs = { text: '3 failed syncs' };
export const GroupStatus: StoryObj<typeof SidebarNav> = {
  args: { 'aria-label': 'Primary', active: 'home', sections: [{ items: [
    ...nested[0].items.slice(0, 2),
    { id: 'workspace', icon: 'user', label: 'Workspace', status: syncs, items: [
      { id: 'members', label: 'Members' },
      { id: 'connections', label: 'Connections', status: syncs },
    ] },
  ] }] },
};

const bookmarks: SidebarNavBookmark[] = [
  { id: 'mark-late', label: 'Late payouts', href: '#late', value: '3 waiting' },
  { id: 'mark-close', label: 'Quarter close', href: '#close' },
  { id: 'mark-northwind', label: 'Northwind Traders', href: '#northwind', value: '2 open invoices' },
];
export const Bookmarks: StoryObj<typeof SidebarNav> = {
  args: { sections: groups, bookmarks, active: 'mark-late', 'aria-label': 'Primary', footer },
};
export const BookmarksEmpty: StoryObj<typeof SidebarNav> = {
  args: { sections: nested, bookmarks: [], active: 'home', 'aria-label': 'Primary' },
};
export const BookmarksCollapsed: StoryObj<typeof SidebarNav> = {
  args: { ...Bookmarks.args, collapsed: true },
  render: SidebarCollapsed.render,
};
