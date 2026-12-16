import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Wizard } from './Wizard';
import { MonthCloseChecks, type MonthCloseStage } from './showcases/MonthClose';

const meta: Meta<typeof Wizard> = { title: 'Components/Wizard', component: Wizard, id: 'react-wizard' };
export default meta;

// Each action moves the close one step on, so the story walks every state.
const Walk = ({ start }: { start: MonthCloseStage }) => {
  const [stage, setStage] = useState(start);
  return <MonthCloseChecks stage={stage} onStage={setStage} />;
};

export const FirstStep: StoryObj = { render: () => <Walk start="sources" /> };
export const Blocked: StoryObj = { render: () => <Walk start="blocked" /> };
export const ReadyToFinish: StoryObj = { render: () => <Walk start="ready" /> };
export const Finished: StoryObj = { render: () => <Walk start="closed" /> };

export const WaitingForProvider: StoryObj = { render: () => <Wizard label="Setup steps" steps={[
  { id: 'business', label: 'Business details', state: 'done' },
  { id: 'review', label: 'Account review', state: 'waiting', content: <p>Harbor Bank reviews the account. This usually takes 2 to 3 business days.</p> },
  { id: 'identity', label: 'Identity check', state: 'todo', content: <p>Starts after the account review.</p> },
]} final={{ label: 'Start payouts', action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.' }} /> };
