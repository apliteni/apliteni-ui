import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AppShell } from './AppShell';
import { Modal } from './Modal';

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

it('closes the menu drawer when a pick opens a dialog or signs out', async () => {
  const onSignOut = vi.fn();
  function Shell() {
    const [open, setOpen] = useState(false);
    return <AppShell {...props} onSignOut={onSignOut} accountItems={[{ label: 'Profile', onSelect: () => setOpen(true) }]}>
      <Modal open={open} title="Profile" onClose={() => setOpen(false)}><button type="button">Save</button></Modal>
    </AppShell>;
  }
  render(<Shell />);
  const pickInDrawer = async (name: string) => {
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    const drawer = screen.getByRole('dialog', { name: 'apliteni-ui' });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Signed in as Ann Lee, ann@example.com' }));
    fireEvent.click(within(drawer).getByRole('menuitem', { name }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false'));
  };
  await pickInDrawer('Profile');
  const dialogs = screen.getAllByRole('dialog');
  expect(dialogs.map(d => d.getAttribute('aria-modal'))).toEqual(['true']);
  expect(dialogs[0]).toHaveAccessibleName('Profile');
  await waitFor(() => expect(within(dialogs[0]).getByRole('button', { name: 'Save' })).toHaveFocus());
  fireEvent.keyDown(document, { key: 'Escape' });
  await waitFor(() => expect(screen.queryAllByRole('dialog')).toHaveLength(0));
  await pickInDrawer('Sign out');
  expect(onSignOut).toHaveBeenCalledOnce();
  expect(screen.queryAllByRole('dialog')).toHaveLength(0);
});
