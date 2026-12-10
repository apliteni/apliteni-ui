/* Rule: a choice is a row of tiles, a list of marks or a set of blocks (#979). One choice is a
 * radio group: the arrow keys move and choose, and a click or a tap chooses. Several choices are
 * checkboxes: each is a Tab stop, and Space, a click or a tap turns it on or off. A click on a
 * block's second line chooses the block. The pointer on a label in a list shows the Row fill behind
 * it, checked or not, on a device with hover only, and never on a disabled label or a block (#860).
 * Opening a tab with the new-item dot hides the dot and
 * keeps its room. Each key, click and tap keeps the focus in the story, keeps every option within
 * 1px of where it stood, keeps the cumulative layout shift under 0.1 and causes no sideways
 * scroll.
 *
 * Off unless CHOICES=1: Playwright and web-vitals are not dependencies of this package, CI does
 * not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js CHOICES=1 \
 *     node --test stories/choices.test.js
 *
 * Its cases are discovered. A case is one kind of choice: its role and its form, a tile, an
 * underline tab, a block or a mark in a list, and whether it carries the new-item dot. A tab
 * counts only with the dot. The gate opens every story whose source renders Segmented,
 * CheckList, Checkbox or Tabs at 1280×800 and records the kinds it shows. Each kind must be
 * clicked or focused by a step of a walk below, or the gate fails.
 *
 * It walks eight stories in a new context at each of ten window sizes and on six devices: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch. The pointer steps click with a mouse and
 * tap on a touch screen.
 *
 * Its limits: one engine, the light theme and the default accent. The discovery sees a kind that
 * a story draws at rest at 1280px. The paint of a chosen tile, block and mark is held by
 * src/styles/segmented.test.js and src/styles/check-partial.test.js, the 44px tap floor by
 * stories/tap-zone.test.js, and the ring by react/src/focus-ring.test.tsx. The layout shift is
 * web-vitals' onCLS, which does not count a shift within 500ms of an input.
 * why: docs/components/forms.md#segmented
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
const CONTROLS = '.ui-seg button, .ui-check input, .ui-tabs__tab:has(.ui-dot--new)';
const COMPONENTS = ['Segmented', 'CheckList', 'Checkbox', 'Tabs'];

// The story's state: the focused control by its name, each control's chosen state, the number
// of seen dots, each option's box, the layout shift so far, the page's sideways overflow and
// whether the label under the pointer shows the Row fill.
// A control is named by its aria-label, its label or its words. Evaluated in the page.
const READ = (controls) => {
  const story = document.querySelector('#storybook-root');
  const doc = document.scrollingElement;
  const active = document.activeElement;
  const name = (el) => el.getAttribute('aria-label') || el.closest('label')?.textContent.trim() || el.textContent.trim();
  const all = [...story.querySelectorAll(controls)];
  const boxes = [...story.querySelectorAll('.ui-seg button, .ui-check-list > *, .ui-tabs__tab')];
  return {
    focus: story.contains(active) && active !== story ? name(active) : null,
    chosen: Object.fromEntries(all.map((el) => [name(el), el.matches('input') ? el.checked : el.getAttribute('aria-checked') ?? el.getAttribute('aria-selected')])),
    seen: story.querySelectorAll('.ui-dot--new.is-seen').length,
    // Page coordinates: a click that scrolls a low option into view does not move it.
    boxes: boxes.map((el) => { const r = el.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height]; }),
    cls: window.__cls, over: doc.scrollWidth - doc.clientWidth,
    hover: (() => {
      const label = [...story.querySelectorAll('.ui-check:hover')].at(-1);
      if (!label) return null;
      const fill = getComputedStyle(label, '::after');
      return fill.content !== 'none' && fill.backgroundColor !== 'rgba(0, 0, 0, 0)' ? 'fill' : 'none';
    })(),
  };
};
// The kind of a choice control. Evaluated in the page.
const KIND = (el) => {
  const dot = el.querySelector('.ui-dot--new') ? ' with the new dot' : '';
  if (el.matches('.ui-tabs__tab')) return `a tab${dot}`;
  if (el.matches('.ui-seg button')) return `${el.getAttribute('role') || 'button'} ${el.closest('.ui-seg--underline') ? 'underline tab' : 'tile'}${dot}`;
  return `${el.type} ${el.closest('.ui-check-list--blocks') ? 'block' : 'in a list'}`;
};

/** The discovered kinds that no walk step reached. */
export const uncovered = (discovered, covered) => [...discovered.keys()].filter((kind) => !covered.has(kind))
  .map((kind) => `${kind}, drawn by ${discovered.get(kind).slice(0, 3).join(', ')}, has no walk`);

// The keys of a want that the state does not meet.
const MISSES = (state, want) => Object.entries(want).filter(([key, value]) => (typeof value === 'object'
  ? Object.entries(value).some(([field, v]) => state[key][field] !== v) : state[key] !== value)).map(([key]) => key);
const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
// A touch screen has no hover, so the Row fill shows only under a mouse.
const rowFill = (touch) => ({ hover: touch ? 'none' : 'fill' });
const press = (locator, touch) => (touch ? locator.tap({ timeout: 3000 }) : locator.click({ timeout: 3000 }));
/** A block's label covers the whole block with its ::after, so a hint is hit at its own place, not as an element. */
async function pressAt(page, locator, touch) {
  const box = await locator.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
}
const tile = (page, name) => page.locator('.ui-seg button', { hasText: name });
const focusChosen = (page) => page.locator('#storybook-root :is(.ui-seg button, .ui-tabs__tab)[tabindex="0"]').first().focus();

const WALKS = [
  { story: 'react-segmented--new-item', ready: '.ui-seg', actions: [
    ['key: ArrowRight from Deck', async (page) => { await focusChosen(page); await page.keyboard.press('ArrowRight'); },
      { focus: 'Text', chosen: { Deck: 'false', Text: 'true' } }],
    ['key: ArrowRight to the new option', (page) => page.keyboard.press('ArrowRight'),
      { focus: 'Reports, new', chosen: { Text: 'false', 'Reports, new': 'true' } }],
    ['pointer: Deck', (page, touch) => press(tile(page, 'Deck'), touch), { focus: 'Deck', chosen: { Deck: 'true', 'Reports, new': 'false' } }],
  ] },
  { story: 'react-segmented--multiple', ready: '.ui-seg', actions: [
    ['pointer: Spend', (page, touch) => press(tile(page, 'Spend'), touch), { focus: 'Spend', chosen: { Income: 'true', Spend: 'true' } }],
    ['key: Tab to the new option and Space', async (page) => { await page.keyboard.press('Tab'); await page.keyboard.press('Space'); },
      { focus: 'Reports, new', chosen: { Income: 'true', Spend: 'true', 'Reports, new': 'true' } }],
    ['pointer: Income off', (page, touch) => press(tile(page, 'Income'), touch), { focus: 'Income', chosen: { Income: 'false' } }],
  ] },
  { story: 'react-segmented--underline', ready: '.ui-seg', actions: [
    ['key: ArrowRight from Deck', async (page) => { await focusChosen(page); await page.keyboard.press('ArrowRight'); },
      { focus: 'Text', chosen: { Deck: 'false', Text: 'true' } }],
    ['pointer: Deck', (page, touch) => press(tile(page, 'Deck'), touch), { focus: 'Deck', chosen: { Deck: 'true' } }],
  ] },
  { story: 'react-fields--radio-blocks', ready: '.ui-check-list--blocks', actions: [
    ['pointer: the second line of Monthly', (page, touch) => pressAt(page, page.getByText('On the first working day of the month.'), touch),
      { chosen: { Weekly: false, Monthly: true } }],
    ['pointer: rest on Weekly, a block', (page) => page.getByText('Weekly', { exact: true }).hover(), { hover: 'none' }],
    ['key: ArrowUp from Monthly', async (page) => { await page.getByLabel('Monthly').focus(); await page.keyboard.press('ArrowUp'); },
      { focus: 'Weekly', chosen: { Weekly: true, Monthly: false } }],
  ] },
  { story: 'react-fields--checkbox-blocks', ready: '.ui-check-list--blocks', actions: [
    ['pointer: Weekly summary', (page, touch) => press(page.getByText('Weekly summary'), touch), { chosen: { 'Weekly summary': true } }],
    ['key: Space on Invoices', async (page) => { await page.getByLabel('Invoices').focus(); await page.keyboard.press('Space'); },
      { focus: 'Invoices', chosen: { Invoices: false, 'Weekly summary': true } }],
  ] },
  { story: 'react-fields--radio-list', ready: '.ui-check-list', actions: [
    ['key: ArrowDown from Weekly', async (page) => { await page.getByLabel('Weekly').focus(); await page.keyboard.press('ArrowDown'); },
      { focus: 'Monthly', chosen: { Weekly: false, Monthly: true } }],
    ['pointer: Weekly', (page, touch) => press(page.getByText('Weekly', { exact: true }), touch), { chosen: { Weekly: true } }],
    ['pointer: rest on Weekly, chosen', (page) => page.getByText('Weekly', { exact: true }).hover(), rowFill],
    ['pointer: rest on On request, disabled', (page) => page.getByText('On request').hover(), { hover: 'none' }],
  ] },
  { story: 'react-fields--checkbox-list', ready: '.ui-check-list', actions: [
    ['pointer: Product news', (page, touch) => press(page.getByText('Product news'), touch), { chosen: { 'Product news': true } }],
    ['key: Space on Invoices', async (page) => { await page.getByLabel('Invoices').focus(); await page.keyboard.press('Space'); },
      { focus: 'Invoices', chosen: { Invoices: false } }],
    ['pointer: rest on Weekly summary', (page) => page.getByText('Weekly summary').hover(), rowFill],
  ] },
  { story: 'react-tabs--new-item', ready: '.ui-tabs__tab', actions: [
    ['key: ArrowRight to the new tab', async (page) => { await focusChosen(page); await page.keyboard.press('ArrowRight'); },
      { focus: 'Rules', seen: 1 }],
    ['pointer: Overview', (page, touch) => press(page.getByRole('tab', { name: 'Overview' }), touch), { focus: 'Overview', seen: 0 }],
  ] },
];

async function open(browser, port, vitals, context, walk) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });
window.__kinds = new Set();
for (const type of ['click', 'focusin']) document.addEventListener(type, (e) => {
  const control = e.target.closest?.(${JSON.stringify(CONTROLS)}) ?? e.target.closest?.('.ui-check')?.querySelector('input');
  if (control) window.__kinds.add((${KIND})(control));
}, true);` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${walk.story}&viewMode=story&globals=theme:light`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, walk.story);
  await page.locator(walk.ready).first().waitFor();
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  return { ctx, page };
}

async function run(page, walk, label, touch) {
  const found = [];
  let ran = 0;
  const read = () => page.evaluate(([fn, controls]) => (0, eval)(`(${fn})`)(controls), [READ.toString(), CONTROLS]);
  let before = await read();
  for (const [name, act, wanted] of walk.actions) {
    const want = typeof wanted === 'function' ? wanted(touch) : wanted;
    const at = `${label} ${walk.story} ${name}`;
    try {
      await act(page, touch);
    } catch (error) {
      found.push(`${at}: the step did not run: ${error.message.split('\n')[0]}`);
      break;
    }
    // Wait for the state the step should reach, then two frames for the layout to settle.
    await page.waitForFunction(([fn, misses, controls, w]) => (0, eval)(`(${misses})`)((0, eval)(`(${fn})`)(controls), w).length === 0,
      [READ.toString(), MISSES.toString(), CONTROLS, want], { timeout: 3000 }).catch(() => {});
    await page.evaluate(frames);
    const after = await read();
    ran += 1;
    for (const key of MISSES(after, want)) {
      found.push(`${at}: the ${key === 'focus' ? 'focus left the story or' : key} is ${JSON.stringify(after[key])}, not ${JSON.stringify(want[key])}`);
    }
    // A pointer step on a mark in a list or a block must still leave the focus in the story.
    if (!('focus' in want) && after.focus === null) found.push(`${at}: the focus left the story`);
    const moved = after.boxes.length !== before.boxes.length ? Infinity
      : Math.max(0, ...after.boxes.flatMap((box, i) => box.map((v, j) => Math.abs(v - before.boxes[i][j]))));
    if (moved > 1) found.push(`${at}: an option moved ${Math.round(moved)}px`);
    if (!(after.cls < 0.1)) found.push(`${at}: the layout shift is ${after.cls}`);
    if (after.over > 0) found.push(`${at}: the page scrolls ${after.over}px sideways`);
    before = after;
  }
  const kinds = await page.evaluate(() => [...window.__kinds]);
  return { found, ran, kinds };
}

test('each choice works with keys, clicks and taps, and keeps the focus and the layout', {
  skip: process.env.CHOICES !== '1' && 'set CHOICES=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  assert.ok(pw, 'CHOICES=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const vitals = readFileSync(process.env.UI_WEB_VITALS, 'utf8');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const entries = Object.values(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries).filter((e) => e.type === 'story');
  const built = entries.map((e) => e.id);
  for (const walk of WALKS) assert.ok(built.includes(walk.story), `the Storybook build has no ${walk.story}`);

  // The discovery: each story whose source renders a choice component, opened once.
  const candidates = entries.filter((e) => {
    const source = readFileSync(path.join(root, e.importPath), 'utf8');
    return COMPONENTS.some((n) => new RegExp(`<${n}\\b`).test(source));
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
    const looker = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    for (const id of candidates) {
      await looker.goto(`http://127.0.0.1:${server.port}/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
      const done = await looker.waitForFunction((want) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
        && window.__STORYBOOK_PREVIEW__.currentRender.id === want, id, { timeout: 15000 }).then(() => true, () => false);
      if (!done) { findings.push(`discovery: ${id} did not finish its render`); continue; }
      const kinds = await looker.evaluate(([kind, controls]) => [...document.querySelectorAll(`#storybook-root :is(${controls})`)]
        .map((el) => (0, eval)(`(${kind})`)(el)), [KIND.toString(), CONTROLS]);
      for (const kind of new Set(kinds)) discovered.set(kind, [...(discovered.get(kind) ?? []), id]);
    }
    await looker.close();
    process.stdout.write(`discovery: ${candidates.length} stories opened, ${discovered.size} kinds: ${[...discovered.keys()].join('; ')}\n`);
    // Coverage: the kit draws at least radio and checkbox tiles, an underline tab, both blocks,
    // both marks in a list and a tab with the new dot.
    assert.ok(discovered.size >= 8, `only ${discovered.size} choice kinds were discovered`);
    const covered = new Set();
    const table = [];
    for (const [label, context] of subjects) {
      const touch = Boolean(context.hasTouch);
      const row = [];
      for (const walk of WALKS) {
        const { ctx, page } = await open(browser, server.port, vitals, context, walk);
        const width = await page.evaluate(() => innerWidth);
        const { found, ran, kinds } = await run(page, walk, label, touch);
        kinds.forEach((kind) => covered.add(kind));
        findings.push(...found);
        if (ran !== walk.actions.length) findings.push(`${label} ${walk.story}: ${ran} of ${walk.actions.length} steps ran`);
        row.push(`${walk.story} ${width}px ${ran} steps ${found.length ? 'fail' : 'pass'}`);
        await ctx.close();
      }
      table.push(`${label} ${touch ? 'touch' : 'mouse'}: ${row.join(', ')}`);
    }
    process.stdout.write(`${table.join('\n')}\n`);
    assert.equal(table.length, SIZES.length + DEVICES.length + DUO.length, 'a size or a device was not measured');
    assert.deepEqual(findings, []);
    assert.deepEqual(uncovered(discovered, covered), [], 'a discovered choice has no walk');
    // The coverage mutation: without the blocks walks' kinds, a block must be reported.
    const blocks = new Set([...covered].filter((kind) => kind.endsWith(' block')));
    assert.ok(blocks.size > 0, 'the block walks reached no block');
    assert.ok(uncovered(discovered, new Set([...covered].filter((kind) => !blocks.has(kind)))).length > 0,
      'a dropped walk left every discovered kind covered: the coverage check sees nothing');

    // The mutations: each check must see its own failure.
    const [tiles, , , radioBlocks, , , checkList, tabs] = WALKS;
    const caught = [];
    for (const [says, walk, setup] of [
      ['focus left', tiles, (page) => page.evaluate(() => document.addEventListener('keydown', () => setTimeout(() => document.activeElement.blur()), true))],
      ['sideways', tiles, (page) => page.addStyleTag({ content: '#storybook-root { min-width: 200vw; }' })],
      // The check slot given back: a chosen tile grows by its check, so the next tiles move.
      ['moved', tiles, (page) => page.addStyleTag({ content: '.ui-seg button[aria-checked="true"] { padding-left: 40px !important; }' })],
      // The dot's room given back: a seen dot takes no room, so the tabs after it move.
      ['moved', tabs, (page) => page.addStyleTag({ content: '.ui-dot--new.is-seen { display: none !important; }' })],
      ['the chosen', tiles, (page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
        if (e.key.startsWith('Arrow')) e.stopPropagation();
      }, true))],
      ['the chosen', radioBlocks, (page) => page.addStyleTag({ content: '.ui-check-list--blocks .ui-check > span::after { content: none !important; }' })],
      ['the hover', checkList, (page) => page.addStyleTag({ content: '.ui-check::after { content: none !important; }' })],
      ['the seen', tabs, (page) => page.evaluate(() => document.addEventListener('keydown', (e) => {
        if (e.key.startsWith('Arrow')) e.stopPropagation();
      }, true))],
      // The block drops with no input, as a late banner over it would push it.
      ['layout shift', radioBlocks, async (page) => {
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
      caught.push([`${says} (${walk.story})`, found.some((f) => f.includes(says)), found]);
      await ctx.close();
    }
    assert.deepEqual(caught.filter(([, seen]) => !seen).map(([says, , found]) => `${says}: ${JSON.stringify(found)}`), [], 'a mutation passed or failed for another reason: this walk cannot see it');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
