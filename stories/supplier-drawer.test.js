import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.SUPPLIER_DRAWER;
const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const at = (width, height, rest = {}) => ({ viewport: { width, height }, ...rest });
const SIZES = [
  ['phone', at(390, 844, touch)],
  ['phone landscape', at(844, 390, touch)],
  ['tablet', at(820, 1180, { ...touch, deviceScaleFactor: 2 })],
  ['laptop', at(1280, 800)],
  ['large screen', at(1920, 1080)],
  ['small phone', at(360, 800, touch)],
  ['iPhone Duo outer screen', at(466, 678, touch)],
  ['iPhone Duo inner screen', at(890, 626, touch)],
  ['foldable inner screen', at(984, 1016, touch)],
  ['laptop 1536', at(1536, 864)],
  ['big screen', at(2560, 1440)],
];
const DEVICES = ['iPad Pro 11', 'iPad Pro 11 landscape', 'Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const RUNS = [['key', 'no-preference', 'light'], ['pointer', 'no-preference', 'dark'], ['pointer', 'reduce', 'light']];
const LANES = 4;
const matrix = (pw) => (mode === 'phone' ? SIZES.slice(0, 2) : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  window.__ids ??= new WeakMap();
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (getComputedStyle(el).position !== 'fixed' || !r.width || !r.height || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    if (!window.__ids.has(el)) window.__ids.set(el, (window.__count = (window.__count ?? 0) + 1));
    fixed[window.__ids.get(el)] = [r.left, r.top];
  }
  const dialogs = [...document.querySelectorAll('.ui-drawer.is-open')];
  return {
    fixed,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    focusIn: !dialogs.length || dialogs.at(-1).contains(document.activeElement),
  };
};

const readDrawer = () => {
  const box = (el) => { const r = el?.getBoundingClientRect(); return r && { x: r.left, y: r.top, w: r.width, h: r.height, end: r.right, foot: r.bottom }; };
  const find = (selector) => document.querySelector(`.ui-drawer--xl ${selector}`);
  const body = find('.ui-drawer__body');
  const table = find('table');
  table.style.width = 'min-content';
  const needs = table.getBoundingClientRect().width;
  table.style.width = '';
  return {
    panel: box(find('.ui-drawer__panel')),
    header: box(find('.ui-drawer__header')),
    head: box(find('thead th')),
    title: box(find('.ui-drawer__section:has(table) > .ui-drawer__section-title')),
    details: box(find('.ui-drawer__section-title')),
    toolbar: box(find('.ui-toolbar')),
    field: box(find('.ui-toolbar > .ui-input-group')),
    control: box(find('.ui-toolbar > .ui-dropdown')),
    table: box(table),
    fits: needs <= find('.ui-toolbar').getBoundingClientRect().width,
    room: body.scrollWidth - body.clientWidth,
    scrollers: [...body.querySelectorAll('*')].filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1 && !el.closest('.ui-dropdown__panel')).length,
    more: Boolean(find('.ui-pager .ui-btn')),
    total: Boolean(find('tfoot tr')),
    rows: find('tbody').rows.length,
  };
};

const readMenu = () => {
  const menu = document.querySelector('.ui-drawer--xl .ui-dropdown__panel');
  const r = menu.getBoundingClientRect();
  const head = document.querySelector('.ui-drawer--xl thead').getBoundingClientRect();
  const points = [0.1, 0.3, 0.5, 0.7, 0.9].map((v) => r.top + r.height * v);
  const onHead = r.top < head.bottom && r.bottom > head.top;
  if (onHead) points.push((Math.max(r.top, head.top) + Math.min(r.bottom, head.bottom)) / 2);
  return { onHead, covered: points.flatMap((y) => [0.1, 0.5, 0.9].map((u) => [r.left + r.width * u, y])).filter(([x, y]) => !menu.contains(document.elementFromPoint(x, y))).length };
};

const readTargets = (selector) => [...document.querySelectorAll(selector)].flatMap((el) => {
  el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  const r = el.getBoundingClientRect();
  const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
  const reach = (dx, dy) => { const hit = document.elementFromPoint(x + dx, y + dy); return Boolean(hit) && (el.contains(hit) || hit.contains(el) && hit.matches('.ui-tap')); };
  const across = r.width >= 44 || (reach(-21, 0) && reach(21, 0));
  return across && (r.height >= 44 || (reach(0, -21) && reach(0, 21))) ? [] : [`${el.className} ${r.width}×${r.height}`];
});

const settled = (page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity));

function walker(page, name, how, coarse) {
  let before;
  return {
    async step(label) {
      await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }));
      await settled(page);
      const now = await page.evaluate(readPage);
      assert.equal(now.sideways, false, `${name}, ${label}: the page scrolls sideways`);
      assert.ok(now.cls < 0.1, `${name}, ${label}: layout shift ${now.cls}`);
      assert.ok(now.focusIn, `${name}, ${label}: the focus left the open drawer`);
      for (const [id, [x, y]] of Object.entries(before?.fixed ?? {})) {
        const after = now.fixed[id];
        if (after) assert.ok(Math.abs(after[0] - x) <= 1 && Math.abs(after[1] - y) <= 1, `${name}, ${label}: fixed element ${id} moved from ${x},${y} to ${after}`);
      }
      before = now;
    },
    async press(locator) {
      if (how === 'key') { await locator.focus(); await page.keyboard.press('Enter'); } else if (coarse) await locator.tap(); else await locator.click();
    },
    async pressInPlace(locator) {
      if (how === 'key') { await page.keyboard.press('Enter'); return; }
      const { x, y, width, height } = await locator.boundingBox();
      await (coarse ? page.touchscreen.tap(x + width / 2, y + height / 2) : page.mouse.click(x + width / 2, y + height / 2));
    },
    async axe(label) {
      const found = await page.evaluate(async () => {
        while (window.axe._running) await new Promise(requestAnimationFrame);
        return (await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'],
        })).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
      });
      assert.deepEqual(found, [], `${name}, ${label}: axe finds violations`);
    },
    async targets(label, selector) {
      if (coarse) assert.deepEqual(await page.evaluate(readTargets, selector), [], `${name}, ${label}: a tap layer is under 44px`);
    },
  };
}

const near = (a, b) => Math.abs(a - b) <= 1;
const scrollBody = (page, top, left = 0) => page.evaluate(([y, x]) => { const body = document.querySelector('.ui-drawer--xl .ui-drawer__body'); body.scrollTop = y; body.scrollLeft = x; }, [top, left]);

async function toolbar(page, name, walk, width) {
  const trigger = page.locator('.ui-drawer--xl .ui-toolbar .ui-dropdown__trigger');
  const oneLine = async (label) => {
    const { field, control, toolbar: line } = await page.evaluate(readDrawer);
    assert.ok(near(field.y + field.h / 2, control.y + control.h / 2), `${name}, ${label}: the field and the control are on two lines`);
    if (width <= 560) assert.ok(control.w <= line.w / 2 + 1, `${name}, ${label}: the control takes ${control.w} of ${line.w}`);
  };
  await oneLine('load');
  for (const place of ['center', 'start']) {
    await trigger.focus();
    await trigger.evaluate((el, at) => {
      if (at === 'center') { el.scrollIntoView({ block: at, behavior: 'instant' }); return; }
      const body = el.closest('.ui-drawer__body');
      body.scrollTop += el.closest('.ui-toolbar').getBoundingClientRect().top - body.getBoundingClientRect().top;
    }, place);
    await walk.pressInPlace(trigger);
    await walk.step(`open the menu, toolbar at the ${place}`);
    const { covered, onHead } = await page.evaluate(readMenu);
    assert.equal(covered, 0, `${name}, toolbar at the ${place}: the table covers the open menu`);
    if (place === 'start') assert.ok(onHead, `${name}: the open menu does not reach the table head`);
    await page.keyboard.press('Escape');
    await walk.step('close the menu');
    assert.equal(await page.locator('.ui-drawer--xl.is-open').count(), 1, `${name}: Escape on the menu closed the drawer`);
  }
  await walk.press(trigger);
  await walk.press(page.locator('.ui-drawer--xl .ui-dropdown__panel [role=option]', { hasText: 'Awaiting second approval' }));
  await walk.step('choose the long status');
  await oneLine('long status');
  const value = await page.locator('.ui-drawer--xl .ui-dropdown__value').evaluate((el) => ({ cut: el.scrollWidth > el.clientWidth, mark: getComputedStyle(el).textOverflow }));
  if (width <= 390) assert.deepEqual(value, { cut: true, mark: 'ellipsis' }, `${name}: the long status has no ellipsis`);
  if (width <= 560) assert.equal(await page.getByRole('searchbox', { name: 'Search invoices' }).evaluate((el) => getComputedStyle(el).textOverflow), 'ellipsis', `${name}: a cut placeholder has no ellipsis`);
  await walk.press(trigger);
  await walk.press(page.locator('.ui-drawer--xl .ui-dropdown__panel [role=option]', { hasText: 'All statuses' }));
  await walk.step('choose all statuses');
}

async function rows(page, name, walk) {
  const foot = async (label, want) => {
    const { rows: count, more, total } = await page.evaluate(readDrawer);
    assert.deepEqual([count, more, total], want, `${name}, ${label}: the rows, the button and the total`);
  };
  await foot('load', [16, true, false]);
  for (const want of [[32, true, false], [40, false, true]]) {
    await walk.press(page.getByRole('button', { name: 'Load more' }));
    await page.waitForFunction((count) => document.querySelector('.ui-drawer--xl tbody').rows.length === count, want[0]);
    await walk.step(`load ${want[0]} rows`);
    await foot('Load more', want);
  }
}

async function scroll(page, name, walk) {
  await scrollBody(page, 0);
  const rest = await page.evaluate(readDrawer);
  assert.ok(near(rest.panel.w, Math.min(860, page.viewportSize().width)), `${name}: the panel is ${rest.panel.w}px wide`);
  assert.equal(rest.scrollers, 0, `${name}: a second box scrolls in the drawer`);
  if (rest.fits) assert.equal(rest.room, 0, `${name}: the table fits, and the drawer body scrolls ${rest.room}px sideways`);
  await scrollBody(page, 700, rest.room);
  await walk.step('scroll the body');
  const moved = await page.evaluate(readDrawer);
  assert.ok(near(moved.head.y, moved.header.foot), `${name}: the table head is at ${moved.head.y}, and the drawer header ends at ${moved.header.foot}`);
  assert.ok(near(rest.table.x - moved.table.x, rest.room), `${name}: the table moved ${rest.table.x - moved.table.x}px sideways, not ${rest.room}px`);
  for (const part of ['title', 'toolbar', 'details']) assert.ok(near(rest[part].x, moved[part].x) && moved[part].end <= moved.panel.end, `${name}: the ${part} moved sideways`);
}

async function form(page, name, walk) {
  const edit = page.getByRole('button', { name: 'Edit terms' });
  await walk.press(edit);
  await page.getByRole('dialog', { name: 'Payment terms' }).waitFor();
  await walk.step('open the form');
  const heights = await page.evaluate(() => [...document.querySelectorAll('.ui-drawer--md :is(.ui-input, .ui-select, .ui-drawer__footer .ui-btn)')].map((el) => el.getBoundingClientRect().height));
  assert.deepEqual(heights, [36, 36, 36, 36], `${name}: the medium form`);
  const limit = await page.getByRole('textbox', { name: 'Credit limit' }).evaluate((el) => ({ width: el.getBoundingClientRect().width, cut: el.scrollWidth > el.clientWidth }));
  assert.deepEqual(limit, { width: 144, cut: false }, `${name}: the width of Credit limit`);
  await walk.targets('form', '.ui-drawer--md :is(.ui-input, .ui-select, .ui-btn, .ui-drawer__close)');
  await walk.axe('form');
  await page.keyboard.press('Escape');
  await page.getByRole('dialog', { name: 'Payment terms' }).waitFor({ state: 'detached' });
  await walk.step('close the form');
  assert.ok(await edit.evaluate((el) => el === document.activeElement), `${name}: the focus is not back on Edit terms`);
}

async function pictures(browser, port, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=guidelines-drawers--drawers&viewMode=story`, { waitUntil: 'load' });
  await page.locator('.gd-widest table').nth(2).waitFor();
  const found = await page.locator('.gd-frame:has(table)').evaluateAll((frames) => frames.map((frame) => {
    const [edge, table, head, header] = [frame, ...['table', 'thead th', '.ui-drawer__header'].map((s) => frame.querySelector(s))].map((el) => el.getBoundingClientRect());
    const body = frame.querySelector('.ui-drawer__body');
    return { whole: table.left >= edge.left && table.right <= edge.right, room: body.scrollWidth - body.clientWidth, scrolled: body.scrollTop > 0, meets: Math.abs(head.top - header.bottom) <= 1 };
  }));
  await page.close();
  const rest = { whole: true, room: 0, scrolled: false, meets: false };
  assert.deepEqual(found, [rest, { ...rest, scrolled: true, meets: true }, rest], `the pictures of the Drawer rules at ${width}px`);
}

async function run(browser, port, [device, options], [how, motion, theme]) {
  const name = `${device}, ${how}, ${motion}, ${theme}`;
  assert.ok(options, `${device}: Playwright has no such device`);
  const { defaultBrowserType, ...context } = options;
  const ctx = await browser.newContext({ ...context, reducedMotion: motion, timezoneId: 'UTC' });
  try {
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    page.setDefaultNavigationTimeout(30000);
    await page.goto(`http://127.0.0.1:${port}/iframe.html?id=apps-supplier-drawer--laptop&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
    await page.getByRole('dialog', { name: 'Harbour Coffee Roasters' }).waitFor();
    await page.addScriptTag({ path: env.UI_WEB_VITALS });
    await page.addScriptTag({ path: path.join(root, 'node_modules/axe-core/axe.min.js') });
    await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
    const walk = walker(page, name, how, Boolean(options.hasTouch));
    await walk.step('load');
    await walk.axe('load');
    await walk.targets('load', '.ui-drawer--xl :is(.ui-input, .ui-btn, .ui-dropdown__trigger, .ui-drawer__close)');
    await scrollBody(page, 0);
    await toolbar(page, name, walk, options.viewport.width);
    await rows(page, name, walk);
    await scroll(page, name, walk);
    await walk.axe('all rows');
    await form(page, name, walk);
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await walk.step('close the drawer');
  } finally {
    await ctx.close();
  }
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the widest drawer keeps its head, its toolbar and its one scroll, and the medium form keeps its size, on each device',
  { skip: !mode && 'set SUPPLIER_DRAWER=1, or SUPPLIER_DRAWER=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    const jobs = matrix(pw).flatMap((device) => RUNS.map((how) => [device, how]));
    const failed = [];
    let walked = 0;
    let browser = null;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME, ignoreDefaultArgs: ['--hide-scrollbars'] });
      for (const width of [390, 820, 1280]) await pictures(browser, port, width).catch((error) => failed.push(error.message));
      const queue = [...jobs];
      await Promise.all(Array.from({ length: LANES }, async () => {
        for (let job = queue.shift(); job; job = queue.shift()) {
          try { await run(browser, port, ...job); walked += 1; } catch (error) { failed.push(error.message); }
        }
      }));
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.deepEqual(failed, []);
    assert.equal(walked, jobs.length, 'a device was not walked');
  });
