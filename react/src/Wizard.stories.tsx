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
  { id: 'bank', name: 'Bank account', facts: [{ label: 'Bank', value: 'Example Bank' }, { label: 'Account number', value: '0001 2345 4821' }] },
  { id: 'schedule', name: 'Schedule', facts: [{ label: 'Payout day', value: 'Each working day' }, { label: 'Smallest payout', value: '€50.00' }] },
];

const StepRow = () => {
  const [open, setOpen] = useState('check');
  return <main className="ui-app__main">
    <h1>Track payout setup</h1>
    <div className="ui-app__body">
      <Card>
        <Wizard label="Payout setup steps" form="row" focusAfterAction open={open} onOpenChange={setOpen}
          steps={GROUPS.map(group => ({ id: group.id, label: group.name, state: 'done', content: <KeyValueList rows={group.facts} /> }))}
          final={{ id: 'check', label: 'Check', action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.',
            content: <WizardCheck groups={GROUPS.map(group => ({ ...group, onEdit: () => setOpen(group.id) }))} /> }} />
      </Card>
    </div>
  </main>;
};

export const FinalCheck: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <StepRow /> };

type MemberValues = { name: string; email: string; role: string; team: string; start: string };
type MemberField = { key: keyof MemberValues; label: string; control: 'text' | 'select' | 'date'; pair?: boolean; missing?: string; options?: readonly string[] };
type MemberStep = { id: string; label: string; fields: MemberField[] };

const MEMBER_EMPTY: MemberValues = { name: '', email: '', role: '', team: '', start: '' };
const MEMBER_SAMPLE: MemberValues = { name: 'Ana Ruiz', email: 'ana@example.com', role: 'Editor', team: 'Support', start: '2027-01-04' };
const MEMBER_STEPS: MemberStep[] = [
  { id: 'person', label: 'Person', fields: [
    { key: 'name', label: 'Name', control: 'text', pair: true, missing: 'Enter a name' },
    { key: 'email', label: 'Email', control: 'text', missing: 'Enter an email' },
  ] },
  { id: 'role', label: 'Role', fields: [
    { key: 'role', label: 'Role', control: 'select', options: ['Viewer', 'Editor', 'Admin'], pair: true, missing: 'Choose a role' },
    { key: 'team', label: 'Team', control: 'text', missing: 'Enter a team' },
  ] },
  { id: 'start', label: 'Start', fields: [
    { key: 'start', label: 'Start date', control: 'date', missing: 'Choose a date' },
  ] },
];
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const showDate = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`));

const AddMemberStyle = () => <style>{`
  .add-member__form { align-self: stretch; display: flex; flex-direction: column; gap: var(--space-6); }
  .add-member__fields { display: flex; flex-direction: column; gap: var(--space-4); }
  .add-member__row { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: var(--space-4); }
  .add-member__row--pair { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .add-member__field { min-width: 0; }
  @media (max-width: 560px) {
    .add-member__row--pair { grid-template-columns: minmax(0, 1fr); }
  }
`}</style>;

const AddMemberWalk = ({ open, reached, busy = false }: { open: string; reached: number; busy?: boolean }) => {
  const [step, setStep] = useState(open);
  const [done, setDone] = useState(reached);
  const [running, setRunning] = useState(busy);
  const [shown, setShown] = useState<string[]>([]);
  const [values, setValues] = useState<MemberValues>(reached ? MEMBER_SAMPLE : MEMBER_EMPTY);
  const set = (key: keyof MemberValues, value: string) => setValues(held => ({ ...held, [key]: value }));

  const missing = (fields: MemberField[]) => fields.filter(field => field.missing && !values[field.key].trim());
  const complete = (fields: MemberField[]) => !missing(fields).length;
  const errorOf = (id: string, field: MemberField) => shown.includes(id) && field.missing && !values[field.key].trim() ? field.missing : undefined;
  const stateOf = (id: string, fields: MemberField[], index: number) => shown.includes(id) && !complete(fields) ? 'blocked'
    : complete(fields) && index < done ? 'done'
    : index <= done ? 'current'
    : 'todo';
  const next = (id: string, fields: MemberField[], index: number) => {
    setShown(held => held.includes(id) ? held : [...held, id]);
    if (missing(fields).length) return;
    setDone(held => Math.max(held, index + 1));
    setStep(MEMBER_STEPS[index + 1]?.id ?? 'review');
  };

  const rows = (fields: MemberField[]) => fields.reduce<MemberField[][]>((made, field) => {
    const last = made[made.length - 1];
    if (last?.length === 1 && last[0].pair) last.push(field);
    else made.push([field]);
    return made;
  }, []);

  const control = (id: string, field: MemberField): ReactNode => {
    const error = errorOf(id, field);
    if (field.control === 'select') return <SelectField label={field.label} required={!!field.missing} error={error} fill
      value={values[field.key]} onChange={event => set(field.key, event.target.value)}>
      <option value="">Choose</option>
      {field.options?.map(option => <option key={option} value={option}>{option}</option>)}
    </SelectField>;
    if (field.control === 'date') return <Field label={field.label} required={!!field.missing} error={error} fill>{props =>
      <DatePicker {...props} mode="day" value={values[field.key] || null} onChange={value => set(field.key, value ?? '')} />}</Field>;
    return <TextField label={field.label} required={!!field.missing} error={error} value={values[field.key]}
      autoComplete="off" onChange={event => set(field.key, event.target.value)} />;
  };

  const fact = (field: MemberField) => {
    const value = values[field.key].trim();
    if (!value) return '—';
    return field.control === 'date' ? showDate(value) : value;
  };

  const groups = MEMBER_STEPS.map(step => ({ name: step.label, facts: step.fields.map(field => ({ label: field.label, value: fact(field) })), onEdit: () => setStep(step.id) }));

  const panel = (id: string, index: number): ReactNode => {
    const step = MEMBER_STEPS[index];
    return <form className="add-member__form" noValidate onSubmit={event => { event.preventDefault(); next(id, step.fields, index); }}>
      <div className="add-member__fields">
        {rows(step.fields).map(row => <div key={row[0].key} className={`add-member__row${row.length > 1 ? ' add-member__row--pair' : ''}`}>
          {row.map(field => <div key={field.key} className="add-member__field">{control(id, field)}</div>)}
        </div>)}
      </div>
      <div className="ui-wizard__foot"><Button type="submit" variant="primary">Continue</Button></div>
    </form>;
  };

  return <><AddMemberStyle /><main className="ui-app__main">
    <BackLink href="#members" label="Members" />
    <h1>Add member</h1>
    <div className="ui-app__body">
      <Card elevation="raised">
        <Wizard label="Add member steps" form="row" open={step} onOpenChange={setStep}
          steps={MEMBER_STEPS.map((item, index) => ({ id: item.id, label: item.label, state: stateOf(item.id, item.fields, index), content: panel(item.id, index) }))}
          final={{ id: 'review', label: 'Review', action: 'Add member', onAction: () => setRunning(true), busy: running, reason: 'Finish each step to add the member.', content: <WizardCheck groups={groups} /> }} />
      </Card>
    </div>
  </main></>;
};

export const AddMemberPerson: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <AddMemberWalk open="person" reached={0} /> };
export const AddMemberReady: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <AddMemberWalk open="review" reached={3} /> };
export const AddMemberBusy: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <AddMemberWalk open="review" reached={3} busy /> };
