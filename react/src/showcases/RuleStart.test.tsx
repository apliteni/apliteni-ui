import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RuleStart } from './RuleStart';

const dialog = () => screen.getByRole('dialog', { name: 'New transfer rule' });
const button = (name: string) => within(dialog()).getByRole('button', { name });
const sentence = () => within(dialog()).getByRole('textbox', { name: 'Describe the rule in your own words' });
const SENTENCE = 'Every Friday, move € 500 from Main account to Savings.';

describe('rule start showcase', () => {
  it.each([
    ['a template', 'Repeat a transfer', '', { rule: 'Repeat a transfer', from: 'Main account', to: 'Savings', when: 'On day 1 of each month', amount: '' }],
    ['the empty form', 'Empty form', '', { rule: '', from: '', to: '', when: '', amount: '' }],
    ['a sentence', null, SENTENCE, { rule: 'Friday savings', from: 'Main account', to: 'Savings', when: 'Every Friday', amount: '500.00' }],
    ['an option with a sentence', 'Keep a target balance', SENTENCE, { rule: 'Keep a target balance', from: 'Main account', to: 'Savings', when: 'Every Friday', amount: '500.00' }],
  ])('opens the form from %s in the same dialog', async (_start, option, words, draft) => {
    const onDraft = vi.fn();
    const user = userEvent.setup();
    render(<RuleStart defaultOpen onDraft={onDraft} />);
    if (option) await user.click(within(dialog()).getByRole('radio', { name: option }));
    if (words) await user.type(sentence(), words);
    await user.click(button('Create draft'));
    expect(onDraft).toHaveBeenCalledExactlyOnceWith(draft);
    expect(within(dialog()).getByRole('textbox', { name: 'Name' })).toHaveValue(draft.rule);
    expect(within(dialog()).getByRole('combobox', { name: 'From' })).toHaveValue(draft.from);
    expect(within(dialog()).getByRole('combobox', { name: 'When' })).toHaveValue(draft.when);
    expect(within(dialog()).getByRole('textbox', { name: 'Amount' })).toHaveValue(draft.amount);
    expect(within(dialog()).queryByRole('radiogroup')).toBeNull();
    expect(button('Back')).toHaveClass('ui-btn--ghost');
    expect(button('Create rule')).toHaveClass('ui-btn--primary');
    await user.click(button('Back'));
    expect(within(dialog()).getByRole('group', { name: 'Start from' })).toBeInTheDocument();
  });

  it('keeps Create draft disabled until an option or a sentence exists', async () => {
    const user = userEvent.setup();
    render(<RuleStart defaultOpen />);
    expect(button('Cancel')).toHaveClass('ui-btn--ghost');
    expect(button('Create draft')).toBeDisabled();
    expect(within(dialog()).getByText('0/1000 characters')).toBeInTheDocument();
    await user.type(sentence(), '   ');
    expect(button('Create draft')).toBeDisabled();
    await user.type(sentence(), 'Move rent');
    expect(within(dialog()).getByText('12/1000 characters')).toBeInTheDocument();
    expect(button('Create draft')).toBeEnabled();
    expect(button('Create draft')).toHaveClass('ui-btn--primary');
    await user.clear(sentence());
    expect(button('Create draft')).toBeDisabled();
    await user.click(within(dialog()).getByRole('radio', { name: 'Empty form' }));
    expect(button('Create draft')).toBeEnabled();
  });

  it('offers the 5 starts as one Tab stop that the arrow keys move in, and keeps Tab in the dialog until Escape', async () => {
    const user = userEvent.setup();
    render(<RuleStart />);
    const opener = screen.getByRole('button', { name: 'New rule' });
    await user.click(opener);
    const radios = within(dialog()).getAllByRole('radio');
    expect(radios.map((radio) => radio.getAttribute('aria-label') ?? radio.closest('label')!.textContent))
      .toEqual(['Set a share aside', 'Repeat a transfer', 'Keep a target balance', 'Move the surplus', 'Empty form']);
    expect(radios[0]).toHaveFocus();
    await user.tab();
    expect(sentence()).toHaveFocus();
    await user.click(radios[0]);
    await user.keyboard('{ArrowDown}');
    expect(radios[1]).toHaveFocus();
    expect(radios[1]).toBeChecked();
    await user.keyboard('{ArrowDown}');
    expect(radios[2]).toBeChecked();
    await user.tab();
    expect(sentence()).toHaveFocus();
    await user.tab({ shift: true });
    expect(radios[2]).toHaveFocus();
    for (let step = 0; step < 8; step += 1) {
      await user.tab();
      expect(dialog()).toContainElement(document.activeElement as HTMLElement);
    }
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
  });
});
