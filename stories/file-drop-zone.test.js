/* Walk the file drop zone on each review size and device: paste, a refused drop, a remove, an Undo
 * over the limit at the open zone's height, a replace whose row keeps the focus when its upload ends,
 * Remove all with its question, and a scroll. After each step: the focus
 * stays where the step leaves it, Escape closes the question, a fixed element that already shows moves
 * 1px or less, the layout shift stays under 0.1, and the page never scrolls sideways. A fixed box that
 * gains or loses a child, such as the toast stack, grows by design and is left out of the move check.
 *
 * Limits: Chromium only, in the light theme with the default accent. A synthetic drop and paste stand
 * in for the operating system's, so the walk proves what the part does with the files, not the
 * system's drag image. `onCLS` leaves out a shift within 500ms after an input, so the layout-shift
 * check covers what a drop or a timer moves. The check leaves out the wait for the replaced upload to
 * end: each upload row loses its 6px track there and goes from 78px to 68px, so the rows under it move
 * up. After that end, the walk adds each shift that follows no input, from the upload end on. CI skips
 * the walk because Playwright is not a dependency.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.FILE_DROP_ZONE;
const STORY = 'react-file-drop--zone-live';

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['tablet landscape', { viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['laptop', { viewport: { width: 1280, height: 800 } }],
  ['large screen', { viewport: { width: 1920, height: 1080 } }],
  ['small phone', { viewport: { width: 360, height: 800 }, ...touch }],
  ['iPhone Duo outer screen', { viewport: { width: 466, height: 678 }, ...touch }],
  ['iPhone Duo inner screen', { viewport: { width: 890, height: 626 }, ...touch }],
  ['foldable inner screen', { viewport: { width: 984, height: 1016 }, ...touch }],
  ['laptop 1536', { viewport: { width: 1536, height: 864 } }],
  ['big screen', { viewport: { width: 2560, height: 1440 } }],
];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

function readPage() {
  const fixed = window.__fixed ?? new Map();
  const moved = [...fixed].filter(([el, [x, y, children]]) => {
    if (!el.isConnected || el.childElementCount !== children) return false;
    const r = el.getBoundingClientRect();
    return Math.abs(r.left - x) > 1 || Math.abs(r.top - y) > 1;
  }).map(([el, [x, y]]) => `${el.className} ${x},${y} -> ${el.getBoundingClientRect().left},${el.getBoundingClientRect().top}`);
  const focus = document.activeElement;
  return {
    moved,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    focus: focus?.getAttribute('aria-label') || focus?.textContent?.trim() || focus?.tagName,
    rows: [...document.querySelectorAll('.ui-file__rows .ui-drop__name')].map((el) => el.textContent.trim()),
    errors: [...document.querySelectorAll('.ui-field__error')].map((el) => el.textContent.trim()),
    dialog: Boolean(document.querySelector('[role="alertdialog"]')),
    said: document.querySelector('.ui-drop--zone > [role="status"]')?.textContent ?? '',
  };
}

function holdFixed() {
  window.__fixed = new Map([...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => [el, el.getBoundingClientRect()])
    .filter(([, r]) => r.width > 0 && r.height > 0)
    .map(([el, r]) => [el, [r.left, r.top, el.childElementCount]]));
}

const step = async (page, name, act) => {
  await page.evaluate(holdFixed);
  await act();
  const got = await page.evaluate(readPage);
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(got.cls < 0.1, `${name}: layout shift ${got.cls}`);
  assert.deepEqual(got.moved, [], `${name}: a fixed element moved`);
  return got;
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-drop--zone .ui-file__rows').waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { if (!window.__clsCut) window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

async function tabTo(page, locator) {
  for (let i = 0; i < 40 && !(await locator.evaluate((el) => el === document.activeElement)); i += 1) {
    await page.keyboard.press('Tab');
  }
  assert.ok(await locator.evaluate((el) => el === document.activeElement), 'Tab never reached the control');
}

const settled = (page, holds, arg) => page.waitForFunction(holds, arg, { timeout: 2000 }).catch(() => {});

const press = (how, locator) => (how === 'tap' ? locator.tap() : locator.click());

const zoneHeight = (page) => page.locator('.ui-file__zone').evaluate((el) => el.getBoundingClientRect().height);

async function walk(page, name, how) {
  const choose = page.getByLabel('Choose files');
  const openHeight = await zoneHeight(page);
  await step(page, `${name}, paste`, async () => {
    await tabTo(page, choose);
    await choose.evaluate((input) => {
      const files = new DataTransfer();
      files.items.add(new File(['demo'], 'image.png', { type: 'image/png' }));
      input.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: files }));
    });
    await page.getByText('pasted-image-1.png').waitFor();
    assert.ok(await choose.evaluate((el) => el === document.activeElement), `${name}: paste moved the focus`);
  });

  await step(page, `${name}, refused drop`, async () => {
    await page.locator('.ui-drop--zone .ui-file').evaluate((zone) => {
      const files = new DataTransfer();
      files.items.add(new File(['demo'], 'receipts-november.zip', { type: 'application/zip' }));
      zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: files }));
    });
    await page.getByRole('alert').waitFor();
    const got = await page.evaluate(readPage);
    assert.deepEqual(got.errors, ['receipts-november.zip is not an accepted type.'], `${name}: the error line`);
    assert.ok(!got.rows.includes('receipts-november.zip'), `${name}: a refused file got a row`);
  });

  await step(page, `${name}, remove`, async () => {
    const first = page.locator('.ui-file__rows > li').first();
    const next = await page.locator('.ui-file__rows > li').nth(1).locator('.ui-drop__name').textContent();
    await press(how, first.getByRole('button', { name: 'Remove' }));
    await page.getByText(/ removed$/).waitFor();
    await settled(page, (name) => document.activeElement?.closest('li')?.textContent.includes(name), next.trim());
    const focused = await page.evaluate(() => document.activeElement.closest('li')?.textContent ?? '');
    assert.ok(focused.includes(next.trim()), `${name}: the focus did not move to the next row`);
  });

  await step(page, `${name}, Undo over the limit`, async () => {
    const gone = (await page.getByText(/ removed$/).textContent()).replace(/ removed$/, '');
    await page.locator('.ui-drop--zone .ui-file').evaluate((zone) => {
      const files = new DataTransfer();
      for (let i = 1; i <= 7; i += 1) files.items.add(new File(['demo'], `receipt-${i}.pdf`, { type: 'application/pdf' }));
      zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: files }));
    });
    await page.getByText('Limit reached').waitFor();
    assert.equal(await zoneHeight(page), openHeight, `${name}: the zone changed its height at the limit`);
    await press(how, page.getByRole('button', { name: 'Undo' }));
    await page.getByText(`${gone} was not added, because the limit is 10 files.`).waitFor();
    const got = await page.evaluate(readPage);
    assert.equal(got.rows.length, 10, `${name}: Undo went over the limit`);
    assert.ok(!got.rows.includes(gone), `${name}: Undo put the file back over the limit`);
  });

  await step(page, `${name}, replace`, async () => {
    const row = page.locator('.ui-file__rows > li', { hasText: 'hotel-invoice-lisbon.pdf' });
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), press(how, row.getByRole('button', { name: 'Replace' }))]);
    await chooser.setFiles({ name: 'hotel-invoice-corrected.pdf', mimeType: 'application/pdf', buffer: Buffer.from('demo') });
    await page.getByText('hotel-invoice-corrected.pdf', { exact: true }).waitFor();
    const got = await page.evaluate(readPage);
    assert.equal(got.said, 'hotel-invoice-corrected.pdf replaces hotel-invoice-lisbon.pdf.', `${name}: the status line`);
    assert.ok(!got.rows.includes('hotel-invoice-lisbon.pdf'), `${name}: the old row stayed`);
  });

  const fresh = page.locator('.ui-file__rows > li', { hasText: 'hotel-invoice-corrected.pdf' });
  await fresh.getByRole('button', { name: 'Replace' }).waitFor({ timeout: 5000 });
  assert.ok(await fresh.getByRole('button').first().evaluate((el) => el === document.activeElement),
    `${name}: the focus left the row when its upload ended`);
  await page.evaluate(() => {
    window.__clsCut = true;
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const shift of list.getEntries()) if (!shift.hadRecentInput) window.__cls += shift.value;
    }).observe({ type: 'layout-shift' });
  });

  await step(page, `${name}, Remove all and Escape`, async () => {
    const all = page.getByRole('button', { name: 'Remove all' });
    await tabTo(page, all);
    await page.keyboard.press('Enter');
    await page.getByRole('alertdialog').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Keep files', `${name}: the question does not focus Keep files`);
    await page.keyboard.press('Escape');
    await page.getByRole('alertdialog').waitFor({ state: 'detached' });
    assert.ok(await all.evaluate((el) => el === document.activeElement), `${name}: Escape did not return the focus to Remove all`);
  });

  await step(page, `${name}, Remove all`, async () => {
    await press(how, page.getByRole('button', { name: 'Remove all' }));
    await press(how, page.getByRole('alertdialog').getByRole('button', { name: 'Remove all' }));
    await page.locator('.ui-file__rows').waitFor({ state: 'detached' });
    await settled(page, () => document.activeElement?.getAttribute('aria-label') === 'Choose files');
    assert.ok(await choose.evaluate((el) => el === document.activeElement), `${name}: the focus is not on Choose files`);
  });

  await step(page, `${name}, scroll`, async () => {
    await page.mouse.wheel(0, 200);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  });
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the file drop zone takes a paste, refuses a drop and removes by key and by pointer on each device',
  { skip: !mode && 'set FILE_DROP_ZONE=1, or FILE_DROP_ZONE=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS),
      'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser = null;
    let walked = 0;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      for (const [device, options] of matrix(pw)) {
        assert.ok(options, `${device}: Playwright has no such device`);
        const { ctx, page } = await open(browser, { ...options, reducedMotion: 'no-preference' }, port);
        try {
          await walk(page, device, options.hasTouch ? 'tap' : 'click');
          walked += 1;
        } finally {
          await ctx.close();
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.equal(walked, matrix(pw).length, 'a device was not walked');
  });
