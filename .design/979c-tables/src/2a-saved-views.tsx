import { useState } from 'react';
import { Button, Dropdown, Segmented } from '../../../react/src';
import { ACCOUNT, Bar, CATEGORY, ListChip, useFilters, type Values } from './bar';
import { Ledger, Shell, mount, type Rule } from './shared';

type View = { id: string; name: string; values: Values };
const VIEWS: View[] = [
  { id: 'all', name: 'All transactions', values: {} },
  { id: 'card', name: 'Card spending', values: { account: 'Card' } },
  { id: 'sales', name: 'Sales income', values: { category: 'Sales' } },
  { id: 'meals', name: 'Meals on card', values: { category: 'Meals', account: 'Card' } },
];
const same = (a: Values, b: Values) => ['category', 'account'].every(id => (a[id] ?? '') === (b[id] ?? ''));

/** The views and the filters of one screen. A changed view shows Save view. The first view cannot change, so its changes save as a new view. */
function useViews(state: string) {
  const [views, setViews] = useState(VIEWS);
  const [id, setId] = useState(state === 'changed' ? 'card' : 'all');
  const { values, set, setValues, shown, search, filled } = useFilters(state === 'changed' ? { account: 'Card', category: 'Travel' } : {});
  const view = views.find(entry => entry.id === id)!;
  const pick = (next: string) => { setId(next); setValues(views.find(entry => entry.id === next)!.values); };
  const saveNew = () => {
    const made = { id: `view-${views.length}`, name: Object.values(values).filter(Boolean).join(', '), values };
    setViews([...views, made]);
    setId(made.id);
  };
  const save = () => (id === 'all' ? saveNew() : setViews(views.map(entry => (entry.id === id ? { ...entry, values } : entry))));
  const changed = !same(values, view.values);
  const bar = <Bar filled={filled} onClear={() => setValues({})}>
    <ListChip filter={CATEGORY} value={values.category} onChange={value => set('category', value)} />
    <ListChip filter={ACCOUNT} value={values.account} onChange={value => set('account', value)} />
  </Bar>;
  const saveButton = changed && <Button size="sm" variant="secondary" data-save="" onClick={save}>{id === 'all' ? 'Save as new view' : 'Save view'}</Button>;
  return { views, view, id, pick, changed, saveNew, bar, search, shown, saveButton };
}

function Select({ state, at }: { state: string; at: 'bar' | 'title' }) {
  const { views, view, id, pick, changed, saveNew, bar, search, shown, saveButton } = useViews(state);
  const select = <Dropdown variant="select" ghost size="sm" ariaLabel="View" value={view.name} selectedValue={id} defaultOpen={state === 'open'}
    align={at === 'title' ? 'end' : 'start'} items={views.map(entry => ({ label: entry.name, value: entry.id }))}
    head={{ title: 'Saved views', actions: changed && id !== 'all' ? [{ label: 'Save as new', onClick: saveNew }] : undefined }}
    onSelect={value => pick(String(value))} />;
  return <Shell tools={at === 'title' ? select : undefined}>
    <div className="ui-toolbar">{at === 'bar' && select}{search}{bar}{saveButton}</div>
    <Ledger rows={shown} />
  </Shell>;
}

function Tiles({ state }: { state: string }) {
  const { views, id, pick, bar, search, shown, saveButton } = useViews(state);
  return <Shell>
    <div className="proto-views" data-views=""><Segmented label="View" size="sm" value={id} onChange={pick} options={views.map(entry => ({ label: entry.name, value: entry.id }))} /></div>
    <div className="ui-toolbar">{search}{bar}{saveButton}</div>
    <Ledger rows={shown} />
  </Shell>;
}

const SHARED: Rule[] = [
  ['Save view', 'Emphasize one action: Use one accent button for the main action and a quiet weight for each other action.', 'The page'],
  ['Button words', 'Keep the words: Give every button words, and add a glyph only to help them.', 'Button labels'],
  ['Bar', 'Give a long table its filter bar: Put a bar with a search field and column filters directly above a table that can hold more than 10 rows.', 'Dense tables'],
  ['Control size', 'Size the bar to the rows: Use small controls above a dense table, and full-size controls in a form.', 'Dense tables'],
  ['Table', 'Keep updates stable: Keep the table stable while results update.', 'Dense tables'],
];
const SELECT: Rule[] = [
  ['View select', 'Choose the form of a choice: Use tiles alone on their row, or as a filter with a separator before the next control, and otherwise a quiet dropdown.', 'Component choice'],
  ['Trigger text', 'Show only the value: Show only the chosen value or the placeholder in a dropdown trigger.', 'Dropdown'],
  ['Menu head', 'Put panel actions in the head: Put the panel title and its one or two actions in head.', 'Dropdown'],
  ['Menu place', 'Open a panel at its control: A panel opens next to the control that opened it.', 'Component choice'],
];
const STATES: [string, string][] = [['rest', 'Rest'], ['open', 'Open'], ['focus', 'Focus'], ['changed', 'Changed']];
const TRIGGER = '.ui-dropdown__trigger--ghost';

mount('2a Saved views of a table', [
  { id: 'a', name: 'Select at the bar start', states: STATES, focus: TRIGGER, view: '', render: state => <Select state={state} at="bar" />,
    rules: [...SELECT, ['Place', 'A quiet dropdown takes size sm on a toolbar or a title row. Where it starts a row, its value starts on the column edge.', 'Components, Forms, Segmented; Components, Actions, Dropdown'], ...SHARED] },
  { id: 'b', name: 'Tiles on their row', states: STATES.filter(([id]) => id !== 'open'), focus: '[data-views] button', view: '', render: state => <Tiles state={state} />,
    rules: [['View tiles', 'Choose the form of a choice: Use tiles alone on their row, or as a filter with a separator before the next control, and otherwise a quiet dropdown.', 'Component choice'],
      ['Tiles or tabs', 'Match controls to panels: Use tabs to switch panels and tiles for a choice that owns no panel.', 'Component choice'], ...SHARED] },
  { id: 'c', name: 'Select in the title row', states: STATES, focus: TRIGGER, view: '', render: state => <Select state={state} at="title" />,
    rules: [...SELECT, ['Place', 'tools puts small tools for the whole page at the end of the title row, such as a version badge, a period picker or a size sm button.', 'Components, Page structure, Page shell'], ...SHARED] },
]);
