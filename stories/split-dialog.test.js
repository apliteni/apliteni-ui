import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.SPLIT_DIALOG;
const STORY = 'react-modal--explanation-laptop';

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
  const box = (selector) => dialog?.querySelector(selector)?.getBoundingClientRect().toJSON() ?? null;
  const type = (selector) => {
    const style = dialog && getComputedStyle(dialog.querySelector(selector));
    return style && [style.fontSize, style.fontWeight, style.color];
  };
  const layer = (button) => {
    const style = getComputedStyle(button, '::after');
    const r = button.getBoundingClientRect();
    const [w, h] = style.content === 'none' ? [0, 0] : [parseFloat(style.width), parseFloat(style.height)];
    return Math.min(Math.max(r.width, w), Math.max(r.height, h));
  };
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    inDialog: Boolean(dialog?.contains(active)),
    focus: active?.getAttribute('aria-label') ?? active?.textContent?.trim() ?? null,
    ring: (() => {
      if (!active || active === document.body) return null;
      const style = getComputedStyle(active);
      const r = active.getBoundingClientRect();
      const out = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
      return [r.left - out, r.top - out, innerWidth - r.right - out, innerHeight - r.bottom - out];
    })(),
    coarse: matchMedia('(pointer: coarse)').matches,
    text: box('.rx-modal__text'),
    art: box('.rx-modal__art'),
    foot: box('.rx-modal__foot'),
    inside: dialog ? dialog.querySelector('.rx-modal__body').scrollWidth <= dialog.querySelector('.rx-modal__body').clientWidth : null,
    label: dialog ? type('.ui-kv dt') : null,
    value: dialog ? type('.ui-kv dd') : null,
    layers: dialog ? [...dialog.querySelectorAll('button')].map(layer) : [],
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.getByRole('dialog', { name: 'How payouts work' }).waitFor();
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

function checkSplit(name, state, width) {
  const { text, art, foot } = state;
  if (width <= 720) {
    assert.ok(art.top >= text.bottom - 1 && foot.top >= art.bottom - 1, `${name}: the picture is not below the text and above the action`);
  } else {
    assert.ok(art.left >= text.right - 1 && art.left >= foot.right - 1, `${name}: the picture is not beside the text and the action`);
    assert.ok(Math.abs(art.top - text.top) <= 1 && Math.abs(art.bottom - foot.bottom) <= 1, `${name}: the picture does not fill the height of its half`);
  }
  assert.equal(state.inside, true, `${name}: the body scrolls sideways`);
  assert.deepEqual(state.label.slice(0, 2), ['13px', '500'], `${name}: a label is not in the label rank`);
  assert.equal(state.value[1], '600', `${name}: a value is not semibold`);
  assert.notEqual(state.label[0], state.value[0], `${name}: a label and its value have one size`);
  assert.notEqual(state.label[2], state.value[2], `${name}: a label and its value have one ink`);
  if (state.coarse) assert.ok(state.layers.every((side) => Math.round(side) >= 44), `${name}: a button's tap layer is ${Math.min(...state.layers)} px, under 44`);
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

async function walk(page, name, how, width) {
  const dialog = page.getByRole('dialog', { name: 'How payouts work' });
  const opener = page.getByRole('button', { name: 'How payouts work', exact: true });
  let state = await step(page, `${name}, load`, await read(page), { open: true });
  checkSplit(`${name}, load`, state, width);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Escape at load`, state, { open: false });

  await press(page, opener, how);
  await dialog.waitFor();
  state = await step(page, `${name}, open`, state, { open: true });
  checkSplit(`${name}, open`, state, width);
  assert.equal(state.focus, 'Got it', `${name}: the action does not take the focus`);
  if (how === 'key') {
    for (const [n, key] of ['Tab', 'Tab', 'Tab', 'Shift+Tab'].entries()) {
      await page.keyboard.press(key);
      state = await step(page, `${name}, ${key} ${n + 1}`, state, { open: true });
    }
  }
  await press(page, dialog.getByRole('button', { name: 'Got it' }), how);
  await dialog.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Got it`, state, { open: false });
  if (how === 'key') {
    assert.equal(state.focus, 'How payouts work', `${name}: Got it does not give the focus back to the opener`);
    assert.ok(state.ring.every((room) => room >= 0), `${name}: the viewport cuts the focus ring of the opener (${state.ring.join(', ')})`);
  }

  await press(page, opener, how);
  await dialog.waitFor();
  state = await step(page, `${name}, open again`, state, { open: true });
  await press(page, dialog.getByRole('button', { name: 'Close' }), how);
  await dialog.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Close`, state, { open: false });

  await press(page, opener, how);
  await dialog.waitFor();
  state = await step(page, `${name}, open a third time`, state, { open: true });
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Escape`, state, { open: false });
  assert.equal(state.focus, 'How payouts work', `${name}: Escape does not give the focus back to the opener`);
  assert.ok(state.ring.every((room) => room >= 0), `${name}: the viewport cuts the focus ring of the opener (${state.ring.join(', ')})`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the split dialog keeps its picture place, its type and the focus on each device, by key, by pointer and under reduced motion',
  { skip: !mode && 'set SPLIT_DIALOG=1, or SPLIT_DIALOG=phone' },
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
