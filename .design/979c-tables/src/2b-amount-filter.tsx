import { icon } from '@apliteni/apliteni-ui';
import { TextField } from '../../../react/src';
import { ACCOUNT, AmountFields, Bar, CATEGORY, ListChip, Panel, amountText, reversed, useFilters, type Values } from './bar';
import { Ledger, Shell, mount, type Rule } from './shared';

const START: Record<string, Values> = { set: { from: '100', to: '500' }, error: { from: '500', to: '100' } };
const digits = (text: string) => text.replace(/[^\d.]/g, '');

function Screen({ state, kind }: { state: string; kind: 'panel' | 'inline' | 'presets' }) {
  const { values, set, setValues, shown, search, filled } = useFilters(START[state]);
  const clear = () => setValues(previous => ({ ...previous, from: '', to: '' }));
  const open = state === 'open' || state === 'error';
  const lists = <><ListChip filter={CATEGORY} value={values.category} onChange={value => set('category', value)} />
    <ListChip filter={ACCOUNT} value={values.account} onChange={value => set('account', value)} /></>;
  const amount = kind === 'inline'
    ? <div className="proto-range" role="group" aria-label="Amount">
      <TextField aria-label="Amount from" size="sm" inputMode="decimal" before="From EUR" value={values.from ?? ''} onChange={event => set('from', digits(event.currentTarget.value))} />
      <TextField aria-label="Amount to" size="sm" inputMode="decimal" before="To EUR" value={values.to ?? ''} onChange={event => set('to', digits(event.currentTarget.value))}
        aria-invalid={reversed(values) || undefined} />
    </div>
    : <Panel id="amount" label="Amount" title="Amount" text={reversed(values) ? '' : amountText(values)} chipMax="176px" open={open} onClear={values.from || values.to ? clear : undefined}>
      {kind === 'presets' && <div className="proto-presets" role="group" aria-label="Usual ranges">
        {PRESETS.map(([label, from, to]) => {
          const chosen = (values.from ?? '') === from && (values.to ?? '') === to;
          return <button key={label} type="button" className={`ui-dropdown__item${chosen ? ' is-selected' : ''}`} role="menuitemradio" aria-checked={chosen}
            onClick={() => setValues(previous => ({ ...previous, from, to }))}>
            <span className="ui-dropdown__main"><span className="ui-dropdown__label">{label}</span></span>
            <span className="ui-dropdown__tick" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon('check') }} />
          </button>;
        })}
      </div>}
      <AmountFields values={values} set={set} />
    </Panel>;
  return <Shell><div className="ui-toolbar">{search}<Bar filled={filled} onClear={() => setValues({})}>{lists}{amount}</Bar></div><Ledger rows={shown} /></Shell>;
}

const PRESETS: [string, string, string][] = [['Any amount', '', ''], ['Up to EUR 100', '', '100'], ['EUR 100 to 500', '100', '500'], ['From EUR 500', '500', '']];

const SHARED: Rule[] = [
  ['Bar', 'Give a long table its filter bar: Put a bar with a search field and column filters directly above a table that can hold more than 10 rows.', 'Dense tables'],
  ['Control size', 'Size the bar to the rows: Use small controls above a dense table, and full-size controls in a form.', 'Dense tables'],
  ['Table', 'Keep updates stable: Keep the table stable while results update.', 'Dense tables'],
  ['Currency', 'TextField takes before and after: a short text inside the field, such as before="EUR".', 'Components, Forms, Fields'],
];
const CHIP: Rule[] = [
  ['Chip text', 'A chip shows only the chosen value, or the filter name without a value.', 'Components, Bars, Filter bar'],
  ['Chip width', 'Cap long filter chips: Cap each filter chip so that long values do not wrap the bar.', 'Dense tables'],
  ['Panel', 'Open a panel at its control: A panel opens next to the control that opened it.', 'Component choice'],
  ['Panel width', 'A menu of your own in the bar that needs more than 240px is 320px wide where the row has the room, and the width of the row where it does not.', 'Components, Bars, Filter bar'],
  ['Clear', 'Put panel actions in the head: Put the panel title and its one or two actions in head. A chip has no remove mark (×).', 'Dropdown; Components, Bars, Filter bar'],
];
const PROPOSAL = 'Proposed design-system change: the kit\'s FilterBar has no chip that opens a panel of fields. This chip follows the kit\'s DatePicker: a dropdown trigger that opens a dialog. A build needs a new filter kind in FilterBar, for example a range filter with From and To.';
const STATES: [string, string][] = [['rest', 'Rest'], ['open', 'Open'], ['focus', 'Focus'], ['set', 'Set'], ['error', 'Error']];
const TRIGGER = '[data-panel="amount"] [data-dropdown-trigger]';

mount('2b Amount fields in the filter bar', [
  { id: 'a', name: 'Chip with panel', states: STATES, focus: TRIGGER, view: '', conflict: PROPOSAL, render: state => <Screen state={state} kind="panel" />, rules: [...CHIP, ...SHARED] },
  { id: 'b', name: 'Fields in the bar', states: STATES.filter(([id]) => id !== 'open'), focus: '.proto-range input', view: '', render: state => <Screen state={state} kind="inline" />,
    conflict: 'The kit says: "Cap each filter chip so that long values do not wrap the bar." (Dense tables, Cap long filter chips). Two fields that always show take the room of three chips, and the bar wraps at 820 and at 390.',
    rules: SHARED },
  { id: 'c', name: 'Presets and fields', states: STATES, focus: TRIGGER, view: '', conflict: PROPOSAL, render: state => <Screen state={state} kind="presets" />,
    rules: [['Presets', 'The menu marks the chip\'s value as every dropdown does, with a check in the selected ink and no fill.', 'Components, Bars, Filter bar'], ...CHIP, ...SHARED] },
]);
