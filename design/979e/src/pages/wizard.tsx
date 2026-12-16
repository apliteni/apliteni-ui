import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, Callout, Card, CardSection, Icon, KeyValueList, SelectField, Success, TextField } from '../../../../react/src';
import { Page, mount, useHashState } from '../shared';

type StepState = 'done' | 'current' | 'blocked' | 'todo';
type Facts = { legal: string; country: string; bank: string; account: string; day: string; least: string };
type Screen = { open: number; reached: number; facts: Facts; blocked?: number; back?: boolean; started?: boolean; focus?: keyof Facts };

const ROW = PROTO.row ?? 'a';
const STATE_CLASS = PROTO.words === 'hidden' ? 'ui-sr' : 'ui-wizard__state';
const CHECK = PROTO.check ?? 'a';
const WORDS: Record<StepState, string> = { done: 'Done', current: 'Current', blocked: 'Blocked', todo: 'To do' };
const STEPS = ['Business', 'Bank account', 'Schedule', 'Check'];
const TITLES = ['Name your business', 'Add your bank account', 'Choose a payout schedule', 'Check your payout details'];
const LABELS: Record<keyof Facts, string> = { legal: 'Legal name', country: 'Country', bank: 'Bank', account: 'Account number', day: 'Payout day', least: 'Smallest payout' };
const GROUPS: (keyof Facts)[][] = [['legal', 'country'], ['bank', 'account'], ['day', 'least']];
const FULL: Facts = { legal: 'Cedar Tools Ltd', country: 'Spain', bank: 'Harbor Bank', account: '0001 2345 4821', day: 'Each working day', least: '50.00' };

const SCREENS: Record<string, Screen> = {
  step: { open: 1, reached: 1, facts: { ...FULL, account: '' } },
  blocked: { open: 1, reached: 1, blocked: 1, facts: FULL },
  check: { open: 3, reached: 3, facts: FULL },
  waits: { open: 3, reached: 1, facts: { ...FULL, account: '' } },
  change: { open: 1, reached: 3, back: true, facts: FULL },
};
const STATE_IDS = location.pathname.includes('final-check') ? ['check', ...Object.keys(SCREENS).filter(key => key !== 'check')] : Object.keys(SCREENS);

const shown = (key: keyof Facts, facts: Facts) => (key === 'least' && facts.least ? `€${facts.least}` : facts[key]);
const missing = (step: number, facts: Facts) => GROUPS[step]?.find(key => !facts[key].trim());

function stateOf(index: number, screen: Screen): StepState {
  if (screen.blocked === index) return 'blocked';
  if (index === screen.open) return 'current';
  return index < screen.reached && !missing(index, screen.facts) ? 'done' : 'todo';
}

function Mark({ state }: { state: StepState }) {
  return <span aria-hidden="true" className={`ui-wizard__mark ui-wizard__mark--${state}`}>
    {state === 'done' && <Icon name="check" />}
    {state === 'blocked' && <Icon name="circleAlert" />}
  </span>;
}

function StepRow({ screen, onOpen }: { screen: Screen; onOpen: (index: number) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = { ArrowRight: (index + 1) % STEPS.length, ArrowLeft: (index + STEPS.length - 1) % STEPS.length, Home: 0, End: STEPS.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    list.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  };
  useEffect(() => {
    const track = list.current;
    const current = track?.querySelector<HTMLElement>('[aria-current="step"]');
    if (ROW !== 'a' || !track || !current) return;
    const box = current.getBoundingClientRect();
    const bounds = track.getBoundingClientRect();
    track.scrollLeft += box.left - bounds.left - (track.clientWidth - box.width) / 2;
  }, [screen.open]);
  const row = <ol ref={list} role="list" aria-label="Payout setup steps" className={`ui-wizard proto-steps proto-steps--${ROW}`}>
    {STEPS.map((label, index) => {
      const state = stateOf(index, screen);
      return <li key={label} className={`ui-wizard__item ui-wizard__item--${state} proto-steps__item`}>
        <button type="button" className={`ui-nav__item ui-wizard__step proto-steps__step${screen.open === index ? ' is-active' : ''}`}
          aria-label={`${index + 1}. ${label}, ${WORDS[state]}, step ${index + 1} of ${STEPS.length}`} title={ROW === 'c' ? `${label}: ${WORDS[state]}` : undefined}
          aria-current={screen.open === index ? 'step' : undefined} aria-expanded={screen.open === index} aria-controls="step-panel"
          onClick={() => onOpen(index)} onKeyDown={event => move(event, index)}>
          <Mark state={state} />
          {ROW !== 'c' && <span className="ui-wizard__text">
            <span className="ui-wizard__name">{label}</span>{' '}
            <span className={STATE_CLASS}>{WORDS[state]}</span>
          </span>}
        </button>
      </li>;
    })}
  </ol>;
  if (ROW !== 'c') return row;
  return <div className="proto-steps-compact">
    {row}
    <p className="ui-wizard__text proto-steps-compact__text">
      <span className="ui-wizard__name">Step {screen.open + 1} of {STEPS.length}</span>{' '}
      <span className="ui-wizard__state">{WORDS[stateOf(screen.open, screen)]}</span>
    </p>
  </div>;
}

type FieldsProps = { step: number; facts: Facts; focus?: keyof Facts; onChange: (key: keyof Facts, value: string) => void; onEnter: () => void };

function Fields({ step, facts, focus, onChange, onEnter }: FieldsProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus) box.current?.querySelector<HTMLElement>(`[name="${focus}"]`)?.focus();
  }, [focus, step]);
  const text = (key: keyof Facts, extra: { before?: string; inputMode?: 'numeric' | 'decimal'; autoComplete?: string } = {}) =>
    <TextField size="lg" name={key} label={LABELS[key]} value={facts[key]} {...extra}
      onChange={event => onChange(key, event.target.value)} onKeyDown={event => { if (event.key === 'Enter') onEnter(); }} />;
  const select = (key: keyof Facts, options: string[]) =>
    <SelectField size="lg" name={key} label={LABELS[key]} value={facts[key]} onChange={event => onChange(key, event.target.value)}>
      {options.map(option => <option key={option}>{option}</option>)}
    </SelectField>;
  return <div ref={box} className="ui-stack proto-fields">
    {step === 0 && <>{text('legal', { autoComplete: 'off' })}{select('country', ['Spain', 'Portugal', 'France'])}</>}
    {step === 1 && <>{select('bank', ['Harbor Bank', 'Cedar Bank', 'Pine Savings'])}{text('account', { inputMode: 'numeric', autoComplete: 'off' })}</>}
    {step === 2 && <>{select('day', ['Each working day', 'Each Monday', 'First day of the month'])}{text('least', { before: '€', inputMode: 'decimal', autoComplete: 'off' })}</>}
  </div>;
}

const edit = (name: string, onClick: () => void) => PROTO.edit === 'ghost'
  ? <Button variant="ghost" size="sm" aria-label={`Edit ${name}`} onClick={onClick}>Edit</Button>
  : <Button variant="link" size="sm" iconRight="chevronRight" aria-label={`Edit ${name}`} onClick={onClick}>Edit</Button>;

function CheckFacts({ facts, onEdit }: { facts: Facts; onEdit: (step: number, key: keyof Facts) => void }) {
  const rows = (step: number) => GROUPS[step].map(key => ({ label: LABELS[key], value: shown(key, facts) || undefined }));
  if (CHECK === 'b') {
    return <KeyValueList form="settings" className="proto-check proto-check--b" rows={GROUPS.flatMap((keys, step) => keys.map(key =>
      ({ label: LABELS[key], value: shown(key, facts), onEdit: () => onEdit(step, key) })))} />;
  }
  if (CHECK === 'c') {
    return <div className="proto-check proto-check--c">
      {GROUPS.map((keys, step) => <section key={step} className="proto-check__column" aria-labelledby={`group-${step}`}>
        <div className="proto-check__head"><h3 id={`group-${step}`} className="lab">{STEPS[step]}</h3>{edit(STEPS[step], () => onEdit(step, keys[0]))}</div>
        <KeyValueList form="strong" className="proto-check__stack" rows={rows(step)} />
      </section>)}
    </div>;
  }
  if (CHECK === 'd' || CHECK === 'e') {
    return <div className={`proto-check proto-check--${CHECK}`}>
      {GROUPS.map((keys, step) => <section key={step} className="proto-check__block" aria-labelledby={`group-${step}`}>
        <div className="proto-check__lead"><h3 id={`group-${step}`} className="proto-check__name">{STEPS[step]}</h3>{edit(STEPS[step], () => onEdit(step, keys[0]))}</div>
        <KeyValueList form="strong" className="proto-check__facts" rows={rows(step)} />
      </section>)}
    </div>;
  }
  return <div className="ui-card__section--rows-lines proto-check proto-check--a">
    {GROUPS.map((keys, step) => <section key={step} className="ui-card__row proto-check__group" aria-labelledby={`group-${step}`}>
      <h3 id={`group-${step}`} className="lab">{STEPS[step]}</h3>
      <KeyValueList form="strong" rows={rows(step)} />
      {edit(STEPS[step], () => onEdit(step, keys[0]))}
    </section>)}
  </div>;
}

function App() {
  const hash = useHashState(STATE_IDS);
  const [screen, setScreen] = useState<Screen>(SCREENS[hash.key]);
  useEffect(() => setScreen(SCREENS[hash.key]), [hash]);
  const { open, facts } = screen;
  const last = open === STEPS.length - 1;
  const patch = (change: Partial<Screen>) => setScreen(now => ({ ...now, focus: undefined, ...change }));

  const undone = STEPS.slice(0, -1).filter((_, index) => stateOf(index, screen) !== 'done' || missing(index, facts));
  const gap = missing(open, facts);
  const reason = screen.blocked === open ? 'Check the account number again to continue.'
    : last ? (undone.length ? `Complete ${undone.join(' and ')} to start payouts.` : '')
      : open > screen.reached ? 'Complete the earlier steps to continue.'
      : gap ? `Enter the ${LABELS[gap].toLowerCase()} to continue.` : '';
  const next = () => {
    if (reason) return;
    if (last) return patch({ started: true });
    if (screen.back) return patch({ open: STEPS.length - 1, back: false });
    patch({ open: open + 1, reached: Math.max(screen.reached, open + 1) });
  };

  if (screen.started) {
    return <Page title="Set up payouts">
      <Success layout="compact" level={2} title="Payouts started" body="This demo has saved your payout details."
        actions={<Button variant="secondary" onClick={() => setScreen(SCREENS.check)}>Review setup</Button>} />
    </Page>;
  }

  let body: ReactNode;
  if (last) body = <CheckFacts facts={facts} onEdit={(step, key) => patch({ open: step, back: true, focus: key })} />;
  else {
    body = <>
      {screen.blocked === open && <Callout variant="danger" actions={<Button variant="secondary" size="sm" onClick={() => patch({ blocked: undefined })}>Check again</Button>}>
        Harbor Bank did not find the account {facts.account}.
      </Callout>}
      <Fields step={open} facts={facts} focus={screen.focus} onChange={(key, value) => setScreen(now => ({ ...now, facts: { ...now.facts, [key]: value } }))} onEnter={next} />
    </>;
  }

  return <Page title="Set up payouts">
    <Card className={`proto-wiz proto-wiz--row-${ROW}`}>
      <CardSection><StepRow screen={screen} onOpen={index => patch({ open: index, back: false })} /></CardSection>
      <div className="ui-card__section proto-wiz__body" id="step-panel" role="region" aria-labelledby="step-title">
        <h2 id="step-title" className="ui-card__section-title">{TITLES[open]}</h2>
        {body}
      </div>
      <div className="ui-card__section proto-wiz__foot">
        {open > 0 && <Button variant="secondary" size="lg" icon="chevronLeft" className="proto-wiz__back" onClick={() => patch({ open: open - 1, back: false })}>Back</Button>}
        <p id="next-reason" className="ui-wizard__reason proto-wiz__reason">{reason}</p>
        <Button variant={reason ? 'outline' : 'primary'} size="lg" disabled={Boolean(reason)} aria-describedby={reason ? 'next-reason' : undefined} onClick={next}>
          {last ? 'Start payouts' : screen.back ? 'Return to check' : 'Next'}
        </Button>
      </div>
    </Card>
  </Page>;
}

mount(App);
