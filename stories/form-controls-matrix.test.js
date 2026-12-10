/* Rule: the controls of a form hold at every size (#987). A Modal, a Drawer and the command
 * palette keep the focus inside while Tab and Shift+Tab walk them, and Escape closes each and
 * gives the focus back to its opener. A field dropdown opens by key or by tap, an arrow key
 * moves inside its list, and Escape closes it on its trigger. In a form the field, the
 * dropdown trigger, the date trigger and a default button are one height, 50px. Each step
 * moves a fixed element by at most 1px, keeps the cumulative layout shift under 0.1 and
 * causes no sideways scroll.
 *
 * Off unless FORM_MATRIX=1: Playwright and web-vitals are not dependencies of this package,
 * CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js FORM_MATRIX=1 \
 *     node --test stories/form-controls-matrix.test.js
 *
 * Chromium opens each story at ten window sizes and on six devices, in light and dark: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch.
 *
 * Its limits: the default accent. Chromium touch is sent through the DevTools protocol, so it is
 * not a finger on glass, and no screen keyboard opens. The layout shift is web-vitals' onCLS,
 * which does not count a shift within 500ms of an input. The source half of the one height is
 * src/styles/form-control-size.test.js.
 * why: docs/components/forms.md#one-control-size-in-a-form
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env } from 'node:process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080], [360, 800], [466, 678], [984, 1016], [1536, 864], [2560, 1440]];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const DUO = [[466, 678], [890, 626]];
const THEMES = ['light', 'dark'];
const FORM = 50;
// The dialog stories: each opens on load, and its opener puts it back.
const DIALOGS = [
  { story: 'react-modal--playground', panel: '.rx-modal', opener: 'Open', form: ['.ui-input', '.rx-modal__foot .ui-btn--primary'] },
  { story: 'react-drawer--long-form', panel: '.ui-drawer__panel', opener: 'Open', form: ['.ui-input', '.ui-drawer__footer .ui-btn--primary', '.ui-drawer__footer .ui-btn--ghost'] },
  { story: 'react-command-palette--playground', panel: '.ui-cmdk__panel', opener: 'Search or run a command', form: [] },
];
const ROW = 'react-fields--form-row';
const ROW_FORM = ['.ui-field > .ui-input', '.ui-field > .ui-dropdown:not(.ui-datepicker) > .ui-dropdown__trigger', '.ui-field > .ui-datepicker > .ui-dropdown__trigger'];

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

// The page's state: the layout shift so far, the sideways overflow and the fixed boxes.
const READ = () => {
  const doc = document.scrollingElement;
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; });
  return { cls: window.__cls, over: doc.scrollWidth - doc.clientWidth, fixed };
};

async function open(browser, port, vitals, context, story, theme) {
  const ctx = await browser.newContext({ ...context, timezoneId: 'UTC', reducedMotion: 'reduce' });
  await ctx.addInitScript({ content: `${vitals}\nwindow.__cls = 0; webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true });` });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`);
  await page.waitForFunction((id) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
    && window.__STORYBOOK_PREVIEW__.currentRender.id === id, story);
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  await page.evaluate(frames);
  // The walk starts after the session window of the page load has closed (1s with no shift).
  await page.waitForTimeout(1100);
  return { ctx, page };
}

/** Reads the page checks after a step. A step that keeps the same fixed parts compares them. */
async function check(page, at, before, found) {
  await page.evaluate(frames);
  const s = await page.evaluate(READ);
  if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
  if (s.cls >= 0.1) found.push(`${at}: layout shift ${s.cls.toFixed(3)}`);
  const moved = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 1);
  if (before && s.fixed.length === before.fixed.length && s.fixed.some((box, i) => moved(box, before.fixed[i]))) {
    found.push(`${at}: a fixed element moved`);
  }
  return s;
}

/** The heights of the form controls that differ from the form height. */
const heights = (page, selectors, at, found) => page.evaluate(({ selectors, want }) => selectors.flatMap((sel) => {
  const el = document.querySelector(sel);
  const h = el ? Math.round(el.getBoundingClientRect().height * 100) / 100 : null;
  return h !== null && Math.abs(h - want) <= 0.5 ? [] : [`${sel} is ${h}px, ${want}px expected`];
}), { selectors, want: FORM }).then((bad) => found.push(...bad.map((b) => `${at}: ${b}`)));

const press = async (page, touch, locator) => {
  if (touch) await locator.tap({ timeout: 5000 }); else { await locator.focus(); await page.keyboard.press('Enter'); }
};

/** Census of every case the gate must measure for one subject, built apart from the walk. */
const census = (label) => THEMES.flatMap((theme) => [...DIALOGS.map((d) => `${label} ${theme} ${d.story}`), `${label} ${theme} ${ROW}`]);

// Escape closes the dialog that opened on load, the opener opens it again, Tab and Shift+Tab
// stay inside it, and Escape gives the focus back to the opener.
async function walkDialog(page, label, touch, d, found, seen) {
  const at = `${label} ${d.story}`;
  const inside = () => page.evaluate((sel) => Boolean(document.activeElement?.closest(sel)), d.panel);
  await page.keyboard.press('Escape');
  await page.waitForSelector(d.panel, { state: 'detached', timeout: 5000 }).catch(() => found.push(`${at}: Escape did not close the dialog`));
  let before = await check(page, `${at} close`, null, found);
  const opener = page.getByRole('button', { name: d.opener, exact: true });
  await press(page, touch, opener);
  await page.waitForSelector(d.panel, { timeout: 5000 });
  await page.waitForFunction((sel) => document.activeElement?.closest(sel), d.panel, { timeout: 5000 }).catch(() => {});
  before = await check(page, `${at} open`, null, found);
  if (!(await inside())) found.push(`${at} open: the focus is not in the dialog`);
  await heights(page, d.form, `${at} open`, found);
  const stops = await page.evaluate((sel) => document.querySelector(sel).querySelectorAll('a[href], button:not(:disabled), input, textarea, select, [tabindex="0"]').length, d.panel);
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i <= Math.min(stops, 24); i++) {
      await page.keyboard.press(key);
      if (!(await inside())) { found.push(`${at} ${key} ${i + 1}: the focus left the dialog`); break; }
    }
    before = await check(page, `${at} ${key}`, before, found);
  }
  await page.keyboard.press('Escape');
  await page.waitForSelector(d.panel, { state: 'detached', timeout: 5000 }).catch(() => found.push(`${at}: the second Escape did not close the dialog`));
  await check(page, `${at} Escape`, null, found);
  const back = await page.evaluate((name) => document.activeElement?.textContent.trim() === name, d.opener);
  if (!back) found.push(`${at} Escape: the focus did not go back to "${d.opener}"`);
  seen.add(at);
}

// A field dropdown in a form row: one height for each control, open by key or tap, an arrow
// key inside the list, and Escape back on the trigger.
async function walkRow(page, label, touch, found, seen) {
  const at = `${label} ${ROW}`;
  let before = await check(page, `${at} load`, null, found);
  await heights(page, ROW_FORM, at, found);
  const trigger = page.locator(ROW_FORM[1]).first();
  await press(page, touch, trigger);
  await page.waitForSelector('.ui-dropdown.open [role="option"]', { timeout: 5000 }).catch(() => found.push(`${at}: the dropdown did not open`));
  before = await check(page, `${at} open`, before, found);
  if (!touch) {
    await page.keyboard.press('ArrowDown');
    const inList = await page.evaluate(() => Boolean(document.activeElement?.closest('.ui-dropdown.open')));
    if (!inList) found.push(`${at} ArrowDown: the focus left the dropdown`);
    before = await check(page, `${at} ArrowDown`, before, found);
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('.ui-dropdown.open'), null, { timeout: 5000 }).catch(() => found.push(`${at}: Escape did not close the dropdown`));
  await check(page, `${at} Escape`, before, found);
  const back = await page.evaluate((sel) => document.activeElement === document.querySelector(sel), ROW_FORM[1]);
  if (!back) found.push(`${at} Escape: the focus is not on the trigger`);
  seen.add(at);
}

function setup(pw) {
  assert.ok(pw, 'FORM_MATRIX=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const id of [...DIALOGS.map((d) => d.story), ROW]) assert.ok(ids.includes(id), `the Storybook build has no ${id}`);
  return { build, vitals: readFileSync(env.UI_WEB_VITALS, 'utf8') };
}

test('the form controls keep the focus, close on Escape and stand one height at every size', {
  skip: env.FORM_MATRIX !== '1' && 'set FORM_MATRIX=1',
}, async () => {
  const { serve, playwright } = await import('./lib/dropdown-contain.js');
  const pw = await playwright();
  const { build, vitals } = setup(pw);
  const subjects = [
    ...SIZES.map(([width, height]) => [`${width}×${height}`, { viewport: { width, height } }]),
    ...DEVICES.map((name) => { assert.ok(pw.devices[name], `Playwright has no device "${name}"`); return [name, pw.devices[name]]; }),
    ...DUO.map(([width, height]) => [`two-screen ${width}×${height}`, { viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }]),
  ];
  const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
  const server = await serve(build, path.join(build, 'iframe.html'));
  const run = async (context, story, theme, walk) => {
    const { ctx, page } = await open(browser, server.port, vitals, context, story, theme);
    try { await walk(page); } finally { await ctx.close(); }
  };
  try {
    const findings = [];
    const table = [];
    const seen = new Set();
    const expected = [];
    for (const [label, context] of subjects) {
      const touch = Boolean(context.hasTouch);
      const mine = [];
      expected.push(...census(label));
      for (const theme of THEMES) {
        const at = `${label} ${theme}`;
        for (const d of DIALOGS) await run(context, d.story, theme, (page) => walkDialog(page, at, touch, d, mine, seen));
        await run(context, ROW, theme, (page) => walkRow(page, at, touch, mine, seen));
      }
      findings.push(...mine);
      table.push(`| ${label} | ${context.viewport.width}×${context.viewport.height} | ${touch ? 'touch' : 'mouse'} | ${mine.length ? 'fail' : 'pass'} |`);
    }
    process.stdout.write(`| Size or device | Viewport | Input | Result |\n| --- | --- | --- | --- |\n${table.join('\n')}\n`);
    assert.equal(expected.length, subjects.length * THEMES.length * (DIALOGS.length + 1), 'the census lost a subject');
    assert.deepEqual(expected.filter((c) => !seen.has(c)), [], 'a case of the census was not measured');
    assert.deepEqual(findings, []);

    // The mutations: each check must see its own failure.
    const caught = [];
    const desk = { viewport: { width: 1280, height: 800 } };
    const mutate = (story, setupPage, says, walk) => run(desk, story, 'light', async (page) => {
      await setupPage(page);
      const found = [];
      await walk(page, found);
      caught.push([says, found.some((f) => f.includes(says))]);
    });
    const [modal] = DIALOGS;
    const dialog = (page, found) => walkDialog(page, 'mutated', false, modal, found, new Set());
    // A Tab that leaves the panel, as a dialog with no trap lets it.
    await mutate(modal.story, (page) => page.evaluate(() => window.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && document.querySelector('.rx-modal')) { e.stopImmediatePropagation(); e.preventDefault(); document.activeElement.blur(); }
    }, true)), 'the focus left the dialog', dialog);
    await mutate(modal.story, (page) => page.evaluate(() => window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') e.stopImmediatePropagation();
    }, true)), 'did not close', dialog);
    // The form button at the default size, as before the form rule.
    await mutate(modal.story, (page) => page.addStyleTag({ content: '.rx-modal__foot .ui-btn { min-height: 0 !important; --btn-pad-y: 9px !important; --btn-line: 16px !important; }' }),
      'expected', dialog);
    await mutate(modal.story, (page) => page.evaluate(() => window.addEventListener('keydown', () => {
      document.querySelector('#storybook-root').style.minWidth = '200vw';
    }, true)), 'sideways', dialog);
    await mutate(modal.story, (page) => page.evaluate(() => window.addEventListener('keydown', (e) => {
      const scrim = document.querySelector('.rx-scrim');
      if (e.key === 'Tab' && scrim) scrim.style.translate = `${(parseFloat(scrim.style.translate) || 0) + 4}px`;
    }, true)), 'a fixed element moved', dialog);
    await mutate(ROW, async (page) => {
      await page.evaluate(() => { document.querySelector('#storybook-root').style.marginTop = '400px'; });
      await page.waitForFunction(() => window.__cls >= 0.1);
    }, 'layout shift', (page, found) => walkRow(page, 'mutated', false, found, new Set()));
    await mutate(ROW, (page) => page.evaluate(() => window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowDown') document.activeElement.blur();
    })), 'the focus left the dropdown', (page, found) => walkRow(page, 'mutated', false, found, new Set()));
    assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
