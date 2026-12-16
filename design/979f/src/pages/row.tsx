import { mount, Page, StateSheet, shown, useHashState } from '../shared';
import type { MouseEvent } from 'react';
import { Badge, Button, Icon, TextField, useToast } from '../../../../react/src';

const STATES = ['rows', 'single', 'states'] as const;
const LOOKS = { a: 'link cards', b: 'open rows in a flat group', c: 'option boxes' };
const ROW = { a: 'ui-card ui-card--soft ui-card--interactive', b: 'ui-card__row ui-card__row--open', c: '' }[VARIANT];

type Row = { key: string; glyph: string; title: string; line?: string; badge?: string; blocked?: string };

const ROWS: Row[] = [
  { key: 'bank', glyph: 'bank', title: 'Bank transfer', line: 'Arrives in 1 to 2 working days.', badge: 'Lowest fee' },
  { key: 'card', glyph: 'card', title: 'Card', line: 'Arrives in minutes. The fee is 1.5%.' },
  { key: 'wallet', glyph: 'wallet', title: 'Wallet' },
  { key: 'swift', glyph: 'globe', title: 'International transfer', blocked: 'Verify your company to use this method.' },
];
const CONNECT: Row = { key: 'connect', glyph: 'plug', title: 'Connect your bank', line: 'Sign in to your bank, and the details come in.' };
const LONG: Row = { key: 'long', glyph: 'bank', title: 'Bank transfer to an account in a different country and currency', line: 'Arrives in 3 to 5 working days. The day depends on the currency and on the bank of the person who gets the money.', badge: 'Lowest fee' };

function RowCard({ row, state, onOpen }: { row: Row; state?: string; onOpen?: (row: Row) => void }) {
  const inner = <>
    <span className={VARIANT === 'c' ? 'ui-card__icon' : 'px-row__wash'} aria-hidden="true"><Icon name={row.glyph} /></span>
    <span className="px-row__text">
      <span className="px-row__title"><span className="lab">{row.title}</span>{row.badge && <Badge variant="success">{row.badge}</Badge>}</span>
      {(row.blocked ?? row.line) && <span className="hint">{row.blocked ?? row.line}</span>}
    </span>
    {!row.blocked && <span className="ui-card__glyph" aria-hidden="true"><Icon name="chevronRight" /></span>}
  </>;
  const classes = `px-row px-row--${VARIANT} ${ROW}${shown(state)}`;
  if (row.blocked) return <div className={`${classes.replace(' ui-card--interactive', '')} is-blocked`}>{inner}</div>;
  const open = (event: MouseEvent) => { event.preventDefault(); onOpen?.(row); };
  return <a className={classes} href={`#${row.key}`} onClick={open}>{inner}</a>;
}

function Rows({ rows, label }: { rows: Row[]; label: string }) {
  const push = useToast();
  const open = (row: Row) => push({ tone: 'info', title: 'The sample stops here', text: `In the product, this row opens ${row.title}.` });
  return <nav className={`px-rows px-rows--${VARIANT}`} aria-label={label}>
    {rows.map(row => <RowCard key={row.key} row={row} onOpen={open} />)}
  </nav>;
}

function Single() {
  const form = <form className="px-form" onSubmit={event => event.preventDefault()}>
    <div className="px-half"><TextField label="Account holder" defaultValue="Northwind Trading" /></div>
    <div className="px-half"><TextField label="IBAN" defaultValue="" placeholder="ES00 0000 0000 0000 0000 0000" /></div>
    <div><Button variant="primary" type="submit">Save</Button></div>
  </form>;
  return <div className="px-single"><div className="ui-card ui-card--flat">{form}</div><Rows rows={[CONNECT]} label="Other ways" /></div>;
}

function App() {
  const { key, turn } = useHashState(STATES);
  if (key === 'states') return <StateSheet title={`RowCard ${VARIANT.toUpperCase()}: ${LOOKS[VARIANT]}`} wide items={[
    { name: 'Rest', node: <RowCard row={ROWS[0]} /> },
    { name: 'Hover', node: <RowCard row={ROWS[0]} state="hover" /> },
    { name: 'Keyboard focus', node: <RowCard row={ROWS[0]} state="focus" /> },
    { name: 'Pressed', node: <RowCard row={ROWS[0]} state="pressed" /> },
    { name: 'Not available, with the reason', node: <RowCard row={ROWS[3]} /> },
    { name: 'One line', node: <RowCard row={ROWS[2]} /> },
    { name: 'Long text', node: <RowCard row={LONG} /> },
  ]} />;
  if (key === 'single') return <Page title="Add a bank account"><Single key={turn} /></Page>;
  return <Page title="Add a payout method"><Rows key={turn} rows={ROWS} label="Payout methods" /></Page>;
}

mount(App);
