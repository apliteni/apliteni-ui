import { Fragment, useId, useLayoutEffect, useRef, type FocusEvent as ReactFocusEvent, type MouseEvent as ReactMouseEvent, type ReactNode, type RefObject } from 'react';
import { icon, dropdownValuesText } from '@apliteni/apliteni-ui';
import { Avatar } from './primitives/Avatar';
import { Button } from './primitives/Button';

/**
 * What a row has to carry to be a row: the classes, the role, the tab stop the
 * panel moves itself, the pick and the click. Spread it onto whatever element the
 * row should be — a router `<Link>`, a `<button>`, anything.
 */
export type DropdownRowProps = {
  className: string;
  role: 'option' | 'menuitem' | 'menuitemradio' | 'menuitemcheckbox';
  tabIndex: -1;
  'data-dd-item': string;
  'data-value'?: string;
  'aria-selected'?: boolean;
  /** Only on a choice in a menu: the row is a radio item, and the chosen one is checked. */
  'aria-checked'?: boolean;
  'aria-disabled'?: true;
  href?: string;
  target?: string;
  rel?: string;
  /** A row with parts names its text and its time as its label's description. */
  'aria-describedby'?: string;
  /** Only with `search`: the field names the row Enter would pick. */
  id?: string;
  hidden?: boolean;
  onClick: (e: ReactMouseEvent) => void;
  onFocus?: (e: ReactFocusEvent<HTMLElement>) => void;
  onBlur?: (e: ReactFocusEvent<HTMLElement>) => void;
  children: ReactNode;
};

export type DropdownBadge = string | { text: string; tone?: string };

export type DropdownAvatar = { key?: string | number; name?: string | null; src?: string; empty?: boolean };

export type DropdownItem = {
  label: string;
  /** The pick, as `onSelect` reports it and as `data-value` carries it. */
  value?: string | number;
  description?: string;
  /** A kit glyph name, drawn in the row's leading slot. */
  icon?: string;
  /** A person's mark in the leading slot, in place of `icon`. `key` picks the hue, `name` the
   *  letters, `src` a photo. `{ empty: true }` is the dashed ring of a "No one" row. */
  avatar?: DropdownAvatar;
  badge?: DropdownBadge;
  /** A row that stays selectable but is no longer current, named by its state word, e.g.
   *  'Archived'. The word takes the badge slot in plain text, and the trigger shows it after
   *  the label. Use `disabled` for a row that cannot be picked. */
  muted?: string;
  selected?: boolean;
  disabled?: boolean;
  danger?: boolean;
  /** A row that goes somewhere. A `select` row never becomes a link, as the factory decides it. */
  href?: string;
  target?: string;
  /** A link to another site. The row opens it in a new tab, ends with the external-link
   *  glyph, and tells a screen reader that it opens in a new tab. Only with `href`. */
  external?: boolean;
  /** A short fact at the row's end, such as a time: '4 min'. */
  aside?: string;
  /** One or two small buttons under the row's text, such as Accept and Decline. */
  actions?: [DropdownRowAction] | [DropdownRowAction, DropdownRowAction];
  /** Archive at the row's end. After the row goes, the focus takes the next row's label. */
  onArchive?: () => void;
  /** A row the reader has not read: a semibold label and the accent dot at the end, with no
   *  tint. Every row runs the full panel width now, so the unread row adds only the mark (#1061). */
  unread?: boolean;
};

/** A small button under a row's text. `secondary` by default; a second, quieter one is `ghost`. */
export type DropdownRowAction = { label: string; variant?: 'secondary' | 'ghost'; onClick: () => void };

/** A failed load, shown in place of the rows. `onRetry` is the Retry button's action. */
export type DropdownError = { message: string; onRetry: () => void };

// The glyph goes straight inside the slot the panel already draws, rather than
// through <Icon>, which brings a wrapper span of its own: `.ui-dropdown__ic` and
// `.ui-dropdown__tick` ARE that wrapper. <BackLink> has no such slot and uses <Icon>.
export const Glyph = ({ name, className, hidden }: { name: string; className: string; hidden?: boolean }) => (
  <span
    className={className}
    aria-hidden={hidden ? 'true' : undefined}
    dangerouslySetInnerHTML={{ __html: icon(name) }}
  />
);

export type DropdownHeadAction = { label: string; icon?: 'checkCheck' | 'gear' | 'plus'; closeOnClick?: boolean; onClick: () => void };
/** The panel head: the title at the start, and one or two small actions at the end. */
export type DropdownHead = { title: string; actions?: [DropdownHeadAction] | [DropdownHeadAction, DropdownHeadAction] };

/** The head's actions are menu items, so the arrows reach them before the rows.
 *  why: docs/components/actions.md#dropdown */
export function PanelHead({ head, role, onAction }: { head: DropdownHead; role?: 'menuitem'; onAction: (a: DropdownHeadAction) => void }) {
  return (
    <div className="ui-dropdown__head" role="presentation">
      <b>{head.title}</b>
      {head.actions && (
        <div className="ui-dropdown__head-actions" role="presentation">
          {head.actions.map((a) => (
            <Button key={a.label} variant="ghost" size="sm" icon={a.icon} iconOnly={Boolean(a.icon)} role={role} data-dd-item="" tabIndex={-1}
              onClick={() => onAction(a)}>{a.label}</Button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The failed load on one line: the danger glyph, the message and Retry. A menu may own
 *  only its items, so the line is no alert: Retry is the item, and the message describes it.
 *  why: docs/components/actions.md#dropdown */
export function PanelError({ error, id, role, onRetry }: { error: DropdownError; id: string; role?: 'menuitem'; onRetry: () => void }) {
  return (
    <div className="ui-dropdown__error" role="presentation">
      <Glyph name="circleX" className="ui-dropdown__ic" hidden />
      <span className="ui-dropdown__label" id={id}><span className="ui-sr">Error:</span> {error.message}</span>
      <Button variant="primary" size="sm" role={role} data-dd-item="" tabIndex={-1} aria-describedby={id} onClick={onRetry}>Retry</Button>
    </div>
  );
}

// A trailing status word: plain text, no chip. The tone field stays for callers that
// still pass it, but the band design draws every status the same (#1061).
function RowBadge({ badge }: { badge: DropdownBadge }) {
  const text = typeof badge === 'string' ? badge : badge.text;
  return <span className="ui-dropdown__badge">{text}</span>;
}


/** The external-link sign: the glyph for the eye, the words for a screen reader (#877). */
export const AWAY_GLYPH = <Glyph name="externalLink" className="ui-dropdown__more" hidden />;
export const AWAY_WORDS = <span className="ui-sr">, opens in a new tab</span>;

/** A row's role and its chosen state. An option says it with aria-selected. A choice in a menu is
 *  a radio item, so the chosen one says it with aria-checked (#1079). */
export function rowState(asOption: boolean, choice: boolean, selected: boolean, multiple = false) {
  if (asOption) return { role: 'option' as const, 'aria-selected': selected };
  if (multiple) return { role: 'menuitemcheckbox' as const, 'aria-checked': selected };
  return choice ? { role: 'menuitemradio' as const, 'aria-checked': selected } : { role: 'menuitem' as const };
}

/** The check that marks a chosen row, at the row's end. It is hidden for the eye on every other
 *  row, which keeps its room, so a badge stays in place when its row is chosen (#1079). */
const TICK = <Glyph name="check" className="ui-dropdown__tick" hidden />;

/** What a row draws inside itself: the mark, the label and its description, the trailing parts.
 *  An unread row says so to a screen reader in its label; the dot is for the eye.
 *  `ticked` gives the row the check at its end: every option, and every row of a menu that has a choice. */
export function RowContent({ entry, ticked, box = false, sign }: { entry: DropdownItem; ticked: boolean; box?: boolean; sign: ReactNode }) {
  return (
    <>
      {box && <span className="ui-dropdown__box" aria-hidden="true" />}
      {entry.avatar
        ? <Avatar personKey={entry.avatar.key} name={entry.avatar.name} src={entry.avatar.src} empty={entry.avatar.empty} />
        : entry.icon && <Glyph name={entry.icon} className="ui-dropdown__ic" />}
      <span className="ui-dropdown__main">
        <span className="ui-dropdown__label">{entry.label}{entry.unread && <span className="ui-sr">, unread</span>}</span>
        {entry.description && <span className="ui-dropdown__desc">{entry.description}</span>}
      </span>
      {/* The space keeps the time apart from the label in the row's name; the flex row drops it. */}
      {(entry.aside || entry.unread) && ' '}
      {(entry.aside || entry.unread) && (
        <span className="ui-dropdown__aside">
          {entry.aside && <span>{entry.aside}</span>}
          {entry.unread && <span className="ui-dot ui-dropdown__unread" aria-hidden="true" />}
        </span>
      )}
      {mutedOf(entry) ? <RowBadge badge={{ text: mutedOf(entry), tone: 'state' }} />
        : entry.badge ? <RowBadge badge={entry.badge} /> : null}
      {ticked && TICK}
      {sign}
    </>
  );
}

const cutOf = (main: HTMLElement) =>
  [...main.querySelectorAll<HTMLElement>('.ui-dropdown__label, .ui-dropdown__desc')]
    .some((line) => line.scrollWidth > line.clientWidth);

// Why: a title that repeats a row's own text is noise, so it stays only where the panel cut a line.
function useCutTitle(host: RefObject<HTMLElement | null>, text: string) {
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const main = el.closest<HTMLElement>('.ui-dropdown__main') ?? el;
    const sync = () => {
      if (cutOf(main)) el.title = text;
      else el.removeAttribute('title');
    };
    sync();
    const view = el.ownerDocument.defaultView;
    view?.addEventListener('resize', sync);
    const fonts = el.ownerDocument.fonts;
    fonts?.addEventListener?.('loadingdone', sync);
    return () => {
      view?.removeEventListener('resize', sync);
      fonts?.removeEventListener?.('loadingdone', sync);
    };
  }, [host, text]);
}

export function Row({ entry, props }: { entry: DropdownItem; props: DropdownRowProps }) {
  const host = useRef<HTMLElement | null>(null);
  useCutTitle(host, entry.description ? `${entry.label} — ${entry.description}` : entry.label);
  const set = (el: HTMLElement | null) => { host.current = el; };
  if (props.href) return <a {...props} ref={set} />;
  return <div {...props} ref={set} />;
}

/** A row with parts: a band that holds its label, its text, one or two actions and Archive.
 *  A link cannot hold a button, so the band is no link and shows no hand: the label is the link
 *  or the item that picks the row. Each part is a menu item, so the arrows reach them in order.
 *  why: docs/components/actions.md#dropdown */
export function PartsRow({ entry, props, away, draw, refocus }: {
  entry: DropdownItem; props: DropdownRowProps; refocus: (label: HTMLElement | null) => void;
  away: { glyph: ReactNode; words: ReactNode };
  draw?: (item: DropdownItem, props: DropdownRowProps) => ReactNode;
}) {
  const id = useId();
  const host = useRef<HTMLElement | null>(null);
  useCutTitle(host, entry.description ? `${entry.label} — ${entry.description}` : entry.label);
  // An external title link opens a new tab: its name says so, and the band shows the glyph.
  const label: DropdownRowProps = { ...props, id: `${id}l`, className: 'ui-dropdown__label ui-dropdown__open',
    'aria-describedby': [entry.description && `${id}d`, entry.aside && `${id}a`].filter(Boolean).join(' ') || undefined,
    children: <>{entry.label}{entry.unread && <span className="ui-sr">, unread</span>}{away.words}</> };
  const set = (el: HTMLElement | null) => { host.current = el; };
  // The radio state belongs to the title; an action or Archive stays a plain menu item.
  const part = { role: 'menuitem' as const, 'data-dd-item': '', tabIndex: -1, 'aria-describedby': label.id };
  // An action or Archive can take its own button or the whole row away: focus goes back
  // to the row's title, or to the row in its place.
  const act = (run?: () => void) => (e: ReactMouseEvent<HTMLElement>) => {
    refocus(e.currentTarget.closest('.has-parts')?.querySelector<HTMLElement>('.ui-dropdown__open') ?? null);
    run?.();
  };
  return (
    <div className={`${props.className} has-parts`} role="presentation">
      {entry.icon && <Glyph name={entry.icon} className="ui-dropdown__ic" />}
      <span className="ui-dropdown__main" role="presentation">
        {draw ? draw(entry, label) : (props.href ? <a {...label} ref={set} /> : <div {...label} ref={set} />)}
        {entry.description && <span className="ui-dropdown__desc" id={`${id}d`}>{entry.description}</span>}
        {entry.actions && (
          <span className="ui-dropdown__actions" role="presentation">
            {entry.actions.map((a) => <Button key={a.label} variant={a.variant ?? 'secondary'} size="sm" {...part} onClick={act(a.onClick)}>{a.label}</Button>)}
          </span>
        )}
      </span>
      {(entry.aside || entry.unread) && <> <PartsAside entry={entry} id={`${id}a`} /></>}
      {props['aria-checked'] !== undefined && TICK}
      {away.glyph}
      {entry.onArchive && <Button variant="ghost" size="sm" icon="archive" iconOnly className="ui-dropdown__archive" {...part} onClick={act(entry.onArchive)}>Archive</Button>}
    </div>
  );
}

/** A row with parts: its time and its unread dot, at the end of the title line. */
function PartsAside({ entry, id }: { entry: DropdownItem; id: string }) {
  return (
    <span className="ui-dropdown__aside">
      {entry.aside && <span id={id}>{entry.aside}</span>}
      {entry.unread && <span className="ui-dot ui-dropdown__unread" aria-hidden="true" />}
    </span>
  );
}

export function TriggerValue({ checked, text, placeholder }: { checked: string[] | undefined; text: string; placeholder: boolean }) {
  if (!checked?.length) return <span className={placeholder ? 'ui-dropdown__value is-placeholder' : 'ui-dropdown__value'}>{text}</span>;
  return (
    <span className="ui-dropdown__value ui-dropdown__values">
      <span>{checked[0]}</span>
      {checked.length > 1 && <span>{dropdownValuesText(checked).slice(checked[0].length)}</span>}
    </span>
  );
}

/** A muted row's state word, or nothing for a blank one. */
const mutedOf = (it: DropdownItem | undefined) => it?.muted?.trim() || '';

/** The trigger's words for a chosen row: a muted row keeps its state word there too. */
export const shownOf = (it: DropdownItem | undefined) => (mutedOf(it) ? `${it?.label} (${mutedOf(it)})` : it?.label);

const markOf = (item: DropdownItem) => (item.avatar
  ? <Avatar personKey={item.avatar.key} name={item.avatar.name} src={item.avatar.src} empty={item.avatar.empty} />
  : <Avatar empty />);

/** A select's hidden rows in a Field, which make its trigger as wide as its widest row. */
export function FitRows({ rows, marked, placeholder }: { rows: DropdownItem[]; marked: boolean; placeholder: string }) {
  return (
    <span className="ui-dropdown__fit" aria-hidden="true">
      <span className="ui-dropdown__line">
        {marked && <Avatar empty />}
        <span className={marked ? 'ui-dropdown__value is-placeholder' : 'ui-dropdown__value'}>{placeholder}</span>
      </span>
      {/* Each row once as its panel row draws it, with its badge, and a muted row once more
          as the trigger shows it, with its word. #888 */}
      {rows.map((item, index) => {
        const mark = marked && markOf(item);
        const badge = mutedOf(item) || item.badge;
        return (
          <Fragment key={index}>
            <span className="ui-dropdown__line">
              {mark}
              <span className="ui-dropdown__value">{item.label}</span>
              {badge && <RowBadge badge={badge} />}
            </span>
            {mutedOf(item) && <span className="ui-dropdown__line">
              {mark}
              <span className="ui-dropdown__value">{shownOf(item)}</span>
            </span>}
          </Fragment>
        );
      })}
    </span>
  );
}

export function DropdownTriggerContent({ content, marked, chosen, checked, text }: {
  content: ReactNode; marked: boolean; chosen?: DropdownItem; checked?: string[]; text: string;
}) {
  if (typeof content === 'string') return <span className="ui-dropdown__text">{content}</span>;
  if (content != null) return content;
  return <span className="ui-dropdown__line">
    {marked && (chosen?.avatar
      ? <Avatar personKey={chosen.avatar.key} name={chosen.avatar.name} src={chosen.avatar.src} empty={chosen.avatar.empty} />
      : <Avatar empty />)}
    <TriggerValue checked={checked} text={text} placeholder={marked && !chosen} />
  </span>;
}
