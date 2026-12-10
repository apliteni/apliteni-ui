import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Chart } from './Chart';
import type { ChartFlow, ChartFlowOrder } from './chart-flow';
import { Card } from './primitives/Card';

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

/** The flow props the owner asked to tune in Storybook, one control each. */
type FlowArgs = {
  title: string;
  figure: string;
  order: ChartFlowOrder;
  maxNodes: number;
  otherLabel: string;
  nodeWidth: number;
  nodeGap: number;
  table: boolean;
  selectable: boolean;
};

/** The playground chart: every prop has a control, so the owner can try the
 *  orders, the node cap, the Other name and the node size at once. */
function FlowDemo(props: FlowArgs) {
  const [node, setNode] = useState<string | null>(null);
  return (
    <Card title="Money flow, November 2026">
      <Chart variant="flow" flows={FLOWS} format={eur} title={props.title} figure={props.figure}
        order={props.order} maxNodes={props.maxNodes} otherLabel={props.otherLabel}
        nodeWidth={props.nodeWidth} nodeGap={props.nodeGap} table={props.table}
        selectable={props.selectable} selected={node}
        onSelect={props.selectable ? setNode : undefined} />
    </Card>
  );
}

const meta: Meta<typeof FlowDemo> = {
  id: 'react-chart-flow',
  title: 'Components/Chart flow',
  component: FlowDemo,
  excludeStories: ['FLOWS'],
  args: {
    title: 'Money flow, November 2026', figure: '€5,800', order: 'value', maxNodes: 7, otherLabel: 'Other',
    nodeWidth: 8, nodeGap: 8, table: true, selectable: false,
  },
  argTypes: {
    title: { control: 'text' },
    figure: { control: 'text' },
    order: { control: 'inline-radio', options: ['value', 'input'] },
    maxNodes: { control: { type: 'range', min: 3, max: 7, step: 1 } },
    otherLabel: { control: 'text' },
    nodeWidth: { control: { type: 'range', min: 1, max: 24, step: 1 } },
    nodeGap: { control: { type: 'range', min: 1, max: 24, step: 1 } },
    table: { control: 'boolean' },
    selectable: { control: 'boolean' },
  },
};
export default meta;
type Story = StoryObj<typeof FlowDemo>;

/** Sources on the left, uses on the right, one band per flow. Every flow prop
 *  has a control here. */
export const Flow: Story = { render: (args) => <FlowDemo {...args} /> };

/** A node is pickable when the caller asks: Enter and a click pick a source or
 *  a use, and a band is never picked. The picked node and its bands light up. */
export const FlowSelectable: Story = {
  render: function FlowSelectableStory() {
    const [node, setNode] = useState<string | null>(null);
    return (
      <Card title="Money flow, November 2026" sub="Pick a source or a use to drill into">
        <Chart variant="flow" title="Money flow, November 2026, selectable"
          flows={FLOWS} format={eur} figure="€5,800" selectable selected={node} onSelect={setNode} />
      </Card>
    );
  },
};
