import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductSwitch } from './ProductSwitch';

const group = () => screen.getByRole('radiogroup', { name: 'Product' });
const tile = (name: string) => within(group()).getByRole('radio', { name });
const names = () => within(group()).getAllByRole('radio').map((radio) => radio.textContent);

describe('product switch showcase', () => {
  it('gives the pick to the callback and marks only the current product', async () => {
    const onProduct = vi.fn();
    const user = userEvent.setup();
    render(<ProductSwitch onProduct={onProduct} />);
    expect(tile('Banking')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    await user.click(tile('Invoices'));
    expect(onProduct).toHaveBeenCalledExactlyOnceWith('invoices');
    expect(within(group()).getAllByRole('radio', { checked: true })).toEqual([tile('Invoices')]);
    expect(screen.getByRole('link', { name: 'Customers' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Pine Street Clinic' })).toBeInTheDocument();
  });

  it('says new on a new product until the reader opens it one time, and keeps its dot place', async () => {
    const user = userEvent.setup();
    render(<ProductSwitch />);
    expect(tile('Payroll, new').querySelector('.ui-dot--new')).not.toHaveClass('is-seen');
    expect(names()).toEqual(['Banking', 'Invoices', 'Payroll, new']);
    await user.click(tile('Payroll, new'));
    expect(tile('Payroll')).toHaveAttribute('aria-checked', 'true');
    expect(tile('Payroll').querySelector('.ui-dot--new')).toHaveClass('is-seen');
    await user.click(tile('Banking'));
    expect(names()).toEqual(['Banking', 'Invoices', 'Payroll']);
  });

  it('shows a product that is not set up with its next step', async () => {
    const user = userEvent.setup();
    render(<ProductSwitch defaultProduct="payroll" />);
    expect(tile('Payroll')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('heading', { level: 1, name: 'Payroll' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Read more' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Set up Payroll' }));
    expect(screen.getByRole('cell', { name: 'December salaries' })).toBeInTheDocument();
  });

  it('holds 6 products in one group', () => {
    render(<ProductSwitch products={6} />);
    expect(names()).toEqual(['Banking', 'Invoices', 'Expenses', 'Cards', 'Taxes', 'Payroll, new']);
  });

  it('is one Tab stop that the arrow keys move in and choose with', async () => {
    const onProduct = vi.fn();
    const user = userEvent.setup();
    render(<ProductSwitch onProduct={onProduct} />);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(tile('Banking')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(tile('Invoices')).toHaveFocus();
    expect(tile('Invoices')).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{ArrowRight}');
    expect(tile('Payroll')).toHaveFocus();
    expect(onProduct.mock.calls).toEqual([['invoices'], ['payroll']]);
    await user.tab();
    expect(group()).not.toContainElement(document.activeElement as HTMLElement);
    await user.tab({ shift: true });
    expect(tile('Payroll')).toHaveFocus();
  });
});
