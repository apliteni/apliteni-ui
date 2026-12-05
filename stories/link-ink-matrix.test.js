/* Rule: a link takes body ink (#1062). A link in running text has an underline at rest. A link
 * that stands alone, `ui-link--quiet`, has none. Under the pointer, a tap and a press both take
 * the accent ink with a 1px underline. A key puts the kit ring on each. Each step moves a fixed
 * element by at most 1px, keeps the cumulative layout shift under 0.1 and causes no sideways
 * scroll. A link opens no part, so Escape must leave the focus on the link.
 *
 * Off unless LINK_INK=1: Playwright and web-vitals are not dependencies of this package, CI does
 * not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js LINK_INK=1 \
 *     node --test stories/link-ink-matrix.test.js
 *
 * Chromium opens the Cards guideline at ten window sizes and on six devices, in light and dark:
 * the Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch.
 *
 * Its limits: the default accent. No story draws a link in running text, so the walk adds one
 * paragraph with a bare link after the story's last part, where it moves nothing. Chromium touch
 * is sent through the DevTools protocol, so it is not a finger on glass. The source half is in
 * react/src/link-underline.test.tsx.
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
const STORY = 'guidelines-cards--cards-page';
const LINKS = [['text', '#link-ink-text a'], ['alone', 'a.ui-link--quiet']];

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

// The page's state, and the link's ink against its parent's ink and the accent.
const READ = (selector) => {
  const doc = document.scrollingElement;
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
  const a = document.querySelector(selector);
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = 'var(--accent)';
  const accent = getComputedStyle(probe).color;
  probe.remove();
  const s = getComputedStyle(a);
  return { cls: window.__cls, over: doc.scrollWidth - doc.clientWidth, fixed, accent,
    ink: s.color, around: getComputedStyle(a.parentElement).color, line: s.textDecorationLine,
    ring: a === document.activeElement && a.matches(':focus-visible') ? s.outlineStyle : null };
};

async function open(browser, port, vitals, context, theme) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC', reducedMotion: 'reduce' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme}`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, STORY);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.evaluate(() => document.querySelector('#storybook-root').insertAdjacentHTML('beforeend',
    '<p id="link-ink-text">Read the <a href="#link-ink">Access guide</a> before you start.</p>'));
  await page.evaluate(frames);
  return { ctx, page };
}

/** Reads one link after a step, and checks the page against the state before the step. */
async function check(page, at, selector, before, want, found) {
  await page.evaluate(frames);
  const s = await page.evaluate(READ, selector);
  if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
  if (s.cls >= 0.1) found.push(`${at}: layout shift ${s.cls.toFixed(3)}`);
  const moved = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 1);
  if (before && (s.fixed.length !== before.fixed.length || s.fixed.some((box, i) => moved(box, before.fixed[i])))) found.push(`${at}: a fixed element moved`);
  if (want.ink === 'body' && s.ink !== s.around) found.push(`${at}: the link ink ${s.ink} is not the body ink ${s.around}`);
  if (want.ink === 'accent' && s.ink !== s.accent) found.push(`${at}: the link ink ${s.ink} does not take the accent ${s.accent}`);
  if (want.line !== undefined && (s.line === 'underline') !== want.line) found.push(`${at}: underline "${s.line}", ${want.line ? 'an underline' : 'none'} expected`);
  if (want.ring && s.ring !== 'solid') found.push(`${at}: the focus shows "${s.ring}", not the kit ring`);
  return s;
}

// Rest, then the pointer or a tap, then the key and Escape, for one link.
async function walk(page, label, touch, found, seen) {
  for (const [kind, selector] of LINKS) {
    const at = `${label} ${kind}`;
    const link = page.locator(selector).first();
    await link.scrollIntoViewIfNeeded();
    let before = await check(page, `${at} rest`, selector, null, { ink: 'body', line: kind === 'text' }, found);
    if (touch) await link.tap({ timeout: 5000 }); else await link.hover({ timeout: 5000 });
    before = await check(page, `${at} ${touch ? 'tap' : 'hover'}`, selector, before, { ink: 'accent', line: true }, found);
    if (!touch) {
      await page.mouse.down();
      before = await check(page, `${at} press`, selector, before, { ink: 'accent', line: true }, found);
      await page.mouse.up();
      await page.mouse.move(0, 0);
    }
    await link.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    before = await check(page, `${at} key`, selector, before, { ring: true }, found);
    await page.keyboard.press('Escape');
    await check(page, `${at} Escape`, selector, before, { ring: true }, found);
    seen.add(at);
  }
}

function setup(pw) {
  assert.ok(pw, 'LINK_INK=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  assert.ok(ids.includes(STORY), `the Storybook build has no ${STORY}`);
  return { build, vitals: readFileSync(process.env.UI_WEB_VITALS, 'utf8') };
}

test('a link takes body ink, the accent under the pointer or a tap, and the kit ring by key', {
  skip: process.env.LINK_INK !== '1' && 'set LINK_INK=1',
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
  const run = async (context, theme, fn) => {
    const { ctx, page } = await open(browser, server.port, vitals, context, theme);
    try { await fn(page); } finally { await ctx.close(); }
  };
  try {
    const findings = [];
    const table = [];
    const seen = new Set();
    for (const [label, context] of subjects) {
      const touch = Boolean(context.hasTouch);
      const mine = [];
      for (const theme of THEMES) await run(context, theme, (page) => walk(page, `${label} ${theme}`, touch, mine, seen));
      findings.push(...mine);
      table.push(`| ${label} | ${context.viewport.width}×${context.viewport.height} | ${touch ? 'touch' : 'mouse'} | ${mine.length ? 'fail' : 'pass'} |`);
    }
    process.stdout.write(`| Size or device | Viewport | Input | Result |\n| --- | --- | --- | --- |\n${table.join('\n')}\n`);
    assert.equal(seen.size, subjects.length * THEMES.length * LINKS.length, 'a case of the census was not measured');
    assert.deepEqual(findings, []);

    // The mutations: each check must see its own failure.
    const caught = [];
    const mutate = (css, says) => run({ viewport: { width: 1280, height: 800 } }, 'light', async (page) => {
      await page.addStyleTag({ content: css });
      await page.evaluate(frames);
      const found = [];
      await walk(page, 'mutated', false, found, new Set());
      caught.push([says, found.some((f) => f.includes(says))]);
    });
    await mutate('a { color: var(--accent) !important; }', 'is not the body ink');
    await mutate('a:hover, a:active { color: inherit !important; }', 'does not take the accent');
    await mutate('#link-ink-text a { text-decoration: none !important; }', 'an underline expected');
    await mutate('a.ui-link--quiet { text-decoration: underline !important; }', 'none expected');
    await mutate('a:focus-visible { outline-style: none !important; }', 'not the kit ring');
    await mutate('a:hover { display: inline-block; padding-right: 200vw; }', 'sideways');
    assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
