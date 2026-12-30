import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { SearchField } from './SearchField';
import { FilterBar } from './FilterBar';
import { Segmented } from './Segmented';
import { Dropdown } from './Dropdown';
import { Button } from './primitives/Button';
import { DataTable, type Column } from './DataTable';
import { NumericValue } from './TableValues';
import { Badge } from './primitives/Badge';
import { Card } from './primitives/Card';

// On the card, as the vanilla Inputs gallery has been since #556: a search field
// paints --surface, so on the page ground it has only its edge left to be seen by.
// This is the meta's render, which is what the three args-only stories below get —
// the card is the story rather than a decorator, and react/src/field-ground.test.tsx
// measures it there.
//
// The title is load-bearing, not decoration. A field carries no text of its own — its
// name is an aria-label and its placeholder is not content — so without it these three
// stories render no text-owning element at all, and react/src/contrast.test.tsx reaches
// them and has nothing to judge. The name is the vanilla gallery's for the same control.
const meta: Meta<typeof SearchField> = {
  id: 'react-searchfield',
  title: 'Components/SearchField', component: SearchField,
  args: { ariaLabel: 'Search invoices', placeholder: 'Vendor or number' },
  render: (args) => <div style={{ maxWidth: 'calc(var(--panel-md) + var(--space-6) * 2)' }}><Card title="Search input"><SearchField {...args} /></Card></div>,
};
export default meta;
type Story = StoryObj<typeof SearchField>;

export const Playground: Story = {};
export const WithValue: Story = { args: { defaultValue: 'Northwind' } };
export const Disabled: Story = { args: { defaultValue: 'Northwind', disabled: true } };
export const WithValueSmall: Story = { name: 'With value, small', args: { defaultValue: 'Northwind', size: 'sm' } };

// ---- the toolbar ----------------------------------------------------------

// `name` because DataTable keys its rows by that field.
type Invoice = { name: string; number: string; status: 'Verified' | 'Pending'; days: number; total: string };
const INVOICES: Invoice[] = [
  { name: 'Northwind Supply', number: 'INV-2041', status: 'Verified', days: 4, total: '1,280.00' },
  { name: 'Harbour Logistics', number: 'INV-2038', status: 'Pending', days: 11, total: '460.50' },
  { name: 'Lumen Studio', number: 'INV-2029', status: 'Verified', days: 26, total: '3,900.00' },
  { name: 'Breve Coffee', number: 'INV-1994', status: 'Pending', days: 63, total: '118.40' },
  { name: 'Atlas Print', number: 'INV-1962', status: 'Verified', days: 142, total: '745.00' },
];
const columns: Column<Invoice>[] = [
  { key: 'name', label: 'Vendor', sortable: true },
  { key: 'number', label: 'Number' },
  { key: 'status', label: 'Status', render: (r) => <Badge variant={r.status === 'Verified' ? 'live' : 'warn'}>{r.status}</Badge> },
  { key: 'total', label: 'Total', num: true, render: (r) => <NumericValue value={r.total} unit="EUR" /> },
];

// A filter chip carries its value and nothing else: a "Status:" prefix repeats
// the column it filters. So every value has to read on its own — "Any status",
// not "Any". The chips start unset, so the table opens on every invoice.
const STATUS = { id: 'status', label: 'Status', items: [{ label: 'Any status', value: '' }, { label: 'Verified', value: 'Verified' }, { label: 'Pending', value: 'Pending' }] };
const VIEWS = [{ label: 'Table', value: 'table' }, { label: 'Board', value: 'board' }];
const PERIOD = { id: 'period', label: 'Period', items: [{ label: 'Any time', value: '' }, { label: 'Last 30 days', value: '30' }, { label: 'Last 90 days', value: '90' }, { label: 'This year', value: '365' }] };

export const Toolbar: StoryObj = {
  name: 'Toolbar: search, filters, views',
  render: function Render() {
    const [query, setQuery] = useState('');
    const [chosen, setChosen] = useState<Record<string, string>>({});
    const [view, setView] = useState('table');

    const term = query.trim().toLowerCase();
    const rows = INVOICES.filter((row) =>
      (!chosen.status || row.status === chosen.status)
      && (!chosen.period || row.days <= Number(chosen.period))
      && (term === '' || `${row.name} ${row.number}`.toLowerCase().includes(term)));
    const set = (id: string, value?: string) => setChosen((previous) => ({ ...previous, [id]: value ?? '' }));

    // .ui-app__body is the kit's own column: the page gap, and min-width:0 on
    // each child, which is what lets the table scroll inside its column on a phone.
    // The toolbar is a filter bar, so it stands on the page above the table card,
    // with no card of its own. The toolbar stays the input group's direct parent,
    // because `.ui-toolbar > .ui-input-group` sizes it.
    // react/src/field-ground.test.tsx holds the numbers.
    return <div className="ui-app__body">
      <div className="ui-toolbar">
        <SearchField ariaLabel="Search invoices" placeholder="Vendor or number"
          value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
        <FilterBar label="Invoice filters" onChange={set} onClear={() => setChosen({})}
          filters={[STATUS, PERIOD].map((filter) => ({ ...filter, value: chosen[filter.id] ?? '' }))} />
        {/* Tiles stand only alone on their row, so the view beside a search is a quiet dropdown. #987 */}
        <Dropdown variant="select" ghost ariaLabel="View" value={VIEWS.find((item) => item.value === view)!.label}
          selectedValue={view} items={VIEWS} onSelect={(value) => setView(String(value))} />
      </div>
      {view === 'table'
        ? <Card><DataTable columns={columns} rows={rows} pager={false} selectable={false} stickyHeader
          scrollLabel="Invoices" /></Card>
        : <div style={{ display: 'grid', gap: 'var(--space-5)', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
          {rows.map((row) => <Card key={row.number} title={row.name} sub={row.number}>
            <div className="ui-card__row">
              <NumericValue value={row.total} unit="EUR" />
              <Badge variant={row.status === 'Verified' ? 'live' : 'warn'}>{row.status}</Badge>
            </div>
          </Card>)}
        </div>}
    </div>;
  },
};

const PAYMENTS = INVOICES.map((row, i) => ({ ...row, status: ['Paid', 'Awaiting second approval', 'Overdue'][i % 3] }));
const PAYMENT_TONE: Record<string, string> = { Paid: 'success', 'Awaiting second approval': 'warn', Overdue: 'danger' };
const PAYMENT_COLUMNS: Column<(typeof PAYMENTS)[number]>[] = [
  { key: 'name', label: 'Vendor', rowHeader: true },
  { key: 'number', label: 'Number' },
  { key: 'status', label: 'Status', render: (row) => <Badge variant={PAYMENT_TONE[row.status]}>{row.status}</Badge> },
  { key: 'total', label: 'Total', num: true, render: (row) => <NumericValue value={row.total} unit="EUR" /> },
];
export const SearchAndOneFilter: StoryObj = {
  name: 'Toolbar: search and one filter',
  render: function Render() {
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState('');
    const term = query.trim().toLowerCase();
    const rows = PAYMENTS.filter((row) => (!status || row.status === status) && `${row.name} ${row.number}`.toLowerCase().includes(term));

    return <div className="ui-app__body">
      <div className="ui-toolbar">
        <SearchField size="sm" ariaLabel="Search invoices" placeholder="Vendor or number" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
        <Dropdown size="sm" variant="select" align="end" ariaLabel="Status" value={status || 'All statuses'} selectedValue={status} onSelect={(value) => setStatus(String(value))}
          items={[{ label: 'All statuses', value: '' }, ...Object.keys(PAYMENT_TONE).map((value) => ({ label: value, value }))]} />
      </div>
      <Card><DataTable columns={PAYMENT_COLUMNS} rows={rows} density="dense" pager={false} selectable={false} stickyHeader scrollLabel="Invoices" /></Card>
    </div>;
  },
};

// The small size: a toolbar above a dense table. Each control takes size="sm", so with a
// mouse the field, the trigger, the chips, Clear all, the small switch and the small button
// all stand at 32px, and on a touch screen at 44px. No control takes its height from the
// row. #822, #903, #938
const CURRENCIES = [{ label: 'Any currency', value: '' }, { label: 'EUR', value: 'EUR' }, { label: 'USD', value: 'USD' }];
export const SmallToolbar: StoryObj = {
  name: 'Toolbar at the small size',
  render: function Render() {
    const [query, setQuery] = useState('');
    const [currency, setCurrency] = useState('');
    const [chosen, setChosen] = useState<Record<string, string>>({ status: 'Pending' });
    const [view, setView] = useState('table');

    const term = query.trim().toLowerCase();
    const rows = INVOICES.filter((row) =>
      (!chosen.status || row.status === chosen.status)
      && (!chosen.period || row.days <= Number(chosen.period))
      && (term === '' || `${row.name} ${row.number}`.toLowerCase().includes(term)));
    const set = (id: string, value?: string) => setChosen((previous) => ({ ...previous, [id]: value ?? '' }));

    return <div className="ui-app__body">
      {/* The create action stands on its own row, above the filters. rev_462a2ac56f32/d12 */}
      <div className="ui-toolbar">
        <Button variant="primary" size="sm" icon="plus">New invoice</Button>
      </div>
      <div className="ui-toolbar">
        <SearchField size="sm" ariaLabel="Search invoices" placeholder="Vendor or number"
          value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
        <Dropdown variant="select" size="sm" ariaLabel="Currency" onSelect={(value) => setCurrency(String(value))}
          items={CURRENCIES.map((item) => ({ ...item, selected: item.value === currency }))} />
        <FilterBar size="sm" label="Invoice filters" onChange={set} onClear={() => setChosen({})}
          filters={[STATUS, PERIOD].map((filter) => ({ ...filter, value: chosen[filter.id] ?? '' }))} />
        <Segmented label="View" size="sm" value={view} onChange={setView}
          options={[{ label: 'Table', value: 'table', icon: 'table', iconOnly: true }, { label: 'Board', value: 'board', icon: 'kanban', iconOnly: true }]} />
      </div>
      <Card><DataTable columns={columns} rows={rows} density="dense" pager={false} selectable={false} stickyHeader
        scrollLabel="Invoices" /></Card>
    </div>;
  },
};

// The filters on a line of their own, under a toolbar of the search field, a dropdown and a
// wordless button. Each control's size gives its height, so the bar outside the toolbar keeps
// the small height: 32px with a mouse, 44px on a touch screen. #903, #938
export const SmallFiltersOwnLine: StoryObj = {
  name: 'Toolbar at the small size, filters on their own line',
  render: function Render() {
    const [query, setQuery] = useState('');
    const [currency, setCurrency] = useState('');
    const [chosen, setChosen] = useState<Record<string, string>>({ status: 'Pending' });
    const term = query.trim().toLowerCase();
    const rows = INVOICES.filter((row) =>
      (!chosen.status || row.status === chosen.status)
      && (!chosen.period || row.days <= Number(chosen.period))
      && (term === '' || `${row.name} ${row.number}`.toLowerCase().includes(term)));
    const set = (id: string, value?: string) => setChosen((previous) => ({ ...previous, [id]: value ?? '' }));

    return <div className="ui-app__body">
      <div className="ui-toolbar">
        <SearchField size="sm" ariaLabel="Search invoices" placeholder="Vendor or number"
          value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
        <Dropdown variant="select" size="sm" ariaLabel="Currency" onSelect={(value) => setCurrency(String(value))}
          items={CURRENCIES.map((item) => ({ ...item, selected: item.value === currency }))} />
        <Button size="sm" iconOnly icon="download">Export invoices</Button>
      </div>
      <FilterBar size="sm" label="Invoice filters" onChange={set} onClear={() => setChosen({})}
        filters={[STATUS, PERIOD].map((filter) => ({ ...filter, value: chosen[filter.id] ?? '' }))} />
      <Card><DataTable columns={columns} rows={rows} density="dense" pager={false} selectable={false} stickyHeader
        scrollLabel="Invoices" /></Card>
    </div>;
  },
};

// The large size: the field and the trigger take the form step, and the default wordless
// button takes it beside them, so the row is one height of 50px. #1103
export const LargeToolbar: StoryObj = {
  name: 'Toolbar at the large size',
  render: function Render() {
    const [query, setQuery] = useState('');
    const [currency, setCurrency] = useState('');
    const term = query.trim().toLowerCase();
    const rows = INVOICES.filter((row) =>
      (term === '' || `${row.name} ${row.number}`.toLowerCase().includes(term)));

    return <div className="ui-app__body">
      <div className="ui-toolbar">
        <SearchField size="lg" ariaLabel="Search invoices" placeholder="Vendor or number"
          value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
        <Dropdown variant="select" size="lg" ariaLabel="Currency" onSelect={(value) => setCurrency(String(value))}
          items={CURRENCIES.map((item) => ({ ...item, selected: item.value === currency }))} />
        <Button iconOnly icon="download">Export invoices</Button>
      </div>
      <Card><DataTable columns={columns} rows={rows} density="dense" pager={false} selectable={false} stickyHeader
        scrollLabel="Invoices" /></Card>
    </div>;
  },
};
