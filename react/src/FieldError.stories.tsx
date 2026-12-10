import type { Meta, StoryObj } from '@storybook/react';
import { FieldError } from './FieldError';

const meta: Meta<typeof FieldError> = { id: 'react-fielderror', title: 'Components/FieldError', component: FieldError };
export default meta;

export const UnderAnUnwrappedControl: StoryObj = {
  render: () => (
    <div style={{ padding: 40, minHeight: '100vh', maxWidth: 480 }}>
      <input className="ui-input" aria-invalid="true" aria-describedby="name-error" placeholder="Account name" />
      <FieldError id="name-error" error="Enter an account name." />
    </div>
  ),
};
