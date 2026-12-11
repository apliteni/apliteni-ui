import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { useState, type ReactElement } from 'react';
import { KeyValueList, type KeyValueSetting } from './KeyValueList';
import { Toast, useToast } from './Toast';
import * as states from './KeyValueList.settings.stories';

const { Company } = states;

afterEach(cleanup);

const settingRows = (onSave: KeyValueSetting['onSave'] = () => {}): KeyValueSetting[] => [
  { label: 'Legal name', value: 'Northwind Studio Ltd', locked: 'Fixed after sign-up.', onSave },
  { label: 'API key', hint: 'Connects your own tools.', value: 'nw_live_4821', mask: '•••• 4821', copy: true },
  { label: 'Trading name', hint: 'Shows in the page header.', value: 'Northwind', onSave },
  { label: 'Phone', hint: 'For questions about a payment.', value: '', onSave },
  { label: 'Fax' },
];
const settingCells = () => [...document.querySelectorAll('.ui-kv--settings > .ui-card__row')].map(row => [
  row.querySelector('dt .lab')!.textContent, row.querySelector('dt .hint')?.textContent ?? null, row.querySelector('dd')!.textContent,
]);

it('sets each setting row as a label and a hint, with the value and its actions at the end', () => {
  render(<KeyValueList form="settings" rows={settingRows()} />);
  expect(document.querySelector('dl')).toHaveClass('ui-kv', 'ui-kv--settings');
  expect(document.querySelector('dl')).not.toHaveClass('ui-kv--two-columns');
  expect(settingCells()).toEqual([
    ['Legal nameLocked', 'Fixed after sign-up.', 'Northwind Studio Ltd'],
    ['API key', 'Connects your own tools.', '•••• 4821\u2060'],
    ['Trading name', 'Shows in the page header.', 'NorthwindEdit'],
    ['Phone', 'For questions about a payment.', 'Add'],
    ['Fax', null, '—'],
  ]);
  expect(screen.getByRole('button', { name: 'Edit Trading name' })).toHaveClass('ui-btn--link', 'ui-kv__action');
  expect(screen.getByRole('button', { name: 'Add Phone' })).not.toHaveClass('ui-kv__action');
  expect(screen.queryByRole('button', { name: /Legal name/ })).toBeNull();
  expect(document.querySelector('.ui-kv__lock svg')).toHaveAttribute('aria-hidden', 'true');
});

it('shows a hidden value with its glyph, and copies the real value while it is hidden', async () => {
  const write = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: write } });
  render(<KeyValueList form="settings" rows={settingRows()} />);
  expect(screen.queryByText('nw_live_4821')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Copy API key' }));
  expect(write).toHaveBeenCalledWith('nw_live_4821');
  expect(await screen.findByRole('status')).toHaveTextContent('Copied');
  await userEvent.click(screen.getByRole('button', { name: 'Show API key' }));
  expect(screen.getByText('nw_live_4821')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Hide API key' }));
  expect(screen.getByText('•••• 4821')).toBeVisible();
  vi.unstubAllGlobals();
});

it('opens a modal form that names the fact, with its field and hint, and saves with Enter', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  const dialog = screen.getByRole('dialog', { name: 'Edit trading name' });
  const field = within(dialog).getByRole('textbox', { name: 'Trading name' });
  expect(field).toHaveFocus();
  expect(field).toHaveValue('Northwind');
  expect(field).toHaveAccessibleDescription('Shows in the page header.');
  expect(field.closest('form')).toBeInTheDocument();
  expect(dialog).not.toHaveClass('rx-modal--sm');
  expect(document.querySelector('.ui-kv--settings input')).toBeNull();
  expect([...dialog.querySelectorAll('.rx-modal__foot button')].map(button => button.textContent)).toEqual(['Cancel', 'Save']);
  expect(within(dialog).getByRole('button', { name: 'Save' })).toHaveClass('ui-btn--primary');
  expect(within(dialog).getByRole('button', { name: 'Save' })).toHaveAttribute('form', field.closest('form')!.id);
  await user.clear(field);
  await user.type(field, 'Northwind Labs{Enter}');
  expect(onSave).toHaveBeenCalledWith('Northwind Labs');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Edit Trading name' })).toHaveFocus();
});

it('opens a long fact in a text area that shows the whole value and saves with Enter', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  const address = 'Unit 4, Harbour Works, 12 Quay Street, Eastbrook EB1 2AB';
  render(<KeyValueList form="settings" rows={[{ label: 'Address', hint: 'Shows on each invoice.', value: address, multiline: true, onSave }]} />);
  await user.click(screen.getByRole('button', { name: 'Edit Address' }));
  const field = within(screen.getByRole('dialog', { name: 'Edit address' })).getByRole('textbox', { name: 'Address' });
  expect(field.tagName).toBe('TEXTAREA');
  expect(field).toHaveFocus();
  expect(field).toHaveAccessibleDescription('Shows on each invoice.');
  await user.type(field, ' Rear{Enter}');
  expect(onSave).toHaveBeenCalledWith(`${address} Rear`);
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('cancels with Escape or Cancel, saves nothing, and gives the focus back to the link', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Add Phone' }));
  expect(screen.getByRole('dialog', { name: 'Add phone' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Phone' })).toHaveValue('');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Add Phone' })).toHaveFocus();
  await user.keyboard('{Enter}');
  await user.type(screen.getByRole('textbox', { name: 'Phone' }), '555');
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Add Phone' })).toHaveFocus();
  expect(onSave).not.toHaveBeenCalled();
});

it('keeps the modal open with the error line that the save returns or throws, and shows Save busy only while it waits', async () => {
  const user = userEvent.setup();
  let answer = (_: string | void) => {};
  const onSave = vi.fn()
    .mockReturnValueOnce('Enter the trading name.')
    .mockRejectedValueOnce(new Error('The server is busy.'))
    .mockReturnValueOnce(new Promise<string | void>(resolve => { answer = resolve; }));
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  const dialog = screen.getByRole('dialog', { name: 'Edit trading name' });
  const field = within(dialog).getByRole('textbox', { name: 'Trading name' });
  const save = within(dialog).getByRole('button', { name: 'Save' });
  await user.click(save);
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Enter the trading name.');
  expect(field).toHaveAttribute('aria-invalid', 'true');
  expect(save).not.toHaveAttribute('aria-busy');
  await user.click(save);
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('The server is busy.');
  await user.click(save);
  expect(save).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByRole('dialog')).toBe(dialog);
  fireEvent.submit(field.closest('form')!);
  expect(onSave).toHaveBeenCalledTimes(3);
  await act(async () => answer());
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(onSave).toHaveBeenCalledTimes(3);
});

it('drops a save that ends after Cancel or after another row opens', async () => {
  const user = userEvent.setup();
  const answers: ((problem?: string) => void)[] = [];
  const onSave = () => new Promise<string | void>(resolve => { answers.push(resolve); });
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await user.click(screen.getByRole('button', { name: 'Add Phone' }));
  const save = screen.getByRole('button', { name: 'Save' });
  expect(save).not.toHaveAttribute('aria-busy');
  await act(async () => answers[0]());
  expect(screen.getByRole('dialog', { name: 'Add phone' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Phone' })).toHaveFocus();
  await user.click(save);
  await user.keyboard('{Escape}');
  await act(async () => answers[1]('The server is busy.'));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('shows the saved value that the caller puts back in the rows, and the toast that the caller raises', async () => {
  const user = userEvent.setup();
  function Facts() {
    const [phone, setPhone] = useState('');
    const toast = useToast();
    const save = (value: string) => {
      setPhone(value);
      toast({ tone: 'success', title: 'Phone saved' });
    };
    return <KeyValueList form="settings" rows={[{ label: 'Phone', value: phone, inputMode: 'tel', autoComplete: 'tel', onSave: save }]} />;
  }
  render(<Toast><Facts /></Toast>);
  await user.click(screen.getByRole('button', { name: 'Add Phone' }));
  const field = within(screen.getByRole('dialog', { name: 'Add phone' })).getByRole('textbox', { name: 'Phone' });
  expect(field).toHaveAttribute('inputmode', 'tel');
  expect(field).toHaveAttribute('autocomplete', 'tel');
  await user.type(field, '+44 20 7946 0000{Enter}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(document.querySelector('.ui-kv__end-value')).toHaveTextContent('+44 20 7946 0000');
  expect(screen.getByRole('button', { name: 'Edit Phone' })).toHaveFocus();
  expect(screen.getByText('Phone saved')).toBeInTheDocument();
});

it('has no axe violations in setting rows, at rest and with the modal open on its error', async () => {
  const user = userEvent.setup();
  render(<main><KeyValueList form="settings" rows={settingRows(() => 'Enter the trading name.')} /></main>);
  const rules = { rules: { 'color-contrast': { enabled: false } } };
  expect((await axe.run(document.body, rules)).violations).toEqual([]);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByRole('alert');
  expect((await axe.run(document.body, rules)).violations).toEqual([]);
});

it.each(['Copied', 'Shown', 'Edit', 'SaveError', 'Saved'] as const)('the %s story reaches its state of the approved design', async (name) => {
  const { container } = render((Company.render as () => ReactElement)());
  await (states[name].play as (context: { canvasElement: HTMLElement }) => Promise<void>)({ canvasElement: container });
});
