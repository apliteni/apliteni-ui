import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { useState, type ReactElement } from 'react';
import { KeyValueList, type KeyValueSetting } from './KeyValueList';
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

it('edits one fact in its row: Enter saves, and the focus goes back to its Edit link', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  const field = screen.getByRole('textbox', { name: 'Trading name' });
  expect(field).toHaveFocus();
  expect(field).toHaveValue('Northwind');
  expect(field.closest('.ui-card__row')!.querySelector('dt .lab')).toHaveTextContent('Trading name');
  expect(document.querySelectorAll('.ui-modal, .rx-modal, [role="dialog"]')).toHaveLength(0);
  await user.clear(field);
  await user.type(field, 'Northwind Labs{Enter}');
  expect(onSave).toHaveBeenCalledWith('Northwind Labs');
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.getByRole('button', { name: 'Edit Trading name' })).toHaveFocus();
});

it('cancels with Escape or Cancel, saves nothing, keeps Escape in the row, and gives the focus back', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  const outer = vi.fn();
  render(<div onKeyDown={event => outer(event.key)}><KeyValueList form="settings" rows={settingRows(onSave)} /></div>);
  await user.click(screen.getByRole('button', { name: 'Add Phone' }));
  expect(screen.getByRole('textbox', { name: 'Phone' })).toHaveValue('');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(outer).not.toHaveBeenCalledWith('Escape');
  expect(screen.getByRole('button', { name: 'Add Phone' })).toHaveFocus();
  await user.keyboard('{Enter}');
  await user.type(screen.getByRole('textbox', { name: 'Phone' }), '555');
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.getByRole('button', { name: 'Add Phone' })).toHaveFocus();
  expect(onSave).not.toHaveBeenCalled();
});

it('keeps the field open with the error line that the save returns or throws, and shows Save busy only while it waits', async () => {
  const user = userEvent.setup();
  let answer = (_: string | void) => {};
  const onSave = vi.fn()
    .mockReturnValueOnce('Enter the trading name.')
    .mockRejectedValueOnce(new Error('The server is busy.'))
    .mockReturnValueOnce(new Promise<string | void>(resolve => { answer = resolve; }));
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  const field = screen.getByRole('textbox', { name: 'Trading name' });
  const save = screen.getByRole('button', { name: 'Save' });
  await user.click(save);
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter the trading name.');
  expect(field).toHaveAttribute('aria-invalid', 'true');
  expect(save).not.toHaveAttribute('aria-busy');
  await user.click(save);
  expect(await screen.findByRole('alert')).toHaveTextContent('The server is busy.');
  await user.click(save);
  expect(save).toHaveAttribute('aria-busy', 'true');
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(onSave).toHaveBeenCalledTimes(3);
  await act(async () => answer());
  expect(screen.queryByRole('textbox')).toBeNull();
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
  expect(screen.getByRole('textbox', { name: 'Phone' })).toHaveFocus();
  await user.click(save);
  await user.keyboard('{Escape}');
  await act(async () => answers[1]('The server is busy.'));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByRole('textbox')).toBeNull();
});

it('shows the saved value that the caller puts back in the rows', async () => {
  const user = userEvent.setup();
  function Facts() {
    const [phone, setPhone] = useState('');
    return <KeyValueList form="settings" rows={[{ label: 'Phone', value: phone, onSave: setPhone }]} />;
  }
  render(<Facts />);
  await user.click(screen.getByRole('button', { name: 'Add Phone' }));
  await user.type(screen.getByRole('textbox', { name: 'Phone' }), '+44 20 7946 0000{Enter}');
  expect(document.querySelector('.ui-kv__end-value')).toHaveTextContent('+44 20 7946 0000');
  expect(screen.getByRole('button', { name: 'Edit Phone' })).toHaveFocus();
});

it('has no axe violations in setting rows, at rest and with a field open on its error', async () => {
  const user = userEvent.setup();
  const { container } = render(<main><KeyValueList form="settings" rows={settingRows(() => 'Enter the trading name.')} /></main>);
  const rules = { rules: { 'color-contrast': { enabled: false } } };
  expect((await axe.run(container, rules)).violations).toEqual([]);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByRole('alert');
  expect((await axe.run(container, rules)).violations).toEqual([]);
});

it.each(['Copied', 'Shown', 'Edit', 'SaveError', 'Saved'] as const)('the %s story reaches its state of the approved design', async (name) => {
  const { container } = render((Company.render as () => ReactElement)());
  await (states[name].play as (context: { canvasElement: HTMLElement }) => Promise<void>)({ canvasElement: container });
});
