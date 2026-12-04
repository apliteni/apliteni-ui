import type { Meta, StoryObj } from '@storybook/react';
import { Denied } from '../Loading';
import { Button } from '../primitives/Button';
import { Card } from '../primitives/Card';

// An access state that a screen shows in place of its content, so it sits with the showcases.
// The explicit id keeps its links stable (#1009).
const meta: Meta<typeof Denied> = { id: 'showcases-denied', title: 'Showcases/Denied', component: Denied };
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
