import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppShell, type AppShellBookmark, type AppShellProps } from './AppShell';
import { Toast } from './Toast';

afterEach(cleanup);
const sections = [
  { href: '/', label: 'Overview', icon: 'home' },
  { href: '/reports', label: 'Reports', icon: 'chart' },
];
const marks: AppShellBookmark[] = [
  { href: '/reports/late', label: 'Late reports', value: '3 waiting' },
  { href: '/reports/close', label: 'Quarter close' },
  { href: '/reports/north', label: 'North region' },
];
const base = { sections, title: 'Late reports', account: { name: 'Demo User', email: 'demo@example.com' }, onSignOut: () => {} };
const seen: AppShellBookmark[][] = [];

function Shell({ start = marks, ...props }: Partial<AppShellProps> & { start?: AppShellBookmark[] }) {
  const [items, setItems] = useState(start);
  const onChange = (next: AppShellBookmark[]) => { seen.push(next); setItems(next); };
  return <Toast><AppShell {...base} pathname="/reports/late" {...props} bookmarks={{ items, onChange }}><p>Body</p></AppShell></Toast>;
}
const marksList = () => screen.getByRole('list', { name: 'Bookmarks' });
const names = () => within(marksList()).getAllByRole('link').map(link => link.getAttribute('aria-label'));

it('puts a round wordless bookmark button directly after the page title, filled when the page is saved', () => {
  render(<Shell />);
  const row = screen.getByRole('main').querySelector('.ui-app__title-row')!;
  expect(row).toHaveClass('ui-app__title-row--mark');
  const [title, mark] = [...row.children];
  expect(title.tagName).toBe('H1');
  const button = within(mark as HTMLElement).getByRole('button', { name: 'Bookmarked. Remove bookmark' });
  expect(button).toHaveClass('ui-btn--icon', 'ui-react-app__bookmark', 'is-saved');
  expect(button.getAttribute('title') ?? '').toBe('');
  expect(mark.querySelector('[role=tooltip], .ui-tip')).toHaveTextContent('Remove bookmark');
  cleanup();
  render(<Shell start={[]} tools={<button type="button">Customize</button>} />);
  const plain = screen.getByRole('button', { name: 'Add bookmark' });
  expect(plain).not.toHaveClass('is-saved');
  const children = [...screen.getByRole('main').querySelector('.ui-app__title-row')!.children];
  expect(children.map(el => el.tagName === 'H1' ? 'h1' : el.className.includes('ui-app__tools') ? 'tools' : el.contains(plain) ? 'mark' : el.className))
    .toEqual(['h1', 'mark', 'tools']);
});

it('draws no bookmark button without the prop or without a title', () => {
  render(<AppShell {...base} pathname="/reports"><p>Body</p></AppShell>);
  expect(screen.queryByRole('button', { name: 'Add bookmark' })).toBeNull();
  expect(screen.queryByRole('list', { name: 'Bookmarks' })).toBeNull();
  cleanup();
  render(<Shell title={null} />);
  expect(screen.queryByRole('button', { name: /bookmark/i })).toBeNull();
  expect(marksList()).toBeInTheDocument();
});

it('adds the page to the end of the list and marks its row as the current page', async () => {
  const user = userEvent.setup();
  render(<Shell start={marks.slice(1)} />);
  expect(screen.getByRole('link', { name: 'Reports' })).toHaveAttribute('aria-current', 'true');
  await user.click(screen.getByRole('button', { name: 'Add bookmark' }));
  expect(seen.at(-1)).toEqual([...marks.slice(1), { href: '/reports/late', label: 'Late reports' }]);
  expect(names()).toEqual(['Quarter close', 'North region', 'Late reports']);
  expect(within(marksList()).getByRole('link', { name: 'Late reports' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Reports' })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('button', { name: 'Bookmarked. Remove bookmark' })).toHaveClass('is-saved');
});

it('removes the bookmark with a timed toast, and Undo puts it back in its old place', async () => {
  const user = userEvent.setup();
  render(<Shell start={[marks[1], marks[0], marks[2]]} />);
  await user.click(screen.getByRole('button', { name: 'Bookmarked. Remove bookmark' }));
  expect(names()).toEqual(['Quarter close', 'North region']);
  const toast = screen.getByRole('status');
  expect(toast).toHaveTextContent('Bookmark removed');
  expect(toast.querySelector('.ui-toast__ring')).not.toBeNull();
  expect(screen.getByRole('button', { name: 'Add bookmark' })).toBeInTheDocument();
  await user.click(within(toast).getByRole('button', { name: 'Undo' }));
  expect(names()).toEqual(['Quarter close', 'Late reports, 3 waiting', 'North region']);
  expect(screen.getByRole('button', { name: 'Bookmarked. Remove bookmark' })).toBeInTheDocument();
});

it('keeps Undo and the focus when the last bookmark takes the band title of a one-section full-width page away', async () => {
  const user = userEvent.setup();
  render(<Shell sections={[sections[1]]} width="full" start={[marks[0]]} focusAfterAction />);
  const band = screen.getByRole('banner');
  await user.click(within(band).getByRole('button', { name: 'Bookmarked. Remove bookmark' }));
  expect(screen.queryByRole('region', { name: 'Sidebar' })).toBeNull();
  expect(screen.getByRole('main').querySelector('h1')).toHaveTextContent('Late reports');
  expect(screen.getByRole('button', { name: 'Add bookmark' })).toHaveFocus();
  await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Undo' }));
  expect(seen.at(-1)).toEqual([marks[0]]);
  expect(names()).toEqual(['Late reports, 3 waiting']);
  expect(within(band).getByRole('button', { name: 'Bookmarked. Remove bookmark' })).toHaveFocus();
});

it('moves the focus to Add bookmark after removing the last bookmark by default', async () => {
  const user = userEvent.setup();
  render(<Shell sections={[sections[1]]} width="full" start={[marks[0]]} />);
  const band = screen.getByRole('banner');
  await user.click(within(band).getByRole('button', { name: 'Bookmarked. Remove bookmark' }));
  expect(screen.queryByRole('region', { name: 'Sidebar' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Add bookmark' })).toHaveFocus();
});

it('keeps the focus on a control the reader moved to when the bookmark change lands late by default', async () => {
  const user = userEvent.setup();
  let apply: (() => void) | undefined;
  function Delayed() {
    const [items, setItems] = useState(marks);
    return <Toast>
      <AppShell {...base} pathname="/reports/late" bookmarks={{ items, onChange: (next) => { apply = () => setItems(next); } }}>
        <p>Body</p>
      </AppShell>
      <button type="button">Elsewhere</button>
    </Toast>;
  }
  render(<Delayed />);
  await user.click(screen.getByRole('button', { name: 'Bookmarked. Remove bookmark' }));
  // The change has not landed; the reader moves to another control first.
  await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
  act(() => apply!());
  expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
});

it('lets Undo add nothing when the page is saved again before it, also under another form of its address', async () => {
  const user = userEvent.setup();
  render(<Shell start={[{ ...marks[0], href: '/reports/late/' }, ...marks.slice(1)]} />);
  await user.click(screen.getByRole('button', { name: 'Bookmarked. Remove bookmark' }));
  const undo = within(screen.getByRole('status')).getByRole('button', { name: 'Undo' });
  await user.click(screen.getByRole('button', { name: 'Add bookmark' }));
  const count = seen.length;
  await user.click(undo);
  expect(seen.length).toBe(count);
  expect(names()).toEqual(['Quarter close', 'North region', 'Late reports']);
});

it('draws the sidebar and the phone menu for the Bookmarks group in a shell with one section, and none for an empty list', () => {
  render(<Shell sections={[sections[1]]} />);
  expect(screen.getByRole('region', { name: 'Sidebar' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Menu' })).toBeInTheDocument();
  expect(screen.getByRole('list', { name: 'Bookmarks' })).toBeInTheDocument();
  cleanup();
  render(<Shell sections={[sections[1]]} start={[]} />);
  expect(screen.queryByRole('region', { name: 'Sidebar' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Add bookmark' })).toBeInTheDocument();
  cleanup();
  render(<AppShell {...base} sections={[sections[1]]} pathname="/reports"><p>Body</p></AppShell>);
  expect(screen.queryByRole('region', { name: 'Sidebar' })).toBeNull();
});

it('marks a bookmark row as the section of a deeper page, and keeps the section row under a back link', () => {
  render(<Shell pathname="/reports/late/week-2" title="Week 2" />);
  expect(within(marksList()).getByRole('link', { name: 'Late reports, 3 waiting' })).toHaveAttribute('aria-current', 'true');
  expect(screen.getByRole('button', { name: 'Add bookmark' })).toBeInTheDocument();
  cleanup();
  render(<Shell back={{ href: '/reports', label: 'Reports' }} />);
  expect(within(marksList()).getByRole('link', { name: 'Late reports, 3 waiting' })).toHaveAttribute('aria-current', 'page');
});

it('gives a router only a checked bookmark URL, in the link and in the bookmark', () => {
  const renderLink = vi.fn((_section, props) => <a {...props} />);
  render(<Shell renderLink={renderLink} start={[{ href: 'javascript:alert(1)', label: 'Script' }, { href: 'data:text/html,hi', label: 'Data' }]} />);
  const calls = renderLink.mock.calls.filter(([section]) => ['Script', 'Data'].includes(section.label));
  expect(calls).toHaveLength(2);
  for (const [section, props] of calls) expect([section.href, props.href]).toEqual(['#', '#']);
});
