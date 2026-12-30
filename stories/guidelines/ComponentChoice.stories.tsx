// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { ConfirmPicture, DrawerPicture, GuidelinePage, NoticePicture, Typed, noop } from '../_guideline';
import { Button } from '../../react/src/primitives/Button';
import { Callout } from '../../react/src/primitives/Callout';
import { Card } from '../../react/src/primitives/Card';
import { DataTable, type Column } from '../../react/src/DataTable';
import { Dropdown, type DropdownProps } from '../../react/src/Dropdown';
import { SelectField, TextField } from '../../react/src/Field';
import { Segmented } from '../../react/src/Segmented';
import { SelectionBar } from '../../react/src/SelectionBar';
import { SidebarNav } from '../../react/src/SidebarNav';
import { Tabs } from '../../react/src/Tabs';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { currencyItems } from '../_currencies.js';

const content = await loadGuideline('component-choice.md', new URL('../../guidelines/component-choice.md', import.meta.url));

const Stage = ({ mod = '', children }: { mod?: string; children: ReactNode }) =>
  <div className={`gl-stage${mod ? ` ${mod}` : ''}`}>{children}</div>;

const PairedActions = ({ cancel }: { cancel: 'ghost' | 'primary' }) => <Stage>
  <div className="gl-component-choice__pair" style={{ display: 'flex', gap: 'var(--space-3)' }}><Button variant={cancel}>Cancel</Button><Button variant="primary">Save</Button></div>
</Stage>;

const FILTERS = ['Any', 'Verified', 'Pending'];
const SCOPES = ['Team', 'Personal'].map(label => ({ label, value: label }));
// Filter tiles, then a toolbar separator before the next control. The don't drops the line.
const ScopeRow = ({ separator = true }: { separator?: boolean }) => <Stage><div className="ui-toolbar">
  <Segmented label="Scope" options={SCOPES} value="Team" onChange={noop} />
  {separator && <span className="ui-toolbar__sep" aria-hidden="true" />}
  <Button icon="filter">All filters</Button>
</div></Stage>;
// Both halves render open, so the stage keeps room below the trigger for the panel it drops.
const TwoWay = ({ states }: { states: [string, string] }) => <Stage>
  <Segmented label="Status" options={states.map(label => ({ label, value: label }))} value={states[0]} onChange={noop} />
</Stage>;
const Currency = (props: Partial<DropdownProps>) => <Stage><div style={{ minHeight: 400 }}>
  <Dropdown ariaLabel="Currency" items={currencyItems('EUR')} selectedValue="EUR" open onOpenChange={noop} {...props} />
</div></Stage>;

const CATEGORIES = ['Bank fees', 'Equipment rental and maintenance contracts for field teams and regional offices',
  'Insurance', 'Meals', 'Office supplies', 'Rent', 'Sales', 'Software', 'Training', 'Travel'].map(label => ({ label, value: label }));
const CategoryWidth = ({ shrink = false }: { shrink?: boolean }) => <Stage><div style={{ minHeight: 220 }}>
  <Typed query="Bank"><Dropdown ariaLabel="Category" items={CATEGORIES} search open onOpenChange={noop}
    panelClass={shrink ? 'gl-component-choice__shrink' : undefined} /></Typed>
</div></Stage>;

// A phone band with its menu button at the right, and the menu drawer open in a
// frame of its own below the band: a drawer is position: fixed. The pair differs
// only in the side the drawer comes from.
const SECTIONS = ['Overview', 'Payouts', 'Reports'].map(label => ({ id: label, label, href: '#' }));
const MenuOrigin = ({ side }: { side: 'left' | 'right' }) => <Stage>
  <div className="gl-component-choice__frame">
    <div className="gl-component-choice__band"><Button variant="ghost" icon="menu" iconOnly aria-label="Menu" /></div>
    <div className="gl-component-choice__under">
      <DrawerPicture title="Northwind" side={side} size="sm">
        <SidebarNav aria-label={`Menu sections, ${side}`} items={SECTIONS} active="Payouts" />
      </DrawerPicture>
    </div>
  </div>
</Stage>;

// Two of three documents selected. The do sets their status from the bar, and the don't from a
// menu on each row.
type Doc = { name: string; status: string };
const DOCS: Doc[] = [{ name: 'Field guide', status: 'Draft' }, { name: 'Release notes', status: 'Ready' }, { name: 'Test plan', status: 'Draft' }];
const STATUS = [{ label: 'Draft' }, { label: 'Ready' }];
const SELECTED = new Set(['Field guide', 'Release notes']);
const Rows = ({ bar }: { bar: boolean }) => {
  const columns: Column<Doc>[] = [{ key: 'name', label: 'Document', cell: 'title' },
    bar ? { key: 'status', label: 'Status' }
      : { key: 'status', label: 'Status', render: row => <Dropdown variant="select" ariaLabel={`Status of ${row.name}`} value={row.status} items={STATUS} onSelect={noop} /> }];
  return <Stage mod="gl-component-choice__rows">
    {/* Three rows need no filter bar. why: guidelines/dense-tables.md#give-a-long-table-its-filter-bar */}
    <Card><DataTable columns={columns} rows={DOCS} pager={false} caption={bar ? 'Documents' : 'Documents with a menu on each row'} scrollLabel={bar ? 'Documents' : 'Documents with a menu on each row'}
      selected={SELECTED} onToggle={noop} onTogglePage={noop} /></Card>
    {bar && <SelectionBar count={2} actions={[{ id: 'status', label: 'Status', items: STATUS }]} noun="documents" onAction={noop} onClear={noop} />}
  </Stage>;
};

const FormSize = ({ small = false, medium = false }: { small?: boolean; medium?: boolean }) => <Stage>
  <Card title="New invoice"><div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
    <TextField label="Invoice number" size={medium ? 'md' : undefined} defaultValue="INV-1042" style={{ width: '8rem' }} />
    <SelectField label="Status" size={small ? 'sm' : medium ? 'md' : undefined} defaultValue="draft" style={{ width: '8rem' }}>
      <option>Draft</option><option>Sent</option><option>Paid</option>
    </SelectField>
    <div><Button variant="primary" size={small ? 'sm' : medium ? 'md' : undefined}>Save</Button></div>
  </div></Card>
</Stage>;

const specimens = [
  { id: 'paired-actions', do: () => <PairedActions cancel="ghost" />, dont: () => <PairedActions cancel="primary" /> },
  { id: 'interrupt',
    do: () => <Stage mod="gl-stage--confirm"><ConfirmPicture title="Rotate this token?"
      body="The current token stops working the moment you do." cancelLabel="Keep token" confirmLabel="Rotate token" /></Stage>,
    dont: () => <Stage><Callout variant="info">Rotate this token? The current one stops working the moment you do.</Callout></Stage> },
  // No `action` on the don't: a warn toast carrying one paints --amber ink that
  // misses AA in light (#131), and the contrast walk reads this page.
  { id: 'transient',
    do: () => <Stage><Callout variant="warn">This token is shown once. Copy it now — you won’t see it again.</Callout></Stage>,
    dont: () => <Stage><NoticePicture tone="warn" title="This token is shown once" text="Copy it now — you won’t see it again." /></Stage> },
  { id: 'panels',
    do: () => <Stage><Segmented options={FILTERS.map(label => ({ label, value: label }))} value="Pending" onChange={noop} label="Status filter" /></Stage>,
    dont: () => <Stage><Tabs label="Status filter" value="Pending" onChange={noop}
      items={FILTERS.map(label => ({ value: label, label, panel: null }))} /></Stage> },
  { id: 'choice-form', do: () => <ScopeRow />, dont: () => <ScopeRow separator={false} /> },
  { id: 'choice-two-way', do: () => <TwoWay states={['Open', 'Closed']} />, dont: () => <TwoWay states={['On', 'Off']} /> },
  { id: 'form-control-size', do: () => <><FormSize /><FormSize medium /></>, dont: () => <FormSize small /> },
  { id: 'panel-origin', do: () => <MenuOrigin side="right" />, dont: () => <MenuOrigin side="left" /> },
  { id: 'dropdown-search',
    do: () => <Typed query="dollar"><Currency search={{ placeholder: 'Search currencies' }} /></Typed>,
    dont: () => <Currency scroll /> },
  { id: 'dropdown-width', do: () => <CategoryWidth />, dont: () => <CategoryWidth shrink /> },
  { id: 'selection-bar', do: () => <Rows bar />, dont: () => <Rows bar={false} /> },
];

const meta: Meta = { title: 'Guidelines/Component choice', parameters: { layout: 'fullscreen' } };
export default meta;

export const ComponentChoice: StoryObj = {
  name: 'Component choice',
  render: () => <GuidelinePage content={content} specimens={specimens}
    css={'<style>.gl-component-choice__frame{display:flex;flex-direction:column;height:320px;overflow:hidden;border-radius:var(--radius-md);'
      + 'background:var(--bg);box-shadow:inset 0 0 0 1px var(--border);}'
      + '.gl-component-choice__band{display:flex;justify-content:flex-end;padding:var(--space-2);'
      + 'border-bottom:1px solid var(--border);}'
      + '.gl-component-choice__under{position:relative;flex:1;}'
      // The bar's room sticks to the view's bottom on a page. In a picture it stays in the flow.
      + '.gl-component-choice__rows .ui-selection-room{position:static;}'
      + '.gl-component-choice__under .ui-drawer{position:absolute;}'
      + '.gl-component-choice__under .ui-drawer__panel{width:calc(100% - var(--space-12));}'
      // The menu column fills the panel, as the shell's own menu drawer has it, so a phone draws no sideways scroll.
      + '.gl-component-choice__under .ui-nav--side,.gl-component-choice__under .ui-nav--side>*{width:100%;}'
      // A quiet control that opens a drawn box hangs its padding, so its label starts on the box's text edge.
      + '.ui-dropdown>.gl-component-choice__shrink{inline-size:max-content;}'
      + '.gl-component-choice__pair>.ui-btn--ghost:first-child{margin-inline-start:calc(-1 * (var(--btn-pad-x) + 1px));}</style>'} />,
};
