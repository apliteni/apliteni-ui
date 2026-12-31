// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { GuidelinePage, Raw, TipPicture, noop } from '../_guideline';
import { Badge } from '../../react/src/primitives/Badge';
import { Button } from '../../react/src/primitives/Button';
import { Card } from '../../react/src/primitives/Card';
import { StatBand, type StatBandProps } from '../../react/src/primitives/StatBand';
import { KeyValueList } from '../../react/src/KeyValueList';
import { FilterBar } from '../../react/src/FilterBar';
import { Chart, type ChartLookSeries } from '../../react/src/Chart';
import { BalanceCard, BalanceTableCard, CARD_CSS, LineCard, MONTHS as HALF, MonthBlock, MonthChart, MonthTable, NET_BY_MONTH, Period, SAVINGS, kEur, netK, periodsOf } from './_chart-cards';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_charts.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { sparkline as trendLine } from '../lib/sparkline.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { CASH_BALANCE, COLLECTIONS, EXPENSES, MONTHS, REFUNDS, REVENUE, bars, eur, pointOf, sparkline } from '../_chart.js';

const content = await loadGuideline('charts.md', new URL('../../guidelines/charts.md', import.meta.url));

/* ---- Figures ------------------------------------------------------------- */

const Stage = ({ children }: { children: ReactNode }) => <div className="gs-stage">{children}</div>;
const BASIS = 'against the previous 12 months';
// A change with a basis of its own keeps it, and takes no tooltip.
const Band = ({ id, stats, children }: { id: string; stats: StatBandProps['stats']; children?: ReactNode }) => <Stage>
  <p className="ui-sr" id={`${id}-basis`}>{BASIS}</p>
  <StatBand id={id} basisId={`${id}-basis`} stats={stats.map(figure => (
    figure.delta && !figure.delta.basis ? { ...figure, delta: { tooltip: BASIS, ...figure.delta } } : figure))} />
  {children}
</Stage>;
// The first change's tooltip, held open where its wiring puts it: centred over the change and
// kept inside the stage, as the wiring keeps it inside the view. Placed again when a width moves it.
const OpenTip = ({ label }: { label: string }) => {
  const box = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const stage = box.current?.closest('.gs-stage');
    const mark = stage?.querySelector('.ui-stat__delta .ui-tip-host > .ui-focusable');
    if (!stage || !mark) return;
    const place = () => {
      const s = stage.getBoundingClientRect(), m = mark.getBoundingClientRect();
      const half = (box.current?.querySelector<HTMLElement>('.ui-tip')?.offsetWidth ?? 0) / 2;
      const centre = m.left + m.width / 2 - s.left - stage.clientLeft;
      setAt({ x: Math.max(half, Math.min(centre, stage.clientWidth - half)), y: m.top - s.top - stage.clientTop });
    };
    place();
    if (typeof ResizeObserver !== 'function') return;
    const seen = new ResizeObserver(place);
    [stage, mark].forEach(el => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  return <span ref={box}>{at && <TipPicture label={label} x={at.x} y={at.y} />}</span>;
};
// Monthly sales in thousands of euros, the year to date.
const SALES = [52.1, 53.4, 52.8, 55.0, 56.2, 55.9, 57.8, 58.4, 58.0, 59.6, 60.3, 61.9];
type Tone = 'good' | 'bad';
const toned = (id: string, tones: (Tone | undefined)[]) => <Band id={id} stats={[
  { label: 'Income', value: '€ 64,594', delta: { value: '+47.1%', tone: tones[0] } },
  { label: 'Cost', value: '€ 41,279', delta: { value: '+12.4%', tone: tones[1] } },
  { label: 'Net cashflow', value: '+€ 23,315', delta: { value: '+168.0%', tone: tones[2] } },
  { label: 'Unclassified', value: '€ 842', delta: { value: '−61.8%', tone: tones[3] } },
]} />;
const COLLECTED: StatBandProps['stats'] = [
  { label: 'Collected', value: '€ 284,600', delta: { value: '+8.2%' } },
  { label: 'Refunds', value: '€ 18,200', delta: { value: '−4.3%' } },
];

/* ---- Chart cards ----------------------------------------------------------- */

// The head the trend-in-head Do draws: the six months' total, a range picker
// and the change against the six months before, with its basis in the tooltip.
const RANGES = [{ value: '3', label: 'Last 3 months' }, { value: '6', label: 'Last 6 months' }];
const CASH_BY_MONTH = [210, 260, 230, 290, 250, 305];
const CASH_TREND = { value: '+45k €', basis: 'Compared with 1,500k € in the 6 months before' };
const cashChart = (title: string, head: boolean) => <Chart variant="bars" title={title}
  {...(head ? { figure: '1,545k €', trend: CASH_TREND, ranges: RANGES, range: '6', onRangeChange: noop } : {})}
  periods={periodsOf(HALF)} series={[{ id: 'cash', name: 'Cash collected', values: CASH_BY_MONTH, tone: 'accent' }]}
  format={netK} table={false} />;
const HeadCard = ({ onPlot = false }: { onPlot?: boolean }) => <Card title="Cash collected">
  {onPlot
    ? <div className="gd-on-plot">{cashChart('Cash collected by month, first half of the year, trend on the plot', false)}
      <span className="gd-plot-trend ui-chart__trend">{CASH_TREND.value}</span></div>
    : cashChart('Cash collected by month, first half of the year, trend in the head', true)}
</Card>;

// The kit's line chart, in thousands of euros. Each rule draws its own lines.
const BALANCE_SERIES: ChartLookSeries[] = [
  { id: 'balance', name: 'Balance', tone: 'accent', values: [22, 29, 25, 37, 33, 46] },
  { id: 'target', name: 'Target', tone: 'accent-soft', values: [24, 26, 28, 30, 32, 34] },
];
// Two past years over one half year: the shape is the point, and no one value is.
const SEASON_SERIES: ChartLookSeries[] = [
  { id: 'y2024', name: '2024', tone: 'accent-soft', values: [15.1, 15.8, 17.2, 16.6, 18.0, 18.9] },
  { id: 'y2025', name: '2025', tone: 'accent', values: [16.4, 17.0, 18.8, 18.1, 19.7, 20.6] },
];
const HALF_YEAR = HALF.map(month => ({ label: month, short: month }));
const ONLINE_SERIES: ChartLookSeries[] = [
  { id: 'online', name: 'Online', tone: 'accent', values: [18, 31, 24, 42, 37, 49] },
  { id: 'plan', name: 'Plan', tone: 'accent-soft', values: [20, 24, 28, 32, 36, 40] },
];
const STORE_SERIES: ChartLookSeries[] = [
  { id: 'stores', name: 'Stores', tone: 'accent', values: [48, 43, 51, 39, 45, 35] },
  { id: 'plan', name: 'Plan', tone: 'accent-soft', values: [46, 45, 44, 43, 42, 41] },
];
const ALL_SERIES: ChartLookSeries[] = [...ONLINE_SERIES,
  { ...STORE_SERIES[0], tone: 'warn' }, { ...STORE_SERIES[1], id: 'store-plan', name: 'Store plan', tone: 'info' }];

// The narrow-card months chart for the bar-labels rule: one fabricated net per
// region. The Do prints each full name above its bar in the rows look (#906). The
// Don't leaves the column names at their first word, which repeats. Both halves
// keep the same phone card width, so the one difference is the name.
const REGION_LABELS = ['North region revenue', 'South region revenue', 'North region refunds',
  'South region refunds', 'North region balance', 'South region balance'];
const REGION_NET = [48.2, 39.1, -6.4, -7.1, 41.8, 32.0];
const RegionNetCard = ({ rows = false }: { rows?: boolean }) => (
  <div style={{ maxWidth: 'var(--panel-sm)' }}>
    <Card title="Net by region" level={3}>
      <Chart title={rows ? 'Net by region, six rows, full names' : 'Net by region, six bars, first words'}
        look={rows ? 'rows' : 'columns'}
        periods={REGION_LABELS.map((label) => ({ label, compare: false }))}
        series={[{ id: 'net', name: 'Net', values: REGION_NET, tone: 'info' }]} format={kEur} />
    </Card>
  </div>
);

const AHEAD = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb'];
const AHEAD_REVENUE = [430, 455, 448, 472, 310, 495, 510, 488];
const AheadCard = ({ ghost }: { ghost: boolean }) => <Card title="Revenue" level={3}>
  <Chart title={ghost ? 'Revenue by month, three projected months as ghosts' : 'Revenue by month, every month solid'}
    periods={AHEAD.map((month, i) => ({ label: `${month} ${i < 6 ? 2026 : 2027}`, short: month,
      ...(i === 4 ? { estimated: 'incomplete' as const } : i > 4 && ghost ? { estimated: 'projected' as const } : {}) }))}
    series={[{ id: 'revenue', name: 'Revenue', values: AHEAD_REVENUE, tone: 'accent' }]} format={netK} table={false} />
</Card>;

// Ten weeks of made-up orders per day, Monday first, with the readout open on one day.
const GRID_START = Date.UTC(2026, 8, 7);
const DAY = 86_400_000;
const ORDERS = Array.from({ length: 70 }, (_, i) => (i % 7 > 4 ? i % 3 : (i * 7) % 11 + (i % 5)));
const OPEN_DAY = 52;
const ORDERS_TOTAL = ORDERS.reduce((sum, count) => sum + count, 0);
const CELL = 16, STEP = 24, GRID_X = 36, GRID_Y = 20, RING = 3;
const shade = (count: number) => (count === 0 ? 0 : Math.min(4, Math.ceil(count / 4)));
const dateOf = (i: number) => new Date(GRID_START + i * DAY);
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const FULL_DAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const DayGridCard = ({ legend = false }: { legend?: boolean }) => {
  const weeks = ORDERS.length / 7;
  const monthOf = (week: number) => MONTH.format(dateOf(week * 7));
  const openX = GRID_X + Math.floor(OPEN_DAY / 7) * STEP, openY = GRID_Y + (OPEN_DAY % 7) * STEP;
  return <Card title="Orders per day" level={3}><p className="gh-figure">{ORDERS_TOTAL} orders</p>
    <Host>
      <svg className="ch-chart" width={GRID_X + weeks * STEP} height={GRID_Y + 7 * STEP} role="img"
        aria-label={`Orders per day, 10 weeks from 7 September 2026, ${ORDERS_TOTAL} orders in total${legend ? ', with a key' : ''}`}>
        {Array.from({ length: weeks }, (_, week) => (week === 0 || monthOf(week) !== monthOf(week - 1))
          && <text key={week} className="gg-name" x={GRID_X + week * STEP} y={12}>{monthOf(week)}</text>)}
        {[['Mon', 0], ['Wed', 2], ['Fri', 4]].map(([name, row]) =>
          <text key={name} className="gg-name" x={0} y={GRID_Y + Number(row) * STEP + 12}>{name}</text>)}
        {ORDERS.map((count, i) => <rect key={i} className={`gg-day gg-day--${shade(count)}`}
          x={GRID_X + Math.floor(i / 7) * STEP} y={GRID_Y + (i % 7) * STEP} width={CELL} height={CELL} rx={3} />)}
        <rect className="gg-open" x={openX - RING} y={openY - RING} width={CELL + 2 * RING} height={CELL + 2 * RING} rx={6} />
      </svg>
      <TipPicture label={FULL_DAY.format(dateOf(OPEN_DAY))} value={`${ORDERS[OPEN_DAY]} orders`}
        x={openX + CELL / 2} y={openY - RING} />
    </Host>
    {legend && <div className="gg-key">Less{[0, 1, 2, 3, 4].map(step =>
      <svg key={step} width={CELL} height={CELL} aria-hidden="true"><rect className={`gg-day gg-day--${step}`} width={CELL} height={CELL} rx={3} /></svg>)}More</div>}
  </Card>;
};

/* ---- Readouts ------------------------------------------------------------- */

const HOT = 10;
type Text = { label: string; value: string; detail: string };
const Host = ({ children }: { children: ReactNode }) => <div className="ui-tip-host gh-host" style={{ width: 'max-content' }}>{children}</div>;

// The KPI card from the finance portal's overview, and the card under it: the
// one that moves when a readout is written into the first.
const Kpis = ({ chart }: { chart: ReactNode }) => <div className="gh-stack">
  <Card title="Revenue" level={3}><p className="gh-figure">{eur(REVENUE[REVENUE.length - 1])}</p>{chart}</Card>
  <Card title="Expenses" level={3}><p className="gh-figure">{eur(EXPENSES[EXPENSES.length - 1])}</p></Card>
</div>;
const OverlayDo = () => {
  const s = sparkline({ hot: HOT });
  const p = s.at(HOT);
  return <Kpis chart={<Host><Raw html={s.svg} /><TipPicture {...pointOf(REVENUE, HOT)} figure x={p.x} y={p.top} /></Host>} />;
};
const OverlayDont = () => {
  const { label, value, detail }: Text = pointOf(REVENUE, HOT);
  return <Kpis chart={<><Raw html={sparkline({ hot: HOT }).svg} /><p className="gh-inline">{`${label}: ${value}, ${detail}`}</p></>} />;
};

const Clipped = ({ placement }: { placement: 'top' | 'bottom' }) => {
  const b = bars({ values: REFUNDS, hot: HOT, label: 'Refunds by month, last 12 months' });
  const p = b.at(HOT);
  return <div className="gh-clip"><Host><Raw html={b.svg} />
    <TipPicture {...pointOf(REFUNDS, HOT)} placement={placement} x={p.x} y={p.top} /></Host></div>;
};

const BalanceOpen = ({ text = pointOf(CASH_BALANCE, HOT) }: { text?: Text }) => {
  const s = sparkline({ values: CASH_BALANCE, hot: HOT, label: 'Cash balance, last 12 months' });
  const p = s.at(HOT);
  return <div className="gh-room gh-room--tall"><Host><Raw html={s.svg} /><TipPicture {...text} figure x={p.x} y={p.top} /></Host></div>;
};

// A touch screen has no hover: the do half opens on the tap, the don't half waits
// for a hover that never comes.
const Tapped = ({ open }: { open: boolean }) => {
  const b = bars({ values: COLLECTIONS, hot: open ? HOT : -1, label: 'Collections by month, last 12 months' });
  const p = b.at(HOT);
  return <div className="gh-room gh-room--tall"><Host><Raw html={b.svg} />
    {open && <TipPicture {...pointOf(COLLECTIONS, HOT)} x={p.x} y={p.top} />}</Host>
    <div className="gl-cursor">{open ? 'Finger tapped October, tap again to close' : 'Finger tapped October, nothing opens'}</div></div>;
};

// A year of made-up daily revenue, drawn as one line with no figure beside it.
const DAILY = Array.from({ length: 365 }, (_, i) => 1300 + 220 * Math.sin(i / 9) + 160 * Math.sin(i / 2.3) + i * 0.8);
const dailyLine = () => {
  const w = 260, h = 64, lo = Math.min(...DAILY), hi = Math.max(...DAILY);
  const pts = DAILY.map((v, i) => `${(i * w / (DAILY.length - 1)).toFixed(1)} ${(4 + (hi - v) / (hi - lo) * (h - 8)).toFixed(1)}`);
  const line = `M${pts.join(' L')}`;
  return `<svg class="ch-chart" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Revenue per day, last 365 days">`
    + `<path class="ch-area" d="${line} L${w} ${h} L0 ${h} Z"></path><path class="ch-line" d="${line}"></path></svg>`;
};
const top = EXPENSES.indexOf(Math.max(...EXPENSES));
const low = EXPENSES.indexOf(Math.min(...EXPENSES));
const Reachable = () => {
  const b = bars({ values: EXPENSES, hot: HOT, label: 'Expenses by month, last 12 months' });
  const p = b.at(HOT);
  return <Card title="Expenses" level={3}><p className="gh-figure">{eur(EXPENSES[EXPENSES.length - 1])}</p>
    <div className="gh-room"><Host><Raw html={b.svg} /><TipPicture {...pointOf(EXPENSES, HOT)} x={p.x} y={p.top} /></Host></div>
    <KeyValueList rows={[
      { label: 'Highest', value: `${eur(EXPENSES[top])} in ${MONTHS[top]}` },
      { label: 'Lowest', value: `${eur(EXPENSES[low])} in ${MONTHS[low]}` },
    ]} />
    <div className="gl-cursor">Finger tapped October</div></Card>;
};
const HoverOnly = () => <Card title="Revenue" level={3}><Raw html={dailyLine()} />
  <div className="gl-cursor">Each day’s value only under the pointer</div></Card>;

const FOUR = { months: HALF.slice(0, 4), net: NET_BY_MONTH.slice(0, 4) };
const REPORT_FILTERS = [
  { id: 'region', label: 'Region', items: [{ label: 'Any region', value: '' }, ...['Northern', 'Southern', 'Eastern', 'Western'].map(region => ({ label: region, value: region }))] },
  { id: 'currency', label: 'Currency', items: [{ label: 'Any currency', value: '' }, { label: 'EUR', value: 'EUR' }, { label: 'USD', value: 'USD' }] },
];
const NetReport = () => <section className="gd-report" aria-labelledby="gd-report-title">
  <h3 className="ui-page-title" id="gd-report-title">Net settled</h3>
  <div className="ui-toolbar ui-toolbar--split">
    <FilterBar filters={REPORT_FILTERS} label="Net settled filters" clearLabel="Clear all" onClear={noop} onChange={noop} />
    <Button icon="download" iconOnly>Export rows</Button>
  </div>
  <Card><MonthChart {...FOUR} span="first four months of the year" chartLabel="report page" /></Card>
  <Card><div className="ui-table-scroll gd-fit" role="region" aria-label="Net settled by month, report table" tabIndex={0}><MonthTable {...FOUR} /></div></Card>
</section>;

const specimens = [
  { id: 'a-band-not-a-card',
    do: () => <Band id="gs-band-do" stats={[
      { label: 'Sales', value: '€ 712,400', delta: { value: '+16.4%' }, trend: <Raw html={trendLine(SALES, 'Sales, last 12 months')} /> },
      { label: 'Refunds', value: '€ 23,800', delta: { value: '−3.2%' } },
    ]} />,
    dont: () => <Stage><Card>
      <div className="ui-eyebrow">Sales</div><div className="ui-card__title">€ 712,400</div><Badge>+16.4%</Badge>
    </Card></Stage> },
  { id: 'tone-not-direction',
    do: () => toned('gs-tone-do', ['good', 'bad', undefined, 'good']),
    dont: () => toned('gs-tone-dont', ['good', 'good', 'good', 'bad']) },
  { id: 'say-the-basis',
    do: () => <Band id="gs-basis-do" stats={[...COLLECTED,
      { label: 'Fees', value: '€ 9,400', delta: { value: '+2.1%', basis: 'against plan' } }]}><OpenTip label={BASIS} /></Band>,
    dont: () => <Stage><StatBand id="gs-basis-dont" stats={[...COLLECTED,
      { label: 'Fees', value: '€ 9,400', delta: { value: '+2.1%' } }]} /></Stage> },
  // The switch and the chart are optional: a card with one view shows it alone.
  { id: 'chart-table-switch',
    do: () => <div className="gd-stage">
      <MonthBlock view="chart" chartLabel="chart view" months={HALF.slice(0, 4)} net={NET_BY_MONTH.slice(0, 4)} span="first four months of the year" />
      <BalanceCard data={SAVINGS} table={false} chartLabel="chart alone" />
      <BalanceTableCard data={SAVINGS} />
      <NetReport />
    </div>,
    dont: () => <div className="gd-stage"><Card title="Net settled by month" level={3}><div className="gd-chart"><MonthChart chartLabel="stacked, no switch" /></div><MonthTable /></Card></div> },
  // The Do's card owns its range. The Don't adds the page's period over the same
  // card, so two controls set one range and can disagree.
  { id: 'no-range-on-chart',
    do: () => <div className="gd-stage"><BalanceCard chartLabel="own period menu" /></div>,
    dont: () => <div className="gd-stage"><Period /><BalanceCard chartLabel="page and card periods" /></div> },
  { id: 'trend-in-head', do: () => <div className="gd-stage"><HeadCard /></div>, dont: () => <div className="gd-stage"><HeadCard onPlot /></div> },
  { id: 'value-not-legend',
    do: () => <div className="gd-stage"><LineCard title="Balance against target" series={BALANCE_SERIES} legend chartLabel="with values" />
      <LineCard title="Seasonal spend" series={SEASON_SERIES} look="thin" legend span="first half of each year" periods={HALF_YEAR} /></div>,
    dont: () => <div className="gd-stage"><LineCard title="Balance against target" series={BALANCE_SERIES} look="thin" legend chartLabel="key only" /></div> },
  { id: 'day-grid-no-legend',
    do: () => <div className="gd-stage"><DayGridCard /></div>,
    dont: () => <div className="gd-stage"><DayGridCard legend /></div> },
  { id: 'compare-up-to-three-lines',
    do: () => <div className="gd-stage"><LineCard title="Sales against plan" series={ALL_SERIES.slice(0, 3)} legend chartLabel="three lines" /></div>,
    dont: () => <div className="gd-stage"><LineCard title="Sales and plans" series={ALL_SERIES} look="thin" legend /></div> },
  { id: 'bar-labels-distinct',
    do: () => <div className="gd-stage"><RegionNetCard rows /></div>,
    dont: () => <div className="gd-stage"><RegionNetCard /></div> },
  { id: 'ghost-projected',
    do: () => <div className="gd-stage"><AheadCard ghost /></div>,
    dont: () => <div className="gd-stage"><AheadCard ghost={false} /></div> },
  { id: 'overlay', do: () => <OverlayDo />, dont: () => <OverlayDont /> },
  { id: 'above-the-mark', do: () => <Clipped placement="bottom" />, dont: () => <Clipped placement="top" /> },
  { id: 'contents', do: () => <BalanceOpen />, dont: () => <BalanceOpen text={{
    label: 'Cash balance, all entities, EUR, including pending settlements, October 2025',
    value: eur(CASH_BALANCE[HOT]),
    detail: '−9.6% on September and +12.1% on October 2024, with 3 orders pending. '
      + 'Click the point to open the transactions.',
  }} /> },
  { id: 'on-touch', do: () => <Tapped open />, dont: () => <Tapped open={false} /> },
  { id: 'not-only-hover', do: () => <Reachable />, dont: () => <HoverOnly /> },
];

const meta: Meta = { title: 'Guidelines/Charts', parameters: { layout: 'fullscreen' } };
export default meta;

export const Charts: StoryObj = {
  name: 'Charts',
  render: () => <GuidelinePage content={content} specimens={specimens} css={`${SPEC_CSS}${CARD_CSS}`} />,
};
