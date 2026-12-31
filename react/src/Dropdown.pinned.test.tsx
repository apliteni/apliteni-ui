import { cleanup, render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { Dropdown, type DropdownItem, type DropdownProps } from './Dropdown';

afterEach(cleanup);

const PEOPLE: DropdownItem[] = ['Avery Example', 'Jordan Okafor', 'Noor Haddad']
  .map((name) => ({ label: name, value: name, avatar: { key: name, name } }));
const NOBODY: DropdownItem = { label: 'Nobody', value: '', avatar: { empty: true } };

const setup = async (props: Partial<DropdownProps> = {}) => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  const { container } = render(<Dropdown variant="select" ariaLabel="Transfer to" items={PEOPLE} pinned={NOBODY} search onSelect={onSelect} {...props} />);
  const trigger = container.querySelector<HTMLElement>('.ui-dropdown__trigger')!;
  await user.click(trigger);
  const field = container.querySelector<HTMLInputElement>('.ui-dropdown__search-input')!;
  const pinned = screen.getByRole('option', { name: 'Nobody' });
  const active = () => container.querySelector('.is-active')?.textContent ?? null;
  return { user, onSelect, container, trigger, field, pinned, active };
};

it('walks the pinned row as the last stop of the ring, both ways', async () => {
  const { user, field, pinned, active } = await setup();
  const first = active();
  await user.keyboard('{ArrowUp}');
  expect(field).toHaveFocus();
  expect(pinned).toHaveClass('is-active');
  expect(field).toHaveAttribute('aria-activedescendant', pinned.id);
  await user.keyboard('{ArrowUp}');
  expect(active()).toContain('Noor Haddad');
  await user.keyboard('{ArrowDown}');
  expect(pinned).toHaveClass('is-active');
  await user.keyboard('{ArrowDown}');
  expect(active()).toBe(first);
});

it('keeps the pinned row through a search, and typing gives the keys back to the list', async () => {
  const { user, pinned, active } = await setup();
  await user.keyboard('{ArrowUp}');
  await user.keyboard('noor');
  expect(pinned).toBeVisible();
  expect(active()).toContain('Noor Haddad');
  await user.keyboard('{ArrowDown}');
  expect(pinned).toHaveClass('is-active');
});

it.each(['{ArrowDown}', '{ArrowUp}'])('is the only stop when no row matches, by %s', async (arrow) => {
  const { user, container, field, pinned, active, onSelect } = await setup();
  await user.keyboard('zz');
  expect(container.querySelector('[data-dd-none]')).not.toBeEmptyDOMElement();
  expect(active()).toBeNull();
  await user.keyboard('{Enter}');
  expect(onSelect).not.toHaveBeenCalled();
  await user.keyboard(`${arrow}${arrow}`);
  expect(field).toHaveAttribute('aria-activedescendant', pinned.id);
  await user.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledWith('', NOBODY);
});

it.each(['{Enter}', ' ', 'click'])('picks by %s, closes, focuses the trigger and shows the pick', async (how) => {
  const { user, container, trigger, pinned, onSelect } = await setup();
  if (how === 'click') await user.click(pinned);
  else await user.keyboard(`{ArrowUp}${how}`);
  expect(onSelect).toHaveBeenCalledExactlyOnceWith('', NOBODY);
  expect(container.querySelector('.ui-dropdown')).not.toHaveClass('open');
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveTextContent('Nobody');
  expect(trigger.querySelector('.ui-avatar--empty')).toBeInTheDocument();
  expect(pinned).toHaveAttribute('aria-selected', 'true');
});

it('types a space while a list row is active', async () => {
  const { user, field, onSelect } = await setup();
  await user.keyboard('noor h');
  expect(field).toHaveValue('noor h');
  expect(onSelect).not.toHaveBeenCalled();
});

it('gives the keys back when the pointer moves over a list row', async () => {
  const { user, active } = await setup();
  await user.keyboard('{ArrowUp}');
  fireEvent.mouseMove(screen.getByRole('option', { name: 'Jordan Okafor' }), { clientX: 5, clientY: 5 });
  expect(active()).toContain('Jordan Okafor');
});

it('opens on the pinned row when it is the chosen value', async () => {
  const { pinned } = await setup({ selectedValue: '' });
  expect(pinned).toHaveClass('is-active');
  expect(pinned).toHaveAttribute('aria-selected', 'true');
});

it.each([true, false])('is owned by the listbox and passes axe, with search %s', async (search) => {
  const { container, pinned } = await setup({ search });
  const list = screen.getByRole('listbox', { name: 'Transfer to' });
  expect(within(list).queryByRole('option', { name: 'Nobody' })).toBeNull();
  expect(pinned.id).not.toBe('');
  expect(list).toHaveAttribute('aria-owns', pinned.id);
  expect(pinned).toHaveAttribute('aria-selected', 'false');
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});

it('keeps the head actions and the pinned row in the menu, and passes axe', async () => {
  const { container } = render(<Dropdown variant="menu" ariaLabel="Row actions" defaultOpen items={[{ label: 'Rename' }, { label: 'Copy' }]}
    pinned={{ label: 'Delete' }} head={{ title: 'Row 4', actions: [{ label: 'Undo', onClick: vi.fn() }] }} />);
  const menu = screen.getByRole('menu', { name: 'Row actions' });
  expect(within(menu).getAllByRole('menuitem').map((el) => el.textContent)).toEqual(['Undo', 'Rename', 'Copy', 'Delete']);
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});

const Several = ({ search, onSelect }: { search: boolean; onSelect: DropdownProps['onSelect'] }) => {
  const [on, setOn] = useState<unknown[]>([]);
  const check = (row: DropdownItem): DropdownItem => ({ ...row, selected: on.includes(row.value) });
  return <Dropdown multiple ariaLabel="Owner" search={search} items={PEOPLE.map(check)} pinned={check(NOBODY)} defaultOpen
    onSelect={(value, row) => { onSelect?.(value, row); setOn(on.includes(value) ? on.filter((v) => v !== value) : [...on, value]); }} />;
};

it.each([
  [false, '{Enter}'], [false, ' '], [false, 'click'], [true, '{Enter}'], [true, ' '], [true, 'click'],
])('is one more row to check in a multiple select, with search %s, by %s', async (search, how) => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  const { container } = render(<Several search={search} onSelect={onSelect} />);
  const trigger = container.querySelector<HTMLElement>('.ui-dropdown__trigger')!;
  const pinned = container.querySelector<HTMLElement>('.ui-dropdown__pinned [data-dd-item]')!;
  const toggle = async () => {
    if (how === 'click') return user.click(pinned);
    if (search) container.querySelector<HTMLElement>('.ui-dropdown__search-input')!.focus();
    else pinned.focus();
    if (search && !pinned.classList.contains('is-active')) await user.keyboard('{ArrowUp}');
    await user.keyboard(how);
  };
  for (const checked of [true, false]) {
    await toggle();
    expect(onSelect).toHaveBeenLastCalledWith('', expect.objectContaining({ label: 'Nobody' }));
    expect(pinned).toHaveAttribute(search ? 'aria-selected' : 'aria-checked', String(checked));
    expect(container.querySelector('.ui-dropdown')).toHaveClass('open');
    expect(container.querySelector('.ui-dropdown__panel')).toContainElement(document.activeElement as HTMLElement);
    expect(trigger.textContent?.includes('Nobody')).toBe(checked);
  }
  expect((await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations).toEqual([]);
});

it.each(['{Enter}', ' '])('works with no search field, by %s', async (key) => {
  const { user, trigger, pinned, onSelect } = await setup({ search: false });
  trigger.focus();
  await user.keyboard('{ArrowDown}{ArrowUp}');
  expect(pinned).toHaveFocus();
  await user.keyboard('{ArrowUp}');
  expect(screen.getByRole('option', { name: 'Noor Haddad' })).toHaveFocus();
  await user.keyboard(`{ArrowDown}${key}`);
  expect(onSelect).toHaveBeenCalledExactlyOnceWith('', NOBODY);
  expect(trigger).toHaveFocus();
});

it('counts only the list in the name of the search field', async () => {
  const { field } = await setup({ search: { noun: 'people' } });
  expect(field.placeholder + field.getAttribute('aria-label')).not.toContain('4');
});

const PRODUCTS: DropdownItem[] = [
  { label: 'Invoicer', value: 'i', logo: { key: 'i', name: 'Invoicer', src: 'logo.svg' } },
  { label: 'formcraft Studio', value: 'f', logo: { key: 'f', name: 'formcraft Studio' } },
];

it('draws a logo on its row and on the trigger, and one letter without an image', async () => {
  const { container } = render(<Dropdown variant="select" ariaLabel="Product" items={PRODUCTS} defaultOpen />);
  const trigger = container.querySelector('.ui-dropdown__trigger')!;
  const marks = [...container.querySelectorAll('.ui-dropdown__item .ui-avatar--logo')];
  expect(marks.map((mark) => mark.getAttribute('data-letters'))).toEqual(['I', 'F']);
  expect(trigger.querySelector('.ui-avatar')).toBeNull();
  const image = marks[0].querySelector('img')!;
  expect(image).toHaveAttribute('src', 'logo.svg');
  fireEvent.error(image);
  expect(marks[0].querySelector('img')).toBeNull();
  await userEvent.setup().click(screen.getByRole('option', { name: 'formcraft Studio' }));
  expect(trigger.querySelector('.ui-avatar--logo')).toHaveAttribute('data-letters', 'F');
});

it('keeps the half-row cut of the list on a resize, because the pinned row is not in the cut', () => {
  const sheet = document.createElement('style');
  sheet.textContent = '.ui-dropdown__panel { --ui-dropdown-max: 300px; } .ui-dropdown__list { overflow-y: auto; }';
  document.head.append(sheet);
  const FOOT = 50;
  const fit = () => parseFloat(document.querySelector<HTMLElement>('.ui-dropdown__panel')!.style.getPropertyValue('--ui-dropdown-fit')) || 300;
  const span = (el: HTMLElement) => {
    if (el.matches('.ui-dropdown__panel')) return [0, fit()];
    if (el.matches('.ui-dropdown__list')) return [0, fit() - FOOT];
    if (el.closest('.ui-dropdown__pinned')) return [fit() - FOOT + 5, 40];
    return [[...document.querySelectorAll('.ui-dropdown__list [data-dd-item]')].indexOf(el) * 40, 40];
  };
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const [top, height] = span(this);
    return { top, height, bottom: top + height, left: 0, right: 100, width: 100, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
  });
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => 1200 });
  try {
    render(<Dropdown variant="select" ariaLabel="Row" pinned={NOBODY} defaultOpen
      items={Array.from({ length: 30 }, (_, i) => ({ label: `Row ${i + 1}` }))} />);
    expect(fit()).toBe(270);
    fireEvent(window, new Event('resize'));
    expect(fit()).toBe(270);
  } finally {
    vi.restoreAllMocks();
    sheet.remove();
    delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
  }
});
