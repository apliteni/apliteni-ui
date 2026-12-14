import { useState } from 'react';
import { Button, EmptyState, FilterBar, Icon } from '../../../../react/src';
import { AmountChip, Bar, countOf, FILES, HALVES, Kinds, ListChip, Panel, STATUSES, useFilters, type State } from '../filters';
import { ACCOUNTS, CATEGORIES, Ledger, METHODS, mount, Page, useVariant } from '../shared';

const IDS = ['method', 'category', 'account', 'status', 'file'];
const any = (label: string, values: string[]) => [{ label: `Any ${label.toLowerCase()}`, value: '' }, ...values.map(value => ({ label: value, value }))];
const LISTED = [
  { id: 'date', label: 'Date', items: any('Date', HALVES) }, { id: 'category', label: 'Category', items: any('Category', CATEGORIES) },
  { id: 'method', label: 'Method', items: any('Method', METHODS) }, { id: 'account', label: 'Account', items: any('Account', ACCOUNTS) },
  { id: 'status', label: 'Status', items: any('Status', STATUSES) }, { id: 'file', label: 'Attachment', items: any('Attachment', FILES) },
];
const none = <EmptyState variant="no-matches" title="No transactions match" sub="Change a filter or clear the filters." />;

function Panelled() {
  const filters = useFilters();
  const more = IDS.reduce((sum, id) => sum + countOf(filters.state, id), 0);
  return <Page title="Transactions">
    <div className="ui-toolbar">
      {filters.search}
      <Bar filled={filters.filled} onClear={filters.clear}>
        <ListChip id="date" label="Date" values={HALVES} value={filters.state.date} onChange={date => filters.set({ date })} />
        <AmountChip filters={filters} />
        <Panel id="filters" label="Filters" title="Filters" as="button" wide
          trigger={<><Icon name="filter" /><span className="ui-dropdown__value">Filters</span>{more > 0 && <span className="proto-kinds__count"><span className="ui-sr">, </span>{more}<span className="ui-sr"> more chosen</span></span>}</>}>
          <Kinds state={filters.state} set={filters.set} />
        </Panel>
      </Bar>
    </div>
    <Ledger rows={filters.shown} empty={none} />
  </Page>;
}

function Listed() {
  const filters = useFilters();
  const [added, setAdded] = useState<string[]>([]);
  const valueOf = (id: string) => { const value = filters.state[id as keyof State]; return Array.isArray(value) ? value[0] ?? '' : value; };
  const put = (id: string, value: string | undefined) => filters.set({ [id]: Array.isArray(filters.state[id as keyof State]) ? (value ? [value] : []) : value ?? '' });
  const held = LISTED.filter(filter => filter.id === 'date' || filter.id === 'category' || added.includes(filter.id));
  return <Page title="Transactions">
    <div className="ui-toolbar">
      {filters.search}
      <FilterBar label="Filters" size="sm" filters={held.map(filter => ({ ...filter, value: valueOf(filter.id) }))} add={LISTED.filter(filter => !held.includes(filter)).map(filter => ({ ...filter, items: filter.items.slice(1) }))}
        onChange={put} onAdd={(id, value) => { setAdded(now => [...now, id]); put(id, value); }} onClear={() => { filters.clear(); setAdded([]); }} />
    </div>
    <Ledger rows={filters.shown} empty={none} />
  </Page>;
}

function App() {
  return useVariant(['a', 'b']) === 'b' ? <Listed /> : <Panelled />;
}

mount(App);
