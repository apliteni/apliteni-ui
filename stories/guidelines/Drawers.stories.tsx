// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { DrawerPicture, GuidelinePage } from '../_guideline';
import { BackLink } from '../../react/src/BackLink';
import { Checkbox } from '../../react/src/Checkbox';
import { SelectField, TextField } from '../../react/src/Field';
import { DrawerSection, KeyValueList, type KeyValueRow } from '../../react/src/KeyValueList';
import { Switch } from '../../react/src/Switch';
import { Button } from '../../react/src/primitives/Button';
import { Badge } from '../../react/src/primitives/Badge';
import { Card } from '../../react/src/primitives/Card';
import { SearchField } from '../../react/src/SearchField';
import { DataTable, type Column } from '../../react/src/DataTable';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_drawer.js';

const content = await loadGuideline('drawer.md', new URL('../../guidelines/drawer.md', import.meta.url));

// One fabricated record, so a pair differs only in what its rule is about.
const PAYMENT = [['Amount', '€ 12,480.50'], ['Date', '31 Aug 2026'], ['Counterparty', 'Northwind Payments']];
const DETAIL = [...PAYMENT, ['Description', 'Card payout'], ['Batch', '2291'], ['Source', 'Bank feed']];
const GROUPS = [
  { rows: PAYMENT },
  { title: 'How it is classified', rows: [['Category', '—'], ['Unit', 'Ledger']] },
  { title: 'Where it came from', rows: [['Statement', '#4102'], ['Reference', 'po_example_1047']] },
];
const rows = (pairs: string[][]): KeyValueRow[] => pairs.map(([label, value]) => ({ label, value }));

// A drawer is position: fixed, so each specimen is held inside a frame of its own.
const Frame = ({ title = 'Northwind Payments', status, actions, footer, children }: {
  title?: string; status?: ReactNode; actions?: ReactNode; footer?: ReactNode; children: ReactNode;
}) =>
  <div className="gd-frame"><DrawerPicture title={title} status={status} actions={actions} footer={footer}>{children}</DrawerPicture></div>;
const Group = ({ title, rows: pairs, spaced = false }: { title?: string; rows: string[][]; spaced?: boolean }) =>
  <DrawerSection title={title}><KeyValueList rows={rows(pairs)} className={spaced ? 'gd-spaced' : undefined} /></DrawerSection>;
// The record's key figure, which leads the drawer in a group with no heading.
const Figure = () => <DrawerSection><dl className="ui-drawer__figure"><dt>Amount</dt>
  <dd><span className="ui-drawer__figure-value">€ 12,480.50</span><Badge variant="success">Posted</Badge></dd></dl></DrawerSection>;
const Ruled = ({ pairs }: { pairs: string[][] }) => <>{pairs.map(([k, v]) =>
  <div key={k} className="gd-ruled__row"><span>{k}</span><span>{v}</span></div>)}</>;

// One member's access, the work the drawer-or-page rule is about: the same roles and the
// same switch per unit, once on a page and once in a drawer.
const ROLES: [string, boolean][] = [['Viewer', true], ['Operator', true], ['Billing admin', false]];
const UNITS: [string, boolean][] = [['Ledger', true], ['Payouts', true], ['Agents', false], ['Keys', false], ['Reports', false]];
const Roles = () => <div className="gd-stack">{ROLES.map(([label, checked]) =>
  <Checkbox key={label} label={label} defaultChecked={checked} name="gd-role" />)}</div>;
const UnitSwitch = ({ label, on }: { label: string; on: boolean }) => <Switch defaultChecked={on} label={`${label} access`} />;

const PageDo = () => <div className="gd-frame gd-page"><Card>
  <div className="gd-page__head">
    <BackLink href="#" label="Members" />
    <h2 className="gd-page__title">Member access</h2>
    <p className="gd-page__intro">Roles apply to every unit, and per-unit access narrows them.</p>
  </div>
  <div className="gd-page__cols">
    <section><h3 className="gd-group__title">Roles</h3><Roles /></section>
    <section><h3 className="gd-group__title">Access per unit</h3><div className="gd-stack">{UNITS.map(([label, on]) =>
      <div key={label} className="gd-unit"><span>{label}</span><UnitSwitch label={label} on={on} /></div>)}</div></section>
  </div>
  <div className="gd-page__act"><Button variant="primary">Save access</Button></div>
</Card></div>;

const PageDont = () => <Frame title="Member access" footer={<Button variant="primary">Save access</Button>}>
  <DrawerSection title="Roles"><Roles /></DrawerSection>
  <DrawerSection title="Access per unit"><KeyValueList rows={UNITS.map(([label, on]) =>
    ({ label, value: <UnitSwitch label={label} on={on} /> }))} /></DrawerSection>
</Frame>;

// A quick edit of the opened record, against a long form of several steps that
// creates a new one.
const QuickEdit = () => <Frame footer={<Button variant="primary">Save</Button>}>
  <Group rows={PAYMENT} />
  <DrawerSection title="Classify">
    <SelectField label="Category" defaultValue="payout">
      <option value="">Choose a category</option><option value="payout">Card payout</option><option value="fee">Fee</option>
    </SelectField>
  </DrawerSection>
</Frame>;
const BANK = ['Account holder', 'IBAN', 'BIC', 'Bank name', 'Bank address', 'City', 'Postcode', 'Country'];
const LongForm = () => <Frame title="New supplier" footer={<Button variant="primary">Next</Button>}>
  <DrawerSection title="Step 2 of 4: bank details">
    {BANK.map((label) => <TextField key={label} label={label} />)}
  </DrawerSection>
</Frame>;
// The same record and form twice: the form last, so Save stands under its fields, and the
// form first, so the read-only group stands between the fields and Save.
const Classify = () => <DrawerSection title="Classify">
  <SelectField label="Category" defaultValue="payout">
    <option value="payout">Card payout</option><option value="fee">Fee</option>
  </SelectField>
</DrawerSection>;
const Saves = ({ formFirst = false }: { formFirst?: boolean }) => <Frame footer={<><Button variant="ghost">Cancel</Button><Button variant="primary">Save</Button></>}>
  {formFirst && <Classify />}
  <Group rows={PAYMENT.slice(0, 2)} />
  {!formFirst && <Classify />}
</Frame>;
// One import source that is late: its badge after the name, and the same badge among the actions.
const IMPORT = [['Imported', '23 Nov 2026'], ['Expected', '25 Nov 2026'], ['Schedule', 'Daily']];
const late = <Badge variant="warn">Late</Badge>;
const imports = <Button variant="secondary" size="sm">View imports</Button>;
const Source = ({ beside = true }: { beside?: boolean }) =>
  <Frame title="Northwind Bank" status={beside ? late : undefined} actions={beside ? imports : <>{late}{imports}</>}>
    <Group rows={IMPORT} />
  </Frame>;
const Lined = ({ title, rows: pairs }: { title?: string; rows: string[][] }) =>
  <DrawerSection title={title}><Ruled pairs={pairs} /></DrawerSection>;
const INVOICES = Array.from({ length: 14 }, (_, i) => ({ name: `INV-${1062 - i}`, date: `${28 - i} Nov`, status: i % 3 ? 'Paid' : 'Due', amount: `€${(940 - i * 35).toFixed(2)}` }));
const INVOICE_COLUMNS: Column<(typeof INVOICES)[number]>[] = [
  { key: 'name', label: 'Invoice' }, { key: 'date', label: 'Date' }, { key: 'status', label: 'Status' }, { key: 'amount', label: 'Amount', num: true },
];
const scrolledBody = (picture: HTMLDivElement | null) => { const body = picture?.querySelector('.ui-drawer__body'); if (body) body.scrollTop = 160; };
const Bills = ({ capped = false, scrolled = false }: { capped?: boolean; scrolled?: boolean }) => <div ref={scrolled ? scrolledBody : undefined} className={`gd-widest${capped ? ' gd-capped' : ''}`}><Frame>
  <DrawerSection title="Invoices">
    <div className="ui-toolbar"><SearchField size="sm" ariaLabel="Search invoices" placeholder="Invoice number" /></div>
    <DataTable columns={INVOICE_COLUMNS} rows={INVOICES} selectable={false} pager={false} hover={false} caption="Invoices" scrollLabel="Invoices" stickyHeader={capped || 'parent'} />
  </DrawerSection>
</Frame></div>;
const WidestForm = () => <div className="gd-widest"><Frame footer={<Button variant="primary">Save</Button>}><Classify /></Frame></div>;
const footer = <Button variant="primary">Save</Button>;

const specimens = [
  { id: 'one-record', do: () => <QuickEdit />, dont: () => <LongForm /> },
  { id: 'drawer-or-page', do: () => <PageDo />, dont: () => <PageDont /> },
  { id: 'status-after-title', do: () => <Source />, dont: () => <Source beside={false} /> },
  { id: 'save-under-form', do: () => <Saves />, dont: () => <Saves formFirst /> },
  { id: 'no-cards', do: () => <Frame><Figure />{GROUPS.slice(1).map((g, i) => <Group key={i} {...g} />)}</Frame>,
    dont: () => <Frame><Card><Figure /></Card>{GROUPS.slice(1).map((g, i) => <Card key={i}><Group {...g} /></Card>)}</Frame> },
  { id: 'three-lines', do: () => <Frame footer={footer}>{GROUPS.map((g, i) => <Group key={i} {...g} />)}</Frame>,
    dont: () => <Frame footer={footer}>{GROUPS.map((g, i) => <Lined key={i} {...g} />)}</Frame> },
  { id: 'rows', do: () => <Frame><Group rows={DETAIL} spaced /></Frame>, dont: () => <Frame><Ruled pairs={DETAIL} /></Frame> },
  { id: 'widest-for-a-table', do: () => <Bills />, dont: () => <WidestForm /> },
  { id: 'one-scroll', do: () => <Bills scrolled />, dont: () => <Bills capped /> },
];

const meta: Meta = { title: 'Guidelines/Drawers', parameters: { layout: 'fullscreen' } };
export default meta;

export const Drawers: StoryObj = {
  name: 'Drawers',
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
