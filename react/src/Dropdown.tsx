import {
  Fragment, useCallback, useContext, useEffect, useId, useRef, useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode, type RefObject,
} from 'react';
import {
  dropdownMatch, dropdownFiltering, prefersReducedMotion, transitionMs, dropdownViewportFit,
  dropdownHeightFit, dropdownLift, dropdownSide, dropdownReveal, dropdownRest, dropdownSnap, filterPanelRow, dropdownValuesText, dropdownValuesName,
} from '@apliteni/apliteni-ui';
import { useIsoLayoutEffect, tabbablesIn } from './dialog';
import { FieldContext } from './fieldContext';
import { inPanel, useFilterPlacement } from './dropdown-filter-placement';
import { useListTabIndex } from './dropdown-list-focus';
import './Dropdown.css';
import {
  AWAY_GLYPH, AWAY_WORDS, FitRows, Glyph, PanelError, PanelHead, PartsRow, Row, RowContent, rowState, shownOf, DropdownTriggerContent, type DropdownError, type DropdownHead, type DropdownItem,
  type DropdownRowProps,
} from './dropdown-rows';

// A few frames past the stylesheet's own end, so the backstop timer never cuts the last
// frame the fade paints. The number a dialog's exit waits by. why: react/src/dialog.ts
const EXIT_SLACK_MS = 50;

/* How long the settle fallback waits: past --dur-slow (400ms), the longest motion
 * the kit ships, plus the same slack. A motion longer than this is answered by its
 * own end event. The vanilla half's DD_SETTLE_MS is the same number.
 * why: src/components/dropdown.js */
const SETTLE_MS = 450;

// The React face of the kit's dropdown() factory and of wireDropdown()'s keyboard.
// The vanilla output is the source of truth for every class, role and aria
// attribute here, and Dropdown.test.tsx compares the two shape by shape — a rule
// this file expresses differently from src/components/dropdown.js is a failure
// there rather than a drift. The one rule that is not re-expressed at all is the
// search match: dropdownMatch() is imported, so a list a server rendered and the
// same list after a keystroke hide the same rows.
// why: docs/components/actions.md#dropdown
// why: docs/components/actions.md#dropdown
// why: docs/components/actions.md#dropdown

export type { DropdownAvatar, DropdownBadge, DropdownError, DropdownHead, DropdownHeadAction, DropdownItem, DropdownRowAction } from './dropdown-rows';

/** A rule between rows. `'---'` is the factory's shorthand for the same thing. */
export type DropdownSeparator = '---' | { separator: true };
export type DropdownEntry = DropdownItem | DropdownSeparator;
export type DropdownSection = { label?: string; items?: DropdownEntry[] };

/** The field above the rows. `true` takes every default. */
export type DropdownSearch = {
  placeholder?: string;
  /** Names the field. Without one it is named "Search " + the dropdown's name. */
  label?: string;
  /** The no-match line. `{q}` in it stands for the query. */
  empty?: string;
  /** The nudge under it. */
  hint?: string;
  /** What the field holds before it is opened; every open starts from the whole list. */
  query?: string;
  /** The size of the whole set, for "Search 214 people" in the placeholder and the field's
   *  name. `true` counts the rows, less a "No one" row. */
  count?: number | true;
  /** What the set is called in that line. Defaults to "people". */
  noun?: string;
};

export type { DropdownRowProps } from './dropdown-rows';

export type DropdownProps = {
  /** What the trigger shows. Given one, the trigger is yours to update. */
  value?: string;
  /** When given, the caller owns the selected row, including after a pick. */
  selectedValue?: string | number;
  placeholder?: string;
  /** Inferred from the items when it is left out, exactly as the factory infers it. */
  variant?: 'select' | 'menu';
  multiple?: boolean;
  items?: DropdownEntry[];
  /** Grouped alternative to `items`. */
  sections?: DropdownSection[];
  /** The panel head: a title and up to two small actions, which the arrows reach. Use it or `header`. */
  head?: DropdownHead;
  header?: ReactNode;
  dialog?: { label: string; content: ReactNode; wide?: boolean };
  footer?: ReactNode;
  /** A failed load: the message and Retry take the place of the rows. */
  error?: DropdownError;
  /** Replaces the trigger's value. With `ariaLabel`, names the trigger. */
  triggerContent?: ReactNode;
  triggerClass?: string;
  /** A trigger with no edge and no ground at rest, as a ghost button draws. It keeps the
   *  chevron, the hover fill and the focus ring. Off by default. */
  ghost?: boolean;
  /** The trigger is off: no stop, no panel, the kit's unavailable paint. #580 */
  disabled?: boolean;
  chevron?: boolean;
  /** `sm` is the dense row, `md` the default and `lg` the form step. */
  size?: 'sm' | 'md' | 'lg';
  /** The edge the panel hugs. */
  align?: 'start' | 'end';
  /** `'up'` opens into the space above the trigger. */
  direction?: 'down' | 'up';
  /** `true`, or a max height in px, to cap the panel and scroll it. */
  scroll?: boolean | number;
  /** A field above the rows that filters them as the reader types. */
  search?: boolean | DropdownSearch;
  ariaLabel?: string;
  /** The trigger's hover title. A wordless trigger takes its name here too. */
  title?: string;
  /** Names the elements that describe the trigger, e.g. a field's error and hint. */
  'aria-describedby'?: string;
  /** Marks the trigger invalid. `Field` supplies it while its error shows. */
  'aria-invalid'?: boolean | 'true' | 'false';
  id?: string;
  panelClass?: string;
  /** Controlled: the host owns the open state and answers `onOpenChange`. */
  open?: boolean;
  /** Uncontrolled: where it starts. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (value: string | number | undefined, item: DropdownItem) => void;
  /** Draw the row yourself. `props` is everything the row needs; spread it. */
  row?: (item: DropdownItem, props: DropdownRowProps) => ReactNode;
};

// A name and the text the trigger shows, without the name twice when the text is the name.
const named = (name: string, text: string) => (text === name ? name : `${name}: ${text}`);

// The trigger's accessible name: the Field label and then the value inside a Field, its own
// name and then the value outside one, or the ariaLabel when it names the trigger. #1064
const triggerName = (
  fieldName: { label: string } | null,
  triggerContent: ReactNode,
  shown: string | null | undefined,
  placeholder: string,
  ariaLabel: string | undefined,
  name: string,
): string | undefined => {
  if (fieldName) return `${fieldName.label} ${typeof triggerContent === 'string' ? triggerContent : (shown != null ? shown : placeholder)}`;
  if (triggerContent != null) return ariaLabel || undefined;
  if (ariaLabel) return named(name, shown != null ? shown : placeholder);
  return undefined;
};

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

const checkedOf = (multiple: boolean, value: string | undefined, rows: DropdownItem[]) => {
  const labels = multiple && value == null ? rows.filter((it) => it.selected).map((it) => it.label) : [];
  return labels.length ? { labels, text: dropdownValuesText(labels), heard: dropdownValuesName(labels) } : null;
};

const isRow = (it: DropdownEntry): it is DropdownItem =>
  Boolean(it) && it !== '---' && !(it as { separator?: boolean }).separator;

// Why: a title that shows the cut text under the pointer never shows on touch or keyboard focus.
const revealRow = (host: HTMLElement, atEnd: boolean) => {
  const main = host.classList.contains('ui-dropdown__main') ? host : host.closest('.ui-dropdown__main') ?? host;
  for (const cut of main.querySelectorAll<HTMLElement>('.ui-dropdown__label, .ui-dropdown__desc')) {
    cut.scrollLeft = atEnd ? cut.scrollWidth : 0;
  }
};

// An external row opens in a new tab, ends with the external-link glyph and says so (#877).
const AWAY = {
  props: { target: '_blank', rel: 'noopener noreferrer' },
  sign: <>{AWAY_GLYPH}{AWAY_WORDS}</>,
  glyph: AWAY_GLYPH,
  words: AWAY_WORDS,
};
const HOME = { props: null, sign: null, glyph: null, words: null };
const outward = (entry: DropdownItem, asLink: boolean) => (asLink && entry.external ? AWAY : HOME);

/** What names a row across a re-render: its value, or its label when it has none. */
const keyOf = (it: DropdownItem) => (it.value != null ? `v:${it.value}` : `l:${it.label}`);

/** Every enabled row still showing, in the order the arrows walk them. */
const itemsIn = (panel: HTMLElement | null) =>
  Array.from(panel?.querySelectorAll<HTMLElement>('[data-dd-item]') ?? [])
    .filter((el) => el.getAttribute('aria-disabled') !== 'true' && !el.hidden);

/** The first item of each row: a row, or the label of a row with parts. */
const rowsIn = (panel: HTMLElement | null) => itemsIn(panel).filter((el) => el.matches('.ui-dropdown__item, .ui-dropdown__open'));

/* A panel control that removes itself, such as Retry or Mark all read, leaves the focus on
 * the page body. After the render that removes it, the focus goes to the panel's first row,
 * else to its first item, such as a head action, else to the trigger, so the keys still
 * reach the open panel. A row that Archive removes gives its place to the next row, else to
 * the one before it, else to the trigger. A search panel's keys belong to its field, so
 * there the focus goes to the field. */
function useRefocus(open: boolean, panel: RefObject<HTMLElement | null>, trigger: RefObject<HTMLElement | null>,
  field: RefObject<HTMLElement | null>) {
  const lost = useRef<number | null>(null);
  useIsoLayoutEffect(() => {
    const el = panel.current;
    const at = lost.current;
    if (at == null || (open && el?.contains(el.ownerDocument.activeElement))) return;
    lost.current = null;
    const items = itemsIn(el);
    const rows = rowsIn(el);
    const next = field.current ?? (at >= 0 ? rows[at] ?? rows[at - 1] : items.find((i) => !i.closest('.ui-dropdown__head')) ?? items[0]);
    if (open) (next ?? trigger.current)?.focus();
  });
  return (row?: HTMLElement | null) => { lost.current = row ? rowsIn(panel.current).indexOf(row) : -1; };
}

// One open dropdown at a time on the page, the way wireDropdown()'s closeAllDropdowns
// keeps it: opening one closes every other. Each mounted component registers its own
// close while it is open, because a click on another trigger stops at that trigger and
// never reaches this one's outside-click handler.
const openNow = new Set<() => void>();
export const closeDropdowns = () => { for (const close of [...openNow]) close(); };

// While an input method is composing, its keys commit or steer the text rather than
// driving the list. Safari's committing Enter carries keyCode 229, not isComposing.
export const composing = (e: { isComposing?: boolean; keyCode?: number }) => e.isComposing || e.keyCode === 229;

const countOf = (count: number | true | undefined, rows: DropdownItem[]) => {
  if (count == null) return null;
  const n = count === true ? rows.filter((it) => !it.avatar?.empty).length : Number(count);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

const SEARCH_DEFAULTS = {
  placeholder: 'Search',
  empty: 'No match for “{q}”',
  hint: 'Check the spelling, or try fewer letters.',
};

export function Dropdown({
  value, selectedValue, placeholder = 'Select…', variant, multiple = false, items, sections,
  head, header, footer, error, dialog, triggerContent, triggerClass = '', ghost = false, disabled = false, chevron = true,
  size, align = 'start', direction = 'down', scroll = false, search = false,
  ariaLabel, title, id, panelClass = '',
  'aria-describedby': describedBy, 'aria-invalid': invalid,
  open: openProp, defaultOpen = false, onOpenChange, onSelect, row,
}: DropdownProps) {
  const [selfOpen, setSelfOpen] = useState(defaultOpen);
  const open = openProp ?? selfOpen;
  // A panel opens on the other side when its own side cannot hold it and the other has
  // more room, as a lifted panel does. Kept after the close, so the panel fades out where
  // it stood. why: docs/components/actions.md#dropdown
  const [flipped, setFlipped] = useState(false);
  const up = (direction === 'up') !== flipped;
  // The row picked in this component, and the caller's own selection it was picked
  // against. Held as keys and not as items, because a caller that rebuilds its items on
  // every render — the ordinary `items.map(…)` — hands back equal rows that are not the
  // same objects, and a pick compared by identity would lose its tick on the next render.
  // Both halves are in ONE state written only from the click: a pick that stops applying
  // is derived below rather than cleared during a render, so nothing but an event can
  // move it. why: react/README.md#dropdown
  const [pick, setPick] = useState<{ key: string; against: string | null } | null>(null);
  const [query, setQuery] = useState(() => (search && search !== true ? search.query || '' : ''));
  // The row Enter would pick, by key. Null means "whichever is first in the list as it
  // stands", which is where every query change and every open put it.
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const refocus = useRefocus(open, panel, trigger, field);
  // Where the keyboard asked focus to land once the panel is open: an index, or the
  // selected row. Read in a layout effect, because the rows have to be styled open
  // before one of them can take focus. why: docs/components/actions.md#dropdown
  const landOn = useRef<number | 'selected' | null>(null);
  // The pointer's last position. A move event carrying the one it already had is the
  // browser's own after a scroll, not the reader's, and it would take the active row
  // away from the arrows.
  const at = useRef('');
  const auto = useId().replace(/:/g, '');
  const uid = id ?? auto;
  // Given the id of the Field around it, the trigger is that field's control: its name is
  // the label and then its own value, as a native select reads. The trigger takes the id, so
  // the label's `for` points at the button and a click on the label focuses it.
  const inField = useContext(FieldContext);
  const inForm = Boolean(inField && id === inField.id);
  // Inside a Field the trigger is the field's control, so it takes the field's id. The name
  // is written as aria-label in the trigger below, not as a self-referencing aria-labelledby:
  // once the label natively labels the button, a self-reference stops naming the value.
  // #1064 why: docs/components/forms.md#fields
  const fieldName = inField && id === inField.id && !(ariaLabel && triggerContent != null)
    ? { id, labelId: inField.labelId, label: inField.label } : null;
  // A trigger named by its own content, with no ariaLabel, also names its panel.
  const byContent = !fieldName && !ariaLabel && triggerContent != null ? `${uid}-trigger` : undefined;

  const setOpen = useCallback((next: boolean) => {
    if (openProp === undefined) setSelfOpen(next);
    onOpenChange?.(next);
  }, [openProp, onOpenChange]);
  const close = useRef(setOpen);
  useIsoLayoutEffect(() => { close.current = setOpen; });

  useFilterPlacement(open, root, panel);

  /* The open geometry is given back at the END of the fade, not in the frame the
   * menu closes — a chip's values and the add control's catalogue alike, which is
   * what filterPanelRow() answers.
   * `.ui-dropdown.open` stops matching at once; the panel keeps being
   * painted for --dur-med, so dropping the fit and the search pin here collapsed an
   * opaque 240px menu to a 48px column and jumped it sideways — #549 repainted on
   * the way out. `is-closing` holds the same geometry until the panel's own
   * transitionend, backed by a timer because that event is not a promise.
   * The vanilla half's ddHoldClose() is the same wait.
   * why: src/styles/filter-bar.css */
  const opened = useRef(false);
  useIsoLayoutEffect(() => {
    const el = panel.current;
    if (open) { opened.current = true; return; }
    // A panel that has never been open has no geometry to hold, and giving a shut
    // one the open width is #467.
    if (!opened.current || !el?.closest('.ui-filter-bar')) return;
    if (!filterPanelRow(root.current)) {
      el.style.removeProperty('--ui-dropdown-option-width');
      return;
    }
    el.classList.add('is-closing');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.classList.remove('is-closing');
      el.style.removeProperty('--ui-dropdown-option-width');
      for (const prop of ['room', 'shift', 'floor', 'span']) el.style.removeProperty(`--ui-filter-panel-${prop}`);
    };
    if (prefersReducedMotion()) { finish(); return; }
    // Only the panel's own fade: a row's background transition bubbles here too.
    const onEnd = (e: TransitionEvent) => {
      if (e.target === el && e.propertyName === 'opacity') finish();
    };
    el.addEventListener('transitionend', onEnd);
    const timer = setTimeout(finish, transitionMs(el) + EXIT_SLACK_MS);
    // Re-opened mid-fade, or unmounted: the wait is abandoned and the class comes
    // off without clearing a fit the new open has already written.
    return () => {
      done = true;
      el.removeEventListener('transitionend', onEnd);
      clearTimeout(timer);
      el.classList.remove('is-closing');
    };
  }, [open]);

  const entries: DropdownEntry[] = sections?.length
    ? sections.flatMap((s) => s.items || [])
    : (items || []);
  const rows = entries.filter(isRow);
  const given_ = search ? strip(search === true ? {} : search) : null;
  const n = given_ ? countOf(given_.count, rows) : null;
  const counted = n == null ? undefined : `Search ${n} ${given_?.noun || 'people'}`;
  // A failed load shows the error in the field's place, so the panel keys as an error panel does
  // until the rows come. #970
  const sx = given_ && !error ? {
    ...SEARCH_DEFAULTS, ...given_,
    placeholder: given_.placeholder || counted || SEARCH_DEFAULTS.placeholder,
    label: given_.label || counted,
  } : null;
  const isSelect = !multiple && (variant === 'select'
    || (variant == null && rows.some((it) => it.selected || it.value != null)));
  const listRole = isSelect ? 'listbox' : 'menu';
  // With a field in it the panel is a dialog — a listbox may own only options and
  // groups — and every row inside becomes an option, a row carrying an href included.
  const asOption = isSelect || Boolean(sx);
  const itemRole = asOption ? undefined : 'menuitem';
  const name = ariaLabel || 'Options';
  // The caller's own selection, and the pick measured against it: once the caller moves
  // its selection the pick was made against, the caller has taken the pick back and this
  // component's stops applying. Derived, so a re-render cannot drop a pick the reader
  // made and an unrelated render cannot restore one they did not.
  const given = rows.find((it) => it.selected);
  const givenKey = given ? keyOf(given) : null;
  const pickedKey = selectedValue === undefined && pick && pick.against === givenKey ? pick.key : null;
  // And taken back for good. The line above answers the frame the caller's move lands
  // in; this drops the pick, because a caller whose selection goes a → b → a has
  // refetched or undone something and not handed a pick made three renders ago its
  // place back — silently, since nothing reports that the two now disagree.
  useEffect(() => {
    if (pick && pick.against !== givenKey) setPick(null);
  }, [givenKey, pick]);
  const picked = pickedKey != null ? rows.find((it) => keyOf(it) === pickedKey) : undefined;
  const controlled = selectedValue !== undefined ? rows.find((it) => it.value === selectedValue) : undefined;
  const checked = checkedOf(multiple, value, rows);
  const shown = value ?? checked?.text
    ?? (isSelect ? shownOf(selectedValue !== undefined ? controlled : picked ?? given) : null);
  // A picker of people leads the trigger with the chosen row's mark, and with no value a
  // dashed ring beside the placeholder. why: docs/components/content-and-status.md#avatar
  const marked = isSelect && rows.some((it) => it.avatar);
  const chosen = marked
    ? (value != null ? rows.find((it) => it.label === value) : (selectedValue !== undefined ? controlled : picked ?? given))
    : undefined;
  // After a pick the tick follows it, the way selectOption() rewrites the panel —
  // and like it, a disabled row keeps the state it was rendered with.
  const selectedOf = (it: DropdownItem) => (multiple
    ? !!it.selected
    : selectedValue !== undefined
    ? it.value === selectedValue
    : pickedKey != null
    ? (it.disabled ? !!it.selected : keyOf(it) === pickedKey)
    : !!it.selected);
  // A choice in a menu is marked with the check, as in a listbox, because it paints no fill (#1079).
  // Every row is a choice under selectedValue; otherwise a row is one when its `selected` is set.
  const choiceOf = (it: DropdownItem) => selectedValue !== undefined || it.selected !== undefined;
  // Once one row is a choice, every row keeps the check's room at its end, so the badges line up.
  const slotted = rows.some(choiceOf);

  // The rows the query leaves showing, and of those the ones the arrows walk. Both are
  // read off the items rather than off the DOM, so the panel renders what it filtered.
  const hiddenBy = (it: DropdownItem) => Boolean(sx) && !dropdownMatch(it.label, query);
  const filtering = Boolean(sx) && dropdownFiltering(query);
  const visible = rows.filter((it) => !hiddenBy(it));
  const ring = visible.filter((it) => !it.disabled);
  const active = ring.find((it) => keyOf(it) === activeKey) ?? ring[0];
  const rowIds = new Map<DropdownItem, string>();
  rows.forEach((it, i) => rowIds.set(it, `${uid}-opt-${i}`));
  const listId = `${uid}-list`;

  // Opening closes every other dropdown on the page.
  useEffect(() => {
    if (!open) return;
    const mine = () => close.current(false);
    for (const other of [...openNow]) other();
    openNow.add(mine);
    return () => { openNow.delete(mine); };
  }, [open]);

  // Click-outside and Escape, while it is open. Escape pressed inside the dropdown is
  // the root's own handler below, which stops it before it reaches here.
  useEffect(() => {
    if (!open) return;
    const doc = root.current?.ownerDocument ?? document;
    const onClick = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) close.current(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || composing(e)) return;
      close.current(false);
      trigger.current?.focus();
    };
    doc.addEventListener('click', onClick);
    doc.addEventListener('keydown', onKey);
    return () => {
      doc.removeEventListener('click', onClick);
      doc.removeEventListener('keydown', onKey);
    };
  }, [open]);

  /* An open panel has its box; a shut one gives it back once its fade is over, so it
   * adds no scroll room. Ordered before the sizing below, which measures the box.
   * why: docs/components/actions.md#dropdown */
  useIsoLayoutEffect(() => {
    const el = panel.current;
    if (!el || !root.current) return undefined;
    return dropdownRest(root.current, el, open);
  }, [open]);

  useSearchWidth(panel, open, Boolean(sx), items, sections, row);

  /* The room the panel may take, written as the custom property the shared sheet
   * caps itself with — the same number src/components/dropdown.js writes, from
   * the same dropdownHeightFit(), so a panel opened low on a phone ends inside
   * the viewport in React exactly as it does in vanilla. Measured when the panel
   * opens and again on a resize.
   *
   * Ordered BEFORE the focus effect below, and not after it (#502 review): with
   * a field-less menu, focusing a row before the cap is applied can scroll the
   * page to bring that row into view — moving the trigger and measuring the cap
   * against its new, wrong position. Sizing first keeps the trigger where the
   * cap is measured from. why: docs/components/actions.md#dropdown
   */
  useIsoLayoutEffect(() => {
    const dd = root.current;
    const el = panel.current;
    if (!open || !el || !dd) return;
    const size = () => {
      const avail = dropdownHeightFit(dd, el);
      if (avail == null) return;
      // Infinity: the floor could not be met even by spending the whole inset, so
      // the property is removed rather than written, and the sheet's own fallback
      // takes over. why: dropdownAvail(), src/logic/dropdown.js
      if (Number.isFinite(avail)) el.style.setProperty('--ui-dropdown-avail', `${avail}px`);
      else el.style.removeProperty('--ui-dropdown-avail');
      // A panel the room cannot hold keeps its cap, and the page is the way to the
      // rows past the fold. why: src/styles/dropdown.css
      el.classList.toggle('is-unbounded', !Number.isFinite(avail));
      dropdownSnap(dd, el);
    };
    // A Modal or Drawer body lifts the panel over it, before anything is sized, and does not
    // scroll. A lifted panel picks its own side from the configured one. A new side goes on
    // the class at once, so the focus below lands in a panel that already stands there.
    const side = () => {
      const configured = direction === 'up';
      const lifted = dropdownLift(dd, el);
      const next = !lifted && dropdownSide(dd, el, configured) !== configured;
      if (next === flipped) return;
      el.classList.toggle('is-up', configured !== next);
      if (lifted) dropdownLift(dd, el);
      setFlipped(next);
    };
    side();
    size();
    dropdownReveal(dd, el);
    /* Decided at the open and kept while the page or the body scrolls, so the panel does
     * not change height under the reader. A lifted panel follows its trigger at that
     * height, and a resize decides again. why: ddSizeHeight(), src/components/dropdown.js */
    const follow = () => { if (el.hasAttribute('data-dd-lifted')) dropdownLift(dd, el); };
    // A resize places the panel again, as on the open.
    const resize = () => { side(); size(); dropdownReveal(dd, el); };
    const view = el.ownerDocument?.defaultView ?? window;
    view.addEventListener('scroll', follow, true);
    view.addEventListener('resize', resize);
    // A late font moves the trigger and nothing resizes or scrolls, so a loaded font places
    // the panel again, as a resize does: a lifted panel follows the trigger, and the room is
    // measured from where the trigger now stands. #924, #970
    const fonts = el.ownerDocument?.fonts;
    fonts?.addEventListener?.('loadingdone', resize);
    return () => {
      view.removeEventListener('scroll', follow, true);
      view.removeEventListener('resize', resize);
      fonts?.removeEventListener?.('loadingdone', resize);
    };
  }, [open, direction, flipped, items, sections]);

  const listTabIndex = useListTabIndex(open, isSelect, sx, panel, trigger, rows.length);

  useIsoLayoutEffect(() => {
    const want = landOn.current;
    landOn.current = null;
    if (!open) return;
    // With a field, focus goes to it however the panel was opened, and the row Enter
    // would pick is the selected one or the first. Every open starts from the whole
    // list, so the query is cleared here and not on the way out — a panel fading out
    // after a pick does not flash back to every row.
    if (sx) {
      setQuery('');
      const enabled = rows.filter((it) => !it.disabled);
      const start = enabled.find(selectedOf) ?? enabled[0];
      setActiveKey(start ? keyOf(start) : null);
      field.current?.focus();
      return;
    }
    if (dialog && panel.current) {
      (tabbablesIn(panel.current)[0] ?? panel.current).focus({ preventScroll: true });
      return;
    }
    if (want == null) return;
    const els = itemsIn(panel.current);
    if (!els.length) return;
    const sel = els.findIndex((el) => el.getAttribute('aria-selected') === 'true');
    const to = want === 'selected' ? (sel >= 0 ? sel : 0) : want;
    (els[to] || els[0]).focus();
  }, [open]);

  // Keep the active row inside the list's own scroll box, without scrolling the page
  // the way scrollIntoView() would.
  useIsoLayoutEffect(() => {
    if (!sx || !open || !active) return;
    const el = panel.current?.querySelector<HTMLElement>('[data-dd-item].is-active');
    const list = el?.closest<HTMLElement>('.ui-dropdown__list');
    if (!el || !list || !list.clientHeight) return;
    const top = el.offsetTop - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (top + el.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top + el.offsetHeight - list.clientHeight;
    }
  });

  // Why: in a search panel the focus stays in the field, so the active row reveals its own cut line.
  useIsoLayoutEffect(() => {
    if (!sx || !open) return;
    for (const row of panel.current?.querySelectorAll<HTMLElement>('.ui-dropdown__item') ?? []) revealRow(row, false);
    const shown = panel.current?.querySelector<HTMLElement>('.ui-dropdown__item.is-active');
    if (shown) revealRow(shown, true);
  }, [sx, open, active]);

  /* #572: the panel hangs from its trigger, so a trigger near either edge of the
   * screen opened its 240px panel off it — `align` chooses which side is clipped
   * and nothing measured the view. The arithmetic is the kit's own, asked rather
   * than re-implemented; what this half owns is when it is asked. Shut as well as
   * open, because a shut panel is `visibility: hidden` and still laid out, and a
   * laid-out box counts towards the page's scrollable width.
   * why: docs/components/actions.md#dropdown */
  useIsoLayoutEffect(() => {
    const el = panel.current;
    /* A filter row's panels are its own: that row bounds them, which is what
       dropdownViewportFit() returns `null` for, and the effect above is the one
       that fits them. Declined here rather than inside the fit, so a chip's menu is
       not watched for an answer it never gets — ddInFilterRow() is the same
       sentence on the other half. why: docs/components/bars.md#filter-bar */
    if (!el || el.closest('.ui-filter-bar')) return;
    const fit = () => {
      // A lifted panel is placed by dropdownLift(), from its trigger.
      if (el.hasAttribute('data-dd-lifted')) return;
      let got = dropdownViewportFit(el);
      if (!got) return;
      /* The ceiling before the shift: a row holding one long unbroken token — a
         filename — asked for a 548px panel on a 390px screen, which no placement
         can hold. Capping a panel changes the width a shift is measured from, so an
         over-wide one is measured a second time; a panel already under its ceiling
         is measured once. The number is the kit's, like the shift.
         why: src/styles/dropdown.css */
      el.style.setProperty('--ui-dropdown-ceiling', got.max > 0 ? `${got.max}px` : '');
      if (got.width > got.max) got = dropdownViewportFit(el) ?? got;
      // Side margins, not a translate. why: ddShiftOf in src/logic/dropdown-placement.js
      el.style.marginLeft = got.shift ? `${got.shift}px` : '';
      el.style.marginRight = got.shift ? `${-got.shift}px` : '';
    };
    fit();
    const view = root.current?.ownerDocument?.defaultView;
    if (!view) return;
    const stop: Array<() => void> = [];
    /* Both boxes the fit is measured from are watched: the trigger, whose edge an
       end-aligned panel hangs from, and the panel, whose own width is the other
       half of the sum. wireDropdown() answers the same way.
       why: src/components/dropdown.js */
    if (typeof view.ResizeObserver === 'function') {
      const ro = new view.ResizeObserver(() => fit());
      if (trigger.current) ro.observe(trigger.current);
      ro.observe(el);
      stop.push(() => ro.disconnect());
    }
    const on = (type: string, capture = false, handler: () => void = fit) => {
      view.addEventListener(type, handler, capture);
      stop.push(() => view.removeEventListener(type, handler, capture));
    };
    /* The view's own width is the third number in the fit and no box reports it, so
       `resize` is taken too. The rest are the moves no box reports at all: #572's
       review moved a trigger the width of its flex row and scrolled another
       sideways, and neither resizes anything. So the CAUSE is watched — the DOM
       change that moved the trigger — with scroll for the move that is no DOM
       change. why: src/components/dropdown.js */
    on('resize');
    on('scroll', true);
    /* Where motion leaves the trigger, read once it has stopped. The style write
       that starts a transition is a mutation measured in the frame it lands, when
       the trigger has not moved yet: one given `transition: transform 200ms` and
       then translated 220px left this panel 240px outside the view for good, not
       for 200ms. The end events answer that; the timer answers the end event that
       never comes — a cancelled transition's, or one on a box no listener here
       hears from. One is pending at a time and the effect's cleanup clears it, so
       a menu closed or unmounted mid-motion leaves nothing running. The frames in
       between are what this declines, the limit the rule states.
       Under reduced motion the trigger reaches its final place in one step, so
       the read above is already the final one and nothing waits on an end event.
       why: src/components/dropdown.js */
    if (!prefersReducedMotion()) {
      let settling: ReturnType<typeof setTimeout> | null = null;
      const settle = () => {
        if (settling != null) clearTimeout(settling);
        settling = setTimeout(() => { settling = null; fit(); }, SETTLE_MS);
      };
      /* The two end events are written out rather than taken through on(): the guard
         that holds every wait on an end event to a way out reads an addEventListener
         and the timer beside it, and a helper hides both from it.
         why: stories/reduced-motion.test.js */
      view.addEventListener('transitionend', fit, true);
      view.addEventListener('animationend', fit, true);
      stop.push(() => {
        view.removeEventListener('transitionend', fit, true);
        view.removeEventListener('animationend', fit, true);
        if (settling != null) clearTimeout(settling);
      });
      on('transitionstart', true, settle);
      on('animationstart', true, settle);
    }
    const html = view.document?.documentElement;
    if (typeof view.MutationObserver === 'function' && html) {
      const mo = new view.MutationObserver((records) => {
        /* Any panel, not only this one. Every fit writes to a panel and to nothing
           else, so a change inside one is never news — and `el.contains` alone was
           not enough: two <Dropdown>s on a page each saw the OTHER's write as news
           and answered it, which is a mutation each way for ever. A page with two
           menus on it spun until the gate timed out. why: src/components/dropdown.js */
        if (records.every((m) => inPanel(m.target))) return;
        fit();
      });
      /* characterData too: growing a sibling TEXT NODE moves the trigger along a
         flex row without changing one observed box, and neither a child list nor
         an attribute changes with it. 39 characters of 10px monospace in front of
         a menu carried this panel from 8…248 to 236.8…476.8 and left the page
         477px wide. Text inside a panel is still skipped — inPanel() reads a text
         node's parent. why: src/components/dropdown.js */
      mo.observe(html, {
        subtree: true, childList: true, attributes: true, characterData: true,
      });
      stop.push(() => mo.disconnect());
    }
    return () => { stop.forEach((off) => off()); };
  }, [open]);

  const choose = (item: DropdownItem, e: ReactMouseEvent) => {
    if (item.disabled) { e.preventDefault(); return; }
    if (multiple) { onSelect?.(item.value, item); return; }
    if (isSelect && selectedValue === undefined) setPick({ key: keyOf(item), against: givenKey });
    onSelect?.(item.value, item);
    setOpen(false);
    trigger.current?.focus();
  };

  const handleKeyDown = (e: ReactKeyboardEvent) => {
    if (dialog && open) return dialogKeys(e, panel.current, () => { setOpen(false); trigger.current?.focus(); });
    onKeyDown(e);
  };
  const onKeyDown = (e: ReactKeyboardEvent) => {
    // #580: a trigger the kit paints off opens nothing. React drops a mouse event
    // on a disabled button before any handler sees it, so the trigger's onClick
    // below needs no guard — but a key event still reaches this container, and
    // ArrowDown opened the panel of a trigger painted unavailable. A shut off
    // dropdown has no keyboard behaviour at all; a controlled one that is open
    // keeps Escape and Tab, so it still closes. wireDropdown() refuses the same
    // trigger in openDropdown(), where it also has to answer the aria spelling.
    // why: src/components/dropdown.js
    if (disabled && !open) return;
    const onTrigger = e.target === trigger.current;
    const onField = e.target === field.current;
    if (onField && composing(e)) return;
    if (sx && open) {
      // The arrows walk the rows still showing; focus stays in the field.
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!ring.length) return;
        const i = active ? ring.indexOf(active) : -1;
        const next = e.key === 'ArrowDown' ? (i + 1) % ring.length : (i <= 0 ? ring.length - 1 : i - 1);
        setActiveKey(keyOf(ring[next]));
        return;
      }
      if (onField && e.key === 'Enter') {
        e.preventDefault();
        // The element and not the item: a row a caller drew is a link, and a link is
        // followed by the click rather than by the callback beside it.
        panel.current?.querySelector<HTMLElement>('[data-dd-item].is-active')?.click();
        return;
      }
      // Home and End move the caret in a text field; they are not the list's.
      if (onField && (e.key === 'Home' || e.key === 'End')) return;
    }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (onTrigger || open)) {
      e.preventDefault();
      if (!open) {
        landOn.current = e.key === 'ArrowDown' ? 0 : 'selected';
        setOpen(true);
        return;
      }
      const els = itemsIn(panel.current);
      if (!els.length) return;
      const i = els.indexOf(document.activeElement as HTMLElement);
      const next = nextRowIndex(i, els.length, e.key === 'ArrowDown');
      els[next < 0 ? 0 : next]?.focus();
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      itemsIn(panel.current)[0]?.focus();
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      const els = itemsIn(panel.current);
      els[els.length - 1]?.focus();
      dropdownReveal(root.current, panel.current);
    } else if ((e.key === 'Enter' || e.key === ' ') && open
      && (e.target as HTMLElement).matches?.('[data-dd-item]')) {
      e.preventDefault();
      (e.target as HTMLElement).click();
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    } else if (e.key === 'Tab' && open) {
      if (!tabSearchHead(e, panel.current, field.current)) setOpen(false);
    }
  };

  // The pointer moves the pick too, so Enter takes the row under it.
  const onMouseMove = (e: ReactMouseEvent) => {
    if (!sx) return;
    const here = `${e.clientX},${e.clientY}`;
    if (here === at.current) return;
    at.current = here;
    const el = (e.target as HTMLElement).closest?.('[data-dd-item]');
    if (!el || el.getAttribute('aria-disabled') === 'true' || el.classList.contains('is-active')) return;
    const item = rows.find((it) => rowIds.get(it) === el.id);
    if (item) setActiveKey(keyOf(item));
  };

  function renderRow(entry: DropdownEntry, key: string) {
    if (!isRow(entry)) {
      return <div key={key} className="ui-dropdown__sep" role="separator" hidden={filtering || undefined} />;
    }
    const disabled = !!entry.disabled;
    const selected = selectedOf(entry);
    const asLink = !!entry.href && !disabled && !asOption;
    const away = outward(entry, asLink);
    const props: DropdownRowProps = {
      className: cx('ui-dropdown__item', selected && 'is-selected',
        disabled && 'is-disabled', entry.danger && 'is-danger', entry.unread && 'is-unread',
        Boolean(sx) && open && entry === active && 'is-active'),
      'data-dd-item': '',
      ...rowState(asOption, choiceOf(entry), selected, multiple),
      tabIndex: -1,
      ...(entry.value != null ? { 'data-value': String(entry.value) } : null),
      ...(disabled ? { 'aria-disabled': true as const } : null),
      ...(asLink ? { href: entry.href, ...(entry.target ? { target: entry.target } : null) } : null),
      ...away.props,
      ...(sx ? { id: rowIds.get(entry), hidden: hiddenBy(entry) || undefined } : null),
      onClick: (e: ReactMouseEvent) => choose(entry, e),
      onFocus: (e) => revealRow(e.currentTarget, true),
      onBlur: (e) => revealRow(e.currentTarget, false),
      children: <RowContent entry={entry} ticked={!multiple && (asOption || slotted)} box={multiple} sign={away.sign} />,
    };
    if (entry.actions || entry.onArchive) {
      // Keyed by the row, so the parts of a row that goes go with it, and the focus with them.
      return <PartsRow key={keyOf(entry)} entry={entry} props={props} away={away} draw={row} refocus={refocus} />;
    }
    if (row) return <Fragment key={key}>{row(entry, props)}</Fragment>;
    return <Row key={key} entry={entry} props={props} />;
  }

  const body = sections?.length
    ? sections.map((section, si) => {
      // A group with nothing left in it goes, and so does its heading.
      const gone = filtering && !(section.items || []).some((it) => isRow(it) && !hiddenBy(it));
      return (
        <div
          key={section.label ?? `s${si}`}
          className="ui-dropdown__section"
          role="group"
          aria-label={section.label || undefined}
          hidden={gone || undefined}
        >
          {section.label && <div className="ui-dropdown__group" role="presentation">{section.label}</div>}
          {(section.items || []).map((entry, i) => renderRow(entry, `s${si}-${i}`))}
        </div>
      );
    })
    : (items || []).map((entry, i) => renderRow(entry, `i${i}`));

  // The cap property and not `maxHeight`: an inline height would outrank the
  // sheet's min() and put the panel back past the viewport edge. #489
  const cap = scroll && scroll !== true
    ? { '--ui-dropdown-cap': typeof scroll === 'number' ? `${scroll}px` : scroll } as CSSProperties
    : undefined;
  // The no-match state. A function replacer, so a `$&` typed into the field is text
  // rather than a replacement pattern.
  const none = sx && filtering && !visible.length ? (
    <>
      <span className="ui-dropdown__none-title">{sx.empty.replace('{q}', () => query.trim())}</span>
      <span className="ui-dropdown__none-hint">{sx.hint}</span>
    </>
  ) : null;

  const dialogAttrs = dialogAttributes(dialog, listId, open);
  const panelRole = dialogAttrs.role ?? (sx ? 'dialog' : listRole);
  return (
    <div className={cx('ui-dropdown', size === 'sm' && 'ui-dropdown--sm', size === 'md' && 'ui-dropdown--md', size === 'lg' && 'ui-dropdown--lg', open && 'open')} id={fieldName ? undefined : id} ref={root} onKeyDown={handleKeyDown}>
      <button
        type="button"
        className={cx('ui-dropdown__trigger', ghost && 'ui-dropdown__trigger--ghost', triggerClass)}
        data-dropdown-trigger=""
        disabled={disabled || undefined}
        aria-haspopup={panelRole}
        aria-controls={dialogAttrs.id}
        aria-expanded={open}
        id={fieldName?.id ?? byContent}
        // The trigger shows only the value. Inside a Field its name is the label and then
        // the value; outside a Field it is its own name and then the value, for a select and
        // a menu alike. #899 why: docs/components/actions.md#dropdown
        aria-label={triggerName(fieldName, triggerContent, checked?.heard ?? shown, placeholder, ariaLabel, name)}
        title={title}
        aria-describedby={describedBy}
        aria-invalid={invalid}
        ref={trigger}
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
      >
        <DropdownTriggerContent content={triggerContent} marked={marked} chosen={chosen} checked={checked?.labels} text={shown ?? placeholder} />
        {chevron && <span className="ui-dropdown__chevron" aria-hidden="true" />}
        {inForm && isSelect && <FitRows rows={rows} marked={marked} placeholder={placeholder} />}
      </button>
      <div
        className={cx('ui-dropdown__panel', align === 'end' && 'is-end', up && 'is-up',
          Boolean(scroll) && !sx && 'is-scroll', Boolean(sx) && 'ui-dropdown__panel--search',
          dialogAttrs.className, panelClass)}
        data-dropdown-panel=""
        role={panelRole}
        tabIndex={dialogAttrs.tabIndex ?? listTabIndex}
        aria-label={dialogAttrs.label ?? (sx ? name : ariaLabel)}
        aria-labelledby={panelRole === 'dialog' || ariaLabel ? undefined : fieldName?.labelId ?? byContent}
        id={dialogAttrs.id}
        inert={dialogAttrs.closed}
        aria-hidden={dialogAttrs.closed}
        style={sx ? undefined : cap}
        ref={panel}
        onClick={(e) => e.stopPropagation()}
        onMouseMove={onMouseMove}
      >
        {head && <PanelHead head={head} role={itemRole} onAction={(a) => {
          if (a.closeOnClick) { setOpen(false); trigger.current?.focus(); }
          else refocus();
          a.onClick();
        }} />}
        {header}
        {dialog ? <div className="ui-dropdown__dialog-body">{dialog.content}</div> : error ? <PanelError error={error} id={`${uid}-error`} role={itemRole}
          onRetry={() => { refocus(); error.onRetry(); }} />
          : sx ? (
          <>
            {/* The field is a combobox that owns the list; the rows stay options, and
                the one Enter would pick is named by aria-activedescendant, so focus
                never leaves the field while the reader types. */}
            <div className="ui-dropdown__search">
              <Glyph name="search" className="ui-dropdown__search-ic" hidden />
              <input
                className="ui-dropdown__search-input"
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded
                aria-controls={listId}
                aria-label={sx.label || `Search ${name}`}
                aria-activedescendant={open && active ? rowIds.get(active) : undefined}
                placeholder={sx.placeholder}
                autoComplete="off"
                spellCheck={false}
                data-dd-search=""
                value={query}
                ref={field}
                onChange={(e) => { setQuery(e.target.value); setActiveKey(null); }}
              />
            </div>
            <div className="ui-dropdown__list" role="listbox" id={listId} aria-label={name} aria-multiselectable={multiple || undefined} style={cap}>
              {body}
            </div>
            <div
              className="ui-dropdown__none"
              role="status"
              data-dd-none=""
              data-dd-empty={sx.empty}
              data-dd-hint={sx.hint}
            >
              {none}
            </div>
          </>
        ) : body}
        {footer}
      </div>
    </div>
  );
}

function useSearchWidth(panel: RefObject<HTMLDivElement | null>, open: boolean, search: boolean,
  items: DropdownProps['items'], sections: DropdownProps['sections'], row: DropdownProps['row']) {
  useIsoLayoutEffect(() => {
    const el = panel.current;
    if (!open || !el) return;
    const measure = () => {
      el.style.removeProperty('--ui-dropdown-option-width');
      if (!search) return;
      const hidden = el.querySelectorAll<HTMLElement>('.ui-dropdown__list [hidden]');
      hidden.forEach(option => { option.hidden = false; });
      el.style.maxInlineSize = 'var(--panel-md)';
      const width = Math.ceil(el.getBoundingClientRect().width);
      el.style.removeProperty('max-inline-size');
      hidden.forEach(option => { option.hidden = true; });
      if (width) el.style.setProperty('--ui-dropdown-option-width', `${width}px`);
    };
    measure();
    const fonts = el.ownerDocument.fonts;
    fonts?.addEventListener?.('loadingdone', measure);
    return () => fonts?.removeEventListener?.('loadingdone', measure);
  }, [panel, open, search, items, sections, row]);
}

function tabSearchHead(event: ReactKeyboardEvent, panel: HTMLElement | null, field: HTMLInputElement | null) {
  if (!field) return false;
  const actions = itemsIn(panel).filter(item => item.closest('.ui-dropdown__head'));
  const target = event.target as HTMLElement;
  const current = actions.indexOf(target);
  let next: HTMLElement | undefined;
  if (target === field && event.shiftKey) next = actions[actions.length - 1];
  if (current >= 0) {
    next = event.shiftKey ? actions[current - 1] : actions[current + 1] ?? field;
  }
  if (!next) return false;
  event.preventDefault();
  next.focus();
  return true;
}

function dialogAttributes(dialog: DropdownProps['dialog'], id: string, open: boolean) {
  if (!dialog) return {};
  return {
    id, role: 'dialog' as const, label: dialog.label, tabIndex: -1, closed: !open || undefined,
    className: cx('ui-dropdown__panel--dialog', dialog.wide && 'ui-dropdown__panel--wide'),
  };
}

function dialogKeys(event: ReactKeyboardEvent, panel: HTMLElement | null, dismiss: () => void) {
  if (!panel || composing(event)) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    dismiss();
    return;
  }
  if (event.key !== 'Tab') return;
  const stops = tabbablesIn(panel);
  const first = stops[0] ?? panel;
  const last = stops[stops.length - 1] ?? panel;
  if (!panel.contains(event.target as Node) || event.target === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function nextRowIndex(index: number, count: number, forward: boolean) {
  if (forward) return (index + 1) % count;
  return index <= 0 ? count - 1 : index - 1;
}

/** Drop what a caller left empty, so it does not shadow a default — the `||` the
 *  factory writes on each of these fields, said once. */
function strip(o: DropdownSearch): DropdownSearch {
  return Object.fromEntries(
    Object.entries(o).filter(([, v]) => v != null && v !== ''),
  ) as DropdownSearch;
}
