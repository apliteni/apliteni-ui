import { useEffect, useId, useMemo, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { prism, safeUrl } from '@apliteni/apliteni-ui';
import { paletteHotkey } from './lib/palette-hotkey';
import { railCollapsed, storeRailCollapsed } from './lib/rail';
import { SidebarNav, type SidebarNavSections, type SidebarNavStatus } from './SidebarNav';
import { BackLink } from './BackLink';
import { CommandPalette, type CommandItem, type CommandPaletteProps } from './CommandPalette';
import { Drawer } from './Drawer';
import { AccountMenu, BarAccountMenu } from './AccountMenu';
import { Button } from './primitives/Button';
import { Icon } from './primitives/Icon';
import { ThemeToggle } from './ThemeToggle';
import { useKitWords } from './KitWords';
import { BookmarkToggle, useBookmarkHold, type AppShellBookmark, type AppShellBookmarks } from './AppShell.bookmark';
import './AppShell.css';

/** A row that goes somewhere: a section, or a sub-item under one. */
export type AppShellLink = { href: string; label: string; icon?: string; count?: number;
  /** A sign and its readout at the row's end, in both layouts, as on a `SidebarNav` row (#965). */
  status?: SidebarNavStatus };
export type AppShellSection = AppShellLink & { icon: string;
  /** One level of sub-items. The row then opens them and goes nowhere itself, and its
   *  `href` only names it. Only in `sections`, never in `groups` (#843). */
  items?: AppShellLink[] };
/** A group label over sections with no sub-items (#843). */
export type AppShellGroup = { label: string; sections: (AppShellSection & { items?: never })[] };
/** The sidebar takes group labels or sub-items, never both (#843). */
type AppShellNav = { sections: AppShellSection[]; groups?: never } | { groups: AppShellGroup[]; sections?: never };
/** A product's own row in the account menu, such as Account settings or Support (#736). */
type AppShellAccountItem = { label: string; icon?: string; href?: string; onSelect?: () => void;
  /** A link to another site: it opens in a new tab and ends with the external-link glyph (#877). */
  external?: boolean };
export type AppShellProps = AppShellNav & {
  /** The vanilla rail layout, or the existing band layout. */
  layout?: 'rail' | 'topbar';
  /** The side the phone menu drawer opens from. By default it is the menu button's side:
   *  right in the topbar layout, left in the rail layout (#790). */
  drawerSide?: 'left' | 'right';
  /** Current router pathname; the longest matching section or sub-item wins. */
  pathname: string;
  /** The page title. Omit it when the page owns its own heading, such as a full-bleed
   *  split layout whose title stands in one column (#850). */
  title?: string;
  children?: ReactNode;
  word?: string;
  brand?: ReactNode;
  brandHref?: string;
  /** `full` takes the content column's cap and padding off, for a page whose parts reach
   *  the edges, and the band's title becomes the page's h1 (rev_80635b1e54ca/d2). */
  width?: 'centered' | 'wide' | 'full';
  back?: { href: string; label: string };
  lede?: string;
  actions?: ReactNode;
  /** Small tools for the whole page, at the end of the title row: a version badge, a
   *  small button. The lede stands under the whole row (#736). */
  tools?: ReactNode;
  /** `compact` puts `actions` at the end of the title row, after `tools`, and stands the
   *  body 8px under the row: the head of a task page, with one create action (#866). */
  head?: 'compact';
  bandControl?: ReactNode;
  /** One glyph control in the sidebar head, before the fold button, drawn as the fold is.
   *  On a phone it stands in the menu panel's head. Topbar layout only (#732). */
  headControl?: ReactNode;
  /** Glyph controls at the right end of the band, such as a notification bell, in every
   *  sidebar structure and at every width. Topbar layout only (#847). */
  bandActions?: ReactNode;
  /** The band trigger's words and its name at every width. Below 560px the trigger shows
   *  only its glyph (#729), and the words stay its accessible name. */
  searchLabel?: string;
  /** @deprecated Not drawn since #729: the phone trigger shows only its glyph. */
  searchShortLabel?: string;
  account: { name: string; email: string };
  /** Rows above the theme row and Sign out in every account menu (#736). */
  accountItems?: readonly AppShellAccountItem[];
  onSignOut: () => void;
  /** Server-read fold preference. The browser restores the shared rail cookie. */
  defaultCollapsed?: boolean;
  palette?: Omit<CommandPaletteProps, 'open' | 'onClose'>;
  /** Called for a same-tab pick from the built-in palette, so a client router
   *  can change the page without a reload. A palette's own `onNavigate` wins. */
  onNavigate?: (href: string) => void;
  /** Spread linkProps onto the router link, including children and onClick. */
  renderLink?: (section: AppShellLink, linkProps: ComponentPropsWithoutRef<'a'>) => ReactNode;
  bookmarks?: AppShellBookmarks;
  focusAfterAction?: boolean;
};

export type { AppShellBookmark, AppShellBookmarks };

const path = (value: string) => value.split(/[?#]/)[0].replace(/\/+$/, '') || '/';

/** The head of the page column: the back link, the title row, the lede and the actions row.
 *  With `band`, the title stands in the band and not here. */
function PageHead({ back, title, lede, actions, tools, head, band, mark }: Pick<AppShellProps, 'back' | 'title' | 'lede' | 'actions' | 'tools' | 'head'> & { band: boolean; mark: ReactNode }) {
  // A compact head carries the page's actions in its title row (#866). A full-width page
  // draws its title in the band, so its actions keep their own row.
  const compact = head === 'compact' && !band;
  const rowTools = compact && actions ? <>{tools}{actions}</> : tools;
  return <>
    {back && <BackLink {...back} />}
    {title != null && !band && (rowTools || mark
      ? <div className={`ui-app__title-row${compact ? ' ui-app__title-row--compact' : ''}${mark ? ' ui-app__title-row--mark' : ''}`}>
        <h1>{title}</h1>{mark}{rowTools && <div className="ui-app__tools">{rowTools}</div>}
      </div>
      : <h1>{title}</h1>)}
    {lede && <p className="ui-app__sub">{lede}</p>}
    {actions && !compact && <div className="ui-react-app__actions">{actions}</div>}
  </>;
}

export function AppShell({ sections, groups, pathname, title, children, word = 'apliteni-ui', brand, layout = 'topbar', drawerSide,
  brandHref = '/', width = 'centered', back, lede, actions, tools, head, bandControl, headControl, bandActions, account, accountItems = [], onSignOut,
  searchLabel, defaultCollapsed = false, palette, onNavigate, renderLink, bookmarks, focusAfterAction = false }: AppShellProps) {
  const words = useKitWords({ search: searchLabel });
  const uid = useId();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [search, setSearch] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  // The drawer opens on its first row, not on the band control above the rows (#732).
  const menuBody = useRef<HTMLDivElement>(null);
  const firstRow = useMemo(() => ({ get current() { return menuBody.current?.querySelector<HTMLElement>('.ui-nav__item') ?? null; } }), []);
  const rows = groups ? groups.flatMap(group => group.sections) : sections;
  // The places a reader can go: a row with sub-items is not one of them.
  const links = rows.flatMap((row): AppShellLink[] => row.items?.length ? row.items : [row]);
  const current = path(pathname);
  const marks = (bookmarks?.items ?? []).map(({ href, label, value }) => ({ id: `bookmark:${href}`, href, label, value }));
  const active = [...marks, ...links.map(link => ({ ...link, id: link.href }))].filter((link) => current === path(link.href)
    || (path(link.href) !== '/' && current.startsWith(`${path(link.href)}/`)))
    .sort((a, b) => path(b.href).length - path(a.href).length)[0];
  const findPage = (items: AppShellBookmark[]) => items.findIndex(item => path(item.href) === current);
  const bookmarkHold = useBookmarkHold(bookmarks);
  const mark = bookmarks && title != null
    && <BookmarkToggle bookmarks={bookmarks} hold={bookmarkHold} find={findPage} page={{ href: pathname, label: title }} focusAfterAction={focusAfterAction} />;

  useEffect(() => { setCollapsed(railCollapsed() ?? defaultCollapsed); }, [defaultCollapsed]);
  useEffect(() => { setMenu(false); setSearch(false); }, [pathname]);
  // A drawer left open while the window grows past the phone width would be hidden and
  // still hold the page inert, so it closes there. The menu button is not drawn above
  // that width, which is how the stylesheet's breakpoint is read without a second copy.
  useEffect(() => {
    if (!menu) return;
    const grown = () => {
      const button = menuButton.current;
      if (button && getComputedStyle(button).display === 'none') setMenu(false);
    };
    window.addEventListener('resize', grown);
    return () => window.removeEventListener('resize', grown);
  }, [menu]);
  useEffect(() => {
    if (layout === 'rail') return;
    const hotkey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return;
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"]')) return;
      event.preventDefault();
      setSearch(true);
    };
    document.addEventListener('keydown', hotkey);
    return () => document.removeEventListener('keydown', hotkey);
  }, [layout]);

  const fold = () => {
    const next = !collapsed;
    setCollapsed(next);
    storeRailCollapsed(next);
  };
  // A back link, or a pathname below the active row's own path, means the page on screen
  // sits below that row, so the row reports aria-current="true": "page" would announce the
  // list as the page the reader is on. The match is by path segment, as `active` is.
  // shell.js does the same through sidebarNav()'s `activeIs`.
  // why: guidelines/going-back.md#keep-the-section-active
  const row = ({ href, label, icon, count, status }: AppShellLink) => ({ id: href, href, label, icon, status, badge: layout === 'rail' ? undefined : count });
  const nav: SidebarNavSections = groups
    ? groups.map(group => ({ label: group.label, items: group.sections.map(row) }))
    : [{ items: sections.map(section => ({ ...row(section), items: section.items?.map(row) })) }];
  const exact = active && current === path(active.href);
  const sidebar = (label: string) => <SidebarNav aria-label={label} sections={nav} active={active?.id}
    bookmarks={bookmarks && marks} activeIs={exact && (!back || active.id !== active.href) ? 'page' : 'section'}
    renderLink={(item, props) => {
      const saved = marks.find(link => link.id === item.id)!;
      const section = links.find(link => link.href === item.id) ?? { ...saved, href: safeUrl(saved.href) };
      const linkProps = { ...props, onClick: (event: React.MouseEvent<HTMLAnchorElement>) => {
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) setMenu(false);
      } };
      return renderLink ? renderLink(section, linkProps) : <a {...linkProps} />;
    }} />;
  const foldLabel = collapsed ? words.expandSidebar : words.collapseSidebar;
  // A section list is drawn when it has somewhere to go, at every width. One section
  // and no back link is the page already on screen: the list would mark that row
  // current on every page it reaches, spending the shell's one accent signal on a
  // control that goes nowhere. So the shell draws no section navigation and no fold
  // — the fold exists to close a list, and there is none to close. One section under
  // a child page is a different case: the row is that page's parent, a place the
  // reader can actually go, and it takes aria-current="true" rather than "page"
  // through activeIs above. why: guidelines/going-back.md#keep-the-section-active
  const navigable = links.length > 1 || Boolean(back) || marks.length > 0;
  // A full-width page has no padded title row, so the band carries its h1 and its tools.
  const bandTitle = width === 'full' && layout === 'topbar' && navigable && title != null;
  // Written once and placed twice: with no list to head, the rail is a column of
  // brand, so the lockup moves to the band the page already has.
  const lockup = <a className="ui-app__brand" href={brandHref} aria-label={word} title={word}>
    {brand ?? <i aria-hidden="true" className="ui-react-app__mark" dangerouslySetInnerHTML={{ __html: prism(uid, 24) }} />}
    <span>{word}</span>
  </a>;

  // The phone menu's head starts with the mark, on the column the row glyphs stand on (#869).
  const drawerMark = brand ?? <i className="ui-react-app__mark" dangerouslySetInnerHTML={{ __html: prism(`${uid}-menu`, 24) }} />;

  // A product's rows lead every account menu, keyed by place so a label never meets the
  // shell's own values (#736).
  const ownItems = accountItems.map(({ label, icon, href, external }, i) => ({ label, icon, href, external, value: `item-${i}` }));
  const pick = (value: string | number | undefined) => {
    setMenu(false);
    if (value === 'sign-out') onSignOut();
    else accountItems[Number(String(value).slice(5))]?.onSelect?.();
  };
  // The topbar layout's account menu holds the Theme submenu (#732, #736). The rail layout keeps the vanilla menu.
  const accountBlock = (withTheme = false, inPlace = false) => <AccountMenu account={account} items={ownItems}
    onSelect={pick} withTheme={withTheme} inPlace={inPlace} away={menuButton} />;
  const headSlot = layout === 'topbar' && headControl && <div className="ui-react-app__head-control">{headControl}</div>;
  const foldControl = <div className="ui-app__fold-row">{headSlot}<button type="button"
    className="ui-nav__item ui-app__fold" aria-expanded={!collapsed} aria-label={foldLabel} onClick={fold}>
    <span className="ui-nav__ic"><svg className="ui-icon" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" /><path className="ui-app__fold-seam" d="M9 3v18" /><path className="ui-app__fold-arrow" d="m16 15-3-3 3-3" /></svg></span>
    <span className="ui-nav__label">{foldLabel}</span>
  </button></div>;
  const page = <main className={`ui-app__main${width === 'centered' ? '' : ` ui-app__main--${width}`}`}>
    <PageHead back={back} title={title} lede={lede} actions={actions} tools={tools} head={head} band={bandTitle} mark={mark} />
    <div className="ui-app__body">{children}</div>
  </main>;

  if (layout === 'rail') return <div className={`ui-app ui-react-app${collapsed ? ' is-collapsed' : ''}`}>
    <div className="ui-app__rail" role="region" aria-label={words.sidebar}>
      <div className="ui-app__head">{lockup}{foldControl}</div>
      {sidebar(words.sections)}
      {accountBlock()}
    </div>
    <header className="ui-app__bar ui-app__bar--phone">
      <Button ref={menuButton} variant="ghost" icon="menu" iconOnly aria-label={words.menu} className="ui-app__menu"
        aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)} />
      <a className="ui-app__brand ui-app__brand--band" href={brandHref} aria-label={word}>
        {brand ?? <i aria-hidden="true" className="ui-react-app__mark" dangerouslySetInnerHTML={{ __html: prism(`${uid}-band`, 24) }} />}
      </a>
    </header>
    {page}
    <Drawer open={menu} onClose={() => setMenu(false)} title={word} mark={drawerMark}
      side={drawerSide ?? 'left'} size="sm" footer={<div className="ui-app__drawer">{accountBlock()}</div>}>
      <div className="ui-app__drawer">{sidebar(words.menuSections)}</div>
    </Drawer>
  </div>;

  // The sidebar holds the shell's own controls (#732): the head control before the fold,
  // the band control under the head, and the account at its foot, with the theme switch
  // in the account menu. The band keeps search in its centre and the band actions at its
  // right end, and on a phone the mark, the page title, search, the actions and Menu. The menu panel puts the head control in its own head.
  // With no sidebar, the band keeps them all.
  const ends = bandActions && <div className="ui-react-app__band-actions">{bandActions}</div>;
  const control = bandControl && <div className="ui-react-app__control" inert={collapsed}>{bandControl}</div>;
  return <div className={`ui-app ui-app--topbar ui-react-app${collapsed ? ' is-collapsed' : ''}`}>
    {navigable && <div className="ui-app__rail" role="region" aria-label={words.sidebar}>
      <div className="ui-app__head">{lockup}{foldControl}</div>
      {control}
      {sidebar(words.sections)}
      {accountBlock(true)}
    </div>}
    <div className="ui-app__well">
      <header className="ui-app__bar">
        {navigable ? <>
          <a className="ui-app__brand ui-app__brand--band" href={brandHref} aria-label={word}>
            {brand ?? <i aria-hidden="true" className="ui-react-app__mark" dangerouslySetInnerHTML={{ __html: prism(`${uid}-band`, 24) }} />}
          </a>
          {bandTitle ? <><h1 className="ui-react-app__title ui-react-app__title--page">{title}</h1>{mark}
            {tools && <div className="ui-app__tools ui-react-app__band-tools">{tools}</div>}</>
            : <span className="ui-react-app__title" aria-hidden="true">{title}</span>}
        </> : lockup}
        <button type="button" className="ui-app__search" aria-haspopup="dialog" onClick={() => setSearch(true)}>
          <span className="ui-app__search-ic"><Icon name="search" /></span>
          <span className="ui-app__search-txt">{words.search}</span>
          <kbd className="ui-cmdk__key">{paletteHotkey()}</kbd>
        </button>
        <span className="ui-app__bar-gap" />
        {navigable && ends}
        {navigable ? <Button ref={menuButton} variant="ghost" icon="menu" iconOnly aria-label={words.menu} className="ui-app__menu"
          aria-haspopup="dialog" aria-expanded={menu} onClick={() => setMenu(true)} /> : <>
          {bandControl && <span className="ui-react-app__band-control">{bandControl}</span>}
          {headControl && <span className="ui-react-app__band-control">{headControl}</span>}
          {ends}
          <ThemeToggle />
          <BarAccountMenu account={account} items={ownItems} onSelect={pick} />
        </>}
      </header>
      {page}
    </div>
    {navigable && <Drawer open={menu} onClose={() => setMenu(false)} title={word} mark={drawerMark} side={drawerSide ?? 'right'} size="sm" initialFocusRef={firstRow}
      headerActions={headSlot} footer={<div className="ui-app__drawer">{accountBlock(true, true)}</div>}>
      <div className="ui-react-app__menu" ref={menuBody}>{bandControl && <div className="ui-react-app__control">{bandControl}</div>}{sidebar(words.menuSections)}</div>
    </Drawer>}
    <CommandPalette {...(palette ?? { groups: groups
      ? groups.map(group => ({ label: group.label, items: group.sections.map(({ href, label, icon }) => ({ id: href, href, label, icon })) }))
      : [{ items: sections.flatMap((section): CommandItem[] => section.items?.length
        ? section.items.map(({ href, label, icon }) => ({ id: href, href, label, icon: icon ?? section.icon, description: section.label }))
        : [{ id: section.href, href: section.href, label: section.label, icon: section.icon }]) }] })} onNavigate={palette?.onNavigate ?? onNavigate} open={search} onClose={() => setSearch(false)} />
  </div>;
}
