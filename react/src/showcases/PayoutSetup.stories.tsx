import type { Meta, StoryObj } from '@storybook/react';
import { PayoutSetup } from './PayoutSetup';

const meta = {
  title: 'Showcases/Payout setup',
  id: 'apps-payout-setup',
  component: PayoutSetup,
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
    docs: { description: { component: 'Setup steps in one row, with a step that waits for a provider. The steps come first, and the provider details stand beside them on a wide screen and below them on a phone. Upload moves the identity check from Blocked to Waiting for provider. The Check step shows each fact by its group, with one Edit for each group. All data is sample data.' } },
  },
} satisfies Meta<typeof PayoutSetup>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (value: 'phone' | 'tablet' | 'laptop') => ({ viewport: { value, isRotated: false } });

export const Phone: Story = { globals: at('phone') };
export const Tablet: Story = { globals: at('tablet') };
export const Laptop: Story = { globals: at('laptop') };
export const Uploaded: Story = { args: { uploaded: true }, globals: at('laptop') };
