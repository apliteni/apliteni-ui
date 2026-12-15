import type { Meta, StoryObj } from '@storybook/react';
import { ProjectDrawer } from './ProjectDrawer';

const meta = {
  title: 'Showcases/Project drawer',
  id: 'apps-project-drawer',
  component: ProjectDrawer,
  args: { defaultOpen: 'p-118' },
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
    docs: { description: { component: 'A list of projects with a search field and filters. A project name opens its record in a Drawer over the list. While the Drawer is open, the row of the record has the current mark. After the close, the list keeps its scroll place and the focus is on the project name. All data is sample data.' } },
  },
} satisfies Meta<typeof ProjectDrawer>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (value: 'phone' | 'tablet' | 'laptop') => ({ viewport: { value, isRotated: false } });

export const List: Story = { args: { defaultOpen: undefined }, globals: at('laptop') };
export const Phone: Story = { globals: at('phone') };
export const Tablet: Story = { globals: at('tablet') };
export const Laptop: Story = { globals: at('laptop') };
