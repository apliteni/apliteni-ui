import type { Meta, StoryObj } from '@storybook/react';
import { Denied } from './Loading';
import { Button } from './primitives/Button';
import { Card } from './primitives/Card';

// An access state, not a loading state, so it has its own folder (#1009).
const meta: Meta<typeof Denied> = { id: 'react-denied', title: 'Components/Denied', component: Denied };
export default meta;

export const PermissionDenied: StoryObj<typeof Denied> = {
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <Card>
        <Denied
          title="You don’t have access to this report"
          sub="Finance reports are visible to the finance and admin roles. Your token reads the account only."
          need="reports.read"
        >
          <Button variant="primary" icon="mail">Request access</Button>
          <Button variant="secondary">Back to overview</Button>
        </Denied>
      </Card>
    </div>
  ),
};
