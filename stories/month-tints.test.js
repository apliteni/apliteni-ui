import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { colourOf, composite, tokensFor } from './lib/contrast.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const css = [...readFileSync(path.join(root, 'src/index.css'), 'utf8').matchAll(/@import "(.+?)";/g)]
  .map(([, file]) => readFileSync(path.join(root, 'src', file), 'utf8')).join('\n');
const mode = env.MONTH_TINTS;
const skip = !mode && 'set MONTH_TINTS=1, or MONTH_TINTS=phone';
const STEPS = ['--heat-1', '--heat-2', '--heat-3'];

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }
const launch = () => {
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  return pw.chromium.launch({ headless: true, ...(env.UI_CHROME ? { executablePath: env.UI_CHROME } : {}) });
};

const LOOKS = [
  ['a row table', 'ui-table--hover', '--surface-3'],
  ['a dense table', 'ui-table--hover ui-table--dense', '--surface-2'],
  ['a dense zebra table', 'ui-table--hover ui-table--dense ui-table--zebra', '--surface-2'],
  ['a dense table in a scroll region', 'ui-table--hover ui-table--dense', '--surface-2', true],
];
const fixture = (classes, scroll) => {
  const row = `<tr><td>Fee</td>${STEPS.map((step) => `<td class="${step.slice(2)}">&nbsp;</td>`).join('')}<td>&nbsp;</td></tr>`;
  const table = `<table class="ui-table ${classes}"><tbody>${row}${row}${row}</tbody></table>`;
  return scroll ? `<div class="ui-table-scroll">${table}</div>` : table;
};
const PAINTS = {
  shadow: (step) => `box-shadow: inset 0 0 0 100vmax var(${step})`,
  image: (step) => `background-image: linear-gradient(var(${step}), var(${step}))`,
};

async function pixel(page, cell) {
  const box = await cell.boundingBox();
  const shot = await page.screenshot({ clip: { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2), width: 1, height: 1 } });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas').getContext('2d');
    canvas.drawImage(image, 0, 0);
    return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, shot.toString('base64'));
}

async function wrongTints(browser, paint) {
  const wrong = [];
  let read = 0;
  for (const theme of ['light', 'dark']) {
    const vars = tokensFor(theme);
    for (const [name, classes, fill, scroll] of LOOKS) {
      const page = await browser.newPage();
      const own = STEPS.map((step) => `.${step.slice(2)} { ${PAINTS[paint](step)}; }`).join('\n');
      await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}\n${own}</style></head><body>${fixture(classes, scroll)}</body></html>`);
      const cells = page.locator('tbody tr:nth-child(2) td');
      await cells.first().hover();
      for (const [i, step] of STEPS.entries()) {
        const want = composite(colourOf(`var(${step})`, vars), colourOf(`var(${fill})`, vars));
        const got = await pixel(page, cells.nth(i + 1));
        read += 1;
        if (got.some((channel, c) => Math.abs(channel - want[c]) > 2)) wrong.push(`${theme}: ${step} on a hovered row of ${name} is ${got}, not ${want.slice(0, 3).map(Math.round)}`);
      }
      await page.close();
    }
  }
  assert.equal(read, 2 * LOOKS.length * STEPS.length, 'a step was not read on each table look');
  return wrong;
}

test('each month tint stays above the row hover fill in every table look, and a background image does not', { skip }, async () => {
  const browser = await launch();
  try {
    assert.deepEqual(await wrongTints(browser, 'shadow'), []);
    assert.ok((await wrongTints(browser, 'image')).length > 0, 'the check did not refuse a tint that the row hover erases');
  } finally {
    await browser.close();
  }
});

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['tablet', { viewport: { width: 820, height: 1180 }, ...touch, deviceScaleFactor: 2 }],
  ['tablet landscape', { viewport: { width: 1180, height: 820 }, ...touch, deviceScaleFactor: 2 }],
  ['laptop', { viewport: { width: 1280, height: 800 } }],
  ['large screen', { viewport: { width: 1920, height: 1080 } }],
  ['small phone', { viewport: { width: 360, height: 800 }, ...touch }],
  ['iPhone Duo outer screen', { viewport: { width: 466, height: 678 }, ...touch }],
  ['iPhone Duo inner screen', { viewport: { width: 890, height: 626 }, ...touch }],
  ['foldable inner screen', { viewport: { width: 984, height: 1016 }, ...touch }],
  ['laptop 1536', { viewport: { width: 1536, height: 864 } }],
  ['big screen', { viewport: { width: 2560, height: 1440 } }],
];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const matrix = () => (mode === 'phone' ? SIZES.slice(0, 2) : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);
const RUNS = [
  ['key, light', 'light', {}],
  ['pointer, dark', 'dark', {}],
  ['key, dark, reduced motion, forced colours', 'dark', { reducedMotion: 'reduce', forcedColors: 'active' }],
];

const readPage = () => {
  const table = document.querySelector('.gdt-months .ui-table');
  const frame = table.closest('.ui-table-scroll');
  const probe = document.createElement('i');
  table.closest('.ui-card').append(probe);
  const paint = (name) => { probe.style.background = `var(${name})`; return getComputedStyle(probe).backgroundColor; };
  const fills = { selected: paint('--selected-fill'), hover: paint('--surface-2') };
  probe.remove();
  const cell = (mark) => { const s = getComputedStyle(table.querySelector(`td:has(> .gdt-${mark})`)); return { fill: s.backgroundColor, shadow: s.boxShadow }; };
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed: [...document.querySelectorAll('body *')].filter((el) => getComputedStyle(el).position === 'fixed' && el.getClientRects().length)
      .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; }),
    fills,
    tints: ['heat-1', 'heat-2', 'heat-3'].map((mark) => cell(mark).shadow),
    picked: cell('picked'),
    held: getComputedStyle(table.querySelector('tr:has(.gdt-hovering) > td')).backgroundColor,
    overflows: frame.scrollWidth > frame.clientWidth + 1,
    scrolled: frame.scrollLeft,
    focused: document.activeElement === frame,
  };
};

async function step(page, name, before, forced) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const now = await page.evaluate(readPage);
  assert.equal(now.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(now.cls < 0.1, `${name}: layout shift ${now.cls}`);
  for (const [i, [x, y]] of (before?.fixed ?? []).entries()) {
    assert.ok(Math.abs(now.fixed[i][0] - x) <= 1 && Math.abs(now.fixed[i][1] - y) <= 1, `${name}: a fixed element moved`);
  }
  assert.equal(now.picked.shadow, 'none', `${name}: the selected cell shows a tint`);
  if (forced) {
    assert.deepEqual(now.tints, ['none', 'none', 'none'], `${name}: forced colours keep a tint`);
  } else {
    assert.equal(new Set(now.tints).size, 3, `${name}: the three steps are not three tints`);
    assert.ok(now.tints.every((shadow) => shadow.includes('inset')), `${name}: a high month shows no tint`);
    assert.equal(now.picked.fill, now.fills.selected, `${name}: the selected cell has another fill`);
    assert.equal(now.held, now.fills.hover, `${name}: the held row has another fill`);
  }
  return now;
}

async function walk(page, name, { key, tap, forced }) {
  const frame = page.locator('.gdt-months .ui-table-scroll');
  await frame.scrollIntoViewIfNeeded();
  let state = await step(page, `${name}, load`, null, forced);
  const cell = page.locator('.gdt-months td:has(> .gdt-heat-3)').first();
  if (!key) {
    await (tap ? cell.tap() : cell.hover());
    await step(page, `${name}, ${tap ? 'tap' : 'hover'}`, state, forced);
    return;
  }
  if (!state.overflows) return;
  await frame.focus();
  state = await step(page, `${name}, focus`, state, forced);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.gdt-months .ui-table-scroll').scrollLeft > 0);
  state = await step(page, `${name}, ArrowRight`, state, forced);
  assert.ok(state.focused, `${name}: ArrowRight moved the focus off the table`);
  await page.keyboard.press('Escape');
  state = await step(page, `${name}, Escape`, state, forced);
  assert.ok(state.focused, `${name}: Escape moved the focus off the table`);
}

test('the table by month keeps its tints, its selected cell and its place on each device', { skip }, async () => {
  const browser = await launch();
  let serve = null;
  let walked = 0;
  try {
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    const jobs = matrix().flatMap(([device, options]) => RUNS.map((run) => [device, options, run]));
    const count = jobs.length;
    const worker = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const [device, options, [how, theme, media]] = job;
        assert.ok(options, `${device}: Playwright has no such device`);
        const ctx = await browser.newContext({ ...options, ...media, timezoneId: 'UTC' });
        try {
          const page = await ctx.newPage();
          await page.goto(`http://127.0.0.1:${port}/iframe.html?id=guidelines-dense-tables--dense-tables&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
          await page.locator('.gdt-months .ui-table').waitFor();
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          await page.addScriptTag({ path: env.UI_WEB_VITALS });
          await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
          await walk(page, `${device}, ${how}`, { key: how.startsWith('key'), tap: options.hasTouch, forced: Boolean(media.forcedColors) });
          walked += 1;
        } finally {
          await ctx.close();
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, worker));
    assert.equal(walked, count, 'a device was not walked');
  } finally {
    await browser.close();
    serve?.kill();
  }
});
