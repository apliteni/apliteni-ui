import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.CALLOUT_BANNER;
const STORY = 'react-callout-banner--banner';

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
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  const banner = document.querySelector('.ui-callout--banner');
  const media = banner?.querySelector('.ui-callout__media');
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; });
  return {
    banner: banner ? banner.getBoundingClientRect().top : null,
    list: document.querySelector('section[aria-label="Reports"]').getBoundingClientRect().top,
    media: media ? getComputedStyle(media).display : null,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    focus: document.activeElement?.getAttribute('aria-label') ?? null,
    ring: document.activeElement?.matches(':focus-visible')
      ? [getComputedStyle(document.activeElement).outlineStyle, getComputedStyle(document.activeElement).outlineOffset]
      : null,
    kitRing: ['solid', getComputedStyle(document.documentElement).getPropertyValue('--ring-offset').trim()],
    cls: window.__cls ?? 0,
    fixed,
    width: innerWidth,
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-callout--banner').waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

function checkRest(name, got) {
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(got.cls < 0.1, `${name}: layout shift ${got.cls}`);
  assert.equal(got.media, got.width > 560 ? 'flex' : 'none', `${name}: the picture at ${got.width}px is ${got.media}`);
}

function checkClosed(name, before, after) {
  assert.equal(after.banner, null, `${name}: the banner is still there`);
  assert.ok(Math.abs(after.list - before.banner) <= 1,
    `${name}: the list stands at ${after.list}, not at the banner's old top ${before.banner}`);
  assert.equal(after.focus, 'Reports', `${name}: the focus is on ${after.focus}, not on the list`);
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways after the close`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls} after the close`);
  before.fixed.forEach(([x, y], i) => {
    const [x2, y2] = after.fixed[i] ?? [NaN, NaN];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${i} moved`);
  });
}

async function closeBy(how, page) {
  const button = page.getByRole('button', { name: 'Close' });
  if (how === 'key') {
    for (let i = 0; i < 10 && !(await button.evaluate((el) => el === document.activeElement)); i += 1) {
      await page.keyboard.press('Tab');
    }
    await page.keyboard.press('Enter');
  } else if (how === 'tap') {
    await button.tap();
  } else {
    await button.click();
  }
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the Callout banner closes by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set CALLOUT_BANNER=1, or CALLOUT_BANNER=phone' },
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
        for (const how of ['key', options.hasTouch ? 'tap' : 'click']) {
          const name = `${device}, ${how}`;
          const { ctx, page } = await open(browser, { ...options, reducedMotion: 'no-preference' }, port);
          try {
            const before = await page.evaluate(readPage);
            checkRest(name, before);
            await closeBy(how, page);
            await page.locator('.ui-callout--banner').waitFor({ state: 'detached' });
            const after = await page.evaluate(readPage);
            checkClosed(name, before, after);
            if (how === 'key') assert.deepEqual(after.ring, after.kitRing, `${name}: the list does not wear the kit focus ring`);
          } finally {
            await ctx.close();
          }
        }
        const { ctx, page } = await open(browser, { ...options, reducedMotion: 'reduce' }, port);
        try {
          const before = await page.evaluate(readPage);
          await closeBy('click', page);
          checkClosed(`${device}, reduced motion`, before, await page.evaluate(readPage));
        } finally {
          await ctx.close();
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
