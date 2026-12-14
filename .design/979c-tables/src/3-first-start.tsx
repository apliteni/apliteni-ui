import { Button, Card, EmptyState } from '../../../react/src';
import { COLUMNS, Shell, mount, type Rule } from './shared';

const start = <Button variant="primary" icon="upload" data-start="">Import</Button>;
const STEPS = ['Download a CSV file from your bank.', 'Import the file on this page.', 'Check the category that Ledgerline proposes for each payment.'];
const BENEFITS = ['Every payment of every account in one table.', 'A proposed category for each payment.', 'Totals and charts for each month.'];

/** Bar lengths of one ghost row, one for each column. They stand for content and are no kit values. */
const BARS = [['9ch', '6ch', '6ch'], ['12ch', '4ch', '5ch'], ['10ch', '7ch', '6ch'], ['12ch', '5ch', '5ch'], ['8ch', '7ch', '6ch']];
const HEAD = COLUMNS.filter(column => ['payee', 'category', 'amount'].includes(column.key));

/** The picture of the table to come: 3 columns of the real head, then still ghost rows that get lighter. */
function Picture() {
  return <table className="ui-table proto-ghost-table" aria-hidden="true">
    <thead><tr>{HEAD.map(column => <th key={column.key} scope="col" className={column.num ? 'ui-table__num' : undefined}>{column.label}</th>)}</tr></thead>
    <tbody>{BARS.map((bars, row) => <tr key={row} className="ui-table__empty" style={{ opacity: 1 - row / BARS.length }}>
      {bars.map((width, cell) => <td key={cell} className={cell === 2 ? 'ui-table__num' : cell === 0 ? 'ui-table__title' : undefined}>
        <span className="ui-skel__bar proto-ghost__bar" style={{ width }} /></td>)}
    </tr>)}</tbody>
  </table>;
}

const STATES: [string, string][] = [['rest', 'Rest'], ['focus', 'Focus']];
const SHARED: Rule[] = [
  ['Message', 'Explain what is missing and show the next step: Say what is missing and include an action that helps the reader continue.', 'Empty states'],
  ['One action', 'Emphasize one action: Use one accent button for the main action and a quiet weight for each other action.', 'The page'],
  ['Action words', 'Keep the words: Give every button words, and add a glyph only to help them.', 'Button labels'],
  ['Action label', 'Say the noun once: Leave a noun out of a label its frame already names.', 'Labels and titles'],
  ['Intro length', 'Write a useful introduction: A page may open on its title alone; an introduction has two sentences at most and adds what the title does not say.', 'The page'],
  ['Headings', 'Follow heading levels: Use headings in order without skipping levels, and stop at h3: page, section, then group.', 'The page'],
];

mount('3 First start', [
  { id: 'a', name: 'Message', states: STATES, focus: '[data-start]', rules: SHARED,
    render: () => <Shell><EmptyState icon="" level={2} title="Bring in your first transactions"
      sub="Import a file from your bank. Ledgerline then proposes a category for each payment." actions={start} /></Shell> },
  { id: 'b', name: 'Steps in a prompt card', states: STATES, focus: '[data-start]',
    rules: [['Card', 'Raise the head of a detail page: Use a raised card for the head of a detail page above its list, or for the one prompt of a page.', 'Cards'], ...SHARED],
    render: () => <Shell><Card elevation="raised" className="proto-intro" title="Bring in your first transactions">
      <ol className="proto-intro__list">{STEPS.map(step => <li key={step}>{step}</li>)}</ol>
      {start}
    </Card></Shell> },
  { id: 'c', name: 'Benefits beside a picture', states: STATES, focus: '[data-start]',
    conflict: 'Proposed design-system change: the kit has no still skeleton bar and no step of fade for ghost rows. The picture uses the fill of the kit skeleton with no shimmer, and each row is lighter than the row above it.',
    rules: [['Surface', 'Leave the page\'s own content flat: Use a flat group for content that is the page itself, such as its settings groups or its main list.', 'Cards'], ...SHARED],
    render: () => <Shell><div className="proto-split">
      <Card elevation="flat" className="proto-intro" title="Bring in your first transactions">
        <ul className="proto-intro__list">{BENEFITS.map(benefit => <li key={benefit}>{benefit}</li>)}</ul>
        {start}
      </Card>
      <Picture />
    </div></Shell> },
]);
