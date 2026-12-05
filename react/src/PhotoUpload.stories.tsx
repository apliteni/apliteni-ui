import type { Meta, StoryObj } from '@storybook/react';
import { Card } from './primitives/Card';
import { PhotoUpload } from './PhotoUpload';
import person from '../../stories/assets/demo-person.png';

const meta: Meta<typeof PhotoUpload> = { id: 'react-photo-upload', title: 'Components/Photo upload', component: PhotoUpload };
export default meta;
type Story = StoryObj<typeof PhotoUpload>;

const inCard = (state: NonNullable<Story['args']>['state']) => <Card title="Profile photo"><PhotoUpload state={state} src={person} /></Card>;

export const Empty: Story = { id: 'react-photo-upload--empty', render: () => inCard('empty') };
export const Uploading: Story = { id: 'react-photo-upload--uploading', render: () => inCard('uploading') };
export const Failed: Story = { id: 'react-photo-upload--failed', render: () => inCard('failed') };
export const WrongType: Story = { id: 'react-photo-upload--wrong-type', render: () => inCard('wrong-type') };
export const TooLarge: Story = { id: 'react-photo-upload--too-large', render: () => inCard('too-large') };
export const Saved: Story = { id: 'react-photo-upload--saved', render: () => inCard('saved') };
