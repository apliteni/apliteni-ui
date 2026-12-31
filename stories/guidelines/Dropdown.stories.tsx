// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { GuidelinePage, Typed, noop } from '../_guideline';
import { Dropdown, type DropdownItem, type DropdownProps, type DropdownSection } from '../../react/src/Dropdown';
import { EmptyState } from '../../react/src/EmptyState';
import { Button } from '../../react/src/primitives/Button';
import { Field } from '../../react/src/Field';
import { FilterBar } from '../../react/src/FilterBar';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_dropdown.js';

const content = await loadGuideline('dropdown.md', new URL('../../guidelines/dropdown.md', import.meta.url));

const CATEGORIES: DropdownSection[] = [
  { label: 'HR', items: [{ label: 'Staff training', value: 'training', disabled: true }, { label: 'Job adverts', value: 'adverts' }] },
  { label: 'Office', items: [{ label: 'Rent', value: 'rent' }, { label: 'Supplies', value: 'supplies' }] },
];

// `flat` gives the group label the ink and weight of an option. Staff training is disabled in both
// pictures, so each shows the label above a disabled option.
const Picker = ({ flat = false }: { flat?: boolean }) =>
  <div className={`gl-stage gl-stage--menu${flat ? ' gl-flat-group' : ''}`}>
    <Dropdown variant="select" ariaLabel="Category" sections={CATEGORIES} selectedValue="adverts" onSelect={noop}
      open onOpenChange={noop} />
  </div>;

const UNITS = [{ label: 'Engine team', value: 'engine' }, { label: 'Support team', value: 'support' }];

// The do names the unit in a field label, and in a filter chip while no unit is chosen.
// The don't writes the name into the trigger, the way the removed `label` prop drew it.
// Its words name it, so a screen reader hears what the picture shows.
const Named = () =>
  <div className="gl-stage gl-stage--triggers">
    <Field label="Unit">{control => <Dropdown {...control} variant="select" items={UNITS} value="Engine team" selectedValue="engine" onSelect={noop} />}</Field>
    <FilterBar filters={[{ id: 'unit', label: 'Unit', items: UNITS }]} onChange={noop} onClear={noop} />
  </div>;
const Prefixed = () =>
  <div className="gl-stage gl-stage--triggers">
    <Dropdown variant="select" items={UNITS} selectedValue="engine" onSelect={noop}
      triggerContent={<span className="ui-dropdown__line"><span>Unit</span><span className="ui-dropdown__value">Engine team</span></span>} />
  </div>;

const MISSING = ['Missing unit', 'Missing category', 'Missing receipt'];
const Several = () =>
  <div className="gl-stage gl-stage--triggers">
    <FilterBar onChange={noop} onClear={noop} filters={[{ id: 'missing', label: 'Missing', multiple: true, maxWidth: 200,
      value: MISSING.slice(0, 2), onChangeValues: noop, items: MISSING.map(label => ({ label, value: label })) }]} />
  </div>;
const OneEach = () =>
  <div className="gl-stage gl-stage--triggers">
    <FilterBar onChange={noop} onClear={noop} filters={MISSING.slice(0, 2).map(label => ({ id: label, label, value: label, maxWidth: 200,
      items: [{ label: 'Any', value: '' }, { label, value: label }] }))} />
  </div>;

// Fabricated demo events for the menu panel parts (#970). Each panel is open in the flow.
const EVENTS: DropdownItem[] = [
  { label: 'Payout run PR-204 failed', value: 'payout', icon: 'circleX', description: 'The bank refused 2 transfers.', aside: '4 min' },
  { label: 'Mira Kade assigned you CMP-88', value: 'assign', icon: 'user', description: 'Spring offer landing page', aside: '1 h' },
  { label: 'Report March totals is ready', value: 'report', icon: 'download', description: 'CSV, 412 rows', aside: 'Yesterday' },
];
const Panel = (props: Partial<DropdownProps>) =>
  <div className="gl-stage gl-stage--menu">
    <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Notifications" open onOpenChange={noop} onSelect={noop} {...props} />
  </div>;
const asItem = { role: 'menuitem', 'data-dd-item': '', tabIndex: -1 } as const;
const MARK = { label: 'Mark all read', icon: 'checkCheck' as const, onClick: noop };
const PREFERENCES = { label: 'Preferences', icon: 'gear' as const, onClick: noop };

// The don't of each part is what the Notifications showcase drew before #970.
const Failed = () => <Panel items={[]} error={{ message: 'Notifications did not load.', onRetry: noop }} />;
const FailedAsEmpty = () => <Panel items={[]} footer={<EmptyState level={0} icon="bell" title="No notifications"
  actions={<Button variant="secondary" size="sm" {...asItem}>Settings</Button>} />} />;
const Head = () => <Panel items={EVENTS} head={{ title: 'Notifications', actions: [MARK, PREFERENCES] }} />;
const ActionBelow = () => <Panel items={EVENTS} head={{ title: 'Notifications' }}
  footer={<div className="ui-dropdown__foot"><Button variant="ghost" size="sm" {...asItem}>Mark all read</Button></div>} />;
const Unread = ({ marked = true }: { marked?: boolean }) =>
  <Panel items={EVENTS.map((e, i) => (marked ? { ...e, unread: i < 2 } : e))} head={{ title: 'Notifications', actions: [MARK] }} />;
// The don't sends the reader to the record for a one-press answer.
const INVITE: DropdownItem = { label: 'Mira Kade invited you to CMP-88', value: 'invite', icon: 'user', aside: '1 h', unread: true };
const Parts = ({ parts = true }: { parts?: boolean }) => <Panel head={{ title: 'Notifications' }} items={parts
  ? [{ ...INVITE, description: 'Editor role', onArchive: noop,
    actions: [{ label: 'Accept', onClick: noop }, { label: 'Decline', variant: 'ghost', onClick: noop }] }, { ...EVENTS[2], unread: false, onArchive: noop }]
  : [{ ...INVITE, description: 'Open it to accept or decline.' }, { ...EVENTS[2], unread: false }]} />;

const PEOPLE: DropdownItem[] = ['Avery Example', 'Jordan Okafor', 'Noor Haddad'].map(name => ({ label: name, value: name, avatar: { key: name, name } }));
const Transfer = ({ pinned = true }: { pinned?: boolean }) =>
  <div className="gl-stage gl-stage--menu"><Typed query="or">
    <Dropdown variant="select" ariaLabel="Transfer to" items={PEOPLE} search={{ count: 3 }} open onOpenChange={noop} onSelect={noop}
      {...(pinned ? { pinned: { label: 'Nobody', value: '', avatar: { empty: true } } }
        : { footer: <div className="ui-dropdown__foot"><Button variant="ghost" size="sm">Nobody</Button></div> })} />
  </Typed></div>;

const PRODUCTS = [{ key: 'invoicer', name: 'Invoicer', src: 'demo-assets/demo-logo.svg' }, { key: 'formcraft', name: 'Formcraft' }];
const Products = ({ mark }: { mark: 'logo' | 'avatar' }) =>
  <div className="gl-stage gl-stage--menu">
    <Dropdown variant="select" ariaLabel="Product" selectedValue="invoicer" open onOpenChange={noop} onSelect={noop}
      items={PRODUCTS.map(product => ({ label: product.name, value: product.key, ...(mark === 'logo' ? { logo: product } : { avatar: product }) }))} />
  </div>;

const specimens = [
  { id: 'group-labels', do: () => <Picker />, dont: () => <Picker flat /> },
  { id: 'trigger-value', do: () => <Named />, dont: () => <Prefixed /> },
  { id: 'multiple', do: () => <Several />, dont: () => <OneEach /> },
  { id: 'panel-error', do: () => <Failed />, dont: () => <FailedAsEmpty /> },
  { id: 'panel-head', do: () => <Head />, dont: () => <ActionBelow /> },
  { id: 'pinned-row', do: () => <Transfer />, dont: () => <Transfer pinned={false} /> },
  { id: 'row-mark', do: () => <Products mark="logo" />, dont: () => <Products mark="avatar" /> },
  { id: 'unread-rows', do: () => <Unread />, dont: () => <Unread marked={false} /> },
  { id: 'row-parts', do: () => <Parts />, dont: () => <Parts parts={false} /> },
];

const meta: Meta = { title: 'Guidelines/Dropdown', parameters: { layout: 'fullscreen' } };
export default meta;

export const DropdownPage: StoryObj = {
  name: 'Dropdown',
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
