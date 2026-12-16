import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.COACHMARK_WALK;
const STORY = 'react-coachmark--with-link';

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
  window.__fixedIds ??= new WeakMap();
  window.__fixedCount ??= 0;
  const fixed = {};
  for (const el of document.querySelectorAll('body *')) {
    const style = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (style.position !== 'fixed' || !r.width || !r.height) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, (window.__fixedCount += 1));
    fixed[window.__fixedIds.get(el)] = [r.left, r.top];
  }
  const tip = document.querySelector('.ui-coachmark');
  const part = [...document.querySelectorAll('.ui-btn')].find((button) => button.textContent.trim() === 'Export');
  const active = document.activeElement;
  const state = {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    open: Boolean(tip),
    inTip: Boolean(tip?.contains(active)),
    focus: active === part ? 'Export' : active === document.body ? 'body' : active?.getAttribute('aria-label') ?? active?.textContent?.trim() ?? null,
  };
  if (!tip) return state;
  const box = tip.getBoundingClientRect();
  const at = part.getBoundingClientRect();
  const row = document.querySelector('.ui-app__title-row').getBoundingClientRect();
  const body = document.querySelector('.ui-app__body').getBoundingClientRect();
  const line = tip.querySelector('.ui-coachmark__line');
  const ends = line?.getBoundingClientRect();
  const dot = line && getComputedStyle(line, '::before');
  const close = tip.querySelector('.ui-coachmark__close');
  const shut = close.getBoundingClientRect();
  const layer = getComputedStyle(close, '::after');
  const reach = { w: parseFloat(layer.width) || shut.width, h: parseFloat(layer.height) || shut.height };
  const zone = { left: shut.left + shut.width / 2 - reach.w / 2, right: shut.left + shut.width / 2 + reach.w / 2,
    top: shut.top + shut.height / 2 - reach.h / 2, bottom: shut.top + shut.height / 2 + reach.h / 2 };
  const link = tip.querySelector('.ui-coachmark__link')?.getBoundingClientRect();
  const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  return {
    ...state,
    covers: box.top < row.bottom || box.bottom > body.top,
    lineOff: ends ? Math.abs(ends.left + ends.width / 2 - (at.left + at.width / 2)) : null,
    dotGap: ends ? ends.top + parseFloat(dot.top) - at.bottom : null,
    lineAt: ends && [ends.left, ends.width, at.left, at.width, box.left],
    ringOut: parseFloat(getComputedStyle(part).getPropertyValue('--ring-offset')) + parseFloat(getComputedStyle(part).getPropertyValue('--ring-width')),
    tipWidth: box.width,
    tipEnd: Math.abs(box.right - body.right),
    columnWidth: body.width,
    pulse: dot ? dot.animationName : null,
    closeReach: Math.min(reach.w, reach.h),
    closeClash: zone.left < box.left || zone.right > box.right || zone.top < box.top || meets(zone, at) || Boolean(link && meets(zone, link)),
  };
};

async function open(browser, options, port) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-coachmark').waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

const read = (page) => page.evaluate(readPage);

const pulseInk = (page) => page.evaluate(() => {
  const line = document.querySelector('.ui-coachmark__line');
  const pulse = document.getAnimations().find((a) => a.effect?.target === line && a.effect.pseudoElement === '::before');
  pulse.pause();
  pulse.currentTime = 0;
  const shadow = getComputedStyle(line, '::before').boxShadow;
  pulse.play();
  const probe = document.createElement('span');
  probe.style.color = 'color-mix(in srgb, var(--accent) 55%, transparent)';
  line.append(probe);
  const accent = getComputedStyle(probe).color;
  probe.remove();
  const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const pixel = (colour) => {
    paint.clearRect(0, 0, 1, 1);
    paint.fillStyle = colour;
    paint.fillRect(0, 0, 1, 1);
    return [...paint.getImageData(0, 0, 1, 1).data];
  };
  const ring = pixel(shadow.slice(0, shadow.indexOf(')') + 1));
  const want = pixel(accent);
  return { shadow, accent, same: ring.every((v, i) => Math.abs(v - want[i]) <= 2) };
});

const lum = ([r, g, b]) => [r, g, b].map((v) => v / 255)
  .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

async function lineInk(page) {
  const area = await page.evaluate(() => {
    const r = document.querySelector('.ui-coachmark__line')?.getBoundingClientRect();
    return r && { x: Math.floor(r.left) - 4, y: Math.floor(r.top + 10), width: Math.ceil(r.width) + 8, height: Math.max(1, Math.floor(r.height) - 12) };
  });
  if (!area) return 0;
  const png = (await page.screenshot({ clip: area, animations: 'allow' })).toString('base64');
  const rows = await page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const paint = document.createElement('canvas');
    paint.width = img.width;
    paint.height = img.height;
    const ctx = paint.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, img.width, img.height).data;
    const out = [];
    for (let y = 0; y < img.height; y += 1) {
      const row = [];
      for (let x = 0; x < img.width; x += 1) row.push([...px.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 3)]);
      out.push(row);
    }
    return out;
  }, png);
  return Math.min(...rows.map((row) => Math.max(...row.map((p) => contrast(p, row[0])))));
}

async function step(page, name, before) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const after = await read(page);
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    if (!after.fixed[id]) continue;
    const [x2, y2] = after.fixed[id];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${id} moved from ${x},${y} to ${x2},${y2}`);
  }
  if (after.open) {
    assert.equal(after.covers, false, `${name}: the tip covers the title row or the content`);
    assert.ok(after.lineOff !== null && after.lineOff <= 1, `${name}: the line is ${after.lineOff} px from the middle of the part: ${after.lineAt}`);
    assert.ok(after.dotGap > after.ringOut && after.dotGap <= after.ringOut + 2,
      `${name}: the dot stands ${after.dotGap} px under the part, its focus ring reaches ${after.ringOut} px`);
    const wide = page.viewportSize().width > 560;
    assert.ok(wide ? after.tipWidth <= 320 && after.tipEnd <= 1 : Math.abs(after.tipWidth - after.columnWidth) <= 1,
      `${name}: the tip is ${after.tipWidth} px wide, ${after.tipEnd} px off the column end`);
    assert.equal(after.closeClash, false, `${name}: the tap layer of Close leaves the tip or meets the part or the link`);
  }
  return after;
}

const press = (locator, how) => (how === 'tap' ? locator.tap() : locator.click());

async function walk(page, name, how, reduced, coarse) {
  const part = page.getByRole('button', { name: 'Export', exact: true });
  const close = page.getByRole('button', { name: 'Close', exact: true });
  const link = page.getByRole('link', { name: 'See the file format' });
  let state = await step(page, `${name}, load`, await read(page));
  assert.equal(state.inTip, false, `${name}: the tip takes the focus when it shows`);
  assert.equal(await part.getAttribute('aria-describedby') !== null, true, `${name}: the part has no description`);
  assert.equal(state.pulse, reduced ? 'none' : 'ui-pulse', `${name}: the dot pulse is ${state.pulse}`);
  if (coarse) assert.ok(state.closeReach >= 44, `${name}: Close reaches ${state.closeReach} px to a finger, under 44`);
  if (!reduced) {
    const { shadow, accent, same } = await pulseInk(page);
    assert.ok(same, `${name}: the pulse ring is ${shadow}, not the accent ${accent}`);
  }

  if (how === 'key') {
    await part.focus();
    await page.keyboard.press('Tab');
    state = await step(page, `${name}, Tab`, state);
    assert.equal(state.focus, 'Close', `${name}: Tab after the part does not reach Close`);
    await page.keyboard.press('Tab');
    state = await step(page, `${name}, Tab 2`, state);
    assert.equal(state.focus, 'See the file format', `${name}: Tab does not reach the link`);
    const cdp = reduced ? null : await page.context().newCDPSession(page);
    await cdp?.send('Animation.enable');
    await cdp?.send('Animation.setPlaybackRate', { playbackRate: 0.1 });
    await page.keyboard.press('Escape');
    if (!reduced) {
      const ink = await lineInk(page);
      assert.ok(ink >= 1.5, `${name}: the line is gone in the first frame of the close, contrast ${ink.toFixed(2)}`);
      await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
    }
    state = await step(page, `${name}, Escape`, state);
    assert.equal(state.focus, 'Export', `${name}: Escape in the tip does not give the focus to the part`);
    if (!reduced) {
      assert.equal(state.open, true, `${name}: the tip closed before Tab`);
      await page.keyboard.press('Tab');
      state = await step(page, `${name}, Tab during the close`, state);
      assert.equal(state.inTip, false, `${name}: Tab during the close puts the focus in the folding tip`);
      assert.equal(state.focus, 'body', `${name}: Tab during the close moves the focus to ${state.focus}`);
      await page.keyboard.press('Shift+Tab');
    }
    await page.locator('.ui-coachmark').waitFor({ state: 'detached' });
    state = await step(page, `${name}, closed`, state);
    assert.equal(state.focus, 'Export', `${name}: the focus left the part after the close`);
    return;
  }
  await press(close, how);
  state = await step(page, `${name}, Close`, state);
  assert.equal(state.focus, 'Export', `${name}: Close does not give the focus to the part`);
  await page.locator('.ui-coachmark').waitFor({ state: 'detached' });
  state = await step(page, `${name}, closed`, state);
  assert.equal(await part.getAttribute('aria-describedby'), null, `${name}: the part keeps the description of a closed tip`);
  assert.equal(await link.count(), 0, `${name}: the link stays after the close`);
  await part.focus();
  await page.keyboard.press('Escape');
  state = await step(page, `${name}, Escape after the close`, state);
  assert.equal(state.focus, 'Export', `${name}: Escape after the close moved the focus`);
}

const ACCENTS = ['default', 'phoenix', 'ocean', 'emerald'];

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a coachmark points at its part, takes no focus, and closes by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set COACHMARK_WALK=1, or COACHMARK_WALK=phone' },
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
            await walk(page, `${device}, ${how}, ${motion}`, how, motion === 'reduce', Boolean(options.hasTouch));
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

test('the line reaches 3:1 at 1x in each theme and accent',
  { skip: !mode && 'set COACHMARK_WALK=1, or COACHMARK_WALK=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser = null;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      for (const theme of ['light', 'dark']) {
        for (const accent of ACCENTS) {
          await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:${theme};accent:${accent}`, { waitUntil: 'load' });
          await page.locator('.ui-coachmark__line').waitFor();
          const ink = await lineInk(page);
          assert.ok(ink >= 3, `${theme}, ${accent}: the line draws at ${ink.toFixed(2)}:1`);
        }
      }
      await ctx.close();
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
