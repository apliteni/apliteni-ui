import { useId } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { StatBand, type StatBandProps } from './primitives/StatBand';

// A band folds by its own width, and a centred canvas gives it none.
const meta: Meta = { id: 'react-stat-band', title: 'Components/Stat band', parameters: { layout: 'padded' } };
export default meta;

const STATS: StatBandProps['stats'] = [
  { label: 'Income', value: <a href="#income">€ 6,459,401</a>, delta: { value: '+47.1%', tone: 'good' } },
  { label: 'Cost', value: '€ 4,127,880', delta: { value: '+12.4%', tone: 'bad' } },
  { label: 'Net cashflow', value: '+€ 2,331,521', delta: { value: '+168.0%' } },
  { label: 'Unclassified', value: '€ 84,210', delta: { value: '−61.8%', tone: 'good' } },
];
const BASIS = 'vs. previous 12 months';

// Each change shows the basis in its tooltip, and points at the same words for a screen
// reader. A change with a basis of its own keeps it.
function BasedBand({ stats, ...band }: StatBandProps) {
  const basisId = useId();
  return <>
    <p className="ui-sr" id={basisId}>{BASIS}</p>
    <StatBand {...band} basisId={basisId} stats={stats.map(figure => (
      figure.delta ? { ...figure, delta: { tooltip: BASIS, ...figure.delta } } : figure))} />
  </>;
}

// A figure's value can be a link to its drill-down, which the HTML factory cannot take.
// Tiles is the default, so it is the story that names no variant.
export const Tiles: StoryObj = { render: () => <BasedBand stats={STATS} /> };
export const Band: StoryObj = { render: () => <BasedBand stats={STATS} variant="band" /> };
export const Open: StoryObj = { render: () => <BasedBand stats={STATS} variant="open" /> };

// Three seven-digit amounts in one card. On a phone the band keeps them in one row: the
// value steps down one rank at a time, and only at 19rem or below does it stack. #865
export const ThreeFigures: StoryObj = {
  render: () => <StatBand variant="band" label="Annual cash flow" stats={[
    { label: 'Income', value: '€2,315,750' },
    { label: 'Spend', value: '€1,031,250' },
    { label: 'Net', value: '€1,284,500' },
  ]} />,
};

// Three eight-digit amounts, each against its own budget, in an open band too narrow for
// one row of them, as in a column beside a rail. The band stacks all three, not two and one. #944
export const LongFigures: StoryObj = {
  render: () => (
    <div style={{ maxWidth: '52rem' }}>
      <StatBand variant="open" label="Year to date" stats={[
        { label: 'Revenue', value: '€25,088,516', delta: { value: '+18.4%', tone: 'good', basis: 'against the 2026 budget of €21.2M' } },
        { label: 'Expenses', value: '€62,059,681', delta: { value: '+9.1%', tone: 'bad', basis: 'against the 2026 budget of €56.9M' } },
        { label: 'Net', value: '−€36,971,165', delta: { value: '−42.0%', tone: 'bad', basis: 'against the 2026 budget of −€26.0M' } },
      ]} />
    </div>
  ),
};

// A caption earns the row a change would have taken only by giving a unit, a
// period or a limit the figure cannot: a rate could be of income or of orders.
// Gross margin names its own denominator, so it takes none.
export const Caption: StoryObj = {
  render: () => (
    <BasedBand
      stats={[
        { label: 'Gross margin', value: '36.1%', delta: { value: '+1.2 pts', tone: 'good' } },
        { label: 'Income', value: '€ 6,459,401', delta: { value: '+47.1%', tone: 'good' } },
        { label: 'Refunds', value: '2.4%', caption: 'of income', delta: { value: '+0.3 pts', tone: 'bad' } },
        { label: 'Unclassified', value: '1.3%', caption: 'of income' },
      ]}
    />
  ),
};

// The row is one line, so words past the figure's width are clipped there. A
// caption is kept short enough to read; a change's own comparison can outrun a
// narrow tile, so it carries a `tooltip` the kit Tooltip opens on hover, on
// keyboard focus and on touch.
export const CaptionLength: StoryObj = {
  render: () => (
    <BasedBand
      stats={[
        { label: 'Gross margin', value: '36.1%', delta: { value: '+1.2 pts', tone: 'good' } },
        { label: 'Refunds', value: '2.4%', caption: 'of income, net of disputes', delta: { value: '+0.3 pts', tone: 'bad' } },
        {
          label: 'Unclassified',
          value: '1.3%',
          caption: 'of income',
          delta: { value: '−0.7 pts', tone: 'good', basis: 'against the 2% target', tooltip: '−0.7 points against the 2% target' },
        },
        { label: 'Cost', value: '€ 4,127,880', delta: { value: '+12.4%', tone: 'bad' } },
      ]}
    />
  ),
};

// A figure with nothing to compare shows its value and stops: Artur marked the
// row that said "No earlier figure" with "Noise?" on 2026-10-02, and beside
// figures that do carry a change that sentence earns no room. Why there is
// nothing to compare is the caller's to say, in a caption, or to leave unsaid.
export const NothingToCompare: StoryObj = {
  render: () => (
    <BasedBand
      stats={[
        STATS[1],
        { label: 'New entity', value: '€ 12,040', caption: 'since 1 March', delta: { value: null } },
        { label: 'Refunds', value: '€ 0', delta: { value: null } },
      ]}
    />
  ),
};

export const Meter: StoryObj = {
  render: () => (
    <StatBand label="Plan usage" stats={[
      { label: 'Spend this month', value: '€3,120', caption: '62% of €5,000', meter: { value: 3120, limit: 5000 } },
      { label: 'Storage', value: '47.5 GB', caption: '95% of 50 GB', meter: { value: 47.5, limit: 50, tone: 'warn' } },
      { label: 'Seats', value: '27', caption: '2 over 25', meter: { value: 27, limit: 25, tone: 'bad' } },
      { label: 'API calls', value: '0', caption: '0% of 10,000', meter: { value: 0, limit: 10000 } },
    ]} />
  ),
};

export const MeterBand: StoryObj = {
  render: () => (
    <StatBand variant="band" label="Plan usage" stats={[
      { label: 'Spend', value: '€3,120', caption: '62% of €5,000', meter: { value: 3120, limit: 5000 } },
      { label: 'Storage', value: '47.5 GB', caption: '95% of 50 GB', meter: { value: 47.5, limit: 50, tone: 'warn' } },
      { label: 'Seats', value: '27', caption: '2 over 25', meter: { value: 27, limit: 25, tone: 'bad' } },
    ]} />
  ),
};
