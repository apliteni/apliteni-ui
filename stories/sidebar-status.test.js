/* Rule: a group row with a status keeps working with the keyboard, a mouse and a touch on the
 * open rail, the folded rail and in the phone menu (#965). Keyboard focus and the first tap open
 * the readout and leave the group closed. Enter, Space, a click and the next tap open or close
 * the group, and one tap closes an open group. An open group fades its sign out. On the folded
 * rail each shown row shows a glyph, a sign or a dot. Each step keeps the focus in the open part, keeps the
 * row within 1px of where it stood, keeps the cumulative layout shift under 0.1 and causes no
 * sideways scroll. Escape closes the readout, and then the phone menu.
 *
 * Off unless SIDEBAR_STATUS=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js SIDEBAR_STATUS=1 \
 *     node --test stories/sidebar-status.test.js
 *
 * It opens react-appshell--group-status and react-appshell--group-status-folded in a new context
 * at each of ten window sizes and on six devices: the Galaxy Z Fold 7 and Flip 7 and their cover
 * screens from Playwright's list, and a two-screen phone of 466×678 and 890×626 at scale 3 with
 * touch. Where the Menu button shows, the walk opens the menu first and walks the row there.
 *
 * Its limits: one engine, the light theme and the default accent. A mouse walk reads a click,
 * not the 300ms hover wait. The layout shift is web-vitals' onCLS, which does not count a shift
 * within 500ms of an input. react/src/SidebarNav.test.tsx and react/src/AppShell.test.tsx hold
 * the names, the sign and the first tap in JSDOM. stories/sidebar-edges.test.js measures the
 * rows' edges, and stories/tap-zone.test.js the 44px tap floor. No story has a status group with
 * no glyph, so the dot on that group is held in JSDOM, by the selector it matches.
 * why: docs/components/page-structure.md#sidebar-navigation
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
const STORIES = ['react-appshell--group-status', 'react-appshell--group-status-folded'];
const NAME = 'Workspace, 3 failed syncs';

// The row's state in the open part: the phone menu while it is open, else the rail.
const READ = () => {
  const part = document.querySelector('[role="dialog"]') ?? document.querySelector('.ui-app__rail');
  const row = part && [...part.querySelectorAll('.ui-nav__toggle')].find((b) => b.textContent.includes('Workspace'));
  if (!row) return { missing: true };
  const box = row.getBoundingClientRect();
  const doc = document.scrollingElement;
  // On the folded rail each shown row shows a glyph, a sign or the dot, so no row is a blank target.
  const seen = (el, pseudo) => el && getComputedStyle(el, pseudo).content !== 'none' && getComputedStyle(el, pseudo).opacity !== '0';
  const blank = part.closest('.ui-app.is-collapsed') ? [...part.querySelectorAll('.ui-nav__item')]
    .filter((r) => r.getClientRects().length && !seen(r.querySelector('.ui-nav__ic')) && !seen(r.querySelector('.ui-nav__sign'))
      && !seen(r, '::after')).map((r) => r.textContent.trim()) : [];
  return {
    dialog: Boolean(document.querySelector('[role="dialog"]')),
    name: row.getAttribute('aria-label'),
    expanded: row.getAttribute('aria-expanded') === 'true',
    sign: [...row.querySelectorAll('.ui-nav__sign')].some((s) => getComputedStyle(s).opacity !== '0'),
    readout: Boolean(row.closest('.ui-tip-host')?.querySelector(':scope > .ui-tip.is-open')),
    focus: document.activeElement === row ? 'row' : part.contains(document.activeElement) ? 'part' : 'away',
    x: box.left, y: box.top, cls: window.__cls, over: doc.scrollWidth - doc.clientWidth, blank,
  };
};
const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
// The menu slides in and a list fades in: the walk reads a row once every animation has ended.
const settled = () => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
const row = (page) => page.locator('[role="dialog"] .ui-nav__toggle, .ui-app__rail .ui-nav__toggle').filter({ hasText: 'Workspace' }).filter({ visible: true });
// Each step and the state it must leave. A tap holds the action once; a click runs it.
const closedOpen = { expanded: false, sign: true, readout: true };
const STEPS = [
  ['key: Tab to the row', async (page) => {
    await page.locator('[role="dialog"] .ui-nav__item, .ui-app__rail .ui-nav__item').filter({ hasText: 'Reports' }).filter({ visible: true }).focus();
    await page.keyboard.press('Tab');
  }, () => closedOpen],
  ['key: Enter', (page) => page.keyboard.press('Enter'), () => ({ expanded: true, sign: false, readout: false })],
  ['key: Space', (page) => page.keyboard.press(' '), () => closedOpen],
  ['key: Escape', (page) => page.keyboard.press('Escape'), () => ({ expanded: false, sign: true, readout: false })],
  ['pointer: first', (page, touch) => (touch ? row(page).tap() : row(page).click()),
    (touch) => (touch ? closedOpen : { expanded: true, sign: false, readout: false })],
  ['pointer: next', (page, touch) => (touch ? row(page).tap() : row(page).click()),
    (touch) => (touch ? { expanded: true, sign: false, readout: false } : { expanded: false, sign: true })],
  // The open group has no readout, so one tap closes it.
  ['pointer: close', (page, touch) => (touch ? row(page).tap() : row(page).click()),
    (touch) => (touch ? { expanded: false, sign: true } : { expanded: true, sign: false })],
];

async function open(browser, port, vitals, context, story) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:light`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, story);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  return { ctx, page };
}

async function walk(page, label, touch) {
  const found = [];
  let ran = 0;
  const menu = page.getByRole('button', { name: 'Menu' });
  const phone = await menu.isVisible();
  if (phone) {
    await (touch ? menu.tap() : menu.click());
    await page.getByRole('dialog').waitFor();
    await page.evaluate(settled);
    await page.evaluate(frames);
  }
  let before = await page.evaluate(READ);
  if (before.missing) return { found: [`${label}: no Workspace row in the open part`], ran, phone };
  if (before.name !== NAME) found.push(`${label}: the row is named "${before.name}"`);
  for (const [name, run, want] of STEPS) {
    await run(page, touch);
    await page.evaluate(settled);
    await page.evaluate(frames);
    const after = await page.evaluate(READ);
    ran += 1;
    const at = `${label} ${name}`;
    for (const [key, value] of Object.entries(want(touch))) {
      if (after[key] !== value) found.push(`${at}: ${key} is ${after[key]}, not ${value}`);
    }
    if (after.dialog !== phone) found.push(`${at}: the phone menu is ${after.dialog ? 'open' : 'closed'}`);
    if (after.focus !== 'row') found.push(`${at}: the focus is ${after.focus}, not on the row`);
    const moved = Math.max(Math.abs(after.x - before.x), Math.abs(after.y - before.y));
    if (moved > 1) found.push(`${at}: the row moved ${Math.round(moved)}px`);
    if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
    if (after.blank.length) found.push(`${at}: a blank row on the folded rail: ${after.blank.join(', ')}`);
    before = after;
  }
  if (phone) {
    // A mouse leaves the row, so no hover wait opens a readout during the check. An open readout
    // takes the first Escape. The next one reaches the menu, and the focus goes back to Menu.
    if (!touch) await page.mouse.move(1, 1);
    if ((await page.evaluate(READ)).readout) await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), null, { timeout: 3000 }).catch(() => {});
    const shut = await page.evaluate(() => ({ dialog: Boolean(document.querySelector('[role="dialog"]')), focus: document.activeElement?.getAttribute('aria-label') }));
    ran += 1;
    if (shut.dialog) found.push(`${label} key: Escape on the menu: the menu stays open`);
    if (shut.focus !== 'Menu') found.push(`${label} key: Escape on the menu: the focus is on ${shut.focus}, not Menu`);
  }
  return { found, ran, phone };
}

test('a group row with a status opens its readout first and its group next, at every size', {
  skip: process.env.SIDEBAR_STATUS !== '1' && 'set SIDEBAR_STATUS=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'SIDEBAR_STATUS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const built = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const id of STORIES) assert.ok(built.includes(id), `the Storybook build has no ${id}`);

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
      const touch = Boolean(context.hasTouch);
      const cells = [];
      for (const story of STORIES) {
        const { ctx, page } = await open(browser, server.port, vitals, context, story);
        const { found, ran, phone } = await walk(page, `${label} ${story.split('--')[1]}`, touch);
        await ctx.close();
        findings.push(...found);
        assert.equal(ran, STEPS.length + (phone ? 1 : 0), `${label} ${story}: ${ran} steps ran`);
        cells.push(`${story.split('--')[1]} ${phone ? 'menu' : 'rail'} ${ran} steps ${found.length ? 'fail' : 'pass'}`);
      }
      table.push(`${label} ${touch ? 'touch' : 'mouse'}: ${cells.join(', ')}`);
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, SIZES.length + DEVICES.length + DUO.length, 'a size or a device was not measured');
    assert.deepEqual(findings, []);

    // The mutations: each check must see its own failure.
    const caught = [];
    for (const [says, setup, context, story = STORIES[0]] of [
      ['readout is false', (page) => page.evaluate(() => {
        new MutationObserver(() => document.querySelectorAll('.ui-tip.is-open').forEach((t) => t.classList.remove('is-open')))
          .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
      }), { viewport: { width: 1280, height: 800 } }],
      ['expanded is true, not false', (page) => page.evaluate(() => document.addEventListener('touchend', (e) => {
        const b = e.target.closest?.('.ui-nav__toggle'); if (b) setTimeout(() => b.click());
      }, true)), { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
      ['focus is', (page) => page.evaluate(() => document.addEventListener('keydown', () => setTimeout(() => document.activeElement.blur()), true)), { viewport: { width: 1280, height: 800 } }],
      ['sideways', (page) => page.addStyleTag({ content: '#storybook-root { min-width: 200vw; }' }), { viewport: { width: 1280, height: 800 } }],
      ['row moved', (page) => page.evaluate(() => document.addEventListener('keydown', () => {
        document.querySelectorAll('.ui-nav__toggle').forEach((b) => { b.style.transform = 'translateY(-40px)'; });
      }, true)), { viewport: { width: 1280, height: 800 } }],
      ['layout shift', async (page) => {
        await page.evaluate(() => {
          const banner = document.createElement('div');
          banner.style.height = '900px';
          document.querySelector('.ui-app__main').prepend(banner);
        });
        await page.evaluate(frames);
      }, { viewport: { width: 1280, height: 800 } }],
      ['menu stays open', (page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') e.stopImmediatePropagation();
      }, true)), { viewport: { width: 390, height: 844 } }],
      ['a blank row', (page) => page.addStyleTag({ content: '.ui-nav__item::after { opacity: 0 !important; }' }),
        { viewport: { width: 1280, height: 800 } }, STORIES[1]],
    ]) {
      const { ctx, page } = await open(browser, server.port, vitals, context, story);
      await setup(page);
      const { found } = await walk(page, 'mutated', Boolean(context.hasTouch));
      caught.push([says, found.some((f) => f.includes(says)), found]);
      await ctx.close();
    }
    assert.deepEqual(caught.filter(([, seen]) => !seen).map(([says, , found]) => `${says}: ${JSON.stringify(found)}`), [], 'a mutation passed or failed for another reason: this walk cannot see it');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
