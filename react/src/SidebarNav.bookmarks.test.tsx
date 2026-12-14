import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { SidebarNav, type SidebarNavBookmark } from './SidebarNav';

afterEach(cleanup);
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const sections = [{ label: 'Money', items: [{ id: 'payouts', label: 'Payouts', icon: 'card' }] }];
const bookmarks: SidebarNavBookmark[] = [
  { id: 'mark-late', label: 'Late payouts', href: '/payouts/late', value: '3 waiting' },
  { id: 'mark-close', label: 'Quarter close', href: '/reports/close' },
];

it('draws Bookmarks as the last group, with the glyph, the name and the value line', () => {
  render(<SidebarNav sections={sections} bookmarks={bookmarks} active="mark-late" footer={<span>Foot</span>} />);
  const nav = screen.getByRole('navigation');
  const groups = nav.querySelectorAll(':scope > .ui-nav__section');
  expect(groups[groups.length - 1]).toHaveClass('ui-nav__marks');
  const list = screen.getByRole('list', { name: 'Bookmarks' });
  const late = within(list).getByRole('link', { name: 'Late payouts, 3 waiting' });
  expect(late).toHaveAttribute('aria-current', 'page');
  expect(late).toHaveAttribute('href', '/payouts/late');
  expect(late.querySelector('.ui-nav__value')).toHaveTextContent('3 waiting');
  expect(late.querySelector('.ui-nav__ic svg path')?.getAttribute('d')).toMatch(/^M17 3a2 2/);
  const close = within(list).getByRole('link', { name: 'Quarter close' });
  expect(close).not.toHaveAttribute('aria-current');
  expect(close.querySelector('.ui-nav__value')).toBeNull();
  expect(within(nav).queryByRole('button')).toBeNull();
});

it('gives a router only a checked bookmark URL, in the link and in the item', () => {
  const renderLink = vi.fn((_item, props) => <a {...props} />);
  render(<SidebarNav bookmarks={[{ id: 'script', label: 'Script', href: 'javascript:alert(1)' },
    { id: 'data', label: 'Data', href: 'data:text/html,hi' }]} renderLink={renderLink} />);
  expect(renderLink.mock.calls.map(([item, props]) => [item.href, props.href])).toEqual([['#', '#'], ['#', '#']]);
});

it('draws no Bookmarks group for an empty list or without the prop', () => {
  const { rerender } = render(<SidebarNav sections={sections} bookmarks={[]} />);
  const nav = screen.getByRole('navigation');
  expect(nav.querySelector('.ui-nav__marks')).toBeNull();
  expect(within(nav).queryByText('Bookmarks')).toBeNull();
  expect(nav.querySelectorAll(':scope > .ui-nav__section')).toHaveLength(1);
  rerender(<SidebarNav sections={sections} />);
  expect(nav.querySelector('.ui-nav__marks')).toBeNull();
  rerender(<SidebarNav sections={sections} bookmarks={bookmarks.slice(0, 1)} />);
  expect(within(nav).getByRole('list', { name: 'Bookmarks' })).toBeInTheDocument();
});

it('hides the value line on a folded rail, and fills no glyph of a row', () => {
  const css = read('./SidebarNav.css');
  expect(css).toMatch(/\.ui-nav--side\.is-collapsed \.ui-nav__value,\n:where\(\.ui-app\.is-collapsed\) \.ui-app__rail \.ui-nav__value \{ display: none;/);
  expect(css).not.toMatch(/fill:/);
  render(<SidebarNav sections={sections} bookmarks={bookmarks} collapsed />);
  expect(screen.getByRole('link', { name: 'Late payouts, 3 waiting' })).toHaveAttribute('title', 'Late payouts, 3 waiting');
  expect(screen.getByRole('navigation').querySelector('.ui-nav__marks .ui-nav__cap')).toHaveAttribute('aria-hidden', 'true');
});
