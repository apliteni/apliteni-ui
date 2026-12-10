import { useCallback, useId, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode, type RefObject } from 'react';
import { Button } from './primitives/Button';
import { Avatar } from './primitives/Avatar';
import { Icon } from './primitives/Icon';
import { Confirm } from './Confirm';
import { Toast, useToast } from './Toast';

/** Plain words between the links. A bare string stands for the same thing. */
export type NotificationText = { kind: 'text'; text: string };
/** The person's name: a link that opens the person and leaves the row unread. */
export type NotificationPerson = { kind: 'person'; text: string; href: string };
/** The object words: the row's main target. A click or a tap on free row space opens it. */
export type NotificationObject = { kind: 'open'; text: string; href: string };
export type NotificationPart = NotificationText | NotificationPerson | NotificationObject | string;

/** A small button under the row's text, such as Accept and a ghost Decline. */
export type NotificationRowAction = { label: string; variant?: 'secondary' | 'ghost'; onClick: () => void };

export type NotificationItem = {
  id: string;
  /** The row's words as parts, read in order. A string is plain text. */
  parts: NotificationPart[];
  /** The person mark at the row's start. `personKey` picks the hue, `name` the letters. */
  avatar?: { personKey?: string | number; name?: string | null; src?: string };
  time?: string;
  unread?: boolean;
  /** An optional quote under the text, clamped to one line in the small size. */
  quote?: string;
  actions?: [NotificationRowAction] | [NotificationRowAction, NotificationRowAction];
  /** The object is gone: the `open` words are plain text and the row opens nothing. */
  gone?: boolean;
};

export type NotificationError = { message: string; onRetry: () => void };

export type NotificationPanelProps = {
  /** The notifications. The panel keeps its own working copy, so it can mark a row read,
   *  archive and restore it, and empty the panel. */
  items: NotificationItem[];
  /** Row size. `sm` is 13px text, `md` is 15px text and a 32px mark. */
  size?: 'sm' | 'md';
  title?: string;
  emptyTitle?: string;
  emptyText?: string;
  error?: NotificationError;
  /** The object opened. The panel closes and the row becomes read. */
  onOpen?: (item: NotificationItem) => void;
  /** The person opened. The panel closes and the row stays unread. */
  onOpenActor?: (item: NotificationItem) => void;
  /** Archive ran. The row leaves, a toast with Undo shows, and no confirm is asked. */
  onArchive?: (item: NotificationItem) => void;
  /** Undo ran. The archived row is back in its place. */
  onArchiveUndo?: (item: NotificationItem) => void;
  /** Remove all confirmed. The panel empties with no undo. */
  onRemoveAll?: () => void;
  /** Controlled: the host owns the open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  id?: string;
};

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

const keyId = (id: string) => id.replace(/[^\w-]/g, '') || 'row';

/** The panel stands just below the bell: the number is the top it takes when fixed on a
 *  phone, and the room below it caps its height everywhere. */
function usePlacement(
  open: boolean,
  panel: RefObject<HTMLDivElement | null>,
  trigger: RefObject<HTMLButtonElement | null>,
) {
  useLayoutEffect(() => {
    const el = panel.current;
    const bell = trigger.current;
    if (!open || !el || !bell) return;
    const place = () => {
      const top = Math.round(bell.getBoundingClientRect().bottom + 9);
      el.style.setProperty('--ui-notification-top', `${top}px`);
    };
    place();
    const view = el.ownerDocument?.defaultView ?? window;
    view.addEventListener('resize', place);
    view.addEventListener('scroll', place, true);
    return () => {
      view.removeEventListener('resize', place);
      view.removeEventListener('scroll', place, true);
    };
  }, [open, panel, trigger]);
}

/** Escape and a click outside close the panel. While the Remove-all confirm is open, the
 *  modal owns the keyboard and the outside, so the panel stays put behind it. */
function useDismiss(
  open: boolean,
  setOpen: (next: boolean) => void,
  confirmOpen: boolean,
  root: RefObject<HTMLDivElement | null>,
  trigger: RefObject<HTMLButtonElement | null>,
) {
  useLayoutEffect(() => {
    if (!open) return;
    const doc = root.current?.ownerDocument ?? document;
    const onKey = (e: KeyboardEvent) => {
      if (confirmOpen || e.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (confirmOpen) return;
      const target = e.target as Node;
      if (root.current?.contains(target)) return;
      setOpen(false);
    };
    doc.addEventListener('keydown', onKey);
    doc.addEventListener('pointerdown', onDown);
    return () => {
      doc.removeEventListener('keydown', onKey);
      doc.removeEventListener('pointerdown', onDown);
    };
  }, [open, setOpen, confirmOpen, root, trigger]);
}

/** After a row leaves, the focus takes the next row's open link, else the panel. */
function useRefocusAfterArchive(
  notes: NotificationItem[],
  open: boolean,
  panel: RefObject<HTMLDivElement | null>,
  refocus: RefObject<number | null>,
) {
  useLayoutEffect(() => {
    const at = refocus.current;
    if (at == null || !open) return;
    refocus.current = null;
    const rows = panel.current?.querySelectorAll<HTMLElement>('.ui-notes__row');
    const next = rows?.[at] ?? rows?.[at - 1];
    const link = next?.querySelector<HTMLElement>('.ui-notes__link--open');
    (link ?? panel.current)?.focus();
  }, [notes, open, panel, refocus]);
}

type RowHandlers = {
  onOpenObject: (item: NotificationItem, e: ReactMouseEvent) => void;
  onOpenActor: (item: NotificationItem, e: ReactMouseEvent) => void;
  onArchive: (item: NotificationItem) => void;
};

/** Archive a row, and put its Undo toast up. The undo call re-inserts the row in place. */
function useArchive(
  notes: NotificationItem[],
  setNotes: (updater: (prev: NotificationItem[]) => NotificationItem[]) => void,
  refocus: RefObject<number | null>,
  onArchive?: (item: NotificationItem) => void,
  onArchiveUndo?: (item: NotificationItem) => void,
) {
  const push = useToast();
  return (item: NotificationItem) => {
    const index = notes.findIndex((n) => n.id === item.id);
    setNotes((prev) => prev.filter((n) => n.id !== item.id));
    refocus.current = index;
    onArchive?.(item);
    push({
      tone: 'success',
      title: 'Notification archived',
      action: {
        label: 'Undo',
        onClick: () => {
          setNotes((prev) => {
            const next = [...prev];
            next.splice(Math.min(index, next.length), 0, item);
            return next;
          });
          onArchiveUndo?.(item);
        },
      },
    });
  };
}

function NotificationRow({
  item, uid, size, onOpenObject, onOpenActor, onArchive,
}: { item: NotificationItem; uid: string; size: 'sm' | 'md' } & RowHandlers) {
  const textId = `${uid}-text-${keyId(item.id)}`;
  const renderPart = (part: NotificationPart, key: string): ReactNode => {
    if (typeof part === 'string') return part;
    if (part.kind === 'text') return part.text;
    if (part.kind === 'person') {
      return (
        <a key={key} href={part.href} className="ui-notes__link ui-notes__link--person" onClick={(e) => onOpenActor(item, e)}>
          {part.text}
        </a>
      );
    }
    if (item.gone) return part.text;
    return (
      <a key={key} href={part.href} className="ui-notes__link ui-notes__link--open" onClick={(e) => onOpenObject(item, e)}>
        {part.text}
      </a>
    );
  };

  return (
    <li
      className={cx('ui-notes__row', item.unread && 'is-unread')}
      onClick={(e) => {
        // Free row space opens the object above the phone step, where the tap-zone
        // sheet's hit area is not loaded. A link or a button is its own target.
        if (item.gone) return;
        if (e.target instanceof Element && e.target.closest('a, button')) return;
        openObject(item, e);
      }}
    >
      <span className="ui-notes__mark">
        <Avatar personKey={item.avatar?.personKey} name={item.avatar?.name} src={item.avatar?.src} size={size === 'md' ? 32 : 24} />
      </span>
      <div className="ui-notes__main">
        <p className="ui-notes__text" id={textId}>
          {item.parts.map((part, i) => renderPart(part, `${item.id}-${i}`))}
          {item.unread && <span className="ui-sr">, unread</span>}
        </p>
        {item.quote && <p className="ui-notes__quote">{item.quote}</p>}
        {item.actions && (
          <div className="ui-dropdown__actions">
            {item.actions.map((a) => (
              <Button key={a.label} variant={a.variant ?? 'secondary'} size="sm" onClick={a.onClick}>{a.label}</Button>
            ))}
          </div>
        )}
      </div>
      {item.time && (
        <span className="ui-dropdown__aside"><time className="ui-notes__time">{item.time}</time></span>
      )}
      <Button variant="ghost" size="sm" icon="archive" iconOnly className="ui-notes__archive"
        aria-label="Archive" title="Archive" aria-describedby={textId} onClick={() => onArchive(item)}>
        Archive
      </Button>
    </li>
  );
}

function NotificationTrigger({
  count, open, onToggle, trigger,
}: { count: number; open: boolean; onToggle: () => void; trigger: RefObject<HTMLButtonElement | null> }) {
  const shown = count > 99 ? '99+' : String(count);
  const bellName = 'Notifications';
  const countText = count ? `, ${count} unread` : '';
  const title = `${bellName}${countText}`;
  return (
    <button
      type="button"
      className="ui-btn ui-btn--ghost ui-btn--icon ui-notification__trigger"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={bellName + countText}
      title={title}
      ref={trigger}
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
    >
      <Icon name="bell" />
      {count > 0 && <span className="ui-notification__count" aria-hidden="true">{shown}</span>}
    </button>
  );
}

function NotificationBody({
  uid, titleId, title, notes, emptyTitle, emptyText, error, size, onRemoveAll, handlers,
}: {
  uid: string; titleId: string; title: string; notes: NotificationItem[];
  emptyTitle: string; emptyText: string; error?: NotificationError; size: 'sm' | 'md';
  onRemoveAll: () => void; handlers: RowHandlers;
}) {
  const empty = error == null && notes.length === 0;
  return (
    <>
      <div className="ui-dropdown__head">
        <b id={titleId}>{title}</b>
        {notes.length > 0 && (
          <div className="ui-dropdown__head-actions">
            <Button variant="ghost-danger" size="sm" onClick={onRemoveAll}>Remove all</Button>
          </div>
        )}
      </div>
      {error ? (
        <div className="ui-dropdown__error" role="presentation">
          <span className="ui-dropdown__ic" aria-hidden="true"><Icon name="circleX" /></span>
          <span className="ui-dropdown__label" id={`${uid}-error`}><span className="ui-sr">Error:</span> {error.message}</span>
          <Button variant="primary" size="sm" aria-describedby={`${uid}-error`} onClick={error.onRetry}>Retry</Button>
        </div>
      ) : empty ? (
        <div className="ui-notes__state">
          <div className="ui-empty">
            <div className="ui-empty__icon"><Icon name="bell" /></div>
            <div className="ui-empty__title">{emptyTitle}</div>
            <div className="ui-empty__sub">{emptyText}</div>
          </div>
        </div>
      ) : (
        <ul className={cx('ui-notes', size === 'sm' && 'ui-notes--sm')}>
          {notes.map((item) => (
            <NotificationRow key={item.id} item={item} uid={uid} size={size} {...handlers} />
          ))}
        </ul>
      )}
    </>
  );
}

function Panel({
  items, size = 'sm', title = 'Notifications', emptyTitle = 'No notifications',
  emptyText = 'Mentions, assignments and failed runs show here.', error,
  onOpen, onOpenActor, onArchive, onArchiveUndo, onRemoveAll,
  open: openProp, defaultOpen = false, onOpenChange, id,
}: NotificationPanelProps) {
  const uid = useId().replace(/:/g, '');
  const [selfOpen, setSelfOpen] = useState(defaultOpen);
  const open = openProp ?? selfOpen;
  const setOpen = useCallback((next: boolean) => {
    if (openProp === undefined) setSelfOpen(next);
    onOpenChange?.(next);
  }, [openProp, onOpenChange]);

  const [notes, setNotes] = useState<NotificationItem[]>(() => items);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const refocus = useRef<number | null>(null);

  const count = notes.filter((n) => n.unread).length;
  const titleId = `${uid}-title`;

  usePlacement(open, panel, trigger);
  useDismiss(open, setOpen, confirmOpen, root, trigger);
  useRefocusAfterArchive(notes, open, panel, refocus);
  useLayoutEffect(() => {
    if (open) panel.current?.focus();
  }, [open, panel]);

  const openObject = (item: NotificationItem, e: ReactMouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setNotes((prev) => prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n)));
    setOpen(false);
    onOpen?.(item);
  };

  const openActor = (item: NotificationItem, e: ReactMouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setOpen(false);
    onOpenActor?.(item);
  };

  const archive = useArchive(notes, setNotes, refocus, onArchive, onArchiveUndo);

  const confirmRemoveAll = () => {
    setConfirmOpen(false);
    setNotes([]);
    onRemoveAll?.();
    panel.current?.focus();
  };

  const handlers: RowHandlers = { onOpenObject: openObject, onOpenActor: openActor, onArchive: archive };

  return (
    <div className={cx('ui-dropdown ui-notification', open && 'open')} id={id} ref={root}>
      <NotificationTrigger count={count} open={open} onToggle={() => setOpen(!open)} trigger={trigger} />
      <div
        className="ui-dropdown__panel is-end ui-notification__panel"
        role="dialog"
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={panel}
        onClick={(e) => e.stopPropagation()}
      >
        <NotificationBody uid={uid} titleId={titleId} title={title} notes={notes}
          emptyTitle={emptyTitle} emptyText={emptyText} error={error} size={size}
          onRemoveAll={() => setConfirmOpen(true)} handlers={handlers} />
      </div>
      <Confirm
        open={confirmOpen}
        title={notes.length === 1 ? 'Remove 1 notification?' : `Remove all ${notes.length} notifications?`}
        body="You cannot undo this."
        confirmLabel="Remove all"
        cancelLabel="Keep notifications"
        danger
        onConfirm={confirmRemoveAll}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export function NotificationPanel(props: NotificationPanelProps) {
  return (
    <Toast>
      <Panel {...props} />
    </Toast>
  );
}
