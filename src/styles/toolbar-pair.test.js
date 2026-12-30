// Limit: jsdom applies no media query and lays out nothing, so the test unwraps the phone query. stories/supplier-drawer.test.js measures the line.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { markup } from '../../stories/lib/react-markup.js';

const layout = readFileSync(new URL('./layout.css', import.meta.url), 'utf8');
const phone = [...layout.matchAll(/@media \(max-width: 560px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
const base = '.ui-toolbar { flex-wrap: wrap; }';
const items = [{ label: 'Awaiting second approval', value: 'a' }];

const ROWS = {
  'field and Dropdown': [({ h, kit }) => [h(kit.SearchField, { key: 's', ariaLabel: 'Search' }), h(kit.Dropdown, { key: 'd', variant: 'select', ariaLabel: 'Status', items })], 'nowrap, ellipsis'],
  'field and Button': [({ h, kit }) => [h(kit.SearchField, { key: 's', ariaLabel: 'Search' }), h(kit.Button, { key: 'b' }, 'Export')], 'nowrap, ellipsis'],
  'Button and field': [({ h, kit }) => [h(kit.Button, { key: 'b' }, 'Export'), h(kit.SearchField, { key: 's', ariaLabel: 'Search' })], 'nowrap, ellipsis'],
  'field and two controls': [({ h, kit }) => [h(kit.SearchField, { key: 's', ariaLabel: 'Search' }), h(kit.Dropdown, { key: 'd', variant: 'select', ariaLabel: 'Status', items }), h(kit.Button, { key: 'b' }, 'Export')], 'wrap'],
  'field and Segmented': [({ h, kit }) => [h(kit.SearchField, { key: 's', ariaLabel: 'Search' }), h(kit.Segmented, { key: 'g', label: 'View', value: 'a', onChange: () => {}, options: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }] })], 'wrap'],
  'two Buttons': [({ h, kit }) => [h(kit.Button, { key: 'a' }, 'Import'), h(kit.Button, { key: 'b' }, 'Export')], 'wrap'],
  'field alone': [({ h, kit }) => [h(kit.SearchField, { key: 's', ariaLabel: 'Search' })], 'wrap'],
};

const wraps = async (css) => Object.fromEntries(await Promise.all(Object.entries(ROWS).map(async ([name, [children]]) => {
  const html = await markup(({ h, kit }) => h('div', { className: 'ui-toolbar' }, children({ h, kit })));
  const { window } = new JSDOM(`<!doctype html><html><head><style>${base}${css}</style></head><body>${html}</body></html>`);
  const wrap = window.getComputedStyle(window.document.querySelector('.ui-toolbar')).flexWrap;
  const field = window.document.querySelector('input');
  const cut = field && window.getComputedStyle(field).textOverflow === 'ellipsis';
  window.close();
  return [name, cut ? `${wrap}, ellipsis` : wrap];
})));

test('on a phone only a search field with one Dropdown or Button stays on one line, and a cut placeholder ends in an ellipsis', async () => {
  assert.deepEqual(await wraps(phone), Object.fromEntries(Object.entries(ROWS).map(([name, [, want]]) => [name, want])));
});
