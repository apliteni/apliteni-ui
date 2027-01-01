import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.ACCOUNT_WINDOW;
const STORY = 'react-accountwindow--playground';
const LONG_STORY = 'react-accountwindow--long-reader';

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
    focus: active === document.body ? 'the page body' : active?.getAttribute('aria-label') ?? active?.textContent?.trim() ?? null,
    shown: Boolean(active?.checkVisibility()),
    oneScreen: Boolean(dialog?.querySelector('.rx-account__back')?.checkVisibility()),
  };
};

async function open(browser, options, port, { story = STORY, theme = 'light' } = {}) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
  await page.getByRole('dialog', { name: 'Account' }).waitFor();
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
  if (shown) {
    assert.ok(after.inDialog, `${name}: the focus left the window for ${after.focus}`);
    assert.ok(after.shown, `${name}: the focus is on a hidden control, ${after.focus}`);
  }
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

async function walk(page, name, how) {
  const dialog = page.getByRole('dialog', { name: 'Account' });
  const row = (label) => dialog.getByRole('navigation', { name: 'Account' }).getByRole('button', { name: label });
  let state = await step(page, `${name}, load`, await read(page), { open: true });
  if (state.oneScreen) {
    await press(page, dialog.getByRole('button', { name: 'Sections' }), how);
    state = await step(page, `${name}, Sections`, state, { open: true });
    assert.equal(state.focus, 'Profile', `${name}: Sections does not give the focus to the marked section`);
    await press(page, row('Security'), how);
    state = await step(page, `${name}, Security`, state, { open: true });
    assert.equal(state.focus, 'Sections', `${name}: a section press does not give the focus to the back button`);
  } else {
    await press(page, row('Security'), how);
    state = await step(page, `${name}, Security`, state, { open: true });
    if (how !== 'tap') assert.equal(state.focus, 'Security', `${name}: a row press moves the focus off the row`);
  }
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  await step(page, `${name}, Escape`, state, { open: false });
}

const readout = (page, name, text) => page.locator('.ui-tip.is-open').evaluateAll((tips, full) => tips.map((tip) => {
  const box = tip.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(tip);
  const words = range.getBoundingClientRect();
  return {
    full: tip.textContent === full,
    inView: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
    wordsInside: words.left >= box.left && words.right <= box.right,
    wrap: getComputedStyle(tip).whiteSpace,
  };
}), text).then((tips) => assert.deepEqual(tips, [{ full: true, inView: true, wordsInside: true, wrap: 'normal' }], `${name}: the readout`));

async function walkReader(page, name, how) {
  const dialog = page.getByRole('dialog', { name: 'Account' });
  let state = await step(page, `${name}, load`, await read(page), { open: true });
  assert.equal(await page.evaluate(() => document.activeElement.labels?.[0]?.textContent), 'Full name',
    `${name}: the window does not open on the first field`);
  if (state.oneScreen) {
    await press(page, dialog.getByRole('button', { name: 'Sections' }), how);
    state = await step(page, `${name}, Sections`, state, { open: true });
  }
  const lines = dialog.locator('.rx-account__line');
  assert.equal(await lines.count(), 2, `${name}: the reader has no name and email`);
  for (const line of await lines.all()) {
    const text = await line.textContent();
    await line.and(page.locator('[tabindex="0"]')).waitFor();
    if (how === 'key') {
      for (let stops = 0; stops < 20 && !(await line.evaluate((el) => el === document.activeElement)); stops += 1) await page.keyboard.press('Tab');
      assert.ok(await line.evaluate((el) => el === document.activeElement), `${name}: Tab does not reach ${text}`);
    } else if (how === 'tap') await line.tap();
    else await line.hover();
    await page.locator('.ui-tip.is-open').waitFor();
    state = await step(page, `${name}, readout of ${text}`, state, { open: true });
    await readout(page, name, text);
    await page.keyboard.press('Escape');
    await page.locator('.ui-tip.is-open').waitFor({ state: 'detached' });
    state = await step(page, `${name}, Escape from ${text}`, state, { open: true });
  }
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  await step(page, `${name}, second Escape`, state, { open: false });
}

const measureRail = () => {
  const width = (el) => el.getBoundingClientRect().width;
  const rail = document.querySelector('.rx-account__rail');
  const style = getComputedStyle(rail);
  return {
    rail: width(rail),
    rows: width(rail.querySelector('.ui-nav')) + ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth']
      .reduce((sum, side) => sum + parseFloat(style[side]), 0),
    lines: [...rail.querySelectorAll('.rx-account__line')].map((el) => ({
      cut: el.scrollWidth > el.clientWidth,
      ellipsis: getComputedStyle(el).textOverflow === 'ellipsis',
      stop: el.tabIndex === 0,
      readout: Boolean(el.closest('.ui-tip-host')),
    })),
  };
};

async function withBrowser(run) {
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS),
    'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
  const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
  let browser = null;
  try {
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
    await run(browser, port);
  } finally {
    await browser?.close();
    serve.kill();
  }
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the account window keeps the focus on a shown control inside it on each device, by key, by pointer and under reduced motion',
  { skip: !mode && 'set ACCOUNT_WINDOW=1, or ACCOUNT_WINDOW=phone' },
  () => withBrowser(async (browser, port) => {
    let walked = 0;
    for (const [device, options] of matrix(pw)) {
      assert.ok(options, `${device}: Playwright has no such device`);
      const runs = [['key', 'no-preference'], [options.hasTouch ? 'tap' : 'click', 'no-preference'], ['click', 'reduce']];
      for (const [how, motion] of runs) {
        for (const [story, steps] of [[STORY, walk], [LONG_STORY, walkReader]]) {
          const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port, { story });
          try {
            await steps(page, `${story}, ${device}, ${how}, ${motion}`, how);
            walked += 1;
          } finally {
            await ctx.close();
          }
        }
      }
    }
    assert.equal(walked, matrix(pw).length * 6, 'a device was not walked');
  }));

test('the navigation column has one width for a short and a long name and email, in both themes',
  { skip: !mode && 'set ACCOUNT_WINDOW=1, or ACCOUNT_WINDOW=phone' },
  () => withBrowser(async (browser, port) => {
    const options = { viewport: { width: 1280, height: 800 } };
    for (const theme of ['light', 'dark']) {
      for (const [story, long] of [[STORY, false], [LONG_STORY, true]]) {
        const { ctx, page } = await open(browser, options, port, { story, theme });
        const { rail, rows, lines } = await page.evaluate(measureRail);
        await ctx.close();
        assert.equal(rail, rows, `${story}, ${theme}: the column is ${rail}px, its rows and padding are ${rows}px`);
        assert.deepEqual(lines, Array(2).fill({ cut: long, ellipsis: true, stop: long, readout: long }), `${story}, ${theme}: the lines`);
      }
    }
  }));
