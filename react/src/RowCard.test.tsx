import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RowCard, RowCardList } from './RowCard';
import { Badge } from './primitives/Badge';

afterEach(cleanup);

const list = (onLink = vi.fn(), onButton = vi.fn()) => render(<RowCardList label="Payout methods">
  <RowCard icon="bank" href="#bank" onClick={onLink} title="Bank transfer" line="Arrives in 1 to 2 working days." badge={<Badge variant="success">Lowest fee</Badge>} />
  <RowCard icon="globe" title="International transfer" unavailable="Verify your company to use this method." />
  <RowCard icon="wallet" onClick={onButton} title="Wallet" />
</RowCardList>);

describe('RowCard', () => {
  it('makes the whole row one link in a named list, with the glyphs hidden from a screen reader', () => {
    list();
    const nav = screen.getByRole('navigation', { name: 'Payout methods' });
    expect(nav).toHaveClass('ui-row-cards');
    const link = screen.getByRole('link', { name: 'Bank transfer Lowest fee Arrives in 1 to 2 working days.' });
    expect(link).toHaveAttribute('href', '#bank');
    expect(link.className).toBe('ui-card ui-card--soft ui-card--interactive ui-row-card');
    expect(link.querySelectorAll('svg')).toHaveLength(2);
    link.querySelectorAll('svg').forEach((svg) => expect(svg.closest('[aria-hidden="true"]')).not.toBeNull());
    expect(link.querySelector('.ui-card__glyph')).not.toBeNull();
  });

  it('shows a row that is not available as text with its reason, no chevron and no stop', async () => {
    list();
    const row = screen.getByText('International transfer').closest('.ui-row-card') as HTMLElement;
    expect(row.tagName).toBe('DIV');
    expect(row.className).toBe('ui-card ui-card--soft ui-row-card--unavailable ui-row-card');
    expect(row.querySelector('.ui-row-card__line')).toHaveTextContent('Verify your company to use this method.');
    expect(row.querySelector('.ui-card__glyph')).toBeNull();
    expect(screen.queryByRole('link', { name: /International transfer/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /International transfer/ })).toBeNull();
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole('link', { name: /Bank transfer/ })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Wallet' })).toHaveFocus();
  });

  it('calls onClick of a link row on a click and on Enter', async () => {
    const onLink = vi.fn((event) => event.preventDefault());
    list(onLink);
    const user = userEvent.setup();
    await user.click(screen.getByRole('link', { name: /Bank transfer/ }));
    expect(onLink).toHaveBeenCalledTimes(1);
    await user.keyboard('{Enter}');
    expect(onLink).toHaveBeenCalledTimes(2);
  });

  it('draws a row with onClick and no href as a button that Enter and Space press', async () => {
    const onButton = vi.fn();
    list(vi.fn(), onButton);
    const button = screen.getByRole('button', { name: 'Wallet' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button.className).toBe('ui-card ui-card--soft ui-card--interactive ui-row-card');
    expect(button.querySelector('.ui-row-card__line')).toBeNull();
    const user = userEvent.setup();
    await user.click(button);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onButton).toHaveBeenCalledTimes(3);
  });

  it('keeps a script address out of the link and adds a caller class', () => {
    render(<RowCard icon="card" href="javascript:alert(1)" title="Card" className="payout-card" />);
    const link = screen.getByRole('link', { name: 'Card' });
    expect(link).toHaveAttribute('href', '#');
    expect(link).toHaveClass('ui-row-card', 'payout-card');
  });
});
