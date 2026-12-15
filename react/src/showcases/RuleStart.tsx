import { useState, type ChangeEvent } from 'react';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { CheckList, Checkbox } from '../Checkbox';
import { DataTable, type Column } from '../DataTable';
import { Modal } from '../Modal';
import { SelectField, TextArea, TextField } from '../Field';
import { NumericValue } from '../TableValues';
import './RuleStart.css';

export type RuleDraft = { rule: string; from: string; to: string; when: string; amount: string };
type Rule = RuleDraft & { name: string };

const ACCOUNTS = ['Main account', 'Savings', 'Tax reserve'];
const TIMES = ['Every Friday', 'On day 1 of each month', 'After each payment in', 'When the balance changes'];
const SENTENCE_LIMIT = 1000;
const SENTENCE_EXAMPLE = 'Every Friday, move € 500 from Main account to Savings.';

export const EMPTY_DRAFT: RuleDraft = { rule: '', from: '', to: '', when: '', amount: '' };
export const SENTENCE_DRAFT: RuleDraft = { rule: 'Friday savings', from: 'Main account', to: 'Savings', when: 'Every Friday', amount: '500.00' };
export const STARTS = [
  { id: 'share', label: 'Set a share aside', draft: { rule: 'Set a share aside', from: 'Main account', to: 'Tax reserve', when: 'After each payment in', amount: '' } },
  { id: 'repeat', label: 'Repeat a transfer', draft: { rule: 'Repeat a transfer', from: 'Main account', to: 'Savings', when: 'On day 1 of each month', amount: '' } },
  { id: 'target', label: 'Keep a target balance', draft: { rule: 'Keep a target balance', from: 'Savings', to: 'Main account', when: 'When the balance changes', amount: '' } },
  { id: 'surplus', label: 'Move the surplus', draft: { rule: 'Move the surplus', from: 'Main account', to: 'Savings', when: 'When the balance changes', amount: '' } },
  { id: 'empty', label: 'Empty form', draft: EMPTY_DRAFT },
] as const;
export type StartId = typeof STARTS[number]['id'];

const RULES: Rule[] = [
  { name: 'r1', rule: 'Tax share', from: 'Main account', to: 'Tax reserve', when: 'After each payment in', amount: '21 %' },
  { name: 'r2', rule: 'Rent', from: 'Main account', to: 'Savings', when: 'On day 1 of each month', amount: '1,200.00' },
  { name: 'r3', rule: 'Card top-up', from: 'Savings', to: 'Main account', when: 'When the balance changes', amount: '300.00' },
];

const COLUMNS: Column<Rule>[] = [
  { key: 'rule', label: 'Rule', cell: 'title' },
  { key: 'from', label: 'From' },
  { key: 'to', label: 'To' },
  { key: 'when', label: 'When' },
  { key: 'amount', label: 'Amount', num: true, render: (row) => (row.amount.endsWith('%') ? row.amount : <NumericValue value={row.amount} unit="€" />) },
];

export function draftFor(start: StartId | undefined, sentence: string): RuleDraft {
  const template = STARTS.find((option) => option.id === start)?.draft;
  if (!sentence.trim()) return template ?? EMPTY_DRAFT;
  return template?.rule ? { ...SENTENCE_DRAFT, rule: template.rule } : SENTENCE_DRAFT;
}

export type RuleStartProps = {
  defaultOpen?: boolean;
  defaultStart?: StartId;
  defaultSentence?: string;
  defaultForm?: boolean;
  onDraft?: (draft: RuleDraft) => void;
};

export function RuleStart({ defaultOpen = false, defaultStart, defaultSentence = '', defaultForm = false, onDraft }: RuleStartProps) {
  const [rules, setRules] = useState(RULES);
  const [open, setOpen] = useState(defaultOpen);
  const [start, setStart] = useState<StartId | undefined>(defaultStart);
  const [sentence, setSentence] = useState(defaultSentence);
  const [draft, setDraft] = useState<RuleDraft | null>(defaultForm ? draftFor(defaultStart, defaultSentence) : null);

  const begin = () => {
    setStart(undefined);
    setSentence('');
    setDraft(null);
    setOpen(true);
  };
  const createDraft = () => {
    const next = draftFor(start, sentence);
    setDraft(next);
    onDraft?.(next);
  };
  const createRule = () => {
    if (!draft) return;
    setRules((list) => [{ ...draft, name: `r${list.length + 1}`, rule: draft.rule || 'New rule', amount: draft.amount || '0.00' }, ...list]);
    setOpen(false);
  };
  const edit = (key: keyof RuleDraft) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { value } = event.target;
    setDraft((current) => current && { ...current, [key]: value });
  };

  const choice = <>
    <CheckList legend="Start from" className="rule-start__rows">
      {STARTS.map((option) => (
        <Checkbox key={option.id} type="radio" name="rule-start" label={option.label}
          checked={start === option.id} onChange={() => setStart(option.id)} />
      ))}
    </CheckList>
    <div className="ui-divider rule-start__or">or</div>
    <TextArea label="Describe the rule in your own words" placeholder={SENTENCE_EXAMPLE} maxLength={SENTENCE_LIMIT} rows={3}
      hint={`${sentence.length}/${SENTENCE_LIMIT} characters`} value={sentence} onChange={(event) => setSentence(event.target.value)} />
  </>;

  const form = draft && <>
    <TextField label="Name" value={draft.rule} onChange={edit('rule')} />
    <SelectField label="From" value={draft.from} onChange={edit('from')}>
      <option value="">Choose an account</option>
      {ACCOUNTS.map((account) => <option key={account}>{account}</option>)}
    </SelectField>
    <SelectField label="To" value={draft.to} onChange={edit('to')}>
      <option value="">Choose an account</option>
      {ACCOUNTS.map((account) => <option key={account}>{account}</option>)}
    </SelectField>
    <SelectField label="When" value={draft.when} onChange={edit('when')}>
      <option value="">Choose a time</option>
      {TIMES.map((time) => <option key={time}>{time}</option>)}
    </SelectField>
    <div className="rule-start__amount">
      <TextField label="Amount" before="€" inputMode="decimal" value={draft.amount} onChange={edit('amount')} />
    </div>
  </>;

  const footer = draft
    ? <>
      <Button variant="ghost" onClick={() => setDraft(null)}>Back</Button>
      <Button variant="primary" onClick={createRule}>Create rule</Button>
    </>
    : <>
      <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      <Button variant="primary" disabled={!start && !sentence.trim()} onClick={createDraft}>Create draft</Button>
    </>;

  return <>
    <main className="ui-app__main rule-start">
      <div className="ui-app__title-row">
        <h1>Transfer rules</h1>
        <div className="ui-app__tools"><Button variant="primary" onClick={begin}>New rule</Button></div>
      </div>
      <div className="ui-app__body">
        <Card elevation="flat">
          <DataTable columns={COLUMNS} rows={rules} selectable={false} pager={false} scroll scrollLabel="Transfer rules" />
        </Card>
      </div>
    </main>
    <Modal open={open} title="New transfer rule" onClose={() => setOpen(false)} footer={footer}>
      {form || choice}
    </Modal>
  </>;
}
