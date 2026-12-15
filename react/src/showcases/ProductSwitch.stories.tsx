import type { Meta, StoryObj } from '@storybook/react';
import { ProductSwitch } from './ProductSwitch';

const meta = {
  title: 'Showcases/Product switch',
  id: 'apps-product-switch',
  component: ProductSwitch,
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
    docs: { description: { component: 'A product switch at the head of the side band. Product tiles with a glyph and a name mark the current product. A new product has the new dot until the reader opens it one time. On a phone the tiles stand at the head of the menu drawer, and a pick closes the drawer. All data is sample data.' } },
  },
} satisfies Meta<typeof ProductSwitch>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (value: 'phone' | 'tablet' | 'laptop') => ({ viewport: { value, isRotated: false } });

export const Phone: Story = { globals: at('phone') };
export const Tablet: Story = { globals: at('tablet') };
export const Laptop: Story = { globals: at('laptop') };
export const SixProducts: Story = { args: { products: 6 }, globals: at('laptop') };
export const NotSetUpPhone: Story = { args: { defaultProduct: 'payroll' }, globals: at('phone') };
export const NotSetUpLaptop: Story = { args: { defaultProduct: 'payroll' }, globals: at('laptop') };
