/* Rule: the Finance Comparison and Pinned selection stories hold at every size (#877). The
 * view tabs change by key and by click or tap. The Sector chip opens by key and by click or
 * tap, keeps the focus inside, and Escape closes it. A pick filters the rows, and Clear
 * empties the chip. A row is selected by key and by click or tap, and Clear sends the focus to
 * the Select all box. Each step moves a fixed element by at most 1px, keeps the cumulative
 * layout shift under 0.1 and causes no sideways scroll. The renamed guideline pages and the
 * Spacing page open with no sideways scroll.
 *
 * Off unless FINANCE_MATRIX=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js FINANCE_MATRIX=1 \
 *     node --test stories/finance-composition.test.js
 *
 * Chromium opens each story at ten window sizes and on six devices, in light and dark: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch.
 *
 * Its limits: the default accent. Chromium touch is sent through the DevTools protocol, so it is
 * not a finger on glass. The layout shift is web-vitals' onCLS, which does not count a shift
 * within 500ms of an input. A shift that the browser reports after a step's two frames counts at the
 * next step. The source half is in react/src/Finance.test.tsx and
 * react/src/guideline-spacing.test.tsx.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];
const THEMES = ['light', 'dark'];
const COMPARISON = 'components-finance-composition--comparison';
const PINNED = 'components-finance-composition--pinned-selection';
const PAGES = ['guidelines-layout--layout', 'guidelines-content-emphasis--content-emphasis', 'guidelines-spacing--spacing'];
/** What the fixed check leaves out: an open panel. */
const LOOSE = '[data-dropdown-panel], [role="listbox"]';

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

// The page's state: the layout shift so far, the sideways overflow and the fixed boxes.
const READ = (loose) => {
  const doc = document.scrollingElement;
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => !el.closest(loose) && getComputedStyle(el).position === 'fixed')
    .map((el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
  return { cls: window.__cls, over: doc.scrollWidth - doc.clientWidth, fixed };
};

async function open(browser, port, vitals, context, story, theme) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC', reducedMotion: 'reduce' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, story);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.evaluate(frames);
  return { ctx, page };
}

/** Every case that the gate must measure for one subject. It is built apart from the walk. */
const census = (label, touch) => THEMES.flatMap((theme) => [
  ...['key', touch ? 'tap' : 'click'].flatMap((how) => [`${label} ${theme} view ${how}`, `${label} ${theme} chip ${how}`, `${label} ${theme} select ${how}`]),
  `${label} ${theme} pick and clear`, `${label} ${theme} clear selection`,
  ...PAGES.map((id) => `${label} ${theme} ${id}`),
]);

/** Reads the three page checks after a step, against the state before it. */
async function check(page, at, before, found) {
  await page.evaluate(frames);
  const s = await page.evaluate(READ, LOOSE);
  if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
  if (s.cls >= 0.1) found.push(`${at}: layout shift ${s.cls.toFixed(3)}`);
  const moved = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 1);
  if (s.fixed.length !== before.fixed.length || s.fixed.some((box, i) => moved(box, before.fixed[i]))) {
    found.push(`${at}: a fixed element moved`);
  }
  return s;
}

const press = (touch, how, locator) => (how === 'key' ? null : touch ? locator.tap({ timeout: 5000 }) : locator.click({ timeout: 5000 }));

// The view tabs: Performance by key or by click or tap, then back to Overview. Performance
// has no Price column.
async function walkView(page, label, touch, found, seen) {
  let before = await page.evaluate(READ, LOOSE);
  for (const how of ['key', touch ? 'tap' : 'click']) {
    const at = `${label} view ${how}`;
    const overview = page.getByRole('button', { name: 'Overview' });
    const performance = page.getByRole('button', { name: 'Performance' });
    if (how === 'key') { await overview.focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); } else await press(touch, how, performance);
    before = await check(page, at, before, found);
    const s = await page.evaluate(() => ({
      pressed: document.querySelector('.ui-seg [data-value="performance"]')?.getAttribute('aria-checked'),
      focus: document.activeElement?.dataset.value ?? null,
      price: [...document.querySelectorAll('thead th')].some((th) => th.textContent.includes('Price')),
    }));
    if (s.pressed !== 'true' || s.price) found.push(`${at}: Performance did not open`);
    if (s.focus !== 'performance') found.push(`${at}: the focus left the view tabs`);
    await press(touch, 'click', overview);
    before = await check(page, `${at} back`, before, found);
    seen.add(at);
  }
}

// The Sector chip opens by key and by click or tap. Escape closes it, and the focus stays on it.
async function walkChip(page, label, touch, found, seen) {
  const trigger = page.getByRole('button', { name: /^Sector:/ });
  let before = await page.evaluate(READ, LOOSE);
  for (const how of ['key', touch ? 'tap' : 'click']) {
    const at = `${label} chip ${how}`;
    if (how === 'key') { await trigger.focus(); await page.keyboard.press('Enter'); } else await press(touch, how, trigger);
    before = await check(page, at, before, found);
    const state = () => trigger.evaluate((el) => ({
      open: el.getAttribute('aria-expanded') === 'true',
      focus: el.closest('.ui-dropdown').contains(document.activeElement),
    }));
    let s = await state();
    if (!s.open) found.push(`${at}: the chip did not open`);
    if (!s.focus) found.push(`${at}: the focus left the open chip`);
    await page.keyboard.press('Escape');
    before = await check(page, `${at} Escape`, before, found);
    s = await state();
    if (s.open) found.push(`${at}: Escape did not close the chip`);
    if (!s.focus) found.push(`${at}: Escape moved the focus out of the chip`);
    seen.add(at);
  }
}

// A pick filters the rows to its sector, and Clear empties the chip and leaves the focus on a
// control a reader can reach.
async function walkPick(page, label, touch, found, seen) {
  const at = `${label} pick and clear`;
  let before = await page.evaluate(READ, LOOSE);
  await press(touch, 'click', page.getByRole('button', { name: /^Sector:/ }));
  await press(touch, 'click', page.getByRole('option', { name: 'Energy' }));
  before = await check(page, at, before, found);
  const sectors = await page.evaluate(() => document.querySelectorAll('tbody .ui-table__identity').length);
  if (sectors !== 4) found.push(`${at}: Energy shows ${sectors} rows, 4 expected`);
  await press(touch, 'click', page.getByRole('button', { name: 'Clear' }));
  await check(page, `${at} Clear`, before, found);
  const s = await page.evaluate(() => ({ rows: document.querySelectorAll('tbody .ui-table__identity').length, focus: document.activeElement !== document.body }));
  if (s.rows !== 20) found.push(`${at}: Clear left ${s.rows} rows, 20 expected`);
  if (!s.focus) found.push(`${at}: Clear dropped the focus on the page`);
  seen.add(at);
}

// A row is selected by key and by click or tap, then Clear sends the focus to Select all.
async function walkSelect(page, label, touch, found, seen) {
  const box = page.getByRole('checkbox', { name: /Aster Systems/ });
  let before = await page.evaluate(READ, LOOSE);
  for (const how of ['key', touch ? 'tap' : 'click']) {
    const at = `${label} select ${how}`;
    if (how === 'key') { await box.focus(); await page.keyboard.press('Space'); } else await press(touch, how, box);
    before = await check(page, at, before, found);
    const said = await page.evaluate(() => document.querySelector('[role="status"]')?.textContent ?? '');
    if (said !== '1 selected') found.push(`${at}: the status says "${said}"`);
    const clear = page.getByRole('button', { name: 'Clear' });
    if (how === 'key') { await clear.focus(); await page.keyboard.press('Enter'); } else await press(touch, how, clear);
    before = await check(page, `${at} Clear`, before, found);
    const s = await page.evaluate(() => ({
      said: document.querySelector('[role="status"]')?.textContent ?? '',
      all: document.activeElement === document.querySelector('thead input[type="checkbox"]'),
    }));
    if (s.said !== '') found.push(`${at}: the status says "${s.said}" after Clear`);
    if (!s.all) found.push(`${at}: Clear did not send the focus to Select all`);
    seen.add(at);
  }
  seen.add(`${label} clear selection`);
}

function setup(pw) {
  assert.ok(pw, 'FINANCE_MATRIX=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const id of [COMPARISON, PINNED, ...PAGES]) assert.ok(ids.includes(id), `the Storybook build has no ${id}`);
  return { build, vitals: readFileSync(process.env.UI_WEB_VITALS, 'utf8') };
}

test('the Finance stories keep the focus and hold through each key, click and tap', {
  skip: process.env.FINANCE_MATRIX !== '1' && 'set FINANCE_MATRIX=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  const { build, vitals } = setup(pw);
  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const run = async (context, story, theme, walk) => {
    const { ctx, page } = await open(browser, server.port, vitals, context, story, theme);
    try { await walk(page); } finally { await ctx.close(); }
  };
  try {
    const findings = [];
    const table = [];
    const seen = new Set();
    const expected = [];
    for (const [label, context] of subjects) {
      const touch = Boolean(context.hasTouch);
      const mine = [];
      expected.push(...census(label, touch));
      for (const theme of THEMES) {
        const at = `${label} ${theme}`;
        await run(context, COMPARISON, theme, async (page) => {
          await walkView(page, at, touch, mine, seen);
          await walkChip(page, at, touch, mine, seen);
          await walkPick(page, at, touch, mine, seen);
        });
        await run(context, PINNED, theme, (page) => walkSelect(page, at, touch, mine, seen));
        for (const id of PAGES) {
          await run(context, id, theme, async (page) => { await check(page, `${at} ${id}`, await page.evaluate(READ, LOOSE), mine); seen.add(`${at} ${id}`); });
        }
      }
      findings.push(...mine);
      table.push(`| ${label} | ${context.viewport.width}×${context.viewport.height} | ${touch ? 'touch' : 'mouse'} | ${mine.length ? 'fail' : 'pass'} |`);
    }
    process.stdout.write(`| Size or device | Viewport | Input | Result |\n| --- | --- | --- | --- |\n${table.join('\n')}\n`);
    assert.equal(expected.length, subjects.length * THEMES.length * 11, 'the census lost a subject');
    assert.deepEqual(expected.filter((c) => !seen.has(c)), [], 'a case of the census was not measured');
    assert.deepEqual(findings, []);

    // The mutations: each check must see its own failure.
    const caught = [];
    const desk = { viewport: { width: 1280, height: 800 } };
    const mutate = (story, setupPage, says, walk) => run(desk, story, 'light', async (page) => {
      await setupPage(page);
      const found = [];
      await walk(page, found);
      caught.push([says, found.some((f) => f.includes(says))]);
    });
    await mutate(COMPARISON, (page) => page.evaluate(() => window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') e.stopImmediatePropagation();
    }, true)), 'Escape did not close', (page, found) => walkChip(page, 'mutated', false, found, new Set()));
    await mutate(COMPARISON, (page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') document.querySelector('#storybook-root').style.minWidth = '200vw';
    }, true)), 'sideways', (page, found) => walkChip(page, 'mutated', false, found, new Set()));
    // A Clear that drops the focus, as the story did before #877 moved it to Select all.
    await mutate(PINNED, (page) => page.evaluate(() => document.addEventListener('click', (e) => {
      if (e.target.closest('button')?.textContent === 'Clear') setTimeout(() => document.activeElement.blur());
    }, true)), 'Select all', (page, found) => walkSelect(page, 'mutated', false, found, new Set()));
    // On Comparison: the clicks of the Pinned selection play function put a shift inside the
    // 500ms after an input, which onCLS leaves out. The shift reaches the page a task later.
    await mutate(COMPARISON, async (page) => {
      await page.evaluate(() => { document.querySelector('main').style.marginTop = '400px'; });
      await page.waitForFunction(() => window.__cls >= 0.1);
    }, 'layout shift', (page, found) => walkChip(page, 'mutated', false, found, new Set()));
    assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
