import { type ReactNode } from 'react';
import { Button, Card, EmptyState } from '../../../react/src';
import { COLUMNS, FILED, Ledger, Pin, Shell, mount, useBar, type Rule } from './shared';

/** Bar lengths of one ghost row, one for each column. They stand for content and are no kit values. */
const BARS = [['16ch', '3ch', '7ch', '9ch', '8ch'], ['21ch', '3ch', '5ch', '4ch', '6ch'], ['17ch', '3ch', '9ch', '9ch', '7ch'], ['25ch', '3ch', '6ch', '4ch', '6ch'],
  ['15ch', '3ch', '8ch', '9ch', '8ch'], ['18ch', '3ch', '5ch', '6ch', '6ch'], ['16ch', '3ch', '9ch', '4ch', '7ch']];

/** Ghost rows under the real head. They hold still and get lighter, so they do not read as a load. */
const ghosts = (count: number, moving = false) => BARS.slice(0, count).map((bars, row) =>
  <tr key={row} className="proto-ghost ui-table__empty" aria-hidden="true" style={moving ? undefined : { opacity: 1 - row / count }}>
    {bars.map((width, cell) => <td key={cell} className={cell === 4 ? 'ui-table__num' : cell === 0 ? 'ui-table__title' : undefined}>
      <span className={`ui-skel__bar proto-ghost__bar ${moving ? 'm-skeleton' : ''}`} style={{ width }} /></td>)}
  </tr>);

const words = (edge = false) => <EmptyState icon="" level={2} className={edge ? 'ui-empty--edge' : undefined} title="No transactions yet"
  sub="Import a bank file, and your transactions show in this table."
  actions={<Button variant="primary" icon="upload" data-start="">Import</Button>} />;
const message = (edge = false) => <tr className="ui-table__empty"><td colSpan={5}><Pin>{words(edge)}</Pin></td></tr>;

function Table({ children, busy }: { children: ReactNode; busy?: boolean }) {
  return <div className="ui-table-scroll" role="region" aria-label="Transactions" tabIndex={0}>
    <table className="ui-table ui-table--hover proto-ghost-table" aria-busy={busy || undefined}>
      <caption className="ui-sr">Transactions</caption>
      <thead><tr>{COLUMNS.map(column => <th key={column.key} scope="col" className={column.num ? 'ui-table__num' : undefined}>{column.label}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>;
}

function Screen({ state, children }: { state: string; children: ReactNode }) {
  const none = useBar(FILED, { category: 'Rent' });
  const first = useBar([]);
  if (state === 'none') {
    return <Shell>{none.bar}<Ledger rows={none.shown} empty={<EmptyState variant="no-matches" icon="" title="No transactions match"
      sub="No transaction has the category Rent." actions={<Button variant="secondary" onClick={() => none.setValues({})}>Clear filters</Button>} />} /></Shell>;
  }
  if (state === 'loading') {
    return <Shell>{first.bar}<Card elevation="flat"><Table busy>{ghosts(7, true)}</Table><p className="ui-sr" role="status">Loading transactions</p></Card></Shell>;
  }
  return <Shell>{first.bar}<Card elevation="flat">{children}</Card></Shell>;
}

const STATES: [string, string][] = [['rest', 'No rows'], ['focus', 'Focus'], ['loading', 'Loading'], ['none', 'No matches']];
const SHARED: Rule[] = [
  ['Message', 'Explain what is missing and show the next step: Say what is missing and include an action that helps the reader continue.', 'Empty states'],
  ['Table head', 'Keep updates stable: Keep the table stable while results update.', 'Dense tables'],
  ['One action', 'Emphasize one action: Use one accent button for the main action and a quiet weight for each other action.', 'The page'],
  ['Action words', 'Keep the words: Give every button words, and add a glyph only to help them.', 'Button labels'],
  ['Action label', 'Say the noun once: Leave a noun out of a label its frame already names.', 'Labels and titles'],
  ['Loading state', 'Screen loading: Design pending state for the whole screen, not only its button, and announce it.', 'State set'],
  ['Surface', 'Leave the page\'s own content flat: Use a flat group for content that is the page itself, such as its settings groups or its main list.', 'Cards'],
];
const PROPOSAL = 'Proposed design-system change: the kit has no still skeleton bar and no step of fade for ghost rows. The bars use the fill of the kit skeleton with no shimmer, and each row is lighter than the row above it.';

mount('1c Skeleton rows under the table head', [
  { id: 'a', name: 'Rows, then message', states: STATES, focus: '[data-start]', conflict: PROPOSAL, rules: SHARED,
    render: state => <Screen state={state}><Table>{ghosts(4)}{message()}</Table></Screen> },
  { id: 'b', name: 'Message, then rows', states: STATES, focus: '[data-start]', conflict: PROPOSAL, rules: SHARED,
    render: state => <Screen state={state}><Table>{message(true)}{ghosts(4)}</Table></Screen> },
  { id: 'c', name: 'Message over rows', states: STATES, focus: '[data-start]', conflict: PROPOSAL, rules: SHARED,
    render: state => <Screen state={state}><div className="proto-ghost-over"><Table>{ghosts(7)}</Table><div className="proto-ghost-over__words">{words()}</div></div></Screen> },
]);
