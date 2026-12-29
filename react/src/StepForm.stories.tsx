import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { StepForm, type StepFormStep } from './StepForm';
import { Field, SelectField, TextArea, TextField } from './Field';
import { KeyValueList } from './KeyValueList';
import { VIEWPORTS, at } from './story-viewports';

type State = 'first' | 'middle' | 'final' | 'done' | 'blocked' | 'busy';
type SampleProps = { state?: State };

const START: Record<State, string> = { first: 'details', middle: 'access', blocked: 'access', final: 'review', busy: 'review', done: 'review' };
const REASON = 'Enter a product URL to continue.';
const fields = { display: 'grid', gap: 'var(--space-5)' };
const half = { width: '50%', minWidth: 'min(100%, 20rem)' };
const third = { width: '33.333%', minWidth: 'min(100%, 16rem)' };

function CreateProduct({ state = 'first' }: SampleProps) {
  const [step, setStep] = useState(START[state]);
  const [busy, setBusy] = useState(state === 'busy');
  const [created, setCreated] = useState(state === 'done');
  const [name, setName] = useState('Cedar Notes');
  const [description, setDescription] = useState('A shared notebook for small teams.');
  const [audience, setAudience] = useState('Invite only');
  const [url, setUrl] = useState(state === 'blocked' ? '' : 'https://cedar.example');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const blocked = url.trim() ? undefined : REASON;
  const steps: StepFormStep[] = [
    { id: 'details', name: 'Details', content: <div style={fields}>
      <div style={half}><TextField label="Product name" size="lg" value={name} onChange={event => setName(event.target.value)} required /></div>
      <TextArea label="Description" rows={3} value={description} onChange={event => setDescription(event.target.value)} />
    </div> },
    { id: 'access', name: 'Access', blocked, content: <div style={fields}>
      <div style={third}><SelectField label="Audience" size="lg" value={audience} onChange={event => setAudience(event.target.value)}>
        <option>Invite only</option><option>Everyone</option></SelectField></div>
      <Field label="Product URL" required>{control => <input {...control} className={`ui-input ui-input--lg${blocked ? ' is-invalid' : ''}`} inputMode="url"
        aria-invalid={blocked ? true : undefined} aria-describedby={blocked ? 'new-product-reason' : undefined}
        value={url} onChange={event => setUrl(event.target.value)} />}</Field>
    </div> },
    { id: 'review', name: 'Review', content: <KeyValueList rows={[
      { label: 'Product', value: name }, { label: 'Description', value: description },
      { label: 'Audience', value: audience }, { label: 'URL', value: url },
    ]} /> },
  ];
  const create = () => {
    setBusy(true);
    timer.current = setTimeout(() => { setBusy(false); setCreated(true); }, 1200);
  };
  return <main className="ui-app__main">
    <h1>Create product</h1>
    <div className="ui-app__body">
      <StepForm id="new-product" label="New product" steps={steps} step={step} onStepChange={setStep}
        action="Create" onAction={create} busy={busy}
        result={created ? { title: 'Product created', content: <p>{name} is ready.</p> } : undefined} />
    </div>
  </main>;
}

const meta = {
  title: 'Components/Step form',
  id: 'react-step-form',
  component: CreateProduct,
  parameters: { layout: 'fullscreen', viewport: { options: VIEWPORTS } },
} satisfies Meta<typeof CreateProduct>;
export default meta;
type Story = StoryObj<typeof meta>;

export const First: Story = {};
export const Middle: Story = { args: { state: 'middle' } };
export const Final: Story = { args: { state: 'final' } };
export const Done: Story = { args: { state: 'done' } };
export const Blocked: Story = { args: { state: 'blocked' } };
export const Busy: Story = { args: { state: 'busy' } };
export const Phone: Story = { args: { state: 'middle' }, globals: at('phone') };
export const Tablet: Story = { args: { state: 'middle' }, globals: at('tablet') };
export const Laptop: Story = { args: { state: 'middle' }, globals: at('laptop') };
