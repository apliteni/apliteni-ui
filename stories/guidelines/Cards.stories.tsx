// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { useId, type ReactNode } from 'react';
import { GuidelinePage, noop } from '../_guideline';
import { Card, CardSection } from '../../react/src/primitives/Card';
import { Button } from '../../react/src/primitives/Button';
import { Switch } from '../../react/src/Switch';
import { Badge } from '../../react/src/primitives/Badge';
import { Icon } from '../../react/src/primitives/Icon';
import { SelectField } from '../../react/src/Field';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_cards.js';

const content = await loadGuideline('cards.md', new URL('../../guidelines/cards.md', import.meta.url));

// Every name, date and amount is fabricated.
type Row = [string, string];
const ACCOUNTS: Row[] = [['Main account', '€24,180.00'], ['Tax reserve', '€6,400.00'], ['Card account', '€1,312.50']];
const DETAILS: Row[] = [['Bank', 'Northwind Bank'], ['Currency', 'EUR'], ['Opened', '4 March 2024'], ['Owner', 'Maya Lindqvist'], ['Status', 'Active']];
const PAYMENTS: Row[] = [['5 Dec', '€2,400.00'], ['9 Dec', '€1,960.00'], ['12 Dec', '€318.40'], ['14 Dec', '€142.75']];
const PAYEES = ['Northwind Supplies', 'Atlas Freight', 'Lumen Hosting', 'Harbor Insurance', 'Cedar Studio', 'Meadow Services', 'Birch Studio', 'Aster Systems'];
const LONG: Row[] = PAYEES.map((name, i) => [name, `€${(420 + i * 135).toLocaleString('en-GB')}.00`]);

const rows = (list: Row[]) => list.map(([lab, value]) =>
  <div className="ui-card__row" key={lab}><div className="lab">{lab}</div><span className="num">{value}</span></div>);
const payments = (list: Row[]) => list.map(([date, amount], i) =>
  <div className="ui-card__row" key={date}><div><div className="lab">{PAYEES[i]}</div><div className="hint">{date}</div></div>
    <span className="num">{amount}</span></div>);
const Grid = ({ mod = '', children }: { mod?: string; children: ReactNode }) =>
  <div className="gl-stage"><div className={`gl-cards ${mod}`}>{children}</div></div>;
const Stack = ({ children }: { children: ReactNode }) => <div className="gl-stage"><div className="ui-card-stack">{children}</div></div>;

const Figure = ({ value }: { value: string }) => <CardSection>
  <div className="ui-stat__value num">{value}</div>
  <div className="ui-stat__caption">1 to 30 November</div>
</CardSection>;
const MoneyIn = () => <Card elevation="soft" rows="space" title="Money in" level={3}>
  <Figure value="€18,420.00" />
  <CardSection title="Top sources" level={4}>{rows([['Cedar Studio', '€9,600.00'], ['Birch Studio', '€5,220.00'], ['Atlas Freight', '€3,600.00']])}</CardSection>
  <CardSection title="Last 3 months average" level={4}>{rows([['Per month', '€17,050.00']])}</CardSection>
</Card>;
const MoneyOut = ({ sections = true }: { sections?: boolean }) => sections
  ? <Card elevation="soft" rows="space" title="Money out" level={3}>
    <Figure value="€11,960.00" />
    <CardSection title="Last 3 months average" level={4}>{rows([['Per month', '€12,400.00']])}</CardSection>
  </Card>
  : <Card elevation="soft" rows="space" title="Money out" level={3}>{rows([['Total', '€11,960.00'], ['Per month', '€12,400.00']])}</Card>;
const Setup = () => <Card elevation="raised" title="Finish your setup" level={3} headLine
  tools={<Button variant="link" size="sm">Hide</Button>}>
  <p>Connect a bank account to see your balance.</p>
</Card>;
const Notify = ({ lines = false }: { lines?: boolean }) => <Card elevation="flat" rows={lines ? 'lines' : 'space'} title="Notifications" level={3}>
  {['Weekly summary', 'Failed payments', 'New sign-in'].map((lab) => <div className="ui-card__row" key={lab}>
    <div className="lab">{lab}</div><Switch label={lab} checked onChange={noop} />
  </div>)}
</Card>;

// A label and its short control. The Don't stacks the same selects under their labels.
const REGION: [string, string[]][] = [['Language', ['English', 'Español']], ['Currency', ['EUR', 'USD']], ['Date format', ['28 Nov 2026', '2026-11-28']]];
const Setting = ({ label, options }: { label: string; options: string[] }) => {
  const id = useId();
  return <div className="ui-card__row ui-card__row--setting"><label className="lab" htmlFor={id}>{label}</label>
    <select id={id} className="ui-select" defaultValue={options[0]}>{options.map((o) => <option key={o}>{o}</option>)}</select></div>;
};
const Region = ({ stacked = false }: { stacked?: boolean }) => <Card elevation="flat" rows="space" title="Region" level={3}>
  {REGION.map(([label, options]) => stacked
    ? <SelectField key={label} label={label} defaultValue={options[0]}>{options.map((o) => <option key={o}>{o}</option>)}</SelectField>
    : <Setting key={label} label={label} options={options} />)}
</Card>;

// Agent records that open in a modal. The Don't keeps their dates in the row, or opens
// them by the name alone.
type Agent = { name: string; access: string; live: boolean };
const AGENTS: Agent[] = [{ name: 'Invoice reader', access: 'Read invoices', live: true },
  { name: 'Sales reporter', access: 'Read orders', live: true }, { name: 'Data loader', access: 'Import products', live: false }];
const DATES = ['Created 12 Sep 2026', 'Last use today', 'Expires 30 Sep 2027'];
const status = (a: Agent) => <Badge variant={a.live ? 'live' : 'archive'}>{a.live ? 'Active' : 'Revoked'}</Badge>;
const Agents = ({ dates = false }: { dates?: boolean }) => <Card elevation="flat" rows="space" title="Agents" level={3}>
  {AGENTS.map((a) => <button type="button" className="ui-card__row ui-card__row--open" key={a.name}>
    <span><span className="lab">{a.name}</span><span className="hint">{a.access}</span>
      {dates && DATES.map((d) => <span className="hint" key={d}>{d}</span>)}</span>
    <span className="ui-card__end">{status(a)}<span className="ui-card__glyph"><Icon name="chevronRight" /></span></span>
  </button>)}
</Card>;
const REQUEST: Row[] = [['Person', 'Maya Lindqvist'], ['Open', '4 days'], ['Request', 'Raise the monthly limit'],
  ['Reason', 'Two new hires in January'], ['Budget now', '€12,000.00'], ['Budget asked', '€15,000.00']];
const OUTCOME: Row = ['Outcome', 'Approved, 18 Dec 2026'];
const RequestTile = ({ full = true, decided = false }: { full?: boolean; decided?: boolean }) => <Card elevation="soft" rows="space" title="Payroll" level={3}>
  {rows([...(full ? REQUEST : REQUEST.filter(([lab]) => lab === 'Request')), ...(decided ? [OUTCOME] : [])])}
</Card>;
const NameLinks = () => <Card elevation="flat" rows="space" title="Agents" level={3}>
  {AGENTS.map((a) => <div className="ui-card__row" key={a.name}>
    <div><div className="lab"><a className="ui-link--quiet" href="#agents">{a.name}</a> {status(a)}</div><div className="hint">{a.access}</div></div>
    <span className="ui-card__glyph"><Icon name="chevronRight" /></span>
  </div>)}
</Card>;

const specimens = [
  { id: 'card-soft',
    do: () => <Grid><Card elevation="soft" rows="space" title="Accounts" level={3}>{rows(ACCOUNTS)}</Card><MoneyOut /></Grid>,
    dont: () => <Stack><Card elevation="soft" rows="lines" title="Transactions" level={3}>{payments(PAYMENTS)}</Card></Stack> },
  { id: 'card-raised',
    do: () => <Stack><Card elevation="raised" rows="space" title="Main account" level={3}>{rows(DETAILS.slice(0, 3))}</Card>
      <Card elevation="flat" rows="lines" title="Transactions" level={3}>{payments(PAYMENTS)}</Card></Stack>,
    dont: () => <Grid><Card elevation="raised" rows="space" title="Accounts" level={3}>{rows(ACCOUNTS)}</Card>
      <Card elevation="raised" rows="space" title="Money out" level={3}>{rows([['Total', '€11,960.00']])}</Card></Grid> },
  { id: 'card-flat',
    do: () => <Stack><Setup /><Card elevation="flat" rows="space" title="Profile" level={3}>{rows([['Name', 'Maya Lindqvist']])}</Card><Notify /></Stack>,
    dont: () => <Grid><Card elevation="flat" rows="space" title="Profile" level={3}>{rows([['Name', 'Maya Lindqvist']])}</Card>
      <Card elevation="soft" rows="space" title="Accounts" level={3}>{rows(ACCOUNTS)}</Card></Grid> },
  { id: 'card-flat-title', do: () => <Stack><Notify /></Stack>, dont: () => <Stack><Notify lines /></Stack> },
  { id: 'card-rows-lines',
    do: () => <Stack><Card elevation="soft" rows="lines" title="Transactions" level={3}>{payments(PAYMENTS)}</Card></Stack>,
    dont: () => <Stack><Card elevation="soft" title="Transactions" level={3}>{payments(PAYMENTS)}</Card></Stack> },
  { id: 'card-rows-space',
    do: () => <Stack><Card elevation="soft" rows="space" title="Details" level={3}>{rows(DETAILS)}</Card></Stack>,
    dont: () => <Stack><Card elevation="soft" rows="space" title="Payees" level={3}>{rows(LONG)}</Card></Stack> },
  { id: 'card-setting-row', do: () => <Stack><Region /></Stack>, dont: () => <Stack><Region stacked /></Stack> },
  { id: 'card-record-row', do: () => <Stack><Agents /></Stack>, dont: () => <Stack><Agents dates /></Stack> },
  { id: 'card-request-tile', do: () => <Stack><RequestTile /><RequestTile decided /></Stack>, dont: () => <Stack><RequestTile full={false} /></Stack> },
  { id: 'card-open-row', do: () => <Stack><Agents /></Stack>, dont: () => <Stack><NameLinks /></Stack> },
  { id: 'card-sections',
    do: () => <Grid mod="gl-cards--one"><MoneyIn /></Grid>,
    dont: () => <Stack><Card elevation="flat" rows="space" title="Money in" level={3}>
      <CardSection>{rows([['Total', '€18,420.00']])}</CardSection>
      <CardSection>{rows([['Per month', '€17,050.00']])}</CardSection>
    </Card></Stack> },
  { id: 'card-end', do: () => <Grid><MoneyIn /><MoneyOut /></Grid>, dont: () => <Grid><MoneyIn /><MoneyOut sections={false} /></Grid> },
  { id: 'card-header-line',
    do: () => <Stack><Setup /></Stack>,
    dont: () => <Grid><Card elevation="soft" rows="space" title="Accounts" level={3} headLine>{rows(ACCOUNTS)}</Card>
      <Card elevation="soft" rows="space" title="Money out" level={3} headLine>{rows([['Total', '€11,960.00']])}</Card></Grid> },
];

const meta: Meta = { title: 'Guidelines/Cards', parameters: { layout: 'fullscreen' } };
export default meta;

export const CardsPage: StoryObj = {
  name: 'Cards',
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
