import { useState } from 'react';
import { FilterBar, SearchField } from '../../../react/src';
import { ACCOUNTS, CATEGORIES, type Tx } from './shared';

export type Values = Record<string, string>;
const any = (label: string, values: string[]) => [{ label, value: '' }, ...values.map(value => ({ label: value, value }))];
export const CHIPS = [
  { id: 'category', label: 'Category', items: any('Any category', CATEGORIES) },
  { id: 'account', label: 'Account', items: any('Any account', ACCOUNTS) },
];
export const matches = (row: Tx, query: string, values: Values) => row.payee.toLowerCase().includes(query.trim().toLowerCase())
  && (!values.category || row.category === values.category) && (!values.account || row.account === values.account);

export function useBar(rows: Tx[], start: Values = {}) {
  const [query, setQuery] = useState('');
  const [values, setValues] = useState<Values>(start);
  const shown = rows.filter(row => matches(row, query, values));
  const search = <SearchField ariaLabel="Search" placeholder="Search" size="sm" width="220px" value={query} onChange={event => setQuery(event.currentTarget.value)} />;
  const chips = <FilterBar label="Filters" size="sm" onClear={() => setValues({})} onChange={(id, value) => setValues(previous => ({ ...previous, [id]: value ?? '' }))}
    filters={CHIPS.map(chip => ({ ...chip, value: values[chip.id] ?? '' }))} />;
  return { shown, query, setQuery, values, setValues, search, chips, bar: <div className="ui-toolbar">{search}{chips}</div> };
}
