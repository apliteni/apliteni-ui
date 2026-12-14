import { useBar } from '../bar';
import { FILED, Ledger, mount, Page, useVariant } from '../shared';
import { Band, Charts } from '../totals';

function App() {
  useVariant();
  const { shown, bar } = useBar(FILED);
  return <Page title="Transactions">
    <Band rows={shown} />
    <Charts rows={shown} />
    {bar}
    <Ledger rows={shown} />
  </Page>;
}

mount(App);
