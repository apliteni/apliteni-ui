import { useState } from 'react';
import { Button, Card, CheckList, Checkbox, DataTable, Modal, NumericValue, Segmented, SelectField, TextArea, TextField } from '../../../../react/src';
import { Page, mount, useVariant } from '../shared';

type Rule = { name: string; rule: string; from: string; to: string; when: string; amount: string };
type Draft = { rule: string; from: string; to: string; when: string; amount: string };

const ACCOUNTS = ['Main account', 'Savings', 'Tax reserve'];
const TIMES = ['Every Friday', 'On day 1 of each month', 'After each payment in', 'When the balance changes'];
const EMPTY: Draft = { rule: '', from: '', to: '', when: '', amount: '' };

const STARTS: { id: string; label: string; draft: Draft }[] = [
  { id: 'share', label: 'Set a share aside',
    draft: { rule: 'Set a share aside', from: 'Main account', to: 'Tax reserve', when: 'After each payment in', amount: '' } },
  { id: 'repeat', label: 'Repeat a transfer',
    draft: { rule: 'Repeat a transfer', from: 'Main account', to: 'Savings', when: 'On day 1 of each month', amount: '' } },
  { id: 'target', label: 'Keep a target balance',
    draft: { rule: 'Keep a target balance', from: 'Savings', to: 'Main account', when: 'When the balance changes', amount: '' } },
  { id: 'surplus', label: 'Move the surplus',
    draft: { rule: 'Move the surplus', from: 'Main account', to: 'Savings', when: 'When the balance changes', amount: '' } },
  { id: 'empty', label: 'Empty form', draft: EMPTY },
];
const SAMPLE = 'Every Friday, move € 500 from Main account to Savings.';
const FROM_SENTENCE: Draft = { rule: 'Friday savings', from: 'Main account', to: 'Savings', when: 'Every Friday', amount: '500.00' };

const RULES: Rule[] = [
  { name: 'r1', rule: 'Tax share', from: 'Main account', to: 'Tax reserve', when: 'After each payment in', amount: '21 %' },
  { name: 'r2', rule: 'Rent', from: 'Main account', to: 'Savings', when: 'On day 1 of each month', amount: '1,200.00' },
  { name: 'r3', rule: 'Card top-up', from: 'Savings', to: 'Main account', when: 'When the balance changes', amount: '300.00' },
];

const COLUMNS = [
  { key: 'rule' as const, label: 'Rule', cell: 'title' as const },
  { key: 'from' as const, label: 'From' },
  { key: 'to' as const, label: 'To' },
  { key: 'when' as const, label: 'When' },
  { key: 'amount' as const, label: 'Amount', num: true, render: (row: Rule) => row.amount.endsWith('%') ? row.amount : <NumericValue value={row.amount} unit="€" /> },
];

function App() {
  const variant = useVariant(['a', 'b']);
  const [rules, setRules] = useState(RULES);
  const [open, setOpen] = useState(true);
  const [from, setFrom] = useState('');
  const [sentence, setSentence] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const start = () => { setFrom(''); setSentence(''); setDraft(null); setOpen(true); };
  const set = (key: keyof Draft) => (event: { target: { value: string } }) => setDraft(now => now && { ...now, [key]: event.target.value });
  const fromChoice = () => {
    const chosen = STARTS.find(item => item.id === from)?.draft;
    setDraft(sentence.trim() ? { ...FROM_SENTENCE, ...(chosen?.rule && { rule: chosen.rule }) } : chosen ?? EMPTY);
  };
  const create = () => {
    if (!draft) return;
    setRules(now => [{ name: `r${now.length + 1}`, ...draft, rule: draft.rule || 'New rule', amount: draft.amount || '0.00' }, ...now]);
    setOpen(false);
  };
  const choose = <>
    {variant === 'a'
      ? <CheckList legend="Start from" className="proto-start__rows">
        {STARTS.map(item => <Checkbox key={item.id} type="radio" name="from" label={item.label} checked={from === item.id} onChange={() => setFrom(item.id)} />)}
      </CheckList>
      : <div className="ui-field proto-start__tiles">
        <span className="ui-field__label" aria-hidden="true">Start from</span>
        <Segmented label="Start from" size="sm" value={from} onChange={setFrom} options={STARTS.map(({ id, label }) => ({ value: id, label }))} />
      </div>}
    <div className="ui-divider proto-start__or">or</div>
    <TextArea label="Describe the rule in your own words" placeholder={SAMPLE} maxLength={1000} rows={3}
      hint={`${sentence.length}/1000 characters`} value={sentence} onChange={event => setSentence(event.target.value)} />
  </>;
  const form = draft && <>
    <TextField label="Name" value={draft.rule} onChange={set('rule')} />
    <SelectField label="From" value={draft.from} onChange={set('from')}>
      <option value="">Choose an account</option>{ACCOUNTS.map(name => <option key={name}>{name}</option>)}
    </SelectField>
    <SelectField label="To" value={draft.to} onChange={set('to')}>
      <option value="">Choose an account</option>{ACCOUNTS.map(name => <option key={name}>{name}</option>)}
    </SelectField>
    <SelectField label="When" value={draft.when} onChange={set('when')}>
      <option value="">Choose a time</option>{TIMES.map(name => <option key={name}>{name}</option>)}
    </SelectField>
    <TextField label="Amount" before="€" inputMode="decimal" value={draft.amount} onChange={set('amount')} />
  </>;
  return <>
    <Page title="Transfer rules" tools={<Button variant="primary" onClick={start}>New rule</Button>}>
      <Card elevation="flat"><DataTable columns={COLUMNS} rows={rules} selectable={false} pager={false} scroll scrollLabel="Transfer rules" /></Card>
    </Page>
    <Modal open={open} title="New transfer rule" onClose={() => setOpen(false)} footer={draft
      ? <><Button variant="ghost" onClick={() => setDraft(null)}>Back</Button><Button variant="primary" onClick={create}>Create rule</Button></>
      : <><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" disabled={!from && !sentence.trim()} onClick={fromChoice}>Create draft</Button></>}>
      {draft ? form : choose}
    </Modal>
  </>;
}

mount(App);
