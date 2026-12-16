import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { RangeSlider } from './RangeSlider';
import { Crossfade } from './Crossfade';
import { KeyValueList } from './KeyValueList';
import { Card } from './primitives/Card';

const meta: Meta<typeof RangeSlider> = {
  title: 'Components/Range slider', component: RangeSlider, id: 'react-range-slider',
  parameters: {
    layout: 'padded',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
  },
};
export default meta;

const MIN = 10000;
const MAX = 250000;
const STEP = 1000;
const TIERS = [{ from: 50000, rate: 3.5 }, { from: 150000, rate: 4 }];
const euro = (value: number) => `€${Math.round(value).toLocaleString('en-US')}`;
const rateOf = (balance: number) => TIERS.reduce((rate, tier) => (balance >= tier.from ? tier.rate : rate), 3);
const earnings = (balance: number) => balance * rateOf(balance) / 100;

function Balance({ start, disabled }: { start: number; disabled?: boolean }) {
  const [balance, setBalance] = useState(start);
  return <Card title="See what a higher balance earns" elevation="soft">
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      <RangeSlider label="Balance" min={MIN} max={MAX} step={STEP} value={balance} onChange={setBalance} disabled={disabled}
        format={euro} valueText={value => `${euro(value)}, estimated earnings ${euro(earnings(value))} in a year`}
        hint={disabled ? 'Open a savings account to see an estimate.' : undefined} />
      <KeyValueList form="strong" rows={[
        { label: 'Highest yield', value: <Crossfade value={`${rateOf(balance).toFixed(1)}%`} /> },
        { label: 'Estimated earnings', value: `${euro(earnings(balance))} a year` },
      ]} />
    </div>
  </Card>;
}

export const Estimate: StoryObj = { render: () => <Balance start={MIN} /> };
export const Disabled: StoryObj = { render: () => <Balance start={MIN} disabled /> };
export const States: StoryObj = {
  render: function States() {
    const [value, setValue] = useState(90000);
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)', maxWidth: 'var(--measure)' }}>
      <RangeSlider label="Balance" min={MIN} max={MAX} step={STEP} value={value} onChange={setValue} format={euro} />
      <RangeSlider label="Balance, label hidden" hideLabel min={MIN} max={MAX} step={STEP} value={value} onChange={setValue} format={euro} />
      <RangeSlider label="Balance, disabled" disabled min={MIN} max={MAX} step={STEP} value={value} onChange={setValue} format={euro} />
    </div>;
  },
};

const at = (value: 'phone' | 'tablet' | 'laptop') => ({ ...Estimate, globals: { viewport: { value, isRotated: false } } });

export const EstimatePhone = at('phone');
export const EstimateTablet = at('tablet');
export const EstimateLaptop = at('laptop');
