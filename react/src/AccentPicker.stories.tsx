import { useState } from 'react';
import { ACCENTS } from '@apliteni/apliteni-ui';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { AccentPicker, type Accent } from './AccentPicker';

function Preview({ initial = 'default', options }: { initial?: Accent; options?: readonly Accent[] }) {
  const [value, setValue] = useState<Accent>(initial);
  return <div style={{ background: 'var(--surface)', padding: 'var(--space-4)' }}>
    <p>Accent</p><AccentPicker value={value} onChange={setValue} options={options} />
  </div>;
}

const meta: Meta<typeof AccentPicker> = {
  id: 'react-accentpicker',
  title: 'Components/AccentPicker',
  component: AccentPicker,
  render: () => <Preview />,
};
export default meta;
type Story = StoryObj<typeof AccentPicker>;

export const Default: Story = {};
export const Phoenix: Story = { render: () => <Preview initial="phoenix" /> };
export const Ocean: Story = { render: () => <Preview initial="ocean" /> };
export const Emerald: Story = { render: () => <Preview initial="emerald" /> };
export const Subset: Story = { render: () => <Preview initial="ocean" options={['ocean', 'emerald']} /> };
// One strip per accent, each with that accent selected. Switch the toolbar's
// accent and the ticks stay where they are: the mark is not an accent, so it says
// which swatch is on whatever the page is wearing.
export const Selected: Story = {
  render: () => <div style={{ background: 'var(--surface)', padding: 'var(--space-4)', display: 'grid', gap: 'var(--space-4)' }}>
    {ACCENTS.map(accent => <Preview key={accent} initial={accent} />)}
  </div>,
};

export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const phoenix = canvas.getByRole('button', { name: 'Phoenix accent' });
    phoenix.focus();
    await userEvent.keyboard('{Enter}');
    await expect(phoenix).toHaveAttribute('aria-pressed', 'true');
    await expect(phoenix).toHaveFocus();
  },
};
