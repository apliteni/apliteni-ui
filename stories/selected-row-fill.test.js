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

/** The checked row's cell fill and the quiet fill resolved on the page ground. */
const readFill = () => {
  const probe = document.createElement('span');
  probe.style.background = 'var(--selected-fill)';
  document.body.append(probe);
  const expected = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const row = document.querySelector('tbody tr:has(> .ui-table__selection :checked)');
  const cell = row.querySelector('td');
  return { fill: getComputedStyle(cell).backgroundColor, expected };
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

test('a checked row and a selected target row paint the quiet grey fill, not the accent wash', { skip: process.env.SELECTED_ROW_FILL !== '1' }, async () => {
  const { chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {}) });
  try {
    for (const { name, table, wash } of cases) {
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage();
        await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}</style></head><body>${table}</body></html>`);
        const got = await page.evaluate(readFill);
        assert.equal(got.fill, got.expected,
          `${theme}: ${name} paints ${got.fill}, not the quiet fill ${got.expected}`);
        await page.evaluate((sel) => {
          const style = document.createElement('style');
          style.textContent = '.ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense) '
            + sel + ' { background: color-mix(in srgb, var(--accent) var(--card-tint), var(--table-bg)); }';
          document.head.append(style);
        }, wash);
        const washed = await page.evaluate(readFill);
        assert.notEqual(washed.fill, washed.expected,
          `${theme}: the accent wash on ${name} still reads as the quiet fill`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});
