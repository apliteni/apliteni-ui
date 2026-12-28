import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.BOARD_LANES;
const BY_PERSON = 'showcases-tasks--board-by-assignee';
const BY_STATUS = 'showcases-tasks--board';
const CARD = 'Match the October bank statement';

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
  const probe = document.createElement('div');
  probe.style.background = 'var(--surface-2)';
  probe.style.outlineColor = 'var(--accent)';
  document.querySelector('.ui-card-board').append(probe);
  const kit = { fill: getComputedStyle(probe).backgroundColor, accent: getComputedStyle(probe).outlineColor };
  probe.remove();
  const columns = [...document.querySelectorAll('.tasks-column')].map((column) => {
    const lane = column.querySelector('.ui-card__head + .ui-card-board__lane');
    const s = lane && getComputedStyle(lane);
    return {
      label: column.getAttribute('aria-label'),
      count: column.querySelector('.ui-columns__count')?.textContent,
      head: column.querySelector('.ui-card__head').getBoundingClientRect().bottom,
      lane: lane && { top: lane.getBoundingClientRect().top, bottom: lane.getBoundingClientRect().bottom,
        height: lane.getBoundingClientRect().height, fill: s.backgroundColor, radius: s.borderTopLeftRadius,
        padding: s.paddingTop, edge: [s.borderTopWidth, s.borderTopStyle, s.borderTopColor],
        first: lane.querySelector(':scope > .ui-card')?.getBoundingClientRect().top,
        over: lane.classList.contains('is-over'), outline: [s.outlineStyle, s.outlineWidth, s.outlineColor],
        words: [...lane.children].filter((el) => !el.matches('.ui-sr, .ui-card, .ui-card-slot')).map((el) => el.textContent) },
    };
  });
  const board = document.querySelector('.ui-card-board');
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed' && !el.matches('.ui-card--lifted'))
    .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; });
  const active = document.activeElement;
  return {
    kit,
    columns,
    boardScrolls: board.scrollWidth > board.clientWidth,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    focus: active === document.body ? null : active?.getAttribute('aria-label') ?? active?.textContent ?? null,
    menu: [...document.querySelectorAll('[role="menu"]')].some((m) => m.checkVisibility({ visibilityProperty: true })),
    cls: window.__cls ?? 0,
    fixed,
  };
};

const readHeld = () => ['light', 'dark'].map((theme) => {
  const root = document.documentElement;
  const was = root.dataset.theme;
  root.dataset.theme = theme;
  const held = document.querySelector('.ui-card--movable.is-held');
  const s = getComputedStyle(held);
  const got = { theme, edge: [s.borderTopWidth, s.borderTopStyle], ink: s.borderTopColor,
    fill: getComputedStyle(held.closest('.ui-card-board__lane')).backgroundColor };
  root.dataset.theme = was;
  return got;
});
const rgb = (colour) => colour.match(/[\d.]+/g).slice(0, 3).map(Number);
const lum = (colour) => rgb(colour).map((v) => v / 255)
  .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

async function open(browser, options, port, story, extra = {}) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC', ...extra });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-card-board__lane').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

function checkRest(name, got) {
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(got.cls < 0.1, `${name}: layout shift ${got.cls}`);
  const bottom = Math.max(...got.columns.map((c) => c.lane.bottom));
  for (const c of got.columns) {
    assert.ok(c.lane, `${name}: ${c.label} has no lane under its title row`);
    assert.equal(c.lane.fill, got.kit.fill, `${name}: ${c.label} lane fill`);
    assert.deepEqual([c.lane.radius, c.lane.padding], ['16px', '12px'], `${name}: ${c.label} lane corner and padding`);
    assert.ok(c.lane.top >= c.head, `${name}: ${c.label} title row overlaps its lane`);
    if (c.lane.first !== undefined) assert.ok(Math.abs(c.lane.first - c.head - 21) <= 1, `${name}: ${c.label} first card is ${c.lane.first - c.head}px under the title row`);
    assert.ok(c.lane.height >= 128, `${name}: ${c.label} lane is ${c.lane.height}px high`);
    assert.ok(Math.abs(c.lane.bottom - bottom) <= 1, `${name}: ${c.label} lane ends at ${c.lane.bottom}, not at ${bottom}`);
    assert.deepEqual(c.lane.words, [], `${name}: ${c.label} lane holds text`);
  }
  if (!got.columns.some((c) => c.label.startsWith('Ada Lovelace'))) return;
  const empty = got.columns.find((c) => c.label === 'Jon Okafor, 0 tasks');
  assert.equal(empty?.count, '0', `${name}: the empty column does not show the count 0`);
}

function checkOver(name, before, got, target) {
  const lanes = got.columns.filter((c) => c.lane.over);
  assert.deepEqual(lanes.map((c) => c.label), [target], `${name}: the lanes with the drop edge`);
  assert.deepEqual(lanes[0].lane.outline, ['dashed', '1px', got.kit.accent], `${name}: the drop edge`);
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways during the drag`);
  assert.ok(got.cls < 0.1, `${name}: layout shift ${got.cls} during the drag`);
  before.fixed.forEach(([x, y], i) => {
    const [x2, y2] = got.fixed[i] ?? [NaN, NaN];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${i} moved`);
  });
}

const over = (page) => page.waitForFunction(() => document.querySelector('.ui-card-board__lane.is-over')
  ?.closest('.tasks-column')?.getAttribute('aria-label'), null, { polling: 'raf' }).then((h) => h.jsonValue());
const point = async (locator) => {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const edge = async (page, from) => {
  const b = await page.locator('.ui-card-board').boundingBox();
  const next = await page.locator('.tasks-column').nth(1).boundingBox();
  const inView = next.x + 64 < b.x + b.width - 64;
  return { x: inView ? next.x + 64 : b.x + b.width - 8, y: from.y };
};

function checkHeld(name, got) {
  for (const { theme, edge, ink, fill } of got) {
    assert.deepEqual(edge, ['1px', 'dashed'], `${name}, ${theme}: the source slot edge`);
    assert.ok(contrast(ink, fill) >= 3, `${name}, ${theme}: the source slot edge is ${contrast(ink, fill).toFixed(2)}:1 on its lane`);
  }
}

async function dragByMouse(name, page, before) {
  const card = page.getByRole('group', { name: CARD });
  const from = await point(card);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const to = await edge(page, from);
  await page.mouse.move(to.x, to.y, { steps: 4 });
  const target = await over(page);
  checkOver(name, before, await page.evaluate(readPage), target);
  checkHeld(name, await page.evaluate(readHeld));
  await page.mouse.up();
  await page.locator('.ui-card-board__lane.is-over').waitFor({ state: 'detached' });
  const trigger = page.getByRole('button', { name: `Actions for ${CARD}` });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menu').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'detached' });
  const closed = await page.evaluate(readPage);
  assert.equal(closed.focus, `Actions for ${CARD}`, `${name}: Escape after the drop leaves the focus on ${closed.focus}`);
  return target;
}

async function dragByTouch(name, page, before) {
  const cdp = await page.context().newCDPSession(page);
  const at = (p) => ({ touchPoints: [{ x: p.x, y: p.y }] });
  const from = await point(page.getByRole('group', { name: CARD }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', ...at(from) });
  await page.locator('.ui-card--movable.is-held').waitFor();
  const to = await edge(page, from);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', ...at(to) });
  const target = await over(page);
  checkOver(name, before, await page.evaluate(readPage), target);
  checkHeld(name, await page.evaluate(readHeld));
  await page.keyboard.press('Escape');
  await page.locator('.ui-card-board__lane.is-over').waitFor({ state: 'detached' });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
  return null;
}

async function moveByKeys(name, page) {
  const trigger = page.getByRole('button', { name: `Actions for ${CARD}` });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menu').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'detached' });
  const closed = await page.evaluate(readPage);
  assert.equal(closed.focus, `Actions for ${CARD}`, `${name}: Escape leaves the focus on ${closed.focus}`);
  await page.keyboard.press('Enter');
  const item = page.getByRole('menuitem', { name: 'In progress' });
  await item.waitFor();
  while (!(await item.evaluate((el) => el === document.activeElement))) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.getByRole('region', { name: 'In progress, 6 tasks' }).getByRole('group', { name: CARD }).waitFor();
  const moved = await page.evaluate(readPage);
  assert.equal(moved.focus, `Actions for ${CARD}`, `${name}: the focus is on ${moved.focus} after the move`);
  return 'In progress, 6 tasks';
}

function checkMoved(name, got, target) {
  if (!target) {
    assert.ok(got.columns.find((c) => c.label === 'Ada Lovelace, 5 tasks'), `${name}: Escape did not keep the card in its column`);
  } else {
    const [to, count] = target.split(', ');
    const now = got.columns.find((c) => c.label.startsWith(`${to}, `));
    assert.ok(now, `${name}: no column ${to} after the move`);
    if (target === 'In progress, 6 tasks') assert.equal(now.label, target, `${name}: the column after the move`);
    else assert.equal(Number.parseInt(now.label.split(', ')[1], 10), Number.parseInt(count, 10) + 1, `${name}: ${to} did not take the card`);
  }
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways after the move`);
  assert.ok(got.cls < 0.1, `${name}: layout shift ${got.cls} after the move`);
  assert.equal(got.menu, false, `${name}: a menu stays open`);
  assert.ok(got.columns.every((c) => !c.lane.over), `${name}: a lane keeps the drop edge after the move`);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the board lanes fill each column, and a drag marks the lane under the card, on each device',
  { skip: !mode && 'set BOARD_LANES=1, or BOARD_LANES=phone' },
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
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      for (const [device, options] of matrix(pw)) {
        assert.ok(options, `${device}: Playwright has no such device`);
        const runs = [['key', moveByKeys, BY_STATUS], [options.hasTouch ? 'touch' : 'pointer', options.hasTouch ? dragByTouch : dragByMouse, BY_PERSON]];
        for (const [how, act, story] of runs) {
          const name = `${device}, ${how}`;
          const { ctx, page } = await open(browser, { ...options, reducedMotion: 'no-preference' }, port, story);
          try {
            const before = await page.evaluate(readPage);
            checkRest(name, before);
            if (options.viewport.width <= 560) assert.ok(before.boardScrolls, `${name}: the board does not scroll sideways in its region`);
            const target = await act(name, page, before);
            checkMoved(name, await page.evaluate(readPage), target);
          } finally {
            await ctx.close();
          }
        }
        const { ctx, page } = await open(browser, { ...options, reducedMotion: 'reduce' }, port, BY_STATUS, { forcedColors: 'active' });
        try {
          const got = await page.evaluate(readPage);
          for (const c of got.columns) {
            assert.equal(c.lane.edge[0], '1px', `${device}, forced colours: ${c.label} lane edge width`);
            assert.equal(c.lane.edge[1], 'solid', `${device}, forced colours: ${c.label} lane edge style`);
            assert.notEqual(c.lane.edge[2], 'rgba(0, 0, 0, 0)', `${device}, forced colours: ${c.label} lane edge is transparent`);
          }
          const target = await moveByKeys(`${device}, reduced motion`, page);
          checkMoved(`${device}, reduced motion`, await page.evaluate(readPage), target);
        } finally {
          await ctx.close();
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
