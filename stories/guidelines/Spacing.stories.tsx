// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { GuidelinePage, noop } from '../_guideline';
import { Button } from '../../react/src/primitives/Button';
import { Card } from '../../react/src/primitives/Card';
import { FilterBar } from '../../react/src/FilterBar';
import { Segmented } from '../../react/src/Segmented';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_spacing.js';

const content = await loadGuideline('spacing.md', new URL('../../guidelines/spacing.md', import.meta.url));

const FILTERS = [
  { id: 'status', label: 'Status', value: 'Open', items: [{ label: 'Open', value: 'Open' }, { label: 'Paid', value: 'Paid' }] },
  { id: 'customer', label: 'Customer', value: 'Aster Systems', items: [{ label: 'Aster Systems', value: 'Aster Systems' }] },
  { id: 'currency', label: 'Currency', value: 'EUR', items: [{ label: 'EUR', value: 'EUR' }] },
];
const Chips = () => <FilterBar filters={FILTERS} onClear={noop} onChange={noop} />;
const Strip = () => <Segmented options={['All', 'Open', 'Paid'].map(label => ({ label, value: label }))} value="Open"
  onChange={noop} appearance="underline" label="Invoice view" />;
const Table = () => <div className="ui-table-scroll" role="region" aria-label="Invoices" tabIndex={0}>
  {/* Two rows need no filter bar. why: guidelines/dense-tables.md#give-a-long-table-its-filter-bar */}
  <table className="ui-table ui-table--compact">
    <thead><tr><th scope="col">Invoice</th><th scope="col">Due</th><th scope="col" className="ui-table__num">Amount EUR</th></tr></thead>
    <tbody>{[['INV-1042', '3 Nov', '4,180.00'], ['INV-1039', '28 Oct', '960.50']].map(([a, b, c]) =>
      <tr key={a}><td>{a}</td><td>{b}</td><td className="ui-table__num">{c}</td></tr>)}</tbody>
  </table>
</div>;
const REMINDERS = 'A reminder goes out 3 days before an invoice falls due.';
const LATE_FEES = 'A late fee of 2% applies after 14 days.';
const Block = ({ title, text }: { title: string; text: string }) =>
  <section className="gl-sp gl-sp__next"><h3>{title}</h3><p>{text}</p></section>;
const Stage = ({ mod = '', children }: { mod?: string; children: ReactNode }) =>
  <div className="gl-stage"><div className={`gl-sp ${mod}`}>{children}</div></div>;

const Editor = ({ mod = 'gl-sp__box' }: { mod?: string }) => <Card level={3}>
  <p>{REMINDERS}</p>
  <div className={`ui-toolbar ${mod}`}><Button variant="ghost">Attach</Button><Button variant="primary">Send</Button></div>
</Card>;

// Three flat settings groups. The kit's stack gives them the group gap. The Don't stacks
// them at the gap of two boxed cards. The names are fabricated.
const GROUPS = [['Profile', 'Name', 'Maya Lindqvist'], ['Notifications', 'Email', 'Weekly'], ['Sessions', 'This laptop', 'Active']];
const FlatGroups = () => <>{GROUPS.map(([title, lab, value]) => <Card key={title} elevation="flat" rows="space" title={title} level={3}>
  <div className="ui-card__row"><div className="lab">{lab}</div><span>{value}</span></div>
</Card>)}</>;

// Layout glue only. The Do and the Don't of a pair hold the same parts and words, so only
// the space differs.
const specimens = [
  { id: 'two-gaps',
    do: () => <Stage><Strip /><Table /><Block title="Reminders" text={REMINDERS} /><Block title="Late fees" text={LATE_FEES} /></Stage>,
    dont: () => <Stage mod="gl-sp--third"><Strip /><Table /><Block title="Reminders" text={REMINDERS} /><Block title="Late fees" text={LATE_FEES} /></Stage> },
  { id: 'flat-gap', do: () => <div className="gl-stage"><div className="ui-card-stack"><FlatGroups /></div></div>,
    dont: () => <Stage mod="gl-sp--near"><FlatGroups /></Stage> },
  { id: 'two-gaps-phone', do: () => <Stage mod="gl-sp--phone"><Chips /><Table /></Stage>,
    dont: () => <Stage mod="gl-sp--phone gl-sp--phone-dont"><Chips /><Table /></Stage> },
  { id: 'title',
    do: () => <Stage><Block title="Reminders" text={REMINDERS} /><Block title="Late fees" text={LATE_FEES} /></Stage>,
    dont: () => <Stage><Block title="Reminders" text={REMINDERS} />
      <section className="gl-sp gl-sp__next gl-sp--float"><h3>Late fees</h3><p>{LATE_FEES}</p></section></Stage> },
  { id: 'text-edge', do: () => <Stage><h3>Invoices</h3><Strip /><Table /></Stage>,
    dont: () => <Stage><h3>Invoices</h3><div className="gl-sp gl-sp__indent"><Strip /><Table /></div></Stage> },
  // An editor is a drawn box: its Attach label starts on the box's padding, where its text starts.
  { id: 'box-edge', do: () => <Stage><h3>Reply</h3><Editor /></Stage>,
    dont: () => <Stage><h3>Reply</h3><Editor mod="gl-sp__out" /></Stage> },
];

const meta: Meta = { title: 'Guidelines/Spacing', parameters: { layout: 'fullscreen' } };
export default meta;

export const Spacing: StoryObj = {
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
