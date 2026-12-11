import { Fragment, useEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { prism, safeUrl, icon, themeIcon, ACCOUNT_NAV } from '@apliteni/apliteni-ui';
import { Dropdown, closeDropdowns, type DropdownEntry } from './Dropdown';
import { useThemeChoice, type Theme } from './ThemeToggle';
import { useKitWords } from './KitWords';

export type TopBarProps = Omit<ComponentPropsWithoutRef<'header'>, 'children'> & {
  /** The lockup. Left out, the bar draws the Apliteni mark and `word`. */
  brand?: ReactNode;
  /** The product word beside the mark, when `brand` is left out. */
  word?: string;
  brandHref?: string;
  /** A `ViewSwitch`, or nothing. */
  view?: ReactNode;
  /** A `VersionSwitcher`, or nothing. */
  version?: ReactNode;
  /** A `ThemeToggle`, or nothing. */
  theme?: ReactNode;
  /** An `AccountMenu`. Left out, the bar is the signed-out bar. */
  account?: ReactNode;
  /** The reading mode: one row of 52px, two rows of 104px up to 720px, on the reading column. */
  reading?: boolean;
  /** Go away on scroll down and return on scroll up. Off by default. */
  hideOnScroll?: boolean;
};

/** The band: brand first, the controls after the spacer. Each control is a slot. */
export function TopBar({
  brand, word = 'Strategy', brandHref = '/', view, version, theme, account, reading, hideOnScroll, className, ...rest
}: TopBarProps) {
  const bar = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);
  const awayRef = useRef(false);
  useEffect(() => {
    if (!hideOnScroll) { awayRef.current = false; setAway(false); return; }
    const el = bar.current;
    if (!el) return;
    let last = window.scrollY;
    let turn = last;
    const place = () => {
      const y = window.scrollY;
      const down = y > last;
      const was = awayRef.current;
      if (y === last) return;
      if (down !== (last > turn)) turn = last;
      last = y;
      const next = y > el.offsetHeight && !el.querySelector(':focus-visible')
        && (down ? was || y - turn > 8 : was && turn - y < 8);
      if (next && !was) closeDropdowns();
      awayRef.current = next;
      setAway(next);
    };
    const keep = () => { awayRef.current = false; setAway(false); };
    const tab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !awayRef.current) return;
      // Why: a browser scrolls a focused control to the middle of the window, so the bar comes back before the Tab key moves focus into it.
      el.style.transition = 'none';
      flushSync(() => setAway(false));
      awayRef.current = false;
      el.getBoundingClientRect();
      el.style.transition = '';
    };
    window.addEventListener('scroll', place, { passive: true });
    el.addEventListener('focusin', keep);
    document.addEventListener('keydown', tab, true);
    return () => {
      window.removeEventListener('scroll', place);
      el.removeEventListener('focusin', keep);
      document.removeEventListener('keydown', tab, true);
      el.style.transition = '';
    };
  }, [hideOnScroll]);
  return (
    <header {...rest} ref={bar} className={['topbar', reading && 'topbar--reading', away && 'is-away', className].filter(Boolean).join(' ')}>
      <div className="topbar__in">
        {brand ?? (
          <a className="brand" href={safeUrl(brandHref)} aria-label={`Apliteni ${word}`}>
            <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: prism('tb-mark', 22) }} />
            <span>{word}</span>
          </a>
        )}
        {view}
        <span className="spacer" />
        {version}
        {theme}
        {account}
      </div>
    </header>
  );
}

export type ViewSwitchItem = { id: string; label: string; href?: string; target?: string };
export type ViewSwitchProps = {
  items: readonly ViewSwitchItem[];
  active: string;
  /** Names the group. */
  label?: string;
  /** Spread linkProps onto the router link, including children. */
  renderLink?: (item: ViewSwitchItem, linkProps: ComponentPropsWithoutRef<'a'>) => ReactNode;
};

/** The Deck and Text switch: links between views of one page, the current one filled. */
export function ViewSwitch({ items, active, label = 'View', renderLink }: ViewSwitchProps) {
  return (
    <div className="dtsw on" role="group" aria-label={label}>
      {items.map((item) => {
        const current = item.id === active;
        const linkProps: ComponentPropsWithoutRef<'a'> = {
          className: current ? 'cur' : undefined,
          href: safeUrl(item.href || `#${item.id}`),
          target: item.target,
          'aria-current': current ? 'page' : undefined,
          children: item.label,
        };
        return <Fragment key={item.id}>{renderLink ? renderLink(item, linkProps) : <a {...linkProps} />}</Fragment>;
      })}
    </div>
  );
}

export type Version = {
  value: string;
  label: string;
  badge?: 'live' | 'archive';
};
export type VersionSwitcherProps = {
  versions: readonly Version[];
  value: string;
  onChange?: (value: string) => void;
  /** Names the list and the button. */
  label?: string;
  defaultOpen?: boolean;
  /** The edge the menu hangs from. `end` keeps it in the window at the end of a bar. */
  align?: 'start' | 'end';
};

const BADGE = { live: 'Live', archive: 'Archive' } as const;

/** The version menu: the button shows the chosen name, the open list ticks it. */
export function VersionSwitcher({ versions, value, onChange, label = 'Version', defaultOpen, align = 'start' }: VersionSwitcherProps) {
  const current = versions.find((v) => v.value === value);
  return (
    <div className="vsw">
      <Dropdown variant="select" align={align} triggerClass="vsw__btn" panelClass="vsw__menu"
        selectedValue={value} chevron={false} defaultOpen={defaultOpen}
        ariaLabel={`${label} — ${current?.label ?? ''}`}
        triggerContent={<><span className="cur">{current?.label}</span><span className="car" aria-hidden="true" /></>}
        items={versions.map((v) => ({
          label: v.label, value: v.value,
          badge: BADGE[v.badge ?? 'archive'], selected: v.value === value,
        }))}
        row={(item, props) => <div {...props} className={`${props.className} vopt`}>
          <span className="vname">{item.label}</span>
          <span className={`vbadge ${item.badge === 'Live' ? 'live' : 'arch'}`}>{String(item.badge)}</span>
          <span className="vtick" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon('check') }} />
        </div>}
        onSelect={(picked) => { if (picked != null) onChange?.(String(picked)); }} />
    </div>
  );
}

export type AccountMenuProps = {
  name: string;
  email: string;
  /** The rows above Sign out. Left out, the kit's account pages. */
  items?: DropdownEntry[];
  /** The current account page. One menu row takes the accent ink. */
  current?: string;
  signOutHref?: string;
  onSignOut?: () => void;
  onSelect?: (value: string | number | undefined) => void;
  defaultOpen?: boolean;
  /** A Theme row above Sign out, with its Auto/Light/Dark submenu. */
  withTheme?: boolean;
};

const initialsOf = (name: string, email: string) => {
  const from = name.trim() || email.split('@')[0] || '';
  return (from.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('') || '?').toUpperCase();
};

const ACCOUNT_ITEMS: DropdownEntry[] = ACCOUNT_NAV.map((item: { id: string; icon: string; label: string }) => ({
  label: item.label, icon: item.icon, value: item.id, href: `#${item.id}`,
}));

const THEMES: [Theme, string][] = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];
const glyph = (svg: string, className: string) => <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;

/** The avatar and its menu. */
export function AccountMenu({
  name, email, items = ACCOUNT_ITEMS, current = 'prefs', signOutHref, onSignOut, onSelect, defaultOpen, withTheme,
}: AccountMenuProps) {
  const words = useKitWords();
  const mark = initialsOf(name, email);
  const theme = useThemeChoice();
  const [sub, setSub] = useState(false);
  const refocus = useRef(false);
  const themeRow = useRef<HTMLDivElement>(null);
  const subList = useRef<HTMLDivElement>(null);
  const close = () => { refocus.current = true; setSub(false); };
  const subKeys = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const rows = [...e.currentTarget.querySelectorAll<HTMLElement>('.ui-dropdown__item')];
    const i = rows.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') rows[(i + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length]?.focus();
    else if (e.key === 'Home' || e.key === 'End') rows[e.key === 'Home' ? 0 : rows.length - 1]?.focus();
    else if (e.key === 'Enter' || e.key === ' ') rows[i]?.click();
    else if (e.key === 'ArrowLeft' || e.key === 'Escape') close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  useEffect(() => {
    if (sub) subList.current?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]')?.focus();
    else if (refocus.current) { refocus.current = false; themeRow.current?.focus(); }
  }, [sub]);
  const choices = <div ref={subList} role="menu" aria-label="Theme" className="ui-dropdown__sub"
    onClick={(e) => e.stopPropagation()} onKeyDown={subKeys}>
    <div role="menuitem" tabIndex={-1} className="ui-dropdown__item" aria-label="Back from Theme" onClick={close}>
      {glyph(icon('chevronLeft'), 'ui-dropdown__ic')}
      <span className="ui-dropdown__main"><span className="ui-dropdown__label">Theme</span></span>
    </div>
    {THEMES.map(([value, label]) => <div key={value} role="menuitemradio" aria-checked={theme.theme === value} tabIndex={-1}
      className={`ui-dropdown__item${theme.theme === value ? ' is-selected' : ''}`} onClick={() => { theme.set(value); close(); }}>
      {glyph(themeIcon(value), 'ui-dropdown__ic')}
      <span className="ui-dropdown__main"><span className="ui-dropdown__label">{label}</span></span>
      {glyph(icon('check'), 'ui-dropdown__tick')}
    </div>)}
  </div>;
  return (
    <div className="acct on">
      <Dropdown variant="menu" align="end" chevron={false} triggerClass="avatar" panelClass={`amenu${sub ? ' is-sub' : ''}`} defaultOpen={defaultOpen}
        // The initials are decoration beside the name "Account", as the kit's Avatar is, so
        // they leave the accessibility tree: a name must hold the visible text it labels.
        ariaLabel={words.account}
        onOpenChange={(next) => { if (!next) setSub(false); }}
        triggerContent={<span className="ui-dropdown__text" aria-hidden="true">{mark}</span>}
        header={<div className="ahead"><span className="avatar">{mark}</span><span className="aw"><span className="anm">{name}</span><span className="aem" title={email}>{email}</span></span></div>}
        items={[...items, ...(withTheme ? [{ label: 'Theme', value: 'theme' } as DropdownEntry] : []), '---', { label: words.signOut, icon: 'logout', value: 'sign-out', href: signOutHref }]}
        row={(item, props) => item.value === 'theme' ? <>
          <div {...props} ref={themeRow} aria-haspopup="menu" aria-expanded={sub}
            onClick={(e) => { e.stopPropagation(); setSub((v) => !v); }}
            onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); setSub(true); } }}>
            {glyph(themeIcon(theme.theme), 'ui-dropdown__ic')}
            <span className="ui-dropdown__main"><span className="ui-dropdown__label">Theme</span></span>
            <span className="ui-dropdown__aside">{theme.label}</span>
            {glyph(icon('chevronRight'), 'ui-dropdown__more')}
          </div>
          {sub && choices}
        </> : <a {...props} href={item.disabled ? undefined : item.href ? safeUrl(item.href)
          : item.value === 'sign-out' && onSignOut ? undefined : safeUrl(item.value === 'sign-out' ? '#logout' : `#${item.value}`)}
          className={[props.className, !item.disabled && item.value === current && 'cur', item.value === 'sign-out' && 'aout'].filter(Boolean).join(' ')}>
          {item.icon && glyph(icon(item.icon), 'ui-dropdown__ic')}
          <span className="ui-dropdown__main"><span className="ui-dropdown__label">{item.label}</span></span>
        </a>}
        onSelect={(value, item) => {
          if (item.value === 'sign-out') onSignOut?.();
          else onSelect?.(value);
        }} />
    </div>
  );
}
