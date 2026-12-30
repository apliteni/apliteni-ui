import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Dropdown, type DropdownProps } from './Dropdown';
import { Popover } from './Popover';
import { QuerySearch } from './QuerySearch';
import { noteClose } from './tooltipDelay';

const LONG = 'Software subscriptions for the design and research teams, billed once a year';
const TEXT = 'Work that an outside firm bills by the hour or by the project, with its travel costs';
const ITEMS = [
  { label: 'Rent', value: 'rent' },
  { label: LONG, value: 'software', description: TEXT, unread: true },
  { label: 'Training', value: 'training' },
];
const FITS = 40;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  noteClose();
  vi.advanceTimersByTime(1000);
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (this: Element) { return this.textContent?.length ?? 0; });
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(FITS);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

const readout = () => document.querySelector('[role="tooltip"]');
const row = (label: string) => screen.getByText(label, { selector: '.ui-dropdown__label' }).closest<HTMLElement>('.ui-dropdown__item')!;
const trigger = () => document.querySelector<HTMLElement>('.ui-dropdown__trigger')!;
const isOpen = () => trigger().getAttribute('aria-expanded') === 'true';
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const shows = (text: string | undefined) => vi.waitFor(() => expect(readout()?.textContent).toBe(text));
const setup = (props: Partial<DropdownProps> = {}) => {
  const onSelect = vi.fn();
  render(<Dropdown variant="select" ariaLabel="Category" items={ITEMS} onSelect={onSelect} {...props} />);
  return { onSelect, user: userEvent.setup({ advanceTimers: vi.advanceTimersByTime }) };
};
const at = (x: number, y: number) => ({ touches: [{ clientX: x, clientY: y }] });
const mouse = (el: Element, x: number) => fireEvent.pointerMove(el, { pointerType: 'mouse', clientX: x, clientY: 5 });

it('opens the full text of a cut option 300 ms after the mouse rests on it, and closes when the mouse leaves', () => {
  setup({ defaultOpen: true });
  mouse(row(LONG), 1);
  pass(299);
  expect(readout()).toBeNull();
  pass(1);
  expect(readout()!.textContent).toBe(LONG + TEXT);
  expect(readout()!.getAttribute('aria-hidden')).toBe('true');
  mouse(row('Rent'), 2);
  expect(readout()).toBeNull();
  pass(1000);
  expect(readout()).toBeNull();
});

it('opens at once on keyboard focus, and takes the text of the option that has the focus', async () => {
  const { user } = setup();
  trigger().focus();
  await user.keyboard('{ArrowDown}');
  expect(document.activeElement).toBe(row('Rent'));
  expect(readout()).toBeNull();
  await user.keyboard('{ArrowDown}');
  expect(readout()!.textContent).toBe(LONG + TEXT);
  await user.keyboard('{ArrowDown}');
  expect(readout()).toBeNull();
});

it('closes the readout on the first Escape and the panel on the second', async () => {
  const { user } = setup();
  trigger().focus();
  await user.keyboard('{ArrowDown}{ArrowDown}{Escape}');
  expect(readout()).toBeNull();
  expect(isOpen()).toBe(true);
  expect(document.activeElement).toBe(row(LONG));
  await user.keyboard('{Escape}');
  expect(isOpen()).toBe(false);
  expect(document.activeElement).toBe(trigger());
});

it('does not open again under a still mouse after Escape', () => {
  setup({ defaultOpen: true });
  mouse(row(LONG), 1);
  pass(300);
  fireEvent.keyDown(document.body, { key: 'Escape' });
  expect(readout()).toBeNull();
  expect(isOpen()).toBe(true);
  mouse(row(LONG), 2);
  pass(1000);
  expect(readout()).toBeNull();
});

it('follows a list that scrolls under a still mouse, but not one that an arrow key scrolls', async () => {
  const { user } = setup({ search: true });
  await user.click(trigger());
  mouse(row('Rent'), 1);
  mouse(row(LONG), 1);
  pass(300);
  expect(readout()).not.toBeNull();
  mouse(row('Rent'), 1);
  expect(readout()).toBeNull();
  await user.keyboard('{ArrowDown}');
  await shows(LONG + TEXT);
  mouse(row('Rent'), 1);
  expect(readout()).not.toBeNull();
});

it('opens on a long press that does not pick, stays after the finger lifts, and closes on the next touch', () => {
  const { onSelect } = setup({ defaultOpen: true });
  fireEvent.touchStart(row(LONG), at(10, 10));
  pass(399);
  expect(readout()).toBeNull();
  pass(1);
  expect(readout()!.textContent).toBe(LONG + TEXT);
  expect(fireEvent.contextMenu(row(LONG))).toBe(false);
  expect(fireEvent.touchEnd(row(LONG))).toBe(false);
  expect(readout()).not.toBeNull();
  fireEvent.touchStart(row('Rent'), at(10, 40));
  expect(readout()).toBeNull();
  expect(fireEvent.touchEnd(row('Rent'))).toBe(true);
  expect(onSelect).not.toHaveBeenCalled();
});

it('cancels the press when the finger moves more than 8 px, and leaves a short tap to pick', () => {
  const { onSelect } = setup({ defaultOpen: true });
  fireEvent.touchStart(row(LONG), at(10, 10));
  fireEvent.touchMove(row(LONG), at(10, 18));
  pass(400);
  expect(readout()).not.toBeNull();
  fireEvent.touchEnd(row(LONG));
  fireEvent.touchStart(row(LONG), at(10, 10));
  fireEvent.touchMove(row(LONG), at(10, 19));
  pass(1000);
  expect(readout()).toBeNull();
  fireEvent.touchEnd(row(LONG));
  fireEvent.touchStart(row(LONG), at(10, 10));
  expect(fireEvent.touchEnd(row(LONG))).toBe(true);
  fireEvent.click(row(LONG));
  expect(onSelect).toHaveBeenCalledOnce();
});

it('keeps the focus in the search field, shows nothing while a person types, and opens on an arrow key', async () => {
  const { user } = setup({ search: true });
  await user.click(trigger());
  const field = screen.getByRole('combobox');
  await user.keyboard('soft');
  pass(1000);
  expect(row(LONG).classList.contains('is-active')).toBe(true);
  expect(readout()).toBeNull();
  await user.keyboard('{ArrowDown}');
  await shows(LONG + TEXT);
  expect(document.activeElement).toBe(field);
  await user.keyboard('w');
  pass(1000);
  expect(readout()).toBeNull();
  await user.keyboard('{ArrowDown}');
  await shows(LONG + TEXT);
  await user.keyboard('{Escape}');
  expect(readout()).toBeNull();
  expect(isOpen()).toBe(true);
  expect(document.activeElement).toBe(field);
  await user.keyboard('{Escape}');
  expect(isOpen()).toBe(false);
});

it('leaves the text of a cut option to the option: no title, no new Tab stop and no description', async () => {
  const { user, onSelect } = setup();
  trigger().focus();
  await user.keyboard('{ArrowDown}{ArrowDown}');
  expect(readout()).not.toBeNull();
  expect(document.querySelectorAll('[title]')).toHaveLength(0);
  expect(row(LONG).tabIndex).toBe(-1);
  expect(row(LONG).hasAttribute('aria-describedby')).toBe(false);
  await user.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledWith('software', expect.objectContaining({ label: LONG }));
  expect(readout()).toBeNull();
});

it('opens above the option by mouse, by key and by a long press, and below it where the readout would leave the view or cover the trigger or the search field', async () => {
  const { user } = setup({ search: true });
  await user.click(trigger());
  const place = { row: 200, trigger: 0, search: 50 };
  const rect = (top: number, height: number) => ({ top, bottom: top + height, left: 0, right: 100, width: 100, height, x: 0, y: top, toJSON() {} });
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.matches('.ui-dropdown__trigger')) return rect(place.trigger, 40);
    if (this.matches('.ui-dropdown__search')) return rect(place.search, 30);
    if (this.matches('.ui-dropdown__item')) return rect(place.row, 20);
    if (this.matches('[role="tooltip"]')) return rect(this.classList.contains('is-below') ? place.row + 28 : place.row - 48, 40);
    return rect(0, 600);
  });
  const isBelow = () => readout()!.classList.contains('is-below');
  const opens: Record<string, () => Promise<unknown> | void> = {
    mouse: () => { mouse(row('Rent'), 1); mouse(row(LONG), 1); pass(300); },
    key: async () => { await user.keyboard('{ArrowDown}'); await shows(LONG + TEXT); },
    'long press': () => { fireEvent.touchStart(row(LONG), at(10, 10)); pass(400); fireEvent.touchEnd(row(LONG)); },
  };
  const cases = [
    { row: 200, trigger: 0, search: 50, below: false },
    { row: 50, trigger: 400, search: 450, below: true },
    { row: 80, trigger: 0, search: 400, below: true },
    { row: 120, trigger: 0, search: 50, below: true },
  ];
  for (const [input, open] of Object.entries(opens)) {
    Object.assign(place, cases[0]);
    await open();
    for (const { below, ...boxes } of cases) {
      Object.assign(place, boxes);
      fireEvent(window, new Event('resize'));
      expect(isBelow(), `${input}, option at ${boxes.row}`).toBe(below);
    }
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(readout()).toBeNull();
  }
});

it('leaves a hold on a control inside a cut row to that control, and keeps the long press on the row title and on an option that is a link', () => {
  const open = () => {};
  render(<Popover label="Notifications" trigger="Notifications" defaultOpen>
    <Popover.Body>
      <Popover.Row title={LONG} actions={<button type="button">Retry</button>} end={<span role="switch" aria-checked="false" tabIndex={0}>Mute</span>} onSelect={open} />
      <Popover.Row title={TEXT} href="#report" end={<a href="#log"><b>Log</b></a>} />
    </Popover.Body>
  </Popover>);
  for (const name of ['Retry', 'Mute', 'Log']) {
    const control = screen.getByText(name);
    fireEvent.touchStart(control, at(10, 10));
    pass(1000);
    expect(readout(), name).toBeNull();
    expect(fireEvent.touchEnd(control), name).toBe(true);
  }
  for (const title of [LONG, TEXT]) {
    const label = row(title).querySelector('.ui-dropdown__open')!;
    fireEvent.touchStart(label, at(10, 10));
    pass(400);
    expect(readout()!.textContent).toBe(title);
    expect(fireEvent.touchEnd(label)).toBe(false);
  }
  cleanup();
  setup({ variant: 'menu', defaultOpen: true, items: [{ label: LONG, href: '#software' }] });
  expect(row(LONG).tagName).toBe('A');
  fireEvent.touchStart(screen.getByText(LONG), at(10, 10));
  pass(400);
  expect(readout()!.textContent).toBe(LONG);
});

it('takes its place again when the panel stops moving, with or without the end event', async () => {
  const { user } = setup();
  let bottom = 84;
  const rect = (top: number, end: number) => ({ top, bottom: end, left: 0, right: 100, width: 100, height: end - top, x: 0, y: top, toJSON() {} });
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.matches('.ui-dropdown__trigger')) return rect(0, 40);
    if (this.matches('[role="tooltip"]')) return rect(100, 140);
    return this.matches('.ui-dropdown__item') ? rect(bottom - 20, bottom) : rect(0, 300);
  });
  document.querySelector<HTMLElement>('.ui-dropdown__panel')!.style.transition = 'transform 10s';
  trigger().focus();
  await user.keyboard('{ArrowDown}{ArrowDown}');
  const y = () => (readout() as HTMLElement).style.getPropertyValue('--ui-tip-y');
  const moving = parseFloat(y());
  bottom = 90;
  fireEvent.transitionEnd(document.querySelector('.ui-dropdown__panel')!);
  expect(parseFloat(y()) - moving).toBe(6);
  bottom = 96;
  pass(11000);
  expect(parseFloat(y()) - moving).toBe(12);
  await user.keyboard('{ArrowUp}{ArrowDown}{Escape}');
  expect(readout()).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
});

it('shows the full text of a cut Popover row and a cut QuerySearch suggestion', async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  render(<Popover label="Notifications" trigger="Notifications" defaultOpen>
    <Popover.Body><Popover.Row title={LONG} text={TEXT} onSelect={() => {}} /></Popover.Body>
  </Popover>);
  await user.keyboard('{ArrowDown}');
  expect(readout()!.textContent).toBe(LONG + TEXT);
  cleanup();
  render(<QuerySearch ariaLabel="Search" value={{ chips: [], draft: '' }} onChange={() => {}}
    keys={[{ key: 'state', label: LONG, values: [] }]} />);
  await user.click(screen.getByRole('combobox'));
  await user.keyboard('{ArrowDown}');
  await shows(LONG);
});
