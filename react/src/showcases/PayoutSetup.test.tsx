import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PayoutSetup } from './PayoutSetup';

const steps = () => within(screen.getByRole('list', { name: 'Setup steps' })).getAllByRole('button', { name: /, step \d+ of \d+$/ });

describe('payout setup showcase', () => {
  it('lists the steps with each state by name, and shows no provider details before the upload', () => {
    render(<PayoutSetup />);
    expect(steps().map((step) => step.getAttribute('aria-label'))).toEqual([
      '1. Business, Done, step 1 of 4', '2. Bank account, Current, step 2 of 4',
      '3. Identity check, Blocked, step 3 of 4', '4. Check, To do, step 4 of 4']);
    expect(screen.queryByText('Sent')).toBeNull();
    expect(screen.queryByText('Reference')).toBeNull();
  });

  it('says who acts and how long it takes on a waiting step, then Sent and Reference, with no action', async () => {
    const user = userEvent.setup();
    render(<PayoutSetup uploaded />);
    await user.click(steps()[2]);
    const panel = screen.getByRole('region', { name: /^3\. Identity check/ });
    expect(panel).toHaveTextContent('Quillfield Bank checks the document. This usually takes 1 business day.');
    expect([...panel.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Sent', 'Reference']);
    expect([...panel.querySelectorAll('dd')].map((value) => value.textContent)).toEqual(['14 Dec 2026', 'QB-20418']);
    expect(within(panel).getByText('Sent').compareDocumentPosition(within(panel).getByText(/checks the document/)))
      .toBe(Node.DOCUMENT_POSITION_PRECEDING);
    expect(within(panel).queryByRole('button')).toBeNull();
  });

  it('moves the identity check from Blocked to Waiting for provider after Upload, and keeps the focus in the steps', async () => {
    const user = userEvent.setup();
    render(<PayoutSetup />);
    await user.click(steps()[2]);
    await user.click(screen.getByRole('button', { name: 'Upload' }));
    expect(steps()[2]).toHaveAttribute('aria-label', '3. Identity check, Waiting for provider, step 3 of 4');
    expect(screen.getByRole('region', { name: /^3\. Identity check/ })).toHaveTextContent('Quillfield Bank checks the document.');
    expect(screen.getByText('Sent')).toBeVisible();
    expect(steps()[2]).toHaveFocus();
  });

  it('shows each fact of the check by its group, and Edit Business opens the Business step as the current step', async () => {
    const user = userEvent.setup();
    render(<PayoutSetup />);
    await user.click(steps()[3]);
    expect(steps()[3]).toHaveAttribute('aria-label', '4. Check, Current, step 4 of 4');
    expect(steps()[1]).toHaveAttribute('aria-label', '2. Bank account, To do, step 2 of 4');
    expect(screen.getByRole('region', { name: 'Business' })).toHaveTextContent('Legal nameCedar Tools LtdCountrySpain');
    expect(screen.getByRole('button', { name: 'Start payouts' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Edit Business' }));
    expect(steps()[0]).toHaveAttribute('aria-label', '1. Business, Current, step 1 of 4');
    expect(steps().filter((step) => step.getAttribute('aria-current') === 'step')).toEqual([steps()[0]]);
    expect(screen.getByRole('textbox', { name: 'Legal name' })).toBeVisible();
    expect(steps()[0]).toHaveFocus();
  });

  it('keeps Business open and the focus in Legal name while the name is cleared and typed again', async () => {
    const user = userEvent.setup();
    render(<PayoutSetup />);
    await user.click(steps()[3]);
    await user.click(screen.getByRole('button', { name: 'Edit Business' }));
    const name = screen.getByRole('textbox', { name: 'Legal name' });
    await user.clear(name);
    await user.type(name, 'Harbor Tools SL');
    expect(name).toHaveValue('Harbor Tools SL');
    expect(name).toHaveFocus();
    expect(steps()[0]).toHaveAttribute('aria-expanded', 'true');
    expect(steps()[0]).toHaveAttribute('aria-current', 'step');
    await user.click(steps()[3]);
    expect(screen.getByRole('region', { name: 'Business' })).toHaveTextContent('Legal nameHarbor Tools SL');
  });

  it('shows Return to check in the Business and Bank account steps after the check, and it opens the check with the focus on its step', async () => {
    const user = userEvent.setup();
    render(<PayoutSetup />);
    expect(screen.queryByRole('button', { name: 'Return to check' })).toBeNull();
    for (const [group, index] of [['Business', 0], ['Bank account', 1]] as const) {
      await user.click(steps()[3]);
      await user.click(screen.getByRole('button', { name: `Edit ${group}` }));
      const panel = screen.getByRole('region', { name: new RegExp(`^${index + 1}\\. ${group}`) });
      await user.click(within(panel).getByRole('button', { name: 'Return to check' }));
      expect(steps()[3]).toHaveAttribute('aria-label', '4. Check, Current, step 4 of 4');
      expect(steps()[3]).toHaveAttribute('aria-expanded', 'true');
      expect(steps()[3]).toHaveFocus();
    }
  });
});
