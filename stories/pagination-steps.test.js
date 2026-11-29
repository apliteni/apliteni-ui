/* Rule: First, Prev, Next and Last are outlined secondary steps that keep working with a mouse,
 * a touch and the keyboard (#877). Each key, click and tap turns the page, keeps the focus in
 * the pager, keeps the steps within 1px of where they stood at the pager's end, keeps the cumulative layout shift
 * under 0.1 and causes no sideways scroll.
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
 * The walk presses Enter on Next, Shift+Tab and Enter on Prev, then clicks or taps Last and
 * First. At an end the pressed step turns disabled, and the focus goes to the nearest live step.
 *
 * Its limits: one engine, the light theme and the default accent. The pager opens no part, so
 * there is no Escape to check. The layout shift is web-vitals' onCLS, which does not count a
 * shift within 500ms of an input. react/src/Pagination.test.tsx holds the classes and the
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

// The pager's state: the range, the focused step, where the steps stand in the pager, the
// layout shift so far and the page's sideways overflow. The story centres a card that hugs the
// pager, so a shorter range moves the whole card. The steps keep the pager's end.
const READ = () => {
  const nav = document.querySelector('.ui-pager');
  const steps = nav.querySelector('.ui-pager__steps').getBoundingClientRect();
  const box = nav.getBoundingClientRect();
  const doc = document.scrollingElement;
  const active = document.activeElement;
  return {
    status: nav.querySelector('.ui-pager__status').textContent.trim(),
    focus: nav.contains(active) ? active.textContent.trim() : null,
    outlined: [...nav.querySelectorAll('.ui-pager__step')].every((b) => b.matches('.ui-btn.ui-btn--secondary.ui-btn--sm')),
    right: box.right - steps.right, top: steps.top - box.top,
    cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
  };
};
const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
const step = (page, name) => page.locator('.ui-pager__step', { hasText: new RegExp(`^${name}$`) });
const press = async (page, name, touch) => (touch ? step(page, name).tap() : step(page, name).click());
const ACTIONS = [
  ['key: Enter on Next', async (page) => { await step(page, 'Next').focus(); await page.keyboard.press('Enter'); }, { status: '2,401–2,500 of 4,812', focus: 'Next' }],
  ['key: Shift+Tab and Enter on Prev', async (page) => { await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Enter'); }, { status: '2,301–2,400 of 4,812', focus: 'Prev' }],
  ['pointer: Last', (page, touch) => press(page, 'Last', touch), { status: '4,801–4,812 of 4,812', focus: 'Prev' }],
  ['pointer: First', (page, touch) => press(page, 'First', touch), { status: '1–100 of 4,812', focus: 'Next' }],
];

async function open(browser, port, vitals, context) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, STORY);
  await page.locator('.ui-pager').waitFor();
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  return { ctx, page };
}

async function walk(page, label, touch) {
  const found = [];
  let ran = 0;
  let before = await page.evaluate(READ);
  if (!before.outlined) found.push(`${label}: a step is not an outlined secondary button`);
  for (const [name, run, want] of ACTIONS) {
    await run(page, touch);
    await page.waitForFunction((s) => document.querySelector('.ui-pager__status').textContent.trim() === s, want.status, { timeout: 3000 }).catch(() => {});
    await page.evaluate(frames);
    const after = await page.evaluate(READ);
    ran += 1;
    const at = `${label} ${name}`;
    if (after.status !== want.status) found.push(`${at}: the range is ${after.status}, not ${want.status}`);
    if (after.focus !== want.focus) found.push(`${at}: the focus left the pager or is on ${after.focus}, not ${want.focus}`);
    const moved = Math.max(Math.abs(after.right - before.right), Math.abs(after.top - before.top));
    if (moved > 1) found.push(`${at}: the steps moved ${Math.round(moved)}px`);
    if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
    before = after;
  }
  return { found, ran };
}

test('the outlined steps turn the page with keys, clicks and taps, and keep the focus and the layout', {
  skip: process.env.PAGER_STEPS !== '1' && 'set PAGER_STEPS=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'PAGER_STEPS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  assert.ok(Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries).includes(STORY), `the Storybook build has no ${STORY}`);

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
      table.push(`${label} ${await page.evaluate(() => innerWidth)}px ${touch ? 'touch' : 'mouse'}: ${ran} actions, ${found.length ? 'fail' : 'pass'}`);
      await ctx.close();
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, SIZES.length + DEVICES.length + DUO.length, 'a size or a device was not measured');
    assert.deepEqual(findings, []);

    // The mutations: each check must see its own failure.
    const caught = [];
    for (const [says, setup] of [
      ['focus left', (page) => page.evaluate(() => document.addEventListener('keydown', () => setTimeout(() => document.activeElement.blur()), true))],
      ['sideways', (page) => page.addStyleTag({ content: '#storybook-root { min-width: 200vw; }' })],
      ['steps moved', (page) => page.evaluate(() => document.addEventListener('keydown', () => { document.querySelector('.ui-pager__steps').style.transform = 'translateY(-40px)'; }, true))],
      ['outlined', (page) => page.evaluate(() => document.querySelectorAll('.ui-pager__step').forEach((b) => b.classList.replace('ui-btn--secondary', 'ui-btn--ghost')))],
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
    assert.deepEqual(caught.filter(([, seen]) => !seen).map(([says, , found]) => `${says}: ${JSON.stringify(found)}`), [], 'a mutation passed or failed for another reason: this walk cannot see it');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
