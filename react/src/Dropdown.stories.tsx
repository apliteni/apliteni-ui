import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Dropdown, type DropdownEntry, type DropdownItem } from './Dropdown';
import { Field, SelectField } from './Field';
import { Card } from './primitives/Card';
import person from '../../stories/assets/demo-person.png';

const meta: Meta<typeof Dropdown> = { id: 'react-dropdown', title: 'Components/Dropdown', component: Dropdown };
export default meta;

const ACTIONS: DropdownEntry[] = [
  { label: 'Rename', icon: 'edit' },
  { label: 'Duplicate', icon: 'copy' },
  '---',
  { label: 'Export' },
  { label: 'Archive', disabled: true },
  { label: 'Delete', danger: true },
];

const CURRENCIES = [
  { label: 'US dollar (USD)', value: 'USD' },
  { label: 'Canadian dollar (CAD)', value: 'CAD' },
  { label: 'Euro (EUR)', value: 'EUR' },
  { label: 'British pound (GBP)', value: 'GBP' },
  { label: 'Polish złoty (PLN)', value: 'PLN' },
  { label: 'Swiss franc (CHF)', value: 'CHF' },
  { label: 'Japanese yen (JPY)', value: 'JPY' },
  { label: 'Australian dollar (AUD)', value: 'AUD' },
  { label: 'Brazilian real (BRL)', value: 'BRL' },
  { label: 'Indian rupee (INR)', value: 'INR' },
];

const VERSIONS: DropdownEntry[] = [
  { label: 'v1.2.0', value: '1.2.0', selected: true, badge: 'Live' },
  { label: 'v1.1.0', value: '1.1.0' },
  { label: 'v1.0.0', value: '1.0.0', badge: { text: 'EOL', tone: 'accent' } },
];

// Room under the trigger for the panel, which is absolutely placed.
const Stage = ({ children }: { children: React.ReactNode }) => (
  <div style={{ minHeight: 320 }}>{children}</div>
);

// The action menu a table row opens. Open on arrival, which is the state worth looking at.
export const Menu: StoryObj<typeof Dropdown> = {
  render: () => (
    <Stage>
      <Dropdown items={ACTIONS} ariaLabel="Row actions" triggerContent="Actions" defaultOpen />
    </Stage>
  ),
};

// The select flavour: a listbox, the pick written into the trigger, a tick beside it.
export const Select: StoryObj<typeof Dropdown> = {
  render: () => {
    const [version, setVersion] = useState('1.2.0');
    return (
      <Stage>
        <Dropdown
          ariaLabel="Version"
          variant="select"
          items={VERSIONS.map((it) => (typeof it === 'string' || 'separator' in it ? it
            : { ...it, selected: it.value === version }))}
          onSelect={(value) => setVersion(String(value))}
          defaultOpen
        />
      </Stage>
    );
  },
};

const MISSING: DropdownItem[] = [
  { label: 'Missing unit', value: 'unit' },
  { label: 'Missing category', value: 'category' },
  { label: 'Missing receipt', value: 'receipt', disabled: true },
  { label: 'Missing date', value: 'date', disabled: true, selected: true },
];

export const Multiple: StoryObj<typeof Dropdown> = {
  render: () => {
    const [on, setOn] = useState(['unit']);
    return (
      <Stage>
        <Dropdown
          multiple
          ariaLabel="Missing"
          placeholder="Missing"
          items={MISSING.map((it) => (it.disabled ? it : { ...it, selected: on.includes(String(it.value)) }))}
          onSelect={(value) => setOn((now) => (now.includes(String(value)) ? now.filter((v) => v !== value) : [...now, String(value)]))}
          defaultOpen
        />
      </Stage>
    );
  },
};

// The case #304 was opened for: every row is a router link, and the arrows still move.
// A plain <a> with a prop of its own stands in for the router's <Link>.
const Link = ({ to, ...rest }: { to: string } & React.ComponentPropsWithoutRef<'a'>) => (
  <a data-to={to} href={to} {...rest} />
);

export const RowsAreLinks: StoryObj<typeof Dropdown> = {
  render: () => (
    <Stage>
      <Dropdown
        ariaLabel="Jump to"
        triggerContent="Jump to…"
        sections={[
          { label: 'This project', items: [
            { label: 'Settings', href: '/settings', icon: 'gear' },
            { label: 'Members', href: '/members', icon: 'user' },
          ] },
          { label: 'Account', items: [
            { label: 'Billing', href: '/billing', badge: 'New' },
            { label: 'Sign out', href: '/sign-out', danger: true },
          ] },
        ]}
        row={(item, props) => <Link to={item.href!} {...props} />}
        defaultOpen
      />
    </Stage>
  ),
};

// A long list, capped and scrolling, with a status badge on the row that has one.
export const Scrolling: StoryObj<typeof Dropdown> = {
  render: () => (
    <Stage>
      <Dropdown
        variant="select"
        ariaLabel="Region"
        scroll={220}
        items={[
          { label: 'Amsterdam', value: 'ams', selected: true, badge: 'Live' },
          { label: 'Frankfurt', value: 'fra' },
          { label: 'London', value: 'lhr' },
          { label: 'New York', value: 'nyc' },
          { label: 'Singapore', value: 'sin', badge: { text: 'Beta', tone: 'accent' } },
          { label: 'São Paulo', value: 'gru' },
          { label: 'Sydney', value: 'syd' },
        ]}
      />
    </Stage>
  ),
};

// A long list with a field over it, which Guidelines / Component choice makes a rule at
// ten options. The query is typed by the evidence rig, not preset here: this is the state
// a reader types their way into. Neither search story opens itself — the panel freezes the
// width the whole list needs the moment it opens, so a panel opened before the webfaces
// land freezes a width measured in the fallback, and the rig's two runs then disagree on
// the edge by a level of antialiasing. The rig opens them with a real click once the page
// has settled.
export const Search: StoryObj<typeof Dropdown> = {
  render: () => {
    const [currency, setCurrency] = useState('USD');
    return (
      <Stage>
        <Dropdown
          ariaLabel="Currency"
          variant="select"
          search={{ placeholder: 'Search currencies' }}
          scroll={220}
          items={CURRENCIES.map((it) => ({ ...it, selected: it.value === currency }))}
          onSelect={(value) => setCurrency(String(value))}
        />
      </Stage>
    );
  },
};

// The case #304 reports: a search dropdown whose rows are router links.
export const SearchWithLinkRows: StoryObj<typeof Dropdown> = {
  render: () => (
    <Stage>
      <Dropdown
        ariaLabel="Jump to"
        triggerContent="Jump to…"
        search={{ placeholder: 'Search pages' }}
        items={[
          { label: 'Invoices', href: '/invoices', icon: 'doc' },
          { label: 'Payouts', href: '/payouts', icon: 'wallet' },
          { label: 'Customers', href: '/customers', icon: 'user' },
          { label: 'Reconciliation reports', href: '/reports', icon: 'chart' },
        ]}
        row={(item, props) => <Link to={item.href!} {...props} />}
      />
    </Stage>
  ),
};

// A trigger that is off, beside a live one: no stop, no panel, the kit's
// unavailable edge rather than a live control's. #580
export const Off: StoryObj<typeof Dropdown> = {
  render: () => (
    <Stage>
      <div style={{ display: 'flex', gap: 12 }}>
        <Dropdown items={ACTIONS} ariaLabel="Row actions" triggerContent="Actions" />
        <Dropdown items={ACTIONS} ariaLabel="Row actions" triggerContent="Actions" disabled />
      </div>
    </Stage>
  ),
};

// Closed, so the trigger itself is the subject — and the end edge, for a menu that
// would otherwise run off the right of its column.
export const Closed: StoryObj<typeof Dropdown> = {
  render: () => (
    <Stage>
      <div style={{ display: 'flex', gap: 12 }}>
        <Dropdown items={ACTIONS} ariaLabel="Row actions" triggerContent="Actions" />
        <Dropdown items={ACTIONS} ariaLabel="More" triggerContent="More" align="end" />
      </div>
    </Stage>
  ),
};

/* A full-width row holding its items at its two ends, which is where a panel runs
 * out of screen. The 240px panel does not shrink with the view, so a trigger at
 * the row's end has nowhere to put one at 1280 either; the row only makes that
 * true at every width. Shut, because a shut panel is laid out too — and because
 * the containment is the same question in both states.
 * why: docs/components/actions.md#dropdown */
const Ends = ({ children }: { children: React.ReactNode }) => (
  <div style={{
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)',
  }}
  >
    {children}
  </div>
);

export const NearTheScreenEdges: StoryObj<typeof Dropdown> = {
  render: () => (
    <Stage>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', width: '100%' }}>
        <Ends>
          <Dropdown items={ACTIONS} ariaLabel="Period" triggerContent="Period" align="end" />
          <Dropdown items={ACTIONS} ariaLabel="Row actions" triggerContent="Actions" />
        </Ends>
        <Ends>
          <Dropdown items={ACTIONS} ariaLabel="Account" triggerContent="Account" align="end" />
          <Dropdown
            items={CURRENCIES}
            ariaLabel="Currency"
            search={{ placeholder: 'Find a currency' }}
          />
        </Ends>
      </div>
    </Stage>
  ),
};

// Pushes the trigger to `bottomGap`px above the viewport's bottom edge, in
// normal document flow rather than `position: fixed`. A panel left at its
// content height below the floor can only grow the page and let a reader
// reach it by scrolling when its trigger's own ancestors are in flow; a
// `position: fixed` wrapper would detach it the way `portal: true` does. #641
const EdgeStage = ({ bottomGap, children }: { bottomGap: number; children: React.ReactNode }) => (
  <div style={{
    minHeight: '100vh', boxSizing: 'border-box', display: 'flex', flexDirection: 'column',
    justifyContent: 'flex-end', paddingLeft: 24, paddingBottom: bottomGap,
  }}
  >
    {children}
  </div>
);

// Twelve rows, no `scroll` — the automatic cap has to reach without it — and a
// trigger pinned 300px above the bottom, the shape #489's acceptance names.
// stories/dropdown-reach.test.js opens this story by id to measure it in a
// real browser: both ends inside the viewport and the wheel over it scrolling
// the panel rather than the page.
const TWELVE: DropdownEntry[] = Array.from({ length: 12 }, (_, i) => ({ label: `Row ${i + 1}`, value: String(i + 1) }));
export const BottomEdge: StoryObj<typeof Dropdown> = {
  render: () => (
    <EdgeStage bottomGap={300}>
      <Dropdown items={TWELVE} ariaLabel="Account" triggerContent="Account" defaultOpen />
    </EdgeStage>
  ),
};

// Thirty rows and no `scroll`, with the room to spare: the panel stops at 300px, in the
// middle of a row, so the cut row shows that the list goes on.
// stories/dropdown-reach.test.js opens this story by id and counts the rows it shows.
const THIRTY: DropdownEntry[] = Array.from({ length: 30 }, (_, i) => ({ label: `Row ${i + 1}`, value: String(i + 1) }));
export const LongList: StoryObj<typeof Dropdown> = {
  render: () => (
    <div style={{ minHeight: 400 }}>
      <Dropdown items={THIRTY} ariaLabel="Account" triggerContent="Account" defaultOpen />
    </div>
  ),
};

// The floor's own case: a trigger with almost no room left, below even the
// 120px floor once the whole edge inset is spent. The panel is left at its
// content height instead, so the page grows and scrolls to reach every row.
// #502's review measured this with the trigger's own bottom 36px above the
// viewport's; #641's review found the sliver it drew before this was fixed.
export const NearBottomEdge: StoryObj<typeof Dropdown> = {
  render: () => (
    <EdgeStage bottomGap={36}>
      <Dropdown items={TWELVE} ariaLabel="Account" triggerContent="Account" defaultOpen />
    </EdgeStage>
  ),
};

// Jordan has a photo; Mia's photo does not load, so her letters show.
const PHOTOS: Record<string, string> = { 'Jordan Okafor': person, 'Mia Chen': 'photo-not-found.png' };
const Column = ({ children }: { children: React.ReactNode }) => (
  <div style={{ width: 'min(100%, 420px)' }}>{children}</div>
);
const PEOPLE: DropdownEntry[] = [
  { label: 'No one', value: '', avatar: { empty: true } },
  ...['Avery Example', 'Jordan Okafor', 'Mia Chen', 'Noor Haddad', 'Sam Rivera', 'Lena Novak'].map((name, i) => ({
    label: name, value: `user_${i + 1}`, avatar: { key: `user_${i + 1}`, name, src: PHOTOS[name] },
  })),
];

// A picker of people: each row and the trigger lead with the person's mark, the empty
// trigger shows the dashed ring, and the search field names the size of the set.
export const PersonPicker: StoryObj<typeof Dropdown> = {
  render: () => (
    <Column><Card>
      <Field label="Owner">{(control) => (
        <Dropdown {...control} variant="select" items={PEOPLE} placeholder="Choose a person" search={{ count: 214 }} />
      )}</Field>
    </Card></Column>
  ),
};

export const PersonPickerChosen: StoryObj<typeof Dropdown> = {
  render: () => (
    <Column><Card>
      <Field label="Owner">{(control) => (
        <Dropdown {...control} variant="select" items={PEOPLE.map((it) => ({ ...it, selected: it.label === 'Jordan Okafor' }))} value="Jordan Okafor" search={{ count: 214 }} defaultOpen />
      )}</Field>
    </Card></Column>
  ),
};

export const PersonPickerFailedPhoto: StoryObj<typeof Dropdown> = {
  render: () => (
    <Column><Card>
      <Field label="Owner">{(control) => (
        <Dropdown {...control} variant="select" items={PEOPLE.map((it) => ({ ...it, selected: it.label === 'Mia Chen' }))} value="Mia Chen" search={{ count: 214 }} defaultOpen />
      )}</Field>
    </Card></Column>
  ),
};

// A form dropdown whose rows carry a badge. The panel is as wide as the trigger, so the
// trigger makes room for each row's badge and check. why: docs/components/forms.md#fields
// The release candidate's long badge makes its row the widest, so the trigger must fit the badge.
const RELEASES: DropdownEntry[] = [
  { label: 'v1.3.0', value: '1.3.0', badge: 'Release candidate' },
  ...VERSIONS.map((it) => (typeof it === 'string' ? it : { ...it, selected: false })),
  { label: 'v0.9.0', value: '0.9.0', muted: 'Archived' },
];

export const FieldWithBadges: StoryObj<typeof Dropdown> = {
  render: () => {
    const [version, setVersion] = useState<string | number | undefined>();
    return (
      <Stage><Column><Card>
        <Field label="Version">{(control) => (
          <Dropdown {...control} variant="select" items={RELEASES} selectedValue={version} onSelect={setVersion}
            placeholder="Choose a version" defaultOpen />
        )}</Field>
      </Card></Column></Stage>
    );
  },
};

// A unit list with two categories, where an archived unit stays selectable. The Dropdown
// marks it with `muted`; the native select writes the same word into the option text.
// The units are fabricated. why: docs/components/actions.md#dropdown
const UNITS = [
  { label: 'Studios', items: [
    { label: 'Birch Studio', value: 'birch' },
    { label: 'Cedar Studio', value: 'cedar', muted: 'Archived' },
  ] },
  { label: 'Consultancies', items: [
    { label: 'Harbour Consulting', value: 'harbour' },
    { label: 'Kestrel Consulting', value: 'kestrel', muted: 'Archived' },
  ] },
];

export const MutedItem: StoryObj<typeof Dropdown> = {
  render: () => {
    const [unit, setUnit] = useState<string | number | undefined>('cedar');
    return (
      <Stage><Column><div className="ui-card-stack">
        <Card title="Native select">
          <SelectField label="Unit" defaultValue="cedar">
            {UNITS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.items.map((it) => (
                  <option key={it.value} value={it.value}>{it.muted ? `${it.label} (${it.muted})` : it.label}</option>
                ))}
              </optgroup>
            ))}
          </SelectField>
        </Card>
        <Card title="Dropdown">
          <Field label="Unit">{(control) => (
            <Dropdown {...control} variant="select" selectedValue={unit} onSelect={setUnit} sections={UNITS} defaultOpen />
          )}</Field>
        </Card>
      </div></Column></Stage>
    );
  },
};

// Fabricated demo events for the menu panel parts. #970
const EVENTS: DropdownEntry[] = [
  { label: 'Payout run PR-204 failed', value: 'payout', icon: 'circleX', description: 'The bank refused 2 transfers.' },
  { label: 'Mira Kade assigned you CMP-88', value: 'assign', icon: 'user', description: 'Spring offer landing page' },
  { label: 'Report March totals is ready', value: 'report', icon: 'download', description: 'CSV, 412 rows' },
];

// A panel whose rows did not load: the message and Retry take their place. Retry loads them,
// and the focus goes to the first row.
export const FailedLoad: StoryObj<typeof Dropdown> = {
  render: () => {
    const [failed, setFailed] = useState(true);
    return (
      <Stage>
        <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Notifications" defaultOpen
          items={failed ? [] : EVENTS}
          error={failed ? { message: 'Notifications did not load.', onRetry: () => setFailed(false) } : undefined} />
      </Stage>
    );
  },
};

// A panel head with a title and two wordless actions, named by their labels. Mark all read
// goes once nothing is unread, and the focus then goes to the first row.
export const HeadActions: StoryObj<typeof Dropdown> = {
  render: () => {
    const [unread, setUnread] = useState(true);
    const preferences = { label: 'Preferences', icon: 'gear' as const, onClick: () => {} };
    return (
      <Stage>
        <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Notifications" defaultOpen items={EVENTS}
          head={{ title: 'Notifications', actions: unread ? [{ label: 'Mark all read', icon: 'checkCheck', onClick: () => setUnread(false) }, preferences] : [preferences] }} />
      </Stage>
    );
  },
};

// Rows the reader has not read: a semibold label and the accent dot under the time, with no
// tint. Every row then runs the full panel width. Mark all read clears the marks.
export const UnreadRows: StoryObj<typeof Dropdown> = {
  render: () => {
    const [unread, setUnread] = useState(true);
    const times = ['4 min', '1 h', 'Yesterday'];
    const rows = EVENTS.map((e, i) => ({ ...e, aside: times[i], unread: unread && i < 2 }));
    return (
      <Stage>
        <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Notifications" defaultOpen items={rows}
          head={{ title: 'Notifications', actions: unread ? [{ label: 'Mark all read', icon: 'checkCheck', onClick: () => setUnread(false) }] : undefined }} />
      </Stage>
    );
  },
};

// Rows with parts, and nothing else: the title is the link, the failed payout holds Retry, and
// each row ends with its time and Archive. No icons, no head and no unread marks (#1087):
// UnreadRows and HeadActions show those.
const PART_EVENTS: DropdownItem[] = [
  { label: 'Payout run PR-204 for the March invoices failed', value: 'payout', href: '#payout',
    description: 'The bank refused two transfers because the account names did not match.',
    aside: '4 min', actions: [{ label: 'Retry', onClick: () => {} }] },
  { label: 'Report March totals is ready', value: 'report', href: '#report', aside: 'Yesterday' },
];

function PartsPanel() {
  const [gone, setGone] = useState<string[]>([]);
  const rows = PART_EVENTS.filter((e) => !gone.includes(String(e.value)))
    .map((e) => ({ ...e, onArchive: () => setGone((g) => [...g, String(e.value)]) }));
  return (
    <Stage>
      <Dropdown variant="menu" ariaLabel="Notifications" triggerContent="Notifications" defaultOpen items={rows} />
    </Stage>
  );
}

// Archive removes its row, and the focus takes the next row's title.
export const RowParts: StoryObj<typeof Dropdown> = { render: () => <PartsPanel /> };
