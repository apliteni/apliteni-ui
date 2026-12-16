import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.PAYOUT_SETUP;
const STORY = 'apps-payout-setup--laptop';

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
    if (style.position !== 'fixed' || style.visibility === 'hidden' || !r.width || !r.height) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, (window.__fixedCount += 1));
    fixed[window.__fixedIds.get(el)] = [r.left, r.top];
  }
  const steps = document.querySelector('ol[aria-label="Setup steps"]');
  const wizard = steps.closest('.ui-wizard');
  const card = wizard.closest('.ui-card');
  const pad = getComputedStyle(card);
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
  };
  const target = (el) => {
    const r = el.getBoundingClientRect();
    const after = getComputedStyle(el, '::after');
    return Math.min(Math.max(r.width, parseFloat(after.width) || 0), Math.max(r.height, parseFloat(after.height) || 0));
  };
  const active = document.activeElement;
  const lines = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
  };
  const check = [...document.querySelectorAll('.ui-wizard-check')].find((el) => el.getClientRects().length > 0);
  const panel = [...wizard.querySelectorAll('.ui-wizard__panel')].find((el) => el.getClientRects().length > 0);
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    steps: box(wizard),
    inner: { left: card.getBoundingClientRect().left + parseFloat(pad.paddingLeft), right: card.getBoundingClientRect().right - parseFloat(pad.paddingRight) },
    facts: panel && {
      terms: [...panel.querySelectorAll(':scope > .ui-kv dt')].map((el) => el.textContent),
      wrapped: [...panel.querySelectorAll(':scope > .ui-kv :is(dt, dd)')].filter((el) => lines(el) > 1).map((el) => el.textContent),
    },
    inSteps: Boolean(steps.contains(active)),
    focus: active?.getAttribute('aria-label') ?? active?.textContent?.trim() ?? null,
    open: [...steps.querySelectorAll('[aria-expanded="true"]')].map((el) => el.getAttribute('aria-label')),
    current: [...steps.querySelectorAll('[aria-current="step"]')].map((el) => el.getAttribute('aria-label')),
    coarse: matchMedia('(pointer: coarse)').matches,
    check: check && {
      width: check.getBoundingClientRect().width,
      right: check.getBoundingClientRect().right,
      panel: check.closest('.ui-wizard__panel').getBoundingClientRect().right,
      edits: [...check.querySelectorAll('.ui-wizard-check__lead > .ui-btn')].map((el) => el.getBoundingClientRect().right),
      wrapped: [...check.querySelectorAll('.ui-wizard-check__name, dt, dd, .ui-btn__label')].filter((el) => lines(el) > 1).map((el) => el.textContent),
    },
    targets: [...wizard.querySelectorAll('button:not(:disabled)')].filter((el) => el.getClientRects().length > 0).map(target),
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-app__main h1').waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

const read = (page) => page.evaluate(readPage);

async function step(page, name, before, { within }) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  const after = await read(page);
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
  if (within) assert.ok(after[within], `${name}: the focus is not ${within}`);
  if (after.coarse) assert.ok(after.targets.every((side) => side >= 44), `${name}: a target is ${Math.min(...after.targets)} px, under 44`);
  return after;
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

const BLOCKED = '3. Identity check, Blocked, step 3 of 4';
const WAITING = '3. Identity check, Waiting for provider, step 3 of 4';
const CHECK = '4. Check, To do, step 4 of 4';
const CHECKING = '4. Check, Current, step 4 of 4';
const BUSINESS = '1. Business, Current, step 1 of 4';

async function walk(page, name, how) {
  let state = await step(page, `${name}, load`, await read(page), {});
  assert.ok(Math.abs(state.steps.left - state.inner.left) <= 1 && Math.abs(state.steps.right - state.inner.right) <= 1,
    `${name}: the steps do not take the full width of the card`);
  assert.deepEqual(state.open, ['2. Bank account, Current, step 2 of 4'], `${name}: the current step is not open at the load`);

  await press(page, page.getByRole('button', { name: BLOCKED }), how);
  state = await step(page, `${name}, open the blocked step`, state, { within: 'inSteps' });
  await press(page, page.getByRole('button', { name: 'Upload' }), how);
  await page.getByRole('button', { name: WAITING }).waitFor();
  state = await step(page, `${name}, Upload`, state, { within: 'inSteps' });
  assert.deepEqual(state.open, [WAITING], `${name}: the identity check is not open and waiting after Upload`);
  assert.equal(state.focus, WAITING, `${name}: the focus did not go to the open step after Upload`);
  assert.deepEqual(state.facts, { terms: ['Sent', 'Reference'], wrapped: [] }, `${name}: the waiting step does not show Sent and Reference on one line each`);

  await page.keyboard.press('Escape');
  state = await step(page, `${name}, Escape`, state, { within: 'inSteps' });
  assert.deepEqual(state.open, [WAITING], `${name}: Escape changed the open step`);

  await press(page, page.getByRole('button', { name: CHECK }), how);
  state = await step(page, `${name}, open the check`, state, { within: 'inSteps' });
  assert.deepEqual([state.open, state.current], [[CHECKING], [CHECKING]], `${name}: the open step and the current step differ in the check`);
  assert.deepEqual(state.check.wrapped, [], `${name}: a name, label or value of the check takes two lines`);
  assert.ok(Math.abs(state.check.right - state.check.panel) <= 1, `${name}: the check does not fill its panel`);
  if (state.check.width <= 560) {
    assert.ok(state.check.edits.every((right) => Math.abs(right - state.check.right) <= 1), `${name}: an Edit is not on the right edge of the check`);
  }
  await press(page, page.getByRole('button', { name: 'Edit Business' }), how);
  await page.getByRole('button', { name: BUSINESS }).waitFor();
  state = await step(page, `${name}, Edit Business`, state, { within: 'inSteps' });
  assert.deepEqual([state.open, state.current], [[BUSINESS], [BUSINESS]], `${name}: Edit Business did not open the Business step as the current step`);
  assert.equal(state.focus, BUSINESS, `${name}: the focus did not go to the Business step after Edit`);
  await press(page, page.getByRole('button', { name: 'Return to check' }), how);
  await page.getByRole('button', { name: CHECKING }).waitFor();
  state = await step(page, `${name}, Return to check`, state, { within: 'inSteps' });
  assert.deepEqual([state.open, state.current, state.focus], [[CHECKING], [CHECKING], CHECKING], `${name}: Return to check did not open the check with the focus on its step`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the payout setup keeps the steps at the full card width, the provider details in the waiting step, the focus in the steps and the page still, by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set PAYOUT_SETUP=1, or PAYOUT_SETUP=phone' },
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
