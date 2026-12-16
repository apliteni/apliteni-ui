import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.ROW_CARD;
const STORY = 'react-row-card--payout-methods-laptop';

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

const RUNS = (options) => [false, true].flatMap((forced) => [
  ['key', false, forced], [options.hasTouch ? 'tap' : 'click', false, forced], ['click', true, forced],
]);

const readPage = () => {
  const list = document.querySelector('.ui-row-cards');
  const rows = [...list.querySelectorAll('.ui-row-card')];
  const active = document.activeElement;
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed')
    .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; });
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    hash: location.hash,
    focus: active?.closest('.ui-row-card') ? active.querySelector('.ui-row-card__title').textContent : null,
    inList: list.contains(active),
    ring: active?.matches(':focus-visible')
      ? [getComputedStyle(active).outlineStyle, getComputedStyle(active).outlineOffset]
      : null,
    kitRing: ['solid', getComputedStyle(document.documentElement).getPropertyValue('--ring-offset').trim()],
    fit: rows.every((row) => Math.abs(row.offsetWidth - list.clientWidth) <= 1),
    low: Math.min(...rows.map((row) => row.offsetHeight)),
  };
};

const settle = (page) => page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));

const paintOf = (page, title) => page.evaluate((name) => {
  const row = [...document.querySelectorAll('.ui-row-card')].find((r) => r.querySelector('.ui-row-card__title').textContent === name);
  const colour = (value) => {
    const probe = document.createElement('span');
    probe.style.color = value;
    document.body.append(probe);
    const got = getComputedStyle(probe).color;
    probe.remove();
    return got;
  };
  const cs = getComputedStyle(row);
  return {
    transform: cs.transform, shadow: cs.boxShadow, edge: cs.borderTopColor, accent: colour('var(--accent-strong)'),
    outline: [cs.outlineStyle, cs.outlineWidth, cs.outlineColor], highlight: colour('Highlight'),
    hover: matchMedia('(hover: hover)').matches, forced: matchMedia('(forced-colors: active)').matches,
  };
}, title);

async function open(browser, options, port) {
  const ctx = await browser.newContext({ timezoneId: 'UTC', ...options });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`, { waitUntil: 'load' });
  await page.locator('.ui-row-card').first().waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

function checkStep(name, before, after) {
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  assert.ok(after.fit, `${name}: a row is not as wide as its list`);
  assert.ok(after.low >= 44, `${name}: a row is ${after.low}px high, under the 44px target`);
  before.fixed.forEach(([x, y], i) => {
    const [x2, y2] = after.fixed[i] ?? [NaN, NaN];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${i} moved`);
  });
}

async function walkKeys(name, page) {
  const rest = await page.evaluate(readPage);
  checkStep(`${name}, rest`, rest, rest);
  for (let i = 0; i < 10 && (await page.evaluate(readPage)).focus == null; i += 1) await page.keyboard.press('Tab');
  let got = await page.evaluate(readPage);
  assert.equal(got.focus, 'Bank transfer', `${name}: the first Tab stop is ${got.focus}`);
  assert.deepEqual(got.ring, got.kitRing, `${name}: the row does not wear the kit focus ring`);
  await page.keyboard.press('Enter');
  got = await page.evaluate(readPage);
  assert.equal(got.hash, '#bank', `${name}: Enter opened ${got.hash}`);
  assert.equal(got.focus, 'Bank transfer', `${name}: Enter moved the focus to ${got.focus}`);
  checkStep(`${name}, Enter`, rest, got);
  const stops = [];
  for (let i = 0; i < 3; i += 1) {
    await page.keyboard.press('Tab');
    got = await page.evaluate(readPage);
    stops.push(got.focus);
    checkStep(`${name}, Tab ${i + 1}`, rest, got);
  }
  assert.deepEqual(stops, ['Card', 'Wallet', null], `${name}: the Tab stops after Bank transfer are ${stops}`);
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Escape');
  got = await page.evaluate(readPage);
  assert.equal(got.focus, 'Wallet', `${name}: Escape moved the focus to ${got.focus}`);
  assert.equal(got.hash, '#bank', `${name}: Escape changed the address to ${got.hash}`);
  checkStep(`${name}, Escape`, rest, got);
}

async function walkPointer(name, page, how, reduced) {
  const rest = await page.evaluate(readPage);
  const card = page.locator('.ui-row-card', { hasText: 'Card' }).first();
  if (how === 'tap') await card.tap();
  else await card.click();
  let got = await page.evaluate(readPage);
  assert.equal(got.hash, '#card', `${name}: the ${how} opened ${got.hash}`);
  assert.ok(got.focus === 'Card' || !got.inList, `${name}: the ${how} moved the focus to ${got.focus}`);
  checkStep(`${name}, ${how}`, rest, got);
  await page.locator('.ui-row-card--unavailable').click();
  got = await page.evaluate(readPage);
  assert.equal(got.hash, '#card', `${name}: the row that is not available opened ${got.hash}`);
  checkStep(`${name}, ${how} on the row that is not available`, rest, got);
  if (how === 'tap') return;
  const wallet = await page.locator('.ui-row-card', { hasText: 'Wallet' }).boundingBox();
  await page.mouse.move(wallet.x + wallet.width / 2, wallet.y + wallet.height / 2);
  await settle(page);
  const hover = await paintOf(page, 'Wallet');
  if (hover.forced && hover.hover) {
    assert.deepEqual(hover.outline, ['solid', '2px', hover.highlight], `${name}: the hovered row outline is ${hover.outline}`);
  } else if (!hover.forced) {
    assert.equal(hover.shadow !== 'none', hover.hover, `${name}: the hovered row shadow is ${hover.shadow} where hover is ${hover.hover}`);
  }
  await page.mouse.down();
  await settle(page);
  const pressed = await paintOf(page, 'Wallet');
  if (pressed.forced) {
    assert.deepEqual(pressed.outline, ['solid', '2px', pressed.highlight], `${name}: the pressed row outline is ${pressed.outline}`);
  }
  if (reduced) {
    assert.ok(['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(pressed.transform), `${name}: a pressed row is ${pressed.transform} under reduced motion`);
    if (!pressed.forced) assert.equal(pressed.edge, pressed.accent, `${name}: a pressed row keeps its edge under reduced motion`);
  } else {
    assert.equal(pressed.transform, 'matrix(0.98, 0, 0, 0.98, 0, 0)', `${name}: a pressed row is ${pressed.transform}`);
  }
  await page.mouse.up();
  got = await page.evaluate(readPage);
  assert.equal(got.hash, '#wallet', `${name}: the press opened ${got.hash}`);
  checkStep(`${name}, press`, rest, got);
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the row cards open by key, by pointer, under reduced motion and in forced colours on each device',
  { skip: !mode && 'set ROW_CARD=1, or ROW_CARD=phone' },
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
    let runs = 0;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      for (const [device, options] of matrix(pw)) {
        assert.ok(options, `${device}: Playwright has no such device`);
        for (const [how, reduced, forced] of RUNS(options)) {
          const { ctx, page } = await open(browser, {
            ...options, reducedMotion: reduced ? 'reduce' : 'no-preference', forcedColors: forced ? 'active' : 'none',
          }, port);
          try {
            const name = `${device}, ${how}${reduced ? ', reduced motion' : ''}${forced ? ', forced colours' : ''}`;
            if (how === 'key') await walkKeys(name, page);
            else await walkPointer(name, page, how, reduced);
            runs += 1;
          } finally {
            await ctx.close();
          }
        }
      }
      assert.equal(runs, matrix(pw).length * 6, `the walk ran ${runs} times`);
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
