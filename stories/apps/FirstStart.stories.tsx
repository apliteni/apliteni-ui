import type { Meta, StoryObj } from '@storybook/react';
import { illo } from '@apliteni/apliteni-ui';
import { Button } from '../../react/src/primitives/Button';

const meta: Meta = { title: 'Showcases/First start', id: 'apps-first-start', parameters: { layout: 'fullscreen' } };
export default meta;

const steps = [
  ['Connect a bank account', 'Payments from the account appear each morning.'],
  ['Check each category', 'Review the suggested category for each payment.'],
  ['Read the totals', 'The totals and charts follow the payments in the list.'],
];

const layout = `
  .first-start-center { text-align: center; }
  .first-start-body { display: grid; gap: var(--space-8); }
  .first-start-art { display: grid; justify-items: center; }
  .first-start-steps {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-8);
    list-style-position: inside;
  }
  .first-start-steps p { margin-block-start: var(--space-1); }
  @media (max-width: 720px) {
    .first-start-steps { grid-template-columns: 1fr; gap: var(--space-4); }
  }
`;

function FirstStartScreen({ variant }: { variant: 'link' | 'primary' }) {
  return <>
    <style>{layout}</style>
    <main className="ui-app__main">
      <h1 className="first-start-center">Every payment in one list</h1>
      <div className="ui-app__body">
        <div className="first-start-body">
          <div className="first-start-art" dangerouslySetInnerHTML={{ __html: illo('invoices') }} />
          <ol className="first-start-steps">
            {steps.map(([title, detail]) => <li key={title}>
              <strong>{title}</strong>
              <p>{detail}</p>
            </li>)}
          </ol>
          <div className="first-start-center">
            <Button variant={variant} href="?id=apps-first-start--import-guide&viewMode=story">Read import guide</Button>
          </div>
        </div>
      </div>
    </main>
  </>;
}

export const StartLink: StoryObj = { render: () => <FirstStartScreen variant="link" /> };
export const StartButton: StoryObj = { render: () => <FirstStartScreen variant="primary" /> };

export const ImportGuide: StoryObj = {
  render: () => <main className="ui-app__main">
    <h1>Import guide</h1>
    <div className="ui-app__body">
      <p>Open Accounts and select Connect account. Choose your bank and follow its instructions.</p>
      <p>Open Payments after the first import. Check the categories before you read the totals.</p>
    </div>
  </main>,
};
