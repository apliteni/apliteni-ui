/* Rule: a checked table row takes the selected tint, --row-selected-tint of the accent on its
 * table's ground, in every table variant, and a selected target row does too. A current row
 * keeps the quiet grey fill --selected-fill, also when it is checked. A checked row box takes
 * the accent fill and edge. stories/selected-fill.test.js holds the token pair in source; this
 * browser half reads the paint a browser computes. CI runs no browser half, so run it by hand
 * and report the result:
 *
 *   UI_PLAYWRIGHT=… SELECTED_ROW_FILL=1 node --test stories/selected-row-fill.test.js
 *
 * SELECTED_ROW_FILL=phone walks the phone sizes only. The walk needs UI_WEB_VITALS and a
 * built storybook-static.
 *
 * Limits: it reads fixtures on the page ground, in both themes, under the default accent. A
 * table in a floating panel re-points --selected-fill, and stories/code-chip.test.js measures
 * that step in source; this test proves the winning paint in the plain case.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = [...readFileSync(path.join(root, 'src/index.css'), 'utf8').matchAll(/@import "(.+?)";/g)]
  .map(([, file]) => readFileSync(path.join(root, 'src', file), 'utf8')).join('\n');
const mode = env.SELECTED_ROW_FILL;

const box = (checked) => `<td class="ui-table__selection"><input type="checkbox" aria-label="Select"${checked ? ' checked' : ''} /></td>`;
const fixture = (classes, rows, scroll = false) => {
  const table = `<table class="ui-table ${classes}"><tbody>`
    + rows.map(([name, state, checked]) => `<tr${state ? ` class="${state}"` : ''}>${box(checked)}<td class="ui-table__identity">${name}</td><td>4.00</td></tr>`).join('')
    + '</tbody></table>';
  return scroll ? `<div class="ui-table-scroll" tabindex="0">${table}</div>` : table;
};

const VARIANTS = [
  ['a row table', 'ui-table--hover'],
  ['a table with no hover', ''],
  ['a zebra table', 'ui-table--zebra'],
  ['a zebra hover table', 'ui-table--zebra ui-table--hover'],
  ['a dense table', 'ui-table--dense'],
  ['a dense hover table', 'ui-table--dense ui-table--hover'],
  ['a pinned table in a scroll region', 'ui-table--pinned ui-table--hover', true],
  ['a dense zebra table in a scroll region', 'ui-table--dense ui-table--zebra', true],
];
const SELECTED_ROWS = [['Fee', '', false], ['Tax', '', true], ['Rent', '', false], ['Levy', 'is-target', true], ['Duty', '', true]];

const readRow = (selector) => {
  const probe = (background) => {
    const el = document.createElement('span');
    el.style.background = background;
    el.style.color = 'var(--selected-ink)';
    document.body.append(el);
    const { backgroundColor, color } = getComputedStyle(el);
    el.remove();
    return { fill: backgroundColor, ink: color };
  };
  const tint = probe('color-mix(in srgb, var(--accent) var(--row-selected-tint), var(--table-bg))');
  const quiet = probe('var(--selected-fill)');
  const cells = [...document.querySelector(selector).cells];
  return { tint: tint.fill, quiet: quiet.fill, ink: tint.ink, fills: cells.map((c) => getComputedStyle(c).backgroundColor), inks: cells.map((c) => getComputedStyle(c).color) };
};

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }
const launch = () => pw.chromium.launch({ headless: true, ...(env.UI_CHROME ? { executablePath: env.UI_CHROME } : {}) });
const pageWith = async (browser, theme, body) => {
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}</style></head><body>${body}</body></html>`);
  return page;
};

test('a checked row and a selected target row paint the selected tint in every table variant, at rest and under the pointer', { skip: !mode }, async () => {
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  const browser = await launch();
  try {
    for (const [name, classes, scroll] of VARIANTS) {
      for (const theme of ['light', 'dark']) {
        const page = await pageWith(browser, theme, fixture(classes, SELECTED_ROWS, scroll));
        for (const n of [2, 4, 5]) {
          const row = `tbody tr:nth-child(${n})`;
          for (const state of ['at rest', 'under the pointer']) {
            if (state === 'under the pointer') await page.hover(`${row} td:last-child`);
            const got = await page.evaluate(readRow, row);
            assert.notEqual(got.tint, got.quiet, `${theme}: the tint and the quiet fill are one colour`);
            assert.ok(got.fills.every((f) => f === got.tint), `${theme}: row ${n} of ${name} ${state} paints ${got.fills}, not the tint ${got.tint}`);
            assert.ok(got.inks.every((c) => c === got.ink), `${theme}: row ${n} of ${name} ${state} writes ${got.inks}, not ${got.ink}`);
          }
          await page.mouse.move(0, 0);
        }
        await page.evaluate(() => {
          const style = document.createElement('style');
          style.textContent = 'html .ui-table.ui-table tbody tr:has(> .ui-table__selection :checked) > :is(td, th) { background: var(--selected-fill); }';
          document.head.append(style);
        });
        const quiet = await page.evaluate(readRow, 'tbody tr:nth-child(2)');
        assert.ok(quiet.fills.some((f) => f !== quiet.tint), `${theme}: the quiet fill on ${name} still reads as the tint`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});

const CURRENT = 'tbody tr.is-current';
const currentRows = (checked) => [['Fee', '', false], ['Tax', 'is-current', checked], ['Rent', '', false]];

test('a current row takes the quiet fill and ink in every table variant, checked or not, at rest and under the pointer', { skip: !mode }, async () => {
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  const browser = await launch();
  try {
    for (const [name, classes, scroll] of VARIANTS) {
      for (const checked of [false, true]) {
        for (const theme of ['light', 'dark']) {
          const page = await pageWith(browser, theme, fixture(classes, currentRows(checked), scroll));
          for (const state of ['at rest', 'under the pointer']) {
            if (state === 'under the pointer') await page.hover(`${CURRENT} td:last-child`);
            const got = await page.evaluate(readRow, CURRENT);
            const label = `${theme}: a ${checked ? 'checked ' : ''}current row of ${name} ${state}`;
            assert.ok(got.fills.every((f) => f === got.quiet), `${label} paints ${got.fills}, not the quiet fill ${got.quiet}`);
            assert.ok(got.inks.every((c) => c === got.ink), `${label} writes ${got.inks}, not the quiet ink ${got.ink}`);
          }
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
});

test('a checked row box takes the accent fill and edge, and a kit checkbox keeps the quiet mark', { skip: !mode }, async () => {
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  const browser = await launch();
  try {
    for (const theme of ['light', 'dark']) {
      const page = await pageWith(browser, theme, `${fixture('ui-table--hover', SELECTED_ROWS)}`
        + '<label class="ui-check"><input type="checkbox" checked /> Remember</label>'
        + '<table class="ui-table"><tbody><tr><td class="ui-table__selection"><input type="checkbox" aria-label="Off" checked disabled /></td></tr></tbody></table>');
      const got = await page.evaluate(() => {
        const probe = (value) => {
          const el = document.createElement('span');
          el.style.color = value;
          document.body.append(el);
          const c = getComputedStyle(el).color;
          el.remove();
          return c;
        };
        const paint = (el) => ({ fill: getComputedStyle(el).backgroundColor, edge: getComputedStyle(el).borderTopColor, mark: getComputedStyle(el, '::after').borderBottomColor });
        return {
          want: { fill: probe('var(--accent-strong)'), edge: probe('var(--accent)'), mark: probe('var(--accent-contrast)'), field: probe('var(--field-bg)'), strong: probe('var(--strong)') },
          row: paint(document.querySelector('tbody tr:nth-child(2) input')),
          kit: paint(document.querySelector('.ui-check input')),
          off: paint(document.querySelector('input[disabled]')),
        };
      });
      assert.deepEqual(got.row, { fill: got.want.fill, edge: got.want.edge, mark: got.want.mark }, `${theme}: a checked row box is not the accent box`);
      assert.deepEqual(got.kit, { fill: got.want.field, edge: got.want.strong, mark: got.want.strong }, `${theme}: a kit checkbox lost the quiet mark`);
      assert.notEqual(got.off.fill, got.want.fill, `${theme}: a disabled checked row box takes the accent`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

const built = path.join(root, 'storybook-static');
const STORY = 'react-datatable--row-states';
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['laptop', { viewport: { width: 1280, height: 800 } }],
  ['large screen', { viewport: { width: 1920, height: 1080 } }],
  ['small phone', { viewport: { width: 360, height: 800 }, ...touch }],
  ['iPhone Duo outer screen', { viewport: { width: 466, height: 678 }, ...touch }],
  ['iPhone Duo inner screen', { viewport: { width: 890, height: 626 }, ...touch }],
  ['foldable inner screen', { viewport: { width: 984, height: 1016 }, ...touch }],
  ['laptop 1536', { viewport: { width: 1536, height: 864 } }],
  ['big screen', { viewport: { width: 2560, height: 1440 } }],
];
const DEVICES = ['iPad Pro 11', 'iPad Pro 11 landscape', 'Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const matrix = () => (mode === 'phone' ? SIZES.slice(0, 2) : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  window.__fixedIds ??= new WeakMap();
  window.__fixedCount ??= 0;
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (getComputedStyle(el).position !== 'fixed' || !r.width || !r.height) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, (window.__fixedCount += 1));
    fixed[window.__fixedIds.get(el)] = [r.left, r.top];
  }
  const active = document.activeElement;
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    inTable: Boolean(active?.closest('table')),
    focus: active?.getAttribute('aria-label') ?? null,
  };
};

async function step(page, name, before) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const after = await page.evaluate(readPage);
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
  return after;
}

const rowFill = (cell) => {
  const row = cell.closest('tr');
  const probe = document.createElement('span');
  probe.style.background = 'color-mix(in srgb, var(--accent) var(--row-selected-tint), var(--table-bg))';
  row.closest('.ui-card').append(probe);
  const tint = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return { tint, fill: getComputedStyle(row.cells[row.cells.length - 1]).backgroundColor };
};

async function walk(page, name, how) {
  let state = await step(page, `${name}, load`, await page.evaluate(readPage));
  for (const title of ['Row table', 'Dense table', 'Zebra table', 'Pinned table']) {
    const card = page.locator('.ui-card').filter({ has: page.getByRole('heading', { name: title }) });
    const target = card.getByRole('checkbox', { name: /Nutra — DE push/ });
    for (const on of [true, false]) {
      if (how === 'key') {
        await target.focus();
        await page.keyboard.press('Space');
      } else if (how === 'tap') {
        await target.tap();
      } else {
        await target.click();
      }
      state = await step(page, `${name}, ${title}, ${on ? 'select' : 'clear'}`, state);
      assert.equal(await target.isChecked(), on, `${name}: ${title} did not ${on ? 'select' : 'clear'} the row`);
      const { tint, fill } = await target.evaluate(rowFill);
      assert.equal(fill === tint, on, `${name}: ${title} row paints ${fill} with the tint ${tint} after ${on ? 'select' : 'clear'}`);
      if (how === 'key') {
        assert.ok(state.inTable && /Nutra — DE push/.test(state.focus), `${name}: ${title} moved the focus off the row box`);
        await page.keyboard.press('Escape');
        state = await step(page, `${name}, ${title}, Escape`, state);
        assert.equal(await target.isChecked(), on, `${name}: Escape changed the selection in ${title}`);
        assert.ok(state.inTable, `${name}: Escape moved the focus out of ${title}`);
      }
    }
  }
}

test('ticking a row box tints the row on each device, by key, by pointer and by touch', { skip: !mode && 'set SELECTED_ROW_FILL=1, or SELECTED_ROW_FILL=phone' }, async () => {
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
  const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
  const port = await new Promise((resolve, reject) => {
    serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
    serve.once('error', reject);
  });
  let browser = null;
  let walked = 0;
  try {
    browser = await launch();
    for (const [device, options] of matrix()) {
      assert.ok(options, `${device}: Playwright has no such device`);
      for (const how of ['key', options.hasTouch ? 'tap' : 'click']) {
        for (const theme of ['light', 'dark']) {
          const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
          const page = await ctx.newPage();
          try {
            await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
            await page.getByRole('heading', { name: 'Pinned table' }).waitFor();
            await page.addScriptTag({ path: env.UI_WEB_VITALS });
            await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
            await walk(page, `${device}, ${how}, ${theme}`, how);
            walked += 1;
          } finally {
            await ctx.close();
          }
        }
      }
    }
  } finally {
    await browser?.close();
    serve.kill();
  }
  assert.equal(walked, matrix().length * 4, 'a device was not walked');
});
