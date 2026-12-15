import { useId, useRef, useState, type FormEvent } from 'react';
import { Button, Card, DataTable, Dropdown, Modal, SearchField, TextField, type Column } from '../../react/src';
import { filterTransactions, noFilters, TransactionFilters, type Transaction, type TransactionFiltersState } from './_transaction-filters';

const groups = [
  { value: 'none', label: 'No groups' }, { value: 'category', label: 'By category' }, { value: 'account', label: 'By account' },
] as const;
const sorts = [
  { value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' },
  { value: 'largest', label: 'Largest first' }, { value: 'smallest', label: 'Smallest first' },
] as const;

type Group = typeof groups[number]['value'];
type Sort = typeof sorts[number]['value'];
type ViewState = { filters: TransactionFiltersState; group: Group; sort: Sort };
type View = ViewState & { id: number; label: string };
const initial: ViewState = { filters: noFilters, group: 'none', sort: 'newest' };
const starterViews: View[] = [
  { id: 1, label: 'Sales, largest first', filters: { ...noFilters, category: ['Sales'] }, group: 'none', sort: 'largest' },
  { id: 2, label: 'Reserve account', filters: { ...noFilters, account: ['Reserve'] }, group: 'none', sort: 'newest' },
  { id: 3, label: 'Month by category', ...initial, group: 'category' },
];
const order: Record<Sort, (a: Transaction, b: Transaction) => number> = {
  newest: (a, b) => b.day - a.day,
  oldest: (a, b) => a.day - b.day,
  largest: (a, b) => Math.abs(b.amount) - Math.abs(a.amount),
  smallest: (a, b) => Math.abs(a.amount) - Math.abs(b.amount),
};

function ViewChoice<T extends string>({ label, choices, value, onChange }: {
  label: string; choices: readonly { label: string; value: T }[]; value: T; onChange: (value: T) => void;
}) {
  return <Dropdown size="sm" variant="select" ghost ariaLabel={label} items={[...choices]} selectedValue={value}
    onSelect={next => {
      const match = choices.find(item => item.value === next);
      if (match) onChange(match.value);
    }} />;
}

function SaveView({ views, open, onClose, onSave }: {
  views: View[]; open: boolean; onClose: () => void; onSave: (name: string) => void;
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const label = name.trim();
    if (!label) { setError('Enter a name'); return; }
    if (views.some(view => view.label.toLowerCase() === label.toLowerCase())) {
      setError('A view has this name'); return;
    }
    onSave(label);
  };
  return <Modal open={open} title="Create view" size="sm" onClose={onClose} initialFocusRef={input}
    footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="primary" type="submit" form={id}>Save</Button></>}>
    <form id={id} onSubmit={submit}>
      <TextField ref={input} label="Name" value={name} maxLength={100} error={error || undefined}
        onChange={event => { setName(event.currentTarget.value); setError(''); }} />
    </form>
  </Modal>;
}

type LedgerProps<T extends Transaction> = { rows: T[]; columns: Column<T>[]; format: (amount: number) => string };
function Ledger<T extends Transaction>({ rows, columns, group, format }: LedgerProps<T> & { group: Group }) {
  return <Card elevation="flat"><DataTable columns={columns} rows={rows} selectable={false}
    pager={false} scroll caption="Transactions" empty="No transactions match"
    group={group === 'none' ? undefined : {
      by: row => row[group] ?? 'None',
      heading: (label, items) => `${label} (${items.length})`,
      total: items => format(items.reduce((total, row) => total + row.amount, 0)),
    }} /></Card>;
}

export function TransactionViews<T extends Transaction>({ rows, columns, format }: LedgerProps<T>) {
  const [views, setViews] = useState(starterViews);
  const [active, setActive] = useState<number>();
  const [state, setState] = useState(initial);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ open: false, key: 0 });
  const label = views.find(view => view.id === active)?.label;
  const update = (patch: Partial<ViewState>) => { setState(previous => ({ ...previous, ...patch })); setActive(undefined); };
  const apply = ({ id, filters, group, sort }: View) => { setState({ filters, group, sort }); setActive(id); setQuery(''); };
  const closeForm = () => setForm(previous => ({ ...previous, open: false }));
  const shown = filterTransactions(rows, state.filters, query).sort(order[state.sort]);
  return <>
    <div className="ui-toolbar">
      <Dropdown size="sm" variant="menu" ariaLabel={label ? `Saved views: ${label}` : 'Saved views'} triggerContent={label ?? 'Saved views'} title={label}
        search={views.length >= 10 ? { label: 'Search saved views' } : undefined}
        items={views.map(view => ({ label: view.label, value: view.id, selected: view.id === active }))}
        head={{ title: 'Saved views', actions: [{ label: 'Create view', icon: 'plus', closeOnClick: true,
          onClick: () => setForm(previous => ({ open: true, key: previous.key + 1 })) }] }}
        onSelect={id => { const view = views.find(item => item.id === id); if (view) apply(view); }} />
      <span className="ui-toolbar__sep" aria-hidden="true" />
      <SearchField size="sm" ariaLabel="Search transactions" placeholder="Search" value={query}
        onChange={event => { setQuery(event.currentTarget.value); setActive(undefined); }} />
      <TransactionFilters rows={rows} value={state.filters} onChange={filters => update({ filters })} />
      <ViewChoice label="Groups" choices={groups} value={state.group} onChange={group => update({ group })} />
      <ViewChoice label="Sort order" choices={sorts} value={state.sort} onChange={sort => update({ sort })} />
    </div>
    <Ledger rows={shown} columns={columns} group={state.group} format={format} />
    <SaveView key={form.key} views={views} open={form.open} onClose={closeForm} onSave={name => {
      const view = { ...state, id: views.length + 1, label: name };
      setViews(previous => [...previous, view]);
      apply(view);
      closeForm();
    }} />
  </>;
}
