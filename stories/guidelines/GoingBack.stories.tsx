// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { GuidelinePage } from '../_guideline';
import { BackLink } from '../../react/src/BackLink';
import { SidebarNav } from '../../react/src/SidebarNav';
import { Button } from '../../react/src/primitives/Button';
import { Card } from '../../react/src/primitives/Card';
import { KeyValueList } from '../../react/src/KeyValueList';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_going-back.js';

const content = await loadGuideline('going-back.md', new URL('../../guidelines/going-back.md', import.meta.url));

// Each specimen is a page in the shell's own head order: the link, the title row, and the
// page's content under them. The title is a <p>, not an <h1>: one guideline page must not
// carry a dozen h1s.
const INVOICE = [{ label: 'Customer', value: 'Aster Systems' }, { label: 'Due', value: '3 Nov' }, { label: 'Amount', value: 'EUR 4,180.00' }];
const LIST = [['INV-1001', 'Aster Systems', '4,180.00'], ['INV-0998', 'Kestrel Labs', '960.50']];
const Body = ({ list }: { list: boolean }) => <div className="ui-app__body">{list
  ? <Card title="Overdue">
    {/* Two rows need no filter bar. why: guidelines/dense-tables.md#give-a-long-table-its-filter-bar */}
    <table className="ui-table ui-table--compact">
    <thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col" className="ui-table__num">EUR</th></tr></thead>
    <tbody>{LIST.map(([id, who, sum]) => <tr key={id}><td>{id}</td><td>{who}</td><td className="ui-table__num">{sum}</td></tr>)}</tbody>
  </table></Card>
  : <Card title="Details"><KeyValueList rows={INVOICE} /></Card>}</div>;
const Page = ({ above, title, action }: { above: ReactNode; title: string; action?: ReactNode }) =>
  <div className="ui-app__main gb-head">{above}
    <div className="ui-app__title-row"><p className="gb-title">{title}</p>{action && <div className="ui-app__tools">{action}</div>}</div>
    <Body list={title === 'Invoices'} /></div>;
const Head = ({ above, title, action, note }: { above: ReactNode; title: string; action?: ReactNode; note?: string }) =>
  <div className="gl-stage gb-stage"><Page above={above} title={title} action={action} />
    {note && <div className="gl-cursor">{note}</div>}</div>;
const Back = ({ label, href = '#' }: { label: string; href?: string }) => <BackLink href={href} label={label} />;
// Where a link goes is not on the screen, so the note under each picture says it.
const ADDRESS = '/invoices?status=overdue&sort=due&page=2';

// A rail folded to its icons, so a specimen can show which row is lit beside the
// page it belongs to at the width of one panel.
const RAIL = [
  { id: 'dashboard', icon: 'chart', label: 'Dashboard', href: '#' },
  { id: 'invoices', icon: 'doc', label: 'Invoices', href: '#' },
  { id: 'payouts', icon: 'card', label: 'Payouts', href: '#' },
];
const WithRail = ({ id, active, above }: { id: string; active?: string; above: ReactNode }) =>
  <div className="gl-stage gb-stage"><div className="gb-page">
    <SidebarNav items={RAIL} active={active} activeIs="section" collapsed aria-label={`${id} sidebar`} />
    <Page above={above} title="INV-1001" />
  </div></div>;
const Send = () => <Button variant="primary" size="sm">Send</Button>;

const specimens = [
  { id: 'below-a-list', do: () => <Head above={<Back label="Invoices" />} title="Invoice INV-1001" />,
    dont: () => <Head above={<Back label="Dashboard" />} title="Invoices" /> },
  { id: 'name-it', do: () => <Head above={<Back label="Invoices" />} title="Invoice INV-1001" />,
    dont: () => <Head above={<Back label="Back" />} title="Invoice INV-1001" /> },
  { id: 'address-not-history',
    do: () => <Head above={<Back label="Invoices" href={ADDRESS} />} title="Invoice INV-1001"
      note={`Goes to ${ADDRESS}, also from a new tab`} />,
    dont: () => <Head above={<Back label="Invoices" />} title="Invoice INV-1001"
      note="Goes one step back in history, so a new tab has nowhere to go" /> },
  { id: 'one-or-the-other', do: () => <Head above={<Back label="Invoices" />} title="Invoice INV-1001" />,
    dont: () => <Head title="Invoice INV-1001" above={<>
      <Back label="Finance" />
      <Back label="Invoices" />
    </>} /> },
  { id: 'section-lit', do: () => <WithRail id="lit" active="invoices" above={<Back label="Invoices" />} />,
    dont: () => <WithRail id="unlit" above={<Back label="Invoice list" />} /> },
  { id: 'quiet', do: () => <Head above={<Back label="Invoices" />} title="Invoice INV-1001" action={<Send />} />,
    dont: () => <Head above={<Button variant="primary" size="sm" icon="arrowLeft">Back to invoices</Button>}
      title="Invoice INV-1001" action={<Send />} /> },
];

const meta: Meta = { title: 'Guidelines/Going back', parameters: { layout: 'fullscreen' } };
export default meta;

export const GoingBack: StoryObj = {
  name: 'Going back',
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
