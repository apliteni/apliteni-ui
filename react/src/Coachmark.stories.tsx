import { useId, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Coachmark } from './Coachmark';
import { Badge } from './primitives/Badge';
import { Button } from './primitives/Button';
import { Card } from './primitives/Card';

const TIP = { title: 'Export is new', text: 'Download this list as a CSV file or an Excel file.' };
const LONG = {
  title: 'Export is new for each list in the workspace',
  text: 'Download this list as a CSV file or an Excel file. The file holds the rows that the filters show, in the order of the list.',
};
const LINK = { label: 'See the file format', href: '#file-format' };

const INVOICES = [
  { key: 'INV-2041', client: 'Northwind Trading', amount: '€1,240.00', status: 'Paid', tone: 'success' },
  { key: 'INV-2042', client: 'Fabrikam Retail', amount: '€860.00', status: 'Due in 3 days', tone: 'neutral' },
  { key: 'INV-2043', client: 'Contoso Studio', amount: '€2,150.00', status: 'Overdue', tone: 'danger' },
] as const;

type SampleProps = { open?: boolean; link?: boolean; long?: boolean };

function Invoices({ open = true, link = false, long = false }: SampleProps) {
  const tipId = useId();
  const part = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(open);
  const tip = long ? LONG : TIP;
  return <main className="ui-app__main">
    <div className="ui-app__title-row">
      <h1>Invoices</h1>
      <div className="ui-app__tools">
        <Button variant="secondary" icon="listFilter">Filters</Button>
        <Button ref={part} variant="secondary" icon="download" aria-describedby={shown ? tipId : undefined}>Export</Button>
      </div>
    </div>
    {shown && <Coachmark id={tipId} target={part} title={tip.title} text={tip.text}
      link={link ? LINK : undefined} onClose={() => setShown(false)} />}
    <div className="ui-app__body">
      <Card elevation="flat" rows="lines">
        {INVOICES.map((row) => <div className="ui-card__row" key={row.key}>
          <div><div className="lab">{row.client}</div><div className="hint">{row.key}</div></div>
          <div className="ui-card__end"><span className="num">{row.amount}</span><Badge variant={row.tone}>{row.status}</Badge></div>
        </div>)}
      </Card>
    </div>
  </main>;
}

const SIZES = {
  phone: ['Phone', 390, 844, 'mobile'],
  tablet: ['Tablet', 820, 1180, 'tablet'],
  laptop: ['Laptop', 1280, 800, 'desktop'],
  large: ['Large screen', 1920, 1080, 'desktop'],
} as const;
type Size = keyof typeof SIZES;
const options = Object.fromEntries(Object.entries(SIZES).map(([key, [name, width, height, type]]) =>
  [key, { name, styles: { width: `${width}px`, height: `${height}px` }, type }]));

const meta = {
  title: 'Components/Coachmark',
  id: 'react-coachmark',
  component: Invoices,
  parameters: { layout: 'fullscreen', viewport: { options } },
} satisfies Meta<typeof Invoices>;
export default meta;
type Story = StoryObj<typeof meta>;

const shown = (value: Size): Story => ({ args: { link: true }, globals: { viewport: { value, isRotated: false } } });

export const Tip: Story = {};
export const WithLink: Story = { args: { link: true } };
export const LongText: Story = { args: { link: true, long: true } };
export const Closed: Story = { args: { open: false } };
export const Phone = shown('phone');
export const Tablet = shown('tablet');
export const Laptop = shown('laptop');
export const LargeScreen = shown('large');
