import { useId, useState } from 'react';
import { CheckList, Checkbox, FilterBar, SearchField, TextField, type FilterKind } from '../../react/src';

const directions = [
  { value: 'any', label: 'Any', summary: '' },
  { value: 'in', label: 'In', summary: 'Money in' },
  { value: 'out', label: 'Out', summary: 'Money out' },
] as const;
const dates = ['1 to 15 November', '16 to 30 November'];
const attachments = ['With an attachment', 'With no attachment'];
const bounds = [
  { key: 'exact', label: 'Specific amount' }, { key: 'min', label: 'At least' }, { key: 'max', label: 'No more than' },
] as const;
type Direction = typeof directions[number]['value'];
type Amount = { direction: Direction; exact: string; min: string; max: string };
type Facet = 'method' | 'category' | 'account' | 'status';
export type TransactionFiltersState = {
  date: string; attachment: string; amount: Amount;
} & Record<Facet, string[]>;

export const noFilters: TransactionFiltersState = {
  amount: { direction: 'any', exact: '', min: '', max: '' },
  date: '', attachment: '', method: [], category: [], account: [], status: [],
};

export type Transaction = {
  name: string; payee: string; amount: number; day: number;
  method: string; category?: string; account: string; status?: string; file?: string;
};

const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
const formatBound = (amount: string) => euros.format(Number(amount));
const limit = (amount: string) => amount && Number.isFinite(Number(amount)) ? Number(amount) : undefined;
const reversed = (amount: Amount) => !!amount.min && !!amount.max && Number(amount.min) > Number(amount.max);

function rangeText(amount: Amount) {
  if (limit(amount.exact) != null) return `Exactly ${formatBound(amount.exact)}`;
  if (limit(amount.min) != null && limit(amount.max) != null && !reversed(amount)) {
    return `${formatBound(amount.min)} to ${formatBound(amount.max)}`;
  }
  if (limit(amount.min) != null) return `${formatBound(amount.min)} or more`;
  return limit(amount.max) != null ? `Up to ${formatBound(amount.max)}` : '';
}

function amountText(amount: Amount) {
  return [directions.find(option => option.value === amount.direction)?.summary, rangeText(amount)].filter(Boolean).join(', ');
}

function matchesAmount(value: number, amount: Amount) {
  if (amount.direction === 'in' && value <= 0 || amount.direction === 'out' && value >= 0) return false;
  const magnitude = Math.abs(value);
  const exact = limit(amount.exact);
  if (exact != null) return magnitude === exact;
  return magnitude >= (limit(amount.min) ?? 0)
    && (reversed(amount) || magnitude <= (limit(amount.max) ?? Infinity));
}

const facetValue = (row: Transaction, key: Facet) => row[key] ?? (key === 'status' ? 'Completed' : 'None');
const facets = [
  { key: 'method', label: 'Method', icon: 'card' },
  { key: 'category', label: 'Category', icon: 'folder' },
  { key: 'account', label: 'Account', icon: 'bank' },
  { key: 'status', label: 'Status', icon: 'circleCheck' },
] as const;

export function filterTransactions<T extends Transaction>(rows: T[], filters: TransactionFiltersState, query: string) {
  const term = query.trim().toLowerCase();
  return rows.filter(row => row.payee.toLowerCase().includes(term) && matchesAmount(row.amount, filters.amount)
    && (!filters.date || (filters.date === dates[0]) === (row.day <= 15))
    && (!filters.attachment || (filters.attachment === attachments[0]) === !!row.file)
    && facets.every(({ key }) => !filters[key].length || filters[key].includes(facetValue(row, key))));
}

function Choice({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return <CheckList legend={label}>
    {['', ...options].map(option => <Checkbox key={option} name={id} type="radio" checked={option === value}
      label={option || 'Any'} onChange={() => onChange(option)} />)}
  </CheckList>;
}

function AmountFields({ value, onChange }: { value: Amount; onChange: (value: Amount) => void }) {
  const name = useId();
  return <div className="ui-stack">
    <CheckList legend="Direction">
      {directions.map(option => <Checkbox key={option.value} name={name} type="radio" checked={value.direction === option.value}
        label={option.label} onChange={() => onChange({ ...value, direction: option.value })} />)}
    </CheckList>
    {bounds.map(({ key, label }) => <TextField key={key} label={label} size="sm" inputMode="decimal" maxLength={14}
      before="€" value={value[key]} disabled={key !== 'exact' && limit(value.exact) != null}
      error={key === 'max' && limit(value.exact) == null && reversed(value) ? `Enter ${formatBound(value.min)} or more` : undefined}
      onChange={event => {
        const text = event.currentTarget.value.replace(',', '.');
        if (/^\d*(\.\d{0,2})?$/.test(text)) onChange({ ...value, [key]: text });
      }} />)}
  </div>;
}

function FacetOptions({ label, options, values, onChange }: {
  label: string; options: string[]; values: string[]; onChange: (values: string[]) => void;
}) {
  const [query, search] = useState('');
  const shown = options.filter(option => option.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="ui-stack">
    {options.length >= 10 && <SearchField size="sm" ariaLabel={`Search ${label.toLowerCase()}`} value={query} onChange={event => search(event.currentTarget.value)} />}
    <CheckList legend={label}>
      {shown.map(option => <Checkbox key={option} label={option} checked={values.includes(option)}
        onChange={() => onChange(values.includes(option) ? values.filter(value => value !== option) : [...values, option])} />)}
    </CheckList>
    {shown.length === 0 && <p role="status">No filters match</p>}
  </div>;
}

const dayOptions = [{ label: 'Any date', value: '' }, ...dates.map(label => ({ label, value: label }))];

export function TransactionFilters({ rows, value, onChange }: {
  rows: Transaction[]; value: TransactionFiltersState; onChange: (value: TransactionFiltersState) => void;
}) {
  const apply = (change: Partial<TransactionFiltersState>) => onChange({ ...value, ...change });
  const amount = <AmountFields value={value.amount} onChange={amount => apply({ amount })} />;
  const summary = amountText(value.amount);
  const more: FilterKind[] = [
    { id: 'date', label: 'Date', icon: 'calendar', count: Number(!!value.date),
      panel: <Choice label="Date" options={dates} value={value.date} onChange={date => apply({ date })} /> },
    { id: 'amount', label: 'Amount', icon: 'wallet', count: Number(!!summary), panel: amount },
    ...facets.map(({ key, label, icon }) => ({
      id: key, label, icon, count: value[key].length,
      panel: <FacetOptions label={label} options={[...new Set(rows.map(row => facetValue(row, key)))].sort()}
        values={value[key]} onChange={next => apply({ [key]: next })} />,
    })),
    { id: 'attachment', label: 'Attachment', icon: 'doc', count: Number(!!value.attachment),
      panel: <Choice label="Attachment" options={attachments} value={value.attachment} onChange={attachment => apply({ attachment })} /> },
  ];
  return <FilterBar size="sm" label="Transaction filters" more={more} onClear={() => onChange(noFilters)}
    onChange={(_, date) => apply({ date: date ?? '' })}
    filters={[
      { id: 'date', label: 'Date', items: dayOptions, value: value.date },
      { id: 'amount', label: 'Amount', panel: amount, value: summary, maxWidth: 240,
        summaries: ['Money out, €100 to €1,000'] },
    ]} />;
}
