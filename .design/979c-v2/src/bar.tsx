import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Button, Dropdown, SearchField, TextField } from '../../../react/src';
import { TriggerValue } from '../../../react/src/dropdown-rows';
import { ACCOUNTS, CATEGORIES, FILED, matches, type Tx } from './shared';

export type Values = Record<string, string>;
export type ListFilter = { id: string; label: string; items: { label: string; value: string }[] };

const any = (label: string, values: string[]) => [{ label, value: '' }, ...values.map(value => ({ label: value, value }))];
export const WEEKS = ['1 to 7 December', '8 to 14 December'];
export const TYPES = ['Money in', 'Money out'];
export const PAYEES = FILED.map(row => row.payee).sort();
export const CATEGORY: ListFilter = { id: 'category', label: 'Category', items: any('Any category', CATEGORIES) };
export const ACCOUNT: ListFilter = { id: 'account', label: 'Account', items: any('Any account', ACCOUNTS) };
export const DATE: ListFilter = { id: 'date', label: 'Date', items: any('Any date', WEEKS) };
export const TYPE: ListFilter = { id: 'type', label: 'Type', items: any('Any type', TYPES) };
export const PAYEE: ListFilter = { id: 'payee', label: 'Payee', items: any('Any payee', PAYEES) };

/** The amount filter reads the size of a payment, so EUR 100 finds a payment of +100 and of −100. */
const inRange = (row: Tx, { from, to }: Values) => (!from || Math.abs(row.amount) >= Number(from)) && (!to || Math.abs(row.amount) <= Number(to));
export const pass = (row: Tx, query: string, values: Values) => matches(row, query, values) && inRange(row, values)
  && (!values.type || (values.type === 'Money in') === row.amount > 0) && (!values.payee || row.payee === values.payee)
  && (!values.date || (values.date === WEEKS[0]) === parseInt(row.date, 10) <= 7);

export const amountText = ({ from, to }: Values) => (from && to ? `EUR ${from} to ${to}` : from ? `From EUR ${from}` : to ? `Up to EUR ${to}` : '');
export const reversed = ({ from, to }: Values) => Boolean(from && to && Number(to) < Number(from));

export function useFilters(start: Values = {}) {
  const [query, setQuery] = useState('');
  const [values, setValues] = useState<Values>(start);
  const set = (id: string, value: string) => setValues(previous => ({ ...previous, [id]: value }));
  const shown = FILED.filter(row => pass(row, query, reversed(values) ? { ...values, to: '' } : values));
  const search = <SearchField ariaLabel="Search transactions" placeholder="Search payees" size="sm" width="220px" value={query} onChange={event => setQuery(event.currentTarget.value)} />;
  return { query, values, setValues, set, shown, search, filled: Object.values(values).some(Boolean) };
}

/** The frame of the kit's FilterBar, composed from the kit's classes, so that a chip can open a panel of fields. */
export function Bar({ children, filled, onClear }: { children: ReactNode; filled: boolean; onClear: () => void }) {
  return <div><fieldset className="ui-filter-bar ui-filter-bar--sm" data-filter-bar="">
    <legend className="ui-filter-bar__legend">Filters</legend>
    {children}
    <span data-filter-clear="" className={filled ? undefined : 'is-reserved'} aria-hidden={filled ? undefined : true} inert={!filled}>
      <Button size="sm" variant="ghost" onClick={onClear}>Clear all</Button></span>
  </fieldset></div>;
}

/** A chip with the kit's Dropdown, as wide as its longest value. The first row of its menu clears the value. */
export function ListChip({ filter, value = '', onChange, open }: { filter: ListFilter; value?: string; onChange: (value: string) => void; open?: boolean }) {
  return <fieldset className="ui-filter-bar__chip" data-filter-id={filter.id}>
    <legend className="ui-filter-bar__legend">{filter.label}</legend>
    <Dropdown items={filter.items} ariaLabel={value ? `${filter.label}: ${value}` : filter.label} selectedValue={value || undefined}
      triggerContent={<span className="ui-filter-bar__fit">
        {[filter.label, ...filter.items.map(item => item.value).filter(Boolean)].map(line => <span key={line} aria-hidden="true">{line}</span>)}
        <TriggerValue checked={[]} text={value || filter.label} placeholder={!value} /></span>}
      search={filter.items.length > 10} defaultOpen={open} onSelect={next => onChange(String(next ?? ''))} />
  </fieldset>;
}

type PanelProps = { id: string; label: string; text?: string; title: string; open?: boolean; onClear?: () => void; children: ReactNode;
  /** `chip`: a filter chip. `button`: a control of its own in the toolbar, with its words in `trigger`. */
  as?: 'chip' | 'button'; trigger?: ReactNode; wide?: boolean; chipMax?: string };

/** A panel of fields at its control. It follows the kit's DatePicker: a dropdown trigger that opens a dialog,
 *  Escape closes it and returns the focus. It keeps the panel inside the toolbar row, as the kit's chip menus do. */
export function Panel({ id, label, text, title, open: start = false, onClear, children, as = 'chip', trigger, wide, chipMax }: PanelProps) {
  const [open, setOpen] = useState(start);
  const [fit, setFit] = useState<CSSProperties>();
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const byUser = useRef(false);
  useLayoutEffect(() => {
    const frame = box.current;
    const row = frame?.closest('.ui-toolbar');
    if (!open || !frame || !row) return undefined;
    const place = () => {
      const room = row.getBoundingClientRect();
      const width = Math.min(parseFloat(getComputedStyle(frame).getPropertyValue(wide ? '--panel-md' : '--panel-sm')), room.width);
      const shift = Math.max(0, frame.getBoundingClientRect().left + width - room.right);
      setFit({ inlineSize: `${width}px`, minInlineSize: 0, maxInlineSize: 'none', marginInlineStart: `${-shift}px` });
    };
    const outside = (event: PointerEvent) => { if (!frame.contains(event.target as Node)) setOpen(false); };
    place();
    if (byUser.current) frame.querySelector<HTMLElement>('.proto-panel__body input, .proto-panel__body button, .proto-panel__body select')?.focus();
    window.addEventListener('resize', place);
    document.addEventListener('pointerdown', outside);
    return () => { window.removeEventListener('resize', place); document.removeEventListener('pointerdown', outside); };
  }, [open, wide]);
  const control = <div ref={box} className={`ui-dropdown${as === 'button' ? ' ui-dropdown--sm' : ''}${open ? ' open' : ''}`} data-panel={id}
    onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); opener.current?.focus(); } }}
    onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}>
    <button ref={opener} type="button" className="ui-dropdown__trigger" data-dropdown-trigger="" aria-haspopup="dialog" aria-expanded={open}
      aria-label={as === 'chip' ? (text ? `${label}: ${text}` : label) : undefined} title={as === 'chip' ? text || label : undefined}
      onClick={() => { byUser.current = true; setOpen(!open); }}>
      {trigger ?? <span className={`ui-dropdown__value${text ? '' : ' is-placeholder'}`}>{text || label}</span>}
      <span className="ui-dropdown__chevron" aria-hidden="true" />
    </button>
    <div className="ui-dropdown__panel proto-panel" role="dialog" aria-label={title} inert={!open} style={open ? fit : undefined}>
      <div className="ui-dropdown__head" role="presentation">
        <b>{title}</b>
        {onClear && <div className="ui-dropdown__head-actions" role="presentation"><Button variant="ghost" size="sm" onClick={onClear}>Clear</Button></div>}
      </div>
      <div className="proto-panel__body">{children}</div>
    </div>
  </div>;
  if (as === 'button') return control;
  return <fieldset className="ui-filter-bar__chip" data-filter-id={id} style={chipMax ? { '--ui-filter-chip-max': chipMax } as CSSProperties : undefined}>
    <legend className="ui-filter-bar__legend">{label}</legend>{control}
  </fieldset>;
}

const digits = (text: string) => text.replace(/[^\d.]/g, '');

/** The two amount fields. An end amount below the start amount shows an error and does not filter. */
export function AmountFields({ values, set, labels = ['From', 'To'] }: { values: Values; set: (id: string, value: string) => void; labels?: [string, string] }) {
  return <div className="proto-fields">
    <TextField label={labels[0]} className="ui-input--sm" inputMode="decimal" before="EUR" value={values.from ?? ''} onChange={event => set('from', digits(event.currentTarget.value))} />
    <TextField label={labels[1]} className="ui-input--sm" inputMode="decimal" before="EUR" value={values.to ?? ''} onChange={event => set('to', digits(event.currentTarget.value))}
      error={reversed(values) ? `Enter EUR ${values.from} or more` : undefined} />
  </div>;
}
