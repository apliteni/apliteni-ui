import { useEffect, useRef, useState, type MouseEvent } from 'react';
import {
  Badge, Button, Card, DataTable, Drawer, DrawerSection, FilterBar, KeyValueList, SearchField, TextArea, Toast, useToast, type Column, type Filter,
} from '../index';
import './ProjectDrawer.css';

type Status = 'In progress' | 'Late' | 'Done' | 'Draft';
type Project = { name: string; no: string; project: string; owner: string; area: string; status: Status; updated: string };

export const PROJECT_URL = 'https://example.com/projects/';
const TONE: Record<Status, string> = { 'In progress': 'info', Late: 'warn', Done: 'success', Draft: 'neutral' };
const NAMES = ['Website refresh', 'Yearly report', 'Office move to the second floor', 'Customer survey', 'Price list for 2027', 'New supplier contracts', 'Warehouse stock count',
  'Staff handbook', 'Delivery routes', 'Spring catalogue', 'Card terminal change', 'Loyalty programme', 'Energy audit', 'Shop window design'];
const OWNERS = ['Mira Lane', 'Tom Baker', 'Ana Flores', 'Sam Okoye'];
const AREAS = ['Design', 'Finance', 'Operations', 'Sales'];
const STATUSES: Status[] = ['In progress', 'Late', 'Done', 'Draft'];
const FILES = [['brief.pdf', '240 KB'], ['plan-2027.pdf', '1.2 MB'], ['budget.pdf', '96 KB'], ['floor-map.png', '410 KB']];

export const PROJECTS: Project[] = Array.from({ length: 28 }, (_, i) => ({
  name: `p-${120 - i}`, no: `#${120 - i}`, project: NAMES[i % NAMES.length], owner: OWNERS[i % OWNERS.length],
  area: AREAS[i % AREAS.length], status: STATUSES[i % STATUSES.length], updated: `${((30 - i) % 28) + 1} ${i < 3 ? 'Dec' : 'Nov'}`,
}));

const FILTERS: Filter[] = [
  { id: 'status', label: 'Status', value: '', items: [{ label: 'All statuses', value: '' }, ...STATUSES.map((value) => ({ label: value, value }))] },
  { id: 'owner', label: 'Owner', value: '', items: [{ label: 'All owners', value: '' }, ...OWNERS.map((value) => ({ label: value, value }))] },
];

export type ProjectDrawerProps = { defaultOpen?: string };

function Projects({ defaultOpen }: ProjectDrawerProps) {
  const push = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(FILTERS);
  const copy = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLAnchorElement>(null);
  const record = PROJECTS.find((item) => item.name === openId) ?? PROJECTS[0];
  const rows = PROJECTS.filter((row) => `${row.no} ${row.project}`.toLowerCase().includes(query.trim().toLowerCase())
    && filters.every((f) => !f.value || row[f.id as 'status' | 'owner'] === f.value));

  useEffect(() => {
    if (!defaultOpen) return;
    opener.current?.focus({ preventScroll: true });
    setOpenId(defaultOpen);
  }, [defaultOpen]);

  const open = (name: string) => (event: MouseEvent) => {
    event.preventDefault();
    setOpenId(name);
  };
  const close = () => { setOpenId(null); setComment(''); };
  const send = () => { close(); push({ tone: 'success', title: 'Comment sent' }); };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${PROJECT_URL}${record.no.slice(1)}`);
      push({ tone: 'success', title: 'Link copied' });
    } catch {
      push({ tone: 'danger', title: 'The link could not be copied', timer: false });
    }
  };

  const columns: Column<Project>[] = [
    { key: 'no', label: 'No.', cell: 'code' },
    { key: 'project', label: 'Project', cell: 'title',
      render: (row) => <a href={`${PROJECT_URL}${row.no.slice(1)}`} aria-haspopup="dialog" onClick={open(row.name)}
        ref={row.name === defaultOpen ? opener : undefined}>{row.project}</a> },
    { key: 'owner', label: 'Owner' },
    { key: 'status', label: 'Status', render: (row) => <Badge variant={TONE[row.status]}>{row.status}</Badge> },
    { key: 'updated', label: 'Updated' },
  ];

  return <>
    <main className="ui-app__main project-drawer">
      <h1>Projects</h1>
      <div className="ui-app__body">
        <div className="ui-toolbar">
          <SearchField size="sm" ariaLabel="Search projects" placeholder="Project or number" value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
          <FilterBar size="sm" clearVariant="link" clearLabel="Clear" filters={filters} focusAfterAction
            onClear={() => setFilters(FILTERS)} onChange={(id, value) => setFilters(filters.map((f) => (f.id === id ? { ...f, value: value ?? '' } : f)))} />
        </div>
        <Card elevation="flat">
          <DataTable columns={columns} rows={rows} selectable={false} pager={false} scroll scrollLabel="Projects" empty="No projects match these filters."
            rowState={(row) => (row.name === openId ? 'current' : undefined)} />
        </Card>
      </div>
    </main>
    <Drawer open={openId !== null} title={record.project} onClose={close} size="lg" initialFocusRef={copy}
      status={<Badge variant={TONE[record.status]}>{record.status}</Badge>}
      headerActions={<Button size="sm" ref={copy} onClick={copyLink}>Copy link</Button>}
      footer={<><Button variant="ghost" onClick={close}>Cancel</Button><Button variant="primary" disabled={!comment.trim()} onClick={send}>Send</Button></>}>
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
        <TextArea label="New comment" rows={3} hint="Mention a team member with @." value={comment} onChange={(event) => setComment(event.target.value)} />
      </DrawerSection>
    </Drawer>
  </>;
}

export function ProjectDrawer(props: ProjectDrawerProps) {
  return <Toast><Projects {...props} /></Toast>;
}
