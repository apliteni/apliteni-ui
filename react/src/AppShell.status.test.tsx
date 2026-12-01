import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { AppShell } from './AppShell';

// A row's status in the shell. These tests stand apart from AppShell.test.tsx, which is at its
// line cap in .smells.json.
const shell = { title: 'Payouts', account: { name: 'Demo User', email: 'demo@example.com' }, onSignOut: () => {} };
afterEach(cleanup);

// A status on a group row and on a sub-item, in both layouts and the phone menu (#965).
it.each(['topbar', 'rail'] as const)('names and signs a closed group with its status in the %s layout', (layout) => {
  const syncs = { text: '3 failed syncs' };
  const flagged = [{ href: '/', label: 'Overview', icon: 'home' }, { href: '/payouts', label: 'Payouts', icon: 'card', status: syncs, items: [
    { href: '/payouts/pending', label: 'Pending', count: 3, status: syncs }, { href: '/payouts/history', label: 'History' }] }];
  render(<AppShell {...shell} layout={layout} sections={flagged} pathname="/overview" />);
  for (const name of ['Sections', 'Menu sections']) {
    if (name === 'Menu sections') fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    const nav = within(screen.getByRole('navigation', { name }));
    const group = nav.getByRole('button', { name: 'Payouts, 3 failed syncs' });
    expect(group.querySelector('.ui-nav__sign')).not.toBeNull();
    expect(group).toHaveAttribute('aria-expanded', 'false');
  }
  // The first tap on a flagged row in the menu opens its readout and keeps the menu open.
  const menu = within(screen.getByRole('navigation', { name: 'Menu sections' }));
  fireEvent.click(menu.getByRole('button', { name: 'Payouts, 3 failed syncs' }));
  const row = menu.getByRole('link', { name: /^Pending.*, 3 failed syncs$/ });
  const down = new Event('pointerdown', { bubbles: true });
  Object.defineProperty(down, 'pointerType', { value: 'touch' });
  fireEvent(row, down);
  fireEvent.touchStart(row);
  fireEvent.touchEnd(row);
  fireEvent.click(row);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(row.closest('.ui-tip-host')!.querySelector('.ui-tip')).toHaveClass('is-open');
});
