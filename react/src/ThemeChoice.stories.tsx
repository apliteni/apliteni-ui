import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { ThemeChoice } from './ThemeChoice';
import { Card } from './primitives/Card';

// The choice sets the frame's theme, as it sets the page's in a product. The card is as wide
// as a settings column, as on the Preferences page and in the account window.
const meta: Meta<typeof ThemeChoice> = {
  id: 'react-themechoice',
  title: 'Components/ThemeChoice',
  component: ThemeChoice,
  parameters: { layout: 'padded' },
  render: args => <div style={{ maxWidth: 'var(--measure)' }}><Card title="Theme"><ThemeChoice {...args} /></Card></div>,
};
export default meta;
type Story = StoryObj<typeof ThemeChoice>;

export const Default: Story = {};
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chosen = canvas.getAllByRole('radio').find(radio => (radio as HTMLInputElement).checked)!;
    chosen.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getAllByRole('radio').find(radio => (radio as HTMLInputElement).checked)).toHaveFocus();
  },
};
