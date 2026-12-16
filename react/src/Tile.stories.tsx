import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Tile, TileGrid } from './Tile';
import { Card } from './primitives/Card';
import { Button } from './primitives/Button';
import { Modal } from './Modal';
import { TextField } from './Field';
import { Toast, useToast } from './Toast';

type Rule = { key: string; glyph: string; name: string; line: string; blocked?: string };

const RULES: Rule[] = [
  { key: 'reminders', glyph: 'bell', name: 'Payment reminders', line: 'Email a client before an invoice is due.' },
  { key: 'recurring', glyph: 'refresh', name: 'Recurring invoices', line: 'Send the same invoice each month.' },
  { key: 'matching', glyph: 'receipt', name: 'Receipt matching', line: 'Match each bank line to its receipt.', blocked: 'Connect a bank account first.' },
  { key: 'archive', glyph: 'archive', name: 'Auto-archive', line: 'Archive a paid invoice after 30 days.' },
];
const LONG: Rule = {
  key: 'long', glyph: 'bell', name: 'Payment reminders for each client with an open invoice',
  line: 'Email a client before an invoice is due, and again on the due date if the invoice is still open.',
};

type SampleProps = { count?: 3 | 4; startOn?: string[]; startOpen?: string };

function Rules({ count = 3, startOn = [], startOpen }: SampleProps) {
  const toast = useToast();
  const rules = RULES.slice(0, count);
  const [on, setOn] = useState(startOn);
  const [open, setOpen] = useState<string | null>(startOpen ?? null);
  const [days, setDays] = useState('3');
  const rule = rules.find(({ key }) => key === open);
  const isOn = rule != null && on.includes(rule.key);
  const turn = () => {
    if (!rule) return;
    setOn(isOn ? on.filter((key) => key !== rule.key) : [...on, rule.key]);
    setOpen(null);
    toast({ title: isOn ? `${rule.name} is off` : `${rule.name} is on` });
  };
  return <main className="ui-app__main ui-app__main--wide">
    <h1>Automation</h1>
    <div className="ui-app__body">
      <Card elevation="soft" title="Start with a rule">
        <TileGrid>
          {rules.map((item) => <Tile key={item.key} glyph={item.glyph} name={item.name} line={item.line}
            on={on.includes(item.key)} disabledReason={item.blocked} onOpen={() => setOpen(item.key)} />)}
        </TileGrid>
      </Card>
    </div>
    <Modal open={rule != null} title={rule?.name ?? ''} onClose={() => setOpen(null)} size="sm" footer={<>
      <Button variant="secondary" onClick={() => setOpen(null)}>Cancel</Button>
      <Button variant={isOn ? 'danger' : 'primary'} onClick={turn}>{isOn ? 'Turn off' : 'Turn on'}</Button>
    </>}>
      <p>{rule?.line}</p>
      {rule?.key === 'reminders' && <div style={{ maxWidth: 'calc(5 * var(--space-8))' }}>
        <TextField label="Days before the due date" type="number" value={days} onChange={(event) => setDays(event.target.value)} />
      </div>}
    </Modal>
  </main>;
}

const Sample = (props: SampleProps) => <Toast><Rules {...props} /></Toast>;

function States() {
  const [rest, , blocked] = RULES;
  const none = () => undefined;
  return <main className="ui-app__main ui-app__main--wide">
    <h1>Tile states</h1>
    <div className="ui-app__body">
      <Card elevation="soft" title="Start with a rule">
        <TileGrid>
          <Tile glyph={rest.glyph} name={rest.name} line={rest.line} onOpen={none} />
          <Tile glyph={rest.glyph} name={rest.name} line={rest.line} on onOpen={none} />
          <Tile glyph={blocked.glyph} name={blocked.name} line={blocked.line} disabledReason={blocked.blocked} onOpen={none} />
          <Tile glyph={LONG.glyph} name={LONG.name} line={LONG.line} on onOpen={none} />
        </TileGrid>
      </Card>
    </div>
  </main>;
}

const meta = {
  title: 'Components/Tile',
  id: 'react-tile',
  component: Sample,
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

export const Group: Story = {};
export const On: Story = { args: { count: 4, startOn: ['reminders'] } };
export const Setup: Story = { args: { startOpen: 'reminders' } };
export const AllStates: Story = { render: () => <States /> };
export const Phone: Story = { args: { count: 4, startOn: ['reminders'] }, globals: at('phone') };
export const Tablet: Story = { args: { count: 4, startOn: ['reminders'] }, globals: at('tablet') };
export const Laptop: Story = { args: { count: 4, startOn: ['reminders'] }, globals: at('laptop') };
export const LargeScreen: Story = { args: { count: 4, startOn: ['reminders'] }, globals: at('large') };
