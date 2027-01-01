import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageRules, pageScript } from '../scripts/lib/kit-rules.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const evidence = path.join(root, 'ui-evidence');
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

function record(part) {
  const file = path.join(evidence, 'report.json');
  mkdirSync(evidence, { recursive: true });
  const report = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  writeFileSync(file, `${JSON.stringify({ ...report, accountWindow: { ...report.accountWindow, ...part } }, null, 2)}\n`);
}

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

const readPlace = () => {
  const edges = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
  const meet = (a, b) => a.left < b.right - 0.01 && a.right > b.left + 0.01 && a.top < b.bottom - 0.01 && a.bottom > b.top + 0.01;
  const tip = edges(document.querySelector('.ui-tip.is-open'));
  const lines = [...document.querySelectorAll('.rx-account__line')].map(edges);
  const top = Math.min(...lines.map((line) => line.top));
  const edge = 8;
  return {
    side: tip.bottom <= top ? 'above' : tip.top >= Math.max(...lines.map((line) => line.bottom)) ? 'below' : 'over the lines',
    roomAbove: top - edge >= tip.bottom - tip.top + edge,
    covered: lines.filter((line) => meet(tip, line)).length,
  };
};

const readRing = () => {
  const on = document.activeElement;
  const style = getComputedStyle(on);
  const reach = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
  const box = on.getBoundingClientRect();
  const other = [...document.querySelectorAll('.rx-account__line')].find((line) => line !== on).getBoundingClientRect();
  const cross = Math.min(box.bottom + reach, other.bottom) - Math.max(box.top - reach, other.top);
  return { ring: `${style.outlineStyle} ${style.outlineWidth}`, crosses: Math.max(0, Math.round(cross * 100) / 100) };
};

const readTargets = () => [...document.querySelectorAll('.rx-account__line')].map((line) => {
  const box = line.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const hit = (left, top) => document.elementFromPoint(left, top) === line;
  const count = (from, to, at) => { let n = 0; for (let p = from + 0.25; p < to; p += 0.5) if (at(p)) n += 1; return n / 2; };
  return { width: count(box.left - 30, box.right + 30, (left) => hit(left, box.top + box.height / 2)),
    height: count(box.top - 30, box.bottom + 30, (top) => hit(x, top)) };
});

const settled = (page) => page.waitForFunction(() => document.fonts.status === 'loaded'
  && document.getAnimations().every((a) => a.playState !== 'running'));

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
  assert.deepEqual(await dialog.locator('input').evaluateAll((fields) => fields.slice(0, 2).map((field) => field.value)),
    await dialog.locator('.rx-account__line').allTextContents(), `${name}: the form and the navigation name two readers`);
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
    const { side, roomAbove, covered } = await page.evaluate(readPlace);
    assert.deepEqual([side, covered], [roomAbove ? 'above' : 'below', 0], `${name}: the place of the readout of ${text}`);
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
    const walked = [];
    for (const [device, options] of matrix(pw)) {
      assert.ok(options, `${device}: Playwright has no such device`);
      const runs = [['key', 'no-preference'], [options.hasTouch ? 'tap' : 'click', 'no-preference'], ['click', 'reduce']];
      for (const [how, motion] of runs) {
        for (const [story, steps] of [[STORY, walk], [LONG_STORY, walkReader]]) {
          const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port, { story });
          try {
            await steps(page, `${story}, ${device}, ${how}, ${motion}`, how);
            walked.push({ story, device, how, motion, result: 'pass' });
          } finally {
            await ctx.close();
          }
        }
      }
    }
    assert.equal(walked.length, matrix(pw).length * 6, 'a device was not walked');
    record({ walk: walked });
  }));

test('the navigation column has one width for a short and a long name and email, at 820 and 1280, in both themes',
  { skip: !mode && 'set ACCOUNT_WINDOW=1, or ACCOUNT_WINDOW=phone' },
  () => withBrowser(async (browser, port) => {
    const columns = [];
    for (const [width, height] of [[820, 1180], [1280, 800]]) for (const theme of ['light', 'dark']) {
      for (const [story, long] of [[STORY, false], [LONG_STORY, true]]) {
        const { ctx, page } = await open(browser, { viewport: { width, height } }, port, { story, theme });
        const { rail, rows, lines } = await page.evaluate(measureRail);
        await ctx.close();
        columns.push({ width, theme, story, column: rail, rows });
        assert.equal(rail, rows, `${story}, ${width}, ${theme}: the column is ${rail}px, its rows and padding are ${rows}px`);
        assert.deepEqual(lines, Array(2).fill({ cut: long, ellipsis: true, stop: long, readout: long }), `${story}, ${width}, ${theme}: the lines`);
      }
    }
    record({ columns });
  }));

const CROSSING = '.rx-account__line:focus-visible { outline-offset: 2px !important }';
const COVERING = '.ui-tip.is-open { translate: -50% 0 !important }';

async function refused(page, css, read) {
  const style = await page.addStyleTag({ content: css });
  const value = await page.evaluate(read);
  await style.evaluate((el) => el.remove());
  return value;
}

test('a cut line opens its readout clear of both lines, and its ring and its target stay clear of the other line',
  { skip: !mode && 'set ACCOUNT_WINDOW=1, or ACCOUNT_WINDOW=phone' },
  () => withBrowser(async (browser, port) => {
    const reader = [];
    for (const [width, height, side] of [[390, 844, 'below'], [820, 1180, 'above'], [1280, 800, 'above']]) for (const theme of ['light', 'dark']) {
      const name = `${width}x${height}, ${theme}`;
      const { ctx, page } = await open(browser, { viewport: { width, height }, reducedMotion: 'reduce' }, port, { story: LONG_STORY, theme });
      const shoot = (state) => page.screenshot({ path: path.join(evidence, `${LONG_STORY}--${state}--${width}x${height}--${theme}.png`) });
      const dialog = page.getByRole('dialog', { name: 'Account' });
      if (width <= 560) {
        await dialog.getByRole('button', { name: 'Sections' }).click();
        await settled(page);
        await shoot('sections');
      }
      await dialog.locator('.rx-account__line[tabindex="0"]').nth(1).waitFor();
      await settled(page);
      const targets = await page.evaluate(readTargets);
      for (const { width: w, height: h } of targets) assert.ok(w >= 24 && h >= 24, `${name}: a line has a target of ${w}x${h}px`);
      await page.keyboard.press('Shift');
      const lines = [];
      for (const line of ['name', 'email']) {
        await dialog.locator(`.rx-account__${line}`).focus();
        await page.locator('.ui-tip.is-open').waitFor();
        await settled(page);
        const place = await page.evaluate(readPlace);
        assert.deepEqual([place.side, place.covered], [side, 0], `${name}: the place of the readout of the ${line}`);
        if (line === 'name') assert.ok((await refused(page, COVERING, readPlace)).covered, `${name}: the check did not refuse a readout over a line`);
        await shoot(`readout-${line}`);
        await page.keyboard.press('Escape');
        await page.locator('.ui-tip.is-open').waitFor({ state: 'detached' });
        const ring = await page.evaluate(readRing);
        assert.deepEqual(ring, { ring: 'solid 2px', crosses: 0 }, `${name}: the ring of the ${line}`);
        assert.ok((await refused(page, CROSSING, readRing)).crosses > 0, `${name}: the check did not refuse a ring over the other line`);
        await shoot(`focus-${line}`);
        lines.push({ line, side: place.side, ...ring });
      }
      const panel = await dialog.evaluate((el) => {
        el.focus();
        const style = getComputedStyle(el);
        const reach = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
        const box = el.getBoundingClientRect();
        return { ring: `${style.outlineStyle} ${style.outlineWidth}`,
          whole: box.left >= reach && box.top >= reach && box.right + reach <= innerWidth && box.bottom + reach <= innerHeight };
      });
      assert.deepEqual(panel, { ring: 'solid 2px', whole: true }, `${name}: the ring of the window`);
      await shoot('focus-window');
      await page.evaluate(pageScript());
      const contrast = (await page.evaluate((rules) => window.kitRules.measure(rules), pageRules()))['ring-contrast']
        .filter(({ target }) => /rx-modal|rx-account__line/.test(target));
      assert.equal(contrast.length, 3, `${name}: the rings of the window and of both lines were not all measured`);
      for (const { target, value } of contrast) assert.ok(value >= 3, `${name}: the ring of ${target} is ${value}:1`);
      await ctx.close();
      reader.push({ width, height, theme, targets, lines, panel, contrast });
    }
    record({ reader });
  }));
