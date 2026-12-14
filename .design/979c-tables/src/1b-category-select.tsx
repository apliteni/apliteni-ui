import { useState, type ReactNode } from 'react';
import { Dropdown, ProposedValue } from '../../../react/src';
import { Amount, CATEGORIES, Ledger, Shell, TXS, mount, useBar, type Rule, type Tx } from './shared';

const ITEMS = CATEGORIES.map(label => ({ label, value: label }));
/** The widest state of the cell, so a pick never moves the columns. */
const WIDTH = '232px';

type Cell = (row: Tx, set: (value: string) => void, drop: () => void) => ReactNode;

function Screen({ cell, open }: { cell: Cell; open?: string }) {
  const [rows, setRows] = useState(TXS);
  const { bar, shown } = useBar(rows);
  const change = (name: string, patch: Partial<Tx>) => setRows(all => all.map(row => (row.name === name ? { ...row, ...patch } : row)));
  const columns = [
    { key: 'payee', label: 'Payee', cell: 'title' as const },
    { key: 'date', label: 'Date' },
    { key: 'category', label: 'Category', width: WIDTH, render: (row: Tx) => <span data-cell={row.name} data-open={row.name === open ? '' : undefined}>
      {cell(row, value => change(row.name, { category: value }), () => change(row.name, { proposed: undefined }))}</span> },
    { key: 'account', label: 'Account' },
    { key: 'amount', label: 'Amount', num: true, render: (row: Tx) => <Amount value={row.amount} /> },
  ];
  return <Shell>{bar}<Ledger rows={shown} columns={columns} /></Shell>;
}

/** A: every cell is a ghost select with a search field. A proposal gets no place. */
const ghost: Cell = (row, set) => <Dropdown ghost size="sm" search ariaLabel={`Category for ${row.payee}`} placeholder="None"
  value={row.category || undefined} selectedValue={row.category} items={ITEMS} onSelect={value => set(String(value ?? ''))} />;

/** B: the kit's ProposedValue. A proposal shows in the cell with Apply and Dismiss. */
const proposed: Cell = (row, set, drop) => <ProposedValue ariaLabel={`Category for ${row.payee}`} items={ITEMS}
  value={row.category || undefined} proposed={row.proposed} onChange={value => set(String(value ?? ''))} onDismiss={drop} />;

/** C: a row with no category shows an outlined select. Its menu puts the proposal first. */
const outlined: Cell = (row, set) => <Dropdown ghost={Boolean(row.category)} size="sm" search ariaLabel={`Category for ${row.payee}`} placeholder="Choose category"
  value={row.category || undefined} selectedValue={row.category} onSelect={value => set(String(value ?? ''))}
  sections={row.proposed && !row.category
    ? [{ label: 'Suggested', items: ITEMS.filter(item => item.value === row.proposed) }, { label: 'All categories', items: ITEMS.filter(item => item.value !== row.proposed) }]
    : [{ items: ITEMS }]} />;

const STATES: [string, string][] = [['rest', 'Rest'], ['open', 'Open'], ['focus', 'Focus']];
const SHARED: Rule[] = [
  ['Column width', 'Keep updates stable: Keep the table stable while results update.', 'Dense tables'],
  ['Trigger text', 'Show only the value: Show only the chosen value or the placeholder in a dropdown trigger.', 'Dropdown'],
  ['Menu', 'Open a panel at its control: A panel opens next to the control that opened it.', 'Component choice'],
  ['Phone', 'Scroll instead of squeezing: Scroll columns instead of squeezing them.', 'Dense tables'],
];
const SEARCH: Rule = ['Search in the menu', 'Add dropdown search: Give a dropdown a search field at ten options, or whenever its options come from data.', 'Component choice'];
const TRIGGER = '[data-cell="t02"] [data-dropdown-trigger]';

mount('1b Category select in a cell', [
  { id: 'a', name: 'Ghost select', states: STATES, press: TRIGGER, focus: TRIGGER, view: '[data-cell="t02"]', render: () => <Screen cell={ghost} />,
    rules: [['Cell control', 'A ghost select shows the label of the chosen option.', 'Components, Actions, Dropdown'], SEARCH, ...SHARED] },
  { id: 'b', name: 'Proposed value', states: STATES, press: '[data-cell="t07"] [data-dropdown-trigger]', focus: '[data-cell="t02"] .ui-btn', view: '[data-cell="t04"]', render: () => <Screen cell={proposed} />,
    conflict: 'The kit says: "Give a dropdown a search field at ten options, or whenever its options come from data, and size a form dropdown or native select to its longest option up to the field width." (Component choice, Add dropdown search). ProposedValue opens a menu with no search field, and this list has 12 categories. The variant shows the kit part as it is.',
    rules: [['Cell control', 'ProposedValue is a select with a value that the app proposes and the user decides on, such as a category that a rule found for a payment.', 'Components, Forms, Proposed value'], ...SHARED] },
  { id: 'c', name: 'Outlined when empty', states: STATES, press: TRIGGER, focus: TRIGGER, view: '[data-cell="t02"]', render: () => <Screen cell={outlined} />,
    rules: [['Cell control', 'A ghost select shows the label of the chosen option.', 'Components, Actions, Dropdown'],
      ['Suggested group', 'Set group labels apart: Show a group label in bold muted ink at the size of its options, and do not indent the options.', 'Dropdown'], SEARCH, ...SHARED] },
]);
