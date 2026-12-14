import { useState } from 'react';
import { Button, EmptyState } from '../../../../react/src';
import { useBar } from '../bar';
import { RulePage, Rows } from '../rules';
import { FILED, mount, useVariant } from '../shared';

const WAIT = { title: 'No transactions yet', sub: 'The first payments arrive after the next bank statement.' };

function Matches({ side }: { side: string }) {
  const { shown, bar, setValues } = useBar(FILED.slice(0, 4), { category: 'Rent' });
  return <>{bar}<Rows label={`Filtered transactions, ${side} rule`} rows={shown} empty={<EmptyState variant="no-matches" level={3} title="No transactions match" sub="No transaction has the category Rent."
    actions={<Button variant="secondary" size="sm" onClick={() => setValues({})}>Clear all</Button>} />} /></>;
}

function Waits({ action, side }: { action: boolean; side: string }) {
  const [sent, setSent] = useState(false);
  return <>
    <h3 className="proto-rule__case">A list that fills without the reader</h3>
    <Rows label={`New transactions, ${side} rule`} rows={[]} empty={<EmptyState variant="first-run" icon="receipt" level={3} {...WAIT}
      actions={action ? <Button variant="secondary" size="sm" onClick={() => setSent(true)}>{sent ? 'Started' : 'Import'}</Button> : undefined} />} />
  </>;
}

const emptied = (side: string) => <>
  <h3 className="proto-rule__case">A list that the filters emptied</h3>
  <Matches side={side} />
</>;

function App() {
  useVariant();
  return <RulePage title="An empty-state action only where useful"
    current={{ text: 'Use the kit’s emptyState() or React EmptyState when there is no content. Say what is missing and include an action that helps the reader continue. Inline “no matches” text inside a dropdown or command palette is a result message, not an empty state.', result: [<Waits action side="current" />, emptied('current')] }}
    proposed={{ text: 'Use the kit’s EmptyState when there is no content. Say what is missing. Where useful, offer one next step as a button or link. Omit an action when this surface has no useful next step. Inline “no matches” text in a menu or command palette is a result message.', result: [<Waits action={false} side="proposed" />, emptied('proposed')] }} />;
}

mount(App);
