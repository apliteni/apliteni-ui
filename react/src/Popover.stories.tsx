import type { Meta, StoryObj } from '@storybook/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Popover, type PopoverHandle } from './Popover';
import { Toast, useToast } from './Toast';
import { EmptyState } from './EmptyState';
import { Badge } from './primitives/Badge';
import { Button } from './primitives/Button';
import { Icon } from './primitives/Icon';
import { StatusDot } from './primitives/StatusDot';

type Note = {
  id: string; icon: string; title: string; text: string; time: string; unread: boolean;
  actions?: { label: string; done: string }[];
};

const NOTES: Note[] = [
  { id: 'export', icon: 'circleX', title: 'Export of March report failed', text: 'The file is over the size limit.', time: '4 min', unread: true,
    actions: [{ label: 'Retry', done: 'Export started again' }] },
  { id: 'invite', icon: 'user', title: 'Mira Kade invited you', text: 'Design team, editor role', time: '1 h', unread: true,
    actions: [{ label: 'Accept', done: 'Invitation accepted' }, { label: 'Decline', done: 'Invitation declined' }] },
  { id: 'comment', icon: 'chat', title: 'Jon Avery on Launch plan', text: 'Can we move the start date to the week after the design review, when the whole team is back?', time: '3 h', unread: true },
  { id: 'report', icon: 'download', title: 'Report March totals is ready', text: 'CSV, 412 rows', time: '1 d', unread: false },
  { id: 'import', icon: 'circleCheck', title: 'Import of contacts finished', text: '96 rows added', time: '2 d', unread: false },
];

type Composition = { archive: boolean; quiet: boolean; empty?: boolean };

function Bell({ count }: { count: number }) {
  return (
    <>
      <span className="ui-nav__ic"><Icon name="bell" /></span>
      <span className="ui-sr">{count > 0 ? `Notifications, ${count} unread` : 'Notifications'}</span>
      {count > 0 && <span className="ui-dropdown__count" aria-hidden="true"><Badge>{count}</Badge></span>}
    </>
  );
}

function Notifications({ archive, quiet, empty = false }: Composition) {
  const toast = useToast();
  const popover = useRef<PopoverHandle>(null);
  const [notes, setNotes] = useState<Note[]>(() => (empty ? [] : NOTES));
  const land = useRef<string | null | undefined>(undefined);
  const count = notes.filter((n) => n.unread).length;

  useLayoutEffect(() => {
    const to = land.current;
    land.current = undefined;
    if (to === undefined) return;
    if (to) popover.current?.focusRow(to);
    else popover.current?.focusTrigger();
  }, [notes]);

  const update = (id: string, change: Partial<Note>) =>
    setNotes((all) => all.map((n) => (n.id === id ? { ...n, ...change } : n)));

  const readAll = () => {
    const was = notes.filter((n) => n.unread).map((n) => n.id);
    setNotes((all) => all.map((n) => ({ ...n, unread: false })));
    toast({ title: `${was.length} notifications marked read`,
      action: { label: 'Undo', onClick: () => setNotes((all) => all.map((n) => (was.includes(n.id) ? { ...n, unread: true } : n))) } });
  };

  const act = (note: Note, done: string) => {
    land.current = note.id;
    update(note.id, { unread: false, actions: undefined });
    toast({ title: done });
  };

  const remove = (note: Note) => {
    const at = notes.findIndex((n) => n.id === note.id);
    land.current = notes[at + 1]?.id ?? notes[at - 1]?.id ?? null;
    setNotes((all) => all.filter((n) => n.id !== note.id));
    toast({ title: 'Notification archived', action: { label: 'Undo', onClick: () => {
      land.current = note.id;
      setNotes((all) => [...all.slice(0, at), note, ...all.slice(at)]);
    } } });
  };

  return (
    <Popover ref={popover} label="Notifications" size="md" defaultOpen trigger={<Bell count={count} />}>
      <Popover.Head title="Notifications" actions={[{ label: 'Mark all read', icon: 'checkCheck', disabled: count === 0, onClick: readAll }]} />
      {notes.length > 0 ? (
        <Popover.Body>
          {notes.map((n) => (
            <Popover.Row key={n.id} id={n.id} quiet={quiet && !n.unread}
              lead={<Icon name={n.icon} />}
              title={n.unread ? <strong>{n.title}<span className="ui-sr">, unread</span></strong> : n.title}
              text={n.text}
              aside={<><span>{n.time}</span><StatusDot className={n.unread ? 'ui-dropdown__unread' : 'ui-dropdown__unread is-seen'} /></>}
              actions={n.actions?.map((a) => (
                <Button key={a.label} size="sm" onClick={() => act(n, a.done)}>{a.label}</Button>
              ))}
              end={archive ? (
                <Button variant="ghost" size="sm" icon="archive" iconOnly aria-label={`Archive: ${n.title}`} onClick={() => remove(n)}>Archive</Button>
              ) : undefined}
              onSelect={() => update(n.id, { unread: false })} />
          ))}
        </Popover.Body>
      ) : (
        <Popover.Empty>
          <EmptyState level={0} icon="bell" title="No notifications" sub="Mentions, invitations and failed runs show here." />
        </Popover.Empty>
      )}
    </Popover>
  );
}

const meta: Meta<typeof Notifications> = {
  title: 'Components/Popover',
  id: 'react-popover',
  component: Notifications,
  args: { empty: false },
  parameters: { layout: 'padded' },
  render: (args) => <Toast><Notifications {...args} /></Toast>,
};
export default meta;
type Story = StoryObj<typeof Notifications>;

export const MutedWhenOpened: Story = { name: 'Muted when opened', args: { quiet: true, archive: false } };
export const FullInkWhenOpened: Story = { name: 'Full ink when opened', args: { quiet: false, archive: true } };
