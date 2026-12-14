import { Card, EmptyState } from '../../../../react/src';
import { mount, Page, useVariant } from '../shared';
import { StillTable } from '../still';

function App() {
  const variant = useVariant(['a', 'b']);
  return <Page title="Transactions">
    <Card elevation="flat">
      {variant === 'a' && <StillTable caption="Transactions" columns={[{ label: 'Date', share: 14 }, { label: 'To or from', share: 42 }, { label: 'Category', share: 22 }, { label: 'Amount', share: 22, num: true }]} />}
      <EmptyState icon="" title="Your payments show here" sub="The first payments arrive after the next bank statement." />
    </Card>
  </Page>;
}

mount(App);
