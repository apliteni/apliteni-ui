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
 * It opens three stories in a new context at each of ten window sizes and on six devices: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch. The pointer steps click with a mouse and
 * tap on a touch screen.
 *
 * Its limits: one engine, the light theme and the default accent. The copy walk grants the
 * clipboard permission, so it reads the Copied path; react/src/Field.test.tsx holds Copy failed.
 * The layout shift is web-vitals' onCLS, which does not count a shift within 500ms of an input.
 * stories/tap-zone.test.js measures the 44px tap floor, and react/src/focus-ring.test.tsx the
 * ring. why: docs/components.md#fields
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
// The keys of a want that the state does not meet.
const MISSES = (state, want) => Object.entries(want).filter(([key, value]) => (typeof value === 'object'
  ? Object.entries(value).some(([field, v]) => state[key][field] !== v) : state[key] !== value)).map(([key]) => key);
const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));
const press = (locator, touch) => (touch ? locator.tap({ timeout: 3000 }) : locator.click({ timeout: 3000 }));
const button = (page, name) => page.getByRole('button', { name, exact: true });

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
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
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
  return { found, ran };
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
      const row = [];
      for (const walk of WALKS) {
        const { ctx, page } = await open(browser, server.port, vitals, context, walk);
        const width = await page.evaluate(() => innerWidth);
        const { found, ran } = await run(page, walk, label, touch);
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
    assert.deepEqual(caught.filter(([, seen]) => !seen).map(([says, , found]) => `${says}: ${JSON.stringify(found)}`), [], 'a mutation passed or failed for another reason: this walk cannot see it');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
