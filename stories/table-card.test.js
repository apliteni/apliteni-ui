/* Rule: a table card keeps the card's 12px corners at the top. In a card, a row's band reaches
 * past the columns by the cell padding, stops inside the card's padding and has rounded ends,
 * for a hovered and a selected row alike. On a screen that hovers, a table scroll area hides
 * its thumb while idle and shows it under the pointer and while focus is inside (#1009).
 *
 * The source halves run in CI: src/styles/card-bleed.test.js reads the bleed and the text
 * edge, and src/styles/scrollbar.test.js reads the idle thumb rule.
 *
 * This browser half is off unless TABLE_CARD=1, because Playwright and web-vitals are not
 * dependencies of this package. Run `npm run build-storybook` first, then:
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js TABLE_CARD=1 node --test stories/table-card.test.js
 *
 * It walks three stories at ten window sizes and on six devices: the Galaxy Z Fold 7 and Flip 7
 * and their cover screens from Playwright's list, and a two-screen phone of 466x678 and
 * 890x626 at scale 3 with touch. The steps are a hover or a tap on a row, a click or a tap on
 * a row's box, Space on a focused box, and for the scroll frame a hover, Tab and PageDown.
 * After each step no fixed element moves by more than 1px, the layout shift from web-vitals'
 * onCLS stays under 0.1, the page does not scroll sideways, and a key step keeps the focus in
 * the table's card or frame. A table has no part that opens, so no step presses Escape. It
 * reads the thumb from paint: the browser starts without Playwright's --hide-scrollbars, and
 * the gate counts the colours in the bar's strip. Chromium's computed style of a bar part
 * ignores the area's :hover, so it cannot tell. A band in an area that scrolls sideways is
 * read with the area at its start, and its right end is not read. A mutation puts back the
 * square top and the bleed to the frame, and another keeps the thumb hidden under the
 * pointer. The walk must catch each.
 * Dark theme and the default accent only.
 * why: docs/components.md#data-table
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodePNG, pixelAt } from './lib/table-edge-shade.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];
const ROWS = 'apps-selected-rows--default';
const LOAD = 'react-loadmore--default';
const FRAME = 'components-finance-composition--comparison';

// The state after one step: the fixed elements' places, the shift so far, the sideways
// overflow and where the focus is.
const STATE = () => {
  const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed')
    .map((e) => { const b = e.getBoundingClientRect(); return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: b.left, y: b.top }; });
  const doc = document.scrollingElement;
  const focus = document.activeElement;
  return { fixed, cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
    focusIn: Boolean(focus?.closest('.ui-card:has(.ui-table), .ui-table-scroll')) };
};
// A row's band in its card: the corner of each end cell, and the band's ends against the card's
// frame and against the first column's text edge.
const BAND = (index) => {
  const tr = document.querySelectorAll('.ui-card .ui-table tbody tr')[index];
  const card = tr.closest('.ui-card');
  const area = tr.closest('.ui-table-scroll') ?? card;
  const wide = area.scrollWidth > area.clientWidth + 1;
  area.scrollLeft = 0;
  const first = tr.firstElementChild; const last = tr.lastElementChild;
  const c = card.getBoundingClientRect(); const cs = getComputedStyle(card);
  const f = first.getBoundingClientRect(); const l = last.getBoundingClientRect();
  const inner = c.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
  const frame = tr.closest('.ui-table-scroll');
  const clip = frame ? frame.getBoundingClientRect() : null;
  return {
    radius: [getComputedStyle(first).borderTopLeftRadius, getComputedStyle(last).borderBottomRightRadius],
    fill: getComputedStyle(first).backgroundColor,
    left: (clip ? Math.max(f.left, clip.left) : f.left) - (c.left + parseFloat(cs.borderLeftWidth)),
    right: wide ? null : (c.right - parseFloat(cs.borderRightWidth)) - (clip ? Math.min(l.right, clip.right) : l.right),
    reach: inner - f.left,
    top: cs.borderTopLeftRadius,
  };
};
// The vertical bar's strip of the first frame, in page pixels. A frame counts as tall only past
// 8px: at 1920 the Comparison frame overflows by 3px, and Chromium's PageDown does not move it, on
// main too.
const STRIP = () => {
  const f = document.querySelector('.ui-table-scroll');
  const b = f.getBoundingClientRect(); const cs = getComputedStyle(f);
  const bar = f.offsetWidth - f.clientWidth - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
  return { x: b.right - parseFloat(cs.borderRightWidth) - bar, y: Math.max(b.top, 0) + parseFloat(cs.borderTopWidth),
    width: bar, height: Math.min(b.bottom, innerHeight) - Math.max(b.top, 0) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth),
    top: f.scrollTop, over: f.scrollHeight > f.clientHeight + 8, hover: matchMedia('(hover: hover)').matches };
};
// Whether a thumb is painted: more than one colour down the middle of the strip.
async function thumbOf(page) {
  const s = await page.evaluate(STRIP);
  if (!s.over || s.width < 2 || s.height < 8) return { ...s, painted: null };
  const shot = decodePNG(await page.screenshot({ clip: { x: s.x, y: s.y, width: s.width, height: s.height } }));
  const colours = new Set();
  for (let y = 0; y < shot.height; y++) colours.add(pixelAt(shot, shot.width / 2, y).join());
  return { ...s, painted: colours.size > 1 };
}
const settle = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
const clear = (c) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent';
const awake = async (page, locator) => { await locator.hover(); await page.evaluate(settle); return thumbOf(page); };

async function open(browser, port, vitals, context, story, css) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:dark`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, story);
  await page.waitForSelector('.ui-table tbody tr');
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.evaluate(settle);
  return { ctx, page };
}

const touchOf = (page) => page.evaluate(() => matchMedia('(pointer: coarse)').matches);
const press = async (page, locator) => { if (await touchOf(page)) await locator.tap(); else await locator.click(); };

// The steps of each story. A step returns findings of its own.
const band = (label, b) => {
  const out = [];
  if (b.top !== '12px') out.push(`${label}: the card's top corner is ${b.top}`);
  if (b.radius.some((r) => r !== '12px')) out.push(`${label}: the band's ends are ${b.radius.join(' and ')}`);
  if (!(b.reach > 0)) out.push(`${label}: the band does not reach past the first column (${b.reach}px)`);
  if (!(b.left >= 4)) out.push(`${label}: the band meets the card's frame (${b.left}px)`);
  if (b.right !== null && !(b.right >= 4)) out.push(`${label}: the band meets the card's right frame (${b.right}px)`);
  return out;
};
const STEPS = {
  [ROWS]: [
    ['hover or tap row 4', async (page, label) => {
      const row = page.locator('.ui-card .ui-table tbody tr').nth(3);
      if (await touchOf(page)) return []; // a touch screen has no hover; the box steps below cover it
      await row.hover(); await page.evaluate(settle);
      return band(label, await page.evaluate(BAND, 3));
    }],
    ['click or tap the box of row 5', async (page, label) => {
      await press(page, page.locator('.ui-card .ui-table tbody tr').nth(4).locator('.ui-table__selection input'));
      await page.mouse.move(0, 0); await page.evaluate(settle);
      const b = await page.evaluate(BAND, 4);
      return [...band(label, b), ...(clear(b.fill) ? [`${label}: the selected row has no band`] : [])];
    }],
    ['key: Space on the box of row 6', async (page, label) => {
      await page.locator('.ui-card .ui-table tbody tr').nth(5).locator('.ui-table__selection input').focus();
      await page.keyboard.press('Space'); await page.evaluate(settle);
      const checked = await page.locator('.ui-card .ui-table tbody tr').nth(5).locator('.ui-table__selection input').isChecked();
      return checked ? band(label, await page.evaluate(BAND, 5)) : [`${label}: Space did not select the row`];
    }],
  ],
  [LOAD]: [
    ['hover row 2', async (page, label) => {
      if (await touchOf(page)) return band(label, { ...(await page.evaluate(BAND, 1)), radius: ['12px', '12px'] });
      await page.locator('.ui-card .ui-table tbody tr').nth(1).hover(); await page.evaluate(settle);
      return band(label, await page.evaluate(BAND, 1));
    }],
  ],
  [FRAME]: [
    ['idle', async (page, label) => {
      const t = await thumbOf(page);
      if (t.painted === null) return [];
      return t.painted === !t.hover ? [] : [`${label}: the idle thumb is ${t.painted ? 'painted' : 'hidden'} on a screen that ${t.hover ? 'hovers' : 'does not hover'}`];
    }],
    ['hover the frame, then leave it', async (page, label) => {
      const t = await awake(page, page.locator('.ui-table-scroll'));
      if (t.painted === null || !t.hover) return [];
      const out = t.painted ? [] : [`${label}: the thumb stays hidden under the pointer`];
      await page.mouse.move(1, 1); await page.evaluate(settle);
      if ((await thumbOf(page)).painted) out.push(`${label}: the thumb stays painted after the pointer leaves`);
      return out;
    }],
    ['key: Tab into the frame, PageDown or ArrowDown', async (page, label) => {
      await page.mouse.move(1, 1);
      await page.evaluate(() => document.activeElement?.blur());
      for (let i = 0; i < 40 && !(await page.evaluate(() => Boolean(document.activeElement?.closest('.ui-table-scroll')))); i++) await page.keyboard.press('Tab');
      const inside = await page.evaluate(() => Boolean(document.activeElement?.closest('.ui-table-scroll')));
      if (!inside) return [`${label}: Tab never reached the frame`];
      const own = await page.evaluate(() => document.activeElement.classList.contains('ui-table-scroll'));
      if (own) await page.keyboard.press('PageDown');
      await page.evaluate(settle);
      const t = await thumbOf(page);
      const out = [];
      if (own && t.over && !(t.top > 0)) out.push(`${label}: PageDown did not scroll the frame`);
      if (t.painted === false && t.hover) out.push(`${label}: the thumb stays hidden while focus is inside`);
      return out;
    }],
  ],
};
const KEY = (name) => name.startsWith('key:');

async function walk(page, label, story) {
  const found = [];
  let before = await page.evaluate(STATE);
  for (const [name, run] of STEPS[story]) {
    found.push(...await run(page, `${label} ${story} ${name}`));
    await page.evaluate(settle);
    const after = await page.evaluate(STATE);
    if (KEY(name) && !after.focusIn) found.push(`${label} ${story} ${name}: the focus left the table`);
    for (const c of after.fixed) {
      const was = before.fixed.find((b) => b.name === c.name);
      if (was && Math.max(Math.abs(c.x - was.x), Math.abs(c.y - was.y)) > 1) found.push(`${label} ${story} ${name}: ${c.name} moved ${c.x - was.x},${c.y - was.y}px`);
    }
    if (!(after.cls < 0.1)) found.push(`${label} ${story} ${name}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${label} ${story} ${name}: the page scrolls ${after.over}px sideways`);
    before = after;
  }
  return found;
}

test('a table card keeps its top corners, its rounded bands and its idle thumb through each step, at 10 sizes and on 6 devices', {
  skip: process.env.TABLE_CARD !== '1' && 'set TABLE_CARD=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'TABLE_CARD=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const id of Object.keys(STEPS)) assert.ok(ids.includes(id), `${id} is not in the Storybook build`);
  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  // Playwright hides scroll bars by default, so the thumb would never paint.
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME, ignoreDefaultArgs: ['--hide-scrollbars'] });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const findings = [];
    const table = [];
    for (const [label, context] of subjects) {
      for (const story of Object.keys(STEPS)) {
        const { ctx, page } = await open(browser, server.port, vitals, context, story);
        const found = await walk(page, label, story);
        findings.push(...found);
        table.push(`${label} ${story}: ${STEPS[story].length} steps, ${found.length ? 'fail' : 'pass'}`);
        await ctx.close();
      }
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, Object.keys(STEPS).length * subjects.length, 'a size, a device or a story was not measured');
    assert.deepEqual(findings, []);

    // The square top of #850 and the bleed to the frame, put back: the walk must catch both.
    const old = '.ui-card:has(> .ui-table), .ui-card:has(> .ui-table-scroll) { border-top-left-radius: 0 !important; border-top-right-radius: 0 !important; }'
      + ' .ui-card > .ui-table-scroll, .ui-card > .ui-table { --ui-table-reach: var(--space-6) !important; }';
    const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, LOAD, old);
    const found = await walk(page, 'mutated', LOAD);
    await ctx.close();
    assert.ok(found.some((f) => f.includes("card's top corner")), `the walk passed with a square top: ${found.join('; ')}`);
    assert.ok(found.some((f) => f.includes("meets the card's")), `the walk passed with the band at the frame: ${found.join('; ')}`);

    // The thumb rule alone, with no state rule on the area: Chromium keeps the thumb hidden.
    const asleep = await open(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, FRAME,
      ':is(.ui-table-scroll, .ui-card:has(> .ui-table)):is(:hover, :focus-within) { --ui-scroll-awake: initial !important; } .ui-table-scroll:hover::-webkit-scrollbar-thumb { background-color: transparent !important; }');
    const missed = await walk(asleep.page, 'mutated', FRAME);
    await asleep.ctx.close();
    assert.ok(missed.some((f) => f.includes('hidden under the pointer')), `the walk passed with a thumb that never shows: ${missed.join('; ')}`);
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
