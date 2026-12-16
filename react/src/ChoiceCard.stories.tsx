import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { ChoiceCard, ChoiceCards } from './ChoiceCard';
import { Card } from './primitives/Card';
import { Badge } from './primitives/Badge';
import { Avatar } from './primitives/Avatar';
import { Button } from './primitives/Button';
import { TextField } from './Field';

const meta: Meta = {
  id: 'react-choicecard',
  title: 'Components/Choice card',
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
  },
};
export default meta;
type Story = StoryObj;

const page = { padding: 'var(--space-6)' } as const;

const uploading = (busy: boolean) => <ChoiceCard title="Upload files" badge={<Badge variant="success">Ready now</Badge>} art="invoices"
  facts={['PDF, JPG and PNG files', 'Up to 50 files at one time', 'Read in about 1 minute']}
  primary action={{ label: 'Upload', busy }} />;
const upload = uploading(false);
const email = (blocked: boolean) => <ChoiceCard title="Forward by email" badge={<Badge variant="info">Beta</Badge>} art="inbox"
  facts={['Reads each attachment', 'No file limit', 'Read in about 5 minutes']}
  action={{ label: 'Get the address' }} link={{ label: 'How it works', href: '#how-it-works' }}
  blocked={blocked ? { reason: 'Email import is not in the Starter plan.', link: { label: 'See plans', href: '#plans' } } : undefined} />;
const invite = <ChoiceCard title="Invite your accountant" badge={<Badge variant="neutral">2 seats left</Badge>} art="people"
  facts={['They upload for you', 'No file limit', 'Read in about 1 working day']}
  action={{ label: 'Invite' }} />;

export const Choice: Story = {
  render: () => <div style={page}><ChoiceCards>{upload}{email(false)}</ChoiceCards></div>,
};
export const Three: Story = {
  render: () => <div style={page}><ChoiceCards>{upload}{email(false)}{invite}</ChoiceCards></div>,
};
export const Busy: Story = {
  render: () => <div style={page}><ChoiceCards>{uploading(true)}{email(false)}</ChoiceCards></div>,
};
export const NoAccess: Story = {
  render: () => <div style={page}><ChoiceCards>{upload}{email(true)}</ChoiceCards></div>,
};

// Why: Seats takes a third of the measure, as in look A, and the full column at the kit phone width of 560px and below.
function PreviewForm() {
  const [name, setName] = useState('Northwind Trading');
  const [seats, setSeats] = useState('3');
  const count = Number(seats);
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return <div style={page}><ChoiceCards>
    <Card elevation="soft">
      <form style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', blockSize: '100%' }} onSubmit={(event) => event.preventDefault()}>
        <TextField label="Company name" value={name} onChange={(event) => setName(event.target.value)} />
        <TextField label="Seats" style={{ maxInlineSize: 'max(calc(var(--measure) / 3), min(100%, (561px - 100vw) * 1000))' }} type="number" inputMode="numeric" min={1} value={seats} onChange={(event) => setSeats(event.target.value)} />
        <div className="ui-choice__end"><Button variant="primary" type="submit">Create</Button></div>
      </form>
    </Card>
    <ChoiceCard title={name || '[Company name]'} badge={<Badge variant="neutral">Preview</Badge>}
      art={<Avatar name={name} size={48} personKey={7} />}
      facts={[`${slug || 'company'}@in.example.com`, count === 1 ? '1 seat' : `${count || 0} seats`, 'Starter plan']} />
  </ChoiceCards></div>;
}

export const Preview: Story = { render: () => <PreviewForm /> };

const at = (story: Story, value: 'phone' | 'tablet' | 'laptop'): Story => ({ ...story, globals: { viewport: { value, isRotated: false } } });

export const ThreePhone = at(Three, 'phone');
export const ThreeTablet = at(Three, 'tablet');
export const ThreeLaptop = at(Three, 'laptop');
export const PreviewPhone = at(Preview, 'phone');
