import { useRef, useState } from 'react';
import { Badge, Button, Card, DataTable, Drawer, DrawerSection, KeyValueList, TextArea } from '../../../../react/src';
import { Page, mount, useVariant } from '../shared';

type Status = 'In progress' | 'Late' | 'Done' | 'Draft';
type Project = { name: string; no: string; project: string; owner: string; area: string; status: Status; updated: string };

const TONE: Record<Status, string> = { 'In progress': 'info', Late: 'warn', Done: 'success', Draft: 'neutral' };
const NAMES = ['Website refresh', 'Yearly report', 'Office move to the second floor', 'Customer survey', 'Price list for 2027', 'New supplier contracts', 'Warehouse stock count',
  'Staff handbook', 'Delivery routes', 'Spring catalogue', 'Card terminal change', 'Loyalty programme', 'Energy audit', 'Shop window design'];
const OWNERS = ['Mira Lane', 'Tom Baker', 'Ana Flores', 'Sam Okoye'];
const AREAS = ['Design', 'Finance', 'Operations', 'Sales'];
const STATUSES: Status[] = ['In progress', 'Late', 'Done', 'Draft'];

const PROJECTS: Project[] = Array.from({ length: 28 }, (_, i) => ({
  name: `p-${120 - i}`, no: `#${120 - i}`, project: NAMES[i % NAMES.length], owner: OWNERS[i % OWNERS.length],
  area: AREAS[i % AREAS.length], status: STATUSES[i % STATUSES.length], updated: `${((30 - i) % 28) + 1} ${i < 3 ? 'Dec' : 'Nov'}`,
}));

const FILES = [['brief.pdf', '240 KB'], ['plan-2027.pdf', '1.2 MB'], ['budget.pdf', '96 KB'], ['floor-map.png', '410 KB']];

function App() {
  useVariant();
  const [openId, setOpenId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  // Why: the kit starts the focus on the first field of the body, and that scrolls a long body to its end.
  const first = useRef<HTMLButtonElement>(null);
  const record = PROJECTS.find((item) => item.name === openId) ?? PROJECTS[0];
  const close = () => { setOpenId(null); setComment(''); };
  const columns = [
    { key: 'no' as const, label: 'No.', cell: 'code' as const },
    { key: 'project' as const, label: 'Project', cell: 'title' as const,
      render: (row: Project) => <a id={`open-${row.name}`} href={`#${row.name}`} aria-haspopup="dialog" aria-current={row.name === openId ? 'true' : undefined} onClick={() => setOpenId(row.name)}>{row.project}</a> },
    { key: 'owner' as const, label: 'Owner' },
    { key: 'status' as const, label: 'Status', render: (row: Project) => <Badge variant={TONE[row.status]}>{row.status}</Badge> },
    { key: 'updated' as const, label: 'Updated' },
  ];
  return <>
    <Page title="Projects">
      <Card elevation="flat" className="proto-list"><DataTable columns={columns} rows={PROJECTS} selectable={false} pager={false} scroll scrollLabel="Projects" /></Card>
    </Page>
    <Drawer open={openId !== null} title={record.project} onClose={close} size="lg" initialFocusRef={first}
      status={<Badge variant={TONE[record.status]}>{record.status}</Badge>}
      headerActions={<Button size="sm" ref={first}>Copy link</Button>}
      footer={<><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="primary" disabled={!comment.trim()} onClick={close}>Send</Button></>}>
      <DrawerSection title="Details">
        <KeyValueList rows={[
          { label: 'Number', value: record.no }, { label: 'Owner', value: record.owner }, { label: 'Area', value: record.area },
          { label: 'Start', value: '4 Nov 2026' }, { label: 'Due', value: '29 Jan 2027' }, { label: 'Budget', value: '12,400.00 €' },
          { label: 'Updated', value: `${record.updated} 2026` },
        ]} />
      </DrawerSection>
      <DrawerSection title="Notes">
        <p>The new pages go live after the review. The review team checks the texts first and the pictures second. The owner agreed the dates with each area, and a change of the due date needs a new agreement.</p>
      </DrawerSection>
      <DrawerSection title="Attachments">
        <KeyValueList rows={FILES.map(([label, value]) => ({ label, value }))} />
      </DrawerSection>
      <DrawerSection title="Comments">
        <TextArea label="New comment" rows={3} hint="Mention a team member with @." value={comment} onChange={(e) => setComment(e.target.value)} />
      </DrawerSection>
    </Drawer>
  </>;
}

mount(App);
