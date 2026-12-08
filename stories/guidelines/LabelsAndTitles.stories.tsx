// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { GuidelinePage, noop } from '../_guideline';
import { Avatar } from '../../react/src/primitives/Avatar';
import { Badge } from '../../react/src/primitives/Badge';
import { Card } from '../../react/src/primitives/Card';
import { Dropdown, type DropdownSection } from '../../react/src/Dropdown';
import { FilterBar } from '../../react/src/FilterBar';
import { Icon } from '../../react/src/primitives/Icon';
import { TextField } from '../../react/src/Field';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';

const content = await loadGuideline('labels-and-titles.md', new URL('../../guidelines/labels-and-titles.md', import.meta.url));

const Stage = ({ children }: { children: ReactNode }) => <div className="gl-stage">{children}</div>;

const Figure = ({ label, value, children }: { label: string; value: string; children: ReactNode }) => <div>
  <div className="ui-eyebrow">{label}</div>
  <div style={{ font: 'var(--weight-semibold) var(--text-xl)/var(--line-section) var(--font-display)', color: 'var(--strong)', margin: 'var(--space-1) 0 var(--space-2)' }}>{value}</div>
  {children}
</div>;
const Band = ({ a, b }: { a: [string, string]; b: [string, string] }) => <Stage>
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
    <Figure label={a[0]} value="€4.81M"><Badge variant="success">{a[1]}</Badge></Figure>
    <Figure label={b[0]} value="14"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}><span className="ui-card__glyph"><Icon name="alert" /></span>{b[1]}</span></Figure>
  </div>
</Stage>;

// The chips are the frame: a reader looking at the row knows what the button clears.
const ClearRow = ({ clearLabel }: { clearLabel: string }) => <Stage>
  <FilterBar clearLabel={clearLabel} onClear={noop} onChange={noop} filters={[
    { id: 'period', label: 'Period', value: 'This quarter', items: [{ label: 'This quarter', value: 'This quarter' }] },
    { id: 'status', label: 'Status', value: 'Paid', items: [{ label: 'Paid', value: 'Paid' }] }]} />
</Stage>;

// Inside the shell's main column, so the h1 takes the page title's rank.
const Page = ({ children }: { children: ReactNode }) => <Stage>
  <div className="ui-app__main" style={{ padding: 0, ['--ui-app-main' as string]: '100%' }}><h1>Overview</h1>{children}</div>
</Stage>;

// The faded halves use the kit's own muted classes: a supporting card title and a chart caption.
const Cashflow = ({ faded, children }: { faded?: boolean; children?: ReactNode }) => <Stage><div className="ui-card">
  <h2 className={faded ? 'ui-card__title ui-card__title--muted' : 'ui-card__title'}>Monthly cashflow</h2>
  <div className="ui-card__sub">Income and expenses by month.</div>{children}</div></Stage>;

// A unit picker, open. The do names each category with the kit's group label; the don't
// writes the same category as a disabled row among the units.
const UNITS: DropdownSection[] = [
  { label: 'Studios', items: [{ label: 'Birch Studio', value: 'birch', selected: true }, { label: 'Cedar Studio', value: 'cedar', muted: 'Archived' }] },
  { label: 'Consultancies', items: [{ label: 'Harbour Consulting', value: 'harbour' }, { label: 'Kestrel Consulting', value: 'kestrel' }] },
];
const Units = ({ sections }: { sections: DropdownSection[] }) => <Stage><div style={{ minHeight: 300 }}>
  <Dropdown ariaLabel="Unit" variant="select" sections={sections} open onOpenChange={noop} />
</div></Stage>;
const FLAT: DropdownSection[] = [{ items: UNITS.flatMap((group) => [{ label: group.label!, disabled: true }, ...(group.items || [])]) }];

// A history card's head. The do gives each fact its own kit part; the don't sets the same four
// facts in the muted caption line. A bare glyph strokes under 1.5px, so the stage glyph takes the
// card row glyph's box and stroke.
const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2) var(--space-5)' } as const;
const pair = { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' } as const;
const History = ({ children }: { children: ReactNode }) => <Stage><Card title="Who pays">{children}</Card></Stage>;

const specimens = [
  { id: 'text-ink', do: () => <Cashflow />,
    dont: () => <Cashflow faded><p className="ui-chart__caption">Income and expenses by month.</p></Cashflow> },
  { id: 'text-ink-exceptions',
    do: () => <Stage><TextField label="Campaign" placeholder="Search campaigns" /></Stage>,
    dont: () => <Cashflow><p className="ui-chart__caption">Updated 5 minutes ago</p></Cashflow> },
  { id: 'sentence-case',
    do: () => <Band a={['Income', '+12% on last year']} b={['Invoices waiting', '3 overdue']} />,
    dont: () => <Band a={['INCOME', '+12% ON LAST YEAR']} b={['INVOICES WAITING', '3 OVERDUE']} /> },
  { id: 'no-repeated-noun', do: () => <ClearRow clearLabel="Clear all" />, dont: () => <ClearRow clearLabel="Clear all filters" /> },
  { id: 'title-rank',
    do: () => <Page><Card title="Monthly cashflow" sub="Income and expenses by month." /></Page>,
    dont: () => <Page><div className="ui-card"><h1>Monthly cashflow</h1>
      <div className="ui-card__sub">Income and expenses by month.</div></div></Page> },
  { id: 'title-is-heading',
    do: () => <><Page><Card title="Monthly cashflow" sub="Income and expenses by month." /></Page>
      <div className="gl-cursor">Outline: Overview › Monthly cashflow</div></>,
    dont: () => <><Page><div className="ui-card"><div className="ui-card__title">Monthly cashflow</div>
      <div className="ui-card__sub">Income and expenses by month.</div></div></Page>
      <div className="gl-cursor">Outline: Overview</div></> },
  { id: 'eyebrow-names-the-kind',
    do: () => <Stage><div className="ui-card"><div className="ui-eyebrow">Last 30 days</div>
      <h2 className="ui-card__title">Top contractors</h2><div className="ui-card__sub">Paid out, by counterparty.</div></div></Stage>,
    dont: () => <Stage><div className="ui-card"><div className="ui-eyebrow">Top contractors</div>
      <div className="ui-card__sub">Paid out, by counterparty.</div></div></Stage> },
  { id: 'category-compact', do: () => <Units sections={UNITS} />, dont: () => <Units sections={FLAT} /> },
  { id: 'distinct-facts',
    do: () => <History><div style={row}>
      <Badge variant="info">Answer changed</Badge>
      <span style={pair}><Avatar personKey="alex-morgan" name="Alex Morgan" />Alex Morgan</span>
      <time dateTime="2026-12-03T16:40">Dec 3, 2026, 4:40 PM</time>
      <span style={pair}><span className="ui-card__glyph"><Icon name="layers" /></span>At stage 2</span>
    </div></History>,
    dont: () => <History><p className="ui-chart__caption" style={row}>
      <span>Alex Morgan</span><span>Dec 3, 2026, 4:40 PM</span><span>Stage 2 at change</span><span>Answer changed</span>
    </p></History> },
];

const meta: Meta = { title: 'Guidelines/Labels and titles', parameters: { layout: 'fullscreen' } };
export default meta;

export const LabelsAndTitles: StoryObj = {
  name: 'Labels and titles',
  render: () => <GuidelinePage content={content} specimens={specimens} />,
};
