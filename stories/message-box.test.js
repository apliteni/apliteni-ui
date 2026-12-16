import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.MESSAGE_BOX;
const STORY = 'react-fields--message-box';

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['laptop', { viewport: { width: 1280, height: 800 } }],
  ['large screen', { viewport: { width: 1920, height: 1080 } }],
  ['small phone', { viewport: { width: 360, height: 800 }, ...touch }],
  ['iPhone Duo outer screen', { viewport: { width: 466, height: 678 }, ...touch }],
  ['iPhone Duo inner screen', { viewport: { width: 890, height: 626 }, ...touch }],
  ['foldable inner screen', { viewport: { width: 984, height: 1016 }, ...touch }],
  ['laptop 1536', { viewport: { width: 1536, height: 864 } }],
  ['big screen', { viewport: { width: 2560, height: 1440 } }],
];
const DEVICES = ['iPad Pro 11', 'iPad Pro 11 landscape', 'Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  const box = document.querySelector('textarea');
  const card = box.closest('.ui-card');
  const style = getComputedStyle(card);
  const column = card.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  return {
    name: box.getAttribute('aria-label'),
    labels: document.querySelectorAll('label').length,
    title: card.querySelector('h2')?.textContent ?? null,
    box: box.getBoundingClientRect().width,
    column,
    value: box.value,
    focus: document.activeElement === box,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed: [...document.querySelectorAll('body *')]
      .filter((el) => getComputedStyle(el).position === 'fixed')
      .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; }),
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('textarea').waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

function check(name, before, got, value) {
  assert.equal(got.name, 'Message', `${name}: the box is named ${got.name}`);
  assert.equal(got.labels, 0, `${name}: the box shows a visible label`);
  assert.equal(got.title, 'New message', `${name}: the card title is ${got.title}`);
  assert.ok(Math.abs(got.box - got.column) <= 1, `${name}: the box is ${got.box}px in a ${got.column}px column`);
  assert.equal(got.value, value, `${name}: the box holds ${JSON.stringify(got.value)}`);
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(got.cls < 0.1, `${name}: layout shift ${got.cls}`);
  before.fixed.forEach(([x, y], i) => {
    const [x2, y2] = got.fixed[i] ?? [NaN, NaN];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${i} moved`);
  });
}

async function reach(how, page) {
  const box = page.getByRole('textbox', { name: 'Message' });
  if (how === 'key') await page.keyboard.press('Tab');
  else if (how === 'tap') await box.tap();
  else await box.click();
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the message box takes a message by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set MESSAGE_BOX=1, or MESSAGE_BOX=phone' },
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
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      for (const [device, options] of matrix(pw)) {
        assert.ok(options, `${device}: Playwright has no such device`);
        const ways = ['key', options.hasTouch ? 'tap' : 'click'];
        for (const [how, motion] of [...ways.map((way) => [way, 'no-preference']), ['click', 'reduce']]) {
          const name = `${device}, ${how}, ${motion} motion`;
          const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port);
          try {
            const before = await page.evaluate(readPage);
            check(`${name}, at rest`, before, before, '');
            await reach(how, page);
            await page.keyboard.type('Hello');
            const typed = await page.evaluate(readPage);
            check(`${name}, typed`, before, typed, 'Hello');
            assert.equal(typed.focus, true, `${name}: the focus left the box`);
            await page.keyboard.press('Escape');
            const escaped = await page.evaluate(readPage);
            check(`${name}, Escape`, before, escaped, 'Hello');
            assert.equal(escaped.focus, true, `${name}: Escape moved the focus out of the box`);
          } finally {
            await ctx.close();
          }
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
