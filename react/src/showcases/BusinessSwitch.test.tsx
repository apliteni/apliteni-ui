import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BusinessSwitch } from './BusinessSwitch';

const rows = () => [...document.querySelectorAll<HTMLElement>('[data-dd-item]')];
const ticked = () => rows().filter((row) => row.getAttribute('aria-selected') === 'true').map((row) => row.textContent);

describe('business switch showcase', () => {
  it('names the open business, gives the pick to the callback and keeps the section', async () => {
    const onBusiness = vi.fn();
    const user = userEvent.setup();
    render(<BusinessSwitch onBusiness={onBusiness} />);
    await user.click(screen.getByRole('link', { name: 'Payments' }));
    await user.click(screen.getByRole('button', { name: 'Business: Linden Bakery' }));
    expect(ticked()).toEqual(['Linden Bakery']);
    await user.click(screen.getByText('Linden Wholesale'));
    expect(onBusiness).toHaveBeenCalledExactlyOnceWith('wholesale');
    expect(screen.getByRole('button', { name: 'Business: Linden Wholesale' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Payments' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Quay Transport' })).toBeInTheDocument();
    expect(ticked()).toEqual(['Linden Wholesale']);
  });

  it('opens with Enter, moves with the arrows, chooses with Enter and closes with Escape on its button', async () => {
    const user = userEvent.setup();
    render(<BusinessSwitch />);
    const button = screen.getByRole('button', { name: 'Business: Linden Bakery' });
    button.focus();
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(rows()[0]);
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(rows()[1]);
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName('Business: Linden Wholesale');
    expect(screen.getByRole('cell', { name: 'Supplier account' })).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleName('Business: Linden Wholesale');
  });
});
