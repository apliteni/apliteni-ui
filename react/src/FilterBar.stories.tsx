import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { Card } from './primitives/Card';
import { FilterBar, type AddFilter, type Filter } from './FilterBar';
import { Dropdown, type DropdownEntry, type DropdownProps } from './Dropdown';
import { SearchField } from './SearchField';
import { Button } from './primitives/Button';
import { Checkbox } from './Checkbox';

const filters: Filter[] = [
  { id: 'region', label: 'Region', value: 'All', items: [{ label: 'All', value: 'All' }, { label: 'Europe', value: 'Europe' }] },
  { id: 'status', label: 'Status', value: 'Active', items: [{ label: 'All', value: 'All' }, { label: 'Active', value: 'Active' }] },
];
// What the bar can still be given, with the twelve months that earn the menu a field.
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const catalogue: AddFilter[] = [
  { id: 'month', label: 'Month', items: months.map(label => ({ label, value: label })) },
  { id: 'unit', label: 'Unit', items: [{ label: 'EUR', value: 'EUR' }, { label: 'USD', value: 'USD' }] },
];
const meta: Meta<typeof FilterBar> = { id: 'react-filterbar', title: 'Components/FilterBar', component: FilterBar,
  args: { filters, onClear: () => {}, onChange: () => {} } };
export default meta;
type Story = StoryObj<typeof FilterBar>;
// A bar the app controls: a pick and Clear all change the app's own filters.
export const Controlled: Story = { render: function Example(args) {
  const [items, setItems] = useState(args.filters);
  return <FilterBar {...args} filters={items}
    onClear={() => setItems([])} onChange={(id, value) => setItems(items.map(f => f.id === id && !f.multiple ? { ...f, value: value ?? '' } : f))} />;
} };
// A chip with nothing chosen shows the field it filters; a chosen one shows the value.
export const Unset: Story = { args: { filters: [{ id: 'listing', label: 'Listing', items: [{ label: 'Any listing', value: '' }, { label: 'Primary', value: 'Primary' }] }, ...filters] } };
export const Adding: Story = { args: { add: catalogue }, render: function Example(args) {
  const [items, setItems] = useState(args.filters);
  return <FilterBar {...args} filters={items}
    onClear={() => setItems([])} onChange={(id, value) => setItems(items.map(f => f.id === id && !f.multiple ? { ...f, value: value ?? '' } : f))}
    onAdd={(id, value) => {
      const entry = catalogue.find(f => f.id === id);
      if (entry) setItems(current => [...current, { ...entry, value: value ?? '' }]);
    }} />;
} };
export const Busy: Story = { args: { busy: true } };
// A bar that reloads its rows after each change, as an app does: the bar is off during the
// load. Each chip keeps the width of its longest value, so the card under the bar does not
// move. #885
// The office member's first value spells its label "Lisbon" differently from the value the
// chip prints, "Lisbon, head office", so the walk sees a chip whose longest line is a value
// and not a label. Each first row has an empty value, so a pick of it clears that chip.
// why: docs/components/bars.md#filter-bar
const MEMBERS = [
  { id: 'office', label: 'Office', any: 'Any office', values: [{ label: 'Lisbon', value: 'Lisbon, head office' }, 'Porto', 'Remote'] },
  { id: 'team', label: 'Team', any: 'Any team', values: ['Individual CEO', 'Company overhead', 'Orbit Notes'] },
  { id: 'status', label: 'Status', any: 'Any status', values: ['Active', 'Invited'] },
];
export const Reloading: Story = { render: function Example() {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const load = (next: Record<string, string>) => { setChosen(next); setBusy(true); };
  useEffect(() => {
    if (!busy) return undefined;
    const done = setTimeout(() => setBusy(false), 600);
    return () => clearTimeout(done);
  }, [busy]);
  const shown = Object.values(chosen).filter(Boolean).length;
  return <div className="ui-stack">
    <div className="ui-toolbar">
      <FilterBar label="Member filters" busy={busy} onClear={() => load({})}
        onChange={(id, value) => load({ ...chosen, [id]: value ?? '' })}
        filters={MEMBERS.map(f => ({ id: f.id, label: f.label, value: chosen[f.id] ?? '',
          items: [{ label: f.any, value: '' }, ...f.values.map(v => typeof v === 'string' ? { label: v, value: v } : v)] }))} />
    </div>
    <Card title="Members">{shown ? `${shown} of 3 filters in use` : 'All members'}</Card>
  </div>;
} };
// A row of five chips whose longest values have 14 to 30 characters, beside a 320px search
// and a 192px control. Each chip keeps the room of its longest value up to its cap, so a pick
// does not move the row. Month and Category set a cap of their own with `maxWidth`, and the
// other three keep the 128px default. A longer value ends with an ellipsis, and the hover title,
// the name and the menu keep it whole. The
// values are fabricated. rev_99e68cf9f521/d64, #915
// why: docs/components/bars.md#filter-bar
const LEDGER = [
  { id: 'month', label: 'Month', maxWidth: 144, values: ['May 2026', 'June 2026', 'September 2026'] },
  { id: 'unit', label: 'Unit', values: ['Studio', 'Research', 'International operations'] },
  { id: 'category', label: 'Category', maxWidth: 160, values: ['Software', 'Travel', 'Office supplies', 'Equipment repairs', 'Staff training',
    'Customer research', 'Building maintenance', 'Shipping services', 'Insurance', 'Translation services',
    'Conference registration', 'Professional advisory services'] },
  { id: 'amount', label: 'Amount', values: ['Under EUR 100', 'EUR 100 to 999', 'EUR 10,000 and above'] },
  { id: 'source', label: 'Source', values: ['Manual entry', 'Card payment', 'Imported bank statement'] },
];
export const LongOptions: Story = { render: function Example() {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState(false);
  return <div className="ui-toolbar">
    <SearchField size="sm" ariaLabel="Search transactions" placeholder="Description" width="320px" />
    <FilterBar size="sm" label="Transaction filters" onClear={() => setChosen({})}
      onChange={(id, value) => setChosen({ ...chosen, [id]: value ?? '' })}
      filters={LEDGER.map(f => ({ id: f.id, label: f.label, maxWidth: f.maxWidth, value: chosen[f.id] ?? '',
        items: [{ label: `Any ${f.label.toLowerCase()}`, value: '' }, ...f.values.map(value => ({ label: value, value }))] }))} />
    <div style={{ display: 'grid', width: 192, flex: 'none' }}>
      <Button size="sm" variant="secondary" aria-pressed={missing} onClick={() => setMissing(!missing)}>Missing unit or category</Button>
    </div>
  </div>;
} };
export const Multiple: Story = { render: function Example() {
  const [missing, setMissing] = useState<string[]>(['Missing unit']);
  const [unit, setUnit] = useState('');
  return <FilterBar label="Transaction filters" onClear={() => { setMissing([]); setUnit(''); }}
    onChange={(_, value) => setUnit(value ?? '')}
    filters={[
      { id: 'missing', label: 'Missing', multiple: true, value: missing, maxWidth: 168, onChangeValues: setMissing,
        items: ['Missing unit', 'Missing category', 'Missing receipt'].map(value => ({ label: value, value })) },
      { id: 'unit', label: 'Unit', value: unit, items: [{ label: 'Any unit', value: '' }, { label: 'Studio', value: 'Studio' }, { label: 'Research', value: 'Research' }] },
    ]} />;
} };
export const Disabled: Story = { args: { disabled: true } };
export const Empty: Story = { args: { filters: [] }, render: args => <div className="ui-app__body"><FilterBar {...args} /><p>No filters available.</p></div> };

export const More: Story = { args: { filters: [], size: 'sm' }, render: function Example(args) {
  const [reserve, setReserve] = useState(false);
  const [pending, setPending] = useState(false);
  return <FilterBar {...args} onClear={() => { setReserve(false); setPending(false); }} more={[
    { id: 'account', label: 'Account', icon: 'bank', count: Number(reserve),
      panel: <Checkbox label="Reserve" checked={reserve} onChange={event => setReserve(event.currentTarget.checked)} /> },
    { id: 'status', label: 'Status', icon: 'circleCheck', count: Number(pending),
      panel: <Checkbox label="Pending" checked={pending} onChange={event => setPending(event.currentTarget.checked)} /> },
  ]} />;
} };

const SECTORS: DropdownEntry[] = [
  { label: 'All', value: 'All', selected: true },
  { label: 'Technology', value: 'tech' },
  { label: 'Consumer Discretionary', value: 'cons' },
];
/* And a chosen row named in full, which is longer than the menu that holds it.
   Flex lays a row's label out at its own length before anything wraps, so
   whatever the mark is allowed to give up it is given up here: this is the one
   shape in which a painted tick can be clipped, and the rows above are all short
   enough that a clip would never show on them. The chip still prints a short
   value — `MSCI` is the row's own value — which keeps the 48px-trigger geometry
   the rest of this bar measures. #550 */
const MARKED: DropdownEntry[] = [
  { label: 'All', value: 'All' },
  { label: 'MSCI World consumer discretionary investments', value: 'MSCI', selected: true },
];

const Chip = ({ id, name, ...rest }: { id: string; name: string } & Partial<DropdownProps>) => (
  <fieldset className="ui-filter-bar__chip" data-filter-id={id}>
    <legend className="ui-filter-bar__legend">{name}</legend>
    <Dropdown variant="select" ariaLabel={name} value="All" items={SECTORS} {...rest} />
  </fieldset>
);

/* Two compositions <FilterBar> does not pass through, written as markup the way
   the row itself is: a chip whose menu is pinned at its inline end, and a
   searchable one. This is the React half's subject in
   `scripts/evidence/filter-bar-fit.mjs`, which sweeps stories rather than naming
   them — without it the browser gate measured both options in vanilla only, and
   the shut-panel residue of #467 came back in React alone. The end-aligned chip
   goes first because an end-anchored panel grows backwards, so a chip at the
   row's start has the least room behind it.
   why: docs/components/bars.md#filter-bar */
export const Composed: Story = { render: () => (
  <fieldset className="ui-filter-bar" data-filter-bar="">
    <legend className="ui-filter-bar__legend">Composed filters</legend>
    <Chip id="ending" name="Aligned" align="end" />
    <Chip id="plain" name="Sector" />
    <Chip id="searchable" name="Lookup" search />
    <Chip id="marked" name="Holdings" value="MSCI" items={MARKED} />
  </fieldset>
) };
