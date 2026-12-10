import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Chart } from './Chart';
import type { ChartFlow } from './chart-flow';
import { Card } from './primitives/Card';

const meta: Meta<typeof Chart> = { id: 'react-chart-flow', title: 'Components/Chart flow', component: Chart, excludeStories: ['FLOWS'] };
export default meta;

/* Money moving from four sources into nine uses, the shape #878 draws: the
   largest sources and uses stay named, the smallest join one "Other" node on
   each side, and each band takes its source's tone. All figures are fabricated. */
export const FLOWS: ChartFlow[] = [
  { source: 'Salary', use: 'Housing', value: 1650 },
  { source: 'Salary', use: 'Savings', value: 700 },
  { source: 'Salary', use: 'Taxes', value: 650 },
  { source: 'Salary', use: 'Groceries', value: 600 },
  { source: 'Salary', use: 'Transport', value: 300 },
  { source: 'Salary', use: 'Leisure', value: 200 },
  { source: 'Salary', use: 'Gifts', value: 100 },
  { source: 'Freelance', use: 'Savings', value: 300 },
  { source: 'Freelance', use: 'Taxes', value: 240 },
  { source: 'Freelance', use: 'Leisure', value: 160 },
  { source: 'Freelance', use: 'Groceries', value: 120 },
  { source: 'Freelance', use: 'Gifts', value: 110 },
  { source: 'Freelance', use: 'Bank fees', value: 90 },
  { source: 'Freelance', use: 'Transport', value: 80 },
  { source: 'Dividends', use: 'Savings', value: 200 },
  { source: 'Dividends', use: 'Leisure', value: 100 },
  { source: 'Dividends', use: 'Bank fees', value: 50 },
  { source: 'Refunds', use: 'Subscriptions', value: 120 },
  { source: 'Refunds', use: 'Bank fees', value: 30 },
];

const eur = (value: number) => `${value < 0 ? '−' : ''}€${Math.abs(value).toLocaleString('en-US')}`;

/** Sources on the left, uses on the right, one band per flow. The readout names
 *  a node's or a band's amount and its share of the whole; the table under the
 *  same switch keeps the chart's height and scrolls its rows. */
export const Flow: StoryObj = {
  render: () => (
    <Card title="Money flow">
      <Chart variant="flow" title="Money flow, November 2026" format={eur} flows={FLOWS} />
    </Card>
  ),
};

/** A node is pickable when the caller asks: Enter and a click pick a source or
 *  a use, and a band is never picked. The picked node and its bands light up. */
export const FlowSelectable: StoryObj = {
  render: function FlowSelectableStory() {
    const [node, setNode] = useState<string | null>(null);
    return (
      <Card title="Money flow" sub="Pick a source or a use to drill into">
        <Chart variant="flow" title="Money flow, November 2026, selectable"
          flows={FLOWS} format={eur} selectable selected={node} onSelect={setNode} />
      </Card>
    );
  },
};
