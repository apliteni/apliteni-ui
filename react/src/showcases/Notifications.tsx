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

type Note = { id: string; glyph: string; title: string; sub: string; time: string; unread: boolean; text: string;
  path: string; record: string; section: string };
export type NotificationsLoad = 'loading' | 'unread' | 'read' | 'empty' | 'error';
export type NotificationsPage = 'campaigns' | 'notifications' | 'record';

/* Fabricated demo notifications. The first three are unread, so the bell counts 3.
   A circled glyph is a state, so a failed run and a finished export take one. Each opens its record's own page,
   where the title names the record and the text says what happened, so no fact shows twice. */
const NOTES: Note[] = [
  { id: 'payout', glyph: 'circleX', title: 'Payout run PR-204 failed', sub: 'The bank refused 2 transfers.', time: '4 min', unread: true,
    path: '/payouts/pr-204', record: 'Payout run PR-204', section: '/payouts',
    text: 'The bank refused 2 of 18 transfers.' },
  { id: 'assign', glyph: 'user', title: 'Mira Kade assigned you CMP-88', sub: 'Spring offer landing page', time: '1 h', unread: true,
    path: '/campaigns/cmp-88', record: 'CMP-88 landing page', section: '/campaigns',
    text: 'Mira Kade assigned this campaign to you.' },
  { id: 'comment', glyph: 'chat', title: 'Jon Avery commented on Spring offer', sub: 'Can we move the start date?', time: '3 h', unread: true,
    path: '/campaigns/spring-offer', record: 'Spring offer', section: '/campaigns',
    text: 'Jon Avery asked: Can we move the start date?' },
  { id: 'report', glyph: 'download', title: 'Report March totals is ready', sub: 'CSV, 412 rows', time: 'Yesterday', unread: false,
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
/* A control in the head or foot of a role=menu panel is one of its items, so the arrows reach it.
   A Button with href is always a link, so a panel control is a button that opens the page.
   why: docs/components.md, "A dropdown row you write yourself" */
const asItem = { role: 'menuitem', 'data-dd-item': '', tabIndex: -1 } as const;

/* The unread set, shared by the showcase and the Notifications guideline. Opening a notification
   marks it read. Mark all read says so in a toast with Undo, and leaves the opened set alone. */
function useNotes(initialLoad: NotificationsLoad, initialSeen: string[]) {
  const toast = useToast();
  const [load, setLoad] = useState(initialLoad);
  const [seen, setSeen] = useState(initialSeen);
  const notes = load === 'unread' || load === 'read' ? NOTES.map(note => ({ ...note, unread: load === 'unread' && note.unread && !seen.includes(note.id) })) : [];
  const count = notes.filter(note => note.unread).length;
  const see = (note: Note) => setSeen(ids => ids.includes(note.id) ? ids : [...ids, note.id]);
  const announce = (marked: number) => toast({ title: `${marked} notifications marked read`, action: { label: 'Undo', onClick: () => setLoad('unread') } });
  const markAllRead = () => { setLoad('read'); announce(count); };
  return { load, setLoad, notes, count, see, announce, markAllRead };
}

const title = (note: Note) => <>{note.title}{note.unread && <span className="ui-sr">, unread</span>}</>;

type BellProps = { notes: Note[]; load: NotificationsLoad; open: boolean; onOpenChange: (open: boolean) => void; align?: 'start' | 'end';
  onMarkAllRead: () => void; onRetry: () => void; onOpen: (note: Note) => void; onAll: () => void; onSettings: () => void };

/* The bell and its panel of the latest notifications, the same in the showcase and the guideline. */
function Bell({ notes, load, open, onOpenChange, align = 'start', onMarkAllRead, onRetry, onOpen, onAll, onSettings }: BellProps) {
  const count = notes.filter(note => note.unread).length;
  /* Mark all read and Retry remove the focused control, so focus goes to the panel's first row
     after the render, or it falls to the page body. */
  const refocus = useRef<Element | null>(null);
  const from = (run: () => void) => (event: MouseEvent) => { refocus.current = (event.currentTarget as Element).closest('.notifications__panel'); run(); };
  useEffect(() => {
    const panel = refocus.current;
    refocus.current = null;
    panel?.querySelector<HTMLElement>('a[data-dd-item]')?.focus();
  }, [load]);
  /* A menu may own only its items, so the danger callout, an alert, cannot stand in the panel.
     The panel says it with the empty state. The PR names the kit gap. */
  const failed = <EmptyState level={0} icon="circleAlert" title="Notifications did not load" sub="Check the connection, then try again."
    actions={<Button variant="primary" size="sm" {...asItem} onClick={from(onRetry)}>Retry</Button>} />;
  const nothing = <EmptyState level={0} icon="bell" title="No notifications" sub="Mentions, assignments and failed runs show here."
    actions={<Button variant="secondary" size="sm" {...asItem} onClick={onSettings}>Settings</Button>} />;
  const items: DropdownItem[] = notes.map(note => ({ label: note.title, value: note.id, href: note.path }));
  return <Dropdown variant="menu" chevron={false} ariaLabel={bellName(count)} align={align}
    panelClass="notifications__panel" scroll={480} open={open} onOpenChange={onOpenChange}
    triggerContent={<span className="notifications__bell"><Glyph name="bell" className="ui-nav__ic" />{count > 0 && <span className="notifications__count" aria-hidden="true"><Badge>{bellCount(count)}</Badge></span>}</span>}
    header={<div className="ui-dropdown__head notifications__head"><b>Notifications</b>
      {count > 0 && <Button variant="secondary" size="sm" {...asItem} onClick={from(onMarkAllRead)}>Mark all read</Button>}</div>}
    footer={<>
      {load === 'loading' && <div className="ui-dropdown__foot"><Skeleton lines={3} /></div>}
      {load === 'error' && failed}
      {load === 'empty' && nothing}
      {/* A menu needs an item, so a loading panel keeps the way to the page. */}
      {(notes.length > 0 || load === 'loading') && <div className="ui-dropdown__foot"><Button variant="secondary" size="sm" {...asItem} onClick={onAll}>All notifications</Button></div>}
    </>}
    items={items}
    onSelect={value => onOpen(notes.find(note => note.id === value)!)}
    row={(item, props) => {
      const note = notes.find(n => n.id === item.value)!;
      return <a {...props} onClick={event => { event.preventDefault(); props.onClick(event); }}>
        <Glyph name={note.glyph} className="ui-dropdown__ic" />
        <span className="ui-dropdown__main"><span className="ui-dropdown__label">{title(note)}</span><span className="ui-dropdown__desc">{note.sub}</span></span>
        <span className="ui-dropdown__aside">{note.time}</span>
      </a>;
    }} />;
}

/* The bell alone, as the Notifications guideline shows it: the showcase's panel and rows, open
   in the page flow. A row opens its record under the bell. Opening a dropdown closes every
   other one, so a page with several bells pins all but one open, as the Dropdown guideline
   does. The free bell opens after the pinned ones have mounted, so their opening does not shut it. */
export function NotificationsBell({ initialLoad = 'unread', pinned = false }: { initialLoad?: NotificationsLoad; pinned?: boolean }) {
  return <Toast><BellOnly initialLoad={initialLoad} pinned={pinned} /></Toast>;
}

function BellOnly({ initialLoad, pinned }: { initialLoad: NotificationsLoad; pinned: boolean }) {
  const { load, setLoad, notes, see, markAllRead } = useNotes(initialLoad, []);
  const [shown, setShown] = useState(pinned);
  const [opened, setOpened] = useState<Note | null>(null);
  useEffect(() => { setShown(true); }, []);
  const setOpen = (next: boolean) => { if (!pinned) setShown(next); };
  return <>
    <Bell notes={notes} load={load} open={shown} onOpenChange={setOpen} onMarkAllRead={markAllRead} onRetry={() => setLoad('unread')}
      onOpen={note => { see(note); setOpened(note); setOpen(false); }} onAll={() => setOpen(false)} onSettings={() => setOpen(false)} />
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
  const { load, setLoad, notes, count, see, announce, markAllRead } = useNotes(markedAllRead ? 'read' : initialLoad, initialPage === 'record' ? [NOTES[0].id] : []);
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
    onMarkAllRead={markAllRead} onRetry={() => setLoad('unread')} onOpen={openNote} onAll={() => go('/notifications')} onSettings={() => go('/settings')} />;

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
      : load === 'error' ? failed : load === 'empty' ? nothing : list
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
