import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { AppShell } from './AppShell';

// The account menu's icons and external rows (#877). They stand apart from AppShell.test.tsx,
// which is at its line cap in .smells.json.
const props = { sections: [{ href: '/', label: 'Tasks', icon: 'home' }, { href: '/done', label: 'Done', icon: 'check' }], pathname: '/', title: 'Tasks', account: { name: 'Ann Lee', email: 'ann@example.com' }, onSignOut: () => {} };
afterEach(cleanup);

// A menu of words draws no glyph on its own rows, and an external row opens in a new tab
// with the external-link glyph at its end and words that say so (#877).
it('draws a menu with no icons, and marks an external row', () => {
  render(<AppShell {...props} accountItems={[{ label: 'Profile', href: '/profile' },
    { label: 'Privacy', href: 'https://example.com/privacy', external: true }]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Signed in as Ann Lee, ann@example.com' }));
  const menu = screen.getByRole('menu');
  expect(menu.querySelectorAll('.ui-dropdown__ic')).toHaveLength(0);
  const privacy = within(menu).getByRole('menuitem', { name: 'Privacy, opens in a new tab' });
  expect(privacy).toHaveAttribute('href', 'https://example.com/privacy');
  expect(privacy).toHaveAttribute('target', '_blank');
  expect(privacy).toHaveAttribute('rel', 'noopener noreferrer');
  expect(privacy.querySelector('.ui-dropdown__more svg')).not.toBeNull();
  const profile = within(menu).getByRole('menuitem', { name: 'Profile' });
  expect(profile).not.toHaveAttribute('target');
  expect(profile.querySelector('.ui-dropdown__more')).toBeNull();
  fireEvent.click(within(menu).getByRole('menuitem', { name: /^Theme/ }));
  expect(screen.getByRole('menu', { name: 'Theme' }).querySelectorAll('.ui-dropdown__ic')).toHaveLength(0);
});

// A product row with a glyph keeps the glyphs on Theme and Sign out, as before (#877).
it('keeps the glyphs of the own rows when a product row has one', () => {
  render(<AppShell {...props} accountItems={[{ label: 'Profile', href: '/profile' }, { label: 'Support', icon: 'chat', href: '/support' }]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Signed in as Ann Lee, ann@example.com' }));
  const menu = screen.getByRole('menu');
  expect(within(menu).getByRole('menuitem', { name: /^Theme/ }).querySelector('.ui-dropdown__ic')).not.toBeNull();
  expect(within(menu).getByRole('menuitem', { name: 'Sign out' }).querySelector('.ui-dropdown__ic')).not.toBeNull();
});
