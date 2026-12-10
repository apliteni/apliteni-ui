import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { NotificationPanel, type NotificationItem, type NotificationPanelProps } from './NotificationPanel';

const items: NotificationItem[] = [
  {
    id: 'n1', unread: true, time: '09:12',
    avatar: { personKey: 'maya', name: 'Maya Lin' },
    parts: [{ kind: 'person', text: 'Maya Lin', href: '#/members/maya' }, ' ', { kind: 'open', text: 'assigned you a review', href: '#/reviews/42' }],
    quote: '“Please look at the pricing table before the launch.”',
  },
  {
    id: 'n2', unread: true, time: '08:47',
    avatar: { personKey: 'leo', name: 'Leo Park' },
    parts: [{ kind: 'text', text: 'Your run ' }, { kind: 'open', text: 'failed', href: '#/runs/7' }],
    actions: [
      { label: 'Rerun', onClick: () => {} },
      { label: 'Dismiss', variant: 'ghost', onClick: () => {} },
    ],
  },
  {
    id: 'n3', unread: false, time: 'Yesterday',
    avatar: { personKey: 'ana', name: 'Ana Fox' },
    parts: [{ kind: 'person', text: 'Ana Fox', href: '#/members/ana' }, ' replied to ', { kind: 'open', text: 'your comment', href: '#/posts/9' }],
  },
  {
    id: 'n4', unread: false, time: 'Mon', gone: true,
    avatar: { personKey: 'kim', name: 'Kim Ortiz' },
    parts: [{ kind: 'open', text: 'A deleted post', href: '#/posts/3' }],
  },
];

// The bell sits at the end of the canvas, as it does in a top bar, so the panel hangs
// left from it and stays on the canvas. The panel is absolutely placed.
const Stage = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 24, minHeight: 460 }}>
    {children}
  </div>
);

const meta: Meta<typeof NotificationPanel> = {
  title: 'Components/Notification panel',
  id: 'react-notification-panel',
  component: NotificationPanel,
  args: { items },
};
export default meta;
type Story = StoryObj<typeof NotificationPanel>;

const open = (args: NotificationPanelProps) => <Stage><NotificationPanel {...args} defaultOpen /></Stage>;

export const Small: Story = { args: { size: 'sm' }, render: (args) => open(args) };
export const Medium: Story = { args: { size: 'md' }, render: (args) => open(args) };
export const Empty: Story = { args: { items: [] }, render: (args) => open(args) };
export const FailedLoad: Story = {
  args: { items: [], error: { message: 'Notifications did not load.', onRetry: () => {} } },
  render: (args) => open(args),
};
export const Closed: Story = {
  render: (args) => <Stage><NotificationPanel {...args} /></Stage>,
};
