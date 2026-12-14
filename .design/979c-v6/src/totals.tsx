import { Card, Chart, StatBand } from '../../../react/src';
import { Amount, eur, eurAxis, sums, type Tx } from './shared';

const WEEKS = [{ from: 2, label: '2 to 8 Nov', short: '2 Nov' }, { from: 9, label: '9 to 15 Nov', short: '9 Nov' }, { from: 16, label: '16 to 22 Nov', short: '16 Nov' },
  { from: 23, label: '23 to 29 Nov', short: '23 Nov' }, { from: 30, label: '30 Nov', short: '30 Nov' }];


export function Band({ rows, selected = ['Net change', 'Money in', 'Money out'] }: { rows: Tx[]; selected?: string[] }) {
  const { moneyIn, moneyOut, net } = sums(rows);
  return <StatBand variant="band" label="Totals, November 2026" stats={[
    { label: 'Net change', value: <Amount value={net} /> },
    { label: 'Money in', value: <Amount value={moneyIn} /> },
    { label: 'Money out', value: <Amount value={moneyOut} /> },
  ].filter(stat => selected.includes(stat.label))} />;
}

export function Charts({ rows, selected = ['Net change'], title = 'Transactions by week' }: { rows: Tx[]; selected?: string[]; title?: string }) {
  const totals = sums(rows);
  const options = [
    { label: 'Net change', total: totals.net, tone: 'accent' as const },
    { label: 'Money in', total: totals.moneyIn, tone: 'accent-soft' as const },
    { label: 'Money out', total: totals.moneyOut, tone: 'neutral' as const },
  ];
  const series = options.filter(({ label }) => selected.includes(label)).map(({ label, total, tone }) => {
    let running = 0;
    const values = WEEKS.map((week, index) => {
      const end = WEEKS[index + 1]?.from ?? 31;
      running += rows.filter(row => row.day >= week.from && row.day < end)
        .filter(row => label === 'Net change' || (label === 'Money in' ? row.amount > 0 : row.amount < 0))
        .reduce((sum, row) => sum + row.amount, 0);
      return running;
    });
    return { id: label.replaceAll(' ', '-').toLowerCase(), name: `${label} ${eur(total)}`, tone, values };
  });
  return <div className="proto-charts"><Card title={title} elevation="flat" headLine>
    <Chart className="proto-comparison" variant="line" height={180} table={false} legend title={title}
      periods={WEEKS.map(({ label, short }) => ({ label, short }))} series={series} format={eur} formatAxis={eurAxis} />
  </Card></div>;
}
