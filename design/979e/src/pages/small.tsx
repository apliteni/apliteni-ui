import { Button, Card, DataTable, KeyValueList, type Column } from '../../../../react/src';
import { Page, mount, useHashState } from '../shared';

type Shown = 'rest' | 'hover' | 'focus';
type Payment = { name: string; date: string; payee: string; amount: string; receipt?: string };

const PROPOSAL = PROTO.proposal ?? 'p1';
const TITLES: Record<string, string> = { p1: 'Small actions as underlined words', p2: 'Small actions as small pills' };
const STATES: Shown[] = ['rest', 'hover', 'focus'];

const GROUPS = [
  { name: 'Business', facts: [['Legal name', 'Cedar Tools Ltd'], ['Country', 'Spain']] },
  { name: 'Bank account', facts: [['Bank', 'Harbor Bank'], ['Account number', '0001 2345 4821']] },
  { name: 'Schedule', facts: [['Payout day', 'Each working day'], ['Smallest payout', '€50.00']] },
];
const SETTINGS = [
  { label: 'Legal name', value: 'Cedar Tools Ltd', action: 'Edit' },
  { label: 'Billing contact', value: 'Billing team', action: 'Edit' },
  { label: 'Tax number', action: 'Add' },
  { label: 'Calendar', action: 'Connect' },
];
const PAYMENTS: Payment[] = [
  { name: 'P01', date: '2 Mar', payee: 'Alder Ink', amount: '€920.00' },
  { name: 'P02', date: '4 Mar', payee: 'Birch Co', amount: '€155.00', receipt: 'birch.pdf' },
  { name: 'P03', date: '6 Mar', payee: 'Dune Ink', amount: '€85.00' },
  { name: 'P04', date: '9 Mar', payee: 'Elm Post', amount: '€190.00', receipt: 'elm.pdf' },
];
const ACCOUNTS = [
  { name: 'Main account', bank: 'Northwind Bank', amount: '€24,180.00' },
  { name: 'Tax reserve', bank: 'Northwind Bank', amount: '€6,400.00' },
  { name: 'Card account', bank: 'Harbor Bank', amount: '€1,312.50' },
];

function Act({ name, shown, children }: { name: string; shown?: Shown; children: string }) {
  const state = shown && shown !== 'rest' ? ` proto-act--${shown}` : '';
  return <Button variant={PROPOSAL === 'p1' ? 'link' : 'secondary'} size="sm" className={`proto-act${state}`} aria-label={name}>{children}</Button>;
}

function FinalCheck({ shown }: { shown: Shown }) {
  return <Card className="proto-wiz">
    <div className="ui-card__section proto-wiz__body">
      <h3 className="ui-card__section-title">Check your payout details</h3>
      <div className="proto-check proto-check--e">
        {GROUPS.map(({ name, facts }, index) => <section key={name} className="proto-check__block" aria-labelledby={`group-${index}`}>
          <div className="proto-check__lead">
            <h4 id={`group-${index}`} className="proto-check__name">{name}</h4>
            <Act name={`Edit ${name}`} shown={index === 0 ? shown : undefined}>Edit</Act>
          </div>
          <KeyValueList form="strong" className="proto-check__facts" rows={facts.map(([label, value]) => ({ label, value }))} />
        </section>)}
      </div>
    </div>
    <div className="ui-card__section proto-wiz__foot">
      <Button variant="secondary" size="lg" icon="chevronLeft" className="proto-wiz__back">Back</Button>
      <Button variant="primary" size="lg">Start payouts</Button>
    </div>
  </Card>;
}

function Settings({ shown }: { shown: Shown }) {
  return <Card elevation="flat" rows="lines">
    <dl className="ui-kv ui-kv--settings">
      {SETTINGS.map(({ label, value, action }, index) => <div key={label} className="ui-card__row">
        <dt><div className="lab">{label}</div></dt>
        <dd className="ui-kv__end">
          {value && <div className="ui-kv__value"><span className="ui-kv__line">{value}</span></div>}
          <div className="ui-kv__act"><Act name={`${action} ${label}`} shown={index === 0 ? shown : undefined}>{action}</Act></div>
        </dd>
      </div>)}
    </dl>
  </Card>;
}

function Payments({ shown }: { shown: Shown }) {
  const first = PAYMENTS.find(row => !row.receipt)?.name;
  const columns: Column<Payment>[] = [
    { key: 'date', label: 'Date' },
    { key: 'payee', label: 'Payee' },
    { key: 'amount', label: 'Amount', num: true },
    { key: 'receipt', label: 'Receipt', cell: 'act', render: row => row.receipt
      ?? <Act name={`Add receipt for ${row.payee}`} shown={row.name === first ? shown : undefined}>Add</Act> },
  ];
  return <Card elevation="flat">
    <DataTable columns={columns} rows={PAYMENTS} caption="Payments" scroll scrollLabel="Payments" selectable={false} pager={false} />
  </Card>;
}

function Accounts({ shown }: { shown: Shown }) {
  return <Card elevation="flat" rows="space">
    {ACCOUNTS.map(({ name, bank, amount }, index) => <div key={name} className="ui-card__row">
      <div><div className="lab">{name}</div><div className="hint">{bank}</div></div>
      <div className="ui-card__end"><span className="num">{amount}</span><Act name={`Edit ${name}`} shown={index === 0 ? shown : undefined}>Edit</Act></div>
    </div>)}
  </Card>;
}

function App() {
  const shown = useHashState(STATES).key as Shown;
  const parts = [['Wizard final check', FinalCheck], ['Settings rows', Settings], ['Table row', Payments], ['Card list', Accounts]] as const;
  return <Page title={TITLES[PROPOSAL]}>
    <div className={`proto-small proto-small--${PROPOSAL}`}>
      {parts.map(([title, Part], index) => <section key={title} className="proto-small__part" aria-labelledby={`part-${index}`}>
        <h2 id={`part-${index}`} className="proto-small__title">{title}</h2>
        <Part shown={shown} />
      </section>)}
    </div>
  </Page>;
}

mount(App);
