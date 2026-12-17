import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import axe from 'axe-core';
import { useState, type ReactElement } from 'react';
import { KeyValueList, type KeyValueSetting } from './KeyValueList';
import * as states from './KeyValueList.settings.stories';
import { Settings } from './showcases/Settings';

afterEach(cleanup);

const settingRows = (onSave: KeyValueSetting['onSave'] = () => {}): KeyValueSetting[] => [
  { label: 'Legal name', value: 'Northwind Studio Ltd', locked: 'Fixed after sign-up.' },
  { label: 'API key', hint: 'Connects your own tools.', value: 'nw_live_4821', mask: '•••• 4821', copy: true },
  { label: 'Trading name', hint: 'Shows in the page header.', value: 'Northwind', onSave },
  { label: 'Phone', hint: 'For questions about a payment.', value: '', onSave },
  { label: 'Address', value: ['12 Quay Road', 'Northport NP4 2AB'] },
  { label: 'Password', mask: '••••••', onEdit: () => {} },
  { label: 'Fax' },
];
const settingCells = () => [...document.querySelectorAll('.ui-kv--settings > .ui-card__row')].map(row => [
  row.querySelector('dt .lab')!.textContent, row.querySelector('dt .hint:not(.ui-kv__note)')?.textContent ?? null, row.querySelector('dd')!.textContent,
]);
const statusOf = (link: string) => screen.getByRole('button', { name: link }).parentElement!.querySelector('[role="status"]');
const deferred = () => {
  let answer = (_?: string | void) => {};
  const promise = new Promise<string | void>(resolve => { answer = resolve; });
  return { promise, answer };
};

it('sets each setting row as a label and a hint, then the value in its own column with its link under it', () => {
  render(<KeyValueList form="settings" rows={settingRows()} />);
  expect(document.querySelector('dl')).toHaveClass('ui-kv', 'ui-kv--settings');
  expect(settingCells()).toEqual([
    ['Legal name', null, 'Northwind Studio Ltd'],
    ['API key', 'Connects your own tools.', '•••• 4821⁠'],
    ['Trading name', 'Shows in the page header.', 'NorthwindEdit'],
    ['Phone', 'For questions about a payment.', 'Add'],
    ['Address', null, '12 Quay RoadNorthport NP4 2AB'],
    ['Password', null, '••••••HiddenChange'],
    ['Fax', null, '—'],
  ]);
  const edit = screen.getByRole('button', { name: 'Edit Trading name' });
  expect(edit).toHaveClass('ui-btn--link');
  expect(edit.querySelector('svg')).toBeNull();
  expect(edit.parentElement).toHaveClass('ui-kv__act');
  expect(edit.closest('dd')!.firstElementChild).toHaveClass('ui-kv__value');
  expect([...document.querySelectorAll('.ui-kv__value .ui-kv__line')].map(line => line.textContent)).toEqual(['Northwind Studio Ltd', 'Northwind', '12 Quay Road', 'Northport NP4 2AB']);
  expect(statusOf('Edit Trading name')).toBeEmptyDOMElement();
  expect(screen.getByRole('button', { name: 'Change Password' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Legal name/ })).toBeNull();
  expect(screen.queryByRole('button', { name: /Show password/i })).toBeNull();
});

it('shows a hidden value with its glyph, and copies the real value while it is hidden', async () => {
  const write = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText: write } });
  render(<KeyValueList form="settings" rows={settingRows()} />);
  expect(screen.queryByText('nw_live_4821')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Copy API key' }));
  expect(write).toHaveBeenCalledWith('nw_live_4821');
  expect(await screen.findByText('Copied')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Show API key' }));
  expect(screen.getByText('nw_live_4821')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Hide API key' }));
  expect(screen.getByText('•••• 4821')).toBeVisible();
  vi.unstubAllGlobals();
});

it('opens a modal form that names the fact, keeps it open on a refused value, and closes on Update with the focus on the link', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockReturnValueOnce('Enter the trading name.').mockReturnValueOnce(undefined);
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  const dialog = screen.getByRole('dialog', { name: 'Edit trading name' });
  const field = within(dialog).getByRole('textbox', { name: 'Trading name' });
  expect(field).toHaveFocus();
  expect(field).toHaveValue('Northwind');
  expect(field).toHaveAccessibleDescription('Shows in the page header.');
  expect(document.querySelector('.ui-kv--settings input')).toBeNull();
  expect([...dialog.querySelectorAll('.rx-modal__foot button')].map(button => button.textContent)).toEqual(['Cancel', 'Update']);
  expect(within(dialog).getByRole('button', { name: 'Update' })).toHaveAttribute('form', field.closest('form')!.id);
  await user.keyboard('{Enter}');
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Enter the trading name.');
  expect(screen.getByRole('dialog')).toBe(dialog);
  await user.clear(field);
  await user.type(field, 'Northwind Labs{Enter}');
  expect(onSave).toHaveBeenLastCalledWith('Northwind Labs', ['Northwind Labs']);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Edit Trading name' })).toHaveFocus();
  expect(statusOf('Edit Trading name')).toHaveTextContent('Saved');
});

it('closes the modal at once on Update, says Saving… on the line of the link, then Saved', async () => {
  const user = userEvent.setup();
  const save = deferred();
  render(<KeyValueList form="settings" rows={settingRows(() => save.promise)} />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  await user.click(screen.getByRole('button', { name: 'Update' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(statusOf('Edit Trading name')).toHaveTextContent('Saving…');
  expect(statusOf('Edit Trading name')).not.toHaveClass('ui-kv__status--failed');
  expect(screen.getByRole('button', { name: 'Edit Trading name' })).toBeEnabled();
  await act(async () => save.answer());
  expect(statusOf('Edit Trading name')).toHaveTextContent('Saved');
});

it('says Error: Not saved. with Retry after a refused or thrown save, and Retry sends the same value again', async () => {
  const user = userEvent.setup();
  const again = deferred();
  const onSave = vi.fn()
    .mockResolvedValueOnce('The server is busy.')
    .mockRejectedValueOnce(new Error('Offline'))
    .mockReturnValueOnce(again.promise);
  render(<KeyValueList form="settings" rows={settingRows(onSave)} focusAfterAction />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  await user.clear(screen.getByRole('textbox', { name: 'Trading name' }));
  await user.type(screen.getByRole('textbox', { name: 'Trading name' }), 'Northwind Labs{Enter}');
  expect(await screen.findByText('Error: Not saved.')).toBe(statusOf('Edit Trading name'));
  expect(statusOf('Edit Trading name')).toHaveClass('ui-kv__status--failed');
  await user.click(screen.getByRole('button', { name: 'Retry Trading name' }));
  expect(await screen.findByText('Error: Not saved.')).toBe(statusOf('Edit Trading name'));
  await user.click(screen.getByRole('button', { name: 'Retry Trading name' }));
  expect(statusOf('Edit Trading name')).toHaveTextContent('Saving…');
  expect(screen.getByRole('button', { name: 'Edit Trading name' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Retry Trading name' })).toBeNull();
  await act(async () => again.answer());
  expect(statusOf('Edit Trading name')).toHaveTextContent('Saved');
  expect(onSave.mock.calls.map(call => call[0])).toEqual(['Northwind Labs', 'Northwind Labs', 'Northwind Labs']);
});

it('moves the focus to the Edit link after a Retry by default', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValue('The server is busy.');
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  await user.clear(screen.getByRole('textbox', { name: 'Trading name' }));
  await user.type(screen.getByRole('textbox', { name: 'Trading name' }), 'Northwind Labs{Enter}');
  expect(await screen.findByText('Error: Not saved.')).toBe(statusOf('Edit Trading name'));
  await user.click(screen.getByRole('button', { name: 'Retry Trading name' }));
  expect(screen.getByRole('button', { name: 'Edit Trading name' })).toHaveFocus();
});

// A controlled row that stays failed keeps the Retry mark, and the mark keeps the focus.
it('keeps the focus on Retry when a controlled row stays failed by default', async () => {
  const user = userEvent.setup();
  const onRetry = vi.fn();
  const rows: KeyValueSetting[] = [
    { label: 'Trading name', value: 'Northwind', onSave: () => {}, status: 'failed', onRetry },
  ];
  render(<KeyValueList form="settings" rows={rows} />);
  const retry = screen.getByRole('button', { name: 'Retry Trading name' });
  await user.click(retry);
  expect(onRetry).toHaveBeenCalled();
  expect(retry).toHaveFocus();
});

// The opt-in move is tied to the press, not to a focus followed by a rerender.
it('keeps the focus on Retry when the app opts in but the row only rerenders', () => {
  function Harness() {
    const [, setTick] = useState(0);
    return <>
      <KeyValueList form="settings" rows={[
        { label: 'Trading name', value: 'Northwind', onSave: () => {}, status: 'failed', onRetry: () => {} },
      ]} focusAfterAction />
      <button type="button" onClick={() => setTick(t => t + 1)}>Rerender</button>
    </>;
  }
  render(<Harness />);
  screen.getByRole('button', { name: 'Retry Trading name' }).focus();
  fireEvent.click(screen.getByRole('button', { name: 'Rerender' }));
  expect(screen.getByRole('button', { name: 'Retry Trading name' })).toHaveFocus();
});

// The opt-in move runs at the press even when the controlled row keeps its value and no render follows.
it('moves the focus to the Edit link at the Retry press when the app asks, even without a render', () => {
  const onRetry = vi.fn();
  render(<KeyValueList form="settings" rows={[
    { label: 'Trading name', value: 'Northwind', onSave: () => {}, status: 'failed', onRetry },
  ]} focusAfterAction />);
  fireEvent.click(screen.getByRole('button', { name: 'Retry Trading name' }));
  expect(onRetry).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Edit Trading name' })).toHaveFocus();
});

it('keeps the status of the last save when an earlier answer comes late', async () => {
  const user = userEvent.setup();
  const first = deferred();
  const second = deferred();
  const onSave = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const { unmount } = render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  for (let n = 0; n < 2; n++) {
    await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
    await user.click(screen.getByRole('button', { name: 'Update' }));
  }
  await act(async () => second.answer());
  expect(statusOf('Edit Trading name')).toHaveTextContent('Saved');
  await act(async () => first.answer('The server is busy.'));
  expect(statusOf('Edit Trading name')).toHaveTextContent('Saved');
  unmount();
});

it('cancels with Escape or Cancel, saves nothing, and gives the focus back to the link', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<KeyValueList form="settings" rows={settingRows(onSave)} />);
  await user.click(screen.getByRole('button', { name: 'Add Phone' }));
  expect(screen.getByRole('dialog', { name: 'Add phone' })).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Add Phone' })).toHaveFocus();
  await user.keyboard('{Enter}');
  await user.type(screen.getByRole('textbox', { name: 'Phone' }), '555');
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Add Phone' })).toHaveFocus();
  expect(onSave).not.toHaveBeenCalled();
  expect(statusOf('Add Phone')).toBeEmptyDOMElement();
});

it('opens a long fact in a text area with the keyboard options, and Enter updates it', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  const address = 'Unit 4, Harbour Works, 12 Quay Street, Eastbrook EB1 2AB';
  render(<KeyValueList form="settings" rows={[
    { label: 'Address', hint: 'Shows on each invoice.', value: address, multiline: true, autoComplete: 'street-address', onSave },
    { label: 'Phone', value: '', inputMode: 'tel', autoComplete: 'tel', onSave },
  ]} />);
  await user.click(screen.getByRole('button', { name: 'Edit Address' }));
  const field = within(screen.getByRole('dialog', { name: 'Edit address' })).getByRole('textbox', { name: 'Address' });
  expect(field.tagName).toBe('TEXTAREA');
  expect(field).toHaveAttribute('autocomplete', 'street-address');
  await user.type(field, ' Rear{Enter}');
  expect(onSave).toHaveBeenCalledWith(`${address} Rear`, [`${address} Rear`]);
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Add Phone' }));
  const phone = screen.getByRole('textbox', { name: 'Phone' });
  expect(phone).toHaveAttribute('inputmode', 'tel');
  expect(phone).toHaveAttribute('autocomplete', 'tel');
});

it('opens a fact of several parts with one field for each part, and gives the parts to onSave', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<KeyValueList form="settings" rows={[{ label: 'Address', value: ['12 Quay Road', 'United Kingdom'], onSave, parts: [
    { label: 'Country', value: 'United Kingdom', options: ['United Kingdom', 'Spain'], autoComplete: 'country-name' },
    { label: 'Address line 1', value: '12 Quay Road', autoComplete: 'address-line1' },
    { label: 'Postal code', value: 'NP4 2AB', width: 'third' },
  ] }]} />);
  await user.click(screen.getByRole('button', { name: 'Edit Address' }));
  const dialog = screen.getByRole('dialog', { name: 'Edit address' });
  expect(within(dialog).getByRole('textbox', { name: 'Postal code' }).closest('.ui-kv__part')).toHaveClass('ui-kv__part--third');
  expect(within(dialog).getByRole('textbox', { name: 'Address line 1' }).closest('.ui-kv__part')).toHaveClass('ui-kv__part', { exact: true });
  const country = within(dialog).getByRole('combobox', { name: 'Country' });
  expect(country).toHaveFocus();
  expect(country).toHaveValue('United Kingdom');
  expect(within(dialog).getByRole('textbox', { name: 'Address line 1' })).toHaveAttribute('autocomplete', 'address-line1');
  await user.selectOptions(country, 'Spain');
  await user.type(within(dialog).getByRole('textbox', { name: 'Address line 1' }), ' B');
  await user.click(within(dialog).getByRole('button', { name: 'Update' }));
  expect(onSave).toHaveBeenCalledWith('Spain\n12 Quay Road B\nNP4 2AB', ['Spain', '12 Quay Road B', 'NP4 2AB']);
});

it('opens the note of a fixed value from its info button, and closes it with Escape or a press outside', async () => {
  const user = userEvent.setup();
  render(<KeyValueList form="settings" rows={settingRows()} />);
  const about = screen.getByRole('button', { name: 'About legal name' });
  const note = screen.getByText('Fixed after sign-up.');
  expect(about).toHaveAttribute('aria-expanded', 'false');
  expect(note).not.toBeVisible();
  await user.click(about);
  expect(about).toHaveAttribute('aria-expanded', 'true');
  expect(note).toBeVisible();
  expect(note.id).toBe(about.getAttribute('aria-controls'));
  await user.keyboard('{Escape}');
  expect(note).not.toBeVisible();
  expect(about).toHaveFocus();
  await user.click(about);
  await user.click(note);
  expect(note).toBeVisible();
  await user.click(document.body);
  expect(note).not.toBeVisible();
});

it('sends a change request of a fixed value from its own modal, and waits for the answer there', async () => {
  const user = userEvent.setup();
  const answer = deferred();
  const onRequest = vi.fn().mockReturnValueOnce('Enter the new name.').mockReturnValueOnce(answer.promise);
  render(<KeyValueList form="settings" rows={[{ label: 'Legal name', value: 'Sam Rivera', locked: 'Support changes it.', onRequest }]} />);
  await user.click(screen.getByRole('button', { name: 'Request change Legal name' }));
  const dialog = screen.getByRole('dialog', { name: 'Request a change to your legal name' });
  const field = within(dialog).getByRole('textbox', { name: 'New legal name' });
  expect(field).toHaveValue('');
  expect(field).toHaveAccessibleDescription('Support changes it.');
  const send = within(dialog).getByRole('button', { name: 'Send request' });
  await user.click(send);
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Enter the new name.');
  await user.type(field, 'Sam R. Rivera');
  await user.click(send);
  expect(send).toHaveAttribute('aria-busy', 'true');
  fireEvent.submit(field.closest('form')!);
  expect(onRequest).toHaveBeenCalledTimes(2);
  await act(async () => answer.answer());
  expect(onRequest).toHaveBeenLastCalledWith('Sam R. Rivera');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText('Sam Rivera')).toBeInTheDocument();
  expect(statusOf('Request change Legal name')).toBeEmptyDOMElement();
});

it('drops a change request that ends after Cancel', async () => {
  const user = userEvent.setup();
  const answer = deferred();
  render(<KeyValueList form="settings" rows={[{ label: 'Legal name', value: 'Sam Rivera', locked: 'Support changes it.', onRequest: () => answer.promise }]} />);
  await user.click(screen.getByRole('button', { name: 'Request change Legal name' }));
  await user.click(screen.getByRole('button', { name: 'Send request' }));
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  await user.click(screen.getByRole('button', { name: 'Request change Legal name' }));
  await act(async () => answer.answer('The server is busy.'));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('button', { name: 'Send request' })).not.toHaveAttribute('aria-busy');
});

it('lets the screen own the modal of a row with onEdit, and shows the status and Retry that the screen sets', async () => {
  const user = userEvent.setup();
  const onEdit = vi.fn();
  const onRetry = vi.fn();
  const row = { label: 'Notifications', value: ['A summary email every week', 'Desktop alerts on'], onEdit, onRetry };
  const { rerender } = render(<KeyValueList form="settings" rows={[row]} />);
  await user.click(screen.getByRole('button', { name: 'Edit Notifications' }));
  expect(onEdit).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('dialog')).toBeNull();
  rerender(<KeyValueList form="settings" rows={[{ ...row, status: 'saving' }]} />);
  expect(statusOf('Edit Notifications')).toHaveTextContent('Saving…');
  rerender(<KeyValueList form="settings" rows={[{ ...row, status: 'failed' }]} />);
  expect(statusOf('Edit Notifications')).toHaveTextContent('Error: Not saved.');
  await user.click(screen.getByRole('button', { name: 'Retry Notifications' }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

it('has no axe violations in setting rows, at rest, with a note open, a failed save and the modal on its error', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn().mockResolvedValueOnce('The server is busy.').mockReturnValue('Enter the trading name.');
  render(<main><KeyValueList form="settings" rows={settingRows(onSave)} /></main>);
  const rules = { rules: { 'color-contrast': { enabled: false } } };
  expect((await axe.run(document.body, rules)).violations).toEqual([]);
  await user.click(screen.getByRole('button', { name: 'About legal name' }));
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  await user.click(screen.getByRole('button', { name: 'Update' }));
  await screen.findByText('Error: Not saved.');
  expect((await axe.run(document.body, rules)).violations).toEqual([]);
  await user.click(screen.getByRole('button', { name: 'Edit Trading name' }));
  await user.click(screen.getByRole('button', { name: 'Update' }));
  await screen.findByRole('alert');
  expect((await axe.run(document.body, rules)).violations).toEqual([]);
});

it('lays the settings page in the main column, with the delete button in the value column', () => {
  render(<Settings />);
  expect(screen.getByRole('main')).toHaveClass('ui-app__main');
  expect(screen.getByRole('button', { name: 'Delete account' }).closest('dd')).toHaveClass('ui-kv__end');
});

it('says an email change in the emails modal, not in a toast, and gives the focus back to Add', async () => {
  const user = userEvent.setup();
  render(<Settings />);
  await user.click(screen.getByRole('button', { name: 'Edit Emails' }));
  const dialog = screen.getByRole('dialog', { name: 'Emails' });
  await user.click(within(dialog).getByRole('button', { name: 'Add' }));
  await user.type(within(dialog).getByRole('textbox', { name: 'New email address' }), 'sam.home@example.com{Enter}');
  expect(within(dialog).getByRole('button', { name: 'Add' })).toHaveFocus();
  expect(within(dialog).getByText('Email added')).toHaveAttribute('role', 'status');
  expect(within(dialog).getByText('sam.home@example.com')).toBeVisible();
  expect(document.querySelector('.ui-toast')).toBeNull();
});

it('shows each password error under its own field, and puts the focus on the first', async () => {
  const user = userEvent.setup();
  render(<Settings />);
  await user.click(screen.getByRole('button', { name: 'Change Password' }));
  const dialog = screen.getByRole('dialog', { name: 'Change password' });
  await user.click(within(dialog).getByRole('button', { name: 'Update' }));
  expect(within(dialog).getByLabelText('Current password')).toHaveFocus();
  expect(within(dialog).getByLabelText('Current password')).toHaveAccessibleDescription('Enter your current password.');
  expect(within(dialog).getByLabelText('New password')).toHaveAccessibleDescription('Enter a new password of 12 or more characters.');
});

it('saves the Theme row on a pick in the theme modal', async () => {
  const user = userEvent.setup();
  render(<Settings server="hold" />);
  await user.click(screen.getByRole('button', { name: 'Edit Theme' }));
  const cards = within(screen.getByRole('dialog', { name: 'Theme' })).getAllByRole('radio');
  const first = cards.find(card => (card as HTMLInputElement).checked)!;
  await user.click(cards.find(card => card !== first)!);
  expect(statusOf('Edit Theme')).toHaveTextContent('Saving…');
  await user.click(first);
});

it('gives the three groups of the notifications modal one label style', async () => {
  const user = userEvent.setup();
  render(<Settings />);
  await user.click(screen.getByRole('button', { name: 'Edit Notifications' }));
  const dialog = screen.getByRole('dialog', { name: 'Edit notifications' });
  expect(['Email notifications', 'Summary email', 'Desktop alerts'].map(label => within(dialog).getByText(label).className))
    .toEqual(['ui-field__label', 'ui-field__label', 'ui-field__label']);
});

const played = ['Saving', 'Saved', 'Failed', 'NameEditor', 'AddressEditor', 'EmailsEditor', 'PasswordEditor', 'ThemeEditor',
  'WorkspaceEditor', 'NotificationsEditor', 'PrivacyEditor', 'Hint', 'RequestChange', 'DeleteConfirm'] as const;
it.each(played)('the %s story reaches its state of the approved design', async (name) => {
  const story = states[name];
  const { container } = render((story.render as () => ReactElement)());
  await (story.play as (context: { canvasElement: HTMLElement }) => Promise<void>)({ canvasElement: container });
});

it('gives each state of the settings page a story', () => {
  expect(Object.keys(states).filter(key => key !== 'default').sort()).toEqual(['Idle', ...played].sort());
});
