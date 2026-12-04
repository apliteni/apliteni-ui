import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Tabs } from './Tabs';

const meta: Meta<typeof Tabs> = { id: 'react-tabs', title: 'Components/Tabs', component: Tabs };
export default meta;

function Example({ counts = false, initial = 'overview', fresh = false }) {
  const [value, onChange] = useState(initial);
  return <Tabs label="Account sections" value={value} onChange={onChange} items={[
    { value: 'overview', label: 'Overview', panel: <p>Account overview</p> },
    ...(fresh ? [{ value: 'rules', label: 'Rules', isNew: value !== 'rules', panel: <p>Payout rules</p> }] : []),
    { value: 'activity', label: 'Activity', count: counts ? 3 : undefined, panel: <p>Recent activity</p> },
    // Three tabs with the dot fit a 360px phone; the kit's tab list neither wraps nor scrolls.
    ...(fresh ? [] : [{ value: 'settings', label: 'Settings', count: counts ? 0 : undefined, panel: <p>Account settings</p> }]),
  ]} />;
}

export const Default: StoryObj<typeof Tabs> = { render: () => <Example /> };
export const WithCounts: StoryObj<typeof Tabs> = { render: () => <Example counts /> };
// #979: the new-item dot. Opening the tab hides it and keeps its room.
export const NewItem: StoryObj<typeof Tabs> = { render: () => <Example fresh /> };
export const Active: StoryObj<typeof Tabs> = { render: () => <Example initial="activity" /> };
export const Hover: StoryObj<typeof Tabs> = {
  render: () => <Example />,
  parameters: { docs: { description: { story: 'Hover a tab to see its hover state.' } } },
};
