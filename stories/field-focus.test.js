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
 * The subjects are discovered. Every story of a component that draws a field is read from the
 * build's index. In each story the walk marks every field a reader can reach with Tab, and it
 * must measure each one: a field that it does not reach is a failure, not a smaller count. A
 * Dropdown with a search field and a feedback composer show their field only when open, so the
 * walk opens them, as a reader does: Enter on the trigger, and the pill that a text selection
 * shows. It reads the open field's rest edge from an unfocused copy beside it, and checks that
 * Escape closes the part and gives the focus back to the Dropdown's trigger.
 *
 * Every discovered story is walked at 1280 with a mouse and at 390 with touch. One story of each
 * field kind, the first in which the walk measured that kind, is walked at ten window sizes and
 * on six devices: the Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list,
 * and a two-screen phone of 466×678 and 890×626 at scale 3 with touch. Three mutations must be
 * caught: a hidden edge, a ring with a gap, and a field that the walk cannot reach.
 *
 * Its limits: one engine, the light theme and the default accent. A ghost trigger is left out,
 * because it draws no edge at rest, and so is a menu's trigger, which is a button and keeps the
 * 2px gap. A disabled field is not a Tab stop, so it is not walked: src/styles/focus-ring.test.js
 * and src/styles/dropdown-trigger-edge.test.js read hover and disabled in the sheet. The layout
 * shift is web-vitals' onCLS, which does not count a shift within 500ms of an input.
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
// The components that draw a field. Their stories are the subjects, read from the build's index.
const FIELD_TITLES = ['Components/Fields', 'Components/SearchField', 'Components/FilterBar', 'Components/Dropdown',
  'Components/Dropdown placement', 'Components/Date picker', 'Components/Feedback'];
// Each kind of field, by the selector that finds it. The walk must measure each kind at least once.
const KINDS = {
  'text field': '.ui-input:not(.ui-dropdown__search-input)',
  'text area': '.ui-textarea',
  select: '.ui-select',
  'Dropdown trigger': '.ui-dropdown__trigger:not(.ui-dropdown__trigger--ghost, .ui-datepicker__trigger, [aria-haspopup="menu"], .ui-filter-bar__chip *)',
  'date picker trigger': '.ui-datepicker__trigger',
  'filter chip': '.ui-filter-bar__chip .ui-dropdown__trigger:not([aria-haspopup="menu"])',
  'Dropdown search field': '.ui-dropdown__search-input',
  'feedback box': '.ui-fbcomposer textarea',
};
const FIELD = Object.values(KINDS).join(', ');

// Takes the focus from a story that opens with a field focused, and moves the Tab start to the
// page start: a blur alone keeps the start at the field. A story's open part closes on the blur,
// so the rest is read after it settles.
const UNFOCUS = () => {
  const start = document.createElement('button');
  document.body.prepend(start);
  start.focus();
  start.remove();
};

// Marks each field a reader can reach with Tab, its kind and its resting edge, with the focus on
// the page. A Dropdown with a search field and a feedback composer are marked as parts to open.
// A filter chip draws the edge and the ring of its trigger. A story may open a Dropdown at load,
// and an open trigger takes the accent edge only without keyboard focus, so its edge is read closed.
const REST = ({ field, kinds }) => {
  const carrierOf = (el) => (el.matches('.ui-filter-bar__chip .ui-dropdown__trigger') ? el.closest('.ui-filter-bar__chip') : el);
  const closedEdge = (el) => {
    const open = el.parentElement?.matches('.ui-dropdown.open') ? el.parentElement : null;
    open?.classList.remove('open');
    const edge = getComputedStyle(carrierOf(el)).borderTopColor;
    open?.classList.add('open');
    return edge;
  };
  const accent = document.createElement('i');
  accent.style.color = 'var(--accent)';
  document.body.append(accent);
  const ring = getComputedStyle(accent).color;
  accent.remove();
  const story = document.querySelector('#storybook-root');
  const reachable = (el) => el.getClientRects().length && el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert], [aria-hidden="true"]')
    && el.checkVisibility({ visibilityProperty: true });
  const fields = [...story.querySelectorAll(field)].filter(reachable).map((el, i) => {
    el.dataset.fieldFocus = String(i);
    return { kind: Object.entries(kinds).find(([, sel]) => el.matches(sel))[0], edge: closedEdge(el) };
  });
  const searches = [...story.querySelectorAll('.ui-dropdown__trigger[aria-haspopup="dialog"]:not(.ui-datepicker__trigger)')].filter(reachable);
  searches.forEach((el, i) => { el.dataset.fieldOpen = String(i); });
  // The pill and the composer are drawn in a portal on the body, outside the story root. The
  // composer mounts when it first opens, so the pill marks a story that owes one.
  return { ring, fields, searches: searches.length, composers: document.querySelectorAll('.ui-fbpill').length };
};

// The focused field, its carrier's edge and ring, the fixed elements, the shift and the overflow.
const STATE = () => {
  const el = document.activeElement;
  const carrier = el?.matches?.('.ui-filter-bar__chip .ui-dropdown__trigger') ? el.closest('.ui-filter-bar__chip') : el;
  const cs = carrier && getComputedStyle(carrier);
  const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed')
    .map((e) => { const b = e.getBoundingClientRect(); return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: b.left, y: b.top }; });
  const doc = document.scrollingElement;
  const at = el?.dataset?.fieldFocus;
  return {
    at: at === undefined ? null : Number(at),
    opener: el?.dataset?.fieldOpen ?? null,
    visited: Boolean(el?.dataset?.fieldVisited),
    search: Boolean(el?.matches?.('.ui-dropdown__search-input')),
    expanded: el?.getAttribute?.('aria-expanded') === 'true',
    composer: Boolean(el?.matches?.('.ui-fbcomposer textarea')),
    inStory: Boolean(document.querySelector('#storybook-root')?.contains(el)),
    edge: cs?.borderTopColor, style: cs?.outlineStyle, width: cs?.outlineWidth, offset: cs?.outlineOffset, colour: cs?.outlineColor,
    fixed, cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
  };
};
const visit = () => { if (document.activeElement?.dataset) document.activeElement.dataset.fieldVisited = '1'; };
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

/** What the walk owes a story: each marked field, each search Dropdown and each composer. */
const unmeasured = (rest, seen, label) => [
  ...rest.fields.map((f, i) => [f, i]).filter(([, i]) => !seen.fields.has(i))
    .map(([f, i]) => `${label}: field ${i}, a ${f.kind}, was not measured`),
  ...Array.from({ length: rest.searches }, (_, i) => i).filter((i) => !seen.searches.has(i))
    .map((i) => `${label}: the search field of Dropdown ${i} was not measured`),
  ...(rest.composers && !seen.composer ? [`${label}: the feedback box was not measured`] : []),
];

// Reads one key's result: the fixed elements, the shift and the overflow.
function steady(found, where, before, after) {
  for (const c of after.fixed) {
    const was = before.fixed.find((b) => b.name === c.name);
    if (was && Math.max(Math.abs(c.x - was.x), Math.abs(c.y - was.y)) > 1) found.push(`${where}: ${c.name} moved ${c.x - was.x},${c.y - was.y}px`);
  }
  if (!(after.cls < 0.1)) found.push(`${where}: the layout shift is ${after.cls}`);
  if (after.over > 0) found.push(`${where}: the page scrolls ${after.over}px sideways`);
}
function ringOf(found, where, s, ring, edge) {
  if (edge !== undefined && s.edge !== edge) found.push(`${where}: the edge is ${s.edge} under focus, ${edge} at rest`);
  if (s.style !== 'solid' || s.width !== '1px' || s.offset !== '0px' || s.colour !== ring) {
    found.push(`${where}: the ring is ${s.style} ${s.width} ${s.colour} at ${s.offset}, not solid 1px ${ring} at 0px`);
  }
}

// Presses a key and reads the state after it settles.
async function press(page, key) {
  await page.keyboard.press(key);
  await page.evaluate(settle);
  return page.evaluate(STATE);
}

// Measures the focused field in an open part against an unfocused copy beside it, and closes the
// part with Escape.
async function measureOpen(page, found, where, ring, focused) {
  const edge = await page.evaluate(() => {
    const copy = document.activeElement.cloneNode();
    document.activeElement.after(copy);
    const rest = getComputedStyle(copy).borderTopColor;
    copy.remove();
    return rest;
  });
  ringOf(found, `${where} focused`, focused, ring, edge);
  const closed = await press(page, 'Escape');
  const open = await page.evaluate(() => document.querySelectorAll('.ui-dropdown.open, .ui-fbcomposer.show').length);
  if (open) found.push(`${where}: Escape did not close the open part`);
  return closed;
}

// Tab from the page start through the story, and measure each field the focus reaches.
async function walkFields(page, label, { drop } = {}) {
  const found = [];
  await page.evaluate(UNFOCUS);
  await page.evaluate(settle);
  const rest = await page.evaluate(REST, { field: FIELD, kinds: KINDS });
  if (drop !== undefined) await page.evaluate((i) => document.querySelector(`[data-field-focus="${i}"]`).setAttribute('tabindex', '-1'), drop);
  const seen = { fields: new Set(), searches: new Set(), composer: false, kinds: new Set() };
  let before = await page.evaluate(STATE);
  for (let i = 0; i < 120; i += 1) {
    const after = await press(page, 'Tab');
    if (!after.inStory || after.visited) break;
    const where = `${label} Tab ${i + 1}`;
    steady(found, where, before, after);
    await page.evaluate(visit);
    before = after;
    if (after.at !== null) {
      seen.fields.add(after.at);
      seen.kinds.add(rest.fields[after.at].kind);
      ringOf(found, `${label} field ${after.at}, a ${rest.fields[after.at].kind}`, after, rest.ring, rest.fields[after.at].edge);
    }
    if (after.opener !== null && !seen.searches.has(Number(after.opener))) {
      // A Dropdown open at load closes on the first Enter and opens on the second.
      let opened = await press(page, 'Enter');
      if (after.expanded && !opened.search) opened = await press(page, 'Enter');
      if (opened.at !== null) seen.fields.add(opened.at);
      if (!opened.search) { found.push(`${where}: Enter on a search Dropdown put the focus outside its search field`); continue; }
      seen.searches.add(Number(after.opener));
      seen.kinds.add('Dropdown search field');
      before = await measureOpen(page, found, `${label} the search field of Dropdown ${after.opener}`, rest.ring, opened);
      if (before.opener !== after.opener) found.push(`${where}: Escape did not give the focus back to the trigger`);
    }
  }
  if (rest.composers) {
    // A reader selects a sentence with Shift and the arrows, then opens the pill that shows.
    await page.evaluate(() => {
      const text = [...document.querySelectorAll('#storybook-root p')].find((p) => p.textContent.trim().length > 40);
      const range = document.createRange();
      range.selectNodeContents(text);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Shift', shiftKey: true }));
    });
    await page.waitForSelector('.ui-fbpill.show');
    await page.focus('.ui-fbpill');
    let s = await press(page, 'Enter');
    for (let i = 0; i < 10 && !s.composer; i += 1) s = await press(page, 'Tab');
    if (!s.composer) found.push(`${label}: Tab did not reach the feedback box`);
    else {
      seen.composer = true;
      seen.kinds.add('feedback box');
      await measureOpen(page, found, `${label} the feedback box`, rest.ring, s);
    }
  }
  found.push(...unmeasured(rest, seen, label));
  return { found, rest, seen };
}

test('the walk names each field it owes and did not measure', () => {
  const rest = { fields: [{ kind: 'text field' }, { kind: 'select' }, { kind: 'text area' }], searches: 1, composers: 1 };
  const all = { fields: new Set([0, 1, 2]), searches: new Set([0]), composer: true };
  assert.deepEqual(unmeasured(rest, all, 's'), []);
  // The mutation: one measurement taken away of each kind of debt.
  assert.deepEqual(unmeasured(rest, { ...all, fields: new Set([0, 2]) }, 's'), ['s: field 1, a select, was not measured']);
  assert.deepEqual(unmeasured(rest, { ...all, searches: new Set() }, 's'), ['s: the search field of Dropdown 0 was not measured']);
  assert.deepEqual(unmeasured(rest, { ...all, composer: false }, 's'), ['s: the feedback box was not measured']);
});

test('a focused field keeps its edge and takes the flush ring, in every discovered story and at 10 sizes and on 6 devices', {
  skip: process.env.FIELD_FOCUS !== '1' && 'set FIELD_FOCUS=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'FIELD_FOCUS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build}. Run: npm run build-storybook`);
  const entries = Object.values(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries).filter((e) => e.type === 'story');
  const missing = FIELD_TITLES.filter((title) => !entries.some((e) => e.title === title));
  assert.deepEqual(missing, [], 'a field component has no story in the build');
  const stories = entries.filter((e) => FIELD_TITLES.includes(e.title)).map((e) => e.id);
  assert.ok(stories.length >= 60, `${stories.length} field stories discovered: the discovery reads less than it did`);
  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const walk = async (context, id, label, opts) => {
    const { ctx, page } = await openStory(browser, server.port, vitals, context, id);
    try { return await walkFields(page, label, opts); } finally { await ctx.close(); }
  };
  try {
    const findings = [];
    const table = [];
    const sample = new Map();
    let fields = 0;
    // Every discovered story, with a mouse and on a touch phone.
    for (const [label, context] of [['1280×800', { viewport: { width: 1280, height: 800 } }], ['390×844 touch', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) {
      let measured = 0;
      for (const id of stories) {
        const { found, seen } = await walk(context, id, `${label} ${id}`);
        findings.push(...found);
        measured += seen.fields.size + seen.searches.size + Number(seen.composer);
        for (const kind of seen.kinds) if (!sample.has(kind)) sample.set(kind, id);
      }
      fields += measured;
      table.push(`${label}: ${stories.length} stories, ${measured} fields`);
    }
    assert.deepEqual(Object.keys(KINDS).filter((kind) => !sample.has(kind)), [], 'a kind of field was not measured in any story');
    // One story of each kind at every size and on every device.
    const matrix = [...new Set(sample.values())];
    for (const [label, context] of subjects) {
      let measured = 0;
      let failed = 0;
      for (const id of matrix) {
        const { found, seen } = await walk(context, id, `${label} ${id}`);
        findings.push(...found);
        failed += found.length;
        measured += seen.fields.size + seen.searches.size + Number(seen.composer);
      }
      table.push(`${label}: ${matrix.length} stories, ${measured} fields, ${failed ? 'fail' : 'pass'}`);
    }
    process.stdout.write(`${table.join('\n')}\nkinds: ${[...sample].map(([k, id]) => `${k} in ${id}`).join('; ')}\n`);
    assert.equal(table.length, 2 + SIZES.length + DEVICES.length + DUO.length, 'a size or a device was not measured');
    assert.ok(fields > stories.length, `${fields} fields measured in ${stories.length} stories`);
    assert.deepEqual(findings, []);

    // A hidden edge, a ring with a gap, and a field that the walk cannot reach.
    for (const [want, css, drop] of [
      ['the edge is', '.ui-input:focus-visible, .ui-dropdown__trigger:focus-visible { border-color: transparent !important; }'],
      ['the ring is', '.ui-input:focus-visible, .ui-dropdown__trigger:focus-visible { outline-offset: 2px !important; }'],
      ['was not measured', '', 1],
    ]) {
      const { ctx, page } = await openStory(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, 'react-fields--form-row-invalid');
      if (css) await page.addStyleTag({ content: css });
      const { found } = await walkFields(page, 'mutated', { drop });
      await ctx.close();
      assert.ok(found.some((f) => f.includes(want)), `the walk passed with ${css || `field ${drop} out of the Tab order`}: ${found.join('; ')}`);
    }
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
