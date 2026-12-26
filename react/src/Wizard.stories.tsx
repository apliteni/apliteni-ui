import { useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Wizard, WizardCheck } from './Wizard';
import { BackLink } from './BackLink';
import { KeyValueList } from './KeyValueList';
import { Button } from './primitives/Button';
import { Card } from './primitives/Card';
import { Field, SelectField, TextField } from './Field';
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
  { id: 'review', label: 'Account review', state: 'waiting', content: <p>The bank reviews the account. This usually takes 2 to 3 business days.</p> },
  { id: 'identity', label: 'Identity check', state: 'todo', content: <p>Starts after the account review.</p> },
]} final={{ label: 'Start payouts', action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.' }} /> };

const GROUPS = [
  { id: 'business', name: 'Business', facts: [{ label: 'Legal name', value: 'Example Ltd' }, { label: 'Country', value: 'Spain' }] },
  { id: 'bank', name: 'Bank account', facts: [{ label: 'Bank', value: 'The bank' }, { label: 'Account number', value: '0001 2345 4821' }] },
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

const MEMBER_STEPS = [{ id: 'person', label: 'Person' }, { id: 'role', label: 'Role' }, { id: 'start', label: 'Start' }] as const;
const MEMBER_VALUES = { name: '', email: '', team: 'design', role: 'editor', start: '2027-03-01' };
const TEAMS = [{ value: 'design', label: 'Design' }, { value: 'engineering', label: 'Engineering' }, { value: 'operations', label: 'Operations' }];
const ROLES = [{ value: 'editor', label: 'Editor' }, { value: 'viewer', label: 'Viewer' }, { value: 'admin', label: 'Administrator' }];
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const showDate = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`));
const pickLabel = (list: readonly { value: string; label: string }[], value: string) => list.find(entry => entry.value === value)?.label ?? '—';

const AddMemberStyle = () => <style>{`
  .add-member__form { display: flex; flex-direction: column; gap: var(--space-4); align-self: stretch; }
  .add-member__pair { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--space-4); }
  @media (max-width: 560px) {
    .add-member__pair { grid-template-columns: minmax(0, 1fr); }
  }
`}</style>;

const AddMemberWalk = ({ open, reached, busy = false }: { open: string; reached: number; busy?: boolean }) => {
  const [step, setStep] = useState(open);
  const [done, setDone] = useState(reached);
  const [running, setRunning] = useState(busy);
  const [values, setValues] = useState(MEMBER_VALUES);
  const set = (key: string, value: string) => setValues(held => ({ ...held, [key]: value }));
  const go = (id: string) => setStep(id);
  const advance = (to: string, mark: number) => { setDone(held => Math.max(held, mark)); setStep(to); };
  const groups = [
    { name: 'Person', facts: [{ label: 'Name', value: values.name || '—' }, { label: 'Email', value: values.email || '—' }, { label: 'Team', value: pickLabel(TEAMS, values.team) }], onEdit: () => go('person') },
    { name: 'Role', facts: [{ label: 'Role', value: pickLabel(ROLES, values.role) }], onEdit: () => go('role') },
    { name: 'Start', facts: [{ label: 'Start date', value: showDate(values.start) }], onEdit: () => go('start') },
  ];
  const content = (id: string): ReactNode => {
    if (id === 'person') return <>
      <div className="add-member__form">
        <div className="add-member__pair">
          <TextField label="Name" autoComplete="off" value={values.name} onChange={event => set('name', event.target.value)} />
          <TextField label="Email" type="email" autoComplete="off" value={values.email} onChange={event => set('email', event.target.value)} />
        </div>
        <SelectField label="Team" fill value={values.team} onChange={event => set('team', event.target.value)}>
          {TEAMS.map(team => <option key={team.value} value={team.value}>{team.label}</option>)}
        </SelectField>
      </div>
      <div className="ui-wizard__foot"><Button variant="primary" onClick={() => advance('role', 1)}>Continue</Button></div>
    </>;
    if (id === 'role') return <>
      <div className="add-member__form">
        <SelectField label="Role" fill value={values.role} onChange={event => set('role', event.target.value)}>
          {ROLES.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}
        </SelectField>
      </div>
      <div className="ui-wizard__foot"><Button variant="primary" onClick={() => advance('start', 2)}>Continue</Button></div>
    </>;
    if (id === 'start') return <>
      <div className="add-member__form">
        <Field label="Start date" fill>{({ id: fieldId }) =>
          <DatePicker mode="day" id={fieldId} value={values.start} onChange={value => value && set('start', value)} />}</Field>
      </div>
      <div className="ui-wizard__foot"><Button variant="primary" onClick={() => advance('review', 3)}>Continue</Button></div>
    </>;
    return <WizardCheck groups={groups} />;
  };
  return <><AddMemberStyle /><main className="ui-app__main">
    <BackLink href="#members" label="Members" />
    <h1>Add member</h1>
    <div className="ui-app__body">
      <Card elevation="raised">
        <Wizard label="Add member steps" form="row" open={step} onOpenChange={go}
          steps={MEMBER_STEPS.map((item, index) => ({ ...item, state: index < done ? 'done' : index === done ? 'current' : 'todo', content: content(item.id) }))}
          final={{ id: 'review', label: 'Review', action: 'Add member', onAction: () => setRunning(true), busy: running, reason: 'Finish each step to add the member.', content: content('review') }} />
      </Card>
    </div>
  </main></>;
};

export const AddMemberPerson: StoryObj = { parameters: { layout: 'padded' }, render: () => <AddMemberWalk open="person" reached={0} /> };
export const AddMemberReady: StoryObj = { parameters: { layout: 'padded' }, render: () => <AddMemberWalk open="review" reached={3} /> };
export const AddMemberBusy: StoryObj = { parameters: { layout: 'padded' }, render: () => <AddMemberWalk open="review" reached={3} busy /> };
