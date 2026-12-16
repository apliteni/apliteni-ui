import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.DROPDOWN_WIDTH;
const STORY = 'react-dropdown-width--fractional-width';
const OPTIONS = ['Willow Billing', 'Cobalt Desk', 'Maple Tally'];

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
const TABLET = ['iPad Pro 11', 'iPad Pro 11 landscape'];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...[...TABLET, ...DEVICES].map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  const panel = document.querySelector('.ui-dropdown__panel');
  const open = panel?.closest('.ui-dropdown')?.classList.contains('open') ?? false;
  return {
    open,
    width: panel?.getBoundingClientRect().width ?? 0,
    lines: open ? [...panel.querySelectorAll('[data-dd-item]:not([hidden]) .ui-dropdown__label')].map((label) => {
      const range = document.createRange();
      range.selectNodeContents(label);
      return [label.textContent, range.getClientRects().length];
    }) : [],
    focus: open ? panel.contains(document.activeElement) : document.activeElement?.classList.contains('ui-dropdown__trigger'),
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed: [...document.querySelectorAll('body *')]
      .filter((el) => getComputedStyle(el).position === 'fixed')
      .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; }),
  };
};

function checkPage(name, before, got) {
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(got.cls < 0.1, `${name}: layout shift ${got.cls}`);
  assert.ok(got.focus, `${name}: the focus left the ${got.open ? 'open menu' : 'trigger'}`);
  before.fixed.forEach(([x, y], i) => {
    const [x2, y2] = got.fixed[i] ?? [NaN, NaN];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${i} moved`);
  });
}

async function walk(browser, options, port, name, how) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  try {
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
    const trigger = page.getByRole('button', { name: /^Workspace/ });
    await trigger.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.addScriptTag({ path: env.UI_WEB_VITALS });
    await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
    await trigger.focus();
    const before = await page.evaluate(readPage);
    if (how === 'key') await trigger.press('ArrowDown');
    else if (how === 'tap') await trigger.tap();
    else await trigger.click();
    const search = page.getByRole('dialog', { name: 'Workspace' }).getByRole('combobox');
    await search.waitFor();
    const opened = await page.evaluate(readPage);
    checkPage(`${name}, open`, before, opened);
    assert.deepEqual(opened.lines, OPTIONS.map((label) => [label, 1]), `${name}: an option wraps`);
    for (const [query, found] of [['Cobalt', ['Cobalt Desk']], ['No option matches', []], ['', OPTIONS]]) {
      await search.fill(query);
      const got = await page.evaluate(readPage);
      checkPage(`${name}, search "${query}"`, before, got);
      assert.deepEqual(got.lines, found.map((label) => [label, 1]), `${name}: search "${query}"`);
      assert.ok(Math.abs(got.width - opened.width) <= 1, `${name}: search "${query}" moved the width to ${got.width}px`);
    }
    await page.keyboard.press('Escape');
    await page.getByRole('dialog', { name: 'Workspace' }).waitFor({ state: 'hidden' });
    const closed = await page.evaluate(readPage);
    checkPage(`${name}, closed`, before, closed);
  } finally {
    await ctx.close();
  }
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a search Dropdown keeps each option on one line when its widest option has a fraction of a pixel, on each device',
  { skip: !mode && 'set DROPDOWN_WIDTH=1, or DROPDOWN_WIDTH=phone' },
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
        const pointer = options.hasTouch ? 'tap' : 'click';
        for (const how of ['key', pointer]) {
          await walk(browser, { ...options, reducedMotion: 'no-preference' }, port, `${device}, ${how}`, how);
        }
        await walk(browser, { ...options, reducedMotion: 'reduce' }, port, `${device}, ${pointer}, reduced motion`, pointer);
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
