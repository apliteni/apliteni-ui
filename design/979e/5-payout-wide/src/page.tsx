import '@kit/css';
import './page.css';
import { useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Card, CardSection, KeyValueList, SelectField, TextField, Wizard, WizardCheck, type WizardStep } from '@kit/react';

declare const VARIANT: 'a' | 'b' | 'c';

const STATES = ['load', 'waiting', 'check', 'blocked'] as const;
type State = typeof STATES[number];
const OPEN: Record<State, string | undefined> = { load: undefined, waiting: 'identity', check: 'check', blocked: 'identity' };
const START = { legal: 'Cedar Tools Ltd', country: 'Spain', bank: 'Harbor Bank', account: '0001 2345 4821' };
type Facts = typeof START;

const read = (): State => STATES.find(key => key === location.hash.slice(1)) ?? 'load';

function PayoutSetup({ state }: { state: State }) {
  const [uploaded, setUploaded] = useState(state !== 'blocked');
  const [facts, setFacts] = useState(START);
  const [kept, setKept] = useState(START);
  const [open, setOpen] = useState(OPEN[state]);
  const [checked, setChecked] = useState(state === 'check');
  const show = (id: string) => { setKept(facts); setOpen(id); if (id === 'check') setChecked(true); };
  const back = checked && <Button onClick={() => show('check')}>Return to check</Button>;
  const field = (key: keyof Facts, label: string) => <TextField label={label} value={facts[key]} autoComplete="off"
    onChange={event => setFacts(now => ({ ...now, [key]: event.target.value }))} />;
  const select = (key: keyof Facts, label: string, options: string[]) => <SelectField label={label} value={facts[key]}
    onChange={event => setFacts(now => ({ ...now, [key]: event.target.value }))}>{options.map(option => <option key={option}>{option}</option>)}</SelectField>;
  const provider = [
    { label: 'Sent', value: uploaded ? '14 Dec 2026' : undefined },
    { label: 'Reference', value: uploaded ? 'HB-20418' : undefined },
  ];
  const steps: WizardStep[] = [
    { id: 'business', label: 'Business', state: kept.legal.trim() ? 'done' : 'current',
      content: <>{field('legal', 'Legal name')}{select('country', 'Country', ['Spain', 'Portugal', 'France'])}{back}</> },
    { id: 'bank', label: 'Bank account', state: 'current', content: <>{select('bank', 'Bank', ['Harbor Bank', 'Cedar Bank'])}{field('account', 'Account number')}
      <p>Confirm the two small test payments from Harbor Bank in your bank app.</p>{back}</> },
    uploaded
      ? { id: 'identity', label: 'Identity check', state: 'waiting', content: <><p>Harbor Bank checks the document. This usually takes 1 business day.</p>
        {VARIANT === 'a' && <KeyValueList rows={provider} />}</> }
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
  const wizard = <Wizard label="Setup steps" form="row" steps={steps} focusAfterAction open={open} onOpenChange={show} final={{
    id: 'check', label: 'Check', content: check, action: 'Start payouts', onAction: () => {}, reason: 'Payouts start after each step is done.' }} />;

  if (VARIANT === 'a') return <Page><Card>{wizard}</Card></Page>;
  if (VARIANT === 'b') return <Page><Card>
    <CardSection>{wizard}</CardSection>
    {uploaded && <CardSection><div className="ui-wizard-check"><section className="ui-wizard-check__group" aria-labelledby="provider">
      <div className="ui-wizard-check__lead"><h2 id="provider" className="ui-wizard-check__name">Harbor Bank</h2></div>
      <KeyValueList form="strong" className="ui-wizard-check__facts" rows={provider} />
    </section></div></CardSection>}
  </Card></Page>;
  return <Page wide><div className="pw-cols">
    <Card className="pw-cols__steps">{wizard}</Card>
    <Card className="pw-cols__side" title="Harbor Bank"><KeyValueList rows={provider} /></Card>
  </div></Page>;
}

function Page({ wide, children }: { wide?: boolean; children: ReactNode }) {
  return <main className={wide ? 'ui-app__main pw-page--wide' : 'ui-app__main'}>
    <h1>Track payout setup</h1>
    <p className="ui-app__sub">All data is fabricated.</p>
    <div className="ui-app__body">{children}</div>
  </main>;
}

function App() {
  const [screen, setScreen] = useState(() => ({ state: read(), turn: 0 }));
  useEffect(() => {
    const onHash = () => setScreen(now => ({ state: read(), turn: now.turn + 1 }));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return <PayoutSetup key={screen.turn} state={screen.state} />;
}

document.documentElement.dataset.theme = new URLSearchParams(location.search).get('theme') === 'dark' ? 'dark' : 'light';
createRoot(document.getElementById('root')!).render(<App />);
