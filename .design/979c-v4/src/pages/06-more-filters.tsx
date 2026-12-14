import { useState } from 'react';
import { Button, EmptyState, FilterBar, Icon } from '../../../../react/src';
import { AmountChip, Bar, countOf, FILES, HALVES, Kinds, ListChip, Panel, STATUSES, useFilters, type State } from '../filters';
import { ACCOUNTS, CATEGORIES, Ledger, METHODS, mount, Page, useVariant } from '../shared';

const IDS = ['method', 'category', 'account', 'status', 'file'];
const none = <EmptyState variant="no-matches" title="No transactions match" sub="Change a filter or clear the filters." />;

function Panelled() {
  const filters = useFilters({ least: '100', status: ['Completed'] });
  const more = IDS.reduce((sum, id) => sum + countOf(filters.state, id), 0);
  return <Page title="Transactions"><section className="proto-list">
    <div className="ui-toolbar">
      {filters.search}
      <Bar filled={filters.filled} onClear={filters.clear}>
        <ListChip id="date" label="Date" values={HALVES} value={filters.state.date} onChange={date => filters.set({ date })} />
        <AmountChip filters={filters} />
        <Panel id="filters" label="Filters" title="Filters" as="button" wide open
          trigger={<><Icon name="filter" /><span className="ui-dropdown__value">Filters</span>{more > 0 && <span className="proto-kinds__count"><span className="ui-sr">, </span>{more}<span className="ui-sr"> more chosen</span></span>}</>}>
          <Kinds state={filters.state} set={filters.set} />
        </Panel>
      </Bar>
    </div>
    <Ledger rows={filters.shown} empty={none} />
  </section></Page>;
}

function App() {
  const variant = useVariant(['a', 'b']);
  return <div className={`proto-filter-style-${variant}`}><Panelled /></div>;
}
mount(App);
