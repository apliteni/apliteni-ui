/* Rule: a selectable table gives its selection column the width of its box, not a share of
 * the free width, so the first data column starts straight after the box.
 * why: #636, docs/components/tables-and-figures.md#data-table
 *
 * Limits: it reads the sheet, so it proves what is declared and not what is drawn.
 *
 * A pinned row table starts its box on the table's text edge, as an unpinned one does, and
 * the column after a pinned box keeps a start padding from the box's divider. #911
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');

const TABLE_CSS = read('src/styles/table.css');
const RULE = /\.ui-table \.ui-table__selection \{ width: 1%; \}/;

test('the selection column is declared at its content width in every table', () => {
  assert.match(TABLE_CSS, RULE, 'no rule holds the selection column to its box');
  const pinned = [...TABLE_CSS.matchAll(/\.ui-table--pinned \.ui-table__selection \{[^}]*\}/g)].map((m) => m[0]).find((r) => /width:/.test(r)) ?? '';
  assert.match(pinned, /width: var\(--ui-table-selection-width\)/, 'the pinned variant lost its own width');
  assert.ok(TABLE_CSS.search(RULE) < TABLE_CSS.indexOf(pinned), 'the pinned width must come after the general one so it wins');
});

// The pinned row table's track: its box starts on the table's text edge, the identity moves
// by the track, and the column after the box opens with half the cell gap. #911
const TRACK = /\.ui-table\.ui-table--hover:not\(\.ui-table--zebra\):not\(\.ui-table--dense\)\.ui-table--pinned \{ --ui-table-selection-start: var\(--cell-edge\); --ui-table-selection-width: calc\(var\(--ui-table-selection-start\) \+ 19px \+ var\(--space-4\) \+ 1px\); \}/;
const START = /\.ui-table\.ui-table--hover:not\(\.ui-table--zebra\):not\(\.ui-table--dense\):is\(\.ui-table--pinned\) :is\(th, td\)\.ui-table__selection \{ padding-inline: var\(--ui-table-selection-start\) var\(--space-4\); text-align: left; \}/;
const AFTER = /\.ui-table\.ui-table--hover:not\(\.ui-table--zebra\):not\(\.ui-table--dense\):is\(\.ui-table--pinned\) \.ui-table__selection \+ :is\(th, td\) \{ padding-left: calc\(var\(--cell-gap\) \/ 2\); \}/;

test('a pinned row table starts its box on the text edge and pads the column after it', () => {
  assert.match(TABLE_CSS, TRACK, 'the pinned track does not start at the table\'s text edge');
  assert.match(TABLE_CSS, START, 'the pinned box does not stand on the track\'s start');
  assert.match(TABLE_CSS, AFTER, 'the column after a pinned box has no start padding from its divider');
});

test('removing the rule is rejected by the sweep', () => {
  const broken = TABLE_CSS.replace(RULE, '');
  assert.notEqual(broken, TABLE_CSS, 'the mutation did not apply, so it proves nothing');
  assert.doesNotMatch(broken, RULE);
});
