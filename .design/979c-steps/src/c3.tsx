import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../../react/src/primitives/Button';
import { Callout } from '../../../react/src/primitives/Callout';
import { Card } from '../../../react/src/primitives/Card';
import { Icon } from '../../../react/src/primitives/Icon';
import '../../../react/src/Timeline.css';
import { mount } from './shell';
import { ColumnWizard, Mark, stateWords, type Step, type StepState } from './wizard';

type Phase = 'waiting' | 'needs-action' | 'your-step' | 'running' | 'failed' | 'done';
type Item = { id: string; label: string; state: StepState; time?: string; dateTime?: string; past: string };

const SIGN_MS = 1200;
const FAILED = 'The agreement is not signed. Nothing changed, so a second try is safe.';

const COPY = {
  waiting: { title: 'The bank checks your documents', lead: true, text: 'A review takes 2 to 3 working days. You have nothing to do now. An email tells you when the review ends.' },
  'needs-action': { title: 'The bank needs a new copy', text: 'The bank could not read the register extract. Upload a copy in which each page is clear. The review then takes 1 to 2 working days.' },
  sign: { title: 'Sign to open the account', text: 'Read the agreement and sign it. A signature takes about 2 minutes.' },
  done: { title: 'The account is open', text: 'You can receive and send payments now.' },
};
const OPEN = `${COPY.done.title}. ${COPY.done.text}`;

const copyOf = (phase: Phase) => phase === 'waiting' || phase === 'needs-action' || phase === 'done' ? COPY[phase] : COPY.sign;

const itemsOf = (phase: Phase): Item[] => {
  const early = phase === 'waiting' || phase === 'needs-action';
  const review: StepState = phase === 'waiting' ? 'waiting' : phase === 'needs-action' ? 'blocked' : 'done';
  const sign: StepState = early ? 'todo' : phase === 'done' ? 'done' : 'current';
  return [
    { id: 'company', label: 'Company details', state: 'done', time: '8 Dec, 10:12', dateTime: '2026-12-08T10:12', past: 'You entered the company details.' },
    { id: 'documents', label: 'Documents', state: 'done', time: '8 Dec, 10:31', dateTime: '2026-12-08T10:31', past: 'You uploaded 2 documents.' },
    { id: 'review', label: 'Bank review', state: review, time: '14 Dec, 09:40', dateTime: '2026-12-14T09:40', past: 'The bank approved your documents.' },
    { id: 'sign', label: 'Sign the agreement', state: sign, time: '14 Dec, 11:05', dateTime: '2026-12-14T11:05', past: `You signed the agreement. ${OPEN}` },
  ];
};

function useOpening(start: Phase) {
  const [phase, setPhase] = useState(start);
  const text = useRef<HTMLParagraphElement>(null);
  const [signing, setSigning] = useState(false);
  const moved = useRef(false);
  const go = (next: Phase) => { moved.current = true; setPhase(next); };
  // Why: a wait state that opens from its address stays, so a reader can look at it.
  useEffect(() => {
    if (!signing) return;
    const timer = setTimeout(() => { setSigning(false); go('done'); }, SIGN_MS);
    return () => clearTimeout(timer);
  }, [signing]);
  useEffect(() => {
    if (moved.current) text.current?.focus();
    moved.current = false;
  }, [phase]);
  const sign = () => { setPhase('running'); setSigning(true); };
  return { phase, text, upload: () => go('waiting'), sign };
}

type Opening = ReturnType<typeof useOpening>;

function Action({ phase, upload, sign }: Opening) {
  if (phase === 'needs-action') return <Button variant="primary" icon="upload" onClick={upload}>Upload</Button>;
  if (phase === 'your-step' || phase === 'running' || phase === 'failed')
    return <Button variant="primary" busy={phase === 'running'} onClick={sign}>{phase === 'failed' ? 'Try again' : 'Sign'}</Button>;
  return null;
}

function Now({ opening, title, textClass = 'proto-text' }: { opening: Opening; title?: boolean; textClass?: string }) {
  const { phase, text } = opening;
  const copy = copyOf(phase);
  return <>
    {title && <h3 className="proto-title">{copy.title}</h3>}
    <p ref={text} tabIndex={-1} className={`${textClass} proto-focus`}>{!title && 'lead' in copy ? `${copy.title}. ${copy.text}` : copy.text}</p>
    {phase === 'failed' && <Callout variant="danger">{FAILED}</Callout>}
    <Action {...opening} />
  </>;
}

const GLYPHS: Partial<Record<StepState, string>> = { done: 'check', waiting: 'clock', blocked: 'circleAlert' };

function Line({ opening }: { opening: Opening }) {
  const items = itemsOf(opening.phase);
  const last = items.findLast(item => item.state !== 'todo')!;
  return <ol role="list" aria-label="Account opening steps" className="ui-timeline proto-line">
    {items.map(item => {
      const now = item === last;
      const place = item.state === 'todo' ? 'ahead' : now ? 'now' : 'past';
      const glyph = GLYPHS[item.state];
      return <li key={item.id} aria-current={now ? 'step' : undefined} className={`proto-line__event proto-line__event--${place}`}>
        <span aria-hidden="true" className={`proto-line__marker proto-line__marker--${place} proto-line__marker--${item.state}`}>
          {glyph && <Icon name={glyph} />}
        </span>
        <div className="ui-timeline__head">
          <span className="ui-timeline__actor">{item.label}</span>
          {item.state === 'done' ? <time dateTime={item.dateTime}>{item.time}</time>
            : <span>{stateWords[item.state]}</span>}
        </div>
        {item.state === 'done' && <p ref={now ? opening.text : undefined} tabIndex={now ? -1 : undefined} className="ui-timeline__description proto-focus">{item.past}</p>}
        {now && item.state !== 'done' && <div className="proto-line__now"><Now opening={opening} textClass="ui-timeline__description" /></div>}
      </li>;
    })}
  </ol>;
}

function Column({ opening }: { opening: Opening }) {
  const { phase } = opening;
  const early = phase === 'waiting' || phase === 'needs-action';
  const [open, setOpen] = useState(early ? 'review' : 'final');
  useEffect(() => setOpen(early ? 'review' : 'final'), [early]);
  const items = itemsOf(phase);
  const contents: Record<string, ReactNode> = {
    company: <p>{items[0].past}</p>,
    documents: <p>{items[1].past}</p>,
    review: early ? <Now opening={opening} /> : <p>{items[2].past}</p>,
  };
  const steps: Step[] = items.slice(0, 3).map(item => ({ ...item, content: contents[item.id] }));
  const signText = phase === 'done' ? OPEN : COPY.sign.text;
  return <ColumnWizard label="Account opening steps" steps={steps} open={open} onOpen={setOpen}
    final={{
      label: items[3].label, action: phase === 'failed' ? 'Try again' : 'Sign', onAction: opening.sign,
      reason: phase === 'needs-action' ? 'The bank needs a new copy before you can sign.' : 'The bank must finish its review before you can sign.',
      done: phase === 'done', busy: phase === 'running',
      content: early ? undefined : <>
        <p ref={opening.text} tabIndex={-1} className="proto-focus">{signText}</p>
        {phase === 'failed' && <Callout variant="danger">{FAILED}</Callout>}
      </>,
    }} />;
}

function Steps({ opening }: { opening: Opening }) {
  const items = itemsOf(opening.phase);
  const at = items.find(item => item.state !== 'done') ?? items[3];
  return <div className="proto-box">
    <div className="proto-steps">
      <ol role="list" aria-label="Account opening steps" className="proto-steps__list">
        {items.map((item, index) => <li key={item.id} aria-current={item === at ? 'step' : undefined}
          className={`proto-steps__item${item === at ? ' proto-steps__item--at' : ''}`}>
          <Mark state={item.state} />
          <span className="ui-wizard__text">
            <span>{index + 1}.{' '}{item.label}</span>{' '}
            <span className="ui-wizard__state">{stateWords[item.state]}</span>
          </span>
        </li>)}
      </ol>
      <div className="proto-steps__now"><Now opening={opening} title /></div>
    </div>
  </div>;
}

function Opening({ layout, state }: { layout: string; state: string }) {
  const opening = useOpening(state as Phase);
  return <Card title="Open the business account">
    {layout === 'a' ? <Column opening={opening} /> : layout === 'b' ? <Line opening={opening} /> : <Steps opening={opening} />}
  </Card>;
}

mount({
  title: 'Account',
  pathname: '/account',
  layouts: [
    { value: 'a', label: 'A. Wizard with a waiting state' },
    { value: 'b', label: 'B. Timeline with steps ahead' },
    { value: 'c', label: 'C. Steps card' },
  ],
  states: [
    { value: 'waiting', label: 'The bank acts' },
    { value: 'needs-action', label: 'The bank needs you' },
    { value: 'your-step', label: 'Your step' },
    { value: 'running', label: 'Your step runs' },
    { value: 'failed', label: 'Your step failed' },
    { value: 'done', label: 'All done' },
  ],
  render: (layout, state) => <Opening layout={layout} state={state} />,
});
