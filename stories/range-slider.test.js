import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.RANGE_SLIDER;
const STORY = 'react-range-slider--estimate';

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
const ACCENTS = ['default', 'emerald', 'ocean', 'phoenix'];
const DEVICES = ['iPad Pro 11', 'iPad Pro 11 landscape', 'Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  const slider = document.querySelector('.ui-range__input');
  const handle = document.querySelector('.ui-range__handle').getBoundingClientRect();
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; });
  return {
    value: slider.value,
    text: slider.getAttribute('aria-valuetext'),
    facts: document.querySelector('.ui-kv').textContent,
    focused: document.activeElement === slider,
    target: slider.getBoundingClientRect().height,
    handle: [Math.round(handle.width), Math.round(handle.height)],
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
  };
};

async function open(browser, options, port, globals = 'theme:light') {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=${globals}`, { waitUntil: 'load' });
  await page.locator('.ui-range__input').waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

async function step(page, name, before, focused) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const after = await page.evaluate(readPage);
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  before.fixed.forEach(([x, y], i) => {
    const [x2, y2] = after.fixed[i] ?? [NaN, NaN];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${i} moved`);
  });
  if (focused) assert.equal(after.focused, true, `${name}: the focus left the slider`);
  return after;
}

function moved(name, before, after, value) {
  assert.equal(after.value, value, `${name}: the slider is at ${after.value}, not ${value}`);
  assert.notEqual(after.text, before.text, `${name}: the value text did not change`);
  assert.match(after.text, /estimated earnings €[\d,]+ in a year$/, `${name}: the value text has no earnings`);
}

async function walkKeys(page, name) {
  let state = await step(page, `${name}, load`, await page.evaluate(readPage), false);
  assert.ok(state.target >= 44, `${name}: the slider is ${state.target} px high, under 44`);
  assert.deepEqual(state.handle, [24, 24], `${name}: the handle is ${state.handle.join('×')}`);
  for (let i = 0; i < 5 && !state.focused; i += 1) {
    await page.keyboard.press('Tab');
    state = await page.evaluate(readPage);
  }
  assert.equal(state.focused, true, `${name}: Tab does not reach the slider`);
  for (const [key, value] of [['ArrowRight', '11000'], ['PageUp', '21000'], ['End', '250000'], ['PageDown', '240000'], ['Home', '10000']]) {
    await page.keyboard.press(key);
    const after = await step(page, `${name}, ${key}`, state, true);
    moved(`${name}, ${key}`, state, after, value);
    state = after;
  }
  const facts = state.facts;
  await page.keyboard.press('End');
  state = await step(page, `${name}, End again`, state, true);
  assert.notEqual(state.facts, facts, `${name}: the facts did not change with the value`);
  await page.keyboard.press('Escape');
  state = await step(page, `${name}, Escape`, state, true);
  assert.equal(state.value, '250000', `${name}: Escape changed the value`);
}

async function walkPointer(page, name, how) {
  const before = await step(page, `${name}, load`, await page.evaluate(readPage), false);
  const box = await page.locator('.ui-range__input').boundingBox();
  const at = { x: box.x + box.width - 22, y: box.y + box.height / 2 };
  if (how === 'tap') await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
  const after = await step(page, `${name}, ${how} at the end`, before, how === 'click');
  moved(`${name}, ${how} at the end`, before, after, '250000');
  assert.notEqual(after.facts, before.facts, `${name}: the facts did not change with the value`);
}

const SCALE = 2;
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

async function ringNeighbours(page) {
  const geometry = await page.evaluate(() => {
    const handle = document.querySelector('.ui-range__handle');
    const box = handle.getBoundingClientRect();
    const ring = getComputedStyle(handle).outlineColor.match(/[\d.]+/g).slice(0, 3).map(Number);
    return { cx: box.left + box.width / 2, cy: box.top + box.height / 2, r: box.width / 2, ring };
  });
  const png = await page.screenshot({ clip: { x: geometry.cx - 24, y: geometry.cy - 24, width: 48, height: 48 } });
  const pixels = await page.context().newPage();
  const data = await pixels.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    canvas.getContext('2d').drawImage(img, 0, 0);
    return { width: img.width, rgba: [...canvas.getContext('2d').getImageData(0, 0, img.width, img.height).data] };
  }, `data:image/png;base64,${png.toString('base64')}`);
  await pixels.close();
  const at = (dx, dy) => {
    const i = (Math.floor((24 + dy) * SCALE) * data.width + Math.floor((24 + dx) * SCALE)) * 4;
    return data.rgba.slice(i, i + 3);
  };
  const gap = geometry.r + 1;
  const outside = geometry.r + 4;
  return [-1, 1].flatMap((side) => [-3, 0, 3].flatMap((dy) => [gap, outside].map((radius) => {
    const colour = at(side * Math.sqrt(radius ** 2 - dy ** 2), dy);
    return { where: `${side < 0 ? 'fill' : 'rail'} side, ${radius === gap ? 'inside' : 'outside'} the band, ${dy}px`, ratio: contrast(geometry.ring, colour) };
  })));
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the range slider moves by key and by pointer, keeps the focus and the page still, on each device',
  { skip: !mode && 'set RANGE_SLIDER=1, or RANGE_SLIDER=phone' },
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
        const runs = [['key', 'no-preference'], [options.hasTouch ? 'tap' : 'click', 'no-preference'], ['click', 'reduce']];
        for (const [how, motion] of runs) {
          const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port);
          try {
            const name = `${device}, ${how}, ${motion}`;
            if (how === 'key') await walkKeys(page, name);
            else await walkPointer(page, name, how);
            walked += 1;
          } finally {
            await ctx.close();
          }
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.equal(walked, matrix(pw).length * 3, 'a device was not walked');
  });

test('the focus ring of the handle stands on the ground, at 3:1 or more beside the fill and the rail, in each theme and accent',
  { skip: !mode && 'set RANGE_SLIDER=1, or RANGE_SLIDER=phone' },
  async (t) => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser = null;
    const low = [];
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      for (const theme of ['light', 'dark']) {
        for (const accent of ACCENTS) {
          const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SCALE });
          try {
            const page = await ctx.newPage();
            await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme};accent:${accent}`, { waitUntil: 'load' });
            await page.locator('.ui-range__input').focus();
            await page.keyboard.press('ArrowRight');
            const samples = await ringNeighbours(page);
            const least = Math.min(...samples.map((s) => s.ratio));
            t.diagnostic(`${theme}/${accent}: the band reaches ${least.toFixed(2)}:1 against its neighbours`);
            low.push(...samples.filter((s) => s.ratio < 3).map((s) => `${theme}/${accent}, ${s.where}: ${s.ratio.toFixed(2)}:1`));
          } finally {
            await ctx.close();
          }
        }
      }
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.deepEqual(low, [], 'the focus ring of the handle is under 3:1 beside the track');
  });
