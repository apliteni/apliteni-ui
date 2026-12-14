import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Button, Checkbox, CheckList, Dropdown, Icon, SearchField, TextField } from '../../../react/src';
import { TriggerValue } from '../../../react/src/dropdown-rows';
import { ACCOUNTS, CATEGORIES, FILED, METHODS, type Tx } from './shared';

export type State = { date: string; direction: string; exact: string; least: string; most: string; method: string[]; category: string[]; account: string[]; status: string[]; file: string };
export const NONE: State = { date: '', direction: '', exact: '', least: '', most: '', method: [], category: [], account: [], status: [], file: '' };
export const HALVES = ['1 to 15 November', '16 to 30 November'];
export const STATUSES = ['Completed', 'Failed', 'Blocked'];
export const FILES = ['With an attachment', 'With no attachment'];
const DIRECTIONS = [{ value: '', label: 'Any' }, { value: 'in', label: 'In', hint: 'Such as deposits and refunds' }, { value: 'out', label: 'Out', hint: 'Such as purchases and charges' }];
const WORDS: Record<string, string> = { in: 'Money in', out: 'Money out' };

export const reversed = ({ exact, least, most }: State) => Boolean(!exact && least && most && Number(most) < Number(least));
const inAmount = (row: Tx, state: State) => {
  const size = Math.abs(row.amount);
  if (state.direction && (state.direction === 'in') !== row.amount > 0) return false;
  if (state.exact) return size === Number(state.exact);
  return (!state.least || size >= Number(state.least)) && (!state.most || reversed(state) || size <= Number(state.most));
};
const has = (list: string[], value: string) => list.length === 0 || list.includes(value);
export const pass = (row: Tx, query: string, state: State) => row.payee.toLowerCase().includes(query.trim().toLowerCase()) && inAmount(row, state)
  && (!state.date || (state.date === HALVES[0]) === row.day <= 15) && has(state.method, row.method) && has(state.category, row.category)
  && has(state.account, row.account) && has(state.status, row.status ?? 'Completed') && (!state.file || (state.file === FILES[0]) === Boolean(row.file));

const figure = (text: string) => (Number.isFinite(Number(text)) ? Number(text).toLocaleString('en-GB') : text);
export const amountText = (state: State) => {
  const range = state.exact ? `€ ${figure(state.exact)}` : state.least && state.most && !reversed(state) ? `€ ${figure(state.least)} to ${figure(state.most)}`
    : state.least ? `€ ${figure(state.least)} or more` : state.most ? `Up to € ${figure(state.most)}` : '';
  return [WORDS[state.direction], range].filter(Boolean).join(', ');
};
export const amountSet = (state: State) => Boolean(state.direction || state.exact || state.least || state.most);
export const countOf = (state: State, id: string) => (id === 'amount' ? Number(amountSet(state)) : Array.isArray(state[id as 'method']) ? state[id as 'method'].length : Number(Boolean(state[id as 'date'])));

export function useFilters(start: Partial<State> = {}) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<State>({ ...NONE, ...start });
  const set = (change: Partial<State>) => setState(previous => ({ ...previous, ...change }));
  const shown = FILED.filter(row => pass(row, query, state));
  const search = <SearchField ariaLabel="Search" placeholder="Search" size="sm" width="220px" value={query} onChange={event => setQuery(event.currentTarget.value)} />;
  const filled = JSON.stringify(state) !== JSON.stringify(NONE);
  return { query, state, set, shown, search, filled, clear: () => setState(NONE) };
}
export type Filters = ReturnType<typeof useFilters>;

export function Bar({ children, filled, onClear }: { children: ReactNode; filled: boolean; onClear: () => void }) {
  return <div><fieldset className="ui-filter-bar ui-filter-bar--sm" data-filter-bar="">
    <legend className="ui-filter-bar__legend">Filters</legend>
    {children}
    <span data-filter-clear="" className={filled ? 'proto-clear' : 'proto-clear is-reserved'} aria-hidden={filled ? undefined : true} inert={!filled}>
      <Button size="sm" variant="ghost" onClick={onClear}>Clear all</Button></span>
  </fieldset></div>;
}

export function ListChip({ id, label, values, value, onChange }: { id: string; label: string; values: string[]; value: string; onChange: (value: string) => void }) {
  const items = [{ label: `Any ${label.toLowerCase()}`, value: '' }, ...values.map(text => ({ label: text, value: text }))];
  return <fieldset className="ui-filter-bar__chip" data-filter-id={id}>
    <legend className="ui-filter-bar__legend">{label}</legend>
    <Dropdown items={items} variant="select" ariaLabel={value ? `${label}: ${value}` : label} selectedValue={value}
      triggerContent={<span className="ui-filter-bar__fit">
        {[label, ...values].map(line => <span key={line} aria-hidden="true">{line}</span>)}
        <TriggerValue checked={undefined} text={value || label} placeholder={!value} /></span>}
      onSelect={next => onChange(String(next ?? ''))} />
  </fieldset>;
}

type PanelProps = { id: string; label: string; text?: string; title: string; open?: boolean; children: ReactNode;
  as?: 'chip' | 'button'; trigger?: ReactNode; wide?: boolean };

export function Panel({ id, label, text, title, open: start = false, children, as = 'chip', trigger, wide }: PanelProps) {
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
      const width = Math.min(parseFloat(getComputedStyle(frame).getPropertyValue(wide ? '--panel-lg' : '--panel-sm')), room.width);
      const shift = Math.max(0, frame.getBoundingClientRect().left + width - room.right);
      setFit({ inlineSize: `${width}px`, minInlineSize: 0, maxInlineSize: 'none', marginInlineStart: `${-shift}px` });
    };
    const outside = (event: PointerEvent) => { if (!frame.contains(event.target as Node)) setOpen(false); };
    place();
    if (byUser.current) frame.querySelector<HTMLElement>('.proto-panel__body :is(input, button):not(:disabled, [tabindex="-1"])')?.focus();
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
      <div className="proto-panel__body">{children}</div>
    </div>
  </div>;
  if (as === 'button') return control;
  return <fieldset className="ui-filter-bar__chip proto-chip-wide" data-filter-id={id}>
    <legend className="ui-filter-bar__legend">{label}</legend>{control}
  </fieldset>;
}

const digits = (text: string) => text.replace(/[^\d.]/g, '');

export function AmountFields({ state, set }: Pick<Filters, 'state' | 'set'>) {
  return <div className="proto-amount">
    <CheckList legend="Direction">
      {DIRECTIONS.map(option => <Checkbox key={option.value} type="radio" name="direction" label={option.label} hint={option.hint}
        checked={state.direction === option.value} onChange={() => set({ direction: option.value })} />)}
    </CheckList>
    <TextField label="Specific amount" size="sm" inputMode="decimal" before="€" value={state.exact} onChange={event => set({ exact: digits(event.currentTarget.value) })} />
    <TextField label="At least" size="sm" inputMode="decimal" before="€" disabled={Boolean(state.exact)} value={state.least} onChange={event => set({ least: digits(event.currentTarget.value) })} />
    <TextField label="No more than" size="sm" inputMode="decimal" before="€" disabled={Boolean(state.exact)} value={state.most} onChange={event => set({ most: digits(event.currentTarget.value) })}
      error={reversed(state) ? `Enter € ${state.least} or more` : undefined} />
  </div>;
}

export function AmountChip({ filters, open }: { filters: Filters; open?: boolean }) {
  return <Panel id="amount" label="Amount" title="Amount" text={amountText(filters.state)} open={open}>
    <AmountFields state={filters.state} set={filters.set} />
  </Panel>;
}

const KINDS = [
  { id: 'date', label: 'Date', icon: 'calendar' }, { id: 'amount', label: 'Amount', icon: 'wallet' }, { id: 'method', label: 'Method', icon: 'card' },
  { id: 'category', label: 'Category', icon: 'folder' }, { id: 'account', label: 'Account', icon: 'bank' }, { id: 'status', label: 'Status', icon: 'circleCheck' },
  { id: 'file', label: 'Attachment', icon: 'doc' },
];
const LISTS: Record<string, string[]> = { method: METHODS, category: CATEGORIES, account: ACCOUNTS, status: STATUSES };
const ONE: Record<string, string[]> = { date: HALVES, file: FILES };

function Options({ id, label, state, set }: { id: string; label: string } & Pick<Filters, 'state' | 'set'>) {
  const [query, setQuery] = useState('');
  if (id === 'amount') return <AmountFields state={state} set={set} />;
  if (ONE[id]) return <CheckList legend={<span className="ui-sr">{label}</span>}>
    {['', ...ONE[id]].map(value => <Checkbox key={value} type="radio" name={`kind-${id}`} label={value || `Any ${label.toLowerCase()}`}
      checked={state[id as 'date'] === value} onChange={() => set({ [id]: value })} />)}
  </CheckList>;
  const chosen = state[id as 'method'];
  const values = LISTS[id].filter(value => value.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    {LISTS[id].length >= 10 && <SearchField ariaLabel={`Search ${label.toLowerCase()}`} placeholder="Search" size="sm" value={query} onChange={event => setQuery(event.currentTarget.value)} />}
    <CheckList legend={<span className="ui-sr">{label}</span>}>
      {values.map(value => <Checkbox key={value} label={value} checked={chosen.includes(value)}
        onChange={() => set({ [id]: chosen.includes(value) ? chosen.filter(item => item !== value) : [...chosen, value] })} />)}
      {values.length === 0 && <p className="proto-kinds__none">No match for “{query}”</p>}
    </CheckList>
  </>;
}

export function Kinds({ state, set }: Pick<Filters, 'state' | 'set'>) {
  const [kind, setKind] = useState('file');
  const current = KINDS.find(item => item.id === kind)!;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = KINDS[(KINDS.indexOf(current) + step + KINDS.length) % KINDS.length];
    setKind(next.id);
    event.currentTarget.querySelector<HTMLElement>(`[data-kind="${next.id}"]`)?.focus();
  };
  return <div className="proto-kinds">
    <div role="tablist" aria-orientation="vertical" aria-label="Filter kinds" className="proto-kinds__list" onKeyDown={onKeyDown}>
      {KINDS.map(item => {
        const count = countOf(state, item.id);
        return <button key={item.id} type="button" role="tab" id={`kind-tab-${item.id}`} data-kind={item.id} aria-selected={item.id === kind} aria-controls="kind-panel"
          tabIndex={item.id === kind ? 0 : -1} className={`proto-kinds__tab${count ? " has-filter" : ""}`} onClick={() => setKind(item.id)}>
          <Icon name={item.icon} /><span className="proto-kinds__name">{item.label}</span>
          {count > 0 && <span className="proto-kinds__count"><span className="ui-sr">, </span>{count}<span className="ui-sr"> chosen</span></span>}
        </button>;
      })}
    </div>
    <div className="proto-kinds__pick">
      <select className="ui-select ui-select--sm" aria-label="Filter kind" value={kind} onChange={event => setKind(event.currentTarget.value)}>
        {KINDS.map(item => <option key={item.id} value={item.id}>{item.label}{countOf(state, item.id) ? ` (${countOf(state, item.id)} chosen)` : ""}</option>)}
      </select>
    </div>
    <div role="tabpanel" id="kind-panel" aria-labelledby={`kind-tab-${kind}`} className="proto-kinds__body">
      <Options key={kind} id={kind} label={current.label} state={state} set={set} />
    </div>
  </div>;
}
