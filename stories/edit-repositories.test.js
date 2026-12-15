import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.EDIT_REPOSITORIES;
const STORY = 'apps-edit-repositories--laptop';

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['tablet landscape', { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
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

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  window.__fixedIds ??= new WeakMap();
  window.__fixedCount ??= 0;
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    const style = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (style.position !== 'fixed' || !r.width || !r.height) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, (window.__fixedCount += 1));
    fixed[window.__fixedIds.get(el)] = [r.left + r.width / 2, r.top + r.height / 2];
  }
  const dialog = document.querySelector('[role="dialog"]');
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    open: Boolean(dialog),
    focusInside: Boolean(dialog?.contains(document.activeElement)),
    fields: [...(dialog?.querySelectorAll('input') ?? [])].map((input) => input.value),
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.getByRole('dialog', { name: 'Edit repositories' }).waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

const read = (page) => page.evaluate(readPage);

function checkRest(name, before, after, { focus = true } = {}) {
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  if (after.open && focus) assert.ok(after.focusInside, `${name}: the focus left the dialog`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
}

async function press(page, locator, how) {
  if (how === 'key') {
    await locator.focus();
    await page.keyboard.press('Enter');
  } else if (how === 'tap') {
    await locator.tap();
  } else {
    await locator.click();
  }
}

async function step(page, name, act, until, rest) {
  const before = await read(page);
  await act();
  await page.waitForFunction(until);
  const after = await read(page);
  checkRest(name, before, after, rest);
  return after;
}

async function walk(page, name, how) {
  const dialog = page.getByRole('dialog', { name: 'Edit repositories' });
  const count = (n) => `document.querySelectorAll('[role="dialog"] input').length === ${n}`;
  await step(page, `${name}, add`, () => press(page, dialog.getByRole('button', { name: 'Add row' }), how), count(4));
  await step(page, `${name}, type`, () => dialog.getByRole('textbox', { name: 'Repository 4' }).fill('acme/cli'),
    `document.querySelectorAll('[role="dialog"] input')[3].value === 'acme/cli'`);
  const left = await step(page, `${name}, remove`, () => press(page, dialog.getByRole('button', { name: 'Remove acme/api' }), how), count(3), { focus: false });
  assert.deepEqual(left.fields, ['acme/web', 'acme/docs', 'acme/cli'], `${name}: the wrong row went`);
  assert.equal(await page.evaluate(() => document.activeElement === document.body), true, `${name}: the dialog moved the focus after remove`);
  await step(page, `${name}, Tab after remove`, () => page.keyboard.press('Tab'), 'document.querySelector(\'[role="dialog"]\').contains(document.activeElement)');
  await step(page, `${name}, save`, () => press(page, dialog.getByRole('button', { name: 'Save' }), how), '!document.querySelector(\'[role="dialog"]\')');
  const edit = page.getByRole('button', { name: 'Edit' });
  await step(page, `${name}, reopen`, () => press(page, edit, how), count(3));
  await step(page, `${name}, Escape`, () => page.keyboard.press('Escape'), '!document.querySelector(\'[role="dialog"]\')');
  await step(page, `${name}, reopen again`, () => press(page, edit, how), count(3));
  await step(page, `${name}, cancel`, () => press(page, dialog.getByRole('button', { name: 'Cancel' }), how), '!document.querySelector(\'[role="dialog"]\')');
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the Edit repositories dialog adds, removes, saves and cancels by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set EDIT_REPOSITORIES=1, or EDIT_REPOSITORIES=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS),
      'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser = null;
    let walked = 0;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      for (const [device, options] of matrix(pw)) {
        assert.ok(options, `${device}: Playwright has no such device`);
        const runs = [['key', 'no-preference'], [options.hasTouch ? 'tap' : 'click', 'no-preference'], ['click', 'reduce']];
        for (const [how, motion] of runs) {
          const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port);
          try {
            await walk(page, `${device}, ${how}, ${motion}`, how);
            walked += 1;
          } finally {
            await ctx.close();
          }
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.equal(walked, matrix(pw).length * 3, 'a device was not walked');
  });
