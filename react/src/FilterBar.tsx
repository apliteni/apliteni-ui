import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Dropdown, type DropdownEntry, type DropdownItem } from './Dropdown';
import { TriggerValue } from './dropdown-rows';
import { Button } from './primitives/Button';
import { Icon } from './primitives/Icon';
import { FilterKinds, type FilterKind } from './filter-kinds';
import { useIsoLayoutEffect } from './dialog';
import { filterChipText, filterChipName, filterChipUnset, filterChipItems, filterChipToggle, focusNextStop, dropdownValuesText } from '@apliteni/apliteni-ui';
type FilterBase = { id: string; label: string; disabled?: boolean; open?: boolean;
  /** The chip's widest width in CSS pixels, with its edge, padding and chevron. Default 128.
   *  A longer value ends with an ellipsis. Not a positive number: the default stays. */
  maxWidth?: number };
export type Filter = FilterBase & { items: DropdownEntry[]; panel?: never; /** empty or absent while nothing is chosen; the chip then shows `label` */ value?: string; multiple?: false };
export type MultipleFilter = FilterBase & { items: DropdownEntry[]; panel?: never; value?: string[]; multiple: true; onChangeValues: (values: string[]) => void };
/** A filter the bar can put on itself: the chip's name, and the values its menu offers. */
export type AddFilter = { id: string; label: string; items: DropdownEntry[] };
export type FilterBarProps = { filters: AnyFilter[]; more?: FilterKind[]; label?: string; clearLabel?: string; clearVariant?: 'ghost' | 'secondary' | 'link'; disabled?: boolean; busy?: boolean;
  add?: AddFilter[]; addLabel?: string;
  /** `sm` gives the chips, Filter and Clear all the small control height, 32px at every
   *  pointer, level with a small SearchField, Dropdown and Button; a coarse pointer gets
   *  the 44px tap layer. */
  size?: 'sm' | 'md' | 'lg';
  onClear: () => void; onChange: (id: string, value: string | undefined) => void;
  onAdd?: (id: string, value: string | undefined) => void;
  focusAfterAction?: boolean };
export type PanelFilter = FilterBase & { value?: string; panel: ReactNode; items?: never; multiple?: never; summaries?: string[] };
export type { FilterKind } from './filter-kinds';
type AnyFilter = Filter | MultipleFilter | PanelFilter;

// A menu of ten gets a field over it. why: guidelines/component-choice.md#add-dropdown-search
const SEARCH_AT = 10;
const isRow = (entry: DropdownEntry): entry is DropdownItem => entry !== '---' && !(entry as { separator?: boolean }).separator;
// Every line the chip can print: its own, the field's name, and the value each row would
// print after a pick. A row with an empty value puts the name back, so it adds no line. The
// chip takes the width of the longest. why: docs/components/bars.md#filter-bar
// A cap of the filter's own goes on its chip, where the sheet's fallback reads it.
// why: docs/components/bars.md#filter-bar
const chipCap = ({ maxWidth }: AnyFilter) => typeof maxWidth === 'number' && Number.isFinite(maxWidth) && maxWidth > 0
  ? { '--ui-filter-chip-max': `${maxWidth}px` } as CSSProperties : undefined;
const chipLines = (filter: AnyFilter) => {
  if ('summaries' in filter) return [filterChipText(filter), filter.label, ...(filter.summaries ?? [])];
  const values = (filter.items || []).filter(isRow).map(item => String(item.value ?? item.label)).filter(value => value !== '');
  const lines = filter.multiple ? values.map(value => dropdownValuesText([value, ...values.slice(1)])) : values;
  return [filterChipText(filter), filter.label, ...lines];
};

const reportPick = (filter: AnyFilter, value: string | number | undefined, item: DropdownItem, onChange: FilterBarProps['onChange']) => (filter.multiple
  ? filter.onChangeValues(filterChipToggle(filter, value ?? item.label))
  : onChange(filter.id, value == null ? undefined : String(value)));

function addSections(offer: AddFilter[]) {
  const source = new Map<DropdownEntry, string>();
  const sections = offer.map(entry => ({ label: entry.label, items: entry.items.map(item => {
    if (!isRow(item)) return item;
    const copy = { ...item };
    source.set(copy, entry.id);
    return copy;
  }) }));
  return { sections, source, options: sections.reduce((count, section) => count + section.items.filter(isRow).length, 0) };
}

export function FilterBar({ filters, more, label = 'Filters', clearLabel = 'Clear all', clearVariant = 'ghost', add, addLabel = 'Filter', size, disabled = false, busy = false, onClear, onChange, onAdd, focusAfterAction = false }: FilterBarProps) {
  const bar = useRef<HTMLFieldSetElement>(null);
  const focused = useRef<{ id: string | null; index: number } | null>(null);
  // The filter the add menu just asked for. Consumed by the first layout pass after the
  // pick, which is the pass a controlled consumer answers it in.
  const landing = useRef<string | null>(null);
  const [opened, setOpened] = useState<Record<string, { open: boolean; against: boolean | undefined }>>({});
  const [adding, setAdding] = useState(false);
  const blocked = disabled || busy;
  const chosen = filters.some(filter => !filterChipUnset(filter)) || !!more?.some(kind => kind.count);
  // Only the filters the bar is not already holding: a second chip under one id is the
  // one thing the bar cannot carry.
  const offer = (add || []).filter(entry => !filters.some(filter => filter.id === entry.id));
  const { source, sections, options } = addSections(offer);
  const offering = Boolean(onAdd && offer.length);
  useIsoLayoutEffect(() => {
    const stale = Object.keys(opened).filter(id => !filters.some(filter => filter.id === id && filter.open === opened[id].against));
    if (stale.length) setOpened(previous => Object.fromEntries(Object.entries(previous).filter(([id]) => !stale.includes(id))));
    const chips = Array.from(bar.current?.querySelectorAll<HTMLFieldSetElement>('[data-filter-id]') ?? []);
    const asked = landing.current;
    landing.current = null;
    if (asked !== null) {
      const chip = chips.find(c => c.dataset.filterId === asked && !c.disabled);
      const trigger = !blocked && chip?.querySelector<HTMLButtonElement>('[data-dropdown-trigger]');
      if (trigger) { focused.current = null; if (focusAfterAction) trigger.focus(); return; }
    }
    const prior = focused.current;
    if (!prior || (prior.id === null && chosen)) return;
    // A chip that stays keeps its own trigger, and so the focus.
    if (filters.some(f => f.id === prior.id)) return;
    const next = chips.slice(prior.index).find(chip => !chip.disabled)
      || chips.slice(0, prior.index).reverse().find(chip => !chip.disabled);
    const target = !blocked && next?.querySelector<HTMLButtonElement>('[data-dropdown-trigger]');
    focused.current = null;
    // No chip of its own left to hold it: the shared pair decides where the focus
    // goes — the add control while the row still draws one, then the bar itself
    // while it still holds chips, since emptied of both it draws no box and the
    // ring would sit on a 0-height line — and checks that it arrived.
    // why: docs/components/bars.md#filter-bar
    if (focusAfterAction) {
      if (target) target.focus();
      else if (!blocked && more?.length) bar.current?.querySelector<HTMLButtonElement>('[data-filter-more] button')?.focus();
      else focusNextStop(bar.current);
    }
  });
  return <div><fieldset ref={bar} className={`ui-filter-bar${size === 'sm' ? ' ui-filter-bar--sm' : ''}${size === 'lg' ? ' ui-filter-bar--lg' : ''}`} data-filter-bar="" disabled={blocked} aria-busy={busy || undefined} tabIndex={-1}
    onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) focused.current = null;
    }}>
    <legend className="ui-filter-bar__legend">{label}</legend>
    {filters.map((filter, index) => <fieldset key={filter.id} className="ui-filter-bar__chip" data-filter-id={filter.id} disabled={filter.disabled} style={chipCap(filter)}
      onFocus={() => { focused.current = { id: filter.id, index }; }}>
      <legend className="ui-filter-bar__legend">{filter.label}</legend>
      {/* The chip prints one line; the field's name reaches a reader through the
          trigger's name and the chip's own legend. why: docs/components/tables-and-figures.md#data-table */}
      {/* The chip's own value is marked in the items its menu gets, so the line
          the chip prints and the row the menu washes cannot disagree — the same
          shared call the vanilla factory makes. why: src/logic/filter-bar.js */}
      <Dropdown dialog={filter.panel != null ? { label: filter.label, content: filter.panel } : undefined} items={filterChipItems(filter)} variant={filter.multiple ? 'menu' : 'select'} multiple={filter.multiple} ariaLabel={filterChipName(filter)} title={filterChipName(filter)}
        triggerContent={<span className="ui-filter-bar__fit">
          {[...new Set(chipLines(filter))].map(line => <span key={line} aria-hidden="true">{line}</span>)}
          <TriggerValue checked={filter.multiple && !filterChipUnset(filter) ? filter.value : undefined} text={filterChipText(filter)} placeholder={filterChipUnset(filter)} />
        </span>}
        open={!blocked && !filter.disabled && (opened[filter.id] && opened[filter.id].against === filter.open ? opened[filter.id].open : !!filter.open)}
        onOpenChange={open => setOpened(previous => ({ ...previous, [filter.id]: { open, against: filter.open } }))}
        onSelect={(value, item) => { if (!blocked && !filter.disabled) reportPick(filter, value, item, onChange); }} />
      {/* A chip has no remove mark, so its chevron sits at its edge. A reader clears a value
          with the menu's first row, or every value with Clear all. why: docs/components/bars.md#filter-bar */}
    </fieldset>)}
    {/* Its onFocus clears the restore target, so nothing a controlled change does to the
        chips takes focus off this trigger. */}
    {offering && <div data-filter-add="" onFocus={() => { focused.current = null; }}>
      <Dropdown variant="menu" sections={sections} ariaLabel={addLabel} triggerContent={<><Icon name="plus" />{addLabel}</>}
        search={options >= SEARCH_AT && { label: `Search ${label.toLowerCase()}` }}
        open={adding && !blocked} onOpenChange={setAdding}
        onSelect={(value, item) => {
          const id = source.get(item);
          if (blocked || !id) return;
          landing.current = id;
          onAdd?.(id, value == null ? undefined : String(value));
        }} />
    </div>}
    {/* Shown only once there is something to clear, as a quiet text button. The
        vanilla factory carries the reasoning. why: docs/components/bars.md#filter-bar */}
    {!!more?.length && <FilterKinds kinds={more} size={size} disabled={blocked} onFocus={() => { focused.current = null; }} />}
    {chosen
      ? <span data-filter-clear="" onFocus={() => { focused.current = { id: null, index: 0 }; }}><Button size="sm" variant={clearVariant} onClick={() => { if (!blocked) onClear(); }}>{clearLabel}</Button></span>
      // With chips and nothing to clear, Clear all keeps its room and draws nothing.
      : (filters.length > 0 || !!more?.length) && <span data-filter-clear="" className="is-reserved" aria-hidden="true" inert><Button size="sm" variant={clearVariant} tabIndex={-1}>{clearLabel}</Button></span>}
  </fieldset></div>;
}
