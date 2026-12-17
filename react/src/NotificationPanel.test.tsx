import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { NotificationPanel, type NotificationItem } from './NotificationPanel';

afterEach(() => { cleanup(); vi.useRealTimers(); });

const member = { kind: 'person', text: 'Maya Lin', href: '#/members/maya' } as const;
const open = { kind: 'open', text: 'assigned you a review', href: '#/reviews/42' } as const;

const items: NotificationItem[] = [
  {
    id: 'n1', unread: true, time: '09:12',
    avatar: { personKey: 'maya', name: 'Maya Lin' },
    parts: [member, ' ', open],
  },
  {
    id: 'n2', unread: false, time: 'Yesterday',
    avatar: { personKey: 'leo', name: 'Leo Park' },
    parts: [{ kind: 'text', text: 'Your run ' }, { kind: 'open', text: 'failed', href: '#/runs/7' }],
  },
  {
    id: 'n3', unread: true, time: 'Mon', gone: true,
    avatar: { personKey: 'ana', name: 'Ana Fox' },
    parts: [{ kind: 'open', text: 'A deleted post', href: '#/posts/9' }],
  },
];

const renderPanel = (props: Partial<Parameters<typeof NotificationPanel>[0]> = {}) =>
  render(<NotificationPanel items={items} defaultOpen {...props} />);

const openLink = () => screen.getAllByRole('link').find((l) => l.classList.contains('ui-notes__link--open'))!;

it('marks a row read and closes when the object opens', () => {
  const onOpen = vi.fn();
  renderPanel({ onOpen });
  const link = openLink();
  const row = link.closest('li')!;
  expect(row).toHaveClass('is-unread');
  fireEvent.click(link);
  expect(onOpen).toHaveBeenCalledWith(items[0]);
  expect(row).not.toHaveClass('is-unread');
  expect(link.closest('.ui-dropdown')).not.toHaveClass('open');
});

it('keeps a row unread when the person opens', () => {
  const onOpenActor = vi.fn();
  renderPanel({ onOpenActor });
  const person = screen.getAllByRole('link').find((l) => l.classList.contains('ui-notes__link--person'))!;
  fireEvent.click(person);
  expect(onOpenActor).toHaveBeenCalledWith(items[0]);
  expect(person.closest('li')).toHaveClass('is-unread');
});

it('opens the object from free row space and marks the row read', () => {
  const onOpen = vi.fn();
  renderPanel({ onOpen });
  const row = screen.getAllByRole('listitem')[0];
  fireEvent.click(row);
  expect(onOpen).toHaveBeenCalledWith(items[0]);
  expect(row).not.toHaveClass('is-unread');
  expect(row.closest('.ui-dropdown')).not.toHaveClass('open');
});

it('renders an unread row bold and a read row in the normal weight, with no dot', () => {
  const { container } = renderPanel();
  const rows = screen.getAllByRole('listitem');
  expect(rows[0]).toHaveClass('is-unread');
  expect(rows[1]).not.toHaveClass('is-unread');
  expect(rows[0].querySelector('.ui-notes__link')).toHaveClass('ui-notes__link--person');
  expect(rows[1].querySelector('.ui-notes__link')).toHaveClass('ui-notes__link--open');
  expect(container.querySelector('.ui-dot')).toBeNull();
});

it('shows a gone object as plain text with no link', () => {
  renderPanel();
  const gone = screen.getAllByRole('listitem')[2];
  expect(gone.textContent).toContain('A deleted post');
  expect(gone.querySelector('a')).toBeNull();
});

it('archives a row and restores it on Undo', () => {
  vi.useFakeTimers();
  const onArchive = vi.fn();
  const onArchiveUndo = vi.fn();
  renderPanel({ onArchive, onArchiveUndo });
  const first = screen.getAllByRole('listitem')[0];
  fireEvent.click(within(first as HTMLElement).getByRole('button', { name: 'Archive' }));
  expect(onArchive).toHaveBeenCalledWith(items[0]);
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  const undo = screen.getByRole('button', { name: 'Undo' });
  fireEvent.click(undo);
  expect(onArchiveUndo).toHaveBeenCalledWith(items[0]);
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  act(() => vi.advanceTimersByTime(260));
});

it('keeps the focus on the other toast action when an Undo restores a notification by default', () => {
  vi.useFakeTimers();
  renderPanel();
  const archive = () => within(screen.getAllByRole('listitem')[0] as HTMLElement).getByRole('button', { name: 'Archive' });
  fireEvent.click(archive());
  fireEvent.click(archive());
  const undos = screen.getAllByRole('button', { name: 'Undo' });
  expect(undos).toHaveLength(2);
  // Undo the newer toast: its dismissal hands the focus to the older toast's Undo.
  undos[1].focus();
  fireEvent.click(undos[1]);
  expect(undos[0]).toHaveFocus();
  act(() => vi.advanceTimersByTime(260));
});

it('empties the panel after the Remove all confirm', () => {
  const onRemoveAll = vi.fn();
  renderPanel({ onRemoveAll });
  fireEvent.click(screen.getByRole('button', { name: 'Remove all' }));
  const modal = screen.getByRole('alertdialog');
  expect(within(modal).getByText('Remove all 3 notifications?')).toBeInTheDocument();
  fireEvent.click(within(modal).getByRole('button', { name: 'Remove all' }));
  expect(onRemoveAll).toHaveBeenCalled();
  expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  expect(screen.getByText('No notifications')).toBeInTheDocument();
});

it('names the confirm for one row with Remove all', () => {
  render(<NotificationPanel items={[items[0]]} defaultOpen />);
  fireEvent.click(screen.getByRole('button', { name: 'Remove all' }));
  const modal = screen.getByRole('alertdialog');
  expect(within(modal).getByText('Remove all 1 notification?')).toBeInTheDocument();
});

it('puts the focus on the panel after Remove all when the app asks', () => {
  renderPanel({ focusAfterAction: true });
  const removeAll = screen.getByRole('button', { name: 'Remove all' });
  removeAll.focus();
  fireEvent.click(removeAll);
  const modal = screen.getByRole('alertdialog');
  fireEvent.click(within(modal).getByRole('button', { name: 'Remove all' }));
  expect(document.activeElement).toBe(screen.getByRole('dialog'));
});

it('moves the focus to the panel after Remove all by default', () => {
  renderPanel();
  const removeAll = screen.getByRole('button', { name: 'Remove all' });
  removeAll.focus();
  fireEvent.click(removeAll);
  const modal = screen.getByRole('alertdialog');
  fireEvent.click(within(modal).getByRole('button', { name: 'Remove all' }));
  expect(document.activeElement).toBe(screen.getByRole('dialog'));
});

it('keeps the panel behind the confirm when it is cancelled', () => {
  renderPanel();
  fireEvent.click(screen.getByRole('button', { name: 'Remove all' }));
  const modal = screen.getByRole('alertdialog');
  fireEvent.click(within(modal).getByRole('button', { name: 'Keep notifications' }));
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
});

it('names the trigger with its unread count', () => {
  renderPanel({ defaultOpen: false });
  expect(screen.getByRole('button', { name: 'Notifications, 2 unread' })).toHaveAttribute('aria-expanded', 'false');
});

it('names a count above 99 as 99+ unread', () => {
  const many = Array.from({ length: 120 }, (_, i) => ({ id: `m${i}`, unread: true, parts: ['run'] }));
  render(<NotificationPanel items={many} defaultOpen={false} />);
  expect(screen.getByRole('button', { name: 'Notifications, 99+ unread' })).toBeInTheDocument();
});

it('has no axe violations when open', async () => {
  renderPanel();
  const result = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  expect(result.violations).toEqual([]);
});
