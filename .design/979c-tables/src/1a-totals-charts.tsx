import { useState, type ReactNode } from 'react';
import { Button, Card, Chart, Dropdown, StatBand } from '../../../react/src';
import { Amount, COLUMNS, FILED, Ledger, Pin, Shell, eur, eurAxis, mount, sums, useBar, type Rule, type Tx } from './shared';

const GROUPS: Record<string, 'category' | 'payee' | 'account'> = { 'By category': 'category', 'By payee': 'payee', 'By account': 'account' };

function Charts({ rows, id }: { rows: Tx[]; id: string }) {
  const [group, setGroup] = useState('By category');
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const line = [2140, 3380, 2915, 4460, 3720, sums(rows).net];
  const spent = new Map<string, number>();
  rows.filter(row => row.amount < 0).forEach(row => spent.set(row[GROUPS[group]], (spent.get(row[GROUPS[group]]) ?? 0) - row.amount));
  const bars = [...spent].sort((a, b) => b[1] - a[1]).slice(0, 5);
  return <div className="proto-charts" id={id}>
    <Card title="Net change by month" level={3} elevation="soft">
      <Chart variant="line" table={false} title="Net change by month, July to December 2026" format={eur} formatAxis={eurAxis}
        periods={months.map(month => ({ label: `${month} 2026`, short: month }))}
        series={[{ id: 'net', name: 'Net change', tone: 'accent', values: line }]} />
    </Card>
    <Card title="Money out in December" level={3} elevation="soft"
      tools={<Dropdown ghost size="sm" align="end" ariaLabel="Group the bars" value={group} items={Object.keys(GROUPS)} onSelect={(value, item) => setGroup(String(value ?? item.label))} />}>
      <Chart look="rows" table={false} title={`Money out ${group.toLowerCase()}, December 2026`} format={eur} formatAxis={eurAxis}
        periods={bars.map(([label]) => ({ label }))}
        series={[{ id: 'out', name: 'Money out', tone: 'accent', values: bars.map(([, value]) => value) }]} />
    </Card>
  </div>;
}

const Opener = ({ open, onClick, controls }: { open: boolean; onClick: () => void; controls: string }) =>
  <Button variant="secondary" size="sm" iconRight={open ? 'chevronUp' : 'chevronDown'} aria-expanded={open} aria-controls={controls} data-opener="" onClick={onClick}>Charts</Button>;

/** A: the totals are the table's footer rows, and the charts open under the last of them. */
function Footer({ state }: { state: string }) {
  const { bar, shown } = useBar(FILED);
  const [open, setOpen] = useState(state === 'open');
  const { moneyIn, moneyOut, net } = sums(shown);
  const total = (label: string, value: number, first = false, last = false) => <tr><td colSpan={5}><Pin className="proto-total">
    {first && <Opener open={open} onClick={() => setOpen(!open)} controls="charts-a" />}
    <span className="proto-total__label">{label}</span>{last ? <strong><Amount value={value} /></strong> : <Amount value={value} />}
  </Pin></td></tr>;
  const footer = <>{total('Money in', moneyIn, true)}{total('Money out', moneyOut)}{total('Net change', net, false, true)}</>;
  return <Shell>{bar}<Ledger rows={shown} footer={footer} />{open && <Charts rows={shown} id="charts-a" />}</Shell>;
}

const Figure = ({ label, value, strong }: { label: string; value: number; strong?: boolean }) =>
  <div className="proto-figure"><span>{label}</span>{strong ? <strong><Amount value={value} /></strong> : <Amount value={value} />}</div>;

/** B: one totals row directly under the head. DataTable has no slot for it, so the table is built from the kit's table classes. */
function Top({ state }: { state: string }) {
  const { bar, shown } = useBar(FILED);
  const [open, setOpen] = useState(state === 'open');
  const { moneyIn, moneyOut, net } = sums(shown);
  return <Shell>{bar}<Card elevation="flat">
    <div className="ui-table-scroll" role="region" aria-label="Transactions" tabIndex={0}>
      <table className="ui-table ui-table--hover">
        <caption className="ui-sr">Transactions, December 2026</caption>
                <thead><tr>{COLUMNS.map(column => <th key={column.key} scope="col" className={column.num ? 'ui-table__num' : undefined}>{column.label}</th>)}</tr></thead>
        <tbody>
          <tr className="ui-table__empty"><td colSpan={5}><Pin className="proto-top">
            <Opener open={open} onClick={() => setOpen(!open)} controls="charts-b" />
            <Figure label="Money in" value={moneyIn} /><Figure label="Money out" value={moneyOut} /><Figure label="Net change" value={net} strong />
          </Pin></td></tr>
          {open && <tr className="ui-table__empty"><td colSpan={5}><Pin><Charts rows={shown} id="charts-b" /></Pin></td></tr>}
          {shown.map(row => <tr key={row.name}>
            <td className="ui-table__title">{row.payee}</td><td>{row.date}</td><td>{row.category}</td><td>{row.account}</td>
            <td className="ui-table__num"><Amount value={row.amount} /></td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </Card></Shell>;
}

/** C: the sketch pattern as drawn. The totals are a band between the filters and the table. */
function Band({ state }: { state: string }) {
  const { bar, shown } = useBar(FILED);
  const [open, setOpen] = useState(state === 'open');
  const { moneyIn, moneyOut, net } = sums(shown);
  return <Shell>{bar}
    <div className="proto-band">
      <StatBand variant="open" label="Totals of the rows on show" stats={[
        { label: 'Net change', value: <Amount value={net} /> },
        { label: 'Money in', value: <Amount value={moneyIn} /> },
        { label: 'Money out', value: <Amount value={moneyOut} /> },
      ]} />
      <Opener open={open} onClick={() => setOpen(!open)} controls="charts-c" />
    </div>
    {open && <Charts rows={shown} id="charts-c" />}
    <Ledger rows={shown} />
  </Shell>;
}

const STATES: [string, string][] = [['rest', 'Closed'], ['open', 'Open'], ['focus', 'Focus']];
const SHARED: Rule[] = [
  ['Opener', 'Keep the words: Give every button words, and add a glyph only to help them.', 'Button labels'],
  ['Charts area', 'Open a panel at its control: A panel opens next to the control that opened it.', 'Component choice'],
  ['Charts', 'Switch a chart to its table: Open a chart\'s Chart and Table switch on Chart, and leave it out of a card with one view.', 'Charts'],
  ['Chart kinds', 'Choose the chart for the question: Draw each card with the kit chart that shows its answer.', 'Dashboards and reports'],
  ['Chart cards', 'Give an overview block a soft card: Use a soft card for a block of an overview that stands beside other blocks.', 'Cards'],
  ['Group select', 'Show only the value: Show only the chosen value or the placeholder in a dropdown trigger.', 'Dropdown'],
  ['Amounts', 'Align numeric values: Right-align numeric headers and values.', 'Dense tables'],
];
const CONFLICT = 'The kit says: "The totals of a list go in the table\'s footer rows, not in a stat band." (Components, Tables and figures, Stat bands). This variant puts the totals in a different place. It needs a change of that kit text before a build.';

const wrap = (Screen: (props: { state: string }) => ReactNode) => (state: string) => <Screen state={state} />;
mount('1a Totals row with charts', [
  { id: 'a', name: 'Footer rows', states: STATES, focus: '[data-opener]', render: wrap(Footer),
    rules: [['Totals', 'The totals of a list go in the table\'s footer rows, not in a stat band.', 'Components, Tables and figures'], ...SHARED] },
  { id: 'b', name: 'Top row', states: STATES, focus: '[data-opener]', render: wrap(Top), conflict: CONFLICT, rules: SHARED },
  { id: 'c', name: 'Band above', states: STATES, focus: '[data-opener]', render: wrap(Band), conflict: CONFLICT,
    rules: [['Totals', 'Use a stat band: Put key figures in a stat band, not in a card of parts.', 'Charts'], ...SHARED] },
]);
