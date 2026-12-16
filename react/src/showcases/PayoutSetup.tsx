import { useId, useState } from 'react';
import { Card } from '../primitives/Card';
import { Button } from '../primitives/Button';
import { KeyValueList } from '../KeyValueList';
import { Wizard, type WizardStep } from '../Wizard';
import './PayoutSetup.css';

const PROVIDER = [
  { label: 'Sent', value: '14 Dec 2026' },
  { label: 'Usual wait', value: '2 to 3 business days' },
  { label: 'Reference', value: 'HB-20418' },
];

export function PayoutSetup({ uploaded: start = false }: { uploaded?: boolean }) {
  const [uploaded, setUploaded] = useState(start);
  const heading = useId();
  const steps: WizardStep[] = [
    { id: 'business', label: 'Business details', state: 'done' },
    { id: 'bank', label: 'Bank connection', state: 'current', content: <p>Confirm the two small test payments from Harbor Bank in your bank app.</p> },
    { id: 'review', label: 'Account review', state: 'waiting', content: <p>Harbor Bank reviews the account. This usually takes 2 to 3 business days.</p> },
    uploaded
      ? { id: 'identity', label: 'Identity check', state: 'waiting', content: <p>Harbor Bank checks the document. This usually takes 1 business day.</p> }
      : { id: 'identity', label: 'Identity check', state: 'blocked', content: <><p>The identity document is missing.</p>
        <Button onClick={() => setUploaded(true)}>Upload</Button></> },
  ];
  return <main className="ui-app__main">
    <h1>Payout setup</h1>
    <div className="ui-app__body">
      <Card>
        <div className="payout-setup__split">
          <Wizard label="Setup steps" steps={steps} focusAfterAction final={{
            label: 'Start payouts', action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.' }} />
          <section aria-labelledby={heading}>
            <h2 id={heading} className="ui-card__section-title">Harbor Bank</h2>
            <KeyValueList rows={PROVIDER} />
          </section>
        </div>
      </Card>
    </div>
  </main>;
}
