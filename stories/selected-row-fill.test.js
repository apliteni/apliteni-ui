/* Rule: a checked row of a row table is marked by the quiet grey fill --selected-fill,
 * not the accent wash, and a selected target row is too. stories/selected-fill.test.js
 * holds the token pair in source; this browser half reads the paint a browser computes
 * for a checked row and a checked target row and refuses the wash the row wore before
 * #1065. CI runs no browser half, so run it by hand and report the result:
 *
 *   UI_PLAYWRIGHT=… SELECTED_ROW_FILL=1 node --test stories/selected-row-fill.test.js
 *
 * Limits: it reads one row table fixture on the page ground, in both themes. A table in a
 * floating panel re-points --selected-fill, and stories/code-chip.test.js measures that
 * step in source; this test proves the winning paint in the plain case.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = [...readFileSync(path.join(root, 'src/index.css'), 'utf8').matchAll(/@import "(.+?)";/g)]
  .map(([, file]) => readFileSync(path.join(root, 'src', file), 'utf8')).join('\n');

/** A row table with one checked row and one plain row. */
const fixture = '<table class="ui-table ui-table--hover"><tbody>'
  + '<tr><td>Fee</td><td class="ui-table__selection"><input type="checkbox" aria-label="Select Fee" checked /></td></tr>'
  + '<tr><td>Tax</td><td class="ui-table__selection"><input type="checkbox" aria-label="Select Tax" /></td></tr>'
  + '</tbody></table>';

/** A row table with one checked target row and one plain target row. */
const targetFixture = '<table class="ui-table ui-table--hover"><tbody>'
  + '<tr class="is-target"><td>Fee</td><td class="ui-table__selection"><input type="checkbox" aria-label="Select Fee" checked /></td></tr>'
  + '<tr class="is-target"><td>Tax</td><td class="ui-table__selection"><input type="checkbox" aria-label="Select Tax" /></td></tr>'
  + '</tbody></table>';

const currentFixture = (classes, scroll = false) => {
  const table = `<table class="ui-table ${classes}"><tbody>`
    + '<tr><td class="ui-table__identity">Fee</td><td>4.00</td></tr>'
    + '<tr class="is-current" aria-current="true"><td class="ui-table__identity">Tax</td><td>9.00</td></tr>'
    + '<tr><td class="ui-table__identity">Rent</td><td>1.00</td></tr>'
    + '</tbody></table>';
  return scroll ? `<div class="ui-table-scroll" tabindex="0">${table}</div>` : table;
};

/** The checked row's cell fill and the quiet fill resolved on the page ground. */
const readFill = (selector) => {
  const probe = document.createElement('span');
  probe.style.background = 'var(--selected-fill)';
  probe.style.color = 'var(--selected-ink)';
  document.body.append(probe);
  const { backgroundColor: expected, color: ink } = getComputedStyle(probe);
  probe.remove();
  const cells = [...document.querySelector(selector).cells].filter((cell) => !cell.matches('.ui-table__selection'));
  const fills = cells.map((cell) => getComputedStyle(cell).backgroundColor);
  return { fill: fills.find((f) => f !== expected) ?? fills[0], expected, inks: cells.map((cell) => getComputedStyle(cell).color), ink };
};

/** Each case proves the quiet fill and refuses the wash the row wore before #1065. */
const cases = [
  {
    name: 'a checked table row',
    table: fixture,
    wash: 'tbody tr:has(> .ui-table__selection :checked) > :is(td, th)',
  },
  {
    name: 'a selected target row',
    table: targetFixture,
    wash: 'tbody tr.is-target:has(> .ui-table__selection :checked) > :is(td, th)',
  },
];

const CURRENT = 'tbody tr.is-current';
const currentCases = [
  ['a current row of a hover table', currentFixture('ui-table--hover')],
  ['a current row of a table with no hover', currentFixture('')],
  ['a current row of a zebra table', currentFixture('ui-table--zebra')],
  ['a current row of a zebra hover table', currentFixture('ui-table--zebra ui-table--hover')],
  ['a current row of a dense table', currentFixture('ui-table--dense')],
  ['a current row of a dense hover table', currentFixture('ui-table--dense ui-table--hover')],
  ['a current row of a pinned table in a scroll region', currentFixture('ui-table--pinned ui-table--hover', true)],
  ['a current row of a dense zebra table in a scroll region', currentFixture('ui-table--dense ui-table--zebra', true)],
].map(([name, table]) => ({ name, table, row: CURRENT }));

test('a checked row and a selected target row paint the quiet grey fill, not the accent wash', { skip: process.env.SELECTED_ROW_FILL !== '1' }, async () => {
  const { chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {}) });
  try {
    for (const { name, table, wash } of cases) {
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage();
        await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}</style></head><body>${table}</body></html>`);
        const got = await page.evaluate(readFill, 'tbody tr:has(> .ui-table__selection :checked)');
        assert.equal(got.fill, got.expected,
          `${theme}: ${name} paints ${got.fill}, not the quiet fill ${got.expected}`);
        await page.evaluate((sel) => {
          const style = document.createElement('style');
          style.textContent = '.ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense) '
            + sel + ' { background: color-mix(in srgb, var(--accent) var(--card-tint), var(--table-bg)); }';
          document.head.append(style);
        }, wash);
        const washed = await page.evaluate(readFill, 'tbody tr:has(> .ui-table__selection :checked)');
        assert.notEqual(washed.fill, washed.expected,
          `${theme}: the accent wash on ${name} still reads as the quiet fill`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test('a current row takes the quiet fill and ink in every table variant, at rest and under the pointer', { skip: process.env.SELECTED_ROW_FILL !== '1' }, async () => {
  const { chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {}) });
  try {
    for (const { name, table, row } of currentCases) {
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage();
        await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}</style></head><body>${table}</body></html>`);
        for (const state of ['at rest', 'under the pointer']) {
          if (state === 'under the pointer') await page.hover(`${row} td:last-child`);
          const got = await page.evaluate(readFill, row);
          assert.equal(got.fill, got.expected, `${theme}: ${name} ${state} paints ${got.fill}, not the quiet fill ${got.expected}`);
          assert.ok(got.inks.every((c) => c === got.ink), `${theme}: ${name} ${state} writes ${got.inks}, not the quiet ink ${got.ink}`);
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});
