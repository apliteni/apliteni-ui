import { useEffect, useState } from 'react';
import { Checkbox, CheckList } from '../../../../react/src';
import { useBar } from '../bar';
import { Panel } from '../filters';
import { FILED, Ledger, mount, Page, useVariant } from '../shared';
import { Band, Charts } from '../totals';

const OPTIONS = ['Net change', 'Money in', 'Money out'];
function App() {
  const variant = useVariant(['a', 'b']);
  const [totals, setTotals] = useState<string[]>([]);
  const [charts, setCharts] = useState(['Net change']);
  useEffect(() => {
    setTotals(variant === 'b' ? ['Money out'] : []);
    setCharts(variant === 'b' ? ['Net change', 'Money in'] : ['Net change']);
  }, [variant]);
  const { shown, bar } = useBar(FILED);
  const toggle = (values: string[], value: string) => values.includes(value) ? values.filter(item => item !== value) : [...values, value];
  return <Page title="Transactions" tools={<Panel id="customize" label="Customize" title="Customize" as="button">
    <CheckList legend="Totals">{OPTIONS.map(label => <Checkbox key={label} label={label} checked={totals.includes(label)} onChange={() => setTotals(toggle(totals, label))} />)}</CheckList>
    <CheckList legend="Charts">{OPTIONS.map(label => <Checkbox key={label} label={label} checked={charts.includes(label)} onChange={() => setCharts(toggle(charts, label))} />)}</CheckList>
  </Panel>}>
    {totals.length > 0 && <Band rows={shown} selected={totals} />}
    {charts.length > 0 && <Charts rows={shown} selected={charts} />}
    <section className="proto-list">{bar}<Ledger rows={shown} /></section>
  </Page>;
}
mount(App);
