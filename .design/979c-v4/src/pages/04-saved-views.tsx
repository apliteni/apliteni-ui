import { useRef, useState, type FormEvent } from 'react';
import { Button, Card, DataTable, Dropdown, Modal, TextField } from '../../../../react/src';
import { CHIPS, matches, type Values } from '../bar';
import { FilterBar, SearchField } from '../../../../react/src';
import { Amount, dateOf, FILED, mount, Page, useVariant, type Tx } from '../shared';

type View = { id: string; label: string; values: Values; group: string; sort: string };
const START: View[] = [
  { id: 'sales', label: 'Sales, largest first', values: { category: 'Sales' }, group: '', sort: 'largest' },
  { id: 'savings', label: 'Savings account', values: { account: 'Savings' }, group: '', sort: 'newest' },
  { id: 'spend', label: 'Month by category', values: {}, group: 'category', sort: 'newest' },
];
const GROUPS = [{ label: 'No groups', value: '' }, { label: 'By category', value: 'category' }, { label: 'By account', value: 'account' }];
const SORTS = [{ label: 'Newest first', value: 'newest' }, { label: 'Oldest first', value: 'oldest' }, { label: 'Largest first', value: 'largest' }, { label: 'Smallest first', value: 'smallest' }];
const ORDER: Record<string, (a: Tx, b: Tx) => number> = {
  newest: (a, b) => b.day - a.day, oldest: (a, b) => a.day - b.day,
  largest: (a, b) => Math.abs(b.amount) - Math.abs(a.amount), smallest: (a, b) => Math.abs(a.amount) - Math.abs(b.amount),
};
const COLUMNS = [
  { key: 'day', label: 'Date', width: '96px', num: false, render: dateOf },
  { key: 'payee', label: 'To or from', width: undefined, num: false, cell: 'title' as const },
  { key: 'category', label: 'Category', width: '176px', num: false },
  { key: 'amount', label: 'Amount', num: true, width: '160px', render: (row: Tx) => <Amount value={row.amount} /> },
];
const clean = (values: Values) => JSON.stringify(Object.entries(values).filter(([, value]) => value).sort());

function App() {
  useVariant();
  const [views, setViews] = useState(START);
  const [query, setQuery] = useState('');
  const [values, setValues] = useState<Values>({});
  const [group, setGroup] = useState('');
  const [sort, setSort] = useState('newest');
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const view = views.find(item => !query && clean(item.values) === clean(values) && item.group === group && item.sort === sort);
  const rows = FILED.filter(row => matches(row, query, values)).sort(ORDER[sort]);
  const open = (item: View) => { setQuery(''); setValues(item.values); setGroup(item.group); setSort(item.sort); };
  const save = (event: FormEvent) => {
    event.preventDefault();
    const label = name.trim();
    if (!label) return setError('Enter a name');
    if (views.some(item => item.label === label)) return setError('Enter a name that no view has');
    setViews(now => [...now, { id: `view-${now.length}`, label, values, group, sort }]);
    setQuery('');
    setNaming(false);
  };
  const sum = (list: Tx[]) => list.reduce((total, row) => total + row.amount, 0);
  const count = (list: Tx[]) => `${list.length} ${list.length === 1 ? 'payment' : 'payments'}`;
  const names = group ? [...new Set(rows.map(row => row[group as 'category']))].sort() : [];
  return <Page title="Transactions"><section className="proto-list">
    <div className="ui-toolbar ui-toolbar--split">
      <Dropdown panelClass="proto-views" variant="menu" size="sm" ariaLabel="Saved views" triggerContent={view?.label ?? 'Saved views'} selectedValue={view?.id}
        items={views.map(item => ({ label: item.label, value: item.id }))} head={{ title: 'Saved views', actions: [{ label: 'Create view', icon: 'plus' as never, onClick: () => { setName(''); setError(''); setNaming(true); } }] }}
        onSelect={value => open(views.find(item => item.id === value)!)} />
      <span className="ui-toolbar__sep" aria-hidden="true" />
      <SearchField ariaLabel="Search" placeholder="Search" size="sm" width="220px" value={query} onChange={event => setQuery(event.currentTarget.value)} />
      <FilterBar label="Filters" size="sm" onClear={() => setValues({})} onChange={(id, value) => setValues(previous => ({ ...previous, [id]: value ?? '' }))}
        filters={CHIPS.map(chip => ({ ...chip, value: values[chip.id] ?? '' }))} />
      <div className="proto-view-tools">
        <Dropdown variant="select" size="sm" ghost align="end" ariaLabel="Groups" items={GROUPS} value={GROUPS.find(item => item.value === group)!.label} selectedValue={group} onSelect={value => setGroup(String(value ?? ''))} />
        <Dropdown variant="select" size="sm" ghost align="end" ariaLabel="Sort order" items={SORTS} value={SORTS.find(item => item.value === sort)!.label} selectedValue={sort} onSelect={value => setSort(String(value))} />
        <Button variant="ghost" size="sm" icon="download">Export</Button>
      </div>
    </div>
    <Card elevation="flat">
      {group && rows.length > 0
        ? <div className="ui-table-scroll" role="region" aria-label="Transactions" tabIndex={0}>
          <table className="ui-table ui-table--hover proto-grouped">
            <caption className="ui-sr">Transactions, November 2026</caption>
            <colgroup>{COLUMNS.map(column => <col key={column.key} style={{ width: column.width }} />)}</colgroup>
            <thead><tr>{COLUMNS.map(column => <th key={column.key} scope="col" className={column.num ? 'ui-table__num' : undefined}>{column.label}</th>)}</tr></thead>
            {names.map(label => {
              const list = rows.filter(row => row[group as 'category'] === label);
              return <tbody key={label}>
                <tr className="proto-group">
                  <th scope="rowgroup" colSpan={3}>{label}<span className="proto-group__count">{count(list)}</span></th>
                  <td className="ui-table__num"><Amount value={sum(list)} /></td>
                </tr>
                {list.map(row => <tr key={row.name}>
                  <td>{dateOf(row)}</td><td className="ui-table__title">{row.payee}</td><td>{row.category}</td><td className="ui-table__num"><Amount value={row.amount} /></td>
                </tr>)}
              </tbody>;
            })}
          </table>
        </div>
        : <DataTable columns={COLUMNS} rows={rows} selectable={false} pager={false} scroll scrollLabel="Transactions" caption="Transactions, November 2026" empty="No transactions match" />}
    </Card>
    </section><Modal open={naming} title="Create view" size="sm" onClose={() => setNaming(false)} initialFocusRef={field}
      footer={<><Button variant="ghost" onClick={() => setNaming(false)}>Cancel</Button><Button variant="primary" type="submit" form="view-form">Save</Button></>}>
      <form id="view-form" onSubmit={save} noValidate>
        <TextField ref={field} label="Name" value={name} error={error || undefined} onChange={event => { setName(event.currentTarget.value); setError(''); }} />
      </form>
    </Modal>
  </Page>;
}

mount(App);
