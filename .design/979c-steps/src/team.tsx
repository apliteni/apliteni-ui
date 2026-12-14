import { useState, type ReactNode } from 'react';
import { Button } from '../../../react/src/primitives/Button';
import { Callout } from '../../../react/src/primitives/Callout';
import { Checkbox } from '../../../react/src/Checkbox';
import { SelectField, TextField } from '../../../react/src/Field';
import type { Foot, Step, StepState } from './wizard';

export const LIMITS = ['€500', '€1,000', '€2,000', '€5,000'];
export const RECEIPTS = ['For each expense', 'Not needed'];
export const STEP_IDS = ['people', 'limits', 'rules', 'check'] as const;
export const STEP_LABELS: Record<string, string> = { people: 'People', limits: 'Limits', rules: 'Rules', check: 'Check' };
const PEOPLE = ['mara@example.com', 'tomas@example.com', 'ines@example.com'];

export type Team = {
  members: string[]; limit: string; approver: string; receipts: boolean;
  done: string[]; open: string; noCards: boolean; sent: boolean;
};

const base: Team = { members: PEOPLE, limit: '€1,000', approver: PEOPLE[0], receipts: true, done: [], open: 'people', noCards: false, sent: false };

export const TEAM_PRESETS: Record<string, Team> = {
  limits: { ...base, done: ['people'], open: 'limits' },
  start: { ...base, members: [], approver: '' },
  blocked: { ...base, done: ['people'], open: 'limits', noCards: true },
  early: { ...base, done: ['people'], open: 'rules' },
  ready: { ...base, done: ['people', 'limits', 'rules'], open: 'check' },
  missing: { ...base, done: ['people', 'limits'], open: 'check' },
  sent: { ...base, done: ['people', 'limits', 'rules', 'check'], open: 'check', sent: true },
};

const stateOf = (team: Team, id: string): StepState => {
  if (team.done.includes(id)) return 'done';
  const first = STEP_IDS.find(step => !team.done.includes(step));
  if (first !== id) return 'todo';
  return id === 'limits' && team.noCards ? 'blocked' : 'current';
};

export type Fact = { step: string; label: string; value: string | string[] };

const total = (team: Team) => `€${(Number(team.limit.replace(/\D/g, '')) * team.members.length).toLocaleString('en-GB')}`;

export const factsOf = (team: Team): Fact[] => [
  { step: 'people', label: 'Team members', value: team.members },
  { step: 'limits', label: 'Monthly limit', value: `${team.limit} for each member` },
  { step: 'limits', label: 'Total each month', value: total(team) },
  { step: 'rules', label: 'Approver', value: team.approver },
  { step: 'rules', label: 'Receipts', value: team.receipts ? RECEIPTS[0] : RECEIPTS[1] },
];

export const denseRow = (team: Team, fact: Fact) => {
  if (!team.done.includes(fact.step)) return { label: fact.label };
  const value = typeof fact.value === 'string' ? fact.value
    : <span className="proto-lines">{fact.value.map(line => <span key={line}>{line}</span>)}</span>;
  return { label: fact.label, value };
};

export function Sent({ team }: { team: Team }) {
  return <Callout variant="success" title="Invites sent">Each of the {invited(team)} gets an email with a link to the team.</Callout>;
}

export const invited = (team: Team) => team.members.length === 1 ? '1 person' : `${team.members.length} people`;
export const EMAIL = /^\S+@\S+\.\S+$/;

function People({ team, change }: { team: Team; change: (next: Partial<Team>) => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const add = () => {
    const value = email.trim().toLowerCase();
    if (!EMAIL.test(value)) return setError('Enter an email address, such as name@example.com.');
    if (team.members.includes(value)) return setError('This person is in the list.');
    change({ members: [...team.members, value], approver: team.approver || value });
    setEmail('');
    setError('');
  };
  const remove = (member: string) => {
    const members = team.members.filter(other => other !== member);
    change({ members, approver: team.approver === member ? members[0] ?? '' : team.approver });
  };
  return <>
    <div className="proto-add">
      <TextField label="Work email" type="email" autoComplete="off" value={email} error={error || undefined}
        onChange={event => setEmail(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') add(); }} />
      <Button variant="secondary" className="proto-add__button" onClick={add}>Add</Button>
    </div>
    {team.members.length > 0 && <ul className="proto-people" aria-label="Team members">
      {team.members.map(member => <li key={member} className="proto-people__row">
        <span className="proto-people__name">{member}</span>
        <Button variant="ghost" size="sm" aria-label={`Remove ${member}`} onClick={() => remove(member)}>Remove</Button>
      </li>)}
    </ul>}
  </>;
}

export function useTeam(preset: string, blockedId: string) {
  const [team, setTeam] = useState(TEAM_PRESETS[preset] ?? TEAM_PRESETS.limits);
  const change = (next: Partial<Team>) => setTeam(now => ({ ...now, ...next }));
  const open = (id: string) => change({ open: id });
  const index = STEP_IDS.indexOf(team.open as typeof STEP_IDS[number]);
  const state = stateOf(team, team.open);

  const contents: Record<string, ReactNode> = {
    people: <People team={team} change={change} />,
    limits: team.noCards
      ? <>
        <p id={blockedId} className="proto-text">Your plan has no team cards. Add team cards to set a limit.</p>
        <div><Button variant="secondary" onClick={() => change({ noCards: false })}>Add</Button></div>
      </>
      : <div className="proto-third">
        <SelectField label="Monthly limit for each member" value={team.limit} onChange={event => change({ limit: event.target.value })}>
          {LIMITS.map(limit => <option key={limit}>{limit}</option>)}
        </SelectField>
      </div>,
    rules: <>
      <div className="proto-half">
        <SelectField label="Approver" value={team.approver} onChange={event => change({ approver: event.target.value })}>
          {team.members.map(member => <option key={member}>{member}</option>)}
        </SelectField>
      </div>
      <Checkbox label="Ask for a receipt with each expense" checked={team.receipts} onChange={event => change({ receipts: event.target.checked })} />
    </>,
  };

  const steps = (check: ReactNode): Step[] => STEP_IDS.map(id => {
    const stepState = stateOf(team, id);
    const early = stepState === 'todo' && id !== 'check';
    return { id, label: STEP_LABELS[id], state: stepState,
      content: id === 'check' ? check : early ? <p className="proto-text">Finish the earlier steps first.</p> : contents[id] };
  });

  const next = () => {
    const id = STEP_IDS[index];
    const done = team.done.includes(id) ? team.done : [...team.done, id];
    change({ done, open: STEP_IDS[index + 1] });
  };
  const send = () => change({ done: [...STEP_IDS], sent: true });
  const ready = STEP_IDS.slice(0, 3).every(id => team.done.includes(id));

  const foot = (finalOff?: string): Foot => {
    if (team.sent) return {};
    const onBack = index > 0 ? () => open(STEP_IDS[index - 1]) : undefined;
    if (team.open === 'check') {
      const reason = !ready ? 'Finish the 3 steps before you send the invites.' : finalOff;
      return { onBack, reason, next: { label: 'Send invites', onClick: send, off: Boolean(reason) } };
    }
    if (state === 'blocked') return { onBack, next: { label: 'Next', onClick: next, off: true, arrow: true, describedBy: blockedId } };
    if (state === 'todo') return { onBack, reason: 'Finish the earlier steps first.', next: { label: 'Next', onClick: next, off: true, arrow: true } };
    if (team.open === 'people' && team.members.length === 0)
      return { onBack, reason: 'Add at least one team member to continue.', next: { label: 'Next', onClick: next, off: true, arrow: true } };
    return { onBack, next: { label: 'Next', onClick: next, arrow: true } };
  };

  return { team, change, open, steps, foot, ready };
}
