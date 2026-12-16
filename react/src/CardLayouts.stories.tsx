import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Card, CardSection } from './primitives/Card';
import { Button } from './primitives/Button';

// #987: the card's levels, row layouts, sections and header line, apart from the
// Components/Card stories so each file keeps its own layout glue under the gate's ceiling.
const meta: Meta = {
  id: 'react-card-layouts',
  title: 'Components/Card layouts',
  parameters: { layout: 'fullscreen' },
};
export default meta;

const page = { padding: 'var(--space-6)' } as const;
const column = { maxWidth: 'var(--measure)' } as const;
const cardGrid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, var(--panel-sm)), 1fr))', gap: 'var(--space-5)' } as const;

// A card names its level. Soft is a box of an overview, raised stands off the page,
// and flat draws no box. The names and amounts are fabricated.
export const Levels: StoryObj = {
  render: () => <div style={page}>
    <div style={cardGrid}>
      <Card elevation="soft" title="Soft card" sub="An edge and no shadow, for a box that stands beside other boxes." />
      <Card elevation="raised" title="Raised card" sub="The stronger edge and the faint shadow, for the head of a detail page." />
      <Card elevation="flat" title="Flat card" sub="No box and no inset, for a group of rows on a page." />
    </div>
  </div>,
};

const ACCOUNTS = [
  { name: 'Main account', bank: 'Northwind Bank', amount: '€24,180.00' },
  { name: 'Tax reserve', bank: 'Northwind Bank', amount: '€6,400.00' },
  { name: 'Card account', bank: 'Quillfield Bank', amount: '€1,312.50' },
];
const accountRows = ACCOUNTS.map((a) => <div className="ui-card__row" key={a.name}>
  <div><div className="lab">{a.name}</div><div className="hint">{a.bank}</div></div>
  <div className="ui-card__end"><span className="num">{a.amount}</span><Button variant="link" size="sm">Edit</Button></div>
</div>);

// Rows stand apart with a hairline, or with a step of space and no line.
export const RowLayouts: StoryObj = {
  render: () => <div style={page}>
    <div style={cardGrid}>
      <Card elevation="soft" rows="lines" title="Accounts">{accountRows}</Card>
      <Card elevation="soft" rows="space" title="Accounts">{accountRows}</Card>
    </div>
  </div>,
};

// Cards in one row take one height. The section above the last one takes the free space,
// so the closing figures stand at each card's end.
export const Sections: StoryObj = {
  render: () => <div style={page}>
    <div style={cardGrid}>
      <Card elevation="soft" rows="space" title="Money in">
        <CardSection>
          <div className="ui-stat__value num">€18,420.00</div>
          <div className="ui-stat__caption">1 to 30 November</div>
        </CardSection>
        <CardSection title="Top sources">
          <div className="ui-card__row"><div className="lab">Cedar Studio</div><span className="num">€9,600.00</span></div>
          <div className="ui-card__row"><div className="lab">Birch Studio</div><span className="num">€5,220.00</span></div>
          <div className="ui-card__row"><div className="lab">Atlas Freight</div><span className="num">€3,600.00</span></div>
        </CardSection>
        <CardSection title="Last 3 months average">
          <div className="ui-card__row"><div className="lab">Per month</div><span className="num">€17,050.00</span></div>
        </CardSection>
      </Card>
      <Card elevation="soft" rows="space" title="Money out">
        <CardSection>
          <div className="ui-stat__value num">€11,960.00</div>
          <div className="ui-stat__caption">1 to 30 November</div>
        </CardSection>
        <CardSection title="Top costs">
          <div className="ui-card__row"><div className="lab">Lumen Hosting</div><span className="num">€6,318.40</span></div>
        </CardSection>
        <CardSection title="Last 3 months average">
          <div className="ui-card__row"><div className="lab">Per month</div><span className="num">€12,400.00</span></div>
        </CardSection>
      </Card>
    </div>
  </div>,
};

// Hide folds the body away, and the band then ends the card with no line under it.
function SetupCard() {
  const [open, setOpen] = useState(true);
  return <Card elevation="raised" headLine title="Finish your setup"
    tools={<Button variant="link" size="sm" aria-expanded={open} aria-controls="setup-body" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'}</Button>}>
    <p id="setup-body" hidden={!open}>Connect a bank account to see your balance.</p>
  </Card>;
}

// headLine puts the title row on a band of its own. The round + button adds to a named
// group: it says its name aloud and on hover.
export const HeaderLine: StoryObj = {
  render: () => <div style={page}>
    <div style={column}><div className="ui-card-stack">
      <Card elevation="soft" rows="space" headLine title="Accounts"
        tools={<Button size="sm" iconOnly icon="plus" aria-label="Add account" title="Add account" />}>
        {accountRows}
      </Card>
      <SetupCard />
    </div></div>
  </div>,
};

// A flat group draws one line under its title. Its rows act with link buttons.
export const FlatGroup: StoryObj = {
  render: () => <div style={page}>
    <div style={column}><div className="ui-card-stack">
      <Card elevation="flat" rows="space" title="Accounts"
        tools={<Button size="sm" iconOnly icon="plus" aria-label="Add account" title="Add account" />}>
        {accountRows}
      </Card>
      <Card elevation="flat" rows="lines" title="Profile">
        <div className="ui-card__row"><div className="lab">Name</div><div className="ui-card__end"><span>Maya Lindqvist</span><Button variant="link" size="sm">Edit</Button></div></div>
        <div className="ui-card__row"><div className="lab">Calendar</div><Button variant="link" size="sm">Connect</Button></div>
      </Card>
    </div></div>
  </div>,
};

