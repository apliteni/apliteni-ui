import type { Meta, StoryObj } from '@storybook/react';
import { RuleStart } from './RuleStart';

const meta = {
  title: 'Showcases/Rule start',
  id: 'apps-rule-start',
  component: RuleStart,
  args: { defaultOpen: true },
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
    docs: { description: { component: 'A start dialog for a new transfer rule. The reader picks one of 4 templates or the empty form, or describes the rule in a sentence. Create draft opens the form in the same dialog. With a template and a sentence, the sentence fills the fields and the template gives the name. All data is sample data.' } },
  },
} satisfies Meta<typeof RuleStart>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (value: 'phone' | 'tablet' | 'laptop') => ({ viewport: { value, isRotated: false } });
const form = { defaultStart: 'repeat', defaultForm: true } as const;

export const StartPhone: Story = { globals: at('phone') };
export const StartTablet: Story = { globals: at('tablet') };
export const StartLaptop: Story = { globals: at('laptop') };
export const FormPhone: Story = { args: form, globals: at('phone') };
export const FormTablet: Story = { args: form, globals: at('tablet') };
export const FormLaptop: Story = { args: form, globals: at('laptop') };
