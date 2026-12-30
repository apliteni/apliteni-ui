import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from '../primitives/Button';
import { SupplierDrawer, TermsDrawer } from './SupplierDrawer';

const meta = {
  title: 'Showcases/Supplier drawer',
  id: 'apps-supplier-drawer',
  component: SupplierDrawer,
  render: () => <SupplierDrawer />,
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
    docs: { description: { component: 'The widest Drawer holds one supplier and its table of invoices. The drawer body scrolls the table, and the table head stays below the drawer header. Load more adds the next rows, and the total closes the full list. Edit terms opens a form with controls of the medium size. All data is sample data.' } },
  },
} satisfies Meta<typeof SupplierDrawer>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (value: 'phone' | 'tablet' | 'laptop') => ({ viewport: { value, isRotated: false } });
const Terms = () => {
  const [open, setOpen] = useState(true);
  return <main className="ui-app__main"><h1>Suppliers</h1><div className="ui-toolbar"><Button onClick={() => setOpen(true)}>Edit terms</Button></div><TermsDrawer open={open} onClose={() => setOpen(false)} /></main>;
};

export const Phone: Story = { globals: at('phone') };
export const Tablet: Story = { globals: at('tablet') };
export const Laptop: Story = { globals: at('laptop') };
export const MediumFormPhone: Story = { globals: at('phone'), render: () => <Terms /> };
export const MediumFormTablet: Story = { globals: at('tablet'), render: () => <Terms /> };
export const MediumFormLaptop: Story = { globals: at('laptop'), render: () => <Terms /> };
