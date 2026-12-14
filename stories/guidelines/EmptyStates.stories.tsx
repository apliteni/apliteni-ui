// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { GuidelinePage } from '../_guideline';
import { EmptyState } from '../../react/src/EmptyState';
import { Button } from '../../react/src/primitives/Button';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';

const content = await loadGuideline('empty-states.md', new URL('../../guidelines/empty-states.md', import.meta.url));

const pending = {
  title: 'No transactions yet',
  sub: 'Transactions appear after the next bank statement.',
  icon: 'receipt',
};

const filtered = {
  title: 'No transactions match',
  sub: 'No transaction has the category Rent.',
  icon: 'search',
};

const specimens = [{
  id: 'next-action',
  do: () => <div className="gl-stage">
    <EmptyState {...filtered} actions={<Button variant="primary">Clear filters</Button>} />
    <EmptyState {...pending} />
  </div>,
  dont: () => <div className="gl-stage">
    <EmptyState {...filtered} />
    <EmptyState {...pending} actions={<Button variant="secondary">Import</Button>} />
  </div>,
}];

const meta: Meta = { title: 'Guidelines/Empty states', parameters: { layout: 'fullscreen' } };
export default meta;

export const EmptyStates: StoryObj = {
  name: 'Empty states',
  render: () => <GuidelinePage content={content} specimens={specimens} />,
};
