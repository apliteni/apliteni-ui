import { Button, EmptyState } from '../../../../react/src';
import { AmountChip, Bar, HALVES, ListChip, useFilters } from '../filters';
import { Ledger, mount, Page, useVariant } from '../shared';

function App() {
  useVariant();
  const filters = useFilters();
  return <Page title="Transactions"><section className="proto-list">
    <div className="ui-toolbar">
      {filters.search}
      <Bar filled={filters.filled} onClear={filters.clear}>
        <ListChip id="date" label="Date" values={HALVES} value={filters.state.date} onChange={date => filters.set({ date })} />
        <AmountChip filters={filters} />
      </Bar>
    </div>
    <Ledger rows={filters.shown} empty={<EmptyState variant="no-matches" title="No transactions match" sub="Change the amount or clear the filters."
      actions={<Button variant="secondary" size="sm" onClick={filters.clear}>Clear all</Button>} />} />
  </section></Page>;
}

mount(App);
