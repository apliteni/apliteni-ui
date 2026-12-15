import type { Meta, StoryObj } from '@storybook/react';
import { Repositories } from './Repositories';

const meta = {
  title: 'Showcases/Edit repositories', id: 'apps-edit-repositories', component: Repositories,
  render: args => <Repositories {...args} />,
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1440px', height: '900px' }, type: 'desktop' },
    } },
    docs: { description: { component: 'A dialog that edits a list of repositories. Each row holds its field and an x button that removes the row, on one line. Add row adds an empty row, Cancel drops the changes and Save keeps the filled rows. All data is sample data, and changes stay in this tab.' } },
  },
} satisfies Meta<typeof Repositories>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (value: 'phone' | 'tablet' | 'laptop') => ({ viewport: { value, isRotated: false } });
export const Phone: Story = { globals: at('phone') };
export const PhoneEmpty: Story = { args: { initial: [] }, globals: at('phone') };
export const Tablet: Story = { globals: at('tablet') };
export const TabletEmpty: Story = { args: { initial: [] }, globals: at('tablet') };
export const Laptop: Story = { globals: at('laptop') };
export const LaptopEmpty: Story = { args: { initial: [] }, globals: at('laptop') };
