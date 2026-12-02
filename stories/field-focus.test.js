/* Rule: a field that takes keyboard focus keeps its border in the ink of its state, also when it
 * is invalid, and draws the kit ring flush outside it: a 1px solid accent outline at offset 0
 * (#877). Each Tab keeps the focus on the field it reached, moves no fixed element by more than
 * 1px, keeps the layout shift under 0.1 and causes no sideways scroll.
 *
 * Off unless FIELD_FOCUS=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js FIELD_FOCUS=1 \
 *     node --test stories/field-focus.test.js
 *
 * It opens six stories in a new context at ten window sizes and on six devices: the Galaxy Z
 * Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen phone of
 * 466×678 and 890×626 at scale 3 with touch. It reads each field's resting edge, then presses
 * Tab through the story and reads each field it reaches. A filter chip carries the ring for its
 * trigger, so the chip is read. Two mutations, a hidden edge and a ring with a gap, must be caught.
 *
 * Its limits: one engine, the light theme and the default accent. No part opens on Tab, so
 * there is no Escape to check: stories/dropdown-contain.test.js walks an open panel. A ghost
 * trigger is left out, because it draws no edge at rest. Hover and disabled are not walked:
 * src/styles/dropdown-trigger-edge.test.js and src/styles/focus-ring.test.js read them in the
 * sheet. The layout shift is web-vitals' onCLS, which does not count a shift within 500ms of
 * an input.
 * why: docs/foundations.md#the-focus-ring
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
const STORIES = ['react-fields--text-fields', 'react-fields--invalid', 'react-fields--form-row',
  'react-fields--form-row-invalid', 'react-searchfield--playground', 'react-filterbar--controlled'];
const FIELD = '.ui-input, .ui-textarea, .ui-select, .ui-dropdown__trigger:not(.ui-dropdown__trigger--ghost)';

// Marks each field and reads its resting edge, with the focus on the page.
const REST = (field) => {
  document.activeElement?.blur();
  const accent = document.createElement('i');
  accent.style.color = 'var(--accent)';
  document.body.append(accent);
  const ring = getComputedStyle(accent).color;
  accent.remove();
  const edges = [...document.querySelectorAll(`#storybook-root :is(${field})`)].map((el, i) => {
    el.dataset.fieldFocus = String(i);
    const carrier = el.closest('.ui-filter-bar__chip') ?? el;
    return getComputedStyle(carrier).borderTopColor;
  });
  return { ring, edges };
};

// The focused field, its carrier's edge and ring, the fixed elements, the shift and the overflow.
const STATE = () => {
  const el = document.activeElement;
  const at = el?.dataset?.fieldFocus;
  const carrier = el?.closest?.('.ui-filter-bar__chip') ?? el;
  const cs = carrier && getComputedStyle(carrier);
  const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed')
    .map((e) => { const b = e.getBoundingClientRect(); return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: b.left, y: b.top }; });
  const doc = document.scrollingElement;
  return {
    at: at === undefined ? null : Number(at),
    inStory: Boolean(document.querySelector('#storybook-root')?.contains(el)),
    edge: cs?.borderTopColor, style: cs?.outlineStyle, width: cs?.outlineWidth, offset: cs?.outlineOffset, colour: cs?.outlineColor,
    fixed, cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
  };
};
const settle = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

async function openStory(browser, port, vitals, context, id) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
  await page.waitForFunction((story) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === story, id);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return { ctx, page };
}

// Tab from the page start through the story, and read each field the focus reaches.
async function walkFields(page, label) {
  const found = [];
  await page.evaluate(settle);
  const rest = await page.evaluate(REST, FIELD);
  let before = await page.evaluate(STATE);
  let reached = 0;
  for (let i = 0; i < 30; i += 1) {
    await page.keyboard.press('Tab');
    await page.evaluate(settle);
    const after = await page.evaluate(STATE);
    if (!after.inStory) break;
    for (const c of after.fixed) {
      const was = before.fixed.find((b) => b.name === c.name);
      if (was && Math.max(Math.abs(c.x - was.x), Math.abs(c.y - was.y)) > 1) found.push(`${label} Tab ${i + 1}: ${c.name} moved ${c.x - was.x},${c.y - was.y}px`);
    }
    if (!(after.cls < 0.1)) found.push(`${label} Tab ${i + 1}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${label} Tab ${i + 1}: the page scrolls ${after.over}px sideways`);
    before = after;
    if (after.at === null) continue;
    reached += 1;
    const where = `${label} field ${after.at}`;
    if (after.edge !== rest.edges[after.at]) found.push(`${where}: the edge is ${after.edge} under focus, ${rest.edges[after.at]} at rest`);
    if (after.style !== 'solid' || after.width !== '1px' || after.offset !== '0px' || after.colour !== rest.ring) {
      found.push(`${where}: the ring is ${after.style} ${after.width} ${after.colour} at ${after.offset}, not solid 1px ${rest.ring} at 0px`);
    }
  }
  if (!reached) found.push(`${label}: Tab reached no field`);
  return { found, reached };
}

test('a focused field keeps its edge and takes the flush ring, at 10 sizes and on 6 devices', {
  skip: process.env.FIELD_FOCUS !== '1' && 'set FIELD_FOCUS=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'FIELD_FOCUS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const id of STORIES) assert.ok(ids.includes(id), `${id} is not in the Storybook build`);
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
      let fields = 0;
      let failed = 0;
      for (const id of STORIES) {
        const { ctx, page } = await openStory(browser, server.port, vitals, context, id);
        const { found, reached } = await walkFields(page, `${label} ${id}`);
        await ctx.close();
        findings.push(...found);
        fields += reached;
        failed += found.length;
      }
      table.push(`${label}: ${STORIES.length} stories, ${fields} fields, ${failed ? 'fail' : 'pass'}`);
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, SIZES.length + DEVICES.length + DUO.length, 'a size or a device was not measured');
    assert.deepEqual(findings, []);

    // A hidden edge and a ring with a gap, the two halves of the look #877 replaced.
    for (const [want, css] of [
      ['the edge is', '.ui-input:focus-visible, .ui-dropdown__trigger:focus-visible { border-color: transparent !important; }'],
      ['the ring is', '.ui-input:focus-visible, .ui-dropdown__trigger:focus-visible { outline-offset: 2px !important; }'],
    ]) {
      const { ctx, page } = await openStory(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, 'react-fields--form-row-invalid');
      await page.addStyleTag({ content: css });
      const { found } = await walkFields(page, 'mutated');
      await ctx.close();
      assert.ok(found.some((f) => f.includes(want)), `the walk passed with ${css}: ${found.join('; ')}`);
    }
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
