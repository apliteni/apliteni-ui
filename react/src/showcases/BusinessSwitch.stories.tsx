import type { Meta, StoryObj } from '@storybook/react';
import { BusinessSwitch } from './BusinessSwitch';

const meta = {
  title: 'Showcases/Business switch',
  id: 'apps-business-switch',
  component: BusinessSwitch,
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
    docs: { description: { component: 'A business switch alone at the head of the side band, outside the account menu. Its button names the open business, and its list ticks the current one. A pick changes the data and keeps the section. On a phone it stands at the head of the menu drawer, and the drawer stays open after a pick. All data is sample data.' } },
  },
} satisfies Meta<typeof BusinessSwitch>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (value: 'phone' | 'tablet' | 'laptop') => ({ viewport: { value, isRotated: false } });

export const Phone: Story = { globals: at('phone') };
export const Tablet: Story = { globals: at('tablet') };
export const Laptop: Story = { globals: at('laptop') };
