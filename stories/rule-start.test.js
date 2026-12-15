import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.RULE_START;
const STORY = 'apps-rule-start--start-laptop';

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
    fixed[window.__fixedIds.get(el)] = [r.left, r.top];
  }
  const dialog = document.querySelector('[role="dialog"]');
  const active = document.activeElement;
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    inDialog: Boolean(dialog?.contains(active)),
    focus: (active?.labels?.[0] ?? active)?.getAttribute('aria-label') ?? (active?.labels?.[0] ?? active)?.textContent?.trim() ?? null,
    columns: new Set([...document.querySelectorAll('.rule-start__rows input')].map((radio) => Math.round(radio.getBoundingClientRect().left))).size,
    coarse: matchMedia('(pointer: coarse)').matches,
    layers: [...document.querySelectorAll('.rule-start__rows input')].map((radio) => {
      const layer = getComputedStyle(radio, '::before');
      return Math.min(parseFloat(layer.width), parseFloat(layer.height));
    }),
    gaps: [...document.querySelectorAll('.rule-start__rows')].flatMap((rows) => [parseFloat(getComputedStyle(rows).rowGap), parseFloat(getComputedStyle(rows).columnGap)]),
    amount: [...document.querySelectorAll('[role="dialog"] input')].find((input) => input.labels?.[0]?.textContent.trim() === 'Amount')
      ?.closest('.ui-field')?.getBoundingClientRect().width ?? null,
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.getByRole('dialog', { name: 'New transfer rule' }).waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

const read = (page) => page.evaluate(readPage);

async function step(page, name, before, { open: shown }) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const after = await read(page);
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
  if (shown) assert.ok(after.inDialog, `${name}: the focus left the dialog`);
  return after;
}

async function press(page, locator, how) {
  if (how === 'key') {
    await locator.focus();
    await page.keyboard.press(await locator.getAttribute('type') === 'radio' ? 'Space' : 'Enter');
  } else if (how === 'tap') {
    await locator.tap();
  } else {
    await locator.click();
  }
}

async function walk(page, name, how, width) {
  const dialog = page.getByRole('dialog', { name: 'New transfer rule' });
  const opener = page.getByRole('button', { name: 'New rule', exact: true });
  let state = await step(page, `${name}, load`, await read(page), { open: true });
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Escape at load`, state, { open: false });

  await press(page, opener, how);
  await dialog.waitFor();
  state = await step(page, `${name}, open`, state, { open: true });
  assert.equal(state.focus, 'Set a share aside', `${name}: the first start does not take the focus`);
  assert.equal(state.columns, width <= 560 ? 1 : 2, `${name}: the starts stand in ${state.columns} columns`);
  if (state.coarse) {
    assert.ok(state.layers.every((side) => side >= 44), `${name}: a radio's tap layer is ${Math.min(...state.layers)} px, under 44`);
    assert.ok(state.gaps.every((gap) => gap >= 20), `${name}: the starts stand ${Math.min(...state.gaps)} px apart, under 20`);
  }

  const create = dialog.getByRole('button', { name: 'Create draft' });
  assert.equal(await create.isDisabled(), true, `${name}: Create draft is enabled with no start`);
  if (how === 'key') {
    await page.keyboard.press('ArrowDown');
    state = await step(page, `${name}, ArrowDown`, state, { open: true });
    assert.equal(state.focus, 'Repeat a transfer', `${name}: ArrowDown does not move in the group`);
    assert.equal(await dialog.getByRole('radio', { name: 'Repeat a transfer' }).isChecked(), true, `${name}: ArrowDown does not choose`);
    await page.keyboard.press('Tab');
    state = await step(page, `${name}, Tab`, state, { open: true });
    assert.equal(state.focus, 'Describe the rule in your own words', `${name}: the group is more than one Tab stop`);
    await page.keyboard.press('Shift+Tab');
    state = await step(page, `${name}, Shift+Tab`, state, { open: true });
    assert.equal(state.focus, 'Repeat a transfer', `${name}: Shift+Tab does not return to the chosen start`);
    for (let n = 0; n < 6; n += 1) {
      await page.keyboard.press('Tab');
      state = await step(page, `${name}, Tab ${n + 1}`, state, { open: true });
    }
  } else {
    await press(page, dialog.getByRole('radio', { name: 'Keep a target balance' }), how);
    state = await step(page, `${name}, choose`, state, { open: true });
  }

  await dialog.getByRole('textbox', { name: 'Describe the rule in your own words' }).fill('Every Friday, move € 500 from Main account to Savings.');
  state = await step(page, `${name}, sentence`, state, { open: true });
  await press(page, create, how);
  const nameField = dialog.getByRole('textbox', { name: 'Name' });
  await nameField.waitFor();
  state = await step(page, `${name}, Create draft`, state, { open: true });
  assert.equal(await nameField.inputValue(), how === 'key' ? 'Repeat a transfer' : 'Keep a target balance', `${name}: the start does not give the name`);
  assert.equal(await dialog.getByRole('combobox', { name: 'When' }).inputValue(), 'Every Friday', `${name}: the sentence does not fill the fields`);
  assert.ok(state.amount <= 160, `${name}: the Amount field is ${state.amount} px wide, wider than its input`);

  await press(page, dialog.getByRole('button', { name: 'Back' }), how);
  await dialog.getByRole('group', { name: 'Start from' }).waitFor();
  state = await step(page, `${name}, Back`, state, { open: true });
  await press(page, create, how);
  await nameField.waitFor();
  state = await step(page, `${name}, Create draft again`, state, { open: true });
  await press(page, dialog.getByRole('button', { name: 'Create rule' }), how);
  await dialog.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Create rule`, state, { open: false });
  if (how === 'key') assert.equal(state.focus, 'New rule', `${name}: Create rule does not give the focus back to New rule`);

  await press(page, opener, how);
  await dialog.waitFor();
  state = await step(page, `${name}, open again`, state, { open: true });
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Escape`, state, { open: false });
  assert.equal(state.focus, 'New rule', `${name}: Escape does not give the focus back to New rule`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the rule start dialog keeps the focus and the page still through each start, by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set RULE_START=1, or RULE_START=phone' },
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
            await walk(page, `${device}, ${how}, ${motion}`, how, options.viewport.width);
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
