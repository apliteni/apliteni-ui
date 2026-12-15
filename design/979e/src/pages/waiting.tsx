import { useState } from 'react';
import { Badge, Card, CardSection } from '../../../../react/src';
import { Page, mount } from '../shared';

const steps = ['Business details', 'Bank connection', 'Account review', 'Identity check', 'Start payouts'];
const states = ['Done', 'Current', 'Waiting for provider', 'Blocked', 'To do'];
const details = ['Details received.', 'Checking the bank connection.', 'Waiting for Harbor Bank to approve the account.', 'The identity document is missing.', 'Starts after the account review and identity check.'];
function App() {
  const [selected, select] = useState(2);
  const variant = PROTO.variant;
  const choices = <ol className="ui-stack proto-wait-list" aria-label="Setup steps">{steps.map((step, index) => <li key={step}>
    <button type="button" className={`ui-nav__item proto-wait-choice${index === selected ? ' is-active' : ''}`} onClick={() => select(index)} aria-pressed={index === selected}>
      <span>{step}</span><Badge>{states[index]}</Badge>
    </button>
  </li>)}</ol>;
  const detail = <section aria-live="polite"><h2 className="ui-card__section-title">{steps[selected]}</h2><p>{details[selected]}</p></section>;
  return <Page title="Track payout setup">
    {variant === 'a' && <Card><CardSection>{choices}</CardSection><CardSection>{detail}</CardSection></Card>}
    {variant === 'b' && <Card><CardSection><div className="proto-wait-split">{choices}{detail}</div></CardSection></Card>}
    {variant === 'c' && <div className="ui-stack">{detail}{choices}</div>}
  </Page>;
}
mount(App);
