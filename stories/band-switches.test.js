import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.BAND_SWITCHES;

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
  const shown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const control = [...document.querySelectorAll('.ui-react-app__control')].find(shown);
  const drawer = [...document.querySelectorAll('[role="dialog"]')].find(shown);
  const panel = document.querySelector('.ui-dropdown.open .ui-dropdown__panel, .ui-dropdown.open [role="listbox"]');
  const active = document.activeElement;
  const layer = (el) => {
    const after = getComputedStyle(el, '::after');
    return Math.min(parseFloat(after.width) || 0, parseFloat(after.height) || 0);
  };
  const targets = control ? [...control.querySelectorAll('.ui-seg button, .ui-dropdown__trigger')] : [];
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    drawer: Boolean(drawer),
    inDrawer: Boolean(drawer?.contains(active)),
    inPanel: Boolean(panel?.contains(active)),
    inControl: Boolean(control?.contains(active)),
    focus: active?.getAttribute('aria-label') ?? active?.textContent?.trim() ?? null,
    title: document.querySelector('.ui-app__main h1')?.textContent ?? null,
    coarse: matchMedia('(pointer: coarse)').matches,
    tiles: targets.filter((el) => el.matches('.ui-seg button')).map((el) => {
      const r = el.getBoundingClientRect();
      return [el.textContent, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)];
    }),
    layers: targets.map(layer),
    rowGap: control?.querySelector('.ui-seg') ? parseFloat(getComputedStyle(control.querySelector('.ui-seg')).rowGap) : null,
  };
};

async function open(browser, options, port, story) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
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
  return after;
}

async function press(page, locator, how, key = 'Enter') {
  if (how === 'key') {
    await locator.focus();
    await page.keyboard.press(key);
  } else if (how === 'tap') {
    await locator.tap();
  } else {
    await locator.click();
  }
}

const visible = (locator) => locator.filter({ visible: true }).first();

async function openMenu(page, name, how, state) {
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  if (!await menu.isVisible()) return { phone: false, state };
  await press(page, menu, how);
  await page.getByRole('dialog').waitFor();
  return { phone: true, state: await step(page, `${name}, Menu`, state, { within: 'inDrawer' }) };
}

function checkTargets(name, state) {
  if (!state.coarse) return;
  assert.ok(state.layers.length > 0, `${name}: no switch was measured`);
  assert.ok(state.layers.every((side) => side >= 44), `${name}: a switch tap layer is ${Math.min(...state.layers)} px, under 44`);
  if (state.rowGap != null) assert.ok(state.rowGap >= 20, `${name}: the tile rows stand ${state.rowGap} px apart, under 20`);
}

async function walkProducts(page, name, how) {
  let state = await step(page, `${name}, load`, await read(page), {});
  const opened = await openMenu(page, name, how, state);
  state = opened.state;
  checkTargets(name, state);
  const group = visible(page.getByRole('radiogroup', { name: 'Product' }));
  assert.deepEqual(state.tiles.map(([label]) => label), ['Banking', 'Invoices', 'Payroll, new'], `${name}: the tiles are not the 3 products`);
  const [first, second, third] = state.tiles;
  assert.ok(first[2] === second[2] && third[2] > first[2], `${name}: the third tile does not take the second line`);

  await press(page, how === 'key' ? group.getByRole('radio', { name: 'Banking' }) : group.getByRole('radio', { name: /^Payroll/ }), how, 'ArrowLeft');
  if (opened.phone) await page.getByRole('dialog').waitFor({ state: 'detached' });
  state = await step(page, `${name}, Payroll`, state, opened.phone ? {} : { within: 'inControl' });
  assert.equal(state.title, 'Payroll', `${name}: the page does not show Payroll`);
  if (opened.phone) {
    assert.equal(state.drawer, false, `${name}: a product pick does not close the drawer`);
    assert.equal(state.focus, 'Menu', `${name}: the focus is not on Menu after the pick`);
    state = (await openMenu(page, name, how, state)).state;
  }
  assert.deepEqual(state.tiles.map(([label]) => label), ['Banking', 'Invoices', 'Payroll'], `${name}: Payroll is still new after the open`);
  assert.deepEqual(state.tiles.map((tile) => tile.slice(1)), [first, second, third].map((tile) => tile.slice(1)), `${name}: a tile moved when the new dot went`);
  if (opened.phone) {
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    state = await step(page, `${name}, Escape`, state, {});
    assert.equal(state.focus, 'Menu', `${name}: Escape does not give the focus back to Menu`);
    state = (await openMenu(page, name, how, state)).state;
    await press(page, page.getByRole('dialog').getByRole('button', { name: /^Signed in as/ }), how);
    await page.getByRole('menuitem', { name: 'Sign out' }).waitFor();
    state = await step(page, `${name}, account menu`, state, { within: 'inDrawer' });
    await press(page, page.getByRole('menuitem', { name: 'Sign out' }), how);
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    state = await step(page, `${name}, Sign out`, state, {});
    assert.equal(state.drawer, false, `${name}: Sign out does not close the drawer`);
    assert.equal(state.focus, 'Menu', `${name}: the focus is not on Menu after Sign out`);
  }
}

async function walkBusiness(page, name, how) {
  let state = await step(page, `${name}, load`, await read(page), {});
  const opened = await openMenu(page, name, how, state);
  state = opened.state;
  checkTargets(name, state);
  const inside = opened.phone ? { within: 'inDrawer' } : {};
  const button = visible(page.getByRole('button', { name: 'Business: Linden Bakery' }));
  await press(page, button, how);
  await page.getByRole('option', { name: 'Linden Wholesale' }).waitFor();
  state = await step(page, `${name}, open the list`, state, inside);
  await page.keyboard.press('Escape');
  await page.getByRole('option', { name: 'Linden Wholesale' }).waitFor({ state: 'hidden' });
  state = await step(page, `${name}, Escape on the list`, state, inside);
  assert.equal(state.focus, 'Business: Linden Bakery', `${name}: Escape does not give the focus back to the button`);
  assert.equal(state.drawer, opened.phone, `${name}: Escape on the list closed the drawer`);

  await press(page, button, how);
  const row = page.getByRole('option', { name: 'Linden Wholesale' });
  await row.waitFor();
  state = await step(page, `${name}, open the list again`, state, inside);
  if (how === 'key') {
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    state = await step(page, `${name}, ArrowDown`, state, { within: 'inPanel' });
    assert.equal(state.focus, 'Linden Wholesale', `${name}: two presses of ArrowDown do not reach Linden Wholesale`);
    await page.keyboard.press('Enter');
  } else {
    await press(page, row, how);
  }
  const picked = visible(page.getByRole('button', { name: 'Business: Linden Wholesale' }));
  await picked.waitFor();
  state = await step(page, `${name}, Linden Wholesale`, state, inside);
  assert.equal(state.drawer, opened.phone, `${name}: a business pick changed the drawer`);
  if (how === 'key') assert.equal(state.focus, 'Business: Linden Wholesale', `${name}: the focus is not on the button after the pick`);
  await visible(page.getByRole('cell', { name: 'Supplier account' })).waitFor();
  assert.equal(state.title, 'Accounts', `${name}: the pick did not keep the section`);
}

const STORIES = [['apps-product-switch--laptop', walkProducts], ['apps-business-switch--laptop', walkBusiness]];

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the product and business switches keep the focus and the page still, by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set BAND_SWITCHES=1, or BAND_SWITCHES=phone' },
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
        for (const [story, walk] of STORIES) {
          for (const [how, motion] of runs) {
            const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port, story);
            try {
              await walk(page, `${story}, ${device}, ${how}, ${motion}`, how);
              walked += 1;
            } finally {
              await ctx.close();
            }
          }
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.equal(walked, matrix(pw).length * 3 * STORIES.length, 'a device was not walked');
  });
