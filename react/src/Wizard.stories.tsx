import { useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Wizard, WizardCheck } from './Wizard';
import { BackLink } from './BackLink';
import { KeyValueList } from './KeyValueList';
import { Button } from './primitives/Button';
import { Card } from './primitives/Card';
import { Field, TextField } from './Field';
import { DatePicker } from './DatePicker';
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

const NEW_STEPS = [{ id: 'pitch', label: 'Pitch' }, { id: 'plan', label: 'Plan' }, { id: 'budget', label: 'Budget' }] as const;
const NEW_VALUES = { name: 'Invoice Inbox', description: 'Collects supplier invoices from email', website: '', customers: '2027-03-01', mrr: '2027-09-01', money: '2000', months: '1' };
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const showDate = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`));
const showMoney = (value: string) => `€${Number(value).toLocaleString('en-GB')}`;
const showMonths = (value: string) => `${value} ${value === '1' ? 'month' : 'months'}`;

const NewProductStyle = () => <style>{`
  .new-product__fields { display: flex; flex-direction: column; gap: var(--space-4); align-self: stretch; }
  .new-product__half { width: 50%; }
  .new-product__third { width: calc(100% / 3); min-width: 12rem; }
  @media (max-width: 560px) {
    .new-product__half, .new-product__third { width: 100%; }
  }
`}</style>;

const RowWalk = ({ open, reached, busy = false }: { open: string; reached: number; busy?: boolean }) => {
  const [step, setStep] = useState(open);
  const [done, setDone] = useState(reached);
  const [running, setRunning] = useState(busy);
  const [values, setValues] = useState(NEW_VALUES);
  const set = (key: string, value: string) => setValues(held => ({ ...held, [key]: value }));
  const go = (id: string) => setStep(id);
  const advance = (to: string, mark: number) => { setDone(held => Math.max(held, mark)); setStep(to); };
  const groups = [
    { name: 'Pitch', facts: [{ label: 'Name', value: values.name }, { label: 'Website', value: values.website || '—' }], onEdit: () => go('pitch') },
    { name: 'Plan', facts: [{ label: '10 first customers', value: showDate(values.customers) }, { label: '€1,000 MRR', value: showDate(values.mrr) }], onEdit: () => go('plan') },
    { name: 'Budget', facts: [{ label: 'Money budget', value: showMoney(values.money) }, { label: 'Time budget', value: showMonths(values.months) }], onEdit: () => go('budget') },
  ];
  const content = (id: string): ReactNode => {
    if (id === 'pitch') return <>
      <div className="new-product__fields">
        <div className="new-product__half"><TextField label="Name" autoComplete="off" value={values.name} onChange={event => set('name', event.target.value)} /></div>
        <TextField label="Short description" autoComplete="off" value={values.description} onChange={event => set('description', event.target.value)} />
        <TextField label="Website" autoComplete="off" value={values.website} onChange={event => set('website', event.target.value)} />
      </div>
      <Button variant="primary" onClick={() => advance('plan', 1)}>Continue</Button>
    </>;
    if (id === 'plan') return <>
      <div className="new-product__fields">
        <div className="new-product__third"><Field label="Date for 10 first customers">{({ id: fieldId }) =>
          <DatePicker mode="day" id={fieldId} value={values.customers} onChange={value => value && set('customers', value)} />}</Field></div>
        <div className="new-product__third"><Field label="Date for €1,000 MRR">{({ id: fieldId }) =>
          <DatePicker mode="day" id={fieldId} value={values.mrr} onChange={value => value && set('mrr', value)} />}</Field></div>
      </div>
      <Button variant="primary" onClick={() => advance('budget', 2)}>Continue</Button>
    </>;
    if (id === 'budget') return <>
      <div className="new-product__fields">
        <div className="new-product__third"><TextField label="Money budget" type="number" before="€" value={values.money} onChange={event => set('money', event.target.value)} /></div>
        <div className="new-product__third"><TextField label="Time budget" type="number" unit="months" value={values.months} onChange={event => set('months', event.target.value)} /></div>
      </div>
      <Button variant="primary" onClick={() => advance('review', 3)}>Continue</Button>
    </>;
    return <WizardCheck level={2} groups={groups} />;
  };
  return <><NewProductStyle /><main className="ui-app__main">
    <BackLink href="#my-products" label="My Products" />
    <h1>New product</h1>
    <div className="ui-app__body">
      <Card elevation="raised">
        <Wizard label="New product steps" form="row" open={step} onOpenChange={go}
          steps={NEW_STEPS.map((item, index) => ({ ...item, state: index < done ? 'done' : index === done ? 'current' : 'todo', content: content(item.id) }))}
          final={{ id: 'review', label: 'Review', action: 'Create product', onAction: () => setRunning(true), busy: running, reason: 'Finish each step to create the product.', content: content('review') }} />
      </Card>
    </div>
  </main></>;
};

export const NewProductReady: StoryObj = { parameters: { layout: 'padded' }, render: () => <RowWalk open="review" reached={3} /> };
export const NewProductBusy: StoryObj = { parameters: { layout: 'padded' }, render: () => <RowWalk open="review" reached={3} busy /> };
export const NewProductPlan: StoryObj = { parameters: { layout: 'padded' }, render: () => <RowWalk open="plan" reached={1} /> };
