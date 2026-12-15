import type { Meta, StoryObj } from '@storybook/react';
import { illo } from '@apliteni/apliteni-ui';
import { Callout } from './primitives/Callout';
import { Button } from './primitives/Button';
import { Card } from './primitives/Card';

const meta: Meta<typeof Callout> = {
  id: 'react-callout-banner',
  title: 'Components/Callout banner',
  component: Callout,
  parameters: { layout: 'fullscreen' },
};
export default meta;

const reports = [
  { name: 'Monthly revenue', run: '1 Dec 2026' },
  { name: 'Open invoices', run: '30 Nov 2026' },
  { name: 'Refunds by week', run: '28 Nov 2026' },
  { name: 'New customers', run: '24 Nov 2026' },
];

const page = { padding: 'var(--space-6) var(--space-4)', maxWidth: 'var(--container)', marginInline: 'auto' } as const;

function BannerPage({ title }: { title: string }) {
  return (
    <div style={page}><div className="ui-card-stack">
      <Callout title={title} level={2} onDismiss={() => {}} focusAfterAction
        actions={<Button size="sm">Schedule a report</Button>}
        media={<div aria-hidden="true" dangerouslySetInnerHTML={{ __html: illo('inbox') }} />}>
        Send a report to your team each Monday. Choose the report, the people and the time.
      </Callout>
      <section className="ui-focusable" tabIndex={-1} aria-label="Reports">
        <Card title="Reports" elevation="flat" rows="space">
          {reports.map(r => <div className="ui-card__row" key={r.name}>
            <div className="lab">{r.name}</div>
            <div className="ui-card__end">{r.run}</div>
          </div>)}
        </Card>
      </section>
    </div></div>
  );
}

export const Banner: StoryObj = { render: () => <BannerPage title="Scheduled reports" /> };
export const LongTitle: StoryObj = {
  render: () => <BannerPage title="Scheduled reports for each team, each week and each time zone of your company" />,
};
