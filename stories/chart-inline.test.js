import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.CHART_INLINE;
const STORIES = { stop: 'react-chart-inline--line-inline', none: 'react-chart-inline--no-tab-stop' };
const ROW_MAX = 60;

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
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed' && el.getAttribute('role') !== 'tooltip')
    .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; });
  const tip = document.querySelector('[role="tooltip"]');
  return {
    rows: [...document.querySelectorAll('#storybook-root tbody tr')].map((tr) => tr.getBoundingClientRect().height),
    charts: [...document.querySelectorAll('.ui-chart--line-inline .ui-chart__svg')].map((svg) => svg.getBoundingClientRect().height),
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    focus: document.activeElement?.closest('.ui-chart') ? document.activeElement.className : null,
    tip: tip && getComputedStyle(tip).display !== 'none' && tip.getBoundingClientRect().height > 0
      ? tip.textContent : null,
    cover: (() => {
      const svg = document.querySelector('.ui-chart--line-inline .ui-chart__svg')?.getBoundingClientRect();
      const box = tip?.getBoundingClientRect();
      if (!svg || !box || !box.height) return 0;
      const mid = svg.top + svg.height / 2;
      return Math.max(0, Math.min(box.bottom, mid + 12) - Math.max(box.top, mid - 12));
    })(),
    cls: window.__cls ?? 0,
    fixed,
  };
};

async function open(browser, options, port, story) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-chart--line-inline').first().waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

function checkPage(name, before, got) {
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(got.cls < 0.1, `${name}: layout shift ${got.cls}`);
  got.rows.forEach((h, i) => assert.ok(h <= ROW_MAX, `${name}: row ${i} is ${h}px high, over ${ROW_MAX}px`));
  assert.equal(got.charts.length, 3, `${name}: ${got.charts.length} inline charts, not 3`);
  before.fixed.forEach(([x, y], i) => {
    const [x2, y2] = got.fixed[i] ?? [NaN, NaN];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${i} moved`);
  });
}

async function tabThrough(page, stopAtChart) {
  const seen = [];
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(readPage));
    if (stopAtChart && seen.at(-1).focus) break;
  }
  return seen;
}

async function pointAt(how, page) {
  const chart = page.locator('.ui-chart--line-inline .ui-chart__svg').first();
  const box = await chart.boundingBox();
  const at = { x: box.width - 4, y: box.height / 2 };
  if (how === 'tap') await chart.tap({ position: at });
  else await chart.click({ position: at });
}

async function walk(browser, options, port, name, how) {
  for (const [kind, story] of Object.entries(STORIES)) {
    const label = `${name}, ${kind === 'stop' ? 'a Tab stop' : 'no Tab stop'}, ${how}`;
    const { ctx, page } = await open(browser, options, port, story);
    try {
      const before = await page.evaluate(readPage);
      checkPage(label, before, before);
      if (how === 'key') {
        const seen = await tabThrough(page, kind === 'stop');
        seen.forEach((got) => checkPage(label, before, got));
        const stops = seen.filter((got) => got.focus);
        if (kind === 'none') {
          assert.equal(stops.length, 0, `${label}: Tab reached a chart`);
          assert.ok(seen.every((got) => got.tip === null), `${label}: a keyboard readout opened`);
        } else {
          assert.ok(stops.length > 0 && stops[0].tip, `${label}: Tab did not reach a chart with its readout`);
        }
      } else {
        await pointAt(how, page);
        const shown = await page.evaluate(readPage);
        checkPage(label, before, shown);
        assert.match(shown.tip ?? '', /7 to 13 Dec/, `${label}: the readout shows ${shown.tip}`);
        assert.ok(shown.cover <= 1, `${label}: the readout covers ${shown.cover}px of the 24px chart`);
      }
      await page.keyboard.press('Escape');
      const closed = await page.evaluate(readPage);
      checkPage(label, before, closed);
      if (how === 'key' && kind === 'stop') assert.ok(closed.focus, `${label}: Escape moved the focus out of the chart`);
      if (kind === 'none') assert.equal(closed.focus, null, `${label}: a tap and a key left the focus on the chart`);
      assert.equal(closed.tip, null, `${label}: Escape left the readout open`);
    } finally {
      await ctx.close();
    }
  }
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('an inline chart in a table row keeps each row at 60px, and Tab skips it only without a Tab stop, on each device',
  { skip: !mode && 'set CHART_INLINE=1, or CHART_INLINE=phone' },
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
          await walk(browser, { ...options, reducedMotion: 'no-preference' }, port, device, how);
        }
        await walk(browser, { ...options, reducedMotion: 'reduce' }, port, `${device}, reduced motion`, pointer);
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
