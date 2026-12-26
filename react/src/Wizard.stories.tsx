import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Wizard, WizardCheck } from './Wizard';
import { KeyValueList } from './KeyValueList';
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

export const BusyFinalAction: StoryObj = { render: () => <Wizard label="New product steps" steps={[
  { id: 'pitch', label: 'Pitch', state: 'done' },
  { id: 'plan', label: 'Plan', state: 'done' },
  { id: 'budget', label: 'Budget', state: 'done' },
]} final={{ id: 'review', label: 'Review', action: 'Create product', onAction: () => {}, busy: true, reason: 'Finish each step to create the product.' }} /> };

export const WaitingForProvider: StoryObj = { render: () => <Wizard label="Setup steps" steps={[
  { id: 'business', label: 'Business details', state: 'done' },
  { id: 'review', label: 'Account review', state: 'waiting', content: <p>Quillfield Bank reviews the account. This usually takes 2 to 3 business days.</p> },
  { id: 'identity', label: 'Identity check', state: 'todo', content: <p>Starts after the account review.</p> },
]} final={{ label: 'Start payouts', action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.' }} /> };

const GROUPS = [
  { id: 'business', name: 'Business', facts: [{ label: 'Legal name', value: 'Cedar Tools Ltd' }, { label: 'Country', value: 'Spain' }] },
  { id: 'bank', name: 'Bank account', facts: [{ label: 'Bank', value: 'Quillfield Bank' }, { label: 'Account number', value: '0001 2345 4821' }] },
  { id: 'schedule', name: 'Schedule', facts: [{ label: 'Payout day', value: 'Each working day' }, { label: 'Smallest payout', value: '€50.00' }] },
];

const StepRow = () => {
  const [open, setOpen] = useState('check');
  return <Wizard label="Payout setup steps" form="row" focusAfterAction open={open} onOpenChange={setOpen}
    steps={GROUPS.map(group => ({ id: group.id, label: group.name, state: 'done', content: <KeyValueList rows={group.facts} /> }))}
    final={{ id: 'check', label: 'Check', action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.',
      content: <WizardCheck groups={GROUPS.map(group => ({ ...group, onEdit: () => setOpen(group.id) }))} /> }} />;
};

export const FinalCheck: StoryObj = { render: () => <StepRow /> };

const REVIEW_GROUPS = [
  { name: 'Pitch', facts: [{ label: 'Name', value: 'Invoice Inbox' }, { label: 'Website', value: '—' }], onEdit: () => {} },
  { name: 'Plan', facts: [{ label: '10 first customers', value: '1 March 2027' }, { label: '€1,000 MRR', value: '1 September 2027' }], onEdit: () => {} },
  { name: 'Budget', facts: [{ label: 'Money budget', value: '€2,000' }, { label: 'Time budget', value: '1 month' }], onEdit: () => {} },
];

const Review = ({ busy }: { busy?: boolean }) => <Wizard label="New product steps" form="rail" steps={[
  { id: 'pitch', label: 'Pitch', state: 'done' },
  { id: 'plan', label: 'Plan', state: 'done' },
  { id: 'budget', label: 'Budget', state: 'done' },
]} final={{ id: 'review', label: 'Review', action: 'Create product', onAction: () => {}, busy, reason: 'Finish each step to create the product.', content: <WizardCheck groups={REVIEW_GROUPS} /> }} />;

export const RailSteps: StoryObj = { parameters: { layout: 'padded' }, render: () => <Review /> };
export const RailBusy: StoryObj = { parameters: { layout: 'padded' }, render: () => <Review busy /> };
