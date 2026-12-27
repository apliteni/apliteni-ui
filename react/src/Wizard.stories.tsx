import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Wizard, WizardCheck, WizardFinalAction, WizardActions, type WizardFinal } from './Wizard';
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
  const final: WizardFinal = { id: 'check', label: 'Check', action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.',
    content: <WizardCheck groups={GROUPS.map(group => ({ ...group, onEdit: () => setOpen(group.id) }))} /> };
  return <main className="ui-app__main">
    <h1>Track payout setup</h1>
    <div className="ui-app__body">
      <Card>
        <Wizard label="Payout setup steps" form="row" focusAfterAction showFinalAction={false} open={open} onOpenChange={setOpen}
          steps={GROUPS.map(group => ({ id: group.id, label: group.name, state: 'done', content: <KeyValueList rows={group.facts} /> }))}
          final={final} />
      </Card>
    </div>
    <WizardActions>
      <WizardFinalAction ready final={final} />
    </WizardActions>
  </main>;
};

export const FinalCheck: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <StepRow /> };

type MemberValues = { name: string; email: string; role: string; team: string; start: string };
type MemberField = { key: keyof MemberValues; label: string; control: 'text' | 'select' | 'date'; pair?: boolean; missing?: string; options?: readonly string[] };
type MemberStep = { id: string; label: string; sub: string; fields: MemberField[] };

const MEMBER_EMPTY: MemberValues = { name: '', email: '', role: '', team: '', start: '' };
const MEMBER_SAMPLE: MemberValues = { name: 'Ana Ruiz', email: 'ana@example.com', role: 'Editor', team: 'Support', start: '2027-01-04' };
const MEMBER_STEPS: MemberStep[] = [
  { id: 'person', label: 'Person', sub: 'How the member signs in and appears to the team.', fields: [
    { key: 'name', label: 'Name', control: 'text', pair: true, missing: 'Enter a name' },
    { key: 'email', label: 'Email', control: 'text', missing: 'Enter an email' },
  ] },
  { id: 'role', label: 'Role', sub: 'What the member can do and where they sit.', fields: [
    { key: 'role', label: 'Role', control: 'select', options: ['Viewer', 'Editor', 'Admin'], pair: true, missing: 'Choose a role' },
    { key: 'team', label: 'Team', control: 'text', missing: 'Enter a team' },
  ] },
  { id: 'start', label: 'Start', sub: 'When the member\u2019s access begins.', fields: [
    { key: 'start', label: 'Start date', control: 'date', missing: 'Choose a date' },
  ] },
];
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const showDate = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`));

const AddMemberStyle = () => <style>{`
  .add-member__head { text-align: center; }
  .add-member__lead { margin-inline: auto; }
  .add-member__form { align-self: stretch; display: flex; flex-direction: column; gap: var(--space-6); }
  .add-member__fields { display: flex; flex-direction: column; gap: var(--space-4); }
  .add-member__row { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: var(--space-4); }
  .add-member__row--pair { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .add-member__field { min-width: 0; }
  .add-member__column { max-width: 600px; margin-inline: auto; }
  @media (max-width: 560px) {
    .add-member__row--pair { grid-template-columns: minmax(0, 1fr); }
  }
`}</style>;

const MemberFields = ({ id, index, values, set, error, next }: {
  id: string; index: number; values: MemberValues;
  set: (key: keyof MemberValues, value: string) => void;
  error: (field: MemberField) => string | undefined;
  next: (id: string, fields: MemberField[], index: number) => void;
}) => {
  const step = MEMBER_STEPS[index];
  const rows = step.fields.reduce<MemberField[][]>((made, field) => {
    const last = made[made.length - 1];
    if (last?.length === 1 && last[0].pair) last.push(field);
    else made.push([field]);
    return made;
  }, []);
  const control = (field: MemberField): ReactNode => {
    const message = error(field);
    if (field.control === 'select') return <SelectField label={field.label} required={!!field.missing} error={message} fill
      value={values[field.key]} onChange={event => set(field.key, event.target.value)}>
      <option value="">Choose</option>
      {field.options?.map(option => <option key={option} value={option}>{option}</option>)}
    </SelectField>;
    if (field.control === 'date') return <Field label={field.label} required={!!field.missing} error={message} fill>{props =>
      <DatePicker {...props} mode="day" value={values[field.key] || null} onChange={value => set(field.key, value ?? '')} />}</Field>;
    return <TextField label={field.label} required={!!field.missing} error={message} value={values[field.key]}
      autoComplete="off" onChange={event => set(field.key, event.target.value)} />;
  };
  return <form id={`add-member-form-${id}`} className="add-member__form" noValidate onSubmit={event => { event.preventDefault(); next(id, step.fields, index); }}>
    <div className="add-member__fields">
      {rows.map(row => <div key={row[0].key} className={`add-member__row${row.length > 1 ? ' add-member__row--pair' : ''}`}>
        {row.map(field => <div key={field.key} className="add-member__field">{control(field)}</div>)}
      </div>)}
    </div>
  </form>;
};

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
  const back = (id: string) => {
    if (id === 'review') setStep(MEMBER_STEPS[MEMBER_STEPS.length - 1].id);
    else {
      const index = MEMBER_STEPS.findIndex(item => item.id === id);
      if (index > 0) setStep(MEMBER_STEPS[index - 1].id);
    }
  };
  // The actions below the card are outside the wizard, so the wizard's own focus rule
  // does not see them. Follow the same rule: a pane change moves the focus to its head.
  const lastStep = useRef(step);
  useEffect(() => {
    const before = lastStep.current;
    lastStep.current = step;
    if (before === step) return;
    const head = document.querySelector<HTMLButtonElement>(`[data-step="${step}"]`);
    if (head && !head.contains(document.activeElement)) head.focus();
  }, [step]);

  const fact = (field: MemberField) => {
    const value = values[field.key].trim();
    if (!value) return '—';
    return field.control === 'date' ? showDate(value) : value;
  };

  const groups = MEMBER_STEPS.map(step => ({ name: step.label, facts: step.fields.map(field => ({ label: field.label, value: fact(field) })), onEdit: () => setStep(step.id) }));

  const panel = (id: string, index: number): ReactNode =>
    <MemberFields id={id} index={index} values={values} set={set} error={field => errorOf(id, field)} next={next} />;

  const states = MEMBER_STEPS.map((item, index) => stateOf(item.id, item.fields, index));
  const ready = states.every(state => state === 'done');
  const memberFinal: WizardFinal = {
    id: 'review', label: 'Review', sub: 'Check the details before you add the member.', action: 'Add member',
    onAction: () => setRunning(true), busy: running, reason: 'Finish each step to add the member.',
    content: <WizardCheck groups={groups} />,
  };

  return <><AddMemberStyle /><main className="ui-app__main">
    <div className="add-member__column">
      <BackLink href="#members" label="Members" />
      <div className="add-member__head">
        <h1>Add member</h1>
        <p className="ui-app__sub add-member__lead">Set up a new member&rsquo;s access in a few steps.</p>
      </div>
      <div className="ui-app__body">
        <Card elevation="raised">
          <Wizard label="Add member steps" form="row" showFinalAction={false} open={step} onOpenChange={setStep}
            steps={MEMBER_STEPS.map((item, index) => ({ id: item.id, label: item.label, sub: item.sub, state: states[index], content: panel(item.id, index) }))}
            final={memberFinal} />
        </Card>
      </div>
      <WizardActions back={step !== 'person' && <Button variant="secondary" disabled={running} onClick={() => back(step)}>Back</Button>}>
        {step === 'review'
          ? <WizardFinalAction ready={ready} final={memberFinal} />
          : <Button type="submit" form={`add-member-form-${step}`} variant="primary">Continue</Button>}
      </WizardActions>
    </div>
  </main></>;
};

export const AddMemberPerson: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <AddMemberWalk open="person" reached={0} /> };
export const AddMemberReady: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <AddMemberWalk open="review" reached={3} /> };
export const AddMemberBusy: StoryObj = { parameters: { layout: 'fullscreen' }, render: () => <AddMemberWalk open="review" reached={3} busy /> };
