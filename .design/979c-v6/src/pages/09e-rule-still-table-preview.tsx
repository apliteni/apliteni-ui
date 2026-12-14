import { Card, EmptyState } from '../../../../react/src';
import { RulePage, Rows } from '../rules';
import { mount, useVariant } from '../shared';
import { StillTable } from '../still';

const TEXT = { title: 'Your payments show here', sub: 'The first payments arrive after the next bank statement.' };

function App() {
  useVariant();
  return <RulePage title="A still table preview"
    current={{ text: 'The kit has no still preview. An empty table shows its head and an empty state. SkeletonTable moves, and it is the loading state only.',
      result: <Rows label="Transactions, current rule" rows={[]} empty={<EmptyState icon="" level={3} {...TEXT} />} /> }}
    proposed={{ text: 'An optional still table preview variant keeps the table head and draws four noninteractive rows. It has no motion and announces no loading state.',
      result: <Card elevation="flat"><StillTable caption="Transactions, proposed rule" columns={[{ label: 'Date', share: 16 }, { label: 'To or from', share: 38 }, { label: 'Category', share: 22 }, { label: 'Amount', share: 24, num: true }]} />
        <EmptyState icon="" level={3} {...TEXT} /></Card> }} />;
}

mount(App);
