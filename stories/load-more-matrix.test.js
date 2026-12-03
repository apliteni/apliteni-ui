/* Rule: the LoadMore stories hold at every size (#969). Load more adds the next page by key and
 * by click or tap. The view does not move, the focus goes to the first new row, and that row is
 * in the view. A failed load puts Retry in the part's place with the focus. The new rows, the
 * error and the end line fade in. The infinite list loads when its end comes near the view,
 * shows only the busy dots on the text edge while it loads, and stops after an error until
 * Retry. The end line is a thin line across the part, with no visible words, and takes the kit ring. Each step moves a fixed element by at most 1px, keeps the cumulative layout
 * shift under 0.1 and causes no sideways scroll. LoadMore opens no part, so no step has an
 * Escape to check.
 *
 * Off unless LOAD_MORE_MATRIX=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js LOAD_MORE_MATRIX=1 \
 *     node --test stories/load-more-matrix.test.js
 *
 * Chromium opens each story at ten window sizes and on six devices, in light and dark: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch.
 *
 * Its limits: the default accent. Chromium touch is sent through the DevTools protocol, so it is
 * not a finger on glass. The layout shift is web-vitals' onCLS, which does not count a shift
 * within 500ms of an input. A story load takes 900ms, so the rows that it adds move the part and
 * count: 0.062 on the Galaxy Z Flip 7 Cover and 0.076 at 844×390.
 *
 * The accepted limit (#969, d7): two loads that land less than 1s apart join one session window,
 * 0.109 on the Flip 7 Cover. A press within 1s of the font swap joins it too, 0.116 at 844×390.
 * Placeholder rows at the press would keep the move inside the 500ms, and the owner chose none.
 * So the walk starts 1.1s after the page settles and waits 1.1s after each load, as a reader who
 * reads the new rows. The source half is in react/src/LoadMore.test.tsx.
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
const MORE = 'react-loadmore--default';
const AUTO = 'react-loadmore--infinite';
const END = 'react-loadmore--end';

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

// The page's state: the layout shift so far, the sideways overflow, the fixed boxes, the rows
// on screen, the scroll and the row or the part that has the focus.
const READ = () => {
  const doc = document.scrollingElement;
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
  const rows = [...document.querySelectorAll('tbody tr')].filter((tr) => /REQ-\d/.test(tr.textContent)).length;
  const focus = document.activeElement;
  const row = focus?.matches('tbody tr') ? [...focus.parentElement.children].indexOf(focus) + 1 : 0;
  const part = row || focus?.closest('.ui-pager--more') ? focus.getBoundingClientRect() : null;
  return { cls: window.__cls, over: doc.scrollWidth - doc.clientWidth, fixed, rows, y: scrollY,
    focus: row ? `row ${row}` : part ? focus.textContent.trim() : null,
    hidden: part && (part.top < -1 || part.bottom > innerHeight + 1) ? `${Math.round(part.top)} to ${Math.round(part.bottom)}` : null };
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
  // The walk starts after the session window of the page load has closed (1s with no shift),
  // so a step's shift is not added to the shifts of the font swap.
  await page.waitForTimeout(1100);
  return { ctx, page };
}

/** Every case that the gate must measure for one subject. It is built apart from the walk. */
const census = (label) => THEMES.flatMap((theme) => [`${label} ${theme} load more`, `${label} ${theme} infinite`]);

/** Reads the page checks after a step, against the state before it. A step that brings rows
 *  also gives the scroll at the press: the rows must not move the view. */
async function check(page, at, before, found, y = null) {
  await page.evaluate(frames);
  const s = await page.evaluate(READ);
  if (y !== null && Math.abs(s.y - y) > 1) found.push(`${at}: the view moved from ${Math.round(y)}px to ${Math.round(s.y)}px`);
  if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
  if (s.cls >= 0.1) found.push(`${at}: layout shift ${s.cls.toFixed(3)}`);
  if (s.hidden) found.push(`${at}: the focused part is out of the view, at ${s.hidden}px of ${await page.evaluate(() => innerHeight)}px`);
  const moved = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 1);
  if (s.fixed.length !== before.fixed.length || s.fixed.some((box, i) => moved(box, before.fixed[i]))) {
    found.push(`${at}: a fixed element moved`);
  }
  return s;
}

/** Waits for the load in flight to end: no busy button, and the rows or the error are in. */
const settle = (page) => page.waitForFunction(() => !document.querySelector('.ui-pager--more [aria-busy="true"]'), null, { timeout: 5000 });

/** Presses the control, and returns the scroll at the press. */
const press = async (page, touch, how, name) => {
  const control = page.getByRole('button', { name });
  if (how === 'key') { await control.focus(); await page.keyboard.press('Enter'); } else if (touch) await control.tap({ timeout: 5000 }); else await control.click({ timeout: 5000 });
  return page.evaluate(() => scrollY);
};

/** What a step brings fades in: the first new row, and the error or the end line. */
async function fades(page, step, from, found) {
  const names = await page.evaluate((n) => {
    const action = document.querySelector('.ui-pager--more > :last-child');
    return [n === null ? null : document.querySelectorAll('.ui-table tbody tr')[n], action.matches('.ui-btn') ? null : action]
      .filter(Boolean).map((el) => [el.textContent.trim().slice(0, 20), getComputedStyle(el).animationName]);
  }, from);
  for (const [what, name] of names) if (name !== 'ui-arrive') found.push(`${step}: "${what}" does not fade in`);
}

// Load more by key, then by click or tap: the story's second load fails, so Retry takes the
// place and the focus. Retry by click or tap, then Load more by key to the end line.
async function walkMore(page, label, touch, found, seen) {
  const at = `${label} load more`;
  const pointer = touch ? 'tap' : 'click';
  let before = await page.evaluate(READ);
  const steps = [['key', 'Load more', 50, 'row 26'], [pointer, 'Load more', 50, 'Retry'], [pointer, 'Retry', 75, 'row 51'], ['key', 'Load more', 87, 'row 76']];
  for (const [how, name, rows, focus] of steps) {
    const step = `${at} ${name} ${how}`;
    const from = before.rows;
    const y = await press(page, touch, how, name);
    const busy = await page.evaluate(() => document.querySelector('.ui-pager--more .ui-btn')?.textContent.trim());
    if (busy !== 'Load more') found.push(`${step}: the busy button changed to "${busy}"`);
    await settle(page);
    before = await check(page, step, before, found, rows > from ? y : null);
    await fades(page, step, rows > from ? from : null, found);
    if (before.rows !== rows) found.push(`${step}: ${before.rows} rows, ${rows} expected`);
    if (before.focus !== focus) found.push(`${step}: the focus is on "${before.focus}", "${focus}" expected`);
    // A reader reads the new rows before the next press: the accepted limit below.
    await page.waitForTimeout(1100);
  }
  seen.add(at);
}

// The infinite list: a scroll to the end loads the next page, and the busy button draws no
// box. The second load fails and the list stops until Retry, which loads the page.
async function walkAuto(page, label, touch, found, seen) {
  const at = `${label} infinite`;
  let before = await page.evaluate(READ);
  const toEnd = () => page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
  await toEnd();
  const y = await page.evaluate(() => scrollY);
  const box = await page.waitForFunction(() => {
    const b = document.querySelector('.ui-pager--more [aria-busy="true"]');
    if (!b) return null;
    const s = getComputedStyle(b);
    return { border: s.borderTopColor, ground: s.backgroundColor, dots: b.querySelector('.ui-btn__dots i').getBoundingClientRect().left - b.getBoundingClientRect().left };
  }, null, { timeout: 5000 }).then((h) => h.jsonValue()).catch(() => null);
  if (!box) found.push(`${at}: the scroll to the end did not load`);
  else if (![box.border, box.ground].every((c) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent')) found.push(`${at}: the busy button draws a box ${JSON.stringify(box)}`);
  else if (box.dots > 1) found.push(`${at}: the busy dots stand ${box.dots.toFixed(1)}px off the text edge`);
  await settle(page);
  before = await check(page, `${at} scroll`, before, found, y);
  if (before.rows !== 50) found.push(`${at} scroll: ${before.rows} rows, 50 expected`);
  await toEnd();
  await page.waitForSelector('.ui-pager--more [role="alert"]', { timeout: 5000 }).catch(() => found.push(`${at}: the second load did not fail`));
  await toEnd();
  await page.waitForTimeout(1200);
  before = await check(page, `${at} error`, before, found);
  if (before.rows !== 50) found.push(`${at} error: the list loaded by itself after the error`);
  const retried = await press(page, touch, touch ? 'tap' : 'click', 'Retry');
  await settle(page);
  before = await check(page, `${at} Retry`, before, found, retried);
  if (before.rows < 75) found.push(`${at} Retry: ${before.rows} rows, at least 75 expected`);
  seen.add(at);
}

// The end line is a border across the part, with its words for a screen reader only. It
// takes the focus from a script after a key, and shows the kit ring, not the browser's outline.
async function walkEnd(page, label, found) {
  const line = await page.evaluate(() => {
    const end = document.querySelector('.ui-pager--more .ui-pager__end');
    const s = getComputedStyle(end);
    const words = end.querySelector('.ui-sr').getBoundingClientRect();
    return { style: s.borderTopStyle, width: end.getBoundingClientRect().width, part: end.parentElement.getBoundingClientRect().width,
      text: end.textContent, seen: words.width * words.height > 1 };
  });
  if (line.style !== 'solid' || line.width < line.part - 1) found.push(`${label} end line: no line across the part ${JSON.stringify(line)}`);
  if (line.seen || !/^No more requests$/.test(line.text)) found.push(`${label} end line: the words are not for a screen reader only ${JSON.stringify(line)}`);
  await page.keyboard.press('Shift');
  await page.focus('.ui-pager--more .ui-pager__end');
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  if (ring !== 'solid') found.push(`${label} end line: the focus shows a "${ring}" outline, not the kit ring`);
}

function setup(pw) {
  assert.ok(pw, 'LOAD_MORE_MATRIX=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const id of [MORE, AUTO, END]) assert.ok(ids.includes(id), `the Storybook build has no ${id}`);
  return { build, vitals: readFileSync(process.env.UI_WEB_VITALS, 'utf8') };
}

test('the LoadMore stories keep the focus and hold through each key, click, tap and scroll', {
  skip: process.env.LOAD_MORE_MATRIX !== '1' && 'set LOAD_MORE_MATRIX=1',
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
      expected.push(...census(label));
      for (const theme of THEMES) {
        const at = `${label} ${theme}`;
        await run(context, MORE, theme, (page) => walkMore(page, at, touch, mine, seen));
        await run(context, AUTO, theme, (page) => walkAuto(page, at, touch, mine, seen));
      }
      if (label === '1280×800') for (const theme of THEMES) await run(context, END, theme, (page) => walkEnd(page, `${label} ${theme}`, mine));
      findings.push(...mine);
      table.push(`| ${label} | ${context.viewport.width}×${context.viewport.height} | ${touch ? 'touch' : 'mouse'} | ${mine.length ? 'fail' : 'pass'} |`);
    }
    process.stdout.write(`| Size or device | Viewport | Input | Result |\n| --- | --- | --- | --- |\n${table.join('\n')}\n`);
    assert.equal(expected.length, subjects.length * THEMES.length * 2, 'the census lost a subject');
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
    // A Retry that does not take the focus, as the draft did before the focus handover.
    // It blurs Retry when the focus arrives, so it runs after the part's own focus call.
    await mutate(MORE, (page) => page.evaluate(() => document.addEventListener('focusin', (e) => {
      if (e.target.textContent === 'Retry') e.target.blur();
    })), 'the focus is on', (page, found) => walkMore(page, 'mutated', false, found, new Set()));
    await mutate(MORE, (page) => page.evaluate(() => document.addEventListener('click', () => {
      document.querySelector('#storybook-root').style.minWidth = '200vw';
    }, true)), 'sideways', (page, found) => walkMore(page, 'mutated', false, found, new Set()));
    // A part that scrolls the focus into view after a page lands, as the draft did, moves the
    // view past the new rows. One that puts the focus out of the view is seen too.
    await mutate(MORE, (page) => page.evaluate(() => document.addEventListener('focusin', (e) => {
      if (e.target.matches('tbody tr')) document.querySelector('.ui-pager--more').scrollIntoView({ block: 'nearest' });
    })), 'the view moved', (page, found) => walkMore(page, 'mutated', false, found, new Set()));
    await mutate(MORE, (page) => page.evaluate(() => document.addEventListener('focusin', (e) => {
      if (e.target.matches('tbody tr')) window.scrollTo(0, 0);
    })), 'out of the view', (page, found) => walkMore(page, 'mutated', false, found, new Set()));
    await mutate(MORE, (page) => page.addStyleTag({ content: '[data-arrived] { animation: none !important; }' }),
      'does not fade in', (page, found) => walkMore(page, 'mutated', false, found, new Set()));
    await mutate(AUTO, (page) => page.addStyleTag({ content: '.ui-pager--more .ui-btn__dots { justify-content: center !important; }' }),
      'off the text edge', (page, found) => walkAuto(page, 'mutated', false, found, new Set()));
    await mutate(END, (page) => page.addStyleTag({ content: '.ui-pager--more .ui-pager__end:focus-visible { outline-style: auto !important; }' }),
      'not the kit ring', (page, found) => walkEnd(page, 'mutated', found));
    await mutate(END, (page) => page.addStyleTag({ content: '.ui-pager--more .ui-pager__end { border-top-style: none !important; }' }),
      'no line across', (page, found) => walkEnd(page, 'mutated', found));
    await mutate(AUTO, (page) => page.addStyleTag({ content: '.ui-pager--more .ui-btn[aria-busy="true"] { border-color: red !important; }' }),
      'draws a box', (page, found) => walkAuto(page, 'mutated', false, found, new Set()));
    await mutate(MORE, async (page) => {
      await page.evaluate(() => { document.querySelector('#storybook-root').style.marginTop = '400px'; });
      await page.waitForFunction(() => window.__cls >= 0.1);
    }, 'layout shift', (page, found) => walkMore(page, 'mutated', false, found, new Set()));
    assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
