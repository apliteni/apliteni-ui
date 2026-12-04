import { useEffect, useId, useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../../react/src/primitives/Button';
import { Card } from '../../react/src/primitives/Card';
import { Checkbox } from '../../react/src/Checkbox';
import { TextField, SelectField } from '../../react/src/Field';
import { Tabs } from '../../react/src/Tabs';
import './focus-variants.css';

// #860, owner round only: one control set, drawn under each candidate focus style. This
// board is not for merge. The capture script marks each control of the first set as
// focus-visible, so one frame shows the ring on every control.
const meta: Meta = { id: 'design-860-focus-variants', title: 'Design 860/Focus variants', parameters: { layout: 'fullscreen' } };
export default meta;

const INVOICES = [
  { number: 'INV-2041', customer: 'Harbour Books', due: '12 Dec 2026', amount: '1,240.00' },
  { number: 'INV-2042', customer: 'Northfield Dental', due: '15 Dec 2026', amount: '386.50' },
  { number: 'INV-2043', customer: 'Lumen Bikes', due: '19 Dec 2026', amount: '2,915.00' },
];

function Sections({ label }: { label: string }) {
  const [value, onChange] = useState('invoices');
  return <Tabs label={label} value={value} onChange={onChange} items={[
    { value: 'invoices', label: 'Invoices', panel: <InvoiceTable /> },
    { value: 'payouts', label: 'Payouts', panel: <p>Payouts</p> },
    { value: 'rules', label: 'Rules', panel: <p>Rules</p> },
  ]} />;
}

function InvoiceTable() {
  return <table className="ui-table ui-table--hover">
    <caption className="ui-sr">Open invoices</caption>
    <thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col">Due</th><th scope="col" className="ui-table__num">Amount, EUR</th></tr></thead>
    <tbody>{INVOICES.map((row) => <tr key={row.number} tabIndex={0}>
      <td>{row.number}</td><td>{row.customer}</td><td>{row.due}</td><td className="ui-table__num">{row.amount}</td>
    </tr>)}</tbody>
  </table>;
}

// The frame names its mode, because the owner compares the frames side by side.
const modeName = (theme: unknown) => {
  const forced = globalThis.matchMedia?.('(forced-colors: active)').matches;
  if (forced) return theme === 'light' ? 'forced colours with a light palette' : 'forced colours with a dark palette';
  return theme === 'light' ? 'light mode' : 'dark mode';
};

function Board({ variant, name, theme }: { variant?: string; name: string; theme: unknown }) {
  useEffect(() => {
    const root = document.documentElement;
    if (variant) root.dataset.focusVariant = variant;
    return () => { delete root.dataset.focusVariant; };
  }, [variant]);
  return <main style={{ display: 'grid', gap: 'var(--space-5)', padding: 'var(--space-6) var(--space-8)', maxWidth: 'var(--container)', marginInline: 'auto' }}>
    <h1 style={{ margin: 0 }}>{name} in {modeName(theme)}</h1>
    <ControlSet state="Keyboard focus" />
    <ControlSet state="At rest" />
  </main>;
}

// The same controls twice: the capture marks the first set, and the second set stays at rest.
function ControlSet({ state }: { state: string }) {
  const id = useId();
  return <section aria-labelledby={id} style={{ display: 'grid', gap: 'var(--space-3)' }}>
    <h2 id={id} style={{ margin: 0 }}>{state}</h2>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, var(--panel-md)) minmax(0, 1fr)', gap: 'var(--space-8)', alignItems: 'start' }}>
      <Card>
        <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <Row>
            <div style={{ flex: 1 }}><TextField label="Customer" defaultValue="Harbour Books" /></div>
            <SelectField label="Currency"><option>EUR</option><option>USD</option></SelectField>
          </Row>
          <Checkbox label="Send a copy to me" />
          <Row>
            <Button variant="primary">Create</Button>
            <Button>Cancel</Button>
          </Row>
        </div>
      </Card>
      <Sections label={`Billing sections, ${state.toLowerCase()}`} />
    </div>
  </section>;
}

const Row = ({ children }: { children: ReactNode }) => <div style={{ display: 'flex', gap: 'var(--space-3)' }}>{children}</div>;

const board = (variant: string | undefined, name: string): StoryObj => ({
  render: (_args, context) => <Board variant={variant} name={name} theme={context.globals.theme} />,
});

export const Current = board(undefined, 'Current ring');
export const InkRing = board('ink-ring', 'Ink ring');
export const AccentEdge = board('accent-edge', 'Accent edge');
export const InkEdge = board('ink-edge', 'Ink edge');
