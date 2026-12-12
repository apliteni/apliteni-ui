import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { KeyValueList } from './KeyValueList';
import { Settings, type SettingsServer } from './showcases/Settings';

const meta: Meta<typeof KeyValueList> = { id: 'react-keyvaluelist-settings', title: 'Components/KeyValueList settings', component: KeyValueList, parameters: { layout: 'fullscreen' } };
export default meta;

type Canvas = ReturnType<typeof within>;
const page = within(document.body);
const played = (steps: (canvas: Canvas) => Promise<void>, server: SettingsServer = 'sample'): StoryObj => ({
  render: () => <Settings server={server} />,
  play: async ({ canvasElement }) => steps(within(canvasElement)),
});
const open = (link: string, dialog: string) => async (canvas: Canvas) => {
  await userEvent.click(canvas.getByRole('button', { name: link }));
  const shown = await page.findByRole(dialog === 'Delete this account?' ? 'alertdialog' : 'dialog', { name: dialog });
  await waitFor(() => expect(shown).toBeVisible());
};
const renameTo = async (canvas: Canvas) => {
  await open('Edit Display name', 'Edit display name')(canvas);
  const field = page.getByRole('textbox', { name: 'Display name' });
  await userEvent.clear(field);
  await userEvent.type(field, 'Sam Rivera');
  await userEvent.click(page.getByRole('button', { name: 'Update' }));
  await expect(canvas.getByRole('button', { name: 'Edit Display name' }).closest('dd')!.querySelector('.ui-kv__value')).toHaveTextContent('Sam Rivera');
};
const statusOf = (canvas: Canvas) => canvas.getByRole('button', { name: 'Edit Display name' }).parentElement!.querySelector('[role="status"]');

export const Idle: StoryObj = { render: () => <Settings /> };
export const Saving = played(async (canvas) => {
  await renameTo(canvas);
  await expect(statusOf(canvas)).toHaveTextContent('Saving…');
}, 'hold');
export const Saved = played(async (canvas) => {
  await renameTo(canvas);
  await expect(await canvas.findByText('Saved')).toBe(statusOf(canvas));
}, 'now');
export const Failed = played(async (canvas) => {
  await renameTo(canvas);
  await expect(await canvas.findByText('Error: Not saved.')).toBe(statusOf(canvas));
  await expect(canvas.getByRole('button', { name: 'Retry Display name' })).toBeVisible();
}, 'refuse');
export const NameEditor = played(open('Edit Display name', 'Edit display name'));
export const AddressEditor = played(open('Edit Address', 'Edit address'));
export const EmailsEditor = played(open('Edit Emails', 'Emails'));
export const PasswordEditor = played(open('Change Password', 'Change password'));
export const ThemeEditor = played(open('Edit Theme', 'Theme'));
export const WorkspaceEditor = played(open('Edit Workspace URL', 'Edit workspace URL'));
export const NotificationsEditor = played(open('Edit Notifications', 'Edit notifications'));
export const PrivacyEditor = played(open('Edit Data use', 'Edit privacy'));
export const Hint = played(async (canvas) => {
  await userEvent.click(canvas.getByRole('button', { name: 'About legal name' }));
  await expect(canvas.getByText('Your legal name comes from your identity check. Support changes it.')).toBeVisible();
});
export const RequestChange = played(open('Request change Legal name', 'Request a change to your legal name'));
export const DeleteConfirm = played(open('Delete account', 'Delete this account?'));
