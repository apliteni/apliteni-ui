/* Rule: the card tools of #987 hold at every size, in light and dark.
 *  - The round + button adds to the group it stands beside. It says "Add account" aloud and on
 *    hover, draws a circle, stands on the title's centre line at the card's text edge, and the
 *    keyboard reaches it with the kit ring.
 *  - Hide folds the body of a header-line card away. The band then ends the card and draws no
 *    line. Show brings the body back 24px under the line. The focus stays on the button, and
 *    aria-expanded follows the body.
 * No step makes the page scroll sideways.
 *
 * Off unless CARD_TOOLS=1: Playwright is not a dependency of this package, CI does not run it,
 * and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… CARD_TOOLS=1 node --test stories/card-tools-matrix.test.js
 *
 * Chromium opens the story at ten window sizes and on six devices: the Galaxy Z Fold 7 and
 * Flip 7 and their cover screens from Playwright's list, and a two-screen phone of 466×678 and
 * 890×626 at scale 3 with touch.
 *
 * Its limits: the default accent. Chromium touch is sent through the DevTools protocol, so it is
 * not a finger on glass. The tap zone of the + button is measured by stories/tap-zone.test.js.
 * The source half is in react/src/CardLayouts.test.tsx.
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
const STORY = 'react-card-layouts--header-line';

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

// The + button: its names, its shape, its place against the title and the card's text edge.
const ADD = () => {
  const button = document.querySelector('button[aria-label="Add account"]');
  const card = button.closest('.ui-card');
  const title = card.querySelector('.ui-card__title');
  const b = button.getBoundingClientRect();
  const t = title.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const s = getComputedStyle(button);
  const inset = parseFloat(getComputedStyle(card).paddingRight) + parseFloat(getComputedStyle(card).borderRightWidth);
  return { title: button.title, round: parseFloat(s.borderTopLeftRadius) >= b.height / 2 - 0.5 && Math.abs(b.width - b.height) <= 0.5,
    centre: (b.top + b.bottom) / 2 - (t.top + t.bottom) / 2, edge: c.right - inset - b.right };
};

// The header-line card: its body, its button, the band's line and what stands under it.
const SETUP = () => {
  const card = [...document.querySelectorAll('.ui-card')].find((el) => el.textContent.includes('Finish your setup'));
  const head = card.querySelector('.ui-card__head--line');
  const body = card.querySelector('#setup-body');
  const button = head.querySelector('button');
  const h = head.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const doc = document.scrollingElement;
  return { hidden: body.hidden, name: button.textContent.trim(), expanded: button.getAttribute('aria-expanded'),
    focused: document.activeElement === button, line: getComputedStyle(head).borderBottomColor,
    under: body.hidden ? null : body.getBoundingClientRect().top - h.bottom,
    end: c.bottom - parseFloat(getComputedStyle(card).borderBottomWidth) - h.bottom, over: doc.scrollWidth - doc.clientWidth };
};
const clear = (colour) => colour === 'transparent' || /rgba\(.*,\s*0\)$/.test(colour);

async function open(browser, port, context, theme) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme}`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, STORY);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.evaluate(frames);
  return { ctx, page };
}

// The + button by its name, by key, then Hide by click or tap and Show by key.
async function walk(page, at, touch, found) {
  const add = await page.evaluate(ADD);
  if (add.title !== 'Add account') found.push(`${at} +: the hover title is "${add.title}"`);
  if (!add.round) found.push(`${at} +: the button is not a circle`);
  if (Math.abs(add.centre) > 1) found.push(`${at} +: ${add.centre.toFixed(1)}px off the title's centre line`);
  if (Math.abs(add.edge) > 1) found.push(`${at} +: ${add.edge.toFixed(1)}px off the card's text edge`);
  await page.keyboard.press('Tab');
  const ring = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') === 'Add account'
    && getComputedStyle(document.activeElement).outlineStyle);
  if (ring !== 'solid') found.push(`${at} +: Tab did not reach it with the kit ring (${ring})`);

  const hide = page.getByRole('button', { name: 'Hide' });
  if (touch) await hide.tap({ timeout: 5000 }); else await hide.click({ timeout: 5000 });
  await page.getByRole('button', { name: 'Show' }).waitFor();
  await page.evaluate(frames);
  let s = await page.evaluate(SETUP);
  const step = `${at} Hide ${touch ? 'tap' : 'click'}`;
  if (!s.hidden || s.expanded !== 'false') found.push(`${step}: the body did not fold away ${JSON.stringify(s)}`);
  if (!touch && !s.focused) found.push(`${step}: the focus left the button`);
  if (!clear(s.line)) found.push(`${step}: the band still draws its line, ${s.line}`);
  if (Math.abs(s.end) > 1) found.push(`${step}: the card ends ${s.end.toFixed(1)}px under the band`);
  if (s.over > 0) found.push(`${step}: the page scrolls ${s.over}px sideways`);

  await page.getByRole('button', { name: 'Show' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Hide' }).waitFor();
  await page.evaluate(frames);
  s = await page.evaluate(SETUP);
  if (s.hidden || s.expanded !== 'true') found.push(`${at} Show key: the body did not come back ${JSON.stringify(s)}`);
  if (!s.focused) found.push(`${at} Show key: the focus left the button`);
  if (clear(s.line)) found.push(`${at} Show key: the band draws no line`);
  if (s.under !== null && Math.abs(s.under - 24) > 1) found.push(`${at} Show key: the body stands ${s.under}px under the line, not 24px`);
  if (s.over > 0) found.push(`${at} Show key: the page scrolls ${s.over}px sideways`);
}

test('the + button and Hide hold at every size and device, and answer each key, click and tap', {
  skip: process.env.CARD_TOOLS !== '1' && 'set CARD_TOOLS=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'CARD_TOOLS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
  assert.ok(Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries).includes(STORY), `the Storybook build has no ${STORY}`);
  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const run = async (context, theme, fn) => {
    const { ctx, page } = await open(browser, server.port, context, theme);
    try { await fn(page); } finally { await ctx.close(); }
  };
  try {
    const findings = [];
    const table = [];
    let walked = 0;
    for (const [label, context] of subjects) {
      const mine = [];
      for (const theme of THEMES) {
        await run(context, theme, (page) => walk(page, `${label} ${theme}`, Boolean(context.hasTouch), mine));
        walked += 1;
      }
      findings.push(...mine);
      table.push(`| ${label} | ${context.viewport.width}×${context.viewport.height} | ${context.hasTouch ? 'touch' : 'mouse'} | ${mine.length ? 'fail' : 'pass'} |`);
    }
    process.stdout.write(`| Size or device | Viewport | Input | Result |\n| --- | --- | --- | --- |\n${table.join('\n')}\n`);
    assert.equal(walked, subjects.length * THEMES.length, 'a size, a device or a theme was not walked');
    assert.deepEqual(findings, []);

    // The mutations: each check must see its own failure.
    const caught = [];
    const mutate = (css, says) => run({ viewport: { width: 1280, height: 800 } }, 'light', async (page) => {
      await page.addStyleTag({ content: css });
      const found = [];
      await walk(page, 'mutated', false, found);
      caught.push([says, found.some((f) => f.includes(says))]);
    });
    await mutate('.ui-card__head--line:has(+ [hidden]) { border-bottom-color: var(--border) !important; }', 'still draws its line');
    await mutate('.ui-card__head--line:has(+ [hidden]) { margin-bottom: 0 !important; }', 'under the band');
    await mutate('.ui-card__head--line { margin-bottom: var(--space-3) !important; }', 'not 24px');
    await mutate('.ui-card__head .ui-btn--icon { border-radius: 4px !important; }', 'not a circle');
    await mutate('.ui-card__head .ui-btn--icon { margin-right: 8px !important; }', 'text edge');
    await mutate('.ui-card__head { align-items: flex-start !important; min-height: 80px; }', 'centre line');
    assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
