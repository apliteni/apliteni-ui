/* Rule: an account menu open in the sidebar closes when the view crosses to the phone
 * breakpoint and the sidebar goes, Theme submenu and all, and focus moves to the band's
 * Menu button. Before #736's fix the submenu stayed over the page, and Escape sent
 * focus to body, because the Theme row it returns to was hidden with the sidebar.
 *
 * Off unless THEME_SUBMENU=1: Playwright is not a dependency of this package, CI does
 * not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… THEME_SUBMENU=1 node --test stories/theme-submenu-breakpoint.test.js
 *
 * At 1280 it also checks that the account menu and the Theme submenu show their right
 * edges, which the rail's clip cut before the panel was lifted out of it.
 *
 * Its limits: one engine, one story (Components/AppShell > Theme submenu), one crossing,
 * 1280 to 390, in light. The edge check probes one point on each right edge. The
 * drawer's submenu, which does not leave with the view, is not measured here.
 *
 * A second test walks the folded sidebar's account button (Components/AppShell > Folded) at
 * 10 sizes, on the Galaxy Z Fold 7 and Flip 7 and their cover screens, and on a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch. With a sidebar it hovers the button,
 * gives it keyboard focus, opens the menu with Enter and with a click, and closes it with
 * Escape. With no sidebar it opens the phone menu and closes it with Escape. After each
 * action the avatar and each fixed element move at most 1px, a part that is open holds the
 * focus, web-vitals' onCLS stays under 0.1 and the page does not scroll sideways (#929).
 * It needs UI_WEB_VITALS. Its limits: one engine, light only, and onCLS does not count a
 * shift within 500ms of an input.
 * why: docs/components.md#page-shell
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STORY = { id: 'react-appshell--theme-submenu' };

test('the sidebar account menu closes at the phone breakpoint and focus stays visible', {
  skip: process.env.THEME_SUBMENU !== '1' && 'set THEME_SUBMENU=1',
}, async () => {
  const { serve, openStory, playwright, STORY_DONE } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'THEME_SUBMENU=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const done = await openStory(page, STORY, { port: server.port, theme: 'light' });
    assert.equal(done.phase, STORY_DONE, `${STORY.id} did not render: ${done.phase}`);
    // Two painted frames, so React has flushed what the last event asked for.
    const state = () => page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => {
      const sub = document.querySelector('[role="menu"][aria-label="Theme"]');
      const el = document.activeElement;
      ok({ sub: Boolean(sub?.checkVisibility()), focus: el === document.body ? 'body' : el?.getAttribute('aria-label') || el?.textContent.trim(),
        shown: Boolean(el && el !== document.body && el.checkVisibility()) });
    }))));
    assert.equal((await state()).sub, true, 'the story opens the Theme submenu at 1280');
    // The account menu and the submenu show in full: the topmost element 2px inside each
    // right edge is the box itself. Before the fix the rail's clip cut the menu's right edge.
    const edges = await page.evaluate(() => ['.ui-app__user-panel', '.ui-dropdown__panel--sub'].map((sel) => {
      const box = document.querySelector(sel).getBoundingClientRect();
      return [sel, box.top + box.height / 2, box.right - 2];
    }).filter(([sel, y, x]) => !document.querySelector(sel).contains(document.elementFromPoint(x, y))).map(([sel]) => sel));
    assert.deepEqual(edges, [], 'at 1280 the right edge of these is hidden');
    await page.setViewportSize({ width: 390, height: 800 });
    const crossed = await state();
    assert.equal(crossed.sub, false, 'at 390 the Theme submenu still stands over the page');
    assert.deepEqual([crossed.focus, crossed.shown], ['Menu', true], 'focus goes to the visible Menu button');
    await page.keyboard.press('Escape');
    const escaped = await state();
    assert.notEqual(escaped.focus, 'body', 'Escape sent focus to body');
    assert.equal(escaped.shown, true, `Escape left focus on a hidden element: ${escaped.focus}`);
  } finally {
    server.proc.kill();
    await browser.close();
  }
});

const FOLDED = 'react-appshell--folded';
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];

// The state after one action: the avatar's place, the open part and whether it holds the
// focus, the fixed elements' places, the layout shift so far and the sideways overflow.
const STATE = () => {
  const mark = document.querySelector('.ui-app__rail .ui-app__user .ui-avatar');
  const av = mark?.checkVisibility() ? mark.getBoundingClientRect() : null;
  // A closed menu keeps its panel in the page, so the dropdown's open class says which part is open.
  const panel = document.querySelector('.ui-drawer.is-open') ?? document.querySelector('.ui-app__rail .ui-dropdown.open');
  const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
    .map((e) => { const b = e.getBoundingClientRect(); return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: b.left, y: b.top }; });
  const doc = document.scrollingElement;
  return { av: av ? [av.left, av.top] : null, open: Boolean(panel), focusIn: Boolean(panel?.contains(document.activeElement)),
    fixed, cls: window.__cls, over: doc.scrollWidth - doc.clientWidth };
};
// Two painted frames, then the end of each running transition, so a panel is read where it rests.
const settle = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))))
  .then(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
const TRIGGER = '.ui-app__rail .ui-app__user-trigger';
const shut = (page) => page.waitForFunction(() => !document.querySelector('.ui-drawer.is-open, .ui-app__rail .ui-dropdown.open'));
const shown = (page, sel) => page.locator(sel).first().waitFor({ state: 'visible' });
// Each action names the state it waits for, so no step waits on time.
const RAIL = [
  ['move: onto the account button', async (page) => { await page.hover(TRIGGER); await shown(page, `${TRIGGER} > .ui-app__who`); }],
  ['move: off the account button', async (page) => { await page.mouse.move(640, 300); }],
  ['key: focus on the account button', async (page) => { await page.focus(TRIGGER); await page.keyboard.press('Shift'); await page.waitForFunction((sel) => document.querySelector(sel).matches(':focus-visible'), TRIGGER); }],
  ['key: Enter', async (page) => { await page.keyboard.press('Enter'); await shown(page, '.ui-app__rail .ui-dropdown.open'); }],
  ['key: Escape', async (page) => { await page.keyboard.press('Escape'); await shut(page); }],
  ['click: the account button', async (page) => { await page.click(TRIGGER); await shown(page, '.ui-app__rail .ui-dropdown.open'); }],
  ['key: Escape', async (page) => { await page.keyboard.press('Escape'); await shut(page); }],
];
const PHONE = [
  ['click: Menu', async (page) => { await page.locator('.ui-app__menu:visible').click(); await shown(page, '.ui-drawer.is-open'); }],
  ['key: Escape', async (page) => { await page.keyboard.press('Escape'); await shut(page); }],
];

async function openFolded(browser, port, vitals, context) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${FOLDED}&viewMode=story&globals=theme:light`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, FOLDED);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return { ctx, page };
}

async function walkFolded(page, label) {
  const found = [];
  await page.mouse.move(640, 300);
  await page.evaluate(settle);
  const start = await page.evaluate(STATE);
  const rail = Boolean(start.av);
  const actions = rail ? RAIL : PHONE;
  let before = start;
  for (const [name, run] of actions) {
    await run(page);
    await page.evaluate(settle);
    const after = await page.evaluate(STATE);
    if (name === 'key: Escape' && after.open) found.push(`${label} ${name}: Escape left the part open`);
    if (after.open && !after.focusIn) found.push(`${label} ${name}: the focus is outside the open part`);
    if (rail && Math.max(Math.abs(after.av[0] - start.av[0]), Math.abs(after.av[1] - start.av[1])) > 1) found.push(`${label} ${name}: the avatar moved ${after.av[0] - start.av[0]},${after.av[1] - start.av[1]}px`);
    for (const c of after.fixed) {
      const was = before.fixed.find((b) => b.name === c.name);
      if (was && Math.max(Math.abs(c.x - was.x), Math.abs(c.y - was.y)) > 1) found.push(`${label} ${name}: ${c.name} moved ${c.x - was.x},${c.y - was.y}px`);
    }
    if (!(after.cls < 0.1)) found.push(`${label} ${name}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${label} ${name}: the page scrolls ${after.over}px sideways`);
    before = after;
  }
  return { found, rail, ran: actions.length };
}

test('the folded account button moves nothing on hover, focus, Enter, a click and Escape, at 10 sizes and on 6 devices', {
  skip: process.env.THEME_SUBMENU !== '1' && 'set THEME_SUBMENU=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'THEME_SUBMENU=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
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
      const { ctx, page } = await openFolded(browser, server.port, vitals, context);
      const { found, rail, ran } = await walkFolded(page, label);
      findings.push(...found);
      table.push(`${label}: ${rail ? 'folded sidebar' : 'phone menu'}, ${ran} actions, ${found.length ? 'fail' : 'pass'}`);
      await ctx.close();
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, SIZES.length + DEVICES.length + DUO.length, 'a size or a device was not measured');
    assert.ok(table.filter((line) => line.includes('folded sidebar')).length >= 5, 'too few cases with a folded sidebar: the walk measures nothing');
    assert.deepEqual(findings, []);

    // The mutation: the hidden account name back in the row, as before #929. The walk must see the avatar move.
    const { ctx, page } = await openFolded(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } });
    await page.addStyleTag({ content: '.ui-app.is-collapsed .ui-app__rail .ui-app__user-trigger:not(:hover):not(:focus-visible) > .ui-app__who { position: static; width: auto; }' });
    const { found } = await walkFolded(page, 'mutated');
    await ctx.close();
    assert.ok(found.some((f) => f.includes('the avatar moved')), `the walk passed with the account name in the row: ${found.join('; ')}`);
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
