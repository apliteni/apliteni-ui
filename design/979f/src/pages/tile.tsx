import { mount, Page, StateSheet, shown, useHashState } from '../shared';
import { useState } from 'react';
import { Badge, Button, Icon, Modal, TextField, useToast } from '../../../../react/src';

const STATES = ['tiles', 'tile-setup', 'tile-on', 'four', 'states'] as const;
const LOOKS = { a: 'option boxes in a soft card', b: 'link cards under a title line', c: 'columns of one card' };
const FRAME = { a: 'ui-card ui-card--soft', b: 'ui-card ui-card--flat', c: 'ui-card ui-card--soft' }[VARIANT];
const TILE = { a: '', b: 'ui-card ui-card--soft ui-card--interactive', c: '' }[VARIANT];

type Rule = { key: string; glyph: string; name: string; line: string; blocked?: string };

const RULES: Rule[] = [
  { key: 'reminders', glyph: 'bell', name: 'Payment reminders', line: 'Email a client before an invoice is due.' },
  { key: 'recurring', glyph: 'refresh', name: 'Recurring invoices', line: 'Send the same invoice each month.' },
  { key: 'matching', glyph: 'receipt', name: 'Receipt matching', line: 'Match each bank line to its receipt.', blocked: 'Connect a bank account first.' },
  { key: 'archive', glyph: 'archive', name: 'Auto-archive', line: 'Archive a paid invoice after 30 days.' },
];
const LONG: Rule = { key: 'long', glyph: 'bell', name: 'Payment reminders for each client with an open invoice', line: 'Email a client before an invoice is due, and again on the due date if the invoice is still open.' };

function Tile({ rule, on, blocked, state, onOpen }: { rule: Rule; on?: boolean; blocked?: boolean; state?: string; onOpen?: (rule: Rule) => void }) {
  const mark = VARIANT === 'b'
    ? <span className="px-tile__on"><Icon name="circleCheck" />On</span>
    : <Badge variant="success">On</Badge>;
  return <button type="button" className={`px-tile px-tile--${VARIANT} ${TILE}${shown(state)}`} disabled={blocked} onClick={() => onOpen?.(rule)}>
    <span className="px-tile__glyph" aria-hidden="true"><Icon name={rule.glyph} /></span>
    <span className="px-tile__text">
      <span className="px-tile__name"><span className="lab">{rule.name}</span>{on && mark}</span>
      <span className="hint">{blocked ? rule.blocked : rule.line}</span>
    </span>
  </button>;
}

function TileGroup({ rules, startOn = [], startOpen }: { rules: Rule[]; startOn?: string[]; startOpen?: string }) {
  const push = useToast();
  const [on, setOn] = useState(startOn);
  const [open, setOpen] = useState<string | null>(startOpen ?? null);
  const [days, setDays] = useState('3');
  const rule = rules.find(({ key }) => key === open);
  const isOn = rule != null && on.includes(rule.key);
  const flip = () => {
    if (!rule) return;
    setOn(isOn ? on.filter(key => key !== rule.key) : [...on, rule.key]);
    setOpen(null);
    push({ tone: 'success', title: isOn ? `${rule.name} is off` : `${rule.name} is on` });
  };
  return <section className={`px-tiles px-tiles--${VARIANT} ${FRAME}`}>
    <h2 className={VARIANT === 'b' ? 'ui-card__section-title' : 'ui-card__title'}>Start with a rule</h2>
    <div className="px-tiles__grid">
      {rules.map(item => <Tile key={item.key} rule={item} on={on.includes(item.key)} blocked={item.blocked != null} onOpen={() => setOpen(item.key)} />)}
    </div>
    <Modal open={rule != null} title={rule?.name ?? ''} onClose={() => setOpen(null)} size="sm" footer={<>
      <Button variant="secondary" onClick={() => setOpen(null)}>Cancel</Button>
      <Button variant={isOn ? 'danger' : 'primary'} onClick={flip}>{isOn ? 'Turn off' : 'Turn on'}</Button>
    </>}>
      <p className="px-modal-line">{rule?.line}</p>
      {rule?.key === 'reminders' && <div className="px-third"><TextField label="Days before the due date" type="number" value={days} onChange={event => setDays(event.target.value)} /></div>}
    </Modal>
  </section>;
}

function App() {
  const { key, turn } = useHashState(STATES);
  if (key === 'states') return <StateSheet title={`Tile ${VARIANT.toUpperCase()}: ${LOOKS[VARIANT]}`} items={[
    { name: 'Rest', node: <Tile rule={RULES[0]} /> },
    { name: 'Hover', node: <Tile rule={RULES[0]} state="hover" /> },
    { name: 'Keyboard focus', node: <Tile rule={RULES[0]} state="focus" /> },
    { name: 'Pressed', node: <Tile rule={RULES[0]} state="pressed" /> },
    { name: 'On', node: <Tile rule={RULES[0]} on /> },
    { name: 'Disabled, with the reason', node: <Tile rule={RULES[2]} blocked /> },
    { name: 'Long text, On', node: <Tile rule={LONG} on /> },
  ]} />;
  const rules = key === 'four' ? RULES : RULES.slice(0, 3);
  return <Page title="Automation" wide>
    <TileGroup key={turn} rules={rules} startOn={key === 'tile-on' || key === 'four' ? ['reminders'] : []} startOpen={key === 'tile-setup' ? 'reminders' : undefined} />
  </Page>;
}

mount(App);
