// DOM semantics, state and Escape; browser captures cover appearance.
import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TopBar, ViewSwitch, VersionSwitcher, AccountMenu, type Version } from './TopBar';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const VERSIONS: Version[] = [
  { value: 'a2', label: 'phoenix.2026.002', badge: 'live' },
  { value: 'a1', label: 'phoenix.2026.001', badge: 'archive' },
];
const VIEWS = [{ id: 'deck', label: 'Deck' }, { id: 'text', label: 'Text' }];

it('places brand first, then the slots after the spacer, as the vanilla band does', () => {
  const { container } = render(<TopBar word="Strategy" view={<ViewSwitch items={VIEWS} active="deck" />}
    version={<span data-slot="version" />} theme={<span data-slot="theme" />} account={<span data-slot="account" />} />);
  const inner = container.querySelector('.topbar > .topbar__in')!;
  const kids = [...inner.children].map((el) => el.getAttribute('data-slot') || el.className.split(' ')[0]);
  expect(kids).toEqual(['brand', 'dtsw', 'spacer', 'version', 'theme', 'account']);
  expect(screen.getByRole('link', { name: 'Apliteni Strategy' })).toHaveAttribute('href', '/');
});
it('draws the signed-out bar when no account is given', () => {
  const { container } = render(<TopBar />);
  expect(container.querySelector('.acct')).toBeNull();
});
it('adds the reading class and goes away on scroll down, back on scroll up', () => {
  const { container } = render(<TopBar reading hideOnScroll />);
  const bar = container.querySelector('header')!;
  expect(bar).toHaveClass('topbar', 'topbar--reading');
  Object.defineProperty(bar, 'offsetHeight', { value: 52, configurable: true });
  let y = 0;
  Object.defineProperty(window, 'scrollY', { get: () => y, configurable: true });
  y = 200;
  fireEvent.scroll(window);
  expect(bar).toHaveClass('is-away');
  y = 100;
  fireEvent.scroll(window);
  expect(bar).not.toHaveClass('is-away');
});
it('drops the away state when hideOnScroll turns off while the bar is away', () => {
  let y = 0;
  Object.defineProperty(window, 'scrollY', { get: () => y, configurable: true });
  const { container, rerender } = render(<TopBar reading hideOnScroll />);
  const bar = container.querySelector('header')!;
  Object.defineProperty(bar, 'offsetHeight', { value: 52, configurable: true });
  y = 200;
  fireEvent.scroll(window);
  expect(bar).toHaveClass('is-away');
  rerender(<TopBar reading hideOnScroll={false} />);
  expect(bar).not.toHaveClass('is-away');
});
it('closes an open menu when the bar goes away', () => {
  let y = 0;
  Object.defineProperty(window, 'scrollY', { get: () => y, configurable: true });
  render(<TopBar reading hideOnScroll account={<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" defaultOpen />} />);
  const bar = document.querySelector('header')!;
  Object.defineProperty(bar, 'offsetHeight', { value: 52, configurable: true });
  const avatar = screen.getByRole('button', { name: 'AL Account' });
  expect(avatar).toHaveAttribute('aria-expanded', 'true');
  y = 200;
  fireEvent.scroll(window);
  expect(bar).toHaveClass('is-away');
  expect(avatar).toHaveAttribute('aria-expanded', 'false');
});
it('takes a brand of the caller and forwards native attributes', () => {
  render(<TopBar id="bar" className="mine" brand={<b>Mine</b>} />);
  expect(document.getElementById('bar')).toHaveClass('topbar', 'mine');
  expect(screen.queryByRole('link', { name: /Apliteni/ })).toBeNull();
});

it('marks only the current view and names the group', () => {
  render(<ViewSwitch items={VIEWS} active="text" />);
  const group = screen.getByRole('group', { name: 'View' });
  expect(group).toHaveClass('dtsw', 'on');
  expect(within(group).getByRole('link', { name: 'Text' })).toHaveAttribute('aria-current', 'page');
  expect(within(group).getByRole('link', { name: 'Text' })).toHaveClass('cur');
  expect(within(group).getByRole('link', { name: 'Deck' })).not.toHaveAttribute('aria-current');
  expect(within(group).getByRole('link', { name: 'Deck' })).toHaveAttribute('href', '#deck');
});
it('hands the link props to a router link', async () => {
  const user = userEvent.setup();
  const seen: string[] = [];
  render(<ViewSwitch items={VIEWS} active="deck" renderLink={(item, props) =>
    <a {...props} onClick={(e) => { e.preventDefault(); seen.push(item.id); }} />} />);
  await user.click(screen.getByRole('link', { name: 'Text' }));
  expect(seen).toEqual(['text']);
});

function Version2() {
  const [v, setV] = useState('a2');
  return <VersionSwitcher versions={VERSIONS} value={v} onChange={setV} />;
}
it('shows only the value on the button, with no "version:" prefix', () => {
  render(<Version2 />);
  const button = screen.getByRole('button', { name: 'Version — phoenix.2026.002' });
  expect(button).toHaveTextContent(/^phoenix\.2026\.002$/);
  expect(button).toHaveClass('vsw__btn');
});
it('ticks the selected version in the open menu and moves the tick on a pick', async () => {
  const user = userEvent.setup();
  render(<Version2 />);
  await user.click(screen.getByRole('button', { name: /Version/ }));
  const list = screen.getByRole('listbox');
  const rows = within(list).getAllByRole('option');
  expect(rows[0]).toHaveAttribute('aria-selected', 'true');
  expect(rows[0].querySelector('.vtick')).not.toBeNull();
  expect(rows[0]).toHaveClass('is-selected');
  expect(rows[1]).not.toHaveClass('is-selected');
  expect(rows[0]).toHaveTextContent('Live');
  expect(rows[1]).toHaveTextContent('Archive');
  await user.click(rows[1]);
  expect(screen.getByRole('button', { name: 'Version — phoenix.2026.001' })).toBeInTheDocument();
});

it('keeps the version tick on the controlled value when the parent rejects a pick', async () => {
  const user = userEvent.setup();
  const picks: string[] = [];
  render(<VersionSwitcher versions={VERSIONS} value="a2" onChange={(value) => picks.push(value)} />);
  await user.click(screen.getByRole('button', { name: 'Version — phoenix.2026.002' }));
  await user.click(within(screen.getByRole('listbox')).getByRole('option', { name: /phoenix.2026.001/ }));
  expect(picks).toEqual(['a1']);
  expect(screen.getByRole('button', { name: 'Version — phoenix.2026.002' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Version — phoenix.2026.002' }));
  const rows = within(screen.getByRole('listbox')).getAllByRole('option');
  expect(rows[0]).toHaveAttribute('aria-selected', 'true');
  expect(rows[1]).toHaveAttribute('aria-selected', 'false');
});

it('keeps the vanilla version panel and row structure', () => {
  const { container } = render(<VersionSwitcher versions={VERSIONS} value="a2" defaultOpen />);
  expect(container.querySelector('.vsw__menu')).toBeInTheDocument();
  expect(container.querySelector('.vsw__menu .vopt .vname')).toHaveTextContent('phoenix.2026.002');
  expect(container.querySelector('.vsw__menu .vopt .vmeta')).toBeNull();
  expect(container.querySelectorAll('.vsw__menu .vopt')).toHaveLength(2);
  expect(container.querySelector('.vsw__menu .vopt .vtick')).toBeInTheDocument();
});
it('hangs the version menu from the given edge', () => {
  const { container } = render(<VersionSwitcher versions={VERSIONS} value="a2" align="end" defaultOpen />);
  expect(container.querySelector('.vsw__menu')).toHaveClass('is-end');
  expect(render(<VersionSwitcher versions={VERSIONS} value="a2" defaultOpen />).container.querySelector('.vsw__menu')).not.toHaveClass('is-end');
});

it('opens the account menu from the avatar, with the reader, the pages and Sign out', async () => {
  const user = userEvent.setup();
  const out = vi.fn();
  render(<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" onSignOut={out} />);
  const avatar = screen.getByRole('button', { name: 'AL Account' });
  expect(avatar.getAttribute('aria-label')!.startsWith(avatar.textContent!.trim())).toBe(true);
  expect(avatar.textContent!.trim()).toBe('AL');
  await user.click(avatar);
  const menu = screen.getByRole('menu');
  expect(within(menu).getByText('Ada Lovelace')).toBeInTheDocument();
  expect(within(menu).getByText('ada@apliteni.com')).toBeInTheDocument();
  expect(within(menu).getByRole('menuitem', { name: 'Preferences' })).toHaveAttribute('href', '#prefs');
  expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).not.toHaveAttribute('href');
  await user.click(within(menu).getByRole('menuitem', { name: 'Sign out' }));
  expect(out).toHaveBeenCalledTimes(1);
});

it('keeps the account head, one current-page mark and the kit menu row', () => {
  const { container } = render(<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" current="access" defaultOpen />);
  const panel = container.querySelector('.amenu')!;
  expect(panel.querySelector('.ahead .avatar')).toHaveTextContent('AL');
  expect(panel.querySelector('.ahead .anm')).toHaveTextContent('Ada Lovelace');
  expect(panel.querySelector('.ahead .aem')).toHaveTextContent('ada@apliteni.com');
  expect(panel.querySelectorAll('a.cur')).toHaveLength(1);
  expect(within(panel as HTMLElement).getByRole('menuitem', { name: 'Access & agents' })).toHaveClass('cur');
  // The kit row draws the hover fill and the inward ring, so no row keeps its own (#824).
  expect(panel.querySelectorAll('a.ui-dropdown__item')).toHaveLength(3);
});
it('keeps a disabled account page inert and without a destination', () => {
  const onSelect = vi.fn();
  render(<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" defaultOpen onSelect={onSelect}
    items={[{ label: 'Unavailable page', value: 'unavailable', href: '#unavailable', disabled: true }]} />);
  const row = screen.getByRole('menuitem', { name: 'Unavailable page' });
  expect(row).toHaveAttribute('aria-disabled', 'true');
  expect(row).toHaveClass('is-disabled');
  expect(row).not.toHaveAttribute('href');
  fireEvent.click(row);
  expect(onSelect).not.toHaveBeenCalled();
  expect(screen.getByRole('menu')).toBeVisible();
});
it('falls back to the address for the avatar mark and closes on Escape', async () => {
  const user = userEvent.setup();
  render(<AccountMenu name=" " email="grace.hopper@apliteni.com" />);
  const avatar = screen.getByRole('button', { name: 'GH Account' });
  expect(avatar).toHaveTextContent('GH');
  await user.click(avatar);
  expect(avatar).toHaveAttribute('aria-expanded', 'true');
  await fireEvent.keyDown(avatar, { key: 'Escape' });
  expect(avatar).toHaveAttribute('aria-expanded', 'false');
});
it('offers a Theme row that swaps the menu for Auto/Light/Dark and back', async () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => media);
  const user = userEvent.setup();
  render(<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" withTheme defaultOpen />);
  const menu = screen.getByRole('menu');
  const themeRow = within(menu).getByRole('menuitem', { name: /Theme/ });
  expect(themeRow).toHaveAttribute('aria-haspopup', 'menu');
  await user.click(themeRow);
  expect(within(menu).getByRole('menuitemradio', { name: 'Auto' })).toHaveAttribute('aria-checked', 'true');
  await user.click(within(menu).getByRole('menuitem', { name: /Back from Theme/ }));
  expect(within(menu).getByRole('menuitem', { name: 'Preferences' })).toBeInTheDocument();
  await user.click(within(menu).getByRole('menuitem', { name: /Theme/ }));
  await user.click(within(menu).getByRole('menuitemradio', { name: 'Light' }));
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  expect(within(menu).getByRole('menuitem', { name: 'Preferences' })).toBeInTheDocument();
});
it('focuses the chosen theme row when the submenu opens again', async () => {
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => media);
  const user = userEvent.setup();
  render(<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" withTheme defaultOpen />);
  const menu = screen.getByRole('menu');
  await user.click(within(menu).getByRole('menuitem', { name: /Theme/ }));
  await user.click(within(menu).getByRole('menuitemradio', { name: 'Light' }));
  await user.click(within(menu).getByRole('menuitem', { name: /Theme/ }));
  expect(within(menu).getByRole('menuitemradio', { name: 'Light' })).toHaveFocus();
});
it('opens the theme submenu at once under reduced motion and waits on no panel transition', () => {
  vi.stubGlobal('matchMedia', (q: string) => Object.assign(new EventTarget(), { matches: q.includes('reduce'), media: q }));
  render(<AccountMenu name="Ada Lovelace" email="ada@apliteni.com" withTheme defaultOpen />);
  fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: /Theme/ }));
  expect(screen.getByRole('menuitemradio', { name: 'Auto' })).toBeInTheDocument();
});
