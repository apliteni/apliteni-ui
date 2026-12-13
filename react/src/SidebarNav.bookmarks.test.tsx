import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SidebarNav, type SidebarNavBookmark } from './SidebarNav';
import { Drawer } from './Drawer';
// @ts-expect-error -- untyped JS module, shared with the contrast walk.
import { colourOf, ratio, tokensFor } from '../../stories/lib/contrast.js';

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
  expect(screen.getByRole('button', { name: 'How to add' })).toHaveAttribute('aria-expanded', 'false');
});

it('gives a router only a checked bookmark URL, in the link and in the item', () => {
  const renderLink = vi.fn((_item, props) => <a {...props} />);
  render(<SidebarNav bookmarks={[{ id: 'script', label: 'Script', href: 'javascript:alert(1)' },
    { id: 'data', label: 'Data', href: 'data:text/html,hi' }]} renderLink={renderLink} />);
  expect(renderLink.mock.calls.map(([item, props]) => [item.href, props.href])).toEqual([['#', '#'], ['#', '#']]);
});

it('shows the title, How to add and one line in an empty group, and no group without the prop', () => {
  const { rerender } = render(<SidebarNav sections={sections} bookmarks={[]} />);
  const group = screen.getByRole('navigation').querySelector('.ui-nav__marks')!;
  expect(group.querySelector('.ui-nav__cap')).toHaveTextContent('Bookmarks');
  expect(within(group as HTMLElement).getByRole('button', { name: 'How to add' })).toBeInTheDocument();
  expect(group.querySelector('.ui-nav__marks-none')).toHaveTextContent('No bookmarks yet. Add a page with the bookmark button after its title.');
  expect(group.querySelector('ul')).toBeNull();
  rerender(<SidebarNav sections={sections} />);
  expect(screen.queryByRole('button', { name: 'How to add' })).toBeNull();
  expect(document.querySelector('.ui-nav__marks')).toBeNull();
});

it('fades the help window in below How to add, shows its glyph tile in both themes, and Escape fades it out and gives the focus back', async () => {
  const css = read('./SidebarNav.css');
  expect(css).toMatch(/\.ui-nav__help-window \{[^}]*opacity: 0;\n  visibility: hidden;\n  transition: opacity var\(--dur-med\) var\(--ease\), visibility var\(--dur-med\) linear;/);
  expect(css).toContain('.ui-nav__help-window.is-open { opacity: 1; visibility: visible; transition-property: opacity; }');
  const user = userEvent.setup();
  render(<SidebarNav sections={sections} bookmarks={bookmarks} />);
  const help = screen.getByRole('button', { name: 'How to add' });
  await user.click(help);
  const window = screen.getByRole('dialog', { name: 'Add bookmarks from each page' });
  expect(window).toBeVisible();
  expect(help).toHaveAttribute('aria-expanded', 'true');
  expect(help).toHaveAttribute('aria-controls', window.id);
  expect(window).toHaveFocus();
  expect(window).toHaveClass('is-open');
  expect(within(window).getByRole('img', { name: 'A page title with the bookmark button after it' })).toBeInTheDocument();
  expect(window.querySelector('.ui-nav__help-text')).toHaveTextContent('Look for the button after the title of a page.');
  expect(window.querySelector('.ui-nav__help-glyph svg')).not.toBeNull();
  const tile = /\.ui-nav__help-glyph \{[^}]*background: ([^;]+);/.exec(css)![1];
  for (const theme of ['light', 'dark']) {
    const vars = tokensFor(theme);
    expect(ratio(colourOf(tile, vars), colourOf('var(--bg-elevated)', vars)), `${theme}: the glyph tile`).toBeGreaterThanOrEqual(1.1);
  }
  await user.keyboard('{Escape}');
  expect(window).not.toHaveAttribute('hidden');
  expect(window).not.toHaveClass('is-open');
  expect(window).toHaveAttribute('inert');
  expect(window).toHaveAttribute('aria-hidden', 'true');
  expect(help).toHaveFocus();
  expect(help).toHaveAttribute('aria-expanded', 'false');
  await waitFor(() => expect(window).not.toBeVisible());
  expect(window).not.toHaveAttribute('inert');
});

it('closes on a press outside, returns the focus unless the press lands on a control, and closes when the focus leaves', async () => {
  const user = userEvent.setup();
  render(<><p>Page</p><button type="button">Elsewhere</button><SidebarNav sections={sections} bookmarks={bookmarks} /></>);
  const help = screen.getByRole('button', { name: 'How to add' });
  const window = () => screen.getByRole('dialog', { hidden: true });
  await user.click(help);
  await user.click(screen.getByText('Page'));
  await waitFor(() => expect(window()).not.toBeVisible());
  expect(help).toHaveFocus();
  await user.click(help);
  await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
  await waitFor(() => expect(window()).not.toBeVisible());
  expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
  await user.click(help);
  expect(window()).toBeVisible();
  await user.click(help);
  await waitFor(() => expect(window()).not.toBeVisible());
  await user.click(help);
  await user.tab();
  await waitFor(() => expect(window()).not.toBeVisible());
});

it('closes only the help window on the first Escape inside a drawer', async () => {
  const user = userEvent.setup();
  let closed = 0;
  render(<Drawer open title="Menu" onClose={() => { closed += 1; }}><SidebarNav sections={sections} bookmarks={[]} /></Drawer>);
  await user.click(screen.getByRole('button', { name: 'How to add' }));
  expect(screen.getByRole('dialog', { name: 'Add bookmarks from each page' })).toBeVisible();
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  await waitFor(() => expect(document.querySelector('.ui-nav__help-window')).not.toBeVisible());
  expect(closed).toBe(0);
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(closed).toBe(1);
});

it('hides How to add, the value line and the empty line on a folded rail, and fills no glyph of a row', () => {
  const css = read('./SidebarNav.css');
  expect(css).toMatch(/\.ui-nav--side\.is-collapsed \.ui-nav__help,\n:where\(\.ui-app\.is-collapsed\) \.ui-app__rail \.ui-nav__help \{ opacity: 0; visibility: hidden; \}/);
  expect(css).toMatch(/\.ui-nav--side\.is-collapsed \.ui-nav__value,\n:where\(\.ui-app\.is-collapsed\) \.ui-app__rail \.ui-nav__value \{ display: none;/);
  expect(css).toMatch(/\.ui-nav--side\.is-collapsed \.ui-nav__marks-none,\n:where\(\.ui-app\.is-collapsed\) \.ui-app__rail \.ui-nav__marks-none \{ opacity: 0;/);
  expect(css).not.toMatch(/fill:/);
  render(<SidebarNav sections={sections} bookmarks={bookmarks} collapsed />);
  expect(screen.getByRole('link', { name: 'Late payouts, 3 waiting' })).toHaveAttribute('title', 'Late payouts, 3 waiting');
  expect(screen.getByRole('navigation').querySelector('.ui-nav__marks .ui-nav__cap')).toHaveAttribute('aria-hidden', 'true');
});

it('keeps the help window inside a short view, on the side with more room, and lets it scroll', async () => {
  const user = userEvent.setup();
  const sizes = { innerHeight: window.innerHeight };
  const box = (top: number) => ({ top, bottom: top + 36, left: 20, right: 140, width: 120, height: 36, x: 20, y: top, toJSON: () => ({}) });
  const defs = [
    [HTMLElement.prototype, 'scrollHeight', 300], [HTMLElement.prototype, 'offsetHeight', 300],
    [HTMLElement.prototype, 'clientHeight', 300], [HTMLElement.prototype, 'offsetWidth', 320],
  ] as const;
  const saved = defs.map(([proto, name]) => Object.getOwnPropertyDescriptor(proto, name));
  for (const [proto, name, value] of defs) Object.defineProperty(proto, name, { configurable: true, get: () => value });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 390 });
  try {
    render(<SidebarNav sections={sections} bookmarks={bookmarks} />);
    const help = screen.getByRole('button', { name: 'How to add' });
    help.getBoundingClientRect = () => box(150) as DOMRect;
    await user.click(help);
    const panel = document.querySelector<HTMLElement>('.ui-nav__help-window')!;
    expect(panel.style.overflowY).toBe('auto');
    expect(parseFloat(panel.style.top) + parseFloat(panel.style.maxBlockSize)).toBeLessThanOrEqual(390);
    expect(parseFloat(panel.style.top)).toBeGreaterThanOrEqual(186);
    await user.keyboard('{Escape}');
    help.getBoundingClientRect = () => box(250) as DOMRect;
    await user.click(help);
    expect(parseFloat(panel.style.top) + parseFloat(panel.style.maxBlockSize)).toBeLessThanOrEqual(250);
    expect(parseFloat(panel.style.top)).toBeGreaterThanOrEqual(0);
  } finally {
    defs.forEach(([proto, name], index) => saved[index] ? Object.defineProperty(proto, name, saved[index]) : delete (proto as unknown as Record<string, unknown>)[name]);
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: sizes.innerHeight });
  }
});
