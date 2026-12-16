import { useId, useState } from 'react';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { KeyValueList } from '../KeyValueList';
import { SelectField, TextField } from '../Field';
import { Wizard, WizardCheck, type WizardStep } from '../Wizard';
import './PayoutSetup.css';

const PROVIDER = [
  { label: 'Sent', value: '14 Dec 2026' },
  { label: 'Reference', value: 'HB-20418' },
];

const START = { legal: 'Cedar Tools Ltd', country: 'Spain', bank: 'Harbor Bank', account: '0001 2345 4821' };
type Facts = typeof START;

export function PayoutSetup({ uploaded: start = false }: { uploaded?: boolean }) {
  const [uploaded, setUploaded] = useState(start);
  const [facts, setFacts] = useState(START);
  const [kept, setKept] = useState(START);
  const [open, setOpen] = useState<string>();
  const [checked, setChecked] = useState(false);
  const show = (id: string) => { setKept(facts); setOpen(id); if (id === 'check') setChecked(true); };
  const back = checked && <Button onClick={() => show('check')}>Return to check</Button>;
  const heading = useId();
  const field = (key: keyof Facts, label: string) => <TextField label={label} value={facts[key]} autoComplete="off"
    onChange={event => setFacts(now => ({ ...now, [key]: event.target.value }))} />;
  const select = (key: keyof Facts, label: string, options: string[]) => <SelectField label={label} value={facts[key]}
    onChange={event => setFacts(now => ({ ...now, [key]: event.target.value }))}>{options.map(option => <option key={option}>{option}</option>)}</SelectField>;
  const steps: WizardStep[] = [
    { id: 'business', label: 'Business', state: kept.legal.trim() ? 'done' : 'current',
      content: <>{field('legal', 'Legal name')}{select('country', 'Country', ['Spain', 'Portugal', 'France'])}{back}</> },
    { id: 'bank', label: 'Bank account', state: 'current', content: <>{select('bank', 'Bank', ['Harbor Bank', 'Cedar Bank'])}{field('account', 'Account number')}
      <p>Confirm the two small test payments from Harbor Bank in your bank app.</p>{back}</> },
    uploaded
      ? { id: 'identity', label: 'Identity check', state: 'waiting', content: <p>Harbor Bank checks the document. This usually takes 1 business day.</p> }
      : { id: 'identity', label: 'Identity check', state: 'blocked', content: <><p>The identity document is missing.</p>
        <Button onClick={() => setUploaded(true)}>Upload</Button></> },
  ];
  const check = <>
    <h2 className="ui-card__section-title">Check your payout details</h2>
    <WizardCheck groups={[
      { name: 'Business', facts: [{ label: 'Legal name', value: facts.legal || undefined }, { label: 'Country', value: facts.country }], onEdit: () => show('business') },
      { name: 'Bank account', facts: [{ label: 'Bank', value: facts.bank }, { label: 'Account number', value: facts.account || undefined }], onEdit: () => show('bank') },
    ]} />
  </>;
  return <main className="ui-app__main">
    <h1>Track payout setup</h1>
    <div className="ui-app__body">
      <Card>
        <div className="payout-setup__split">
          <Wizard label="Setup steps" form="row" steps={steps} focusAfterAction open={open} onOpenChange={show} final={{
            id: 'check', label: 'Check', content: check, action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.' }} />
          <section aria-labelledby={heading}>
            <h2 id={heading} className="ui-card__section-title">Harbor Bank</h2>
            <KeyValueList rows={PROVIDER} />
          </section>
        </div>
      </Card>
    </div>
  </main>;
}
