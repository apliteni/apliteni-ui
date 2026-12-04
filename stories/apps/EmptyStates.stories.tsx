// The empty-state showcases in React, under the vanilla page's title and id.
import type { Meta, StoryObj } from '@storybook/react';
import { FinanceShell } from './_finance-shell';
import { EmptyState } from '../../react/src/EmptyState';
import { SearchField } from '../../react/src/SearchField';
import { Dropdown } from '../../react/src/Dropdown';
import { Button } from '../../react/src/primitives/Button';

const meta: Meta = { title: 'Showcases/Empty states', id: 'apps-empty-states', parameters: { layout: 'fullscreen' } };
export default meta;

const noop = () => {};

// A filtered list with an action to clear the filters. #517, #850 A
const FilteredListScreen = () => <FinanceShell active="invoices" title="Invoices" sub="Everything you have uploaded or received by email.">
    <div className="ui-toolbar" style={{ marginBottom: 16 }}>
      <SearchField ariaLabel="Search invoices by vendor" placeholder="Vendor" />
      {/* Tiles stand only alone on their row, so the status beside a search is a quiet dropdown. #987 */}
      <Dropdown variant="select" ghost ariaLabel="Status filter" value="Pending" selectedValue="Pending"
        items={['Any', 'Verified', 'Pending'].map(label => ({ label, value: label }))} onSelect={noop} />
      <Button variant="secondary">Filter</Button>
    </div>
    <EmptyState className="ui-empty--edge" variant="no-matches" level={2} icon="" title="No invoices match the current filters." sub="Clear the filters to see all invoices."
      actions={<Button variant="primary">Clear filters</Button>} />
  </FinanceShell>;
export const FilteredList: StoryObj = { render: () => <FilteredListScreen /> };

// A first-run page with no rows yet: people illustration, one short line and a clear
// action, on the page with no panel. #517, #850
const FirstRunScreen = () => <FinanceShell active="prefs" title="People" sub="Contractors and staff, for cost attribution.">
    <EmptyState art="people" title="No people yet" actions={<Button variant="primary">+ Add person</Button>} />
  </FinanceShell>;
export const FirstRun: StoryObj = { render: () => <FirstRunScreen /> };
