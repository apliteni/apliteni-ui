import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { settle } from '../scripts/evidence/settle.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.SELECTION_BAR;
const STORY = 'apps-selected-rows--default';
const ACCENTS = ['default', 'phoenix', 'ocean', 'emerald'];
const STEPS = [4, 8, 12];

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

const readBar = () => {
  const bar = document.querySelector('.ui-selection-bar');
  const r = (el) => el.getBoundingClientRect();
  const cs = (el) => getComputedStyle(el);
  const pixel = (paint) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1; canvas.height = 1;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  };
  const lum = (rgb) => {
    const [R, G, B] = rgb.map((c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * R + 0.7152 * G + 0.0722 * B;
  };
  const ratio = (a, b) => { const [x, y] = [lum(pixel(a)), lum(pixel(b))].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const probe = document.createElement('div');
  probe.className = 'ui-float-bar';
  probe.innerHTML = '<button type="button" class="ui-btn ui-btn--ghost ui-btn--sm">Zoom</button>';
  bar.parentElement.parentElement.append(probe);
  const float = { ground: cs(probe).backgroundColor, drop: getComputedStyle(document.documentElement).getPropertyValue('--elev-drop').trim(), height: r(probe).height };
  probe.remove();
  const tally = bar.querySelector('.ui-selection-bar__tally');
  const clear = bar.querySelector(':scope > .ui-selection-bar__count > button');
  const lines = bar.querySelectorAll(':scope > .ui-toolbar__sep');
  const first = bar.querySelector(':scope > .ui-selection-bar__actions button');
  const controls = [clear, ...bar.querySelectorAll(':scope > .ui-selection-bar__actions button, :scope > .ui-dropdown > button')];
  const room = bar.parentElement;
  const text = getComputedStyle(document.documentElement).getPropertyValue('--text').trim();
  return {
    ground: cs(bar).backgroundColor, edge: cs(bar).borderTopColor, shadow: cs(bar).boxShadow, height: r(bar).height, radius: parseFloat(cs(bar).borderTopLeftRadius), float,
    tally: { ink: pixel(cs(tally).color), text: pixel(text), weight: Number(cs(tally).fontWeight), wrap: cs(tally).whiteSpace,
      fill: cs(tally).backgroundColor, outline: cs(tally).outlineStyle, edge: cs(tally).borderTopStyle, radius: cs(tally).borderTopLeftRadius,
      contrast: ratio(cs(tally).color, cs(bar).backgroundColor) },
    inks: controls.map((el) => ratio(cs(el).color, cs(bar).backgroundColor)),
    lines: [...lines].map((el) => el.getAttribute('aria-hidden')),
    gaps: first && lines[0] ? [r(lines[0]).left - r(clear).right, r(first).left - r(lines[0]).right] : null,
    names: controls.map((el) => el.textContent),
    tops: controls.map((el) => Math.round(r(el).top)),
    width: r(bar).width,
    room: room.clientWidth - parseFloat(cs(room).paddingLeft) - parseFloat(cs(room).paddingRight),
    view: innerWidth,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  };
};

const readPage = () => {
  const pageRing = () => {
    const probe = document.createElement('span');
    probe.style.outlineColor = 'var(--ring-color)';
    document.body.append(probe);
    const colour = getComputedStyle(probe).outlineColor;
    probe.remove();
    return colour;
  };
  const bar = document.querySelector('.ui-selection-bar');
  const active = document.activeElement;
  const fixed = [...document.querySelectorAll('body *')]
    .filter((el) => getComputedStyle(el).position === 'fixed' && el.getBoundingClientRect().width * el.getBoundingClientRect().height > 0)
    .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`, r.width, r.height]; });
  return {
    bar: bar ? [bar.getBoundingClientRect().left, bar.getBoundingClientRect().top] : null,
    count: bar?.querySelector('.ui-selection-bar__tally').textContent ?? null,
    open: Boolean(document.querySelector('.ui-selection-bar .ui-dropdown.open')),
    inOpen: Boolean(document.querySelector('.ui-selection-bar .ui-dropdown.open .ui-dropdown__panel')?.contains(active)),
    focus: active?.getAttribute('aria-label') || active?.textContent?.trim() || null,
    ring: active?.matches(':focus-visible') ? [getComputedStyle(active).outlineStyle, getComputedStyle(active).outlineOffset, getComputedStyle(active).outlineColor] : null,
    kitRing: ['solid', getComputedStyle(document.documentElement).getPropertyValue('--ring-offset').trim(), pageRing()],
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
  };
};

async function open(browser, options, port, globals = 'theme:light') {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${STORY}&viewMode=story&globals=${globals}`, { waitUntil: 'load' });
  await page.locator('.ui-selection-bar.is-shown').waitFor();
  await settle(page);
  return { ctx, page };
}

function checkBar(name, got) {
  assert.equal(got.ground, got.float.ground, `${name}: the bar's ground is not the floating bar's`);
  assert.equal(got.edge, 'rgba(0, 0, 0, 0)', `${name}: the bar draws an edge in ${got.edge}`);
  assert.ok(got.float.drop && !got.shadow.includes('inset') && got.shadow !== 'none', `${name}: the bar's shadow is ${got.shadow}, not the drop alone`);
  assert.equal(got.height, got.float.height, `${name}: the bar is ${got.height}px high, the floating bar ${got.float.height}px`);
  assert.ok(got.radius >= got.height / 2 - 0.5, `${name}: a corner of ${got.radius}px on a bar ${got.height}px high is not a pill`);
  assert.deepEqual(got.tally.ink, got.tally.text, `${name}: the count is not in --text`);
  assert.ok(got.tally.weight >= 600 && got.tally.wrap === 'nowrap', `${name}: the count is weight ${got.tally.weight}, ${got.tally.wrap}`);
  assert.deepEqual([got.tally.fill, got.tally.outline, got.tally.edge, got.tally.radius], ['rgba(0, 0, 0, 0)', 'none', 'none', '0px'],
    `${name}: the count draws a pill of its own`);
  for (const ink of [got.tally.contrast, ...got.inks]) assert.ok(ink >= 4.5, `${name}: a word on the bar reaches ${ink.toFixed(2)}:1`);
  assert.deepEqual(got.lines, ['true'], `${name}: the bar has ${got.lines.length} lines, or a line that a screen reader reads`);
  if (got.gaps) {
    assert.ok(Math.abs(got.gaps[0] - got.gaps[1]) <= 0.5 && STEPS.some((s) => Math.abs(got.gaps[0] - s) <= 0.5),
      `${name}: the line stands ${got.gaps[0]}px from Clear and ${got.gaps[1]}px from the first action`);
  }
  assert.ok(got.tops.every((top) => Math.abs(top - got.tops[0]) <= 1), `${name}: the controls are not on one line`);
  assert.equal(got.sideways, false, `${name}: the page scrolls sideways`);
  if (got.view <= 560) {
    assert.deepEqual([got.names[0], got.names[1], got.names.at(-1)], ['Clear', 'Status', 'More'], `${name}: the bar shows ${got.names}`);
    assert.ok(Math.abs(got.width - got.room) <= 1, `${name}: the bar is ${got.width}px in a room of ${got.room}px`);
  }
}

function checkStill(name, before, after, follows = null) {
  assert.equal(after.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${name}: layout shift ${after.cls}`);
  before.fixed.forEach(([x, y, kind], i) => {
    if (follows && kind.includes(follows)) return;
    const [x2, y2] = after.fixed[i] ?? [x, y];
    assert.ok(Math.abs(x2 - x) <= 1 && Math.abs(y2 - y) <= 1, `${name}: fixed element ${i} moved: ${JSON.stringify(before.fixed[i])} -> ${JSON.stringify(after.fixed[i])}`);
  });
  if (before.bar && after.bar) {
    assert.ok(Math.abs(after.bar[0] - before.bar[0]) <= 1 && Math.abs(after.bar[1] - before.bar[1]) <= 1, `${name}: the bar moved`);
  }
}

async function press(page, how, locator) {
  await settle(page);
  if (how === 'tap') await locator.tap();
  else await locator.click();
  await settle(page);
}

async function walkKeys(name, page) {
  const at = () => page.evaluate(readPage);
  const start = await at();
  for (let i = 0; i < 80 && (await at()).focus !== 'Clear'; i += 1) await page.keyboard.press('Tab');
  let now = await at();
  assert.equal(now.focus, 'Clear', `${name}: Tab does not reach Clear`);
  assert.deepEqual(now.ring, now.kitRing, `${name}: Clear does not wear the kit focus ring`);
  await page.keyboard.press('Tab');
  assert.equal((await at()).focus, 'Status', `${name}: Tab after Clear does not reach Status`);
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => document.querySelector('.ui-selection-bar .ui-dropdown.open .ui-dropdown__panel')?.contains(document.activeElement));
  now = await at();
  assert.ok(now.inOpen, `${name}: the focus is on ${now.focus}, not in the open list`);
  checkStill(`${name}, list open`, start, now);
  await page.keyboard.press('Escape');
  now = await at();
  assert.deepEqual([now.open, now.focus, now.count], [false, 'Status', '2 selected'], `${name}: the first Escape does not close the list alone`);
  checkStill(`${name}, list closed`, start, now);
  await page.keyboard.press('Escape');
  await page.locator('.ui-selection-bar').waitFor({ state: 'detached' });
  now = await at();
  assert.equal(now.focus, 'Select all rows on this page', `${name}: the focus is on ${now.focus} after the second Escape`);
  checkStill(`${name}, cleared`, start, now, 'ui-toast-stack');
}

async function walkPointer(name, page, how) {
  const at = () => page.evaluate(readPage);
  const start = await at();
  await press(page, how, page.getByRole('button', { name: 'Status' }));
  await page.locator('.ui-selection-bar .ui-dropdown.open').waitFor();
  checkStill(`${name}, list open`, start, await at());
  await press(page, how, page.getByRole('menuitem', { name: 'Ready' }));
  await page.locator('.ui-toast__title', { hasText: 'Status: Ready' }).waitFor();
  let now = await at();
  assert.deepEqual([now.open, now.count], [false, '2 selected'], `${name}: a pick leaves the list open or changes the selection`);
  checkStill(`${name}, picked`, start, now);
  const more = page.getByRole('button', { name: 'More' });
  if (await more.count()) {
    const hidden = await page.evaluate(() => {
      const shown = [...document.querySelectorAll('.ui-selection-bar__actions button')].map((el) => el.textContent);
      return [...document.querySelectorAll('.ui-selection-bar__measure > span')].slice(0, -2).map((el) => el.textContent).filter((label) => !shown.includes(label));
    });
    await press(page, how, more);
    const rows = await page.locator('.ui-selection-bar .ui-dropdown.open [role="menuitem"]').allTextContents();
    assert.deepEqual(rows, hidden, `${name}: More lists ${rows}, not the hidden actions by name`);
    await page.keyboard.press('Escape');
    checkStill(`${name}, More closed`, start, await at());
  }
  await press(page, how, page.getByRole('button', { name: 'Clear' }));
  await page.locator('.ui-selection-bar').waitFor({ state: 'detached' });
  checkStill(`${name}, cleared`, start, await at(), 'ui-toast-stack');
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

async function withStorybook(run) {
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
  assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
  const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
  const port = await new Promise((resolve, reject) => {
    serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
    serve.once('error', reject);
  });
  let browser = null;
  try {
    browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
    await run(browser, port);
  } finally {
    await browser?.close();
    serve.kill();
  }
}

test('the selection bar takes the floating ground and drop with no edge, a plain count and one line, on each device and theme',
  { skip: !mode && 'set SELECTION_BAR=1, or SELECTION_BAR=phone' },
  () => withStorybook(async (browser, port) => {
    for (const [device, options] of matrix(pw)) {
      assert.ok(options, `${device}: Playwright has no such device`);
      for (const theme of ['light', 'dark']) {
        for (const accent of device === 'laptop' || device === 'phone' ? ACCENTS : ['default']) {
          const { ctx, page } = await open(browser, options, port, `theme:${theme};accent:${accent}`);
          try {
            checkBar(`${device}, ${theme}, ${accent}`, await page.evaluate(readBar));
          } finally {
            await ctx.close();
          }
        }
      }
    }
  }));

test('the selection bar keeps focus, place and layout by key, by pointer and under reduced motion on each device',
  { skip: !mode && 'set SELECTION_BAR=1, or SELECTION_BAR=phone' },
  () => withStorybook(async (browser, port) => {
    for (const [device, options] of matrix(pw)) {
      assert.ok(options, `${device}: Playwright has no such device`);
      for (const [how, motion] of [['key', 'no-preference'], [options.hasTouch ? 'tap' : 'click', 'no-preference'], ['click', 'reduce']]) {
        const name = `${device}, ${how}, motion ${motion}`;
        const { ctx, page } = await open(browser, { ...options, reducedMotion: motion }, port);
        try {
          await page.addScriptTag({ path: env.UI_WEB_VITALS });
          await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
          if (how === 'key') await walkKeys(name, page);
          else await walkPointer(name, page, how);
        } finally {
          await ctx.close();
        }
      }
    }
  }));
