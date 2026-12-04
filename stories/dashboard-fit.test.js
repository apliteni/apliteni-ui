/* Rule: the Dashboard showcase fits one desktop screen. At 1280×800 the page ends at 800px or
 * higher in each theme, in the chart's Chart view and in its Table view. The block after the
 * stat band stands one group gap, --space-8, below it. Side by side, the chart and the
 * exceptions stand one group gap apart, so they need no soft line between them. On a phone
 * they stack, and no size scrolls sideways. Above the phone step the chart's table fits its
 * region, so no column hides behind a scroll. The period control in the title row and the
 * chart's view switch keep the focus through each key, click and tap. Each step moves a fixed element by at most 1px, keeps the cumulative layout shift under
 * 0.1 and causes no sideways scroll.
 *
 * Off unless DASHBOARD_FIT=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js DASHBOARD_FIT=1 \
 *     node --test stories/dashboard-fit.test.js
 *
 * Chromium opens the story at ten window sizes and on six devices, in light and dark: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch. On each it reads the fit, then changes
 * the period by keys and by click or tap, and presses Escape after each.
 *
 * The load shift is read once, when the fonts are in, and each step is read against it.
 * Below 560px the title-row tools stand under the title, so the fonts' load moves nothing.
 *
 * Its limits: the default accent. Chromium touch is a tap through the DevTools protocol, not a
 * finger on glass. The period's panel is closed after each step, so the Escape check reads that
 * the focus stays on the period control. The layout shift is web-vitals' onCLS, which does not count a
 * shift within 500ms of an input. The source half is in react/src/dashboard-categories.test.tsx.
 * why: guidelines/dashboards-and-reports.md, #870
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The gate's switches and the paths to its tools.
const { env } = process;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];
const THEMES = ['light', 'dark'];
const STORY = 'apps-finance-dashboard--default';
// The desktop screen that the rule budgets, and the phone width below which the blocks stack.
const DESK = [1280, 800];
const PHONE = 560;
// The census: the themes that the kit draws, read from its theme sheet and not from the walk.
const DRAWN = [...new Set([...readFileSync(path.join(root, 'src/tokens/tokens.css'), 'utf8')
  .matchAll(/\[data-theme="(\w+)"\]/g)].map((m) => m[1]))].sort();

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

// The page's state: the layout shift so far, the sideways overflow and the fixed boxes.
const READ = () => {
  const doc = document.scrollingElement;
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
  return { cls: window.__cls, over: doc.scrollWidth - doc.clientWidth, fixed };
};

// Where the page ends, and where the band, the chart card and the exceptions card stand.
const FIT = () => {
  const main = document.querySelector('.ui-app__main');
  const body = document.querySelector('.ui-app__body');
  const [chart, list] = [...body.lastElementChild.children].map((el) => el.getBoundingClientRect());
  const region = body.querySelector('.ui-chart__data > .ui-table-scroll');
  return {
    // The last block's bottom, not the body's: a body that keeps the main column's height
    // would hide a block that runs past it.
    end: Math.ceil(Math.max(...[...body.children].map((el) => el.getBoundingClientRect().bottom)) + window.scrollY
      + parseFloat(getComputedStyle(main).paddingBottom)),
    stacked: list.top >= chart.bottom,
    gap: list.left - chart.right,
    band: Math.min(chart.top, list.top) - body.querySelector('.ui-stats').getBoundingClientRect().bottom,
    // The columns that the chart's table hides behind its scroll, in the Table view only.
    hidden: region ? region.scrollWidth - region.clientWidth : null,
    // Side by side, the pair stands the page's group gap apart, as the page resolves it. A
    // closer pair needs a soft line.
    group: parseFloat(getComputedStyle(main).getPropertyValue('--space-8')),
  };
};

async function open(browser, port, vitals, context, theme, init = '') {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC', reducedMotion: 'reduce' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });\n${init}` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme}`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, STORY);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.evaluate(frames);
  const load = await page.evaluate(() => window.__cls);
  return { ctx, page, load };
}

/** Every case that the gate must measure for one subject. It is built apart from the walk. */
const census = (label, touch) => DRAWN.flatMap((theme) => [
  `${label} ${theme} fit`, `${label} ${theme} period key`, `${label} ${theme} period ${touch ? 'tap' : 'click'}`,
  `${label} ${theme} view ${touch ? 'tap' : 'click'}`, `${label} ${theme} view key`, `${label} ${theme} table fit`,
]);

/** Reads the three page checks after a step, against the state before it. */
async function check(page, at, before, found, load) {
  await page.evaluate(frames);
  const s = await page.evaluate(READ);
  if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
  if (s.cls - load >= 0.1) found.push(`${at}: layout shift ${(s.cls - load).toFixed(3)}`);
  const moved = (a, b) => a.some((edge, i) => Math.abs(edge - b[i]) > 1);
  if (s.fixed.length !== before.fixed.length || s.fixed.some((box, i) => moved(box, before.fixed[i]))) {
    found.push(`${at}: a fixed element moved`);
  }
  return s;
}

// The desktop screen holds the page, and a phone stacks the two blocks. In the Table view,
// the chart's table fits its region above the phone step.
async function walkFit(page, label, viewport, found, seen, load, at = `${label} fit`) {
  if (load >= 0.1) found.push(`${at}: load layout shift ${load.toFixed(3)}`);
  const fit = await page.evaluate(FIT);
  if (viewport.width === DESK[0] && viewport.height === DESK[1] && fit.end > DESK[1]) {
    found.push(`${at}: the page ends at ${fit.end}px, below the ${DESK[1]}px screen`);
  }
  if (!(Math.abs(fit.band - fit.group) <= 0.5)) found.push(`${at}: the blocks stand ${fit.band}px below the band, not the ${fit.group}px group gap`);
  if (fit.hidden !== null && viewport.width > PHONE && fit.hidden > 0) found.push(`${at}: the chart's table hides ${fit.hidden}px of columns`);
  if (viewport.width <= PHONE && !fit.stacked) found.push(`${at}: the chart and the exceptions do not stack on a phone`);
  if (!fit.stacked && !(Math.abs(fit.gap - fit.group) <= 0.5)) found.push(`${at}: the chart and the exceptions stand ${fit.gap}px apart, not the ${fit.group}px group gap`);
  const s = await page.evaluate(READ);
  if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
  seen.add(at);
  return fit.end;
}

// The period changes by keys, then by click or tap. The period is a quiet dropdown (#987): a key
// or a pick closes its panel and gives the focus back to the trigger, and Escape leaves it there.
async function walkPeriod(page, label, touch, found, seen, load) {
  const strip = page.locator('.ui-app__tools .ui-dropdown').filter({ has: page.getByRole('button', { name: /^Period: / }) });
  const trigger = strip.getByRole('button', { name: /^Period: / });
  const inStrip = () => strip.evaluate((el) => el.contains(document.activeElement));
  const pressed = () => trigger.textContent();
  let before = await page.evaluate(READ);
  const steps = [
    // ArrowUp opens the panel on the chosen period. The next ArrowUp waits for the focus to land there.
    ['key', async () => {
      await trigger.focus(); await page.keyboard.press('ArrowUp');
      await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'option', null, { timeout: 5000 });
      await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
    }],
    [touch ? 'tap' : 'click', async () => {
      await (touch ? trigger.tap({ timeout: 5000 }) : trigger.click({ timeout: 5000 }));
      const all = page.getByRole('option', { name: 'All' });
      return touch ? all.tap({ timeout: 5000 }) : all.click({ timeout: 5000 });
    }],
  ];
  let ran = 0;
  for (const [how, act] of steps) {
    const at = `${label} period ${how}`;
    const was = await pressed();
    try {
      await act();
    } catch (error) {
      found.push(`${at}: ${error.message.split('\n')[0]}`);
      continue;
    }
    before = await check(page, at, before, found, load);
    if (await pressed() === was) found.push(`${at}: the period did not change`);
    if (!await inStrip()) found.push(`${at}: the focus left the period control`);
    await page.keyboard.press('Escape');
    before = await check(page, `${at} Escape`, before, found, load);
    if (!await inStrip()) found.push(`${at}: Escape moved the focus out of the period control`);
    seen.add(at);
    ran += 2;
  }
  return ran;
}

// The chart's view switch: to Table by click or tap, then back to Chart and to Table by keys.
// Each key pair must change the view, so the Chart view shows after the first pair and the
// Table view after the second. The focus stays on the switch, and Escape leaves it there.
// Then the Table view is measured.
async function walkView(page, label, viewport, touch, found, seen, load) {
  const strip = page.getByRole('radiogroup', { name: /view/i }).first();
  const inStrip = () => strip.evaluate((el) => el.contains(document.activeElement));
  const tableOpen = async () => await page.locator('.ui-chart__data').count() > 0;
  let before = await page.evaluate(READ);
  const steps = [
    [touch ? 'tap' : 'click', () => {
      const table = strip.getByRole('radio', { name: 'Table' });
      return touch ? table.tap({ timeout: 5000 }) : table.click({ timeout: 5000 });
    }],
    ['key', async () => {
      await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter');
      await page.evaluate(frames);
      if (await tableOpen()) found.push(`${label} view key: the Chart view did not open after ArrowLeft and Enter`);
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
    }],
  ];
  let ran = 0;
  for (const [how, act] of steps) {
    const at = `${label} view ${how}`;
    try {
      await act();
    } catch (error) {
      found.push(`${at}: ${error.message.split('\n')[0]}`);
      continue;
    }
    before = await check(page, at, before, found, load);
    if (!await tableOpen()) found.push(`${at}: the Table view did not open`);
    if (!await inStrip()) found.push(`${at}: the focus left the view switch`);
    await page.keyboard.press('Escape');
    before = await check(page, `${at} Escape`, before, found, load);
    if (!await inStrip()) found.push(`${at}: Escape moved the focus out of the view switch`);
    seen.add(at);
    ran += 2;
  }
  return [ran, await walkFit(page, label, viewport, found, seen, load, `${label} table fit`)];
}

function setup(pw) {
  assert.ok(pw, 'DASHBOARD_FIT=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  assert.ok(ids.includes(STORY), `the Storybook build has no ${STORY}`);
  return { build, vitals: readFileSync(env.UI_WEB_VITALS, 'utf8') };
}

test('the dashboard fits one desktop screen, stacks on a phone, and holds through each period change', {
  skip: env.DASHBOARD_FIT !== '1' && 'set DASHBOARD_FIT=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  const { build, vitals } = setup(pw);
  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const findings = [];
    const table = [];
    const seen = new Set();
    const expected = [];
    for (const [label, context] of subjects) {
      const touch = Boolean(context.hasTouch);
      let actions = 0;
      const ends = [];
      const mine = [];
      expected.push(...census(label, touch));
      const tableEnds = [];
      for (const theme of THEMES) {
        const { ctx, page, load } = await open(browser, server.port, vitals, context, theme);
        ends.push(await walkFit(page, `${label} ${theme}`, context.viewport, mine, seen, load));
        actions += await walkPeriod(page, `${label} ${theme}`, touch, mine, seen, load);
        const [ran, end] = await walkView(page, `${label} ${theme}`, context.viewport, touch, mine, seen, load);
        actions += ran;
        tableEnds.push(end);
        await ctx.close();
      }
      findings.push(...mine);
      table.push(`| ${label} | ${context.viewport.width}×${context.viewport.height} | ${touch ? 'touch' : 'mouse'} | ${ends.join(' / ')} | ${tableEnds.join(' / ')} | ${actions} | ${mine.length ? 'fail' : 'pass'} |`);
    }
    process.stdout.write(`| Size or device | Viewport | Input | Chart view end, light / dark (px) | Table view end, light / dark (px) | Actions | Result |\n| --- | --- | --- | --- | --- | --- | --- |\n${table.join('\n')}\n`);
    assert.deepEqual(DRAWN, ['dark', 'light'], 'the theme sheet names other themes, so the census changed');
    assert.equal(expected.length, subjects.length * DRAWN.length * 6, 'the census lost a subject');
    assert.deepEqual(expected.filter((c) => !seen.has(c)), [], 'a case of the census was not measured');
    assert.deepEqual(findings, []);
    // The mutations: each check must see its own failure.
    const caught = [];
    const mutate = async (viewport, setupPage, says, walk, init) => {
      const { ctx, page, load } = await open(browser, server.port, vitals, { viewport }, 'light', init);
      await setupPage(page);
      const found = [];
      await walk(page, found, viewport, load);
      caught.push([says, found.some((f) => f.includes(says))]);
      await ctx.close();
    };
    const desk = { width: DESK[0], height: DESK[1] };
    const period = (page, found, viewport, load) => walkPeriod(page, 'mutated', false, found, new Set(), load);
    const fit = (page, found, viewport, load) => walkFit(page, 'mutated', viewport, found, new Set(), load);
    const view = (page, found, viewport, load) => walkView(page, 'mutated', viewport, false, found, new Set(), load);
    // A taller page, as the dashboard was before #870.
    await mutate(desk, async (page) => {
      await page.addStyleTag({ content: '.ui-app__body > :last-child { margin-top: 400px; }' });
      await page.evaluate(frames);
    }, 'below the', fit);
    // A page that moves down once it has drawn, as the title row did when the fonts loaded.
    await mutate({ width: 360, height: 800 }, () => {}, 'load layout shift', fit, `(function drop() {
      const body = document.querySelector('.ui-app__body');
      if (!body) { requestAnimationFrame(drop); return; }
      requestAnimationFrame(() => requestAnimationFrame(() => { body.style.paddingTop = '300px'; }));
    })();`);
    // Two blocks that stay side by side on a phone.
    await mutate({ width: 390, height: 844 }, (page) => page.evaluate(() => {
      Object.assign(document.querySelector('.ui-app__body').lastElementChild.style, { flexWrap: 'nowrap' });
    }), 'do not stack', fit);
    // The band's group gap with the body's gap on top, as the kit drew it before #953.
    await mutate(desk, async (page) => {
      await page.addStyleTag({ content: '.ui-app__body > .ui-stats + * { margin-top: var(--space-8); }' });
      await page.evaluate(frames);
    }, 'below the band', fit);
    // A chart card as narrow as the exceptions card, as the dashboard was before #953: its
    // table hides the Total column, and the Table view runs past the screen.
    for (const says of ['hides', 'below the']) {
      await mutate(desk, async (page) => {
        await page.evaluate(() => { document.querySelector('.ui-app__body').lastElementChild.firstElementChild.style.flexBasis = '18rem'; });
        await page.getByRole('radiogroup', { name: /view/i }).first().getByRole('radio', { name: 'Table' }).click();
        await page.evaluate(frames);
      }, says, fit);
    }
    await mutate(desk, (page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') setTimeout(() => document.activeElement.blur());
    }, true)), 'focus left', period);
    await mutate(desk, (page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') document.querySelector('#storybook-root').style.minWidth = '200vw';
    }, true)), 'sideways', period);
    // A view switch whose keys do nothing: the click before already chose Table, so only the
    // check after the first key pair sees it.
    await mutate(desk, (page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true)), 'Chart view did not open', view);
    // A page that drops with no input, as a late banner above it would push it.
    await mutate(desk, async (page) => {
      await page.evaluate(() => { document.querySelector('.ui-app__body').style.marginTop = '400px'; });
      await page.evaluate(frames);
    }, 'layout shift', period);
    // A fixed bar that jumps on a key, as a sticky header that a reflow moves.
    await mutate(desk, (page) => page.evaluate(() => {
      const bar = document.createElement('div');
      bar.style.cssText = 'position: fixed; top: 0; left: 0; width: 10px; height: 10px;';
      document.body.append(bar);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') bar.style.top = '20px'; }, true);
    }), 'fixed element moved', period);
    assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
