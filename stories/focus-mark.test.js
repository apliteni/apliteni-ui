import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.FOCUS_MARK;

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

const OFFSET = {
  field: { normal: -1, forced: 0 },
  invalid: { normal: 0, forced: 0 },
  button: { normal: 2, forced: 2 },
  inside: { normal: -2, forced: -3 },
};

const PARTS = [
  { name: 'md input', story: 'react-fields--sizes', target: '.ui-input--md', kind: 'field' },
  { name: 'lg input', story: 'react-fields--sizes', target: '.ui-input--lg', kind: 'field' },
  { name: 'sm search field', story: 'react-searchfield--small-toolbar', target: 'input.ui-input--sm[type="search"]', kind: 'field' },
  { name: 'button', story: 'react-searchfield--small-toolbar', target: '.ui-btn--primary', kind: 'button' },
  { name: 'invalid input', story: 'react-fields--invalid', target: 'input.ui-input.is-invalid', kind: 'invalid' },
  { name: 'filter chip', story: 'react-filterbar--controlled', target: '.ui-filter-bar .ui-dropdown__trigger', paint: '.ui-filter-bar__chip', kind: 'field', opens: true },
  { name: 'switch', story: 'react-switch-checkbox--switches', target: '.ui-switch input', paint: '.ui-switch__track', kind: 'button' },
  { name: 'tab', story: 'react-tabs--default', target: '.ui-tabs__tab', kind: 'inside', clicks: true },
  { name: 'table row', story: 'react-datatable--playground', target: '.ui-table tbody tr', kind: 'inside', focusable: true },
];

const readPage = ({ target, paint }) => {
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
  const part = document.querySelector(target);
  const painted = paint ? part.closest(paint) ?? part.parentElement.querySelector(paint) : part;
  const ring = getComputedStyle(painted);
  const probe = document.createElement('span');
  probe.style.color = 'var(--accent)';
  painted.parentElement.append(probe);
  const accent = getComputedStyle(probe).color;
  probe.remove();
  const box = painted.getBoundingClientRect();
  const menu = part.closest('.ui-dropdown')?.querySelector('.ui-dropdown__panel');
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
    focused: document.activeElement === part,
    visible: part.matches(':focus-visible'),
    open: part.getAttribute('aria-expanded') === 'true',
    inMenu: Boolean(menu?.contains(document.activeElement)),
    style: ring.outlineStyle,
    width: Number.parseFloat(ring.outlineWidth),
    offset: Number.parseFloat(ring.outlineOffset),
    colour: ring.outlineColor,
    accent,
    box: [box.left, box.top, box.width, box.height],
  };
};

const settled = (before, after, step) => {
  assert.equal(after.sideways, false, `${step}: the page scrolls sideways`);
  assert.ok(after.cls < 0.1, `${step}: onCLS is ${after.cls}`);
  for (const [id, [x, y]] of Object.entries(before.fixed)) {
    const now = after.fixed[id];
    if (now) assert.ok(Math.abs(now[0] - x) <= 1 && Math.abs(now[1] - y) <= 1, `${step}: a fixed element moved from ${x},${y} to ${now}`);
  }
};

async function tabTo(page, target) {
  for (let i = 0; i < 80; i += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((t) => document.activeElement === document.querySelector(t), target)) return true;
  }
  return false;
}

async function walk(browser, options, port, { theme, forced }) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC', forcedColors: forced ? 'active' : 'none' });
  const page = await ctx.newPage();
  const failures = [];
  for (const part of PARTS) {
    const step = `${part.name}, ${theme}${forced ? ', forced colours' : ''}`;
    try {
      await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${part.story}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
      await page.locator(part.target).first().waitFor({ state: 'attached' });
      await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({ path: env.UI_WEB_VITALS });
      await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
      if (part.focusable) await page.evaluate((t) => document.querySelector(t).setAttribute('tabindex', '0'), part.target);
      const rest = await page.evaluate(readPage, part);
      assert.ok(await tabTo(page, part.target), `${step}: Tab does not reach the part`);
      const focus = await page.evaluate(readPage, part);
      settled(rest, focus, step);
      assert.ok(focus.visible, `${step}: the part does not match :focus-visible`);
      assert.equal(focus.style, 'solid', `${step}: the ring is not solid`);
      assert.equal(focus.width, 2, `${step}: the ring is ${focus.width}px wide`);
      assert.equal(focus.offset, OFFSET[part.kind][forced ? 'forced' : 'normal'], `${step}: the ring offset is ${focus.offset}px`);
      if (!forced) assert.equal(focus.colour, focus.accent, `${step}: the ring is ${focus.colour}, not the accent ${focus.accent}`);
      assert.deepEqual(focus.box, rest.box, `${step}: focus moves or resizes the part`);
      if (part.opens) {
        await page.keyboard.press('ArrowDown');
        await page.waitForFunction((t) => document.querySelector(t).getAttribute('aria-expanded') === 'true', part.target);
        const open = await page.evaluate(readPage, part);
        settled(focus, open, `${step}, menu open`);
        assert.ok(open.open && open.inMenu, `${step}: the menu does not hold the focus`);
        await page.keyboard.press('Escape');
        const shut = await page.evaluate(readPage, part);
        settled(open, shut, `${step}, menu closed`);
        assert.ok(!shut.open && shut.focused && shut.visible, `${step}: Escape does not close the menu and give the ring back to the chip`);
        assert.equal(shut.offset, focus.offset, `${step}: the chip ring changes after the menu closes`);
      }
      if (part.clicks) {
        await page.evaluate(() => document.activeElement.blur());
        await page.locator(part.target).first().click();
        const pressed = await page.evaluate(readPage, part);
        settled(focus, pressed, `${step}, pointer`);
        assert.ok(pressed.focused && !pressed.visible && pressed.style === 'none', `${step}: a pointer click shows the ring`);
      }
    } catch (error) {
      failures.push(error.message);
    }
  }
  await ctx.close();
  return failures;
}

let pw;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the focus mark is one 2px accent ring on each part, in each theme and in forced colours, on each device',
  { skip: !mode && 'set FOCUS_MARK=1, or FOCUS_MARK=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS),
      'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'build Storybook first: npm run build-storybook');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    let browser;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      const failures = [];
      for (const [name, options] of matrix(pw)) {
        for (const look of [{ theme: 'light' }, { theme: 'dark' }, { theme: 'light', forced: true }, { theme: 'dark', forced: true }]) {
          failures.push(...(await walk(browser, options, port, look)).map((f) => `${name}: ${f}`));
        }
      }
      assert.deepEqual(failures, []);
    } finally {
      await browser?.close();
      serve.kill();
    }
  });
