import { illo } from '@apliteni/apliteni-ui';
import { Button, EmptyState } from '../../../../react/src';
import { mount, Page, useVariant } from '../shared';

const GUIDE = 'https://example.com/ledgerline/guide/first-import';
const STEPS = [
  { title: 'Connect a bank account', text: 'Ledgerline reads the payments of the account each morning.' },
  { title: 'Check each category', text: 'A rule suggests a category for each payment. You accept it or change it.' },
  { title: 'Read the totals', text: 'The totals and the charts follow the list. Nobody copies a number.' },
];
const guide = <Button variant="link" href={GUIDE}>Read the import guide</Button>;

function Intro() {
  return <main className="ui-app__main proto-page proto-intro">
    <h1>Every payment in one list</h1>
    <div className="proto-intro__art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: illo('invoices') }} />
    <ol className="proto-intro__steps">
      {STEPS.map((step, index) => <li key={step.title}>
        <h2 className="proto-intro__step">{index + 1}. {step.title}</h2>
        <p>{step.text}</p>
      </li>)}
    </ol>
    <p className="proto-intro__action">{guide}</p>
  </main>;
}

function App() {
  if (useVariant(['a', 'b']) === 'a') return <Intro />;
  return <Page title="Transactions">
    <EmptyState variant="first-run" icon="" level={2} title="No transactions yet" sub="Connect a bank account, and its payments show here." actions={guide} />
  </Page>;
}

mount(App);
