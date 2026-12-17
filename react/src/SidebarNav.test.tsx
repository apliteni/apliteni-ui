// DOM tests cover names, state and composition; browser evidence covers CSS and layout.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRef } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, vi } from 'vitest';
import { ENTRANCE_FALLBACK_MS } from '@apliteni/apliteni-ui/motion';
import { SidebarNav, type SidebarNavItem, type SidebarNavLeaf, type SidebarNavSection } from './SidebarNav';

afterEach(cleanup);
const items: SidebarNavItem[] = [
  { id: 'home', label: 'Home', icon: 'chart' },
  { id: 'payouts', label: 'Payouts', items: [{ id: 'pending', label: 'Pending', badge: 0 }, { id: 'history', label: 'History' }] },
  { id: 'settings', label: 'Settings', disabled: true },
];

const rows = [items[0], items[2]] as SidebarNavLeaf[];

it('labels sections, and exposes the current page and counts at either width', () => {
  render(<SidebarNav sections={[{ label: 'Finance', items: rows }]} active="home" />);
  expect(screen.getByRole('list', { name: 'Finance' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  cleanup();
  const { rerender } = render(<SidebarNav items={items} active="pending" />);
  expect(screen.getByRole('link', { name: 'Pending 0' })).toHaveAttribute('aria-current', 'page');
  // The visible text is in the name, so speech input finds the row by what it shows (WCAG
  // 2.5.3). jsdom has no layout, so this reads the text nodes, as axe's
  // label-content-name-mismatch does, but not whether the browser draws each one.
  const counted = screen.getByRole('link', { name: 'Pending 0' });
  expect(counted.getAttribute('aria-label')).toContain(counted.textContent);
  // The parent of the current sub-item is current too (#843).
  expect(screen.getByRole('button', { name: 'Payouts' })).toHaveClass('is-current');
  rerender(<SidebarNav items={items} active="pending" collapsed />);
  expect(screen.getByRole('link', { name: 'Pending 0' })).toHaveAttribute('title', 'Pending 0');
  expect(screen.getByRole('button', { name: 'Payouts' })).toHaveAttribute('aria-expanded', 'true');
});

it('toggles its controlled list using Enter and Space while collapsed', async () => {
  const user = userEvent.setup();
  render(<SidebarNav items={items} collapsed />);
  const toggle = screen.getByRole('button', { name: 'Payouts' });
  const list = document.getElementById(toggle.getAttribute('aria-controls')!)!;
  expect(list).not.toBeVisible();
  toggle.focus();
  await user.keyboard('{Enter}');
  expect(list).toBeVisible();
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await user.keyboard(' ');
  expect(list).not.toBeVisible();
  expect(toggle).toHaveFocus();
});

it('opens the group holding the current page and keeps a close while the page stays', () => {
  const { rerender } = render(<SidebarNav items={items} />);
  rerender(<SidebarNav items={items} active="pending" />);
  expect(screen.getByRole('link', { name: 'Pending 0' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Payouts' }));
  rerender(<SidebarNav items={items} active="pending" />);
  expect(screen.getByRole('button', { name: 'Payouts' })).toHaveAttribute('aria-expanded', 'false');
});

it('nests one level deep, where sidebarNav() caps it', () => {
  // sideGroup() maps its children through sideLeaf(), which has no group branch, so
  // a vanilla grandchild never reaches the DOM. The cast is the point of the test:
  // the type forbids this shape, and a JavaScript caller can still pass it.
  const deep = [{
    id: 'payouts', label: 'Payouts', defaultOpen: true,
    items: [{ id: 'pending', label: 'Pending', items: [{ id: 'daily', label: 'Daily' }] }],
  }] as unknown as SidebarNavItem[];
  render(<SidebarNav items={deep} />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.getByRole('link', { name: 'Pending' })).toHaveClass('ui-nav__item--sub');
  expect(screen.queryByText('Daily')).not.toBeInTheDocument();
});

// The active sub-item stays visible (#843): a closed default stays closed only while the
// current page is elsewhere, and a page arriving in a closed group opens it again.
it('shows the current sub-item over a closed default and over an earlier close', () => {
  const group = [{ ...items[1], defaultOpen: false }, items[0]];
  const { rerender } = render(<SidebarNav items={group} active="pending" />);
  const toggle = screen.getByRole('button', { name: 'Payouts' });
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  rerender(<SidebarNav items={group} active="home" />);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  fireEvent.click(toggle);
  rerender(<SidebarNav items={group} active="history" />);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('link', { name: 'History' })).toBeVisible();
  // A close holds while the page stays put, and a move to another of its rows opens it.
  fireEvent.click(toggle);
  rerender(<SidebarNav items={group} active="history" />);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  rerender(<SidebarNav items={group} active="pending" />);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('link', { name: 'Pending 0' })).toBeVisible();
});

it('turns an executable link scheme into a dead link', () => {
  render(<SidebarNav items={[{ id: 'x', label: 'Bad', icon: 'home', href: 'javascript:alert(1)' }, { id: 'y', label: 'Good', icon: 'home', href: '/payouts' }]} />);
  expect(screen.getByRole('link', { name: 'Bad' })).toHaveAttribute('href', '#');
  expect(screen.getByRole('link', { name: 'Good' })).toHaveAttribute('href', '/payouts');
});

// A sidebar takes group labels or sub-items, never both (#843). The type refuses the mix
// (SidebarNav.types.tsx); a JavaScript caller gets this warning, and the rows still draw.
it('warns when one sidebar mixes group labels and sub-items', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    render(<SidebarNav sections={[{ label: 'Finance', items: rows }]} />);
    render(<SidebarNav items={items} />);
    expect(warn).not.toHaveBeenCalled();
    const mixed = [{ label: 'Finance', items: rows }, { items }] as SidebarNavSection[] as never;
    render(<SidebarNav sections={mixed} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/group labels or sub-items, never both/);
    expect(screen.getAllByRole('button', { name: 'Payouts' })).toHaveLength(2);
  } finally { warn.mockRestore(); }
});

it('renders disabled rows without destinations, tab stops or router calls', () => {
  const renderLink = vi.fn((_item, props) => <a {...props} />);
  render(<SidebarNav items={[items[2]]} renderLink={renderLink} />);
  expect(screen.getByRole('link', { name: 'Settings' })).not.toHaveAttribute('href');
  expect(screen.getByRole('link', { name: 'Settings' })).not.toHaveAttribute('tabindex');
  expect(screen.getByText('Settings')).toHaveClass('ui-nav__label');
  expect(screen.getByText('Settings').parentElement).toHaveAttribute('aria-disabled', 'true');
  expect(renderLink).not.toHaveBeenCalled();
});

it('passes link semantics and children to a router and distinguishes an active section', () => {
  render(<SidebarNav items={items} active="home" activeIs="section"
    renderLink={(item, props) => <a {...props} data-route={item.id} />} />);
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'true');
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('data-route', 'home');
});

it('supports footer and artwork slots, danger rows, refs and nav attributes', () => {
  const ref = createRef<HTMLElement>();
  render(<SidebarNav ref={ref} aria-label="Workspace" id="workspace" className="custom"
    items={[{ id: 'logout', label: 'Sign out', danger: true, leading: <svg aria-hidden="true" /> }]}
    footer={<a href="#help">Help</a>} />);
  expect(ref.current).toBe(screen.getByRole('navigation', { name: 'Workspace' }));
  expect(ref.current).toHaveClass('custom', 'ui-nav', 'ui-nav--side');
  expect(screen.getByRole('link', { name: 'Sign out' })).toHaveClass('is-danger');
  expect(screen.getByRole('link', { name: 'Help' }).parentElement).toHaveClass('ui-nav__foot');
});

it('gives separate instances unique disclosure and caption IDs', () => {
  const sections = [{ label: 'Finance', items: rows }];
  const { container } = render(<><SidebarNav sections={sections} /><SidebarNav sections={sections} />
    <SidebarNav items={items} /><SidebarNav items={items} /></>);
  const ids = [...container.querySelectorAll('[id]')].map(node => node.id);
  expect(new Set(ids).size).toBe(ids.length);
});

it('clears entrance state if the browser never sends animationend', () => {
  vi.useFakeTimers();
  try {
    render(<SidebarNav items={items} />);
    const toggle = screen.getByRole('button', { name: 'Payouts' });
    fireEvent.click(toggle);
    const list = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(list).toHaveClass('is-entering');
    act(() => vi.advanceTimersByTime(ENTRANCE_FALLBACK_MS));
    expect(list).not.toHaveClass('is-entering');
  } finally { vi.useRealTimers(); }
});

it('opens at once under reduced motion, with no entrance state to wait on', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  try {
    render(<SidebarNav items={items} />);
    const toggle = screen.getByRole('button', { name: 'Payouts' });
    fireEvent.click(toggle);
    const list = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(list).toBeVisible();
    expect(list).not.toHaveClass('is-entering');
  } finally {
    vi.unstubAllGlobals();
  }
});

// A status sign on a group row and on a link row (#965). jsdom has no layout.
const syncs = { text: '3 failed syncs' };
const withStatus: SidebarNavItem[] = [{ id: 'workspace', label: 'Workspace', icon: 'user', status: syncs,
  items: [{ id: 'members', label: 'Members' }, { id: 'connections', label: 'Connections', status: syncs }] }];
function touchTap(target: Element) {
  const down = new Event('pointerdown', { bubbles: true });
  Object.defineProperty(down, 'pointerType', { value: 'touch' });
  fireEvent(target, down);
  fireEvent.touchStart(target);
  fireEvent.touchEnd(target);
  fireEvent.click(target);
}
const readoutOf = (row: Element) => row.closest('.ui-tip-host')!.querySelector('.ui-tip')!;

it('names a closed group with its status, shows the sign and leaves both to its rows when open', () => {
  render(<SidebarNav items={withStatus} />);
  const group = screen.getByRole('button', { name: 'Workspace, 3 failed syncs' });
  expect(group.querySelector('.ui-nav__sign.is-danger:not(.is-hidden)')).toHaveAttribute('aria-hidden', 'true');
  expect(group.lastElementChild).toHaveClass('ui-nav__caret');
  expect(readoutOf(group)).toHaveTextContent('3 failed syncs');
  group.focus();
  fireEvent.click(group);
  // The same row, open, with the focus kept.
  expect(group).toHaveAccessibleName('Workspace');
  expect(group).toHaveFocus();
  expect(group).toHaveAttribute('aria-expanded', 'true');
  expect(group.querySelector('.ui-nav__sign')).toHaveClass('is-hidden');
  expect(readoutOf(group)).not.toHaveClass('is-open');
  expect(screen.getByRole('link', { name: 'Connections, 3 failed syncs' }).querySelector('.ui-nav__sign')).not.toBeNull();
});

it('opens the readout on keyboard focus and on the first tap, and the next tap opens the group', () => {
  render(<SidebarNav items={withStatus} collapsed />);
  const group = screen.getByRole('button', { name: 'Workspace, 3 failed syncs' });
  expect(group).toHaveAttribute('title', 'Workspace, 3 failed syncs');
  const tip = readoutOf(group);
  fireEvent.focus(group);
  expect(tip).toHaveClass('is-open');
  fireEvent.blur(group);
  expect(tip).not.toHaveClass('is-open');
  touchTap(group);
  expect(tip).toHaveClass('is-open');
  expect(group).toHaveAttribute('aria-expanded', 'false');
  touchTap(group);
  expect(group).toHaveAttribute('aria-expanded', 'true');
  // The open group has no readout, so one tap closes it.
  touchTap(group);
  expect(group).toHaveAttribute('aria-expanded', 'false');
});

// The fold's dot, read as nav.css writes it: jsdom has no layout, so this checks which row
// the selector takes, not that the dot paints.
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const dot = (row: Element) => {
  const rule = read('../../src/styles/nav.css')
    .match(/^(\.ui-nav--side \.ui-nav__item:not\(.*\))::after \{/m)![1];
  return row.matches(rule);
};

it('closes a default-open group with no glyph in one tap, and gives it the fold\'s dot while its sign is hidden', () => {
  render(<SidebarNav items={[{ ...withStatus[0], icon: undefined, defaultOpen: true }]} collapsed />);
  const group = screen.getByRole('button', { name: 'Workspace' });
  expect(group).toHaveAttribute('aria-expanded', 'true');
  expect(dot(group)).toBe(true);
  touchTap(group);
  expect(group).toHaveAttribute('aria-expanded', 'false');
  expect(group).toHaveAccessibleName('Workspace, 3 failed syncs');
  // The sign takes the glyph column, so the dot goes.
  expect(dot(group)).toBe(false);
});

it('puts the sign and the readout on a router link, and the first tap does not follow it', () => {
  const follow = vi.fn((event: React.MouseEvent) => event.preventDefault());
  render(<SidebarNav items={[{ id: 'connections', label: 'Connections', badge: 2, status: { text: '1 expired key', tone: 'warn' } }]}
    renderLink={(item, props) => <a {...props} data-route={item.id} onClick={follow} />} />);
  const link = screen.getByRole('link', { name: 'Connections 2, 1 expired key' });
  expect(link).toHaveAttribute('data-route', 'connections');
  expect(link.querySelector('.ui-nav__sign')).toHaveClass('is-warn');
  touchTap(link);
  expect(follow).not.toHaveBeenCalled();
  touchTap(link);
  expect(follow).toHaveBeenCalledTimes(1);
});

it('drops a status with no text, and the status of a disabled row', () => {
  render(<SidebarNav items={[{ id: 'members', label: 'Members', status: { text: '' } },
    { id: 'audit', label: 'Audit log', disabled: true, status: syncs }]} />);
  expect(screen.getByRole('link', { name: 'Members' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Audit log' })).toHaveAttribute('aria-disabled', 'true');
  expect(document.querySelector('.ui-nav__sign, .ui-tip-host')).toBeNull();
});
