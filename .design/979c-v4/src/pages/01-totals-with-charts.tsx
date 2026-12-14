import { useBar } from '../bar';
import { FILED, Ledger, mount, Page, useVariant } from '../shared';
import { Band, Charts } from '../totals';

function App() {
  const variant = useVariant(['a', 'b']);
  const { shown, bar } = useBar(FILED);
  return <Page title="Transactions">
    {variant === 'b' ? <Band rows={shown} /> : <Charts rows={shown} />}
    <section className="proto-list">{bar}<Ledger rows={shown} /></section>
  </Page>;
}

mount(App);
