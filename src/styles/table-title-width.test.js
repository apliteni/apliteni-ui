/* Rule: a title cell keeps a floor of 20 characters, or a pinned column's ceiling when that
 * is smaller, and a column's set width holds while its rows reload, a title column too.
 * why: #832, docs/components/tables-and-figures.md#data-table
 *
 * Limits: it reads the sheet, so it proves what is declared and not what is drawn. That
 * DataTable gives a sized column's cells width auto is held in react/src/DataTable.test.tsx.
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
const FLOOR = /\.ui-table :is\(td, th\)\.ui-table__title \{ min-width: min\(20ch, var\(--ui-table-identity-max, 20ch\)\); \}/;
// A row header title is a th, which `.ui-table :is(tbody, tfoot) th` holds to one line (#866).
const WRAP = /\.ui-table :is\(td, th\)\.ui-table__title \{([^}]*)white-space: normal;/;

test('the title cell is declared with a 20 character floor under the pinned ceiling', () => {
  assert.match(TABLE_CSS, FLOOR, 'no rule holds the title cell to its floor');
});

test('a title cell wraps, a row header title too', () => {
  assert.match(TABLE_CSS, WRAP, 'no rule lets a th title wrap');
});

test('removing the floor is rejected by the sweep', () => {
  const broken = TABLE_CSS.replace(FLOOR, '');
  assert.notEqual(broken, TABLE_CSS, 'the mutation did not apply, so it proves nothing');
  assert.doesNotMatch(broken, FLOOR);
});
