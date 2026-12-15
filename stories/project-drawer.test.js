import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const axePath = path.join(root, 'node_modules/axe-core/axe.min.js');
const mode = env.PROJECT_DRAWER;
const STORY = 'apps-project-drawer--laptop';
const LONG_BODY = ['390×844', '1280×800'];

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
  const probe = document.createElement('span');
  probe.style.background = 'var(--selected-fill)';
  document.body.append(probe);
  const selected = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const rows = [...document.querySelectorAll('main tbody tr')];
  const marked = rows.filter((tr) => tr.getAttribute('aria-current') === 'true');
  const dialog = document.querySelector('[role="dialog"]');
  const active = document.activeElement;
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    y: scrollY,
    inDialog: Boolean(dialog?.contains(active)),
    focus: active?.closest('main tbody tr') ? `row ${active.closest('tr').querySelector('td').textContent}` : active?.textContent?.trim() ?? null,
    current: marked.map((tr) => tr.querySelector('td').textContent),
    painted: marked.map((tr) => [...tr.cells].every((cell) => getComputedStyle(cell).backgroundColor === selected)),
  };
};

const readDrawer = () => {
  const box = (selector) => {
    const r = document.querySelector(selector).getBoundingClientRect();
    return [r.left, r.top, r.width, r.height];
  };
  const body = document.querySelector('.ui-drawer__body');
  return { head: box('.ui-drawer__header'), foot: box('.ui-drawer__footer'), long: body.scrollHeight > body.clientHeight + 1 };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.getByRole('dialog', { name: 'Office move to the second floor' }).waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.addScriptTag({ path: axePath });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

const read = (page) => page.evaluate(readPage);

async function step(page, name, before, { open: shown }) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.waitForFunction(() => document.querySelector('main').getAnimations({ subtree: true }).length === 0);
  const after = await read(page);
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
  if (shown) assert.ok(after.inDialog, `${name}: the focus left the drawer`);
  return after;
}

async function axe(page, name) {
  await page.waitForFunction(() => window.axe && !window.axe._running);
  const violations = await page.evaluate(async () => (await window.axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
  })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`));
  assert.deepEqual(violations, [], `${name}: axe finds violations`);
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

function assertOpen(state, name, no) {
  assert.deepEqual(state.current, [no], `${name}: the marked rows are ${state.current.join(', ') || 'none'}, not ${no}`);
  assert.deepEqual(state.painted, [true], `${name}: the row of ${no} does not take the selected fill`);
  assert.equal(state.focus, 'Copy link', `${name}: the focus starts on ${state.focus}, not on Copy link`);
}

function assertClosed(state, name, no, y) {
  assert.deepEqual(state.current, [], `${name}: a row keeps the current mark after the close`);
  assert.equal(state.focus, `row ${no}`, `${name}: the focus is on ${state.focus}, not on the row of ${no}`);
  assert.ok(Math.abs(state.y - y) <= 1, `${name}: the page scroll place moved from ${y} to ${state.y}`);
}

async function wheel(page, name, place) {
  await page.waitForFunction(() => document.querySelector('.ui-drawer').getAnimations({ subtree: true }).length === 0);
  const { panel, body } = await page.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    return { panel: box(document.querySelector('.ui-drawer__panel')), body: box(document.querySelector('.ui-drawer__body')) };
  });
  const spots = [['at the body end', body.x + body.w / 2, body.y + body.h / 2]];
  if (panel.x >= 40) spots.push(['on the scrim', panel.x / 2, body.y + body.h / 2]);
  for (const [where, x, y] of spots) {
    await page.locator('.ui-drawer__body').evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await page.mouse.move(x, y);
    await page.evaluate(() => {
      window.__wheeled = new Promise((done) => {
        addEventListener('wheel', () => requestAnimationFrame(() => requestAnimationFrame(done)), { once: true, capture: true });
      });
    });
    await page.mouse.wheel(0, 300);
    await page.evaluate(() => window.__wheeled);
    const y2 = await page.evaluate(() => scrollY);
    assert.ok(Math.abs(y2 - place) <= 1, `${name}: a wheel ${where} moved the page from ${place} to ${y2}`);
  }
}

async function walk(page, name, how, size) {
  const drawer = page.locator('[role="dialog"]');
  let state = await step(page, `${name}, load`, await read(page), { open: true });
  assertOpen(state, `${name}, load`, '#118');
  await axe(page, `${name}, load`);

  await page.waitForFunction(() => document.querySelector('.ui-drawer').getAnimations({ subtree: true }).length === 0);
  const before = await page.evaluate(readDrawer);
  if (LONG_BODY.includes(size)) assert.ok(before.long, `${name}: the drawer body fits, so the walk cannot scroll it`);
  if (before.long) {
    await page.locator('.ui-drawer__body').evaluate((body) => { body.scrollTop = body.scrollHeight; });
    state = await step(page, `${name}, body at its end`, state, { open: true });
    const end = await page.evaluate(readDrawer);
    for (const part of ['head', 'foot']) {
      assert.ok(end[part].every((v, i) => Math.abs(v - before[part][i]) <= 1), `${name}: the drawer ${part} moved from ${before[part]} to ${end[part]}`);
    }
  }

  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Escape at load`, state, { open: false });
  assertClosed(state, `${name}, Escape at load`, '#118', 0);
  await axe(page, `${name}, list`);

  const row = page.locator('main tbody tr').filter({ hasText: '#105' });
  const link = row.getByRole('link');
  await link.evaluate((a) => a.scrollIntoView({ block: 'center', behavior: 'instant' }));
  if (how === 'key') await link.focus();
  state = await step(page, `${name}, scroll to #105`, state, { open: false });
  const place = state.y;

  await press(page, link, how);
  await drawer.waitFor();
  state = await step(page, `${name}, open #105`, state, { open: true });
  assertOpen(state, `${name}, open #105`, '#105');
  assert.ok(Math.abs(state.y - place) <= 1, `${name}: the page scroll place moved from ${place} to ${state.y} at the open`);
  await wheel(page, name, place);
  if (how === 'key') {
    for (let n = 0; n < 8; n += 1) {
      await page.keyboard.press('Tab');
      state = await step(page, `${name}, Tab ${n + 1}`, state, { open: true });
    }
  }
  await drawer.getByRole('textbox', { name: 'New comment' }).fill('Looks good');
  state = await step(page, `${name}, comment`, state, { open: true });
  await press(page, drawer.getByRole('button', { name: 'Send' }), how);
  await drawer.waitFor({ state: 'detached' });
  await page.getByText('Comment sent').waitFor();
  state = await step(page, `${name}, Send`, state, { open: false });
  assertClosed(state, `${name}, Send`, '#105', place);

  await press(page, link, how);
  await drawer.waitFor();
  state = await step(page, `${name}, open again`, state, { open: true });
  assertOpen(state, `${name}, open again`, '#105');
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'detached' });
  state = await step(page, `${name}, Escape`, state, { open: false });
  assertClosed(state, `${name}, Escape`, '#105', place);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the project drawer marks the open row, keeps its head and foot still, and gives back the scroll place and the focus, by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set PROJECT_DRAWER=1, or PROJECT_DRAWER=phone' },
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
        const size = `${options.viewport.width}×${options.viewport.height}`;
        const runs = [['key', 'no-preference'], [options.hasTouch ? 'tap' : 'click', 'no-preference'], ['click', 'reduce']];
        for (const [how, motion] of runs) {
          const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port);
          try {
            await walk(page, `${device}, ${how}, ${motion}`, how, size);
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
