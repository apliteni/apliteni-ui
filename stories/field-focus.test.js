/* Rule: a field that takes keyboard focus keeps its border in the ink of its state, also when it
 * is invalid, and lays the kit ring on that border: a 2px solid outline in the accent at
 * --ring-field-offset, -1px. An invalid field takes offset 0, so its pink border stays inside.
 *
 * Limits: the source half names each field the browser walk owes a story, and each search
 * Dropdown, so a field the walk missed is a failure, not a smaller count. The browser
 * measurement is reported by hand in the pull request. src/styles/focus-ring.test.js and
 * src/styles/dropdown-trigger-edge.test.js read hover and disabled in the sheet.
 * why: docs/foundations.md#the-focus-ring
 */
import test from 'node:test';
import assert from 'node:assert/strict';

/** What the walk owes a story: each marked field and each search Dropdown. */
const unmeasured = (rest, seen, label) => [
  ...rest.fields.map((f, i) => [f, i]).filter(([, i]) => !seen.fields.has(i))
    .map(([f, i]) => `${label}: field ${i}, a ${f.kind}, was not measured`),
  ...Array.from({ length: rest.searches }, (_, i) => i).filter((i) => !seen.searches.has(i))
    .map((i) => `${label}: the search field of Dropdown ${i} was not measured`),
];

test('the walk names each field it owes and did not measure', () => {
  const rest = { fields: [{ kind: 'text field' }, { kind: 'select' }, { kind: 'text area' }], searches: 1 };
  const all = { fields: new Set([0, 1, 2]), searches: new Set([0]) };
  assert.deepEqual(unmeasured(rest, all, 's'), []);
  // The mutation: one measurement taken away of each kind of debt.
  assert.deepEqual(unmeasured(rest, { ...all, fields: new Set([0, 2]) }, 's'), ['s: field 1, a select, was not measured']);
  assert.deepEqual(unmeasured(rest, { ...all, searches: new Set() }, 's'), ['s: the search field of Dropdown 0 was not measured']);
});
