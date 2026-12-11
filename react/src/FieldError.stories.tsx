import type { Meta, StoryObj } from '@storybook/react';
import { FieldError } from './FieldError';
import { Card } from './primitives/Card';

const meta: Meta<typeof FieldError> = { id: 'react-fielderror', title: 'Components/FieldError', component: FieldError };
export default meta;

export const UnderAnUnwrappedControl: StoryObj = {
  render: () => (
    <Card>
      <input className="ui-input" aria-invalid="true" aria-describedby="name-error" placeholder="Account name" />
      <FieldError id="name-error" error="Enter an account name." />
    </Card>
  ),
};
