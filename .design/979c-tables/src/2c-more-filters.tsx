import { useState } from 'react';
import { Badge, Dropdown, FilterBar, Icon, SelectField } from '../../../react/src';
import { ACCOUNT, AmountFields, Bar, CATEGORY, DATE, ListChip, PAYEE, Panel, TYPE, amountText, reversed, useFilters, type ListFilter, type Values } from './bar';
import { Ledger, Shell, mount, type Rule } from './shared';

const MORE: ListFilter[] = [DATE, TYPE, PAYEE];
const NAMES = [...MORE.map(filter => ({ label: filter.label, value: filter.id })), { label: 'Amount', value: 'amount' }];

/** A: the menu lists the names of the filters. A pick adds the chip and opens it. */
function Names({ state }: { state: string }) {
  const { values, set, setValues, shown, search, filled } = useFilters();
  const [added, setAdded] = useState<string[]>(state === 'added' ? ['payee'] : []);
  const [fresh, setFresh] = useState(state === 'added' ? 'payee' : '');
  const left = NAMES.filter(name => !added.includes(String(name.value)));
  const clear = () => { setValues({}); setAdded([]); };
  return <Shell><div className="ui-toolbar">{search}<Bar filled={filled} onClear={clear}>
    <ListChip filter={CATEGORY} value={values.category} onChange={value => set('category', value)} />
    <ListChip filter={ACCOUNT} value={values.account} onChange={value => set('account', value)} />
    {added.map(id => (id === 'amount'
      ? <Panel key={id} id="amount" label="Amount" title="Amount" text={reversed(values) ? '' : amountText(values)} chipMax="176px" open={fresh === id}
        onClear={values.from || values.to ? () => setValues(previous => ({ ...previous, from: '', to: '' })) : undefined}><AmountFields values={values} set={set} /></Panel>
      : <ListChip key={id} filter={MORE.find(filter => filter.id === id)!} value={values[id]} onChange={value => set(id, value)} open={fresh === id} />))}
    {left.length > 0 && <div data-filter-add="">
      <Dropdown variant="menu" items={left} ariaLabel="Add a filter" triggerContent={<><Icon name="plus" />Filter</>} defaultOpen={state === 'open'}
        onSelect={value => { setAdded(previous => [...previous, String(value)]); setFresh(String(value)); }} />
    </div>}
  </Bar></div><Ledger rows={shown} /></Shell>;
}

const RANGES: Record<string, Values> = { 'Up to EUR 100': { to: '100' }, 'EUR 100 to 500': { from: '100', to: '500' }, 'From EUR 500': { from: '500' } };
const AMOUNT: ListFilter = { id: 'amount', label: 'Amount', items: [{ label: 'Any amount', value: '' }, ...Object.keys(RANGES).map(label => ({ label, value: label }))] };
const without = (filter: ListFilter) => ({ ...filter, items: filter.items.slice(1) });

/** B: the kit's FilterBar as it is. The menu holds one section of values for each filter. */
function Sections({ state }: { state: string }) {
  const [chosen, setChosen] = useState<Values>(state === 'added' ? { payee: 'Kestrel Print Co.' } : {});
  const { amount = '', ...rest } = chosen;
  const { search } = useFilters();
  const all = [CATEGORY, ACCOUNT, DATE, TYPE, PAYEE, AMOUNT];
  const held = all.filter(filter => filter.id === 'category' || filter.id === 'account' || filter.id in chosen);
  return <Shell><div className="ui-toolbar">{search}
    <FilterBar label="Filters" size="sm" filters={held.map(filter => ({ ...filter, value: chosen[filter.id] ?? '' }))} add={[DATE, TYPE, PAYEE, AMOUNT].map(without)}
      onAdd={(id, value) => setChosen(previous => ({ ...previous, [id]: value ?? '' }))}
      onChange={(id, value) => setChosen(previous => ({ ...previous, [id]: value ?? '' }))} onClear={() => setChosen({})} />
  </div><Filtered values={{ ...rest, ...RANGES[amount] }} /></Shell>;
}
function Filtered({ values }: { values: Values }) {
  const { shown } = useFilters(values);
  return <Ledger rows={shown} />;
}

/** C: one Filters control before the chips. Its panel holds a field for each more filter. */
function OnePanel({ state }: { state: string }) {
  const { values, set, setValues, shown, search, filled } = useFilters(state === 'added' ? { payee: 'Kestrel Print Co.', type: 'Money out' } : {});
  const ids = ['date', 'type', 'payee'];
  const count = ids.filter(id => values[id]).length + (amountText(values) && !reversed(values) ? 1 : 0);
  const clear = () => setValues(previous => ({ category: previous.category ?? '', account: previous.account ?? '' }));
  return <Shell><div className="ui-toolbar">{search}
    <Panel as="button" id="filters" label="Filters" title="More filters" wide open={state === 'open'} onClear={count ? clear : undefined}
      trigger={<><Icon name="filter" /><span className="ui-dropdown__value">Filters</span>{count > 0 && <Badge>{count}</Badge>}</>}>
      <div className="proto-fields">
        {MORE.map(filter => <SelectField key={filter.id} label={filter.label} size="sm" value={values[filter.id] ?? ''} onChange={event => set(filter.id, event.currentTarget.value)}>
          {filter.items.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</SelectField>)}
      </div>
      <AmountFields values={values} set={set} labels={['Amount from', 'Amount to']} />
    </Panel>
    <Bar filled={filled} onClear={() => setValues({})}>
      <ListChip filter={CATEGORY} value={values.category} onChange={value => set('category', value)} />
      <ListChip filter={ACCOUNT} value={values.account} onChange={value => set('account', value)} />
    </Bar>
  </div><Ledger rows={shown} /></Shell>;
}

const STATES: [string, string][] = [['rest', 'Rest'], ['open', 'Open'], ['focus', 'Focus'], ['added', 'Filter added']];
const SHARED: Rule[] = [
  ['Bar', 'Give a long table its filter bar: Put a bar with a search field and column filters directly above a table that can hold more than 10 rows.', 'Dense tables'],
  ['Control size', 'Size the bar to the rows: Use small controls above a dense table, and full-size controls in a form.', 'Dense tables'],
  ['Menu place', 'Open a panel at its control: A panel opens next to the control that opened it.', 'Component choice'],
  ['Chip text', 'A chip shows only the chosen value, or the filter name without a value.', 'Components, Bars, Filter bar'],
  ['Clear', 'A chip has no remove mark (×). Clear all clears every filter, and shows only when there is a value to clear.', 'Components, Bars, Filter bar'],
];
const ADD = '[data-filter-add] [data-dropdown-trigger]';

mount('2c List of more filters', [
  { id: 'a', name: 'Names, then the chip', states: STATES, focus: ADD, view: '', render: state => <Names state={state} />,
    conflict: 'The kit says: "add and onAdd add a Filter control after the chips. Its menu holds one section for each filter that the bar does not show, with a search field from ten values." (Components, Bars, Filter bar). This menu holds the filter names only, and a pick opens the new chip. It needs a change of that kit text before a build.',
    rules: [['Add control', 'Keep the words: Give every button words, and add a glyph only to help them.', 'Button labels'],
      ['Search in a chip', 'Add dropdown search: Give a dropdown a search field at ten options, or whenever its options come from data.', 'Component choice'], ...SHARED] },
  { id: 'b', name: 'Kit menu of values', states: STATES, focus: ADD, press: ADD, view: '', render: state => <Sections state={state} />,
    rules: [['Add control', 'add and onAdd add a Filter control after the chips. Its menu holds one section for each filter that the bar does not show, with a search field from ten values.', 'Components, Bars, Filter bar'],
      ['Sections', 'Set group labels apart: Show a group label in bold muted ink at the size of its options, and do not indent the options.', 'Dropdown'], ...SHARED] },
  { id: 'c', name: 'One panel', states: STATES, focus: '[data-panel="filters"] [data-dropdown-trigger]', view: '', render: state => <OnePanel state={state} />,
    conflict: 'Proposed design-system change: the kit has no control that opens a panel of filter fields. This control follows the kit\'s DatePicker: a dropdown trigger that opens a dialog. The count after the word Filters is a kit Badge. A build needs a new part, or a new slot in FilterBar.',
    rules: [['Panel head', 'Put panel actions in the head: Put the panel title and its one or two actions in head.', 'Dropdown'],
      ['Fields', 'Give a form one control size: Give a form\'s fields, selects and buttons one large step.', 'Component choice'], ...SHARED] },
]);
