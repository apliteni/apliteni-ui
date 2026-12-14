// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { GuidelinePage } from '../_guideline';
import { EmptyState } from '../../react/src/EmptyState';
import { Button } from '../../react/src/primitives/Button';
import { Card } from '../../react/src/primitives/Card';
import { DataTable } from '../../react/src/DataTable';
import { SkeletonTable } from '../../react/src/Loading';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';

const content = await loadGuideline('empty-states.md', new URL('../../guidelines/empty-states.md', import.meta.url));

// The vanilla specimens carry no guidance line and no glyph, so the presets are cleared.
const paymentMessage = <EmptyState title="Your payments show here" sub="The first payments arrive after the next statement." icon="" />;

const specimens = [{
  id: 'next-action',
  do: () => <div className="gl-stage">
    <EmptyState art="inbox" title="No projects yet" sub="" actions={<Button variant="primary">Create project</Button>} />
  </div>,
  dont: () => <div className="gl-stage"><EmptyState title="Nothing here" sub="" icon="" /></div>,
}, {
  id: 'still-table-preview',
  do: () => <Card elevation="flat">
    {/* Why: The preview has no rows to search. See guidelines/dense-tables.md#give-a-long-table-its-filter-bar. */}
    <DataTable<{ name: string; amount: number }>
    columns={[{ key: 'name', label: 'Payee', width: '65%' }, { key: 'amount', label: 'Amount', num: true }]}
    rows={[]} caption="Payments" emptyPreview empty={paymentMessage} selectable={false} pager={false} /></Card>,
  dont: () => <Card elevation="flat">
    {/* Why: Loading rows have no data to search. See guidelines/dense-tables.md#give-a-long-table-its-filter-bar. */}
    <SkeletonTable rows={4} cols={2} />{paymentMessage}</Card>,
}];

const meta: Meta = { title: 'Guidelines/Empty states', parameters: { layout: 'fullscreen' } };
export default meta;

export const EmptyStates: StoryObj = {
  name: 'Empty states',
  render: () => <GuidelinePage content={content} specimens={specimens} />,
};
