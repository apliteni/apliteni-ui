import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { FilterBar } from './FilterBar';

const callbacks = () => ({ onClear: vi.fn(), onChange: vi.fn() });

it('keeps focus in custom filter panels and returns it on Escape', async () => {
  const props = callbacks();
  render(<FilterBar {...props} filters={[{ id: 'amount', label: 'Amount', value: '€100 or more',
    panel: <label>At least<input defaultValue="100" /></label> }]} />);
  const trigger = screen.getByRole('button', { name: 'Amount: €100 or more' });
  await userEvent.click(trigger);
  const panel = screen.getByRole('dialog', { name: 'Amount' });
  expect(panel).toContainElement(document.activeElement as HTMLElement);
  expect(screen.getByRole('textbox', { name: 'At least' })).toHaveFocus();
  await userEvent.tab();
  expect(screen.getByRole('textbox', { name: 'At least' })).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('dialog', { name: 'Amount' })).toBeNull();
  expect(panel).toHaveAttribute('inert');
  expect(panel).not.toHaveAttribute('hidden');
  await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
  expect(props.onClear).toHaveBeenCalledOnce();
});

it('opens one filter kind at a time and shows the count on its own control', async () => {
  render(<FilterBar {...callbacks()} filters={[]} more={[
    { id: 'one', label: 'Account', icon: 'bank', panel: <button>Operating</button> },
    { id: 'two', label: 'Status', icon: 'circleCheck', count: 1, panel: <button>Completed</button> },
  ]} />);
  const filters = screen.getByRole('button', { name: 'Filters 1 selected' });
  expect([...filters.querySelectorAll('.ui-dropdown__ic path')].map(path => path.getAttribute('d')))
    .toEqual(['M2 5h20', 'M6 12h12', 'M9 19h6']);
  await userEvent.click(filters);
  expect(screen.getByRole('button', { name: 'Account' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Completed' })).toBeNull();
  await userEvent.keyboard('{ArrowDown}');
  const kind = screen.getByRole('button', { name: 'Status 1 selected' });
  expect(kind).toHaveFocus();
  expect(kind).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Completed' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Operating' })).toBeNull();
});
