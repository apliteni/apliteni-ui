import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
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
      { label: 'Billing email', hint: 'Receives each invoice.', value: values.email, copy: true, onSave: saver('email', 'Billing email') },
      { label: 'Address', hint: 'Shows on each invoice.', value: values.address, onSave: saver('address', 'Address') },
      { label: 'Phone', hint: 'For questions about a payment.', value: values.phone, onSave: saver('phone', 'Phone') },
    ]} />
  </Card>;
}
export const Company: StoryObj = {
  render: () => <div style={{ maxWidth: 'var(--measure)' }}><Toast><CompanyFacts /></Toast></div>,
};
