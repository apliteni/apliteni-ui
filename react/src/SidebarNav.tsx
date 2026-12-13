import { forwardRef, useEffect, useId, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { ENTRANCE_FALLBACK_MS } from '@apliteni/apliteni-ui/motion';
import { safeUrl } from '@apliteni/apliteni-ui';
import { Icon } from './primitives/Icon';
import { Tooltip } from './Tooltip';
import { useKitWords } from './KitWords';
import { BookmarkHelp } from './SidebarNav.bookmarks';
import './SidebarNav.css';

export type SidebarNavBadge = string | number | { text: string | number; tone?: 'neutral' | 'accent' | 'live' | 'danger' };
/** A sign at the row's end. `text` is its readout and the end of the row's name, with the count in it, such as "2 failed syncs". */
export type SidebarNavStatus = { text: string; tone?: 'danger' | 'warn' };
/** A row that goes somewhere. A group takes these as its children. */
export type SidebarNavLeaf = {
  id: string;
  label: string;
  href?: string;
  target?: string;
  icon?: string;
  leading?: ReactNode;
  badge?: SidebarNavBadge;
  /** A closed group shows it, an open group leaves it to its rows, and a disabled row drops it. */
  status?: SidebarNavStatus;
  disabled?: boolean;
  danger?: boolean;
};
/**
 * One level of nesting, the depth `sidebarNav()` renders: its `sideGroup()` maps
 * children through `sideLeaf()`, which has no group branch. A child's own `items`
 * are dropped here too, so the two halves render the same tree.
 */
export type SidebarNavItem = SidebarNavLeaf & { items?: SidebarNavLeaf[]; defaultOpen?: boolean };
/** A row with no sub-items: the only row a section with a label takes. */
export type SidebarNavRow = SidebarNavLeaf & { items?: never; defaultOpen?: never };
/** Group labels over plain rows. */
export type SidebarNavGroup = { label?: string; items: SidebarNavRow[] };
/** Rows that may hold sub-items, under no group label. */
export type SidebarNavBlock = { label?: never; items: SidebarNavItem[] };
export type SidebarNavSection = SidebarNavGroup | SidebarNavBlock;
/** A sidebar takes group labels or sub-items, never both (#843). */
export type SidebarNavSections = SidebarNavGroup[] | SidebarNavBlock[];
export type SidebarNavBookmark = { id: string; label: string; href?: string; value?: string };
export type SidebarNavProps = Omit<ComponentPropsWithoutRef<'nav'>, 'children'> & {
  items?: SidebarNavItem[];
  sections?: SidebarNavSections;
  active?: string;
  activeIs?: 'page' | 'section';
  collapsed?: boolean;
  footer?: ReactNode;
  bookmarks?: SidebarNavBookmark[];
  /** Spread all link props onto the router link to retain its name and current state. */
  renderLink?: (item: SidebarNavItem, props: ComponentPropsWithoutRef<'a'>) => ReactNode;
};

type RowProps = Pick<SidebarNavProps, 'active' | 'activeIs' | 'collapsed' | 'renderLink'> & { item: SidebarNavItem; sub?: boolean; value?: string };
const badgeText = (badge?: SidebarNavBadge) => typeof badge === 'object' ? badge.text : badge;
const rowName = (label: string, count?: string | number, status?: SidebarNavStatus, value?: string) =>
  `${label}${count == null || count === '' ? '' : ` ${count}`}${status ? `, ${status.text}` : ''}${value ? `, ${value}` : ''}`;
const Value = ({ text }: { text?: string }) => text ? <>{' '}<span className="ui-nav__value">{text}</span></> : null;
// A row shows no status with no text or when disabled, and an open group leaves it to its rows.
const shownStatus = (item: SidebarNavLeaf, open: boolean) => item.status?.text && !item.disabled && !open ? item.status : undefined;
// An open group keeps its sign and fades it out, so the row does not shift.
const Sign = ({ item, status }: { item: SidebarNavLeaf; status?: SidebarNavStatus }) => item.status?.text && !item.disabled
  ? <span className={`ui-nav__sign is-${item.status.tone ?? 'danger'}${status ? '' : ' is-hidden'}`} aria-hidden="true"><Icon name="circleAlert" /></span> : null;
/** A row with a status stays in its readout's host while its group opens and closes, so the row
 *  keeps the focus. The first tap opens the readout, and the next tap runs the row. */
function Readout({ item, status, children }: { item: SidebarNavLeaf; status?: SidebarNavStatus; children: ReactNode }) {
  return item.status?.text && !item.disabled ? <Tooltip control readoutFirst text={status?.text}>{children}</Tooltip> : <>{children}</>;
}

function Row({ item, active, activeIs, collapsed, renderLink, sub, value }: RowProps) {
  const uid = useId();
  // `sub` caps the depth where the kit caps it. The type already forbids a second
  // level; this holds the cap for a JavaScript caller the type cannot reach.
  const group = !sub && !!item.items?.length;
  const childActive = group && item.items!.some(child => child.id === active);
  const [expanded, setExpanded] = useState<boolean | undefined>();
  // The current page arriving in this group, or moving to another of its rows, opens it,
  // over a closed default and over an earlier close: the active sub-item stays visible
  // (#843). A close made while it stays on one row holds.
  const here = childActive ? active : undefined;
  const [held, setHeld] = useState(here);
  if (held !== here) {
    setHeld(here);
    if (here !== undefined) setExpanded(undefined);
  }
  const open = expanded ?? (childActive || !!item.defaultOpen);
  const [entering, setEntering] = useState(false);
  useEffect(() => {
    if (!entering) return;
    // Hidden lists and interrupted animations may never emit animationend.
    const timer = setTimeout(() => setEntering(false), ENTRANCE_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [entering]);
  const count = badgeText(item.badge);
  const status = shownStatus(item, group && open);
  const name = rowName(item.label, count, status, value);
  const isActive = !group && item.id === active;
  const className = ['ui-nav__item', sub && 'ui-nav__item--sub', group && 'ui-nav__toggle',
    isActive && 'is-active', childActive && 'is-current', item.disabled && 'is-disabled', item.danger && 'is-danger'].filter(Boolean).join(' ');
  const children = <>{(item.leading ?? item.icon) && <span className="ui-nav__ic">{item.leading ?? <Icon name={item.icon!} />}</span>}
    <span className="ui-nav__label">{item.label}</span>
    {/* The space keeps the count a separate word in the visible text, so it sits in the name. A flex row draws no gap for it. */}
    {count != null && count !== '' && <>{' '}<span className={`ui-nav__badge is-${typeof item.badge === 'object' ? item.badge.tone ?? 'neutral' : 'neutral'}`}>{count}</span></>}
    <Value text={value} />
    <Sign item={item} status={status} />
    {group && <span className="ui-nav__caret" aria-hidden="true" />}</>;
  const common = { className, 'aria-label': name, title: collapsed ? name : undefined, children };
  if (group) return <li className={`ui-nav__group${open ? ' is-open' : ''}`}>
    <Readout item={item} status={status}><button {...common} type="button" disabled={item.disabled} aria-expanded={open}
      aria-controls={uid} onClick={() => { setExpanded(!open); setEntering(!open); }} /></Readout>
    <ul id={uid} className={`ui-nav__sub${entering ? ' is-entering' : ''}`} hidden={!open} onAnimationEnd={() => setEntering(false)}>
      {item.items!.map(child => <Row key={child.id} item={child} active={active} activeIs={activeIs} collapsed={collapsed} renderLink={renderLink} sub />)}
    </ul>
  </li>;
  if (item.disabled) return <li><span {...common} role="link" aria-disabled="true" /></li>;
  const props: ComponentPropsWithoutRef<'a'> = { ...common, href: safeUrl(item.href ?? `#${item.id}`), target: item.target,
    'aria-current': isActive ? activeIs === 'section' ? 'true' : 'page' : undefined };
  return <li><Readout item={item} status={status}>{renderLink ? renderLink(item, props) : <a {...props} />}</Readout></li>;
}

// A bundler writes the mode in for `process.env.NODE_ENV`. Without one there is no
// `process`, and the warning stays off.
declare const process: { env: { NODE_ENV?: string } };
const development = () => { try { return process.env.NODE_ENV !== 'production'; } catch { return false; } };

function Section({ section, ...props }: Omit<RowProps, 'item' | 'sub'> & { section: SidebarNavSection }) {
  const uid = useId();
  return <div className="ui-nav__section">
    {section.label && <div className="ui-nav__cap" id={uid} aria-hidden={props.collapsed || undefined}>{section.label}</div>}
    <ul className="ui-nav__list" aria-labelledby={section.label ? uid : undefined}>
      {section.items.map(item => <Row key={item.id} item={item} {...props} />)}
    </ul>
  </div>;
}

function Bookmarks({ bookmarks, ...props }: Omit<RowProps, 'item' | 'sub' | 'value'> & { bookmarks: SidebarNavBookmark[] }) {
  const words = useKitWords();
  const uid = useId();
  return <div className="ui-nav__section ui-nav__marks">
    <div className="ui-nav__marks-head">
      <div className="ui-nav__cap" id={uid} aria-hidden={props.collapsed || undefined}>{words.bookmarks}</div>
      <BookmarkHelp />
    </div>
    {bookmarks.length ? <ul className="ui-nav__list" aria-labelledby={uid}>
      {bookmarks.map(({ value, ...item }) => <Row key={item.id} item={{ ...item, href: safeUrl(item.href ?? `#${item.id}`), icon: 'bookmark' }} value={value} {...props} />)}
    </ul> : <p className="ui-nav__marks-none">{words.noBookmarks}</p>}
  </div>;
}

export const SidebarNav = forwardRef<HTMLElement, SidebarNavProps>(function SidebarNav({
  items = [], sections, active, activeIs = 'page', collapsed = false, footer, bookmarks, renderLink, className, 'aria-label': label = 'Sidebar', ...rest
}, ref) {
  const mixed = !!sections?.some(section => section.label) && sections!.some(section => section.items.some(item => item.items?.length));
  useEffect(() => {
    if (mixed && development()) console.warn('SidebarNav: a sidebar takes group labels or sub-items, never both. Drop the labels or the sub-items.');
  }, [mixed]);
  return <nav {...rest} ref={ref} aria-label={label} className={['ui-nav', 'ui-nav--side', collapsed && 'is-collapsed', className].filter(Boolean).join(' ')}>
    {(sections?.length ? sections : [{ items }]).map((section, index) => <Section key={index} section={section}
      active={active} activeIs={activeIs} collapsed={collapsed} renderLink={renderLink} />)}
    {bookmarks && <Bookmarks bookmarks={bookmarks} active={active} activeIs={activeIs} collapsed={collapsed} renderLink={renderLink} />}
    {footer && <div className="ui-nav__foot">{footer}</div>}
  </nav>;
});
