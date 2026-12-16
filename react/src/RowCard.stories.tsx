import type { Meta, StoryObj } from '@storybook/react';
import { RowCard, RowCardList } from './RowCard';
import { Badge } from './primitives/Badge';
import { Button } from './primitives/Button';
import { Card } from './primitives/Card';
import { TextField } from './Field';

const meta: Meta = {
  id: 'react-row-card',
  title: 'Components/Row card',
  parameters: { layout: 'fullscreen', viewport: { options: {
    phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
    tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
    laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    large: { name: 'Large screen', styles: { width: '1920px', height: '1080px' }, type: 'desktop' },
  } } },
};
export default meta;

const half = { maxInlineSize: 'calc(var(--measure) / 2)' } as const;

const PayoutMethodsPage = () => <main className="ui-app__main">
  <h1>Add a payout method</h1>
  <div className="ui-app__body">
    <RowCardList label="Payout methods">
      <RowCard icon="bank" href="#bank" title="Bank transfer" line="Arrives in 1 to 2 working days." badge={<Badge variant="success">Lowest fee</Badge>} />
      <RowCard icon="card" href="#card" title="Card" line="Arrives in minutes. The fee is 1.5%." />
      <RowCard icon="wallet" href="#wallet" title="Wallet" />
      <RowCard icon="globe" title="International transfer" unavailable="Verify your company to use this method." />
    </RowCardList>
  </div>
</main>;

const PayoutMethods: StoryObj = { render: () => <PayoutMethodsPage /> };
const at = (value: 'phone' | 'tablet' | 'laptop' | 'large'): StoryObj => ({ ...PayoutMethods, globals: { viewport: { value, isRotated: false } } });

export const PayoutMethodsPhone = at('phone');
export const PayoutMethodsTablet = at('tablet');
export const PayoutMethodsLaptop = at('laptop');
export const PayoutMethodsLarge = at('large');

export const OneRowUnderAForm: StoryObj = {
  render: () => <main className="ui-app__main">
    <h1>Add a bank account</h1>
    <div className="ui-app__body">
      <Card elevation="flat">
        <form className="ui-stack" onSubmit={(event) => event.preventDefault()}>
          <div style={half}><TextField label="Account holder" defaultValue="Northwind Trading" /></div>
          <div style={half}><TextField label="IBAN" placeholder="ES00 0000 0000 0000 0000 0000" /></div>
          <div><Button variant="primary" type="submit">Save</Button></div>
        </form>
      </Card>
      <RowCardList label="Other ways">
        <RowCard icon="plug" href="#connect" title="Connect your bank" line="Sign in to your bank, and the details come in." />
      </RowCardList>
    </div>
  </main>,
};

export const LongText: StoryObj = {
  render: () => <main className="ui-app__main">
    <h1>Add a payout method</h1>
    <div className="ui-app__body">
      <RowCardList label="Payout methods">
        <RowCard icon="bank" href="#long" title="Bank transfer to an account in a different country and currency"
          line="Arrives in 3 to 5 working days. The day depends on the currency and on the bank of the person who gets the money."
          badge={<Badge variant="success">Lowest fee</Badge>} />
      </RowCardList>
    </div>
  </main>,
  globals: { viewport: { value: 'phone', isRotated: false } },
};
