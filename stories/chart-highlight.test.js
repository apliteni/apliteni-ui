/* Rule: on every chart kind, the mark that a hover, a key, a click or a tap makes active takes
 * its tone's hover step, the other parts keep their tone, and every painted part keeps full
 * strength. A hover, a click or a tap draws no ring. While the chart has keyboard focus, an
 * active bar, stacked part or slice also takes a ring of --strong. Each key,
 * click and tap keeps the focus in the chart, moves a fixed element by at most 1px, keeps the
 * cumulative layout shift under 0.1 and causes no sideways scroll. Escape closes the readout.
 *
 * Off unless CHART_HIGHLIGHT=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js CHART_HIGHLIGHT=1 \
 *     node --test stories/chart-highlight.test.js
 *
 * The subjects are found, not listed: the first chart of each kind in the React chart stories,
 * where a kind is the chart's variant and look classes. A sweep that finds fewer than 17 kinds
 * fails. Each kind opens at ten window sizes and on six devices, in light and dark: the Galaxy
 * Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen phone of
 * 466×678 and 890×626 at scale 3 with touch. On each chart the walk hovers the second mark with
 * a mouse, focuses the chart, presses ArrowRight and End, clicks or taps the second mark and the
 * last mark, then presses Escape. After each step it reads the checks. Mutation arms then strip
 * the active class, paint the active mark in another colour, give every part the hover step, drop
 * the focus ring, ring a clicked mark, dim every mark, blur the chart, swallow Escape, widen the
 * page, drop the page on focus and move a fixed bar, and the checks must report each one.
 *
 * Its limits: one engine and the default accent. A painted mark is an SVG shape with a tone
 * class; its strength is its computed opacity times its fill or stroke opacity, its paint is its
 * computed fill, or the stroke of a point, and its ring is its computed stroke, not the colour a
 * reader sees. The hover step is the part's own computed --ui-chart-hover. Which mark lights
 * for which readout is read in JSDOM, in react/src/Chart.highlight.test.tsx. The fixed check
 * reads every element the page fixes, except the readout, and the Storybook canvas has none.
 * The layout shift is web-vitals' onCLS, which does not count a shift within 500ms of an input.
 * The check counts the shift the walk adds. Some chart stories shift at load on a phone or a low
 * landscape window, on main too, and the highlight cannot cause or cure that.
 * why: docs/components/tables-and-figures.md#chart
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
const KINDS = 17;

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
// The reduced-motion sheet gives each change a 0.01ms transition, so a strength is read after it.
const settled = () => Promise.all(document.getAnimations()
  .filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {})));

// Each chart's kind: its variant and look classes.
const KIND_OF = () => [...document.querySelectorAll('#storybook-root .ui-chart')].map((chart) => [...chart.classList]
  .filter((c) => c.startsWith('ui-chart--') && c !== 'ui-chart--pick').sort().join(' '));

// The walked chart's state: the focus, the open readout, the active parts, the paint, the ring
// and the strength of each painted part, the boxes of the fixed elements, the layout shift so far
// and the page's sideways overflow.
const READ = (index) => {
  const chart = document.querySelectorAll('#storybook-root .ui-chart')[index];
  const doc = document.scrollingElement;
  // The probe takes no transition, so a colour reads at once and not at its start.
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.transition = 'none';
  const rgb = (value) => { probe.style.color = value; return getComputedStyle(probe).color; };
  const ring = rgb('var(--strong)');
  const parts = [...chart.querySelectorAll('svg [class*="ui-chart__tone--"]:not(linearGradient)')];
  const filled = (el) => /\bui-chart__(bar|segment)\b/.test(el.getAttribute('class'));
  const ringed = (el) => filled(el) && getComputedStyle(el).stroke === ring;
  const stepped = (el) => {
    const style = getComputedStyle(el);
    return (filled(el) ? style.fill : style.stroke) === rgb(style.getPropertyValue('--ui-chart-hover').trim());
  };
  const strength = (el) => {
    const style = getComputedStyle(el);
    return Number(style.opacity) * Math.min(Number(style.fillOpacity), Number(style.strokeOpacity));
  };
  const active = parts.filter((el) => el.classList.contains('is-active'));
  const keyed = chart.querySelector('.ui-chart__frame').matches(':focus-visible');
  const state = {
    cls: window.__cls,
    over: doc.scrollWidth - doc.clientWidth,
    focus: chart.contains(document.activeElement),
    open: Boolean(chart.querySelector('.ui-tip.is-open')),
    lit: active.length,
    keyed,
    dull: active.filter((el) => !stepped(el)).length,
    changed: parts.filter((el) => !active.includes(el) && stepped(el)).length,
    bare: keyed ? active.filter((el) => filled(el) && !ringed(el)).length : 0,
    ringed: parts.filter(ringed).length,
    stray: parts.filter((el) => !active.includes(el) && ringed(el)).length,
    weak: parts.map(strength).filter((o) => o < 1),
    fixed: [...document.querySelectorAll('body *')]
      .filter((el) => !el.closest('.ui-tip') && getComputedStyle(el).position === 'fixed')
      .map((el) => { const b = el.getBoundingClientRect(); return [b.left, b.top]; }),
  };
  probe.remove();
  return state;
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

// One chart's walk. Each step acts, waits for the frames and the transitions, and reads the checks.
async function walk(page, label, index, touch) {
  const found = [];
  const chart = page.locator('#storybook-root .ui-chart').nth(index);
  const frame = chart.locator('.ui-chart__frame');
  const hits = chart.locator('svg [data-mark] .ui-chart__hit');
  const press = (hit) => async () => { await hit.scrollIntoViewIfNeeded(); await (touch ? hit.tap() : hit.click()); };
  await frame.scrollIntoViewIfNeeded();
  const how = touch ? 'tap' : 'click';
  const steps = [
    ...touch ? [] : [['hover: the second mark', () => hits.nth(1).hover()]],
    ['key: focus', () => frame.focus()],
    ['key: ArrowRight', () => page.keyboard.press('ArrowRight')],
    ['key: End', () => page.keyboard.press('End')],
    [`${how}: the second mark`, press(hits.nth(1))],
    [`${how}: the last mark`, press(hits.last())],
    ['key: Escape', () => page.keyboard.press('Escape')],
  ];
  let before = await page.evaluate(READ, index);
  const loaded = before.cls;
  for (const [name, act] of steps) {
    await act();
    await page.evaluate(frames);
    await page.evaluate(settled);
    const s = await page.evaluate(READ, index);
    const at = `${label} ${name}`;
    // A hover moves no focus, so the focus checks start with the key that focuses the chart.
    if (!s.focus && !name.startsWith('hover')) found.push(`${at}: the focus left the chart`);
    if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
    if (s.cls - loaded >= 0.1) found.push(`${at}: layout shift ${(s.cls - loaded).toFixed(3)}`);
    if (name === 'key: Escape' && s.open) found.push(`${at}: Escape did not close the readout`);
    if (s.open && !s.lit) found.push(`${at}: no painted part is active, so no mark stands out`);
    if (s.dull) found.push(`${at}: ${s.dull} active parts do not take their hover step`);
    if (s.changed) found.push(`${at}: ${s.changed} parts that are not active take the hover step`);
    if (s.bare) found.push(`${at}: ${s.bare} active bars, parts or slices have no focus ring`);
    if (s.stray) found.push(`${at}: ${s.stray} parts that are not active have the ring`);
    if (!s.keyed && s.ringed) found.push(`${at}: ${s.ringed} parts have the ring with no keyboard focus`);
    if (s.weak.length) found.push(`${at}: ${s.weak.length} parts draw under full strength, at ${s.weak[0]}`);
    if (!s.open && s.ringed) found.push(`${at}: ${s.ringed} parts keep the ring with no readout`);
    if (s.fixed.length !== before.fixed.length
      || s.fixed.some(([x, y], i) => Math.abs(x - before.fixed[i][0]) > 1 || Math.abs(y - before.fixed[i][1]) > 1)) {
      found.push(`${at}: a fixed element moved`);
    }
    before = s;
  }
  return { found, ran: steps.length };
}

test('every chart kind gives its active mark the hover step at full strength, through each hover, key, click and tap', {
  skip: process.env.CHART_HIGHLIGHT !== '1' && 'set CHART_HIGHLIGHT=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'CHART_HIGHLIGHT=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const stories = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries)
    .filter((id) => id.startsWith('react-chart--'));
  assert.ok(stories.length >= 20, `${stories.length} chart stories in the build. A discovery that collapsed measures nothing.`);

  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    // The first chart of each kind, found once at 1280px.
    const kinds = new Map();
    for (const story of stories) {
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, story, 'light');
      (await page.evaluate(KIND_OF)).forEach((kind, index) => { if (!kinds.has(kind)) kinds.set(kind, { story, index }); });
      await ctx.close();
    }
    assert.ok(kinds.size >= KINDS, `${kinds.size} chart kinds found: ${[...kinds.keys()].join(', ')}. The sweep is the coverage.`);

    const findings = [];
    let walked = 0;
    const table = [];
    for (const [label, context] of subjects) {
      let actions = 0;
      const missed = [];
      for (const theme of THEMES) {
        for (const [kind, { story, index }] of kinds) {
          const { ctx, page } = await open(browser, server.port, vitals, context, story, theme);
          const { found, ran } = await walk(page, `${label} ${theme} ${kind}`, index, Boolean(context.hasTouch));
          missed.push(...found);
          actions += ran;
          walked += 1;
          await ctx.close();
        }
      }
      findings.push(...missed);
      table.push(`| ${label} | ${kinds.size} | ${actions} | ${missed.length ? 'fail' : 'pass'} |`);
    }
    process.stdout.write(`| Size or device | Kinds | Actions | Result |\n| --- | --- | --- | --- |\n${table.join('\n')}\n`);
    assert.equal(walked, subjects.length * THEMES.length * kinds.size, 'a size, a theme or a kind was not walked');
    assert.deepEqual(findings, []);

    // Each check must see its own failure on one kind at a phone size.
    const [kind, { story, index }] = [...kinds].find(([k]) => k.includes('donut')) ?? [...kinds][0];
    const phone = { viewport: { width: 390, height: 844 } };
    const caught = [];
    const mutate = async (setup, says) => {
      const { ctx, page } = await open(browser, server.port, vitals, phone, story, 'light');
      await setup(page);
      const { found } = await walk(page, `mutated ${kind}`, index, false);
      caught.push([says, found.some((f) => f.includes(says))]);
      await ctx.close();
    };
    await mutate((page) => page.evaluate(() => new MutationObserver((records) => records.forEach(({ target }) => {
      if (target.classList?.contains('is-active')) target.classList.remove('is-active');
    })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true })),
    'no mark stands out');
    await mutate((page) => page.addStyleTag({ content: '.ui-chart__svg .is-active { fill: rgb(1, 2, 3) !important; stroke: rgb(1, 2, 3) !important; }' }),
      'do not take their hover step');
    await mutate((page) => page.addStyleTag({ content: '.ui-chart__svg [class*="ui-chart__tone--"] { --ui-chart-tone: var(--ui-chart-hover) !important; }' }),
      'not active take the hover step');
    await mutate((page) => page.addStyleTag({ content: '.ui-chart__svg * { stroke: none !important; }' }), 'have no focus ring');
    await mutate((page) => page.addStyleTag({ content: '.ui-chart__frame:focus :is(.ui-chart__bar, .ui-chart__segment).is-active { stroke: var(--strong) !important; }' }),
      'with no keyboard focus');
    await mutate((page) => page.addStyleTag({ content: '.ui-chart__svg * { opacity: 0.4 !important; }' }), 'under full strength');
    await mutate((page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') setTimeout(() => document.activeElement.blur());
    }, true)), 'focus left');
    await mutate((page) => page.evaluate(() => window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') e.stopImmediatePropagation();
    }, true)), 'Escape did not close');
    await mutate((page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
      if (e.key === 'End') document.querySelector('#storybook-root').style.minWidth = '200vw';
    }, true)), 'sideways');
    // A script focus is no input, so a card that drops on it counts as a shift.
    await mutate((page) => page.evaluate(() => document.addEventListener('focusin', () => {
      document.querySelector('#storybook-root').style.paddingTop = '400px';
    }, { once: true })), 'layout shift');
    // A fixed bar that jumps on a key, as a sticky header that a reflow moves.
    await mutate((page) => page.evaluate(() => {
      const bar = document.body.appendChild(document.createElement('div'));
      bar.style.cssText = 'position: fixed; top: 0; left: 0; width: 10px; height: 10px;';
      document.addEventListener('keydown', (e) => { if (e.key === 'End') bar.style.top = '40px'; }, true);
    }), 'a fixed element moved');
    assert.deepEqual(caught.filter(([, seen]) => !seen).map(([says]) => says), [], 'a mutation passed: this gate cannot see it');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
