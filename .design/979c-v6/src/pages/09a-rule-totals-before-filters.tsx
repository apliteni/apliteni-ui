import { useBar } from '../bar';
import { RulePage, Rows } from '../rules';
import { Amount, FILED, mount, sums, useVariant } from '../shared';
import { Band } from '../totals';

const ROWS = FILED.slice(0, 6);

function Current() {
  const { shown, bar } = useBar(ROWS);
  const { moneyIn, moneyOut, net } = sums(shown);
  const total = (label: string, value: number) => <tr><th scope="row" colSpan={3}>{label}</th><td className="ui-table__num"><Amount value={value} /></td></tr>;
  return <>{bar}<Rows label="Transactions, current rule" rows={shown} footer={<>{total('Money in', moneyIn)}{total('Money out', moneyOut)}{total('Net change', net)}</>} /></>;
}

function Proposed() {
  const { shown, bar } = useBar(ROWS);
  return <><Band rows={shown} />{bar}<Rows label="Transactions, proposed rule" rows={shown} /></>;
}

function App() {
  useVariant();
  return <RulePage title="Totals before the filters"
    current={{ text: 'The totals of a list go in the table’s footer rows, not in a stat band.', result: <Current /> }}
    proposed={{ text: 'Totals and filters are optional. When totals guide filtering, show a band or charts before the filters. Charts can show totals after their names. Put row-only totals in footer rows.', result: <Proposed /> }} />;
}

mount(App);
