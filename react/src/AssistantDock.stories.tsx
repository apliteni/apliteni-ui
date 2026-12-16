import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { AssistantDock, AssistantTools, type AssistantTurn } from './AssistantDock';
import { Badge } from './primitives/Badge';
import { Card } from './primitives/Card';

const QUESTION = 'Which invoices are overdue this month?';
const ANSWER = 'Three invoices are overdue this month. Together they come to €4,250.00. The oldest is INV-2043 for Contoso Studio, which is 12 days late.';
const STARTERS = [QUESTION, 'What did we spend on software in Q3?', 'Draft a reminder for Contoso Studio'];
const STEPS = ['Read 42 invoices', 'Compare the due dates', 'Write the answer'];
const CONVERSATIONS = [
  { id: 'overdue', title: QUESTION, date: 'Today' },
  { id: 'reminder', title: 'Draft a reminder for Contoso Studio', date: 'Yesterday' },
  { id: 'software', title: 'What did we spend on software in Q3?', date: '12 Dec' },
  { id: 'vat', title: 'Explain the VAT on invoice INV-2019', date: '9 Dec' },
];
const INVOICES = [
  { client: 'Northwind Trading', key: 'INV-2041', amount: '€1,240.00', status: 'Paid', tone: 'success' },
  { client: 'Fabrikam Retail', key: 'INV-2042', amount: '€860.00', status: 'Due in 3 days', tone: 'neutral' },
  { client: 'Contoso Studio', key: 'INV-2043', amount: '€2,150.00', status: 'Overdue', tone: 'danger' },
] as const;

type Phase = 'empty' | AssistantTurn['status'];

const stepsAt = (now: number) => STEPS.map((label, at) => ({ label, state: at < now ? 'done' as const : at === now ? 'now' as const : 'next' as const }));

function turnAt(phase: Phase, question: string, step: number, words: number): AssistantTurn[] {
  if (phase === 'empty') return [];
  return [{
    id: 'turn', question, status: phase, steps: stepsAt(step),
    answer: ANSWER.split(' ').slice(0, words).join(' '),
    error: { title: 'The answer did not arrive.', detail: 'The connection stopped after 30 seconds. Your question is saved.' },
  }];
}

function useChat(start: Phase) {
  const [phase, setPhase] = useState<Phase>(start);
  const [question, setQuestion] = useState(QUESTION);
  const [step, setStep] = useState(1);
  const [words, setWords] = useState(start === 'answering' ? 12 : ANSWER.split(' ').length);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!live || (phase !== 'thinking' && phase !== 'answering')) return undefined;
    const timer = setTimeout(() => {
      if (phase === 'thinking') {
        if (step < STEPS.length - 1) setStep(step + 1);
        else { setPhase('answering'); setWords(0); }
      } else if (words < ANSWER.split(' ').length) setWords(words + 1);
      else setPhase('answered');
    }, phase === 'thinking' ? 600 : 60);
    return () => clearTimeout(timer);
  }, [live, phase, step, words]);
  const ask = (text: string) => { setQuestion(text); setStep(0); setWords(0); setPhase('thinking'); setLive(true); };
  return {
    turns: turnAt(phase, question, step, words),
    current: phase === 'empty' ? undefined : 'overdue',
    onSend: ask,
    onStop: () => { setLive(false); setPhase('answered'); },
    onRetry: () => ask(question),
    onNewChat: () => { setLive(false); setPhase('empty'); },
  };
}

type SampleProps = { phase?: Phase; form?: 'page' | 'window'; open?: boolean };

function Page({ phase = 'empty', open = false }: SampleProps) {
  const chat = useChat(phase);
  return <main className="ui-app__main">
    <div className="ui-app__title-row">
      <h1>Assistant</h1>
      <div className="ui-app__tools">
        <AssistantTools conversations={CONVERSATIONS} current={chat.current} defaultOpen={open} onOpen={() => chat.onStop()} onNewChat={chat.onNewChat} />
      </div>
    </div>
    <AssistantDock turns={chat.turns} placeholder="Ask about your invoices" starters={STARTERS}
      onSend={chat.onSend} onStop={chat.onStop} onRetry={chat.onRetry} />
  </main>;
}

function Invoices({ phase = 'empty', open = false }: SampleProps) {
  const chat = useChat(phase);
  return <>
    <main className="ui-app__main">
      <h1>Invoices</h1>
      <div className="ui-app__body">
        <Card elevation="flat" rows="lines">
          {INVOICES.map((row) => <div className="ui-card__row" key={row.key}>
            <div><div className="lab">{row.client}</div><div className="hint">{row.key}</div></div>
            <div className="ui-card__end"><span className="num">{row.amount}</span><Badge variant={row.tone}>{row.status}</Badge></div>
          </div>)}
        </Card>
      </div>
    </main>
    <AssistantDock form="window" defaultOpen={open} pageHref="#assistant" turns={chat.turns} placeholder="Ask about your invoices"
      starters={STARTERS} onSend={chat.onSend} onStop={chat.onStop} onRetry={chat.onRetry} />
  </>;
}

const Sample = (props: SampleProps) => (props.form === 'window' ? <Invoices {...props} /> : <Page {...props} />);

const meta = {
  title: 'Components/AssistantDock',
  id: 'react-assistant-dock',
  component: Sample,
  render: (args) => <Sample {...args} />,
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
      large: { name: 'Large screen', styles: { width: '1920px', height: '1080px' }, type: 'desktop' },
    } },
  },
} satisfies Meta<typeof Sample>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (value: 'phone' | 'tablet' | 'laptop' | 'large') => ({ viewport: { value, isRotated: false } });

export const Empty: Story = {};
export const Thinking: Story = { args: { phase: 'thinking' } };
export const Answering: Story = { args: { phase: 'answering' } };
export const Answered: Story = { args: { phase: 'answered' } };
export const Error: Story = { args: { phase: 'error' } };
export const History: Story = { args: { phase: 'answered', open: true } };
export const Launcher: Story = { args: { form: 'window' } };
export const Window: Story = { args: { form: 'window', open: true } };
export const WindowConversation: Story = { args: { form: 'window', open: true, phase: 'answered' } };
export const Phone: Story = { args: { phase: 'answered' }, globals: at('phone') };
export const Tablet: Story = { args: { phase: 'answered' }, globals: at('tablet') };
export const Laptop: Story = { args: { phase: 'answered' }, globals: at('laptop') };
export const LargeScreen: Story = { args: { phase: 'answered' }, globals: at('large') };
