import type { StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Dropdown } from './Dropdown';

export default { id: 'react-dropdown-width', title: 'Components/Dropdown width', component: Dropdown };

const longLabels = [
  'Bank fees',
  'Insurance',
  'Fees for equipment rental, maintenance, inspection and repair contracts',
  'Legal, accounting and professional services for regional offices and field teams',
];

export const OptionWidth: StoryObj<typeof Dropdown> = {
  args: {
    ariaLabel: 'Category', size: 'sm', search: true,
    items: longLabels.map(label => ({ label, value: label })),
  },
  render: args => <div className="ui-toolbar">
    <Dropdown {...args} />
    <Dropdown variant="select" size="sm" ariaLabel="Account" items={[
      { label: 'Main', value: 'main' }, { label: 'Reserve', value: 'reserve' },
    ]} />
  </div>,
};

export const FractionalWidth: StoryObj<typeof Dropdown> = {
  args: {
    ariaLabel: 'Workspace', size: 'sm', search: true,
    items: ['Willow Billing', 'Cobalt Desk', 'Maple Tally'].map(label => ({ label, value: label })),
  },
  render: args => <div className="ui-toolbar"><Dropdown {...args} /></div>,
};

const cutOptions = [
  { label: 'Rent', value: 'rent' },
  { label: 'Software subscriptions for the design and research teams, billed once a year', value: 'software-year' },
  { label: 'Software subscriptions for the sales and support teams, billed each month', value: 'software-month' },
  { label: 'Bank fees', value: 'bank' },
  { label: 'Professional services from outside advisers, auditors and tax consultants', value: 'services',
    description: 'Legal, tax and audit work that an outside firm bills by the hour or by the project, with the travel costs of its staff' },
  { label: 'Training', description: 'Courses, books and conference tickets', value: 'training' },
];

export const CutOptions: StoryObj<typeof Dropdown> = {
  parameters: { layout: 'padded' },
  render: () => {
    const [on, setOn] = useState(['rent']);
    return <div className="ui-toolbar">
      <Dropdown variant="menu" ariaLabel="Actions" triggerContent="Actions" items={[
        { label: 'Rename', value: 'rename' },
        { label: 'Share with the accounting team and each outside reviewer of this quarter', value: 'share' },
        { label: 'Export every expense of the current financial year as a spreadsheet', value: 'export',
          description: 'The file holds one line for each expense, with its category, its cost centre and the person who approved it' },
        { label: 'Archive', value: 'archive' },
      ]} />
      <Dropdown variant="select" ariaLabel="Category" items={cutOptions} />
      <Dropdown multiple ariaLabel="Also applies to" placeholder="Also applies to"
        items={cutOptions.map(item => ({ ...item, selected: on.includes(item.value) }))}
        onSelect={value => setOn(now => now.includes(String(value)) ? now.filter(v => v !== value) : [...now, String(value)])} />
      <Dropdown variant="select" ariaLabel="Fallback category" search items={cutOptions} />
    </div>;
  },
};
