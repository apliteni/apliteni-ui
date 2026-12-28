import { createRef } from 'react';
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { composeStories } from '@storybook/react';
import { afterEach, expect, it, vi } from 'vitest';
import * as kit from './index';
import { Modal } from './Modal';
import { Popover, type PopoverHandle } from './Popover';
import { Tooltip } from './Tooltip';
import * as stories from './Popover.stories';
// @ts-expect-error -- untyped JS module shared with the node gates.
import { parseColour, ratio, substitute, tokensFor } from '../../stories/lib/contrast.js';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const { MutedWhenOpened, FullInkWhenOpened } = composeStories(stories);

const frame = () => act(() => new Promise<void>((done) => requestAnimationFrame(() => done())));

function view(width: number, height: number, trigger: { top: number; left: number }) {
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(height);
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(width);
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(width);
  vi.spyOn(HTMLButtonElement.prototype, 'getBoundingClientRect').mockReturnValue({
    top: trigger.top, bottom: trigger.top + 40, left: trigger.left, right: trigger.left + 40,
    width: 40, height: 40, x: trigger.left, y: trigger.top, toJSON: () => ({}),
  } as DOMRect);
}

function Rows({ onSelect = () => {} }: { onSelect?: () => void }) {
  return (
    <Popover.Body>
      <Popover.Row id="a" title="Export failed" text="The file is too big." href="#/a" onSelect={onSelect}
        actions={<button type="button">Retry</button>} />
      <Popover.Row id="b" title="Mira invited you" onSelect={onSelect} end={<button type="button">Archive</button>} />
      <Popover.Row id="c" title="Report is ready" quiet onSelect={onSelect} />
    </Popover.Body>
  );
}

const panelOf = () => screen.getByRole('dialog', { name: 'Notifications', hidden: true });

const renderOpen = (props: Partial<Parameters<typeof Popover>[0]> = {}, ref = createRef<PopoverHandle>()) => {
  const result = render(
    <>
      <Popover ref={ref} label="Notifications" trigger="Bell" defaultOpen {...props}><Rows /></Popover>
      <button type="button">Next</button>
    </>,
  );
  return { ...result, ref };
};

it('exports the popover and its parts, and no read state, count or Archive', () => {
  expect(Object.keys(Popover).filter((k) => /^[A-Z]/.test(k)).sort()).toEqual(['Body', 'Empty', 'Foot', 'Head', 'Row']);
  expect(kit.Popover).toBe(Popover);
  expect(Object.keys(kit).filter((k) => /notification|unread|archive/i.test(k))).toEqual([]);
});

it('names the panel by its label and writes no word of its own', () => {
  render(<Popover label="Notifications" trigger={<span>Bell</span>} defaultOpen />);
  const panel = panelOf();
  expect(panel).toHaveAttribute('aria-label', 'Notifications');
  expect(panel.textContent).toBe('');
  expect(screen.getByRole('button', { name: 'Bell' })).toHaveAttribute('aria-expanded', 'true');
});

it('opens under the trigger, opens above when the view has no room below, and puts its end on the trigger end', () => {
  view(1280, 800, { top: 16, left: 600 });
  const below = renderOpen({ align: 'end' });
  expect(panelOf()).not.toHaveClass('is-up');
  expect(panelOf()).toHaveClass('is-end');
  below.unmount();
  view(1280, 800, { top: 740, left: 600 });
  const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(320);
  renderOpen();
  expect(panelOf()).toHaveClass('is-up');
  expect(panelOf()).not.toHaveClass('is-end');
  height.mockRestore();
});

it('fits a 390px view: a panel past the edge moves back inside it and takes the view as its ceiling', () => {
  view(390, 844, { top: 16, left: 300 });
  vi.spyOn(HTMLDivElement.prototype, 'getBoundingClientRect').mockReturnValue({
    top: 65, bottom: 400, left: 300, right: 720, width: 420, height: 335, x: 300, y: 65, toJSON: () => ({}),
  } as DOMRect);
  renderOpen();
  const panel = panelOf();
  expect(Number.parseFloat(panel.style.marginLeft)).toBeLessThan(0);
  expect(panel.style.getPropertyValue('--ui-dropdown-ceiling')).toMatch(/px$/);
});

it('places the panel again when the trigger changes size, so a moved trigger does not push it past the view', () => {
  let resized: ResizeObserverCallback = () => undefined;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) { resized = callback; }
    observe() {}
    disconnect() {}
  });
  view(390, 844, { top: 16, left: 300 });
  const rect = (left: number) => ({
    top: 65, bottom: 400, left, right: left + 358, width: 358, height: 335, x: left, y: 65, toJSON: () => ({}),
  } as DOMRect);
  const box = vi.spyOn(HTMLDivElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(300));
  renderOpen();
  const first = panelOf().style.marginLeft;
  box.mockReturnValue(rect(340));
  act(() => resized([], {} as ResizeObserver));
  expect(panelOf().style.marginLeft).not.toBe(first);
  vi.unstubAllGlobals();
});

it('closes on Escape and gives the focus back to the trigger', async () => {
  renderOpen();
  expect(panelOf()).toHaveFocus();
  await userEvent.setup().keyboard('{ArrowDown}{Escape}');
  expect(panelOf().closest('.ui-dropdown')).not.toHaveClass('open');
  expect(screen.getByRole('button', { name: 'Bell' })).toHaveFocus();
});

it('lets an open tooltip in a row take the first Escape, and closes on the next one', async () => {
  const user = userEvent.setup();
  render(
    <Popover label="Notifications" trigger="Bell" defaultOpen>
      <Popover.Body>
        <Popover.Row title="Export failed" actions={<Tooltip text="Retry" control><button type="button">Retry</button></Tooltip>} />
      </Popover.Body>
    </Popover>,
  );
  await user.keyboard('{ArrowDown}');
  const retry = screen.getByRole('button', { name: 'Retry' });
  expect(retry).toHaveFocus();
  expect(screen.getByRole('tooltip', { hidden: true })).toHaveClass('is-open');
  await user.keyboard('{Escape}');
  expect(screen.getByRole('tooltip', { hidden: true })).not.toHaveClass('is-open');
  expect(panelOf().closest('.ui-dropdown')).toHaveClass('open');
  expect(retry).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(panelOf().closest('.ui-dropdown')).not.toHaveClass('open');
});

it('takes the Escape before an open modal around it, so one Escape closes only the panel', async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  render(<Modal open title="Inbox" onClose={onClose}><Popover label="Notifications" trigger="Bell"><Rows /></Popover></Modal>);
  await user.click(screen.getByRole('button', { name: 'Bell' }));
  expect(panelOf()).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(panelOf().closest('.ui-dropdown')).not.toHaveClass('open');
  expect(onClose).not.toHaveBeenCalled();
  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('closes on a press outside and leaves the focus where the press put it', () => {
  renderOpen();
  const next = screen.getByRole('button', { name: 'Next' });
  next.focus();
  fireEvent.pointerDown(next);
  expect(panelOf().closest('.ui-dropdown')).not.toHaveClass('open');
  expect(next).toHaveFocus();
});

it('walks the rows and their controls with the arrow keys, and Tab leaves the panel in reading order', async () => {
  const user = userEvent.setup();
  renderOpen();
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('link', { name: 'Export failed' })).toHaveFocus();
  await user.keyboard('{ArrowDown}');
  expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
  await user.keyboard('{ArrowUp}{ArrowUp}');
  expect(screen.getByRole('button', { name: 'Report is ready' })).toHaveFocus();
  await user.keyboard('{Home}');
  expect(screen.getByRole('link', { name: 'Export failed' })).toHaveFocus();
  screen.getByRole('button', { name: 'Report is ready' }).focus();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  expect(panelOf().closest('.ui-dropdown')).not.toHaveClass('open');
});

it('leaves the arrow keys, Home and End to a field in a row', async () => {
  const user = userEvent.setup();
  render(
    <Popover label="Notifications" trigger="Bell" defaultOpen>
      <Popover.Body>
        <Popover.Row title="Reply" actions={<input aria-label="Reply text" defaultValue="Thanks" />} />
        <Popover.Row title="Report is ready" onSelect={() => {}} />
      </Popover.Body>
    </Popover>,
  );
  const field = screen.getByRole('textbox', { name: 'Reply text' }) as HTMLInputElement;
  await user.click(field);
  await user.keyboard('{Home}');
  expect(field).toHaveFocus();
  expect(field.selectionStart).toBe(0);
  await user.keyboard('{End}{ArrowDown}{ArrowUp}');
  expect(field).toHaveFocus();
  expect(field.selectionStart).toBe(6);
});

it('moves the focus to a row by its id, and does nothing for a row that is not there', () => {
  const { ref } = renderOpen();
  act(() => ref.current?.focusRow('b'));
  expect(screen.getByRole('button', { name: 'Mira invited you' })).toHaveFocus();
  expect(() => act(() => ref.current?.focusRow('gone'))).not.toThrow();
  expect(screen.getByRole('button', { name: 'Mira invited you' })).toHaveFocus();
});

it('makes a row title one tab stop and each control in the row its own, in the row the tap zone reaches', () => {
  renderOpen();
  const row = screen.getByRole('link', { name: 'Export failed' }).closest('li')!;
  expect(row).toHaveClass('ui-dropdown__item', 'has-parts');
  expect(within(row).getAllByRole('link')).toHaveLength(1);
  expect(within(row).getByRole('button', { name: 'Retry' })).not.toHaveAttribute('tabindex', '-1');
  const zones = readFileSync('../src/styles/tap-zone.css', 'utf8');
  expect(zones).toContain('.ui-dropdown__item.has-parts .ui-dropdown__open::after');
  expect(zones).toContain('.ui-dropdown__item.has-parts .ui-btn::after');
});

it('gives the focus back to the panel when the focused control turns off and drops the focus', async () => {
  renderOpen();
  const retry = screen.getByRole('button', { name: 'Retry' });
  retry.focus();
  fireEvent.focusOut(retry, { relatedTarget: null });
  retry.blur();
  await frame();
  expect(panelOf()).toHaveFocus();
});

it('sets a quiet row in the muted ink, at 4.5:1 or more on the floating panel in both themes under every accent', () => {
  renderOpen();
  expect(screen.getByRole('button', { name: 'Report is ready' }).closest('li')).toHaveClass('is-quiet');
  expect(screen.getByRole('button', { name: 'Mira invited you' }).closest('li')).not.toHaveClass('is-quiet');
  const sheet = readFileSync('src/Popover.css', 'utf8');
  expect(sheet).toMatch(/\.ui-dropdown__item\.is-quiet :is\(\.ui-dropdown__label, \.ui-dropdown__desc, \.ui-dropdown__aside\) \{[^}]*color: var\(--muted\);/);
  for (const theme of ['light', 'dark']) {
    for (const accent of ['default', 'emerald', 'ocean', 'phoenix']) {
      const tokens = tokensFor(theme, accent);
      const ink = parseColour(substitute('var(--muted)', tokens));
      const ground = parseColour(substitute('var(--bg-elevated)', tokens));
      expect(ratio(ink, ground), `${theme} ${accent}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

const bell = () => screen.getByRole('button', { name: /^Notifications/ });

async function composes(Story: typeof MutedWhenOpened) {
  const user = userEvent.setup();
  render(<Story />);
  expect(bell()).toHaveAccessibleName('Notifications, 3 unread');
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('Export started again')).toBeInTheDocument();
  expect(bell()).toHaveAccessibleName('Notifications, 2 unread');
  await user.click(screen.getByRole('button', { name: 'Mark all read' }));
  expect(await screen.findByText('2 notifications marked read')).toBeInTheDocument();
  expect(bell()).toHaveAccessibleName('Notifications');
  await user.click(screen.getByRole('button', { name: 'Undo' }));
  expect(bell()).toHaveAccessibleName('Notifications, 2 unread');
  cleanup();
  render(<Story empty />);
  expect(screen.getByText('No notifications')).toBeInTheDocument();
}

it('Muted when opened composes the bell, Mark all read with Undo, a row action and the empty state, and mutes an opened row', async () => {
  await composes(MutedWhenOpened);
  cleanup();
  render(<MutedWhenOpened />);
  const title = screen.getByRole('button', { name: 'Jon Avery on Launch plan, unread' });
  fireEvent.click(title);
  const row = screen.getByRole('button', { name: 'Jon Avery on Launch plan' }).closest('li')!;
  expect(row).toHaveClass('is-quiet');
  expect(row.querySelector('.ui-dropdown__unread')).toHaveClass('is-seen');
  expect(screen.queryByRole('button', { name: /^Archive/ })).toBeNull();
});

it('Full ink when opened composes the same parts and Archive with Undo, and keeps an opened row in full ink', async () => {
  await composes(FullInkWhenOpened);
  cleanup();
  const user = userEvent.setup();
  render(<FullInkWhenOpened />);
  await user.click(screen.getByRole('button', { name: 'Jon Avery on Launch plan, unread' }));
  expect(screen.getByRole('button', { name: 'Jon Avery on Launch plan' }).closest('li')).not.toHaveClass('is-quiet');
  await user.click(screen.getByRole('button', { name: 'Archive: Jon Avery on Launch plan' }));
  expect(await screen.findByText('Notification archived')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Jon Avery on Launch plan' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Report March totals is ready' })).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Undo' }));
  expect(screen.getByRole('button', { name: 'Jon Avery on Launch plan' })).toHaveFocus();
});
