/* Rule: the steps pager's First, Previous and Next are square ghost glyphs with a name and a title
 * that keep working with a mouse, a touch and the keyboard (#953). The steps stand right after the
 * count, at most the pager's 16px gap away (#877). Each key, click and tap turns the page, keeps
 * the focus in the pager, keeps Previous and Next within 1px of where they stood from the
 * pager's start, keeps the cumulative layout shift under 0.1 and causes no sideways scroll. With
 * scrollOnPageChange, a press at the foot of a long table brings the table's start into view.
 *
 * Off unless PAGER_STEPS=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js PAGER_STEPS=1 \
 *     node --test stories/pagination-steps.test.js
 *
 * It opens react-pagination--steps (page 24 of 49) in a new context at each of ten window
 * sizes and on six devices: the Galaxy Z Fold 7 and Flip 7 and their cover screens from
 * Playwright's list, and a two-screen phone of 466×678 and 890×626 at scale 3 with touch.
 * The walk presses Enter on Next, Shift+Tab and Enter on Previous, then clicks or taps First and
 * Next. On page 1 First keeps its place hidden, and the focus goes to the nearest live step, Next.
 * Then it opens react-pagination--scroll-to-table, scrolls to the pager at the foot of the
 * table, clicks or taps Next and reads where the table's start stands. Under that table the count,
 * the steps and the rows select stand on one row, before and after the press, and the select keeps
 * "Rows" as its accessible name, draws no edge and no ground at rest, takes a fill and no edge under
 * a mouse, and shows its focus ring after a Tab from Next, and is 44px high on a touch screen (#904). Last it opens react-pagination--steps-with-sizes at
 * 320×800, where the count takes more than one line, and reads the one row and the page width.
 *
 * Its limits: one engine, the light theme and the default accent. The pager opens no part, so
 * there is no Escape to check. The one-row check reads two counts, "120 Payments" and "4,812
 * Transactions". A longer word is not measured. The select's paint is read in the light theme and from
 * computed colours; the touch height is read as the box, not as a tap: the dark theme is held by the cascade test in src/styles/pagination.test.js. The layout shift is
 * web-vitals' onCLS, which does not count a shift within 500ms of an input. The scroll walk reads the end of a smooth scroll, not its path,
 * and the story has no AppShell bar to clear: react/src/Pagination.test.tsx holds that offset. react/src/Pagination.test.tsx holds the classes and the
 * focus return in JSDOM. stories/tap-zone.test.js measures the 44px tap floor.
 * why: docs/components.md#pagination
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
const STORY = 'react-pagination--steps';
// #904: the narrowest view WCAG reflow asks for, on the story whose count has the longest word.
const NARROW_STORY = 'react-pagination--steps-with-sizes';
const NARROW = { viewport: { width: 320, height: 800 } };
const SCROLL_STORY = 'react-pagination--scroll-to-table';

// The pager's state: the status with the page a screen reader hears, the focused step, where
// the steps stand in the pager, the layout shift so far and the page's sideways overflow. The
// story centres a card that hugs the pager, so a shorter status moves the whole card. Previous
// and Next are read from the pager's start, and the gap from the count to the steps beside it.
const READ = () => {
  const nav = document.querySelector('.ui-pager');
  const steps = nav.querySelector('.ui-pager__steps').getBoundingClientRect();
  const count = nav.querySelector('.ui-pager__status').getBoundingClientRect();
  const at = (name) => nav.querySelector(`.ui-pager__step[aria-label="${name} page"]`).getBoundingClientRect();
  const box = nav.getBoundingClientRect();
  const doc = document.scrollingElement;
  const active = document.activeElement;
  return {
    status: nav.querySelector('.ui-pager__status').textContent.trim(),
    focus: nav.contains(active) ? active.getAttribute('aria-label') : null,
    glyph: [...nav.querySelectorAll('.ui-pager__step')].every((b) => b.matches('.ui-btn.ui-btn--ghost.ui-btn--sm.ui-btn--icon')
      && !b.textContent.trim() && b.title === b.getAttribute('aria-label')),
    prev: at('Previous').left - box.left, next: at('Next').left - box.left, top: steps.top - box.top,
    gap: steps.top < count.bottom ? steps.left - count.right : null,
    cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
  };
};
// #904: the parts of the pager stand on one row when each box crosses the steps' centre line.
const ONE_ROW = () => {
  const nav = document.querySelector('.ui-pager');
  const steps = nav.querySelector('.ui-pager__steps').getBoundingClientRect();
  const mid = steps.top + steps.height / 2;
  return ['.ui-pager__status', '.ui-pager__steps', '.ui-pager__size']
    .every((part) => { const box = nav.querySelector(part).getBoundingClientRect(); return box.top <= mid && box.bottom >= mid; });
};
const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
const step = (page, name) => page.locator(`.ui-pager__step[aria-label="${name} page"]`);
const press = async (page, name, touch) => (touch ? step(page, name).tap() : step(page, name).click());
const ACTIONS = [
  ['key: Enter on Next', async (page) => { await step(page, 'Next').focus(); await page.keyboard.press('Enter'); }, { status: '4,812 Transactions, page 25 of 49', focus: 'Next page' }],
  ['key: Shift+Tab and Enter on Previous', async (page) => { await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter'); }, { status: '4,812 Transactions, page 24 of 49', focus: 'Previous page' }],
  ['pointer: First', (page, touch) => press(page, 'First', touch), { status: '4,812 Transactions, page 1 of 49', focus: 'Next page' }],
  ['pointer: Next', (page, touch) => press(page, 'Next', touch), { status: '4,812 Transactions, page 2 of 49', focus: 'Next page' }],
];

async function open(browser, port, vitals, context, story = STORY) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:light`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, story);
  await page.locator('.ui-pager').waitFor();
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  return { ctx, page };
}

async function walk(page, label, touch) {
  const found = [];
  let ran = 0;
  let before = await page.evaluate(READ);
  if (!before.glyph) found.push(`${label}: a step is not a named ghost glyph`);
  for (const [name, run, want] of ACTIONS) {
    await run(page, touch);
    await page.waitForFunction((s) => document.querySelector('.ui-pager__status').textContent.trim() === s, want.status, { timeout: 3000 }).catch(() => {});
    await page.evaluate(frames);
    const after = await page.evaluate(READ);
    ran += 1;
    const at = `${label} ${name}`;
    if (after.status !== want.status) found.push(`${at}: the status is ${after.status}, not ${want.status}`);
    if (after.focus !== want.focus) found.push(`${at}: the focus left the pager or is on ${after.focus}, not ${want.focus}`);
    const moved = Math.max(Math.abs(after.prev - before.prev), Math.abs(after.next - before.next), Math.abs(after.top - before.top));
    if (moved > 1) found.push(`${at}: the steps moved ${Math.round(moved)}px`);
    if (after.gap !== null && !(after.gap <= 16.5)) found.push(`${at}: the steps stand ${Math.round(after.gap)}px after the count`);
    if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
    before = after;
  }
  return { found, ran };
}

// The table story: scroll to the pager at the table's foot, press Next, and read the table's
// start once the scroll has settled. It must stand in the view, and the focus stays on Next.
// #904: at 320px the steps and the rows select keep one row with the count, and the page does
// not scroll sideways. The count's word breaks to make the room.
async function narrowRead(page) {
  const row = await page.evaluate(ONE_ROW);
  const over = await page.evaluate(() => document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth);
  const found = [];
  if (!row) found.push('320px: the pager takes two rows');
  if (over > 0) found.push(`320px: the page scrolls ${over}px sideways`);
  return found;
}

// #904: the rows select draws no edge and no ground at rest. With a mouse it takes the quiet fill
// under the pointer and still draws no edge. A Tab from Next brings its focus ring.
const SELECT_PAINT = () => {
  const cs = getComputedStyle(document.querySelector('.ui-pager__size-select'));
  return { edge: cs.borderTopColor, ground: cs.backgroundColor, outline: cs.outlineStyle, ring: cs.outlineWidth };
};
const CLEAR = 'rgba(0, 0, 0, 0)';
async function selectWalk(page, label, touch) {
  const found = [];
  const select = page.locator('.ui-pager__size-select');
  const rest = await page.evaluate(SELECT_PAINT);
  if (rest.edge !== CLEAR || rest.ground !== CLEAR) found.push(`${label} rows select: draws an edge or a ground at rest, ${rest.edge} ${rest.ground}`);
  const high = await select.evaluate((el) => el.getBoundingClientRect().height);
  if (touch && high < 44) found.push(`${label} rows select: ${high}px high on a touch screen, under the 44px floor`);
  if (!touch) {
    await select.hover();
    const over = await page.evaluate(SELECT_PAINT);
    if (over.ground === CLEAR) found.push(`${label} rows select: no fill under the pointer`);
    if (over.edge !== CLEAR) found.push(`${label} rows select: draws an edge under the pointer, ${over.edge}`);
    await page.mouse.move(0, 0);
  }
  await page.locator('.ui-pager__step[aria-label="Next page"]').focus();
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => ({ on: document.activeElement.matches('.ui-pager__size-select'), ...(() => { const cs = getComputedStyle(document.activeElement); return { style: cs.outlineStyle, width: cs.outlineWidth }; })() }));
  if (!focus.on || focus.style === 'none' || parseFloat(focus.width) <= 0) found.push(`${label} rows select: no focus ring after Tab, ${JSON.stringify(focus)}`);
  await page.evaluate(() => document.activeElement.blur());
  return found;
}

async function scrollWalk(page, label, touch) {
  const found = [];
  await page.locator('.ui-pager').scrollIntoViewIfNeeded();
  found.push(...await selectWalk(page, `${label} scroll:`, touch));
  const row = await page.evaluate(ONE_ROW);
  const above = await page.evaluate(() => document.querySelector('#storybook-root table').getBoundingClientRect().top);
  await press(page, 'Next', touch);
  await page.waitForFunction(() => document.querySelector('.ui-pager__status').textContent.includes('page 2 of'), null, { timeout: 3000 }).catch(() => {});
  // A smooth scroll ends when scrollY holds still for three ticks of 100ms, or after 3s.
  await page.evaluate(() => new Promise((ok) => {
    let y = scrollY; let still = 0; let ticks = 0;
    const tick = () => { still = scrollY === y ? still + 1 : 0; y = scrollY; ticks += 1; if (still >= 3 || ticks > 30) ok(); else setTimeout(tick, 100); };
    setTimeout(tick, 100);
  }));
  const after = await page.evaluate(() => {
    const doc = document.scrollingElement;
    const active = document.activeElement;
    return {
      top: document.querySelector('#storybook-root table').getBoundingClientRect().top, height: innerHeight,
      status: document.querySelector('.ui-pager__status').textContent.trim(),
      focus: document.querySelector('.ui-pager').contains(active) ? active.getAttribute('aria-label') : null,
      cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
    };
  });
  const rowAfter = await page.evaluate(ONE_ROW);
  const named = await page.getByRole('combobox', { name: 'Rows' }).count();
  const at = `${label} scroll: Next`;
  if (!row || !rowAfter) found.push(`${at}: the pager takes two rows`);
  if (named !== 1) found.push(`${at}: the rows select has lost the name Rows`);
  if (after.status !== '120 Payments, page 2 of 2') found.push(`${at}: the status is ${after.status}`);
  if (above < 0 && !(after.top >= -0.5 && after.top < after.height)) found.push(`${at}: the table starts at ${Math.round(after.top)}px, not in view`);
  // At 100 rows, page 2 is the last, so Next goes disabled and the focus goes to Previous.
  if (after.focus !== 'Previous page') found.push(`${at}: the focus left the pager or is on ${after.focus}`);
  if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
  if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
  return { found, scrolled: above < 0 };
}

test('the glyph steps turn the page with keys, clicks and taps, and keep the focus and the layout', {
  skip: process.env.PAGER_STEPS !== '1' && 'set PAGER_STEPS=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'PAGER_STEPS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const built = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const id of [STORY, SCROLL_STORY]) assert.ok(built.includes(id), `the Storybook build has no ${id}`);

  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const findings = [];
    const table = [];
    for (const [label, context] of subjects) {
      const { ctx, page } = await open(browser, server.port, vitals, context);
      const touch = Boolean(context.hasTouch);
      const { found, ran } = await walk(page, label, touch);
      findings.push(...found);
      assert.equal(ran, ACTIONS.length, `${label}: ${ran} of ${ACTIONS.length} actions ran`);
      const width = await page.evaluate(() => innerWidth);
      await ctx.close();
      const table2 = await open(browser, server.port, vitals, context, SCROLL_STORY);
      const scroll = await scrollWalk(table2.page, label, touch);
      findings.push(...scroll.found);
      await table2.ctx.close();
      table.push(`${label} ${width}px ${touch ? 'touch' : 'mouse'}: ${ran} actions ${found.length ? 'fail' : 'pass'}, scroll ${scroll.scrolled ? 'measured' : 'not needed'} ${scroll.found.length ? 'fail' : 'pass'}`);
    }
    const narrow = await open(browser, server.port, vitals, NARROW, NARROW_STORY);
    const thin = await narrowRead(narrow.page);
    findings.push(...thin);
    await narrow.ctx.close();
    table.push(`320×800 ${NARROW_STORY}: ${thin.length ? 'fail' : 'pass'}`);
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, SIZES.length + DEVICES.length + DUO.length + 1, 'a size or a device was not measured');
    assert.deepEqual(findings, []);

    // The mutations: each check must see its own failure.
    const caught = [];
    for (const [says, setup] of [
      ['focus left', (page) => page.evaluate(() => document.addEventListener('keydown', () => setTimeout(() => document.activeElement.blur()), true))],
      ['sideways', (page) => page.addStyleTag({ content: '#storybook-root { min-width: 200vw; }' })],
      ['steps moved', (page) => page.evaluate(() => document.addEventListener('keydown', () => { document.querySelector('.ui-pager__steps').style.transform = 'translateY(-40px)'; }, true))],
      ['after the count', (page) => page.addStyleTag({ content: '.ui-pager--steps .ui-pager__steps { margin-inline-start: 40px; }' })],
      // First leaving the row on page 1, as it did before #877, moves Previous and Next.
      ['steps moved', (page) => page.addStyleTag({ content: '.ui-pager__step[aria-hidden="true"] { display: none; }' })],
      ['named ghost glyph', (page) => page.evaluate(() => document.querySelectorAll('.ui-pager__step').forEach((b) => b.classList.replace('ui-btn--ghost', 'ui-btn--secondary')))],
      // The pager drops with no input, as a late banner over it would push it. The pager is
      // small, so the banner is tall enough to give a shift over 0.1.
      ['layout shift', async (page) => {
        await page.evaluate(() => {
          const banner = document.createElement('div');
          banner.style.height = '900px';
          document.querySelector('#storybook-root').prepend(banner);
        });
        await page.evaluate(frames);
      }],
    ]) {
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 } });
      await setup(page);
      const { found } = await walk(page, 'mutated', false);
      caught.push([says, found.some((f) => f.includes(says)), found]);
      await ctx.close();
    }
    // The scroll walk must see a pager that does not scroll back.
    const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 } }, SCROLL_STORY);
    await page.evaluate(() => { window.scrollBy = () => {}; Element.prototype.scrollIntoView = () => {}; });
    const still = await scrollWalk(page, 'mutated', false);
    caught.push(['not in view', still.found.some((f) => f.includes('not in view')), still.found]);
    await ctx.close();
    // #904: the strip wraps as it did before, and the select loses its label.
    for (const [says, setup] of [
      ['two rows', (page) => page.addStyleTag({ content: `
        .ui-pager.ui-pager--steps { column-gap: var(--space-4); }
        .ui-pager--steps, .ui-pager--steps .ui-pager__steps { flex-wrap: wrap; }
        .ui-pager--steps .ui-pager__steps, .ui-pager--steps .ui-pager__size { flex: initial; }
        .ui-pager--steps .ui-pager__size-label { position: static; width: auto; height: auto; clip-path: none; }` })],
      ['name Rows', (page) => page.evaluate(() => document.querySelector('.ui-pager__size-label').remove())],
      ['draws an edge or a ground', (page) => page.addStyleTag({ content: '.ui-pager__size-select { --ui-field-edge: var(--field-edge); background-color: var(--field-bg); }' })],
    ]) {
      const mutated = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 } }, SCROLL_STORY);
      await setup(mutated.page);
      const { found } = await scrollWalk(mutated.page, 'mutated', false);
      caught.push([says, found.some((f) => f.includes(says)), found]);
      await mutated.ctx.close();
    }
    // #904: a mouse screen read as a touch one shows the select under the floor.
    const low = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 } }, SCROLL_STORY);
    const lowFound = await selectWalk(low.page, 'mutated', true);
    caught.push(['under the 44px floor', lowFound.some((f) => f.includes('under the 44px floor')), lowFound]);
    await low.ctx.close();
    // #904: the count's word does not break, as before this fix.
    const unbroken = await open(browser, server.port, vitals, NARROW, NARROW_STORY);
    await unbroken.page.addStyleTag({ content: '.ui-pager--steps .ui-pager__status { overflow-wrap: normal; }' });
    const wide = await narrowRead(unbroken.page);
    caught.push(['320px: the page scrolls', wide.some((f) => f.includes('320px: the page scrolls')), wide]);
    await unbroken.ctx.close();
    assert.deepEqual(caught.filter(([, seen]) => !seen).map(([says, , found]) => `${says}: ${JSON.stringify(found)}`), [], 'a mutation passed or failed for another reason: this walk cannot see it');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
