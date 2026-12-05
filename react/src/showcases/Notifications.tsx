import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { icon } from '@apliteni/apliteni-ui';
import { AppShell } from '../AppShell';
import { DataTable } from '../DataTable';
import { Dropdown, type DropdownItem } from '../Dropdown';
import { EmptyState } from '../EmptyState';
import { BusyRegion, Skeleton, SkeletonTable } from '../Loading';
import { Badge } from '../primitives/Badge';
import { Button } from '../primitives/Button';
import { Callout } from '../primitives/Callout';
import { Toast, useToast } from '../Toast';
import './Notifications.css';

/* An action is a small button in the panel row, and `done` is its toast. */
type Action = { label: string; variant?: 'ghost'; done: string };
type Note = { id: string; glyph: string; title: string; sub: string; time: string; unread: boolean; text: string;
  path: string; record: string; section: string; actions?: Action[] };
export type NotificationsLoad = 'loading' | 'unread' | 'read' | 'empty' | 'error';
export type NotificationsPage = 'campaigns' | 'notifications' | 'record';

/* Fabricated demo notifications. The first three are unread, so the bell counts 3.
   A circled glyph is a state, so a failed run and a finished export take one. Each opens its record's own page,
   where the title names the record and the text says what happened, so no fact shows twice.
   Each has one title line and one short line of text (#970 round 4). */
const NOTES: Note[] = [
  { id: 'payout', glyph: 'circleX', title: 'Payout run PR-204 failed', sub: 'The bank refused 2 transfers.', time: '4 min', unread: true,
    path: '/payouts/pr-204', record: 'Payout run PR-204', section: '/payouts',
    text: 'The bank refused 2 of 18 transfers.', actions: [{ label: 'Retry', done: 'Payout run PR-204 sent again' }] },
  { id: 'invite', glyph: 'user', title: 'Mira Kade invited you', sub: 'CMP-88, editor role', time: '1 h', unread: true,
    path: '/campaigns/cmp-88', record: 'CMP-88 landing page', section: '/campaigns',
    text: 'Mira Kade invited you to edit this campaign.',
    actions: [{ label: 'Accept', done: 'Invite accepted' }, { label: 'Decline', variant: 'ghost', done: 'Invite declined' }] },
  { id: 'comment', glyph: 'chat', title: 'Jon Avery on Spring offer', sub: 'Can we move the start date?', time: '3 h', unread: true,
    path: '/campaigns/spring-offer', record: 'Spring offer', section: '/campaigns',
    text: 'Jon Avery asked: Can we move the start date?' },
  { id: 'report', glyph: 'download', title: 'Report March totals is ready', sub: 'CSV, 412 rows', time: '1 d', unread: false,
    path: '/reports/march-totals', record: 'March totals', section: '/reports',
    text: 'The report is ready to download as a CSV file of 412 rows.' },
  { id: 'export', glyph: 'circleCheck', title: 'Export of campaign stats finished', sub: 'CSV, 96 rows', time: '2 d', unread: false,
    path: '/reports/campaign-stats', record: 'Campaign stats', section: '/reports',
    text: 'The export finished as a CSV file of 96 rows.' },
];
const CAMPAIGNS = [
  { name: 'Spring offer', status: 'Active', tone: 'success', visits: '1,240' },
  { name: 'CMP-88 landing page', status: 'Draft', tone: 'neutral', visits: '0' },
  { name: 'Winter sale', status: 'Ended', tone: 'neutral', visits: '8,310' },
];
const SECTIONS = [
  { href: '/campaigns', label: 'Campaigns', icon: 'home' },
  { href: '/reports', label: 'Reports', icon: 'download' },
  { href: '/payouts', label: 'Payouts', icon: 'calendar' },
  { href: '/settings', label: 'Settings', icon: 'gear' },
];
const FAILED = 'Notifications did not load. Check the connection, then try again.';
const START = { campaigns: '/campaigns', notifications: '/notifications', record: NOTES[0].path };

/* A bare glyph strokes under 1.5px, so each takes a kit glyph class that sets its box and stroke:
   the bell the nav glyph's, as the head control does, and a page row the panel row's. */
const Glyph = ({ name, className }: { name: string; className?: string }) => <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon(name) }} />;
/** The count the badge shows: 99+ above 99. */
export const bellCount = (count: number) => count > 99 ? '99+' : String(count);
/** The bell's accessible name: the count is in the sentence, never only in the badge, and it
 *  is the count the badge shows, so a name heard and a count seen agree. */
export const bellName = (count: number) => count > 0 ? `Notifications, ${bellCount(count)} unread` : 'Notifications';

/* The unread set, shared by the showcase and the Notifications guideline. Opening a notification
   marks it read. Mark all read says so in a toast with Undo, and leaves the opened set alone. */
function useNotes(initialLoad: NotificationsLoad, initialSeen: string[]) {
  const toast = useToast();
  const [load, setLoad] = useState(initialLoad);
  const [seen, setSeen] = useState(initialSeen);
  const [archived, setArchived] = useState<string[]>([]);
  const [acted, setActed] = useState<string[]>([]);
  const notes = load === 'unread' || load === 'read' ? NOTES.filter(note => !archived.includes(note.id)).map(note => ({ ...note,
    unread: load === 'unread' && note.unread && !seen.includes(note.id), actions: acted.includes(note.id) ? undefined : note.actions })) : [];
  const count = notes.filter(note => note.unread).length;
  const see = (note: Note) => setSeen(ids => ids.includes(note.id) ? ids : [...ids, note.id]);
  const announce = (marked: number) => toast({ title: `${marked} notifications marked read`, action: { label: 'Undo', onClick: () => setLoad('unread') } });
  const markAllRead = () => { setLoad('read'); announce(count); };
  /* Archive removes the row, and its toast holds Undo for 8 seconds. An action marks its row read and leaves it. */
  const archive = (note: Note) => {
    setArchived(ids => [...ids, note.id]);
    toast({ title: 'Notification archived', timer: 8, action: { label: 'Undo', onClick: () => setArchived(ids => ids.filter(id => id !== note.id)) } });
  };
  const act = (note: Note, action: Action) => { see(note); setActed(ids => [...ids, note.id]); toast({ title: action.done }); };
  return { load, setLoad, notes, count, see, announce, markAllRead, archive, act };
}

const title = (note: Note) => <>{note.title}{note.unread && <span className="ui-sr">, unread</span>}</>;

type BellProps = { notes: Note[]; load: NotificationsLoad; open: boolean; onOpenChange: (open: boolean) => void; align?: 'start' | 'end';
  onMarkAllRead: () => void; onRetry: () => void; onOpen: (note: Note) => void; onSettings: () => void;
  onArchive: (note: Note) => void; onAct: (note: Note, action: Action) => void };

/* The bell and its panel of the latest notifications, the same in the showcase and the guideline.
   The panel's own head, error and unread rows keep the focus in the panel when Mark all read or
   Retry leaves. */
function Bell({ notes, load, open, onOpenChange, align = 'start', onMarkAllRead, onRetry, onOpen, onSettings, onArchive, onAct }: BellProps) {
  const count = notes.filter(note => note.unread).length;
  const preferences = { label: 'Preferences', icon: 'gear' as const, onClick: onSettings };
  // The head's Preferences is the empty panel's one way on, so the empty state has no button (#970 round 4).
  const nothing = <EmptyState level={0} icon="bell" title="No notifications" sub="Mentions, assignments and failed runs show here." />;
  const items: DropdownItem[] = notes.map(note => ({ label: note.title, value: note.id, href: note.path, icon: note.glyph,
    description: note.sub, aside: note.time, unread: note.unread, onArchive: () => onArchive(note),
    actions: note.actions?.map(a => ({ label: a.label, variant: a.variant, onClick: () => onAct(note, a) })) as DropdownItem['actions'] }));
  // A ghost button's trigger: no edge at rest, the edge under the pointer (#970 round 4).
  return <Dropdown variant="menu" chevron={false} ariaLabel={bellName(count)} align={align} triggerClass="ui-btn--ghost"
    panelClass="notifications__panel" scroll={520} open={open} onOpenChange={onOpenChange}
    triggerContent={<><Glyph name="bell" className="ui-nav__ic" />{count > 0 && <span className="ui-dropdown__count" aria-hidden="true"><Badge>{bellCount(count)}</Badge></span>}</>}
    head={{ title: 'Notifications', actions: count > 0 ? [{ label: 'Mark all read', icon: 'checkCheck', onClick: onMarkAllRead }, preferences] : [preferences] }}
    error={load === 'error' ? { message: 'Notifications did not load.', onRetry } : undefined}
    footer={<>
      {load === 'loading' && <div className="ui-dropdown__foot"><Skeleton lines={3} /></div>}
      {(load === 'empty' || (load !== 'loading' && load !== 'error' && !notes.length)) && nothing}
    </>}
    items={items}
    onSelect={value => onOpen(notes.find(note => note.id === value)!)}
    // The row opens its record in this showcase, not at its href.
    row={(_, props) => <a {...props} onClick={event => { event.preventDefault(); props.onClick(event); }} />} />;
}

/* The bell alone, as the Notifications guideline shows it: the showcase's panel and rows, open
   in the page flow. A row opens its record under the bell. Opening a dropdown closes every
   other one, so a page with several bells pins all but one open, as the Dropdown guideline
   does. The free bell opens after the pinned ones have mounted, so their opening does not shut it. */
export function NotificationsBell({ initialLoad = 'unread', pinned = false }: { initialLoad?: NotificationsLoad; pinned?: boolean }) {
  return <Toast><BellOnly initialLoad={initialLoad} pinned={pinned} /></Toast>;
}

function BellOnly({ initialLoad, pinned }: { initialLoad: NotificationsLoad; pinned: boolean }) {
  const { load, setLoad, notes, see, markAllRead, archive, act } = useNotes(initialLoad, []);
  const [shown, setShown] = useState(pinned);
  const [opened, setOpened] = useState<Note | null>(null);
  useEffect(() => { setShown(true); }, []);
  const setOpen = (next: boolean) => { if (!pinned) setShown(next); };
  return <>
    <Bell notes={notes} load={load} open={shown} onOpenChange={setOpen} onMarkAllRead={markAllRead} onRetry={() => setLoad('unread')}
      onOpen={note => { see(note); setOpened(note); setOpen(false); }} onSettings={() => setOpen(false)} onArchive={archive} onAct={act} />
    {opened && <section className="notifications__record" aria-label={opened.record}><b>{opened.record}</b><p>{opened.text}</p></section>}
  </>;
}

/* markedAllRead starts the screen just after Mark all read: each row read and the toast with Undo showing. */
type Props = { layout?: 'side' | 'top'; initialPage?: NotificationsPage; initialLoad?: NotificationsLoad; defaultOpen?: boolean; markedAllRead?: boolean };

/* Mark all read says so in a toast with Undo, so the screen sits inside the toast provider. */
export function Notifications(props: Props) {
  return <Toast><Screen {...props} /></Toast>;
}

function Screen({ layout = 'side', initialPage = 'campaigns', initialLoad = 'unread', defaultOpen = false, markedAllRead = false }: Props) {
  const [path, setPath] = useState(START[initialPage]);
  const { load, setLoad, notes, count, see, announce, markAllRead, archive, act } = useNotes(markedAllRead ? 'read' : initialLoad, initialPage === 'record' ? [NOTES[0].id] : []);
  const [open, setOpen] = useState(defaultOpen);
  const go = (next: string) => { setOpen(false); setPath(next); };
  const openNote = (note: Note) => { see(note); go(note.path); };
  const follow = (href: string) => (event: MouseEvent) => { event.preventDefault(); go(href); };
  /* Mark all read and Retry on the page remove the focused control. So focus goes to the
     list's first row after the render, or it falls to the page body. */
  const shell = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const fromPage = (run: () => void) => () => { refocus.current = true; run(); };
  useEffect(() => { if (markedAllRead) announce(NOTES.filter(note => note.unread).length); }, []);
  useEffect(() => {
    if (refocus.current) shell.current?.querySelector<HTMLElement>('main tbody a')?.focus();
    refocus.current = false;
  }, [load]);
  /* The shell's back link is a plain link, so the showcase catches its click here and stays in this tab. */
  const back = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a.ui-back');
    if (link) follow(link.getAttribute('href')!)(event);
  };

  const failed = <Callout variant="danger" actions={<Button variant="primary" size="sm" onClick={fromPage(() => setLoad('unread'))}>Retry</Button>}><strong>Error:</strong> {FAILED}</Callout>;
  const nothing = <EmptyState level={2} icon="bell" title="No notifications" sub="Mentions, assignments and failed runs show here."
    actions={<Button variant="secondary" size="sm" href="/settings" onClick={follow('/settings')}>Settings</Button>} />;
  const bell = <Bell notes={notes} load={load} open={open} onOpenChange={setOpen} align={layout === 'top' ? 'end' : 'start'}
    onMarkAllRead={markAllRead} onRetry={() => setLoad('unread')} onOpen={openNote} onSettings={() => go('/settings')} onArchive={archive} onAct={act} />;

  const record = NOTES.find(note => note.path === path);
  const section = SECTIONS.find(s => s.href === (record?.section ?? path));
  const onNotes = path === '/notifications';
  const list = <DataTable selectable={false} pager={false} scrollLabel="Notifications" rows={notes.map(note => ({ ...note, name: note.id }))} columns={[
    { key: 'title', label: 'Notification', cell: 'title', render: note => <span className="notifications__entry">
      <Glyph name={note.glyph} className="ui-dropdown__ic" />
      <span><a href={note.path} onClick={event => { event.preventDefault(); openNote(note); }}>{title(note)}</a><span className="ui-table__sub">{note.sub}</span></span>
    </span> },
    { key: 'time', label: 'Time', num: true },
  ]} />;
  const body = record ? <p>{record.text}</p>
    : onNotes ? load === 'loading' ? <BusyRegion busy label="Loading notifications" placeholder={<SkeletonTable rows={5} cols={2} />} />
      : load === 'error' ? failed : !notes.length ? nothing : list
    : path === '/campaigns' ? <DataTable selectable={false} pager={false} scrollLabel="Campaigns" rows={CAMPAIGNS} columns={[
      { key: 'name', label: 'Campaign' },
      { key: 'status', label: 'Status', render: row => <Badge variant={row.tone}>{row.status}</Badge> },
      { key: 'visits', label: 'Visits', num: true },
    ]} /> : <EmptyState variant="not-yet-built" title="Not in this demo" sub="This showcase draws only the Campaigns and Notifications pages." />;

  return <div className="notifications" ref={shell} onClick={back}>
    <AppShell word="Product" brandHref="/campaigns" sections={layout === 'side' ? SECTIONS : SECTIONS.slice(0, 1)}
      pathname={record ? record.section : path} title={record?.record ?? (onNotes ? 'Notifications' : section?.label ?? 'Campaigns')} width="wide"
      back={record && section ? { href: section.href, label: section.label } : undefined}
      tools={onNotes && count > 0 ? <Button variant="secondary" size="sm" onClick={fromPage(markAllRead)}>Mark all read</Button> : undefined}
      renderLink={(s, props) => <a {...props} onClick={event => { props.onClick?.(event); follow(s.href)(event); }} />}
      headControl={bell} account={{ name: 'Demo user', email: 'demo@example.com' }} onSignOut={() => {}}>
      {body}
    </AppShell>
  </div>;
}
