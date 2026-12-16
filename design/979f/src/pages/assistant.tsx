import { mount, StateSheet, useHashState } from '../shared';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Badge, Button, Callout, Card, Drawer, Icon, SearchField, TextArea } from '../../../../react/src';

const STATES = ['empty', 'thinking', 'answering', 'answered', 'error', 'history', 'launcher', 'window', 'window-conversation', 'states'] as const;
type State = typeof STATES[number];
type Phase = 'empty' | 'thinking' | 'answering' | 'answered' | 'error';
const LOOKS = { a: 'chat column', b: 'thread rows', c: 'a card for each question' };

const QUESTION = 'Which invoices are overdue this month?';
const STARTERS = [QUESTION, 'What did we spend on software in Q3?', 'Draft a reminder for Contoso Studio'];
const STEPS = ['Read 42 invoices', 'Compare the due dates', 'Write the answer'];
const ANSWER = 'Three invoices are overdue this month. Together they come to €4,250.00. The oldest is INV-2043 for Contoso Studio, which is 12 days late.'.split(' ');
const PAST = [
  { key: 'overdue', title: QUESTION, date: 'Today' },
  { key: 'reminder', title: 'Draft a reminder for Contoso Studio', date: 'Yesterday' },
  { key: 'software', title: 'What did we spend on software in Q3?', date: '12 Dec' },
  { key: 'vat', title: 'Explain the VAT on invoice INV-2019', date: '9 Dec' },
];
const INVOICES = [
  { key: 'INV-2041', client: 'Northwind Trading', amount: '€1,240.00', status: 'Paid', tone: 'success' },
  { key: 'INV-2042', client: 'Fabrikam Retail', amount: '€860.00', status: 'Due in 3 days', tone: 'neutral' },
  { key: 'INV-2043', client: 'Contoso Studio', amount: '€2,150.00', status: 'Overdue', tone: 'danger' },
];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One run of the frame: the question, the steps, the words that came in, and the result. A state from the hash stays still. */
function useRun(start: Phase) {
  const [run, setRun] = useState({
    phase: start, question: start === 'empty' ? '' : QUESTION, step: start === 'thinking' ? 1 : 0,
    words: start === 'answering' ? 12 : ANSWER.length, live: false,
  });
  useEffect(() => {
    if (!run.live || (run.phase !== 'thinking' && run.phase !== 'answering')) return;
    const next = run.phase === 'thinking'
      ? (run.step < STEPS.length - 1 ? { step: run.step + 1 } : { phase: 'answering' as Phase, words: still() ? ANSWER.length : 0 })
      : (run.words < ANSWER.length ? { words: run.words + 1 } : { phase: 'answered' as Phase, live: false });
    const timer = setTimeout(() => setRun(now => ({ ...now, ...next })), run.phase === 'thinking' ? 900 : 60);
    return () => clearTimeout(timer);
  }, [run]);
  const send = (question: string) => setRun({ phase: 'thinking', question, step: 0, words: 0, live: true });
  const stop = () => setRun(now => ({ ...now, phase: 'answered', live: false }));
  const clear = () => setRun(now => ({ ...now, phase: 'empty', question: '', live: false }));
  return { ...run, send, stop, clear, busy: run.phase === 'thinking' || run.phase === 'answering' };
}
type Run = ReturnType<typeof useRun>;

function MessageBox({ run, rows, placeholder = 'Ask about your invoices', onFocus }: { run: Run; rows: number; placeholder?: string; onFocus?: () => void }) {
  const [text, setText] = useState('');
  const send = () => { if (!text.trim() || run.busy) return; run.send(text.trim()); setText(''); };
  const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); } };
  return <form className={`px-ask px-ask--${VARIANT}`} onSubmit={event => { event.preventDefault(); send(); }}>
    <TextArea ariaLabel="Message" placeholder={placeholder} rows={rows} value={text} onChange={event => setText(event.target.value)} onKeyDown={onKeyDown} onFocus={onFocus} />
    {run.busy
      ? <Button variant="secondary" size={VARIANT === 'c' ? 'lg' : 'sm'} onClick={run.stop}>Stop</Button>
      : <Button variant="primary" size={VARIANT === 'c' ? 'lg' : 'sm'} type="submit" disabled={!text.trim()}>Send</Button>}
  </form>;
}

function Steps({ at }: { at: number }) {
  if (VARIANT === 'b') return <div className="px-steps px-steps--b" role="status">
    <p className="px-steps__line"><span className="lab">Step {at + 1} of {STEPS.length}</span>{STEPS[at]}</p>
    <div className="ui-meter" aria-hidden="true"><span className="ui-meter__fill" style={{ inlineSize: `${(at + 1) / STEPS.length * 100}%` }} /></div>
  </div>;
  return <div role="status"><ol className={`px-steps px-steps--${VARIANT}`}>
    {STEPS.map((step, index) => {
      const state = index < at ? 'done' : index === at ? 'now' : 'next';
      return <li key={step} className={`px-step is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
        {state === 'done' ? <Icon name="circleCheck" /> : <span className="px-step__ring" aria-hidden="true" />}
        <span>{step}<span className="ui-sr">{{ done: ', done', now: ', in progress', next: ', not started' }[state]}</span></span>
      </li>;
    })}
  </ol></div>;
}

function Answer({ words, busy }: { words: number; busy: boolean }) {
  return <p className="px-answer" aria-busy={busy}>{ANSWER.slice(0, words).join(' ')}{busy && <span className="px-answer__caret" aria-hidden="true" />}</p>;
}

function Problem({ run }: { run: Run }) {
  return <Callout variant="danger" actions={<Button variant="secondary" size="sm" onClick={() => run.send(run.question)}>Retry</Button>}>
    <b>The answer did not arrive.</b> The connection stopped after 30 seconds. Your question is saved.
  </Callout>;
}

function Exchange({ run, phase = run.phase }: { run: Run; phase?: Phase }) {
  const result = phase === 'thinking' ? <Steps at={run.step} />
    : phase === 'error' ? <Problem run={run} />
      : <Answer words={run.words} busy={phase === 'answering'} />;
  if (VARIANT === 'a') return <div className="px-turn px-turn--a">
    <p className="px-turn__asked"><span className="ui-sr">You asked: </span>{run.question}</p>
    <div className="px-turn__result" aria-live="polite">{result}</div>
  </div>;
  if (VARIANT === 'b') return <div className="px-turn px-turn--b">
    <div className="px-turn__row"><p className="lab">You</p><p className="px-turn__text">{run.question}</p></div>
    <div className="px-turn__row"><p className="lab">Assistant</p><div aria-live="polite">{result}</div></div>
  </div>;
  return <Card elevation="soft" title={run.question} level={2} className="px-turn px-turn--c"><div aria-live="polite">{result}</div></Card>;
}

function Starters({ run }: { run: Run }) {
  return <div className="px-starters">
    <p className="px-starters__title">Start with a question</p>
    <div className="px-starters__list">
      {STARTERS.map(starter => <Button key={starter} variant="secondary" size="sm" onClick={() => run.send(starter)}>{starter}</Button>)}
    </div>
  </div>;
}

function Thread({ run }: { run: Run }) {
  return <div className="px-thread">{run.phase === 'empty' ? <Starters run={run} /> : <Exchange run={run} />}</div>;
}

function History({ run, onPick }: { run: Run; onPick?: () => void }) {
  const [query, setQuery] = useState('');
  const found = PAST.filter(({ title }) => title.toLowerCase().includes(query.trim().toLowerCase()));
  const open = (title: string) => { run.send(title); onPick?.(); };
  return <div className={`px-history px-history--${VARIANT}`}>
    <SearchField ariaLabel="Search the conversations" placeholder="Search" size="sm" value={query} onChange={event => setQuery(event.target.value)} />
    {found.length === 0
      ? <p className="px-history__none">No conversation matches “{query.trim()}”.</p>
      : <ul className="px-history__list">
        {found.map(item => <li key={item.key}>
          <button type="button" className={`px-past px-past--${VARIANT}${VARIANT === 'c' ? ' ui-card ui-card--soft ui-card--interactive' : ''}`} aria-current={run.question === item.title ? 'true' : undefined} onClick={() => open(item.title)}>
            <span className="px-past__title">{item.title}</span>
            <span className="px-past__date">{item.date}</span>
          </button>
        </li>)}
      </ul>}
  </div>;
}

function FullPage({ start, startHistory }: { start: Phase; startHistory: boolean }) {
  const run = useRun(start);
  const [history, setHistory] = useState(startHistory);
  const opener = useRef<HTMLSpanElement>(null);
  const close = () => setHistory(false);
  const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && history) { close(); opener.current?.querySelector('button')?.focus(); } };
  const list = <History run={run} onPick={close} />;
  return <main className={`ui-app__main px-page px-assistant px-assistant--${VARIANT}${history ? ' is-history' : ''}`}>
    <div className="ui-app__title-row" onKeyDown={onKeyDown}>
      <h1>Assistant</h1>
      <div className="ui-app__tools">
        <span ref={opener} className="px-history-open">
          <Button variant="secondary" icon="clock" {...{ [VARIANT === 'a' ? 'aria-expanded' : 'aria-pressed']: history }} onClick={() => setHistory(!history)}>History</Button>
          {VARIANT === 'a' && history && <div className="px-pop" role="group" aria-label="History">{list}</div>}
        </span>
        <Button variant="secondary" icon="plus" disabled={run.phase === 'empty'} onClick={() => { run.clear(); close(); }}>New chat</Button>
      </div>
    </div>
    <div className="px-assistant__body">
      {VARIANT === 'b' && <aside className="px-rail" aria-label="History">{list}</aside>}
      {VARIANT === 'c' && history
        ? <div className="px-assistant__main">{list}</div>
        : <div className="px-assistant__main">
          <Thread run={run} />
          <MessageBox run={run} rows={VARIANT === 'c' ? 1 : VARIANT === 'b' ? 2 : 3} />
        </div>}
    </div>
    <p className="px-sample">All data is fabricated.</p>
  </main>;
}

function Behind({ tools }: { tools?: ReactNode }) {
  return <main className="ui-app__main px-page">
    <div className="ui-app__title-row"><h1>Invoices</h1><div className="ui-app__tools">{tools}</div></div>
    <div className="ui-app__body">
      <Card elevation="flat" rows="lines">
        {INVOICES.map(invoice => <div className="ui-card__row" key={invoice.key}>
          <div><div className="lab">{invoice.client}</div><div className="hint">{invoice.key}</div></div>
          <div className="ui-card__end"><span className="px-amount">{invoice.amount}</span><Badge variant={invoice.tone}>{invoice.status}</Badge></div>
        </div>)}
      </Card>
    </div>
    <p className="px-sample">All data is fabricated.</p>
  </main>;
}

function Small({ start, startOpen }: { start: Phase; startOpen: boolean }) {
  const run = useRun(start);
  const [open, setOpen] = useState(startOpen);
  const page = <Button variant="link" href="#empty">Open page</Button>;
  const launch = <Button variant="secondary" icon="sparkle" aria-expanded={open} onClick={() => setOpen(true)}>Ask assistant</Button>;
  if (VARIANT === 'b') return <>
    <Behind tools={launch} />
    <Drawer open={open} side="right" size="md" title="Assistant" onClose={() => setOpen(false)} headerActions={page} footer={<MessageBox run={run} rows={2} />}>
      <Thread run={run} />
    </Drawer>
  </>;
  const head = <div className="px-win__head">
    <h2 className="px-win__title">Assistant</h2>
    {page}
    <Button variant="ghost" size="sm" iconOnly icon="chevronDown" aria-label="Collapse" onClick={() => setOpen(false)} />
  </div>;
  if (VARIANT === 'a') return <>
    <Behind />
    {open
      ? <section className="px-win px-win--a" aria-label="Assistant">{head}<div className="px-win__body"><Thread run={run} /></div><MessageBox run={run} rows={3} /></section>
      : <div className="px-launcher">{launch}</div>}
  </>;
  return <>
    <Behind />
    <section className={`px-win px-win--c${open ? ' is-open' : ''}`} aria-label="Assistant">
      {open && <>{head}<div className="px-win__body"><Thread run={run} /></div></>}
      <MessageBox run={run} rows={1} placeholder={open ? undefined : 'Ask about this page'} onFocus={() => setOpen(true)} />
    </section>
  </>;
}

function Frozen({ phase, step = 1, words = ANSWER.length }: { phase: Phase; step?: number; words?: number }) {
  const run = { ...useRun(phase), step, words };
  return phase === 'empty' ? <MessageBox run={run} rows={VARIANT === 'c' ? 1 : VARIANT === 'b' ? 2 : 3} /> : <Exchange run={run} />;
}

function App() {
  const { key, turn } = useHashState(STATES);
  if (key === 'states') return <StateSheet title={`AssistantDock ${VARIANT.toUpperCase()}: ${LOOKS[VARIANT]}`} wide items={[
    { name: 'The field at rest. Send is disabled until there is text.', node: <Frozen phase="empty" /> },
    { name: 'The work steps, step 2 of 3', node: <Frozen phase="thinking" /> },
    { name: 'The answer as it comes in', node: <Frozen phase="answering" words={12} /> },
    { name: 'The full answer', node: <Frozen phase="answered" /> },
    { name: 'The error block', node: <Frozen phase="error" /> },
    { name: 'The list of past conversations', node: <div className="px-history-frame" style={{ '--px-history-frame': 1 } as CSSProperties}><History run={{ send: () => {} } as unknown as Run} /></div> },
  ]} />;
  const small: Partial<Record<State, Phase>> = { launcher: 'empty', window: 'empty', 'window-conversation': 'answered' };
  if (key in small) return <Small key={turn} start={small[key]!} startOpen={key !== 'launcher'} />;
  return <FullPage key={turn} start={key === 'history' ? 'answered' : key as Phase} startHistory={key === 'history'} />;
}

mount(App);
