import { mount, Page, StateSheet, useHashState } from '../shared';
import { useId, useState, type ReactNode } from 'react';
import { illo } from '../../../../src/index.js';
import { Avatar, Badge, Button, TextField, useToast } from '../../../../react/src';

const STATES = ['choice', 'three', 'no-access', 'preview', 'states'] as const;
const LOOKS = { a: 'soft cards', b: 'flat columns', c: 'one raised card in columns' };
const BOX = { a: 'ui-card ui-card--soft', b: 'ui-card ui-card--flat', c: '' }[VARIANT];

type Fact = { label: string; value: string; line: string };
type Choice = {
  key: string; art?: string; picture?: ReactNode; name: string; badge?: { text: string; variant: string }; facts: Fact[];
  action?: string; more?: string; blocked?: string;
};

const CHOICES: Choice[] = [
  {
    key: 'upload', art: 'invoices', name: 'Upload files', badge: { text: 'Ready now', variant: 'success' }, action: 'Upload',
    facts: [
      { label: 'Formats', value: 'PDF, JPG, PNG', line: 'PDF, JPG and PNG files' },
      { label: 'Limit', value: '50 files', line: 'Up to 50 files at one time' },
      { label: 'Read in', value: '1 minute', line: 'Read in about 1 minute' },
    ],
  },
  {
    key: 'email', art: 'inbox', name: 'Forward by email', badge: { text: 'Beta', variant: 'info' }, action: 'Get the address', more: 'How it works',
    blocked: 'Email import is not in the Starter plan.',
    facts: [
      { label: 'Formats', value: 'Attachments', line: 'Reads each attachment' },
      { label: 'Limit', value: 'None', line: 'No file limit' },
      { label: 'Read in', value: '5 minutes', line: 'Read in about 5 minutes' },
    ],
  },
  {
    key: 'accountant', art: 'people', name: 'Invite your accountant', badge: { text: '2 seats left', variant: 'neutral' }, action: 'Invite',
    facts: [
      { label: 'Formats', value: 'Their choice', line: 'They upload for you' },
      { label: 'Limit', value: 'None', line: 'No file limit' },
      { label: 'Read in', value: '1 working day', line: 'Read in about 1 working day' },
    ],
  },
];
const LONG: Choice = {
  ...CHOICES[0], name: 'Upload files from this computer or from a shared folder', badge: { text: 'Ready now', variant: 'success' },
  facts: [
    { label: 'Formats', value: 'PDF, JPG, PNG and scanned paper', line: 'PDF, JPG and PNG files, and scans of paper invoices' },
    { label: 'Limit', value: '50 files', line: 'Up to 50 files at one time' },
    { label: 'Read in', value: '1 minute', line: 'Read in about 1 minute' },
  ],
};

function Facts({ facts }: { facts: Fact[] }) {
  if (VARIANT === 'a') return <ul className="px-choice__facts">{facts.map(fact => <li key={fact.label}>{fact.line}</li>)}</ul>;
  return <dl className="px-choice__facts">{facts.map(fact => <div key={fact.label} className="px-choice__fact">
    <dt className="lab">{fact.label}</dt>
    <dd>{fact.value}</dd>
  </div>)}</dl>;
}

function ChoiceCard({ choice, primary, blocked, busy, onPick }: { choice: Choice; primary?: boolean; blocked?: boolean; busy?: boolean; onPick?: (choice: Choice) => void }) {
  const title = useId();
  return <article className={`px-choice px-choice--${VARIANT} ${BOX}`} aria-labelledby={title}>
    <div className="px-choice__art">{choice.picture ?? <span dangerouslySetInnerHTML={{ __html: illo(choice.art) }} />}</div>
    <div className="px-choice__head">
      <h2 className="ui-card__title" id={title}>{choice.name}</h2>
      {choice.badge && <Badge variant={choice.badge.variant}>{choice.badge.text}</Badge>}
    </div>
    <Facts facts={choice.facts} />
    {blocked
      ? <div className="px-choice__end px-choice__end--blocked"><p>{choice.blocked}</p><Button variant="link" href="#no-access">See plans</Button></div>
      : choice.action && <div className="px-choice__end">
        <Button variant={primary ? 'primary' : 'secondary'} busy={busy} onClick={() => onPick?.(choice)}>{choice.action}</Button>
        {choice.more && <Button variant="link" href="#choice">{choice.more}</Button>}
      </div>}
  </article>;
}

function Choices({ list, blockedKey }: { list: Choice[]; blockedKey?: string }) {
  const push = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const pick = (choice: Choice) => {
    setBusy(choice.key);
    setTimeout(() => {
      setBusy(null);
      push({ tone: 'info', title: 'The sample stops here', text: `In the product, ${choice.action} starts the next step.` });
    }, 900);
  };
  return <div className={`px-choices px-choices--${VARIANT}${VARIANT === 'c' ? ' ui-card ui-card--raised' : ''}`}>
    {list.map((choice, at) => <ChoiceCard key={choice.key} choice={choice} primary={at === 0} blocked={choice.key === blockedKey} busy={busy === choice.key} onPick={pick} />)}
  </div>;
}

function Preview() {
  const [name, setName] = useState('Northwind Trading');
  const [seats, setSeats] = useState('3');
  const shown = name.trim() || 'Your company';
  const slug = (name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'company');
  const choice: Choice = {
    key: 'preview', name: shown, badge: { text: 'Preview', variant: 'neutral' }, picture: <Avatar name={shown} size={48} />,
    facts: [
      { label: 'Invoice address', value: `${slug}@in.example.com`, line: `${slug}@in.example.com` },
      { label: 'Seats', value: seats || '0', line: `${seats || '0'} seats` },
      { label: 'Plan', value: 'Starter', line: 'Starter plan' },
    ],
  };
  return <div className={`px-choices px-choices--${VARIANT} px-choices--preview${VARIANT === 'c' ? ' ui-card ui-card--raised' : ''}`}>
    <form className={`px-choice px-choice--form ${BOX}`} onSubmit={event => event.preventDefault()}>
      <TextField label="Company name" value={name} onChange={event => setName(event.target.value)} />
      <div className="px-third"><TextField label="Seats" type="number" value={seats} onChange={event => setSeats(event.target.value)} /></div>
      <div className="px-choice__end"><Button variant="primary" type="submit">Create</Button></div>
    </form>
    <ChoiceCard choice={choice} />
  </div>;
}

function App() {
  const { key, turn } = useHashState(STATES);
  if (key === 'states') return <StateSheet title={`ChoiceCard ${VARIANT.toUpperCase()}: ${LOOKS[VARIANT]}`} wide items={[
    { name: 'Rest, with the primary action', node: <ChoiceCard choice={CHOICES[0]} primary /> },
    { name: 'Rest, with a second action', node: <ChoiceCard choice={CHOICES[1]} /> },
    { name: 'Busy after a press', node: <ChoiceCard choice={CHOICES[0]} primary busy /> },
    { name: 'No access, with the reason', node: <ChoiceCard choice={CHOICES[1]} blocked /> },
    { name: 'Long name and long fact', node: <ChoiceCard choice={LONG} primary /> },
  ]} />;
  if (key === 'preview') return <Page title="Create a workspace" wide><Preview key={turn} /></Page>;
  return <Page title="Add your invoices" wide>
    <Choices key={turn} list={key === 'three' ? CHOICES : CHOICES.slice(0, 2)} blockedKey={key === 'no-access' ? 'email' : undefined} />
  </Page>;
}

mount(App);
