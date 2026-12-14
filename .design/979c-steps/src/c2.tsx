import { useId, useState } from 'react';
import { Button } from '../../../react/src/primitives/Button';
import { Card } from '../../../react/src/primitives/Card';
import { Checkbox, CheckList } from '../../../react/src/Checkbox';
import { KeyValueList, type KeyValueSetting } from '../../../react/src/KeyValueList';
import { mount } from './shell';
import { denseRow, EMAIL, factsOf, invited, LIMITS, RECEIPTS, Sent, STEP_IDS, STEP_LABELS, useTeam, type Team } from './team';
import { RowWizard } from './wizard';

type Flow = ReturnType<typeof useTeam>;

function settingRows({ team, change, open }: Flow): KeyValueSetting[] {
  const [members, limit, sum, approver, receipts] = factsOf(team);
  const row = (step: string, setting: KeyValueSetting): KeyValueSetting =>
    team.done.includes(step) ? setting : { label: setting.label, onEdit: () => open(step) };
  const saveMembers = (text: string) => {
    const next = [...new Set(text.split('\n').map(line => line.trim().toLowerCase()).filter(Boolean))];
    if (next.length === 0) return 'Add at least one team member.';
    if (!next.every(line => EMAIL.test(line))) return 'Enter one email address on each line.';
    change({ members: next, approver: next.includes(team.approver) ? team.approver : next[0] });
  };
  return [
    row('people', { label: members.label, value: members.value, multiline: true, onSave: saveMembers }),
    row('limits', { label: limit.label, value: limit.value,
      parts: [{ label: 'Monthly limit for each member', value: team.limit, options: LIMITS, width: 'third' }],
      onSave: (_, parts) => change({ limit: parts[0] }) }),
    row('limits', { label: sum.label, value: sum.value }),
    row('rules', { label: approver.label, value: approver.value,
      parts: [{ label: 'Approver', value: team.approver, options: team.members, width: 'half' }],
      onSave: (_, parts) => change({ approver: parts[0] }) }),
    row('rules', { label: receipts.label, value: receipts.value,
      parts: [{ label: 'Receipts', value: receipts.value as string, options: RECEIPTS, width: 'half' }],
      onSave: (_, parts) => change({ receipts: parts[0] === RECEIPTS[0] }) }),
  ];
}

function Groups({ team, open }: Flow) {
  const uid = useId();
  const facts = factsOf(team);
  return <div className="proto-groups">
    {STEP_IDS.slice(0, 3).map((step, index) => <section key={step} className="proto-group" aria-labelledby={`${uid}-${step}`}>
      <div className="proto-group__head">
        <h3 id={`${uid}-${step}`} className="proto-title">{index + 1}. {STEP_LABELS[step]}</h3>
        <Button variant="link" size="sm" iconRight="chevronRight" id={`${uid}-${step}-edit`} aria-labelledby={`${uid}-${step}-edit ${uid}-${step}`}
          onClick={() => open(step)}>{team.done.includes(step) ? 'Edit' : 'Finish'}</Button>
      </div>
      <KeyValueList rows={facts.filter(fact => fact.step === step).map(fact => denseRow(team, fact))} />
    </section>)}
  </div>;
}

const statements = (team: Team) => [
  { step: 'people', label: `Invite ${invited(team)}`, hint: team.members.join(', ') },
  { step: 'limits', label: `Give each member ${team.limit} a month`, hint: `${factsOf(team)[2].value} in total each month` },
  { step: 'rules', label: `Let ${team.approver} approve expenses` },
  { step: 'rules', label: team.receipts ? 'Ask for a receipt with each expense' : 'Ask for no receipts' },
];

function Ticks({ team, ticked, onTick }: { team: Team; ticked: readonly string[]; onTick: (label: string, on: boolean) => void }) {
  return <CheckList legend="Confirm each fact">
    {statements(team).filter(fact => team.done.includes(fact.step)).map(fact => <Checkbox key={fact.label} label={fact.label} hint={fact.hint}
      checked={ticked.includes(fact.label)} onChange={event => onTick(fact.label, event.target.checked)} />)}
  </CheckList>;
}

function Check({ layout, state }: { layout: string; state: string }) {
  const blockedId = useId();
  const flow = useTeam(state, blockedId);
  const { team } = flow;
  const [ticked, setTicked] = useState<string[]>([]);
  const tick = (label: string, on: boolean) => setTicked(now => on ? [...now, label] : now.filter(other => other !== label));
  const open = statements(team).filter(fact => !ticked.includes(fact.label)).length;
  const panel = team.sent ? <Sent team={team} />
    : layout === 'a' ? <KeyValueList form="settings" rows={settingRows(flow)} />
    : layout === 'b' ? <Groups {...flow} />
    : <Ticks team={team} ticked={ticked} onTick={tick} />;
  const waits = layout === 'c' && open > 0 ? 'Tick each fact before you send the invites.' : undefined;
  return <Card title="Set up the team">
    <RowWizard loose label="Team setup steps" layout="a" steps={flow.steps(panel)} open={team.open} onOpen={flow.open} foot={flow.foot(waits)} />
  </Card>;
}

mount({
  title: 'Team',
  pathname: '/team',
  layouts: [
    { value: 'a', label: 'A. Setting rows' },
    { value: 'b', label: 'B. Facts by step' },
    { value: 'c', label: 'C. Tick each fact' },
  ],
  states: [
    { value: 'ready', label: 'Ready to send' },
    { value: 'missing', label: 'A step is not done' },
    { value: 'sent', label: 'Invites sent' },
  ],
  render: (layout, state) => <Check layout={layout} state={state} />,
});
