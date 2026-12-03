/* Rule: each card with a period menu on the Charts and the Dashboards and reports guidelines
 * keeps the focus in the card
 * through each key, click and tap on its period menu and its Chart and Table switch. Escape
 * closes the menu. A fixed element moves by at most 1px, the cumulative layout shift stays under
 * 0.1, and the page does not scroll sideways.
 *
 * Off unless DASHBOARD_CARD=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js DASHBOARD_CARD=1 \
 *     node --test stories/dashboard-card.test.js
 *
 * The subjects are found, not listed: every card on each page that holds a period menu. On
 * Charts five cards hold one, the two Savings and two Balance cards and the trend-in-head card.
 * On Dashboards and reports twelve do: four Balance cards and the seven kind cards that take a
 * menu, with the donut of the Don't. A sweep that finds another count fails. Each page opens at
 * ten window sizes and on
 * six devices, in light and dark: the Galaxy Z Fold 7 and Flip 7 and their cover screens from
 * Playwright's list, and a two-screen phone of 466×678 and 890×626 at scale 3 with touch. On
 * each card the walk focuses the menu, opens it with Enter, steps with Down, picks with Enter,
 * opens it again and presses Escape. On a card with a switch it then clicks, or taps, Table
 * and then Chart. After each step it reads the four checks. A mutation arm then widens the
 * page and blurs the card, and the checks must report both.
 *
 * Its limits: one engine and the default accent. The fixed check reads every element the page
 * fixes, and the guideline page has none of its own, so it finds nothing to read there. The
 * layout shift is web-vitals' onCLS, which does not count a shift within 500ms of an input.
 * The source half is in react/src/dashboard-cards.test.tsx.
 * why: guidelines/charts.md#give-each-range-one-control
 * why: guidelines/dashboards-and-reports.md#add-each-card-part-only-for-a-job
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
const PAGES = [{ title: 'Guidelines/Charts', subjects: 5 }, { title: 'Guidelines/Dashboards and reports', subjects: 12 }];
const MENU = '[aria-haspopup="listbox"][aria-label*=", range"]';

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
const settled = () => Promise.all(document.getAnimations()
  .filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {})));

// The cards that hold a period menu, marked so that the walk can find each one again.
const MARK = (menu) => {
  const cards = [...new Set([...document.querySelectorAll(menu)].map((el) => el.closest('.ui-card')))];
  cards.forEach((card, i) => card.setAttribute('data-walk', String(i)));
  return cards.map((card) => ({ switch: Boolean(card.querySelector('[role="radiogroup"][aria-label$=", view"]')) }));
};

// The walked card's state: the focus, the menu, the fixed boxes, the shift and the overflow.
const READ = ([index, menu]) => {
  const card = document.querySelector(`[data-walk="${index}"]`);
  const doc = document.scrollingElement;
  return {
    cls: window.__cls,
    over: doc.scrollWidth - doc.clientWidth,
    focus: card.contains(document.activeElement),
    open: card.querySelector(menu)?.getAttribute('aria-expanded') === 'true',
    table: Boolean(card.querySelector('table')),
    fixed: [...document.querySelectorAll('body *')]
      .filter((el) => !el.closest('.ui-tip') && getComputedStyle(el).position === 'fixed')
      .map((el) => { const b = el.getBoundingClientRect(); return [b.left, b.top]; }),
  };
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

// The checks of one step against the step before it.
function judge(at, s, before, step) {
  const found = [];
  if (!s.focus) found.push(`${at}: the focus left the card`);
  if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
  if (s.cls >= 0.1) found.push(`${at}: layout shift ${s.cls.toFixed(3)}`);
  if (s.fixed.length !== before.fixed.length
    || s.fixed.some(([x, y], i) => Math.abs(x - before.fixed[i][0]) > 1 || Math.abs(y - before.fixed[i][1]) > 1)) {
    found.push(`${at}: a fixed element moved`);
  }
  if (step.open !== undefined && s.open !== step.open) found.push(`${at}: the menu is ${s.open ? 'open' : 'shut'}`);
  if (step.table !== undefined && s.table !== step.table) found.push(`${at}: the table is ${s.table ? 'shown' : 'hidden'}`);
  return found;
}

async function walk(page, label, index, subject, touch) {
  const card = page.locator(`[data-walk="${index}"]`);
  const menu = card.locator(MENU);
  const press = (key) => () => page.keyboard.press(key);
  const hit = (name) => () => { const b = card.getByRole('button', { name, exact: true }); return touch ? b.tap() : b.click(); };
  const steps = [
    ['key: focus', () => menu.focus(), {}],
    ['key: Enter opens', press('Enter'), { open: true }],
    ['key: ArrowDown', press('ArrowDown'), { open: true }],
    ['key: Enter picks', press('Enter'), { open: false }],
    ['key: Enter again', () => menu.focus().then(press('Enter')), { open: true }],
    ['key: Escape', press('Escape'), { open: false }],
    ...subject.switch ? [
      [touch ? 'tap: Table' : 'click: Table', hit('Table'), { table: true }],
      [touch ? 'tap: Chart' : 'click: Chart', hit('Chart'), { table: false }],
    ] : [],
  ];
  await menu.scrollIntoViewIfNeeded();
  let before = await page.evaluate(READ, [index, MENU]);
  const found = [];
  for (const [name, act, step] of steps) {
    await act();
    await page.evaluate(frames);
    await page.evaluate(settled);
    const s = await page.evaluate(READ, [index, MENU]);
    found.push(...judge(`${label} card ${index + 1} ${name}`, s, before, step));
    before = s;
  }
  return { found, ran: steps.length };
}

test('each card with a period menu holds through each key, click and tap on its period menu and switch', {
  skip: process.env.DASHBOARD_CARD !== '1' && 'set DASHBOARD_CARD=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'DASHBOARD_CARD=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const entries = Object.values(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  const pages = PAGES.map(({ title, subjects }) => {
    const story = entries.find((entry) => entry.title === title && entry.type === 'story')?.id;
    assert.ok(story, `the Storybook build has no story titled ${title}`);
    return { title, subjects, story };
  });

  const contexts = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const findings = [];
    const table = [];
    let walked = 0;
    for (const [label, context] of contexts) {
      let actions = 0;
      const before = findings.length;
      for (const { title, subjects: count, story } of pages) {
        for (const theme of THEMES) {
          const { ctx, page } = await open(browser, server.port, vitals, context, story, theme);
          const subjects = await page.evaluate(MARK, MENU);
          if (subjects.length !== count) findings.push(`${title} ${label} ${theme}: ${subjects.length} cards with a period menu, not ${count}`);
          for (const [index, subject] of subjects.entries()) {
            const { found, ran } = await walk(page, `${title} ${label} ${theme}`, index, subject, Boolean(context.hasTouch));
            findings.push(...found);
            actions += ran;
            walked += 1;
          }
          await ctx.close();
        }
      }
      table.push(`${label}: ${actions} actions, ${findings.length - before ? 'fail' : 'pass'}`);
    }
    console.log(`dashboard card walk, ${walked} card walks:\n${table.join('\n')}`);
    assert.equal(walked, contexts.length * THEMES.length * PAGES.reduce((n, p) => n + p.subjects, 0), 'a card went unwalked');

    // Mutation arm: a page that scrolls sideways and a focus outside the card must both fail.
    const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 } }, pages[0].story, 'light');
    await page.evaluate(MARK, MENU);
    const base = await page.evaluate(READ, [0, MENU]);
    await page.evaluate(() => {
      const wide = document.createElement('div');
      wide.style.width = '3000px';
      wide.style.height = '1px';
      document.body.append(wide);
      document.activeElement?.blur();
    });
    const mutated = judge('mutation', await page.evaluate(READ, [0, MENU]), base, {});
    await ctx.close();
    assert.ok(mutated.some((f) => f.includes('sideways')), 'the overflow check passed a page 3000px wide');
    assert.ok(mutated.some((f) => f.includes('focus left')), 'the focus check passed a focus outside the card');

    assert.deepEqual(findings, [], findings.join('\n'));
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
