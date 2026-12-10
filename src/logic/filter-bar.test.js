// The shared chip text: what a filter chip prints and what it is named. The vanilla
// filter bar and the React FilterBar both ask this pair.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterChipText, filterChipName, filterChipUnset, filterChipItems, filterChipToggle } from './filter-bar.js';

test('the shared pair never writes an absent field into a chip or its name', () => {
  assert.equal(filterChipText({}), '');
  assert.equal(filterChipName({ value: 'Tech' }), 'Tech');
  assert.equal(filterChipName({}), '');
  assert.equal(filterChipName({ label: 'Listing' }), 'Listing: any');
  assert.equal(filterChipText({ label: 'Listing' }), 'Listing');
  assert.equal(filterChipText({ label: 'Listing', value: 0 }), '0', 'zero is a value');
  assert.equal(filterChipUnset({ value: '' }), true);
  assert.equal(filterChipUnset({ value: 0 }), false);
});

test('a filter that holds several values prints the first and a count, and toggles in row order', () => {
  const items = [{ label: 'Any', value: '' }, { label: 'Missing unit' }, { label: 'Missing category' }, { label: 'Missing date' }];
  const filter = { label: 'Missing', items, value: ['Missing category', 'Missing unit'] };
  assert.equal(filterChipUnset({ value: [] }), true);
  assert.equal(filterChipUnset({ value: [''] }), true);
  assert.equal(filterChipText({ label: 'Missing', value: [] }), 'Missing');
  assert.equal(filterChipText({ label: 'Missing', value: ['Missing unit'] }), 'Missing unit');
  assert.equal(filterChipText(filter), 'Missing category +1');
  assert.equal(filterChipName(filter), 'Missing: Missing category +1, Missing unit');
  assert.equal(filterChipName({ ...filter, value: ['Missing unit'] }), 'Missing: Missing unit');
  assert.deepEqual(filterChipItems(filter).map((it) => it.selected), [false, true, true, false]);
  assert.deepEqual(filterChipToggle(filter, 'Missing date'), ['Missing unit', 'Missing category', 'Missing date']);
  assert.deepEqual(filterChipToggle(filter, 'Missing unit'), ['Missing category']);
  assert.deepEqual(filterChipToggle(filter, ''), [], 'the row with an empty value clears the filter');
  assert.deepEqual(filterChipToggle({ value: undefined, items }, 'Missing unit'), ['Missing unit']);
});
