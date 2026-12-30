import { afterEach, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { INVOICES, SupplierDrawer } from './SupplierDrawer';

const drawer = (name = 'Harbour Coffee Roasters') => screen.getByRole('dialog', { name });
const rows = () => drawer().querySelectorAll('tbody tr').length;
const foot = () => ({ button: !!within(drawer()).queryByRole('button', { name: 'Load more' }), total: !!within(drawer()).queryByRole('rowheader', { name: 'Total' }) });

afterEach(() => { vi.useRealTimers(); });

it('shows Load more until all rows are there, and then the total as the last row', () => {
  vi.useFakeTimers();
  render(<SupplierDrawer />);
  expect([rows(), foot()]).toEqual([16, { button: true, total: false }]);
  for (const want of [32, INVOICES.length]) {
    fireEvent.click(within(drawer()).getByRole('button', { name: 'Load more' }));
    act(() => { vi.advanceTimersByTime(600); });
    expect(rows()).toBe(want);
  }
  expect(foot()).toEqual({ button: false, total: true });
  expect([...drawer().querySelectorAll('tr')].at(-1)).toHaveTextContent('Total');
});

it('shows neither Load more nor a total when no invoice matches', () => {
  render(<SupplierDrawer />);
  fireEvent.change(within(drawer()).getByRole('searchbox', { name: 'Search invoices' }), { target: { value: 'none' } });
  expect(within(drawer()).getByText('No invoices match')).toBeInTheDocument();
  expect(foot()).toEqual({ button: false, total: false });
});

it('opens the terms form with each control at the medium size, and gives the focus back', () => {
  render(<SupplierDrawer />);
  const edit = within(drawer()).getByRole('button', { name: 'Edit terms' });
  expect(edit).toHaveFocus();
  fireEvent.click(edit);
  const form = drawer('Payment terms');
  expect(within(form).getByRole('combobox', { name: 'Payment due' })).toHaveClass('ui-select--md');
  expect(within(form).getByRole('textbox', { name: 'Credit limit' })).toHaveClass('ui-input--md');
  expect(within(form).getByRole('textbox', { name: 'Credit limit' })).toHaveAccessibleDescription('€');
  for (const name of ['Cancel', 'Save']) expect(within(form).getByRole('button', { name })).toHaveClass('ui-btn--md');
  fireEvent.click(within(form).getByRole('button', { name: 'Save' }));
  expect(edit).toHaveFocus();
});
