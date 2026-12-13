import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.BOOKMARKS;
const STORY = 'react-appshell-bookmarks--bookmarks';
const HELP = 'Add bookmarks from each page';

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
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = (help) => {
  window.__fixedIds ??= new WeakMap();
  window.__fixedCount ??= 0;
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    const style = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (style.position !== 'fixed' || !r.width || !r.height) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, (window.__fixedCount += 1));
    fixed[window.__fixedIds.get(el)] = [r.left + r.width / 2, style.bottom === 'auto' ? r.top : r.bottom];
  }
  const win = [...document.querySelectorAll('[role="dialog"]')].find((el) => !el.hidden && el.getAttribute('aria-labelledby')
    && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent === help);
  const box = win?.getBoundingClientRect();
  const opener = document.querySelector(innerWidth <= 720 ? '.ui-drawer .ui-nav__help' : '.ui-app__rail .ui-nav__help');
  const at = opener?.getBoundingClientRect();
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    focus: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim() ?? null,
    focusInWindow: Boolean(win?.contains(document.activeElement)),
    window: box && { top: box.top, bottom: box.bottom, left: box.left, right: box.right,
      opacity: getComputedStyle(win).opacity, duration: getComputedStyle(win).transitionDuration,
      fading: win.getAnimations().some((a) => a.transitionProperty === 'opacity'),
      ring: getComputedStyle(win).outlineStyle !== 'none' && parseFloat(getComputedStyle(win).outlineWidth) > 0 },
    covers: Boolean(box && at && box.top < at.bottom && box.bottom > at.top && box.left < at.right && box.right > at.left),
    drawer: Boolean(document.querySelector('.ui-drawer.is-open')),
    width: innerWidth,
    height: innerHeight,
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.getByRole('heading', { level: 1, name: 'Payouts' }).waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

const read = (page) => page.evaluate(readPage, HELP);

function checkRest(name, before, after) {
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
}

async function press(page, locator, how) {
  if (how === 'key') {
    await locator.evaluate((el) => new Promise((done) => {
      const land = () => { el.focus(); if (document.activeElement === el) done(); else requestAnimationFrame(land); };
      land();
    }));
    await page.keyboard.press('Enter');
  } else if (how === 'tap') {
    await locator.tap();
  } else {
    await locator.click();
  }
}

async function walkToggle(page, name, how) {
  const add = page.getByRole('button', { name: 'Add bookmark' });
  const saved = page.getByRole('button', { name: 'Bookmarked. Remove bookmark' });
  let before = await read(page);
  await press(page, add, how);
  await saved.waitFor();
  let after = await read(page);
  checkRest(`${name}, add`, before, after);
  if (how === 'key') assert.equal(after.focus, 'Bookmarked. Remove bookmark', `${name}: the focus left the button after add`);
  before = after;
  await press(page, saved, how);
  const undo = page.getByRole('status').getByRole('button', { name: 'Undo' });
  await undo.waitFor();
  after = await read(page);
  checkRest(`${name}, remove`, before, after);
  if (how === 'key') assert.equal(after.focus, 'Add bookmark', `${name}: the focus left the button after remove`);
  before = after;
  await press(page, undo, how);
  await saved.waitFor();
  checkRest(`${name}, undo`, before, await read(page));
}

async function openHelp(page, how) {
  const before = await read(page);
  if (before.width <= 720) {
    await press(page, page.getByRole('button', { name: 'Menu' }), how);
    await page.waitForFunction(() => document.querySelector('.ui-drawer.is-open')?.contains(document.activeElement));
  }
  const group = before.width <= 720 ? '.ui-drawer' : '.ui-app__rail';
  const opener = page.locator(`${group} .ui-nav__help`);
  await press(page, opener, how);
  await page.locator(`${group} .ui-nav__help-window.is-open`).waitFor();
  const entering = await read(page);
  await page.waitForFunction(() => document.querySelector('.ui-nav__help-window.is-open')?.getAnimations().length === 0);
  return { before, entering, open: await read(page), opener, group };
}

async function walkHelp(page, name, how, motion) {
  const { before, entering, open: shown, opener, group } = await openHelp(page, how);
  if (motion === 'reduce') {
    assert.ok(parseFloat(entering.window.duration) <= 0.0001, `${name}: the window transitions for ${entering.window.duration}`);
  } else {
    assert.equal(parseFloat(entering.window.duration), 0.25, `${name}: the window takes ${entering.window.duration}, not the surface duration`);
    assert.ok(entering.window.fading, `${name}: the window does not fade in`);
  }
  checkRest(`${name}, open`, before, shown);
  assert.equal(shown.window.opacity, '1', `${name}: the open window is at opacity ${shown.window.opacity}`);
  assert.ok(shown.focusInWindow, `${name}: the focus is not in the open window`);
  if (how === 'key') assert.ok(shown.window.ring, `${name}: the window opened by key shows no focus ring`);
  assert.equal(shown.covers, false, `${name}: the window covers How to add`);
  assert.ok(shown.window.top >= 0 && shown.window.bottom <= shown.height + 1
    && shown.window.left >= 0 && shown.window.right <= shown.width + 1, `${name}: the window leaves the view`);
  await page.keyboard.press('Escape');
  const leaving = await read(page);
  if (motion !== 'reduce') {
    assert.ok(leaving.window, `${name}: the window is gone before its exit fade`);
    assert.ok(leaving.window.fading, `${name}: the window does not fade out`);
  }
  await page.locator(`${group} .ui-nav__help-window`).waitFor({ state: 'hidden' });
  const closed = await read(page);
  checkRest(`${name}, Escape`, shown, closed);
  assert.equal(closed.focus, 'How to add', `${name}: the focus is on ${closed.focus} after Escape, not on How to add`);
  assert.equal(closed.drawer, before.width <= 720, `${name}: the first Escape changed the drawer`);
  await press(page, opener, how);
  await page.waitForFunction(() => document.querySelector('.ui-nav__help-window.is-open')?.getAnimations().length === 0);
  const again = await read(page);
  const head = page.locator(`${group} .ui-nav__marks-head`);
  await (how === 'tap' ? head.tap({ position: { x: 4, y: 4 } }) : head.click({ position: { x: 4, y: 4 } }));
  await page.locator(`${group} .ui-nav__help-window`).waitFor({ state: 'hidden' });
  checkRest(`${name}, press outside`, again, await read(page));
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the bookmark button and the How to add window work by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set BOOKMARKS=1, or BOOKMARKS=phone' },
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
          const name = `${device}, ${how}, ${motion}`;
          const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port);
          try {
            await walkToggle(page, name, how);
            await walkHelp(page, name, how, motion);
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
