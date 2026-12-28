import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { vi } from 'vitest';
import { SelectionBar, fitActions, type SelectionBarAction } from './SelectionBar';

const STATUS: SelectionBarAction = { id: 'status', label: 'Status', items: [{ label: 'Draft', value: 'draft' }, { label: 'Ready', value: 'ready' }] };
const actions: SelectionBarAction[] = [STATUS, { id: 'archive', label: 'Archive' }, { id: 'owner', label: 'Owner', items: [{ label: 'Avery' }, { label: 'Blair' }] }];
const read = (rel: string): string => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const handlers = () => ({ onAction: vi.fn(), onClear: vi.fn() });

// jsdom lays nothing out, so the widths are given: the count 100, each action 60, More 50,
// and the room `width()`. `shrunk` is the count on the bar, which large text can squeeze
// under its full width. Stand-in ResizeObservers let a test call every fit again.
const laidOut = (width: () => number, shrunk = 100, line = 0) => {
  const notify = new Set<() => void>();
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { notify.add(callback); }
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const measured = this.parentElement?.classList.contains('ui-selection-bar__measure');
    const size = this.classList.contains('ui-toolbar__sep') ? line : this.classList.contains('ui-selection-bar__count') ? (measured ? 100 : shrunk) : this.parentElement?.classList.contains('ui-selection-bar__measure') ? (this.textContent === 'More' ? 50 : 60) : 0;
    return { width: size, height: 32, top: 0, left: 0, right: size, bottom: 32, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  });
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('ui-selection-room') ? width() : 0;
  });
  return () => act(() => notify.forEach(callback => callback()));
};
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

// The arithmetic only. A browser decides the widths it is given.
it('stands every action that fits, and leaves room for More when they do not', () => {
  expect(fitActions([60, 60, 60], 188, 20, 4)).toBe(3);
  expect(fitActions([60, 60, 60], 150, 20, 4)).toBe(2);
  expect(fitActions([60, 60, 60], 143, 20, 4)).toBe(1);
  expect(fitActions([60, 60], 50, 70, 4)).toBe(0);
  expect(fitActions([], 0, 70, 4)).toBe(0);
});

// The count's full width is 100, so 150 is free for three actions of 60: one stands, with
// More. A fit that read the squeezed count of 40 would stand all three.
it('fits the actions beside the count at its full width, not at the width it is squeezed to', () => {
  laidOut(() => 250, 40);
  render(<SelectionBar count={2} actions={actions} {...handlers()} />);
  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Clear', 'Status', 'More']);
});

// Why: 280 less the count of 100 leaves 180 for three actions of 60, and the line of 10 leaves 170.
it('leaves room for the line after the count', () => {
  laidOut(() => 280, 100, 10);
  render(<SelectionBar count={2} actions={actions} {...handlers()} />);
  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Clear', 'Status', 'Archive', 'More']);
});

// DOM only: what is drawn and what it is called. A browser measures the paint.
it('draws nothing at 0, and a named region with the count and Clear once rows are selected', () => {
  const props = handlers();
  const { rerender } = render(<SelectionBar count={0} actions={actions} {...props} />);
  expect(screen.queryByRole('region')).toBeNull();
  rerender(<SelectionBar count={2} actions={actions} noun="documents" {...props} />);
  const bar = screen.getByRole('region', { name: 'Selected documents' });
  expect(within(bar).getByText('2 selected', { ignore: '.ui-selection-bar__measure *' })).toBeInTheDocument();
  // Clear stands beside the count, before the actions, in the Tab order.
  expect(within(bar).getAllByRole('button').map(button => button.textContent)).toEqual(['Clear', 'Status', 'Archive', 'Owner']);
  expect(Array.from(bar.children, part => part.className)).toEqual(['ui-selection-bar__count', 'ui-toolbar__sep', 'ui-selection-bar__actions', 'ui-selection-bar__measure']);
  expect(bar.querySelector(':scope > .ui-toolbar__sep')).toHaveAttribute('aria-hidden', 'true');
  rerender(<SelectionBar count={2} actions={[]} {...props} />);
  expect(bar.querySelector('.ui-toolbar__sep')).toBeNull();
});

it('takes Tab to Clear, each action, then More, and never to the count', async () => {
  laidOut(() => 250);
  render(<SelectionBar count={2} actions={actions} {...handlers()} />);
  const stops: string[] = [];
  for (let step = 0; step < 3; step += 1) {
    await userEvent.tab();
    stops.push(document.activeElement?.textContent ?? '');
  }
  expect(stops).toEqual(['Clear', 'Status', 'More']);
});

it('says each count politely, and says when the selection goes back to none', () => {
  const props = handlers();
  const { rerender } = render(<SelectionBar count={0} actions={actions} {...props} />);
  const status = screen.getByRole('status');
  expect(status).toHaveAttribute('aria-live', 'polite');
  expect(status).toHaveAttribute('aria-atomic', 'true');
  expect(status).toHaveTextContent(/^$/);
  rerender(<SelectionBar count={3} actions={actions} {...props} />);
  expect(screen.getByRole('status')).toHaveTextContent('3 rows selected');
  rerender(<SelectionBar count={0} actions={actions} {...props} />);
  expect(screen.getByRole('status')).toHaveTextContent('No rows selected');
});

it('applies a pick at once, keeps the field name on the trigger, and runs a button', async () => {
  const props = handlers();
  render(<SelectionBar count={2} actions={actions} {...props} />);
  const status = screen.getByRole('button', { name: 'Status' });
  await userEvent.click(status);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Ready' }));
  expect(props.onAction).toHaveBeenCalledWith('status', 'ready');
  expect(status).toHaveTextContent(/^Status$/);
  await userEvent.click(screen.getByRole('button', { name: 'Owner' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Blair' }));
  expect(props.onAction).toHaveBeenCalledWith('owner', 'Blair');
  await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
  expect(props.onAction).toHaveBeenLastCalledWith('archive');
  expect(props.onClear).not.toHaveBeenCalled();
});

it('closes an open list on the first Escape and clears on the second', async () => {
  const props = handlers();
  render(<SelectionBar count={2} actions={actions} {...props} />);
  const status = screen.getByRole('button', { name: 'Status' });
  await userEvent.click(status);
  expect(status).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{Escape}');
  expect(status).toHaveAttribute('aria-expanded', 'false');
  expect(status).toHaveFocus();
  expect(props.onClear).not.toHaveBeenCalled();
  await userEvent.keyboard('{Escape}');
  expect(props.onClear).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(props.onClear).toHaveBeenCalledTimes(2);
});

it('adds a search field to a list of ten', async () => {
  const many = Array.from({ length: 10 }, (_, index) => ({ label: `Person ${index + 1}` }));
  render(<SelectionBar count={1} actions={[{ id: 'owner', label: 'Owner', items: many }, STATUS]} {...handlers()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Owner' }));
  expect(screen.getByRole('combobox', { name: 'Search owner' })).toBeInTheDocument();
});

it('gives a list under ten rows no search field', async () => {
  render(<SelectionBar count={1} actions={[STATUS]} {...handlers()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Status' }));
  expect(screen.getByRole('menu', { name: 'Status' })).toBeInTheDocument();
  expect(screen.queryByRole('combobox')).toBeNull();
});

// A room of 250 holds Status and More beside the count, and not Archive and Owner.
it('moves the actions that do not fit into More, and opens a list action from there as its own picker', async () => {
  const props = handlers();
  laidOut(() => 250);
  render(<SelectionBar count={2} actions={actions} {...props} />);
  const bar = screen.getByRole('region');
  expect(within(bar).getAllByRole('button').map(button => button.textContent)).toEqual(['Clear', 'Status', 'More']);
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  const menu = screen.getByRole('menu', { name: 'More' });
  // More holds the actions by name, not their values.
  expect(within(menu).getAllByRole('menuitem').map(row => row.textContent)).toEqual(['Archive', 'Owner']);
  await userEvent.click(within(menu).getByRole('menuitem', { name: 'Owner' }));
  expect(props.onAction).not.toHaveBeenCalled();
  const picker = screen.getByRole('menu', { name: 'More' });
  expect(within(picker).getByText('Owner')).toHaveClass('ui-dropdown__group');
  await userEvent.click(within(picker).getByRole('menuitem', { name: 'Avery' }));
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith('owner', 'Avery');
  await userEvent.click(screen.getByRole('button', { name: 'More' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
  expect(props.onAction).toHaveBeenLastCalledWith('archive');
});

// Two lists in More with the same five values: a pick from the second list's picker calls
// the second action. The keys walk More's list, then the picker.
it('keeps two lists that share their values apart in More', async () => {
  const props = handlers();
  laidOut(() => 200);
  const levels = ['1', '2', '3', '4', '5'].map(value => ({ label: `Level ${value}`, value }));
  render(<SelectionBar count={2} actions={[{ id: 'priority', label: 'Priority', items: levels }, { id: 'risk', label: 'Risk', items: levels }]} {...props} />);
  screen.getByRole('button', { name: 'More' }).focus();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('menuitem', { name: 'Priority' })).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(screen.getByRole('menuitem', { name: 'Level 1' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(props.onAction).toHaveBeenCalledExactlyOnceWith('risk', '1');
  expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();
});

// jsdom runs no transition, so the exit is the kit's timer. A browser measures the motion.
it('shows a bar that comes with the page at once, and keeps the last count while it goes', async () => {
  const props = handlers();
  const { rerender } = render(<SelectionBar count={2} actions={actions} {...props} />);
  const bar = screen.getByRole('region');
  expect(bar).toHaveClass('is-shown');
  rerender(<SelectionBar count={0} actions={actions} {...props} />);
  expect(bar).not.toHaveClass('is-shown');
  expect(bar).toHaveTextContent('2 selected');
  expect(bar.parentElement).toHaveAttribute('inert');
  await waitFor(() => expect(bar).not.toBeInTheDocument());
});

// A room of 400 holds every action, and a room of 250 sends Archive into More.
it('keeps the focus on the bar when an action moves into More and out again', async () => {
  let width = 400;
  const fit = laidOut(() => width);
  render(<SelectionBar count={2} actions={actions} focusAfterAction {...handlers()} />);
  screen.getByRole('button', { name: 'Archive' }).focus();
  width = 250;
  fit();
  expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull();
  expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();
  width = 400;
  fit();
  expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Archive' })).toHaveFocus();
});

// A room of 250 puts Archive and Owner into More. When More goes, a disabled action that
// came out of it cannot take the focus, so the next enabled one does, or else Clear.
it('gives the focus from More that goes to an enabled control, or else to Clear', () => {
  let width = 250;
  const fit = laidOut(() => width);
  const archive = { id: 'archive', label: 'Archive', disabled: true };
  const { rerender } = render(<SelectionBar count={2} actions={[STATUS, archive, actions[2]]} focusAfterAction {...handlers()} />);
  screen.getByRole('button', { name: 'More' }).focus();
  width = 400;
  fit();
  expect(screen.getByRole('button', { name: 'Owner' })).toHaveFocus();
  width = 250;
  rerender(<SelectionBar count={2} actions={[STATUS, archive, { ...actions[2], disabled: true }]} focusAfterAction {...handlers()} />);
  fit();
  screen.getByRole('button', { name: 'More' }).focus();
  width = 400;
  fit();
  expect(screen.getByRole('button', { name: 'Clear' })).toHaveFocus();
});

it('moves the focus to More when an action moves into More by default', () => {
  let width = 400;
  const fit = laidOut(() => width);
  render(<SelectionBar count={2} actions={actions} {...handlers()} />);
  screen.getByRole('button', { name: 'Archive' }).focus();
  width = 250;
  fit();
  expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull();
  expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();
});

it('paints the bar as the floating bar, with a plain count and no pill', () => {
  const rulesOf = (rel: string) => [...read(rel).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const declared = (rules: RegExpMatchArray[], name: string) => {
    const body = rules.filter(([, selector]) => selector.trim() === name).map(([, , text]) => text).join(';');
    return Object.fromEntries([...body.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].map(([, prop, value]) => [prop, value.trim()]));
  };
  const own = rulesOf('./SelectionBar.css');
  const float = declared(rulesOf('../../src/styles/layout.css'), '.ui-float-bar');
  const bar = declared(own, '.ui-selection-bar');
  for (const prop of ['background', 'border', 'box-shadow']) expect([prop, bar[prop]]).toEqual([prop, float[prop]]);
  const count = declared(own, '.ui-selection-bar__count');
  const tally = declared(own, '.ui-selection-bar__tally');
  for (const part of [count, tally]) {
    expect(Object.keys(part).filter(prop => /^(outline|border|background|box-shadow)/.test(prop))).toEqual([]);
  }
  expect(tally).toMatchObject({ color: 'var(--text)', 'font-weight': 'var(--weight-semibold)', 'white-space': 'nowrap' });
});

// jsdom lays nothing out, so Clear's height is given. The pill's corner is half of it: 16px
// at normal text, and 22.6px when 200% text makes Clear 45.19px. A narrow room does not change
// it, and a bar first drawn at 200% text has the corner of a bar that grew. A bar with no
// layout keeps the sheet's value. Limits: the heights are given, and the browser half
// measures the heights a font gives.
it('takes the pill corner from the height of Clear, and not from the room', () => {
  let tall = 32;
  let room = 400;
  const fit = laidOut(() => room);
  const sized = vi.mocked(HTMLElement.prototype.getBoundingClientRect);
  const widths = sized.getMockImplementation()!;
  sized.mockImplementation(function (this: HTMLElement) {
    const box = widths.call(this);
    return this.matches('.ui-selection-bar > .ui-selection-bar__count > .ui-selection-bar__control') ? { ...box, height: tall } : box;
  });
  const corner = () => screen.getByRole('region').style.getPropertyValue('--ui-selection-corner');
  const grown = render(<SelectionBar count={2} actions={actions} {...handlers()} />);
  expect(corner()).toBe('16px');
  tall = 45.19;
  fit();
  expect(corner()).toBe('22.6px');
  room = 200;
  fit();
  expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
  expect(corner()).toBe('22.6px');
  grown.unmount();
  render(<SelectionBar count={2} actions={actions} {...handlers()} />);
  expect(corner()).toBe('22.6px');
});

it('keeps the sheet corner on a bar with no layout', () => {
  render(<SelectionBar count={2} actions={actions} {...handlers()} />);
  expect(screen.getByRole('region').style.getPropertyValue('--ui-selection-corner')).toBe('');
});
