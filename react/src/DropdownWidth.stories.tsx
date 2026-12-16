import type { StoryObj } from '@storybook/react-vite';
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
