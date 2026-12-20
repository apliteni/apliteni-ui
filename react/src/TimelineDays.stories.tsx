import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { EmptyState } from './EmptyState';
import { LoadMore } from './LoadMore';
import { Timeline, type TimelineEvent } from './Timeline';
import { TimelineDays, type TimelineDayRange } from './TimelineDays';
import { Card } from './primitives/Card';
import { VIEWPORTS, at } from './story-viewports';

const meta: Meta<typeof TimelineDays> = {
  title: 'Components/Timeline/Day filter',
  id: 'react-timeline-days',
  component: TimelineDays,
  parameters: { layout: 'fullscreen', viewport: { options: VIEWPORTS } },
};
export default meta;

const changes = [
  'Updated the display name.', 'Added a record to the review queue.',
  'Approved the review.', 'Updated the access level.', 'Archived the record.',
];
const counts = [2, 4, 1, 0, 3, 5, 0, 2, 6, 3, 0, 7, 5, 1, 6, 3, 2];
const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const history = Array.from({ length: 38 }, (_, index) => {
  const instant = new Date(Date.UTC(2026, 8, index + 1));
  const date = instant.toISOString().slice(0, 10);
  const count = counts[index % counts.length];
  const events: TimelineEvent[] = Array.from({ length: count }, (_unused, item) => ({
    id: `${date}-${item}`,
    kind: item % 2 ? 'rule' : 'person',
    actor: item % 2 ? 'Review rule' : 'Demo operator',
    dateTime: `${date}T0${item + 1}:00:00Z`,
    timestamp: `${dateLabel.format(instant)}, 0${item + 1}:00 UTC`,
    description: changes[item % changes.length],
  }));
  return { date, count, events };
});
const pageSize = 12;

function ActivityLog() {
  const [range, setRange] = useState<TimelineDayRange | null>(null);
  const [limit, setLimit] = useState(pageSize);
  const selected = range ? history.filter(day => range.start <= day.date && day.date <= range.end) : history;
  const entries = selected.flatMap(day => day.events).reverse();
  const shown = entries.slice(0, limit);

  return <main style={{ maxWidth: 'var(--container)', marginInline: 'auto', padding: 'var(--space-4)' }}>
    <div className="ui-stack">
      <h1 className="ui-page-title">Activity log</h1>
      <TimelineDays days={history} value={range} onChange={next => { setRange(next); setLimit(pageSize); }} />
      {shown.length
        ? <Card elevation="flat"><Timeline aria-label="Audit log" events={shown} /></Card>
        : <EmptyState variant="no-matches" level={2} title="No actions in these days" sub="Use Show all days to see actions outside this range." />}
      <LoadMore shown={shown.length} noun={['action', 'actions']} hasMore={shown.length < entries.length}
        onLoad={() => setLimit(limit + pageSize)} />
    </div>
  </main>;
}

export const BusyDays: StoryObj<typeof TimelineDays> = { render: ActivityLog };

export const Phone: StoryObj<typeof TimelineDays> = { render: ActivityLog, globals: at('phone') };
