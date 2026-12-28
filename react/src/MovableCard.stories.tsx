import type { Meta, StoryObj } from '@storybook/react';
import { Dropdown } from './Dropdown';
import { MovableCard } from './MovableCard';
import { Avatar } from './primitives/Avatar';
import { Badge } from './primitives/Badge';
import { Icon } from './primitives/Icon';

const meta: Meta = {
  id: 'react-movable-card',
  title: 'Components/Movable card',
  parameters: { layout: 'fullscreen' },
};
export default meta;

const page = { padding: 'var(--space-6)' } as const;
const columns = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, var(--panel-sm)), var(--panel-md)))', gap: 'var(--space-5)', alignItems: 'start' } as const;

const Menu = ({ task }: { task: string }) => <Dropdown variant="menu" align="end" chevron={false} ariaLabel={`Actions for ${task}`} title="Actions" title="Actions"
  triggerClass="ui-btn ui-btn--sm ui-btn--icon ui-btn--ghost" triggerContent={<Icon name="moreHorizontal" />}
  sections={[{ items: [{ label: 'Open', value: 'open' }, { label: 'Copy link', value: 'copy' }] }]} onSelect={() => undefined} />;

const Title = ({ task }: { task: string }) => <MovableCard.Title><a draggable={false} className="ui-link--quiet" href="#task">{task}</a></MovableCard.Title>;

const OFFSITE = 'Plan the team offsite';
const VENDORS = 'Update the vendor list';
const GUIDE = 'Write the onboarding guide for the new support team in Lisbon';

export const Parts: StoryObj = {
  render: () => <div style={page}>
    <div style={columns}>
      <MovableCard label={OFFSITE} action={<Menu task={OFFSITE} />}>
        <Title task={OFFSITE} />
        <MovableCard.Facts>
          <Badge variant="info">In progress</Badge>
          <span className="ui-eyebrow">18 Nov</span>
          <MovableCard.End><Avatar personKey="avery" name="Avery Lane" alone /></MovableCard.End>
        </MovableCard.Facts>
      </MovableCard>
      <MovableCard label={VENDORS} action={<Menu task={VENDORS} />}>
        <MovableCard.Facts><Badge variant="neutral">To do</Badge></MovableCard.Facts>
        <Title task={VENDORS} />
        <MovableCard.Facts>
          <span><Avatar personKey="lea" name="Lea Brandt" />Lea Brandt</span>
          <MovableCard.End><span className="ui-eyebrow ui-status--warn">3 days late</span></MovableCard.End>
        </MovableCard.Facts>
      </MovableCard>
      <MovableCard label={GUIDE} action={<Menu task={GUIDE} />}>
        <Title task={GUIDE} />
        <MovableCard.Facts>
          <Avatar personKey="maximiliana" name="Maximiliana Wintersteiger" alone />
          <span className="ui-eyebrow">2 Dec</span>
        </MovableCard.Facts>
      </MovableCard>
    </div>
  </div>,
};
