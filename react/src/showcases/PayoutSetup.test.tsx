import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PayoutSetup } from './PayoutSetup';

const steps = () => within(screen.getByRole('list', { name: 'Setup steps' })).getAllByRole('button', { name: /, step \d+ of \d+$/ });

describe('payout setup showcase', () => {
  it('lists the steps first, with each state by name, and the provider details after them', () => {
    render(<PayoutSetup />);
    expect(steps().map((step) => step.getAttribute('aria-label'))).toEqual([
      '1. Business details, Done, step 1 of 5', '2. Bank connection, Current, step 2 of 5',
      '3. Account review, Waiting for provider, step 3 of 5', '4. Identity check, Blocked, step 4 of 5',
      '5. Start payouts, To do, step 5 of 5']);
    const provider = screen.getByRole('region', { name: 'Harbor Bank' });
    expect(screen.getByRole('list', { name: 'Setup steps' }).compareDocumentPosition(provider)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect([...provider.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Sent', 'Usual wait', 'Reference']);
    expect(screen.getByRole('button', { name: 'Start payouts' })).toBeDisabled();
  });

  it('says who acts and how long it takes on a waiting step, with no action', async () => {
    const user = userEvent.setup();
    render(<PayoutSetup />);
    await user.click(steps()[2]);
    const panel = screen.getByRole('region', { name: /^3\. Account review/ });
    expect(panel).toHaveTextContent('Harbor Bank reviews the account. This usually takes 2 to 3 business days.');
    expect(within(panel).queryByRole('button')).toBeNull();
  });

  it('moves the identity check from Blocked to Waiting for provider after Upload, and keeps the focus in the steps', async () => {
    const user = userEvent.setup();
    render(<PayoutSetup />);
    await user.click(steps()[3]);
    await user.click(screen.getByRole('button', { name: 'Upload' }));
    expect(steps()[3]).toHaveAttribute('aria-label', '4. Identity check, Waiting for provider, step 4 of 5');
    expect(screen.getByRole('region', { name: /^4\. Identity check/ })).toHaveTextContent('Harbor Bank checks the document.');
    expect(steps()[3]).toHaveFocus();
  });
});
