/* Rule: a field action is one named glyph at the end of a field (#979). The eye shows and hides
 * a password, the cross clears a field and gives the focus back to it, and the copy glyph copies
 * the value and says Copied. In QuerySearch the cross is a Tab stop between the field and the
 * open list, and Escape on it closes the list. Each key, click and tap keeps the focus in the
 * story, or in the field group while the list is open, keeps every field within 1px of where it
 * stood, keeps the cumulative layout shift under 0.1 and causes no sideways scroll.
 *
 * Off unless FIELD_ACTIONS=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js FIELD_ACTIONS=1 \
 *     node --test stories/field-actions.test.js
 *
 * Its cases are discovered. A case is one kind of field action: its verb and its host, a field,
 * a field with a leading icon or a query search. The gate finds every story whose source renders
 * a component that draws a field action, opens each at 1280×800, and records the kinds it shows.
 * Each kind must be clicked or focused by a step of a walk below, or the gate fails. A new story
 * with a known kind is covered, and a new kind needs a walk.
 *
 * A short text inside a field, before or after the value (#979), takes no pointer: a click or a
 * tap on it puts the focus in the field. On every subject the value stands 8px from each such
 * text, within 1px, so the measured room has replaced the first room of 1ch a character.
 *
 * It walks four stories in a new context at each of ten window sizes and on six devices: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch. The pointer steps click with a mouse and
 * tap on a touch screen.
 *
 * Its limits: one engine, the light theme and the default accent. The discovery sees a kind
 * that a story draws at rest at 1280px, so an action that shows only after a step or at another
 * width is found only through a story that draws it at rest. The copy walk grants the
 * clipboard permission, so it reads the Copied path; react/src/Field.test.tsx holds Copy failed.
 * The layout shift is web-vitals' onCLS, which does not count a shift within 500ms of an input.
 * stories/tap-zone.test.js measures the 44px tap floor, and react/src/focus-ring.test.tsx the
 * ring. why: docs/components/forms.md#fields
 *
 * It also measures the place of a glyph (#979 design review). A glyph after a value, outside a
 * field, starts 8px after the last word and stands on the centre line of that word's line, and
 * on a touch screen no two such glyphs stand closer than the 44px floor, so their tap layers do
 * not meet. In a list of values the value's first line stands on the baseline of its label's,
 * and the glyph never wraps to a line of its own: each story with a glyph after a value is
 * walked at every second width from 320px to 560px, with a mouse and with touch. A field keeps the room of its action while none shows, so it never changes width,
 * and its placeholder runs into that room: the placeholder's end stands 16px or less inside
 * the field. A field with no placeholder has nothing to measure. The glyphs are discovered with the field actions and measured on every subject; the room
 * is read at 1280×800 in the discovery. Limits: the centre is the centre of the text's line box
 * as Chromium reports it, within 1.5px. The placeholder's room is Chromium's: Firefox does not
 * apply a margin to a placeholder, so there it stops at the action's room. The baseline is
 * the bottom of each cell's first text line, which is the same font in both, within 1px. Two
 * layers may come 0.5px closer than 44px, the rounding of a 1.5 line height.
 *
 * It also opens each story of fields side by side at 390×844 with a 32px browser default font,
 * in light and dark, and fails a page that scrolls sideways (#979 design review). The stories
 * are found in the Fields source: each export that calls its row helper. Limits: Chromium's
 * default font setting, set per page through the DevTools protocol, not a page zoom or a host's
 * own root size.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];

// The story's state: the focused element by its name, each field's value and type, the status
// regions' words, whether the query list is open, each field's box, the layout shift so far and
// the page's sideways overflow. A field is named by its aria-label or its label.
const READ = () => {
  const story = document.querySelector('#storybook-root');
  const doc = document.scrollingElement;
  const active = document.activeElement;
  const name = (el) => el.getAttribute('aria-label') || (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent.trim()) || el.tagName;
  const fields = [...story.querySelectorAll('input.ui-input')];
  return {
    focus: story.contains(active) ? name(active) : null,
    values: Object.fromEntries(fields.map((el) => [name(el), el.value])),
    types: Object.fromEntries(fields.map((el) => [name(el), el.type])),
    status: [...story.querySelectorAll('[role="status"]')].map((s) => s.textContent.trim()).filter(Boolean).join('|'),
    open: story.querySelector('[role="combobox"]')?.getAttribute('aria-expanded') ?? null,
    // Page coordinates: a click that scrolls a low field into view does not move it.
    boxes: fields.map((el) => { const r = el.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height]; }),
    cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
  };
};
// The place of each glyph after a value, and each field that keeps end room for an action it
// does not draw. Evaluated in the page.
const PLACE = () => {
  const story = document.querySelector('#storybook-root');
  const tap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap-min')) || 44;
  const glyphs = [...story.querySelectorAll('.ui-glyph-action')].filter((el) => !el.parentElement.classList.contains('ui-input-action')).map((el) => {
    const r = el.getBoundingClientRect();
    const place = { name: el.getAttribute('aria-label'), x: r.left + r.width / 2, y: r.top + r.height / 2 };
    // The value's last word: the last text before the glyph in its cell. The word joiner before
    // the glyph is no word, and Chromium reports its box on the line before.
    const host = (el.closest('.ui-glyph-after') ?? el).parentElement;
    const texts = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    let node = null;
    while (texts.nextNode()) {
      const text = texts.currentNode;
      if (text.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING && text.textContent.replaceAll('\u2060', '').trim()) node = text;
    }
    if (!node) return place;
    const range = document.createRange();
    range.selectNodeContents(node);
    const line = [...range.getClientRects()].at(-1);
    // The bottom of a cell's first text line: the label's and the value's must agree.
    const first = (cell) => {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? 1 : 3) });
      const text = walker.nextNode();
      if (!text) return null;
      const lines = document.createRange();
      lines.selectNodeContents(text);
      return lines.getClientRects()[0]?.bottom ?? null;
    };
    const cell = el.closest('dd');
    const label = cell?.previousElementSibling?.tagName === 'DT' ? first(cell.previousElementSibling) : null;
    const drop = label === null ? {} : { drop: first(cell) - label };
    if (place.y > line.bottom) return { ...place, ...drop, lone: true };
    return { ...place, ...drop, gap: r.left - line.right, off: place.y - (line.top + line.height / 2) };
  });
  // The placeholder's end: the field's end padding less what its placeholder reaches into it.
  const end = (el) => parseFloat(getComputedStyle(el).paddingInlineEnd) + parseFloat(getComputedStyle(el, '::placeholder').marginInlineEnd || 0);
  const roomy = [...story.querySelectorAll('.ui-input-action > .ui-input')]
    .filter((el) => el.placeholder && !el.parentElement.querySelector(':scope > .ui-glyph-action') && end(el) > 16)
    .map((el) => el.getAttribute('aria-label') || el.id);
  return { glyphs, roomy, tap };
};
// The findings of a PLACE reading. Two glyphs meet when their 44px squares overlap.
const PLACED = ({ glyphs, tap }, touch) => [
  ...glyphs.filter((g) => g.lone).map((g) => `${g.name} stands on a line of its own below its value: the lone glyph`),
  ...glyphs.filter((g) => 'drop' in g && Math.abs(g.drop) > 1).map((g) => `${g.name}'s value stands ${g.drop.toFixed(2)}px off its label's baseline: the baseline`),
  ...glyphs.filter((g) => 'gap' in g && Math.abs(g.gap - 8) > 1).map((g) => `${g.name} stands ${Math.round(g.gap)}px after its value, not 8px: the gap`),
  ...glyphs.filter((g) => 'off' in g && Math.abs(g.off) > 1.5).map((g) => `${g.name} stands ${g.off.toFixed(1)}px off the centre of its line: the centre`),
  ...(touch ? glyphs.flatMap((a, i) => glyphs.slice(i + 1).filter((b) => Math.abs(a.x - b.x) < tap - 0.5 && Math.abs(a.y - b.y) < tap - 0.5)
    .map((b) => `${a.name} and ${b.name} are ${Math.round(Math.hypot(a.x - b.x, a.y - b.y))}px apart: the layers meet`)) : []),
];

// The kind of a field action: the first word of its name and its host. Evaluated in the page.
const KIND = (el) => `${(el.getAttribute('aria-label') || '').split(' ')[0]} in ${el.closest('.ui-query') ? 'a query search'
  : el.closest('.ui-input-group')?.querySelector('.ui-input-group__icon') ? 'a field with an icon' : 'a field'}`;

/** The components that draw a field action: GlyphAction, and each top-level function in
 *  react/src that renders one of them, followed to the end. */
export function actionComponents() {
  const tree = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tree(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  const parts = tree(path.join(root, 'react/src')).filter((f) => /\.tsx$/.test(f) && !/\.(test|stories)\.tsx$/.test(f))
    .flatMap((f) => readFileSync(f, 'utf8').split(/^(?=(?:export )?(?:const|function) [A-Z])/m))
    .map((body) => ({ name: /^(?:export )?(?:const|function) ([A-Z]\w*)/.exec(body)?.[1], body })).filter((part) => part.name);
  const names = new Set(['GlyphAction']);
  for (let grew = true; grew;) {
    grew = false;
    for (const part of parts) {
      if (!names.has(part.name) && [...names].some((n) => new RegExp(`<${n}\\b`).test(part.body))) { names.add(part.name); grew = true; }
    }
  }
  return names;
}

/** The Fields stories that put fields side by side: each export whose render calls a row helper. */
export function rowStories() {
  const source = readFileSync(path.join(root, 'react/src/Field.stories.tsx'), 'utf8');
  return source.split(/^(?=export const |const |\/\/)/m).filter((part) => part.startsWith('export const ') && /\b(?:fieldRow|formRow)\(/.test(part))
    .map((part) => /^export const (\w+)/.exec(part)?.[1]).filter(Boolean);
}
// The row helper's columns before the fix: a 12rem column wider than a phone's row.
const OLD_ROW = 'repeat(auto-fit, minmax(12rem, 1fr))';

/** The discovered kinds that no walk step reached. */
export const uncovered = (discovered, covered) => [...discovered.keys()].filter((kind) => !covered.has(kind))
  .map((kind) => `${kind}, drawn by ${discovered.get(kind).slice(0, 3).join(', ')}, has no walk`);

// The keys of a want that the state does not meet.
const MISSES = (state, want) => Object.entries(want).filter(([key, value]) => (typeof value === 'object'
  ? Object.entries(value).some(([field, v]) => state[key][field] !== v) : state[key] !== value)).map(([key]) => key);
const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
const press = (locator, touch) => (touch ? locator.tap({ timeout: 3000 }) : locator.click({ timeout: 3000 }));
const button = (page, name) => page.getByRole('button', { name, exact: true });
// A text inside a field takes no pointer, so a press on it goes to the field under it.
const pressAt = async (page, selector, touch) => {
  const box = await page.locator(selector).first().boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
};
// The gap from each text inside a field to the value: the value's start or end less the text's
// edge. Evaluated in the page.
const ADDON_GAPS = () => [...document.querySelectorAll('#storybook-root .ui-input-addon')].flatMap((group) => {
  const input = group.querySelector(':scope > .ui-input');
  const r = input.getBoundingClientRect();
  const css = getComputedStyle(input);
  const start = r.left + parseFloat(css.borderLeftWidth) + parseFloat(css.paddingLeft);
  const end = r.right - parseFloat(css.borderRightWidth) - parseFloat(css.paddingRight);
  const name = document.querySelector(`label[for="${input.id}"]`)?.textContent.trim();
  const before = group.querySelector(':scope > .ui-input-addon__before')?.getBoundingClientRect();
  const after = group.querySelector(':scope > .ui-input-addon__after')?.getBoundingClientRect();
  return [...(before ? [{ name, side: 'before', gap: start - before.right }] : []), ...(after ? [{ name, side: 'after', gap: after.left - end }] : [])];
});
const GAPPED = (gaps) => gaps.filter((g) => Math.abs(g.gap - 8) > 1)
  .map((g) => `${g.name}'s text ${g.side} the value stands ${g.gap.toFixed(1)}px from it, not 8px: the text gap`);

const WALKS = [
  { story: 'react-fields--field-actions', ready: '.ui-input-action', actions: [
    ['key: Tab to the eye and Enter', async (page) => {
      await page.locator('input[autocomplete="current-password"]').focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
    }, { focus: 'Hide password', types: { Password: 'text' } }],
    ['pointer: the eye', (page, touch) => press(button(page, 'Hide password'), touch), { focus: 'Show password', types: { Password: 'password' } }],
    ['key: Tab to the cross and Space', async (page) => {
      await page.getByLabel('Recipient', { exact: true }).focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Space');
    }, { focus: 'Recipient', values: { Recipient: '' } }],
    ['pointer: copy', (page, touch) => press(button(page, 'Copy payment link'), touch), { focus: 'Copy payment link', status: 'Copied' }],
    ['pointer: the search cross', (page, touch) => press(button(page, 'Clear search components'), touch), { focus: 'Search components', values: { 'Search components': '' } }],
  ] },
  { story: 'showcases-tasks--search-people-error', ready: '.ui-query', actions: [
    ['key: Tab from the field to the cross', async (page) => {
      await page.locator('input[role="combobox"]').focus();
      await page.keyboard.press('Tab');
    }, { focus: 'Clear search', open: 'true' }],
    ['key: Escape on the cross', (page) => page.keyboard.press('Escape'), { focus: 'Search tasks', open: 'false' }],
    ['pointer: the cross', (page, touch) => press(button(page, 'Clear search'), touch), { focus: 'Search tasks', values: { 'Search tasks': '' } }],
  ] },
  { story: 'react-fields--text-before-and-after', ready: '.ui-input-addon', actions: [
    ['pointer: the text after the fee', (page, touch) => pressAt(page, '.ui-input-addon__after', touch), { focus: 'Fee' }],
    ['key: Shift+Tab to the amount', (page) => page.keyboard.press('Shift+Tab'), { focus: 'Amount' }],
    ['pointer: copy', (page, touch) => press(button(page, 'Copy payment link'), touch), { focus: 'Copy payment link', status: 'Copied' }],
    ['pointer: the text before the amount', (page, touch) => pressAt(page, '.ui-input-addon__before', touch), { focus: 'Amount' }],
  ] },
  { story: 'react-searchfield--with-value-small', ready: '.ui-input-action', actions: [
    ['pointer: the cross', (page, touch) => press(button(page, 'Clear search'), touch), { focus: 'Search invoices', values: { 'Search invoices': '' } }],
    ['key: type, Tab to the cross and Enter', async (page) => {
      await page.keyboard.type('Atlas');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
    }, { focus: 'Search invoices', values: { 'Search invoices': '' } }],
  ] },
];

async function open(browser, port, vitals, context, walk) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `http://127.0.0.1:${port}` });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });
window.__kinds = new Set();
for (const type of ['click', 'focusin']) document.addEventListener(type, (e) => {
  const action = e.target.closest?.('.ui-glyph-action');
  if (action) window.__kinds.add((${KIND})(action));
}, true);` });
  const page = await ctx.newPage();
  // A browser default font size, as a reader sets it: Chromium's own setting, not page CSS.
  if (walk.fontSize) await (await ctx.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: walk.fontSize } });
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${walk.story}&viewMode=story&globals=theme:${walk.theme ?? 'light'}`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, walk.story);
  await page.locator(walk.ready).first().waitFor();
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  return { ctx, page };
}

// Walks a story from 320px to 560px in steps of 2px and reads the place of its glyphs at each.
async function narrow(page, touch) {
  const findings = [];
  let widths = 0;
  for (let width = 320; width <= 560; width += 2) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(frames);
    findings.push(...PLACED(await page.evaluate(PLACE), touch).map((f) => `${width}px: ${f}`));
    widths++;
  }
  return { findings, widths };
}

async function run(page, walk, label, touch) {
  const found = [];
  let ran = 0;
  let before = await page.evaluate(READ);
  for (const [name, act, want] of walk.actions) {
    const at = `${label} ${walk.story} ${name}`;
    try {
      await act(page, touch);
    } catch (error) {
      found.push(`${at}: the step did not run: ${error.message.split('\n')[0]}`);
      break;
    }
    // Wait for the state the step should reach, then two frames for the layout to settle.
    await page.waitForFunction(([read, misses, w]) => (0, eval)(`(${misses})`)((0, eval)(`(${read})`)(), w).length === 0,
      [READ.toString(), MISSES.toString(), want], { timeout: 3000 }).catch(() => {});
    await page.evaluate(frames);
    const after = await page.evaluate(READ);
    ran += 1;
    for (const key of MISSES(after, want)) {
      found.push(`${at}: the ${key === 'focus' ? 'focus left the story or' : key} is ${JSON.stringify(after[key])}, not ${JSON.stringify(want[key])}`);
    }
    const moved = after.boxes.length !== before.boxes.length ? Infinity
      : Math.max(0, ...after.boxes.flatMap((box, i) => box.map((v, j) => Math.abs(v - before.boxes[i][j]))));
    if (moved > 1) found.push(`${at}: a field moved ${Math.round(moved)}px`);
    if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
    before = after;
  }
  const kinds = await page.evaluate(() => [...window.__kinds]);
  return { found, ran, kinds };
}

test('each field action works with keys, clicks and taps, and keeps the focus and the layout', {
  skip: process.env.FIELD_ACTIONS !== '1' && 'set FIELD_ACTIONS=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'FIELD_ACTIONS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const built = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const walk of WALKS) assert.ok(built.includes(walk.story), `the Storybook build has no ${walk.story}`);

  // The discovery: each story whose source renders a field-action component, opened once.
  const components = actionComponents();
  assert.ok(['TextField', 'SearchField', 'QuerySearch', 'CopyButton'].every((n) => components.has(n)), `the component walk lost a field: ${[...components]}`);
  const entries = Object.values(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries).filter((e) => e.type === 'story');
  const candidates = entries.filter((e) => {
    const source = readFileSync(path.join(root, e.importPath), 'utf8');
    return [...components].some((n) => new RegExp(`<${n}\\b`).test(source));
  }).map((e) => e.id);
  for (const walk of WALKS) assert.ok(candidates.includes(walk.story), `the discovery does not reach ${walk.story}`);

  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  try {
    const findings = [];
    const discovered = new Map();
    const placed = [];
    const roomy = [];
    const plain = [];
    const looker = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    for (const id of candidates) {
      await looker.goto(`http://127.0.0.1:${server.port}/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
      const done = await looker.waitForFunction((want) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
        && window.__STORYBOOK_PREVIEW__.currentRender.id === want, id, { timeout: 15000 }).then(() => true, () => false);
      if (!done) { findings.push(`discovery: ${id} did not finish its render`); continue; }
      const kinds = await looker.evaluate((kind) => [...document.querySelectorAll('#storybook-root .ui-glyph-action')]
        .map((el) => (0, eval)(`(${kind})`)(el)), KIND.toString());
      for (const kind of new Set(kinds)) discovered.set(kind, [...(discovered.get(kind) ?? []), id]);
      const place = await looker.evaluate(PLACE);
      if (place.glyphs.length) placed.push(id);
      roomy.push(...place.roomy.map((field) => `${id}: the empty field ${field} keeps end room for an action it does not draw: the room`));
      if (await looker.locator('#storybook-root .ui-input-action > .ui-input[placeholder]:not([placeholder=""]):not(:has(~ .ui-glyph-action))').count()) plain.push(id);
    }
    await looker.close();
    process.stdout.write(`discovery: ${candidates.length} stories opened, ${discovered.size} kinds: ${[...discovered.keys()].join('; ')}\n`);
    // Coverage: the kit draws at least a show, a clear and a copy on a field, a clear on a field
    // with an icon, and a clear on a query search.
    assert.ok(discovered.size >= 5, `only ${discovered.size} field action kinds were discovered`);
    process.stdout.write(`place: ${placed.length} stories with a glyph after a value (${placed.join(', ')}), ${plain.length} with a field that draws no action\n`);
    assert.ok(placed.includes('react-fields--copy-after-value'), 'the discovery found no glyph after a value');
    assert.ok(plain.length > 0, 'the discovery found no field that draws no action');
    findings.push(...roomy);
    const covered = new Set();
    const table = [];
    let texts = 0;
    for (const [label, context] of subjects) {
      const touch = Boolean(context.hasTouch);
      const row = [];
      for (const walk of WALKS) {
        const { ctx, page } = await open(browser, server.port, vitals, context, walk);
        const width = await page.evaluate(() => innerWidth);
        const { found, ran, kinds } = await run(page, walk, label, touch);
        kinds.forEach((kind) => covered.add(kind));
        findings.push(...found);
        const gaps = await page.evaluate(ADDON_GAPS);
        texts += gaps.length;
        findings.push(...GAPPED(gaps).map((f) => `${label} ${walk.story}: ${f}`));
        if (ran !== walk.actions.length) findings.push(`${label} ${walk.story}: ${ran} of ${walk.actions.length} steps ran`);
        row.push(`${walk.story} ${width}px ${ran} steps ${found.length ? 'fail' : 'pass'}`);
        await ctx.close();
      }
      for (const id of placed) {
        const { ctx, page } = await open(browser, server.port, vitals, context, { story: id, ready: '.ui-glyph-action' });
        findings.push(...PLACED(await page.evaluate(PLACE), touch).map((f) => `${label} ${id}: ${f}`));
        await ctx.close();
      }
      row.push(`place ${placed.length} ${placed.length === 1 ? 'story' : 'stories'}`);
      table.push(`${label} ${touch ? 'touch' : 'mouse'}: ${row.join(', ')}`);
    }
    process.stdout.write(`${table.join('\n')}\n`);
    let widths = 0;
    for (const touch of [false, true]) {
      for (const id of placed) {
        const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 560, height: 844 }, hasTouch: touch, isMobile: touch }, { story: id, ready: '.ui-glyph-action' });
        const found = await narrow(page, touch);
        widths += found.widths;
        findings.push(...found.findings.map((f) => `${id} ${touch ? 'touch' : 'mouse'}: ${f}`));
        await ctx.close();
      }
    }
    process.stdout.write(`narrow: ${widths} widths from 320px to 560px measured\n`);
    assert.equal(widths, placed.length * 2 * 121, 'a width from 320px to 560px was not measured');
    assert.equal(table.length, SIZES.length + DEVICES.length + DUO.length, 'a size or a device was not measured');
    process.stdout.write(`text gaps: ${texts} measured\n`);
    assert.equal(texts, table.length * 2, 'the text before the amount and after the fee were not measured on every subject');
    // A large browser text size: each row of fields fits the phone in both themes.
    const rows = entries.filter((e) => e.importPath.endsWith('/Field.stories.tsx') && rowStories().includes(e.exportName)).map((e) => e.id);
    assert.ok(rows.length >= 5 && rows.includes('react-fields--text-before-and-after'), `the row discovery found only ${rows.join(', ')}`);
    let large32 = 0;
    for (const story of rows) for (const theme of ['light', 'dark']) {
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 } }, { story, theme, fontSize: 32, ready: '.ui-field' });
      const { over } = await page.evaluate(READ);
      if (over > 0) findings.push(`32px text ${theme} ${story}: the page scrolls ${over}px sideways: the large text`);
      large32++;
      await ctx.close();
    }
    process.stdout.write(`large text: ${large32} stories and themes measured (${rows.join(', ')})\n`);
    assert.equal(large32, rows.length * 2, 'a row story was not measured in both themes');
    assert.deepEqual(findings, []);
    assert.deepEqual(uncovered(discovered, covered), [], 'a discovered field action has no walk');
    // The coverage mutation: without the query walk's kinds, its clear must be reported.
    const queryKinds = new Set([...covered].filter((kind) => kind.endsWith('a query search')));
    assert.ok(queryKinds.size > 0, 'the query walk reached no field action');
    assert.ok(uncovered(discovered, new Set([...covered].filter((kind) => !queryKinds.has(kind)))).length > 0,
      'a dropped walk left every discovered kind covered: the coverage check sees nothing');

    // The mutations: each check must see its own failure.
    const [fields, query] = WALKS;
    const caught = [];
    for (const [says, walk, setup] of [
      ['focus left', fields, (page) => page.evaluate(() => document.addEventListener('keydown', () => setTimeout(() => document.activeElement.blur()), true))],
      ['sideways', fields, (page) => page.addStyleTag({ content: '#storybook-root { min-width: 200vw; }' })],
      ['moved', fields, (page) => page.evaluate(() => document.addEventListener('keydown', () => {
        document.querySelectorAll('input.ui-input').forEach((el) => { el.style.transform = 'translateY(-40px)'; });
      }, true))],
      ['the status', fields, (page) => page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('denied')); })],
      ['the types', fields, (page) => page.evaluate(() => document.addEventListener('click', (e) => {
        if (e.target.closest('.ui-glyph-action[aria-label$="password"]')) e.stopPropagation();
      }, true))],
      ['the open', query, (page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && e.target.closest('.ui-glyph-action')) e.stopPropagation();
      }, true))],
      // The field drops with no input, as a late banner over it would push it.
      ['layout shift', fields, async (page) => {
        await page.evaluate(() => {
          const banner = document.createElement('div');
          banner.style.height = '900px';
          document.querySelector('#storybook-root').prepend(banner);
        });
        await page.evaluate(frames);
      }],
    ]) {
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 } }, walk);
      await setup(page);
      const { found } = await run(page, walk, 'mutated', false);
      caught.push([says, found.some((f) => f.includes(says)), found]);
      await ctx.close();
    }
    // The place mutations, one for each defect of the design review.
    const touchPhone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
    const after = { story: 'react-fields--copy-after-value', ready: '.ui-glyph-action' };
    for (const [says, context, css] of [
      ['the gap', { viewport: { width: 1280, height: 800 } }, '.ui-glyph-action { margin-inline-start: 0 !important; }'],
      ['the centre', { viewport: { width: 1280, height: 800 } }, '.ui-glyph-action { vertical-align: baseline !important; }'],
      ['the layers meet', touchPhone, '.ui-drawer__row > :is(dt, dd) { padding-block: 4px !important; }'],
      ['the baseline', touchPhone, '.ui-glyph-action { margin-block: 6px !important; }'],
    ]) {
      const { ctx, page } = await open(browser, server.port, vitals, context, after);
      await page.addStyleTag({ content: css });
      await page.evaluate(frames);
      const found = PLACED(await page.evaluate(PLACE), Boolean(context.hasTouch));
      caught.push([says, found.some((f) => f.includes(says)), found]);
      await ctx.close();
    }
    {
      // Without the nowrap box the glyph wraps alone at some width from 320px to 560px.
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 560, height: 844 } }, after);
      await page.addStyleTag({ content: '.ui-glyph-after { white-space: normal !important; }' });
      const { findings: found } = await narrow(page, false);
      caught.push(['the lone glyph', found.some((f) => f.includes('the lone glyph')), found.slice(0, 3)]);
      await ctx.close();
    }
    {
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 1280, height: 800 } }, { story: plain[0], ready: '.ui-input-action' });
      await page.addStyleTag({ content: '.ui-input-action > .ui-input::placeholder { margin-inline-end: 0 !important; }' });
      const { roomy: found } = await page.evaluate(PLACE);
      caught.push(['the room', found.length > 0, found]);
      await ctx.close();
    }
    {
      // A field that keeps only its own inset puts the value under the text before it.
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, WALKS[2]);
      await page.addStyleTag({ content: '.ui-input-addon > .ui-input { padding-inline: 15px !important; }' });
      await page.evaluate(frames);
      const found = GAPPED(await page.evaluate(ADDON_GAPS));
      caught.push(['the text gap', found.length === 2, found]);
      await ctx.close();
    }
    {
      // The row's old 12rem minimum is 384px with a 32px default font, wider than the row.
      const { ctx, page } = await open(browser, server.port, vitals, { viewport: { width: 390, height: 844 } }, { story: 'react-fields--text-before-and-after', fontSize: 32, ready: '.ui-field' });
      const grids = await page.evaluate((old) => [...document.querySelectorAll('#storybook-root [style*="12rem"]')].map((el) => { el.style.gridTemplateColumns = old; return el; }).length, OLD_ROW);
      await page.evaluate(frames);
      const { over } = await page.evaluate(READ);
      caught.push(['the large text', grids > 0 && over > 0, { grids, over }]);
      await ctx.close();
    }
    assert.deepEqual(caught.filter(([, seen]) => !seen).map(([says, , found]) => `${says}: ${JSON.stringify(found)}`), [], 'a mutation passed or failed for another reason: this walk cannot see it');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
