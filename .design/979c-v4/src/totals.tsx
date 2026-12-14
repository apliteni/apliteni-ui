import { Card, Chart, StatBand } from '../../../react/src';
import { Amount, eur, eurAxis, sums, type Tx } from './shared';

const WEEKS = [{ from: 2, label: '2 to 8 Nov', short: '2 Nov' }, { from: 9, label: '9 to 15 Nov', short: '9 Nov' }, { from: 16, label: '16 to 22 Nov', short: '16 Nov' },
  { from: 23, label: '23 to 29 Nov', short: '23 Nov' }, { from: 30, label: '30 Nov', short: '30 Nov' }];


export function Band({ rows }: { rows: Tx[] }) {
  const { moneyIn, moneyOut, net } = sums(rows);
  return <StatBand variant="band" label="Totals, November 2026" stats={[
    { label: 'Net change', value: <Amount value={net} /> },
    { label: 'Money in', value: <Amount value={moneyIn} /> },
    { label: 'Money out', value: <Amount value={moneyOut} /> },
  ]} />;
}

export function Charts({ rows }: { rows: Tx[] }) {
  let running = 0;
  const net = WEEKS.map((week, index) => {
    const end = WEEKS[index + 1]?.from ?? 31;
    running += rows.filter(row => row.day >= week.from && row.day < end).reduce((sum, row) => sum + row.amount, 0);
    return running;
  });
  return <div className="proto-charts">
    <Card title="Net change by week" tools={<Amount value={sums(rows).net} />} elevation="flat" headLine>
      <Chart variant="line" height={180} table={false} title="Net change by week" periods={WEEKS.map(({ label, short }) => ({ label, short }))}
        series={[{ id: 'net', name: 'Net change', tone: 'accent', values: net }]} format={eur} formatAxis={eurAxis} />
    </Card>
  </div>;
}
