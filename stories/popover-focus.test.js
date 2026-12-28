import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.POPOVER;
const STORY = 'react-popover--full-ink-when-opened';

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

const readPage = () => {
  window.__fixedIds ??= new WeakMap();
  window.__fixedCount ??= 0;
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    const style = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (style.position !== 'fixed' || !r.width || !r.height) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, (window.__fixedCount += 1));
    fixed[window.__fixedIds.get(el)] = [r.left, r.top, r.bottom];
  }
  const panel = document.querySelector('[role="dialog"][aria-label="Notifications"]');
  const active = document.activeElement;
  const box = panel?.getBoundingClientRect();
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    open: Boolean(panel?.closest('.ui-dropdown')?.classList.contains('open')),
    inPanel: Boolean(panel?.contains(active)),
    inView: Boolean(box && box.left >= 0 && box.right <= document.documentElement.clientWidth),
    focus: active === document.body ? 'the page body' : active?.getAttribute('aria-label') ?? active?.textContent?.trim() ?? null,
    shown: Boolean(active?.checkVisibility()),
  };
};

const readParts = () => {
  const panel = document.querySelector('[role="dialog"][aria-label="Notifications"]');
  const bell = panel.closest('.ui-dropdown').querySelector('.ui-dropdown__trigger');
  const at = bell.getBoundingClientRect();
  const clip = panel.querySelector('.ui-popover__body')?.getBoundingClientRect();
  const zone = (el, edge) => {
    const r = el.getBoundingClientRect();
    const layer = getComputedStyle(el, '::after');
    const w = parseFloat(layer.width);
    const h = parseFloat(layer.height);
    if (Number.isNaN(w) || Number.isNaN(h)) return null;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    return [
      Math.min(x + w / 2, edge?.right ?? Infinity) - Math.max(x - w / 2, edge?.left ?? -Infinity),
      Math.min(y + h / 2, edge?.bottom ?? Infinity) - Math.max(y - h / 2, edge?.top ?? -Infinity),
    ];
  };
  const count = bell.querySelector('.ui-badge')?.getBoundingClientRect();
  return {
    bell: [at.width, at.height],
    count: count ? [count.width, count.height, at.right - count.right, at.top - count.top] : null,
    titles: [...panel.querySelectorAll('.ui-dropdown__label')].map((t) => getComputedStyle(t).fontSize),
    text: getComputedStyle(panel.querySelector('.ui-dropdown__desc') ?? panel).fontSize,
    zones: [['the bell', zone(bell)], ...[...panel.querySelectorAll('.ui-popover__end > .ui-btn')]
      .filter((b) => b.getBoundingClientRect().bottom <= clip.bottom)
      .map((b) => [b.getAttribute('aria-label'), zone(b, { left: clip.left, right: clip.right, top: clip.top })])],
  };
};

function sizes(name, parts, coarse) {
  assert.ok(parts.count, `${name}: the bell shows no count`);
  const [w, h, end, over] = parts.count;
  assert.ok(w === h && end >= 0 && end <= 1 && over > 0, `${name}: the count is ${w}x${h}, ${end}px from the bell's end and ${over}px over its top`);
  assert.ok(parts.titles.length && parts.titles.every((size) => size === parts.text),
    `${name}: the row titles are ${parts.titles.join(', ')}, not the kit label size ${parts.text}`);
  if (!coarse) return;
  for (const [what, got] of parts.zones) {
    assert.ok(got && got[0] >= 43.5 && got[1] >= 43.5, `${name}: ${what} has a ${got?.join('x')} tap zone`);
  }
}

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.getByRole('dialog', { name: 'Notifications' }).waitFor();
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
  for (const [id, [x, y, b]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2, b2] = after.fixed[id];
    const anchored = Math.abs(y2 - y) <= 1 || Math.abs(b2 - b) <= 1;
    assert.ok(Math.abs(x2 - x) <= 1 && anchored, `${name}: fixed element ${id} moved from ${x},${y},${b} to ${x2},${y2},${b2}`);
  }
  assert.equal(after.open, shown, `${name}: the panel is ${after.open ? 'open' : 'shut'}`);
  if (shown) {
    assert.ok(after.inPanel, `${name}: the focus left the panel for ${after.focus}`);
    assert.ok(after.shown, `${name}: the focus is on a hidden control, ${after.focus}`);
    assert.ok(after.inView, `${name}: the panel goes past the side of the view`);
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

async function walk(page, name, how, coarse) {
  const panel = page.getByRole('dialog', { name: 'Notifications' });
  let state = await step(page, `${name}, load`, await read(page), { open: true });
  const parts = await page.evaluate(readParts);
  sizes(name, parts, coarse);
  await page.keyboard.press('ArrowDown');
  state = await step(page, `${name}, ArrowDown`, state, { open: true });
  await press(page, panel.getByRole('button', { name: 'Retry' }), how);
  state = await step(page, `${name}, Retry`, state, { open: true });
  await press(page, panel.getByRole('button', { name: 'Archive: Jon Avery on Launch plan' }), how);
  state = await step(page, `${name}, Archive`, state, { open: true });
  assert.equal(state.focus, 'Report March totals is ready', `${name}: Archive does not give the focus to the next row`);
  await press(page, panel.getByRole('button', { name: 'Mark all read' }), how);
  state = await step(page, `${name}, Mark all read`, state, { open: true });
  const read0 = await page.evaluate(readParts);
  assert.equal(read0.count, null, `${name}: the count stays after Mark all read`);
  assert.deepEqual(read0.bell, parts.bell, `${name}: the bell changes size when the count goes`);
  await page.keyboard.press('Escape');
  state = await step(page, `${name}, Escape`, state, { open: false });
  assert.match(state.focus, /^Notifications/, `${name}: Escape does not give the focus back to the bell`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the popover keeps the focus inside it on each device, by key, by pointer and under reduced motion, Escape closes it, and the bell, the row titles and the tap zones keep the kit sizes',
  { skip: !mode && 'set POPOVER=1, or POPOVER=phone' },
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
            await walk(page, `${device}, ${how}, ${motion}`, how, Boolean(options.hasTouch));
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
