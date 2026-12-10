/* Rule: a table card keeps the card's 12px corners at the top. A flat card that frames a row
 * table has no side inset and draws no fill, edge or shadow, so its text edge is the page's
 * content edge, the edge of the content above it. The app marks the card flat; the kit makes
 * no table card flat on its own (owner, r84). The first and the last column's content and the
 * header rule keep that edge. A row's band reaches past them by the cell padding, stays inside
 * the card's box. A selected row's band has rounded ends and a hovered row's band is square (#1065). On a screen that hovers, a table scroll area hides
 * its thumb while idle and shows it under the pointer and while focus is inside (#1009).
 *
 * The source halves run in CI: src/styles/card-bleed.test.js reads the card's hang and paint, the bleed, the text edge,
 * the header rule, the top corners and a selected row's band ends, and
 * src/styles/scrollbar.test.js reads the idle thumb rule.
 *
 * This browser half is off unless TABLE_CARD=1, because Playwright and web-vitals are not
 * dependencies of this package. Run `npm run build-storybook` first, then:
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals.iife.js TABLE_CARD=1 node --test stories/table-card.test.js
 *
 * It walks three stories at ten window sizes and on six devices: Selected rows and the Tasks
 * table, two flat cards, and the Comparison frame for the thumb. The devices are the Galaxy Z
 * Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen phone of 466x678 and
 * 890x626 at scale 3 with touch. The steps are a hover or a tap on a row, a click or a tap on
 * a row's box, Space on a focused box, and for the scroll frame a hover, Tab and PageDown.
 * After each step no fixed element moves by more than 1px, the layout shift from web-vitals'
 * onCLS stays under 0.1, the page does not scroll sideways, and a key step keeps the focus in
 * the table's card or frame. A table has no part that opens, so no step presses Escape. It
 * reads the thumb from paint: the browser starts without Playwright's --hide-scrollbars, and
 * the gate counts the colours in the bar's strip. Chromium's computed style of a bar part
 * ignores the area's :hover, so it cannot tell. A band in an area that scrolls sideways is
 * read with the area at its start, and its right end is not read. A mutation puts back the
 * square top and the card's 24px inset, fill and edge on the Tasks card, and another keeps the thumb hidden
 * under the pointer. The walk must catch each.
 * A second walk finds every story that draws a hover table in a flat card, from the Storybook
 * index, and hovers its second row at 1280 and 390 with a mouse. It reads the same card, band,
 * text edge and header rule checks, and fails a story whose table it does not measure. Limit: a
 * table under an open layer takes no hover, so its band's ends and fill are not read.
 * Dark theme and the default accent only.
 * why: docs/components/tables-and-figures.md#data-table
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
const TASKS = 'showcases-tasks--table';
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
// box and against the first column's text edge. The card's text edge against the page's
// content edge, which is the card's box without its margins, and the card's paint. The end cells' content and the header rule
// against the card's text edge. Limits: the header rule's ends are computed from the end cells'
// background size, position and origin, or their bottom border, not read from pixels. The size
// reader takes px, % and one calc() of them. Where a frame scrolls
// down, a classic vertical bar takes its width from the right end, so the last column and the
// rule end at the bar, not at the text edge.
const BAND = (index) => {
  const tr = (document.querySelector('[data-band-probe]') ?? document).querySelectorAll('.ui-card .ui-table tbody tr, [data-band-probe] tbody tr')[index];
  const card = tr.closest('.ui-card');
  const area = tr.closest('.ui-table-scroll') ?? card;
  const wide = area.scrollWidth > area.clientWidth + 1;
  area.scrollLeft = 0;
  const first = tr.firstElementChild; const last = tr.lastElementChild;
  const c = card.getBoundingClientRect(); const cs = getComputedStyle(card);
  const f = first.getBoundingClientRect(); const l = last.getBoundingClientRect();
  const inner = c.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
  const frame = tr.closest('.ui-table-scroll');
  const fs = frame ? getComputedStyle(frame) : null;
  const bar = frame ? frame.offsetWidth - frame.clientWidth - parseFloat(fs.borderLeftWidth) - parseFloat(fs.borderRightWidth) : 0;
  const innerRight = c.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) - bar;
  const th = [...card.querySelectorAll('.ui-table thead th')];
  // The header drops its rule over a hovered first row (#773), so there is no rule to read.
  const hidden = (cell) => { const s = getComputedStyle(cell); return s.backgroundImage === 'none' && s.borderBottomColor === 'rgba(0, 0, 0, 0)'; };
  // A length of the computed style, with % of `whole`: `16px`, `50%` or `calc(100% - 16px)`.
  const length = (text, whole) => {
    let sum = 0; let terms = 0;
    for (const m of text.replace(/^calc\(|\)$/g, '').matchAll(/([+-])?\s*(-?[\d.]+)(px|%)/g)) {
      sum += (m[1] === '-' ? -1 : 1) * (m[3] === '%' ? (Number(m[2]) * whole) / 100 : Number(m[2])); terms += 1;
    }
    return terms ? sum : NaN;
  };
  // The drawn ends of the header rule in one cell: the cell's bottom border where it paints
  // one, else the background layer, placed from its computed size, position and origin.
  const ruleOf = (cell) => {
    const s = getComputedStyle(cell); const r = cell.getBoundingClientRect();
    if (s.borderBottomColor !== 'rgba(0, 0, 0, 0)' && parseFloat(s.borderBottomWidth) > 0) return [r.left, r.right];
    const pad = s.backgroundOrigin === 'border-box' ? 0 : parseFloat(s.borderLeftWidth) + (s.backgroundOrigin === 'content-box' ? parseFloat(s.paddingLeft) : 0);
    const area = r.width - 2 * pad;
    const sizeX = s.backgroundSize.split(' ')[0];
    const width = sizeX === 'auto' ? area : length(sizeX.startsWith('calc') ? s.backgroundSize.match(/^calc\([^)]*\)/)[0] : sizeX, area);
    const posX = s.backgroundPositionX.trim(); // one layer
    const at = /%$/.test(posX) && !posX.startsWith('calc') ? ((area - width) * parseFloat(posX)) / 100 : length(posX, area - width);
    return [r.left + pad + at, r.left + pad + at + width];
  };
  const clip = frame ? frame.getBoundingClientRect() : null;
  // An end action's last button, icon or labelled, is read by its box.
  const glyph = last.matches('.ui-table__act') ? [...last.querySelectorAll('.ui-btn')].pop() ?? null : null;
  // A linked first cell pads its link instead of itself.
  const lead = first.matches('.ui-table__linked') ? first.querySelector(':scope > :is(a:not([class]), a.ui-identity):only-child') : null;
  return {
    radius: [getComputedStyle(first).borderTopLeftRadius, getComputedStyle(last).borderBottomRightRadius],
    fill: getComputedStyle(first).backgroundColor,
    left: (clip ? Math.max(f.left, clip.left) : f.left) - (c.left + parseFloat(cs.borderLeftWidth)),
    right: wide ? null : (c.right - parseFloat(cs.borderRightWidth)) - (clip ? Math.min(l.right, clip.right) : l.right),
    reach: inner - f.left,
    text: [(lead ? lead.getBoundingClientRect().left + parseFloat(getComputedStyle(lead).paddingLeft) : f.left + parseFloat(getComputedStyle(first).paddingLeft)) - inner,
      wide ? null : innerRight - (glyph ? glyph.getBoundingClientRect().right : l.right - parseFloat(getComputedStyle(last).paddingRight))],
    rule: th.length && !hidden(th[0]) ? [ruleOf(th[0])[0] - inner, wide ? null : innerRight - ruleOf(th[th.length - 1])[1]] : null,
    top: cs.borderTopLeftRadius,
    edge: [parseFloat(cs.marginLeft) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft),
      parseFloat(cs.marginRight) + parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight)],
    paint: [cs.backgroundColor, cs.borderLeftWidth, cs.boxShadow],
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
const band = (label, b, ends = '12px') => {
  const out = [];
  if (b.top !== '12px') out.push(`${label}: the card's top corner is ${b.top}`);
  if (b.radius.some((r) => r !== ends)) out.push(`${label}: the band's ends are ${b.radius.join(' and ')}`);
  if (!(b.reach > 0)) out.push(`${label}: the band does not reach past the first column (${b.reach}px)`);
  if (!(b.left >= 0)) out.push(`${label}: the band runs ${-b.left}px past the card's box`);
  if (b.right !== null && !(b.right >= 0)) out.push(`${label}: the band runs ${-b.right}px past the card's right box`);
  if (b.edge.some((e) => Math.abs(e) > 1)) out.push(`${label}: the card's text edge is ${b.edge.join(' and ')}px off the page's content edge`);
  if (!clear(b.paint[0]) || b.paint[1] !== '0px' || !/^(none|rgba\(0, 0, 0, 0\) 0px 0px 0px 0px)$/.test(b.paint[2])) out.push(`${label}: the card draws a fill, edge or shadow (${b.paint.join(', ')})`);
  for (const [i, side] of [[0, 'first'], [1, 'last']]) {
    if (b.text[i] !== null && Math.abs(b.text[i]) > 1) out.push(`${label}: the ${side} column's content is ${b.text[i].toFixed(1)}px off the card's text edge`);
    if (b.rule && b.rule[i] !== null && Math.abs(b.rule[i]) > 1) out.push(`${label}: the header rule's ${side} end is ${b.rule[i].toFixed(1)}px off the card's text edge`);
  }
  return out;
};
const STEPS = {
  [ROWS]: [
    ['hover or tap row 4', async (page, label) => {
      const row = page.locator('.ui-card .ui-table tbody tr').nth(3);
      if (await touchOf(page)) return []; // a touch screen has no hover; the box steps below cover it
      await row.hover(); await page.evaluate(settle);
      return band(label, await page.evaluate(BAND, 3), '0px');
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
  [TASKS]: [
    ['hover row 2', async (page, label) => {
      if (await touchOf(page)) return band(label, { ...(await page.evaluate(BAND, 1)), radius: ['0px', '0px'] }, '0px');
      await page.locator('.ui-card .ui-table tbody tr').nth(1).hover(); await page.evaluate(settle);
      return band(label, await page.evaluate(BAND, 1), '0px');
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

    // The square top of #850, and the card's 24px inset, fill and edge of option B, put back:
    // the walk must catch each.
    const old = '.ui-card:has(> .ui-table), .ui-card:has(> .ui-table-scroll) { border-top-left-radius: 0 !important; border-top-right-radius: 0 !important; }'
      + ' .ui-card:has(> .ui-table), .ui-card:has(> .ui-table-scroll) { padding-inline: var(--space-6) !important; margin-inline: 0 !important;'
      + ' border: 1px solid var(--card-edge) !important; background: var(--surface) !important; }'
      + ' .ui-card .ui-table thead th { background-image: none !important; border-bottom-color: var(--border) !important; }';
    const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, TASKS, old);
    const found = await walk(page, 'mutated', TASKS);
    await ctx.close();
    assert.ok(found.some((f) => f.includes("card's top corner")), `the walk passed with a square top: ${found.join('; ')}`);
    assert.ok(found.some((f) => f.includes("page's content edge")), `the walk passed with the card's inset: ${found.join('; ')}`);
    assert.ok(found.some((f) => f.includes('draws a fill, edge or shadow')), `the walk passed with the card's fill and edge: ${found.join('; ')}`);
    assert.ok(found.some((f) => f.includes('header rule')), `the walk passed with the header rule past the text edge: ${found.join('; ')}`);

    // The inset background put back to the full cell: the rule runs to the band's ends.
    const full = await open(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, TASKS,
      '.ui-card .ui-table thead th { background-size: 100% 1px !important; }');
    const wider = await walk(full.page, 'mutated', TASKS);
    await full.ctx.close();
    assert.ok(wider.some((f) => f.includes("header rule's first end")) && wider.some((f) => f.includes("header rule's last end")),
      `the walk passed with a full-width background rule: ${wider.join('; ')}`);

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

// The hover tables in a flat card that a story draws. Each one is marked for BAND. A plain card
// keeps its box and inset, so the flat card's checks do not apply to it (owner, r84, #1009).
const CARD_TABLE = '.ui-card--flat > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), '
  + '.ui-card--flat > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)';
const FIND = (sel) => [...document.querySelectorAll(sel)].filter((t) => t.getClientRects().length > 0).length;

test('every story with a hover table in a flat card keeps its band, text edge and header rule, at 1280 and 390', {
  skip: process.env.TABLE_CARD !== '1' && 'set TABLE_CARD=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'TABLE_CARD=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
  const ids = Object.values(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries)
    .filter((e) => e.type === 'story').map((e) => e.id);
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME, ignoreDefaultArgs: ['--hide-scrollbars'] });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const go = async (page, id) => {
    await page.goto(`http://127.0.0.1:${server.port}/iframe.html?id=${id}&viewMode=story&globals=theme:dark`);
    await page.waitForFunction((sid) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
      && window.__STORYBOOK_PREVIEW__.currentRender.id === sid, id, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.evaluate(settle);
  };
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: 'UTC' });
    const page = await ctx.newPage();
    const found = []; const failed = [];
    for (const id of ids) {
      try { await go(page, id); } catch (e) { failed.push(`${id}: ${e.message.split('\n')[0]}`); continue; }
      if (await page.evaluate(FIND, CARD_TABLE) > 0) found.push(id);
    }
    await ctx.close();
    assert.deepEqual(failed, [], 'a story did not render, so it was not searched');
    for (const id of [ROWS, TASKS]) assert.ok(found.includes(id), `${id} draws a hover table in a flat card and was not found`);
    const findings = []; const covered = []; let measured = 0;
    for (const [width, height] of [[1280, 800], [390, 844]]) {
      const c = await browser.newContext({ viewport: { width, height }, timezoneId: 'UTC' });
      const p = await c.newPage();
      for (const id of found) {
        await go(p, id);
        const marked = await p.evaluate((sel) => {
          // The second row where there is one, because the header drops its rule over a
          // hovered first row (#773).
          const t = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length > 0 && e.querySelector('tbody tr'));
          if (!t) return false;
          t.setAttribute('data-band-probe', '');
          t.closest('.ui-table-scroll, .ui-card').scrollLeft = 0;
          const rows = t.querySelectorAll('tbody tr');
          const r = rows[Math.min(1, rows.length - 1)];
          r.scrollIntoView({ block: 'center' });
          const b = r.firstElementChild.getBoundingClientRect();
          return [t.contains(document.elementFromPoint(b.left + 4, b.top + 4)) ? 'open' : 'covered', Math.min(1, rows.length - 1), !!r.querySelector('.ui-table__selection :checked')];
        }, CARD_TABLE);
        if (!marked) { findings.push(`${width} ${id}: the table in the card has no row to measure`); continue; }
        const [reach, at, picked] = marked;
        // A table under an open layer, such as a drawer's scrim, takes no hover. Its edges are
        // read all the same, and its band's ends and fill are not.
        if (reach === 'open') { await p.locator('[data-band-probe] tbody tr').nth(at).hover({ position: { x: 4, y: 4 } }); await p.evaluate(settle); }
        const b = await p.evaluate(BAND, at);
        findings.push(...band(`${width} ${id}`, reach === 'open' ? b : { ...b, radius: ['0px', '0px'] }, reach === 'open' && picked ? '12px' : '0px'));
        if (reach === 'open' && clear(b.fill)) findings.push(`${width} ${id}: the hovered row has no band`);
        if (reach === 'covered') covered.push(`${width} ${id}`);
        measured += 1;
      }
      await c.close();
    }
    process.stdout.write(`${found.length} stories draw a hover table in a card: ${found.join(', ')}\n`
      + `read without hover, under an open layer: ${covered.join(', ') || 'none'}\n`);
    assert.deepEqual(findings, []);
    assert.equal(measured, 2 * found.length, 'a found story was not measured');

    // An icon end action that lets its box reach past the edge again, as before the
    // staff-engineer review of 88f99b7e: the walk must catch it on the Tasks table.
    assert.ok(found.includes(TASKS), `${TASKS} has an end action in a card and was not found`);
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: 'UTC' });
    const p = await c.newPage();
    await go(p, TASKS);
    await p.addStyleTag({ content: '.ui-card .ui-table td.ui-table__act:last-child:has(.ui-btn--icon) { padding-right: calc(var(--cell-edge) - var(--space-2)) !important; }' });
    await p.evaluate(settle);
    const mutated = band('mutated', await p.evaluate(BAND, 1));
    await c.close();
    assert.ok(mutated.some((f) => f.includes("last column's content")), `the walk passed with an end action past the edge: ${mutated.join('; ')}`);
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
