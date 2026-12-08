/* Rule: the photo upload stories hold at every size (#987). The whole avatar is the one button
 * at every width and with touch, and it shows no badge at rest (r103, rev_bdf461e71c1d/d1). A
 * key, a click or a tap on it opens the file picker. Keyboard focus and a mouse hover show the
 * Upload layer. A chosen file opens the crop dialog: the focus stays in the dialog, and Escape
 * closes it. A saved photo keeps its x, and a click or a tap reaches it. Each step moves a fixed
 * element by at most 1px, keeps the cumulative layout shift under 0.1 and causes no sideways
 * scroll.
 *
 * Off unless PHOTO_UPLOAD_MATRIX=1: Playwright and web-vitals are not dependencies of this
 * package, CI does not run it, and the result is reported by hand in the pull request.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=… UI_WEB_VITALS=…/web-vitals/dist/web-vitals.iife.js PHOTO_UPLOAD_MATRIX=1 \
 *     node --test stories/photo-upload-matrix.test.js
 *
 * Chromium opens each story at ten window sizes and on six devices, in light and dark: the
 * Galaxy Z Fold 7 and Flip 7 and their cover screens from Playwright's list, and a two-screen
 * phone of 466×678 and 890×626 at scale 3 with touch.
 *
 * Its limits: the default accent. Chromium touch is sent through the DevTools protocol, so it is
 * not a finger on glass. The picker is the browser's file chooser event, not a system dialog.
 * The source half is in react/src/PhotoUpload.test.tsx.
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
const EMPTY = 'react-photo-upload--empty';
const SAVED = 'react-photo-upload--saved';
const PHOTO = path.join(root, 'stories/assets/demo-person.png');

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(ok, 0))));

// The page's state: the layout shift so far, the sideways overflow, the fixed boxes by a key
// that each keeps for the page's life, the badges, the buttons of the photo control, the
// Upload layer, the open dialog and where the focus is.
const READ = () => {
  const doc = document.scrollingElement;
  window.__fixedKey ??= 0;
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    if (getComputedStyle(el).position !== 'fixed') continue;
    el.dataset.fixedKey ??= String(window.__fixedKey++);
    const b = el.getBoundingClientRect();
    fixed[el.dataset.fixedKey] = [b.left, b.top, b.right, b.bottom];
  }
  const layer = document.querySelector('.rx-photo-upload__layer');
  const dialog = document.querySelector('[role="dialog"]');
  return { cls: window.__cls, over: doc.scrollWidth - doc.clientWidth, fixed,
    badges: document.querySelectorAll('.rx-photo-upload__badge').length,
    buttons: [...document.querySelectorAll('.rx-photo-upload button')].map((b) => b.getAttribute('aria-label')),
    layer: Boolean(layer) && getComputedStyle(layer).display !== 'none' ? layer.textContent.trim() : null,
    dialog: Boolean(dialog), inDialog: Boolean(dialog?.contains(document.activeElement)) };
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
  return { ctx, page };
}

/** Every case that the gate must measure for one subject. It is built apart from the walk. */
const census = (label) => THEMES.flatMap((theme) => [`${label} ${theme} empty`, `${label} ${theme} saved`]);

/** Reads the page checks after a step, against the state before it. */
async function check(page, at, before, found) {
  await page.evaluate(frames);
  const s = await page.evaluate(READ);
  if (s.over > 0) found.push(`${at}: the page scrolls ${s.over}px sideways`);
  if (s.cls >= 0.1) found.push(`${at}: layout shift ${s.cls.toFixed(3)}`);
  if (s.badges) found.push(`${at}: ${s.badges} badge shows on the avatar`);
  if (s.dialog && !s.inDialog) found.push(`${at}: the focus left the open dialog`);
  for (const [key, box] of Object.entries(s.fixed)) {
    const was = before.fixed[key];
    if (was && box.some((v, i) => Math.abs(v - was[i]) > 1)) found.push(`${at}: a fixed element moved`);
  }
  return s;
}

/** Presses the avatar by key, click or tap, and says if the file picker opened. */
async function pick(page, how) {
  const control = page.getByRole('button', { name: 'Upload photo' });
  const chooser = page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null);
  if (how === 'key') { await page.keyboard.press('Shift'); await control.focus(); await page.keyboard.press('Enter'); }
  else if (how === 'tap') await control.tap({ timeout: 5000 });
  else await control.click({ timeout: 5000 });
  return chooser;
}

// The empty avatar: one button and no badge. Keyboard focus shows Upload, and Enter opens the
// picker. A chosen file opens the crop dialog, which keeps the focus until Escape closes it.
// Then a click or a tap opens the picker again, and a mouse hover shows Upload.
async function walkEmpty(page, label, touch, found, seen) {
  const at = `${label} empty`;
  let before = await check(page, `${at} rest`, await page.evaluate(READ), found);
  if (before.buttons.join() !== 'Upload photo') found.push(`${at} rest: the buttons are "${before.buttons.join(', ')}", only "Upload photo" expected`);
  if (before.layer) found.push(`${at} rest: the Upload layer shows at rest`);
  const chooser = await pick(page, 'key');
  before = await check(page, `${at} key`, before, found);
  if (!chooser) found.push(`${at} key: Enter did not open the file picker`);
  if (before.layer !== 'Upload') found.push(`${at} key: keyboard focus shows "${before.layer}", not the Upload layer`);
  if (chooser) {
    await chooser.setFiles(PHOTO);
    await page.waitForSelector('[role="dialog"]', { timeout: 5000 }).catch(() => found.push(`${at} file: the crop dialog did not open`));
    before = await check(page, `${at} file`, before, found);
    await page.keyboard.press('Tab');
    before = await check(page, `${at} Tab`, before, found);
    await page.keyboard.press('Escape');
    const closed = await page.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 5000 }).then(() => true, () => false);
    // An open dialog makes the page inert, so the walk stops at this finding.
    if (!closed) { found.push(`${at} Escape: the crop dialog did not close`); return; }
    before = await check(page, `${at} Escape`, before, found);
  }
  const how = touch ? 'tap' : 'click';
  if (!await pick(page, how)) found.push(`${at} ${how}: the ${how} did not open the file picker`);
  before = await check(page, `${at} ${how}`, before, found);
  if (!touch) {
    await page.getByRole('button', { name: 'Upload photo' }).hover();
    before = await check(page, `${at} hover`, before, found);
    if (before.layer !== 'Upload') found.push(`${at} hover: a hover shows "${before.layer}", not the Upload layer`);
  }
  seen.add(at);
}

// The saved photo keeps its x, and a click or a tap reaches it. The story holds the state
// "saved", so the x sends null and the photo stays.
async function walkSaved(page, label, touch, found, seen) {
  const at = `${label} saved`;
  let before = await check(page, `${at} rest`, await page.evaluate(READ), found);
  if (before.buttons.join() !== 'Change photo,Clear photo') found.push(`${at} rest: the buttons are "${before.buttons.join(', ')}"`);
  const clear = page.getByRole('button', { name: 'Clear photo' });
  if (touch) await clear.tap({ timeout: 5000 }); else await clear.click({ timeout: 5000 });
  await check(page, `${at} clear`, before, found);
  seen.add(at);
}

function setup(pw) {
  assert.ok(pw, 'PHOTO_UPLOAD_MATRIX=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
  assert.ok(process.env.UI_WEB_VITALS && existsSync(process.env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  const build = path.join(root, 'storybook-static');
  assert.ok(existsSync(path.join(build, 'index.json')), `no Storybook build at ${build} — run: npm run build-storybook`);
  const ids = Object.keys(JSON.parse(readFileSync(path.join(build, 'index.json'), 'utf8')).entries);
  for (const id of [EMPTY, SAVED]) assert.ok(ids.includes(id), `the Storybook build has no ${id}`);
  return { build, vitals: readFileSync(process.env.UI_WEB_VITALS, 'utf8') };
}

test('the photo upload stories keep one avatar button and hold through each key, click and tap', {
  skip: process.env.PHOTO_UPLOAD_MATRIX !== '1' && 'set PHOTO_UPLOAD_MATRIX=1',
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
        await run(context, EMPTY, theme, (page) => walkEmpty(page, at, touch, mine, seen));
        await run(context, SAVED, theme, (page) => walkSaved(page, at, touch, mine, seen));
      }
      findings.push(...mine);
      table.push(`| ${label} | ${context.viewport.width}×${context.viewport.height} | ${touch ? 'touch' : 'mouse'} | ${mine.length ? 'fail' : 'pass'} |`);
    }
    process.stdout.write(`| Size or device | Viewport | Input | Result |\n| --- | --- | --- | --- |\n${table.join('\n')}\n`);
    assert.equal(expected.length, subjects.length * THEMES.length * 2, 'the census lost a subject');
    assert.deepEqual(expected.filter((c) => !seen.has(c)), [], 'a case of the census was not measured');
    assert.deepEqual(findings, []);

    // The mutations: each check must see its own failure.
    const caught = [];
    const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
    const desk = { viewport: { width: 1280, height: 800 } };
    const mutate = (context, story, setupPage, says, walk) => run(context, story, 'light', async (page) => {
      await setupPage(page);
      const found = [];
      await walk(page, found);
      caught.push([says, found.some((f) => f.includes(says))]);
    });
    const empty = (touch) => (page, found) => walkEmpty(page, 'mutated', touch, found, new Set());
    // The badge that r103 removed, put back on the empty avatar with touch.
    await mutate(phone, EMPTY, (page) => page.evaluate(() => {
      const badge = document.createElement('span');
      badge.className = 'rx-photo-upload__badge';
      document.querySelector('.rx-photo-upload__control').append(badge);
    }), 'badge shows', empty(true));
    await mutate(desk, EMPTY, (page) => page.addStyleTag({ content: '.rx-photo-upload__layer { display: none !important; }' }),
      'not the Upload layer', empty(false));
    await mutate(phone, EMPTY, (page) => page.evaluate(() => document.addEventListener('click', (e) => {
      if (e.target.closest('.rx-photo-upload__control')) e.stopPropagation();
    }, true)), 'did not open the file picker', empty(true));
    await mutate(desk, EMPTY, (page) => page.evaluate(() => window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') e.stopPropagation();
    }, true)), 'did not close', empty(false));
    // A blur after the trap's keydown, so the trap does not put the focus back.
    await mutate(desk, EMPTY, (page) => page.evaluate(() => document.addEventListener('keyup', (e) => {
      if (e.key === 'Tab' && document.querySelector('[role="dialog"]')) document.activeElement.blur();
    }, true)), 'left the open dialog', empty(false));
    // The crop dialog's fixed layer, moved by 20px when the focus moves in it.
    await mutate(desk, EMPTY, (page) => page.evaluate(() => document.addEventListener('keyup', (e) => {
      if (e.key !== 'Tab') return;
      for (const el of document.querySelectorAll('body *')) if (getComputedStyle(el).position === 'fixed') el.style.translate = '0 20px';
    }, true)), 'a fixed element moved', empty(false));
    await mutate(desk, EMPTY, (page) => page.evaluate(() => document.addEventListener('keydown', () => {
      document.querySelector('#storybook-root').style.minWidth = '200vw';
    }, true)), 'sideways', empty(false));
    // The story is centred and small, so the walk moves it far on a phone to pass 0.1.
    // Chromium counts no shift in a fresh context's first moments after the load, so the move
    // waits 600ms. Without it only the first context of a browser scored; later ones scored 0.
    await mutate(phone, EMPTY, async (page) => {
      await page.waitForTimeout(600);
      await page.evaluate(() => { Object.assign(document.querySelector('#storybook-root').style, { position: 'relative', top: '450px', minWidth: '380px' }); });
      await page.waitForFunction(() => window.__cls >= 0.1);
    }, 'layout shift', empty(true));
    assert.deepEqual(caught.filter(([, ok]) => !ok).map(([says]) => says), [], 'a check did not see its own failure');
  } finally {
    await browser.close();
    server.proc.kill();
  }
});
