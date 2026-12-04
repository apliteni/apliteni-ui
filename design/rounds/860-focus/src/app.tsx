import { useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Badge, Button, Callout, Card, Checkbox, CheckList, DataTable, Dropdown, Field, Segmented, SelectField, Tabs, TextField,
  type Column,
} from '../../../../react/dist/index.js';

// Issue 860, owner round only. One page of real kit controls, drawn under each focus style.
// The styles are token changes in styles.css. This file holds no paint.

type Style = 'ring' | 'edge' | 'keep';
type Theme = 'light' | 'dark' | 'contrast';
type Measured = Record<Style, Record<'light' | 'dark', Record<string, number>>>;

const STYLES: { value: Style; label: string }[] = [
  { value: 'ring', label: 'Ink ring' },
  { value: 'edge', label: 'Ink edge' },
  { value: 'keep', label: 'Purple ring' },
];
const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'contrast', label: 'High contrast' },
];
// The grounds that measure.mjs reads, in the order of the table.
const GROUNDS: [key: string, label: string][] = [
  ['page', 'Page'],
  ['card', 'Card'],
  ['row', 'Table row'],
  ['rowHover', 'Table row under the pointer'],
  ['selected', 'Selected entry'],
  ['menuSelected', 'Selected entry in a menu'],
  ['primary', 'Fill of the main button'],
];
const FLOOR = 3;

// The build writes the measured numbers into the page. Before the first measurement there are none.
const MEASURED = (globalThis as { FOCUS_CONTRAST?: Measured }).FOCUS_CONTRAST;

const root = document.documentElement;
const styleFromHash = (): Style | undefined => STYLES.find((s) => `#${s.value}` === location.hash)?.value;
const baseTheme = (): 'light' | 'dark' => (root.dataset.theme === 'light' ? 'light' : 'dark');
const systemContrast = () => globalThis.matchMedia?.('(forced-colors: active)').matches ?? false;

type Invoice = { name: string; customer: string; due: string; amount: string };
const CUSTOMERS = ['Harbour Books', 'Northfield Dental', 'Lumen Bikes', 'Pine Street Bakery', 'Quarry Lane Studio', 'Redwater Print'];
const invoices = (first: number, count: number): Invoice[] => Array.from({ length: count }, (_, i) => ({
  name: `INV-${first + i}`,
  customer: CUSTOMERS[(first + i) % CUSTOMERS.length],
  due: `${String(((i * 3) % 27) + 2).padStart(2, '0')} Dec 2026`,
  amount: (((first + i) * 137) % 2900 + 120).toLocaleString('en-GB', { minimumFractionDigits: 2 }),
}));

const COLUMNS: Column<Invoice>[] = [
  { key: 'name', label: 'Invoice', cell: 'code' },
  { key: 'customer', label: 'Customer', cell: 'title' },
  { key: 'due', label: 'Due' },
  { key: 'amount', label: 'Amount, EUR', num: true },
  { key: 'name', label: <span className="ui-sr">Action</span>, cell: 'act', render: (row) => <Button variant="link" size="sm" aria-label={`Open ${row.name}`}>Open</Button> },
];

function InvoiceTable({ rows, caption }: { rows: Invoice[]; caption: string }) {
  return <DataTable caption={caption} scrollLabel={caption} selectable={false} pinnedIdentity columns={COLUMNS} rows={rows}
    pageSize={4} pageSizes={null} pagerLabel={`${caption}, pages`} pagerTotalLabel={['invoice', 'invoices']} />;
}

const TERMS = [
  { value: '14', label: '14 days' },
  { value: '30', label: '30 days' },
  { value: '60', label: '60 days' },
];

function InvoiceForm() {
  const [terms, setTerms] = useState('30');
  const [send, setSend] = useState('email');
  const [amounts, setAmounts] = useState('net');
  return <Card title="New invoice">
    <form className="proto-form" onSubmit={(event) => event.preventDefault()}>
      <div className="proto-form__half"><TextField label="Customer" defaultValue="Harbour Books" /></div>
      <div className="proto-form__row">
        <div className="proto-form__third">
          <SelectField label="Currency" defaultValue="EUR"><option>EUR</option><option>USD</option><option>GBP</option></SelectField>
        </div>
        <div className="proto-form__third">
          <Field label="Payment terms">
            {(control) => <Dropdown {...control} variant="select" items={TERMS} selectedValue={terms}
              value={TERMS.find((t) => t.value === terms)?.label} onSelect={(value) => setTerms(String(value))} />}
          </Field>
        </div>
      </div>
      <CheckList legend="Send by">
        <Checkbox type="radio" name="send" label="Email" checked={send === 'email'} onChange={() => setSend('email')} />
        <Checkbox type="radio" name="send" label="Post" checked={send === 'post'} onChange={() => setSend('post')} />
      </CheckList>
      <Checkbox label="Send a copy to me" defaultChecked />
      <Segmented label="Amounts" value={amounts} onChange={setAmounts}
        options={[{ value: 'net', label: 'Without tax' }, { value: 'gross', label: 'With tax' }]} />
      <div className="proto-form__actions">
        <Button variant="primary" type="submit">Create</Button>
        <Button variant="soft">Save draft</Button>
        <Button variant="ghost">Cancel</Button>
      </div>
      <p>The customer pays by bank transfer. <a href="#terms" onClick={(event) => event.preventDefault()}>Read the payment rules</a></p>
    </form>
  </Card>;
}

function InvoiceLists() {
  const [tab, setTab] = useState('open');
  return <Tabs label="Invoice lists" value={tab} onChange={setTab} items={[
    { value: 'open', label: 'Open', panel: <InvoiceTable caption="Open invoices" rows={invoices(2041, 12)} /> },
    { value: 'paid', label: 'Paid', panel: <InvoiceTable caption="Paid invoices" rows={invoices(1987, 6)} /> },
    { value: 'drafts', label: 'Drafts', panel: <InvoiceTable caption="Draft invoices" rows={invoices(2060, 2)} /> },
  ]} />;
}

function ContrastTable({ style }: { style: Style }) {
  if (!MEASURED) return null;
  const name = STYLES.find((s) => s.value === style)?.label;
  const cell = (value: number | undefined) => {
    if (value == null) return '';
    return <>{value.toFixed(2)}:1{value < FLOOR && <> <Badge variant="danger">Under {FLOOR}:1</Badge></>}</>;
  };
  const rows = GROUNDS.filter(([key]) => MEASURED[style].light[key] != null)
    .map(([key, label]) => ({ name: label, light: MEASURED[style].light[key], dark: MEASURED[style].dark[key] }));
  const caption = `Contrast of the ${name} band`;
  return <Card title={`${caption}, against a floor of ${FLOOR}:1`}>
    <DataTable caption={caption} scrollLabel={caption} selectable={false} pager={false} hover={false} pinnedIdentity rows={rows} columns={[
      { key: 'name', label: 'Ground behind the band', rowHeader: true },
      { key: 'light', label: 'Light', num: true, render: (row) => cell(row.light) },
      { key: 'dark', label: 'Dark', num: true, render: (row) => cell(row.dark) },
    ]} />
  </Card>;
}

// A click on a switch must not take the focus from the control that the owner compares.
const keepFocus = (event: MouseEvent) => event.preventDefault();

function Switches({ style, theme, onStyle, onTheme }: { style: Style; theme: Theme; onStyle: (s: Style) => void; onTheme: (t: Theme) => void }) {
  return <header className="proto-bar">
    <div className="proto-bar__row" onMouseDown={keepFocus}>
      <Segmented label="Focus style" size="sm" value={style} onChange={(value) => onStyle(value as Style)} options={STYLES} />
      <Segmented label="Theme" size="sm" value={theme} onChange={(value) => onTheme(value as Theme)} options={THEMES} />
      <p className="proto-bar__hint">Press Tab to move the focus. A click on a switch keeps the focus in place.</p>
    </div>
  </header>;
}

function App() {
  const [style, setStyle] = useState<Style>(() => styleFromHash() ?? 'ring');
  const [base, setBase] = useState(baseTheme);
  const [contrast, setContrast] = useState(false);
  const [system, setSystem] = useState(systemContrast);

  // Amberstone sets the state in the hash and the theme on the root element.
  useEffect(() => {
    const onHash = () => { const next = styleFromHash(); if (next) setStyle(next); };
    addEventListener('hashchange', onHash);
    const watch = new MutationObserver(() => setBase(baseTheme()));
    watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    const forced = globalThis.matchMedia?.('(forced-colors: active)');
    const onForced = () => setSystem(systemContrast());
    forced?.addEventListener('change', onForced);
    return () => { removeEventListener('hashchange', onHash); watch.disconnect(); forced?.removeEventListener('change', onForced); };
  }, []);

  useEffect(() => { root.dataset.focus = style; }, [style]);
  useEffect(() => {
    if (contrast && !system) root.dataset.contrast = 'copy';
    else delete root.dataset.contrast;
  }, [contrast, system]);

  const onTheme = (next: Theme) => {
    setContrast(next === 'contrast');
    if (next !== 'contrast') root.dataset.theme = next;
  };
  const onStyle = (next: Style) => {
    setStyle(next);
    try { history.replaceState(null, '', `#${next}`); } catch { /* a sandboxed frame can refuse it */ }
  };

  const theme: Theme = contrast || system ? 'contrast' : base;
  const note = system
    ? <Callout variant="info">Your system is in its high-contrast mode, so this page shows the real result. The system picks the colour of the band, and a style changes only its width and its gap.</Callout>
    : contrast && <Callout variant="info">This view copies the high-contrast palette of Chromium, {base === 'light' ? 'black on white' : 'white on black'}. A page cannot turn on the system mode, so a detail can differ from your system. In the real mode the system picks the colour of the band, and a style changes only its width and its gap.</Callout>;

  return <>
    <Switches style={style} theme={theme} onStyle={onStyle} onTheme={onTheme} />
    <main className="ui-app__main">
      <h1>Invoices</h1>
      <div className="ui-app__body">
        {note}
        <InvoiceForm />
        <InvoiceLists />
        <ContrastTable style={style} />
      </div>
    </main>
  </>;
}

createRoot(document.getElementById('app')!).render(<App />);
