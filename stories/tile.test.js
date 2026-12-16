import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.TILE_WALK;
const STORY = 'react-tile--group';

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
  const tiles = [...document.querySelectorAll('.ui-tile')];
  const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    inDialog: Boolean(dialog?.contains(active)),
    focus: active?.closest('.ui-tile') ? active.querySelector('.ui-tile__name').textContent : active?.textContent?.trim() ?? null,
    columns: new Set(tiles.map((tile) => Math.round(tile.getBoundingClientRect().left))).size,
    shortest: Math.min(...tiles.map((tile) => tile.getBoundingClientRect().height)),
    covered: tiles.some((tile) => {
      const on = tile.querySelector('.ui-tile__on');
      if (!on) return false;
      const badge = on.getBoundingClientRect();
      return [...tile.querySelectorAll('.ui-tile__glyph, .ui-tile__name, .ui-tile__line')].some((part) => overlaps(badge, part.getBoundingClientRect()));
    }),
    outside: tiles.some((tile) => {
      const box = tile.getBoundingClientRect();
      return [...tile.querySelectorAll('.ui-tile__on, .ui-tile__name, .ui-tile__line')]
        .some((part) => { const r = part.getBoundingClientRect(); return r.left < box.left || r.right > box.right; });
    }),
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-tile').first().waitFor();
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
  assert.equal(after.covered, false, `${name}: the On badge covers a part of its tile`);
  assert.equal(after.outside, false, `${name}: a part of a tile runs past its edge`);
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

async function walk(page, name, how, width, forced) {
  const off = page.getByRole('button', { name: 'Payment reminders Email a client before an invoice is due.', exact: true });
  const on = page.getByRole('button', { name: 'Payment reminders On Email a client before an invoice is due.', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Payment reminders' });
  let state = await step(page, `${name}, load`, await read(page), { open: false });
  assert.equal(state.columns, width > 860 ? 3 : width > 560 ? 2 : 1, `${name}: the tiles stand in ${state.columns} columns`);
  assert.ok(state.shortest >= 44, `${name}: a tile is ${state.shortest} px high, under 44`);
  assert.equal(await page.getByRole('button', { name: /^Receipt matching / }).isDisabled(), true, `${name}: the tile with a reason is enabled`);

  if (how === 'key') {
    await page.keyboard.press('Tab');
    state = await step(page, `${name}, Tab`, state, { open: false });
    assert.equal(state.focus, 'Payment reminders', `${name}: Tab does not reach the first tile`);
    await page.keyboard.press('Tab');
    state = await step(page, `${name}, Tab 2`, state, { open: false });
    assert.equal(state.focus, 'Recurring invoices', `${name}: Tab does not reach the second tile`);
    await page.keyboard.press('Shift+Tab');
    state = await step(page, `${name}, Shift+Tab`, state, { open: false });
  }

  if (forced) {
    await off.scrollIntoViewIfNeeded();
    const box = await off.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    const outlined = await off.evaluate((tile) => new Promise((done) => {
      const end = performance.now() + 1000;
      const look = () => {
        const style = getComputedStyle(tile);
        if (style.outlineStyle === 'solid' && style.outlineWidth === '2px' && style.outlineOffset === '-4px') done(true);
        else if (performance.now() > end) done(`${style.outlineStyle} ${style.outlineWidth} ${style.outlineOffset}`);
        else requestAnimationFrame(look);
      };
      look();
    }));
    assert.equal(outlined, true, `${name}: a held tile shows no Highlight outline in forced colours`);
    assert.ok(['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(await off.evaluate((tile) => getComputedStyle(tile).transform)), `${name}: a held tile shrinks under reduced motion`);
    await page.mouse.up();
  } else {
    await press(page, off, how);
  }
  await dialog.waitFor();
  state = await step(page, `${name}, open`, state, { open: true });
  for (let n = 0; n < 5; n += 1) {
    await page.keyboard.press('Tab');
    state = await step(page, `${name}, Tab in dialog ${n + 1}`, state, { open: true });
  }
  await dialog.getByRole('spinbutton', { name: 'Days before the due date' }).fill('5');
  state = await step(page, `${name}, days`, state, { open: true });
  await press(page, dialog.getByRole('button', { name: 'Turn on' }), how);
  await dialog.waitFor({ state: 'detached' });
  await on.waitFor();
  await page.getByText('Payment reminders is on').waitFor();
  state = await step(page, `${name}, Turn on`, state, { open: false });
  if (how === 'key') assert.equal(state.focus, 'Payment reminders', `${name}: Turn on does not give the focus back to the tile`);

  await press(page, on, how);
  await dialog.waitFor();
  state = await step(page, `${name}, open again`, state, { open: true });
  assert.equal(await dialog.getByRole('button', { name: 'Turn off' }).count(), 1, `${name}: the setup of an On tile does not offer Turn off`);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Escape`, state, { open: false });
  assert.equal(await on.count(), 1, `${name}: Escape changed the rule`);
  assert.equal(state.focus, 'Payment reminders', `${name}: Escape does not give the focus back to the tile`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a tile opens its setup and keeps the focus and the page still, by key, by pointer and under reduced motion with forced colours on each device',
  { skip: !mode && 'set TILE_WALK=1, or TILE_WALK=phone' },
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
        const runs = [['key', 'no-preference'], [options.hasTouch ? 'tap' : 'click', 'no-preference'], ['click', 'reduce', 'active']];
        for (const [how, motion, forced = 'none'] of runs) {
          const { ctx, page } = await open(browser, { ...options, reducedMotion: motion, forcedColors: forced }, port);
          try {
            await walk(page, `${device}, ${how}, ${motion}, forced colours ${forced}`, how, options.viewport.width, forced === 'active');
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
