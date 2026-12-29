import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.STEP_FORM;
const STORY = 'react-step-form--middle';
const WORKERS = 4;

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

const matrix = (pw) => (mode === 'phone' ? SIZES.slice(0, 2) : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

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
  const form = document.querySelector('.ui-step-form');
  const active = document.activeElement;
  const bar = form.querySelector('.ui-step-form__bar').getBoundingClientRect();
  const fill = form.querySelector('.ui-step-form__fill').getBoundingClientRect();
  const target = (el) => {
    const r = el.getBoundingClientRect();
    const after = getComputedStyle(el, '::after');
    return Math.min(Math.max(r.width, parseFloat(after.width) || 0), Math.max(r.height, parseFloat(after.height) || 0));
  };
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    inForm: form.contains(active) && active.checkVisibility({ visibilityProperty: true }) && !active.closest('[inert]'),
    focus: active?.textContent?.trim() || active?.tagName,
    line: form.querySelector('.ui-step-form__meta').textContent,
    filled: (fill.right - bar.left) / bar.width,
    coarse: matchMedia('(pointer: coarse)').matches,
    targets: [...form.querySelectorAll('button')].filter((el) => el.checkVisibility({ visibilityProperty: true })).map(target),
  };
};

const running = () => document.getAnimations().filter((a) => a.playState === 'running' && !a.effect.target.closest('.ui-btn__dots'))
  .map((a) => [a.transitionProperty ?? a.animationName ?? 'height', a.effect.getTiming().duration, a.effect.target.className]);

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-step-form').waitFor();
  const atLoad = await page.evaluate((read) => new Function(`return (${read})()`)()
    .filter(([, , name]) => String(name).includes('ui-step-form') || String(name).includes('ui-crossfade')), String(running));
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => {
    window.__moves = [];
    window.__firstFrames = [];
    document.addEventListener('focusin', ({ target }) => {
      const panel = target.matches('.ui-card__title') && target.closest('.ui-step-form__panel');
      if (panel) window.__firstFrames.push(getComputedStyle(panel).opacity);
    });
    document.addEventListener('click', () => { window.__pressed = performance.now(); }, true);
    document.addEventListener('transitionrun', (event) => {
      const [move] = event.target.getAnimations().filter((a) => a.transitionProperty === event.propertyName);
      window.__moves.push([event.propertyName, move?.effect.getTiming().duration, event.target.className]);
    });
  });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page, atLoad };
}

async function step(page, name, before, { focus = true } = {}) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity)
    && !document.querySelector('.ui-step-form__panel--out, .ui-crossfade__out'));
  const after = await page.evaluate(readPage);
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before?.fixed ?? {})) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
  if (focus) assert.ok(after.inForm, `${name}: the focus is on ${after.focus}, not on a shown control in the form`);
  if (after.coarse) assert.ok(after.targets.every((side) => side >= 44), `${name}: a target is ${Math.min(...after.targets)} px, under 44`);
  return after;
}

async function press(page, label, how) {
  const button = page.getByRole('button', { name: label, exact: true });
  if (how === 'key') {
    await button.focus();
    await page.keyboard.press('Enter');
  } else if (how === 'tap') await button.tap();
  else await button.click();
}

const near = (value, want, name) => assert.ok(Math.abs(value - want) < 0.01, `${name}: the bar is ${value} full, not ${want}`);

async function walk(page, name, how, reduced) {
  let state = await step(page, `${name}, load`, null, { focus: false });
  assert.equal(state.line, 'Step 2 of 3', name);
  near(state.filled, 1 / 3, `${name}, load`);

  const url = page.getByRole('textbox', { name: 'Product URL' });
  await url.fill('');
  state = await step(page, `${name}, block`, state);
  assert.equal(state.line, 'Step 2 of 3Blocked', name);
  assert.ok(await page.getByRole('button', { name: 'Continue' }).isDisabled(), `${name}: Continue works on a blocked step`);
  await url.fill('https://cedar.example');
  state = await step(page, `${name}, unblock`, state);

  await press(page, 'Continue', how);
  await page.getByRole('heading', { name: 'Review' }).waitFor();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const moves = await page.evaluate(() => window.__moves);
  if (reduced) assert.deepEqual(moves, [], `${name}: reduced motion leaves a transition`);
  else assert.ok(moves.some(([what, ms, at]) => what === 'transform' && ms === 250 && at === 'ui-step-form__fill'), `${name}: the bar does not slide in 250ms: ${JSON.stringify(moves)}`);
  state = await step(page, `${name}, Continue`, state);
  assert.deepEqual([state.line, state.focus], ['Step 3 of 3', 'Review'], name);
  near(state.filled, 2 / 3, `${name}, Continue`);

  await page.keyboard.press('Escape');
  state = await step(page, `${name}, Escape`, state);
  assert.deepEqual([state.line, state.focus], ['Step 3 of 3', 'Review'], `${name}: Escape changed the step`);

  await press(page, 'Back', how);
  state = await step(page, `${name}, Back`, state);
  assert.deepEqual([state.line, state.focus], ['Step 2 of 3', 'Access'], name);
  near(state.filled, 1 / 3, `${name}, Back`);

  await press(page, 'Continue', how);
  state = await step(page, `${name}, Continue again`, state);
  // Why: Chromium counts a second tap in the same place within 500ms as a double tap, and the form ignores one on its final action.
  await page.waitForFunction(() => performance.now() - window.__pressed > 600);
  await press(page, 'Create', how);
  await page.locator('.ui-step-form [aria-busy="true"]').waitFor();
  assert.ok(await page.getByRole('button', { name: 'Back' }).isDisabled(), `${name}: Back works while the final action runs`);
  await page.getByRole('heading', { name: 'Product created' }).waitFor();
  state = await step(page, `${name}, Done`, state);
  assert.deepEqual([state.line, state.focus, state.targets], ['Step 3 of 3Done', 'Product created', []], name);
  near(state.filled, 1, `${name}, Done`);
  const firstFrames = await page.evaluate(() => window.__firstFrames);
  assert.deepEqual(firstFrames, Array(4).fill(reduced ? '1' : '0'), `${name}: the opacity of each new step when it takes the focus`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the step form blocks, continues, goes back and finishes with the focus in the form and the page still, by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set STEP_FORM=1, or STEP_FORM=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    const jobs = matrix(pw).flatMap(([device, options]) => {
      assert.ok(options, `${device}: Playwright has no such device`);
      return [['key', false], [options.hasTouch ? 'tap' : 'click', false], ['key', true]].map(([how, reduced]) => ({ device, options, how, reduced }));
    });
    const total = jobs.length;
    let browser = null;
    let walked = 0;
    const work = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { device, options, how, reduced } = job;
        const name = `${device}, ${how}${reduced ? ', reduced motion' : ''}`;
        const { ctx, page, atLoad } = await open(browser, { ...options, reducedMotion: reduced ? 'reduce' : 'no-preference', forcedColors: reduced ? 'active' : 'none' }, port);
        try {
          assert.deepEqual(atLoad, [], `${name}: something moves at the load`);
          await walk(page, name, how, reduced);
          walked += 1;
        } finally { await ctx.close(); }
      }
    };
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      await Promise.all(Array.from({ length: WORKERS }, work));
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.equal(walked, total, 'a device was not walked');
  });
