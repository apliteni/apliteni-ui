import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { KeyValueList } from './KeyValueList';
import { Card } from './primitives/Card';
import { Toast, useToast } from './Toast';

const meta: Meta<typeof KeyValueList> = { id: 'react-keyvaluelist-settings', title: 'Components/KeyValueList settings', component: KeyValueList };
export default meta;

function CompanyFacts() {
  const toast = useToast();
  const [values, setValues] = useState({ trading: 'Northwind', email: 'billing@example.com', address: 'Unit 4, Harbour Works, 12 Quay Street, Eastbrook EB1 2AB', phone: '' });
  const saver = (key: keyof typeof values, label: string) => (value: string) => {
    if (!value.trim()) return `Enter the ${label.toLowerCase()}.`;
    setValues({ ...values, [key]: value.trim() });
    toast({ tone: 'success', title: `${label} saved` });
  };
  return <Card elevation="flat" title="Company" rows="lines">
    <KeyValueList form="settings" rows={[
      { label: 'Legal name', value: 'Northwind Studio Ltd', locked: 'Fixed after sign-up. Support can change it.' },
      { label: 'Customer ID', hint: 'Support asks for it.', value: 'CUS-48213-KX', copy: true },
      { label: 'API key', hint: 'Connects your own tools.', value: 'nw_live_8f2c41d09b7e4821', mask: '•••• •••• •••• 4821', copy: true },
      { label: 'Trading name', hint: 'Shows in the page header.', value: values.trading, onSave: saver('trading', 'Trading name') },
      { label: 'Billing email', hint: 'Receives each invoice.', value: values.email, copy: true, type: 'email', autoComplete: 'email', onSave: saver('email', 'Billing email') },
      { label: 'Address', hint: 'Shows on each invoice.', value: values.address, multiline: true, onSave: saver('address', 'Address') },
      { label: 'Phone', hint: 'For questions about a payment.', value: values.phone, inputMode: 'tel', autoComplete: 'tel', onSave: saver('phone', 'Phone') },
    ]} />
  </Card>;
}
export const Company: StoryObj = {
  render: () => <div style={{ maxWidth: 'var(--measure)' }}><Toast><CompanyFacts /></Toast></div>,
};

type Canvas = ReturnType<typeof within>;
const played = (steps: (canvas: Canvas) => Promise<void>): StoryObj => ({
  ...Company,
  play: async ({ canvasElement }) => steps(within(canvasElement)),
});
const editTradingName = async (canvas: Canvas) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Edit Trading name' }));
  const dialog = within(document.body).getByRole('dialog', { name: 'Edit trading name' });
  await userEvent.clear(within(dialog).getByRole('textbox', { name: 'Trading name' }));
};

export const Copied = played(async (canvas) => {
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => {} } });
  try {
    await userEvent.click(canvas.getByRole('button', { name: 'Copy customer ID' }));
    await expect(await canvas.findByText('Copied')).toBeInTheDocument();
  } finally {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});
export const Shown = played(async (canvas) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Show API key' }));
  await expect(canvas.getByText('nw_live_8f2c41d09b7e4821')).toBeVisible();
});
export const Edit = played(async (canvas) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Edit Billing email' }));
  const dialog = within(document.body).getByRole('dialog', { name: 'Edit billing email' });
  const field = within(dialog).getByRole('textbox', { name: 'Billing email' });
  await expect(field).toHaveFocus();
  await expect(field).toHaveAttribute('type', 'email');
  await expect(field).toHaveAttribute('autocomplete', 'email');
});
export const SaveError = played(async (canvas) => {
  await editTradingName(canvas);
  await userEvent.keyboard('{Enter}');
  const dialog = within(document.body).getByRole('dialog', { name: 'Edit trading name' });
  await expect(await within(dialog).findByRole('alert')).toHaveTextContent('Enter the trading name.');
});
export const Saved = played(async (canvas) => {
  await editTradingName(canvas);
  await userEvent.keyboard('Northwind Labs{Enter}');
  await expect(await within(document.body).findByText('Trading name saved')).toBeInTheDocument();
  await expect(within(document.body).queryByRole('dialog')).toBeNull();
  await expect(canvas.getByText('Northwind Labs')).toBeInTheDocument();
  await expect(canvas.getByRole('button', { name: 'Edit Trading name' })).toHaveFocus();
});
