import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.DROPDOWN_READOUT;
const STORY = 'react-dropdown-width--cut-options';
const KINDS = ['menu', 'select', 'multiple', 'search'];
const DROPDOWN = '#storybook-root .ui-dropdown';
const OPEN_ROWS = [
  { kind: 'popover', story: 'react-popover--full-ink-when-opened', root: '#storybook-root .ui-popover', focus: '.ui-popover__panel' },
  { kind: 'query', story: 'showcases-tasks--search-values', root: '#storybook-root .ui-query__anchor', focus: 'input', shiftsAtLoad: true },
];
const STORIES = [KINDS.map((kind) => ({ kind })), ...OPEN_ROWS.map((part) => [part])];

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
const AT_ONCE = 8;
const TIP_GAP = 8;
const EVERY_LOOK = ['phone', 'phone landscape', 'tablet', 'laptop'];
const DEVICES = ['Galaxy Z Fold 7', 'Galaxy Z Fold 7 Cover', 'Galaxy Z Flip 7', 'Galaxy Z Flip 7 Cover'];
const LOOKS = [
  ['light', {}],
  ['dark', { reducedMotion: 'reduce' }],
  ['light', { forcedColors: 'active' }],
];

const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = ([root, at]) => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
  const dd = document.querySelectorAll(root)[at];
  const trigger = dd.querySelector('.ui-dropdown__trigger');
  const panel = dd.querySelector('.ui-dropdown__panel');
  const list = dd.querySelector('.ui-dropdown__list, .ui-popover__body') ?? panel;
  const tip = document.querySelector('[role="tooltip"]');
  const active = document.activeElement;
  const items = [...panel.querySelectorAll('.ui-dropdown__item')];
  const current = items.findIndex((row) => row.contains(active) || row.classList.contains('is-active'));
  const top = panel.getBoundingClientRect().top - (list === panel ? panel.scrollTop : 0);
  const fixed = {};
  window.__fixedIds ??= new Map();
  for (const el of document.querySelectorAll('body *')) {
    if (el === tip || getComputedStyle(el).position !== 'fixed' || !el.getBoundingClientRect().width) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, window.__fixedIds.size);
    fixed[window.__fixedIds.get(el)] = [el.getBoundingClientRect().left, el.getBoundingClientRect().top];
  }
  return {
    open: dd.classList.contains('open'),
    panel: [panel.offsetWidth, panel.offsetHeight, list.scrollHeight],
    rows: items.map((row) => {
      const r = row.getBoundingClientRect();
      return [r.top - top + (list === panel ? 0 : list.scrollTop), r.height, r.width];
    }),
    cut: items.map((row) =>
      [...row.querySelectorAll('.ui-dropdown__label, .ui-dropdown__desc')].some((line) => line.scrollWidth > line.clientWidth)),
    tip: tip && { text: [...tip.children].map((el) => el.textContent), box: box(tip) },
    boxes: items.map(box),
    clear: [trigger, dd.querySelector('.ui-dropdown__search'), dd.querySelector('.ui-input-group')].filter(Boolean).map(box),
    view: [document.documentElement.clientWidth, document.documentElement.clientHeight],
    onTrigger: active === trigger,
    onField: Boolean(active?.matches('.ui-dropdown__search-input, .ui-input-group input')),
    onRow: items.indexOf(active),
    current,
    titles: panel.querySelectorAll('[title]:not(.ui-btn)').length,
    value: trigger?.textContent ?? dd.querySelector('input').value,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
  };
};

const TOUCH = { down: 'touchStart', up: 'touchEnd' };

function walker(page, client, { kind, root: scope = DROPDOWN, focus, shiftsAtLoad }, name) {
  const at = scope === DROPDOWN ? KINDS.indexOf(kind) : 0;
  const dd = page.locator(scope).nth(at);
  const row = (i) => dd.locator('.ui-dropdown__item').nth(i);
  const settled = () => dd.locator('.ui-dropdown__panel').evaluate(async (panel) => {
    await Promise.allSettled(panel.getAnimations().map((move) => move.finished));
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  const read = async () => { await settled(); return page.evaluate(readPage, [scope, at]); };
  let rest = null;
  let loadShift = 0;

  async function check(step, { open = true, full = null, give = 0, option } = {}) {
    const now = await read();
    const what = `${name}, ${kind}, ${step}`;
    assert.equal(now.open, open, `${what}: the panel is ${now.open ? 'open' : 'shut'}`);
    assert.equal(now.sideways, false, `${what}: the page scrolls sideways`);
    assert.ok(now.cls - loadShift < 0.1, `${what}: layout shift ${now.cls - loadShift}`);
    assert.equal(now.titles, 0, `${what}: an option keeps a native title`);
    if (rest) {
      for (const [id, [x, y]] of Object.entries(rest.fixed)) {
        const got = now.fixed[id];
        assert.ok(!got || (Math.abs(got[0] - x) <= 1 && Math.abs(got[1] - y) <= 1), `${what}: fixed element ${id} moved`);
      }
    }
    if (open && rest) {
      assert.ok(now.panel.every((n, i) => Math.abs(n - rest.panel[i]) <= give), `${what}: the panel went from ${rest.panel} to ${now.panel}`);
      now.rows.forEach((got, i) => got.forEach((n, j) => assert.ok(Math.abs(n - rest.rows[i][j]) < 0.02,
        `${what}: option ${i} went from ${rest.rows[i]} to ${got}`)));
    }
    if (!full) { assert.equal(now.tip, null, `${what}: a readout shows ${now.tip?.text}`); return now; }
    assert.ok(now.tip, `${what}: no readout`);
    assert.deepEqual(now.tip.text, full, `${what}: the readout does not hold the full text`);
    const { left, top, right, bottom } = now.tip.box;
    assert.ok(left >= 0 && top >= 0 && right <= now.view[0] && bottom <= now.view[1], `${what}: the readout leaves the view, ${JSON.stringify(now.tip.box)}`);
    const item = now.boxes[option ?? now.current];
    const gap = Math.max(top - item.bottom, item.top - bottom);
    const atEdge = top <= TIP_GAP + 0.5 || bottom >= now.view[1] - TIP_GAP - 0.5;
    assert.ok(atEdge || Math.abs(gap - TIP_GAP) <= 0.5, `${what}: the readout is ${gap}px from the option, not ${TIP_GAP}px`);
    const clears = (from, to) => (box) => from >= box.bottom || to <= box.top || left >= box.right || right <= box.left;
    for (const box of now.clear) {
      assert.ok(clears(top, bottom)(box), `${what}: the readout ${JSON.stringify(now.tip.box)} covers ${JSON.stringify(box)}`);
    }
    const end = item.top - TIP_GAP;
    const start = end - (bottom - top);
    const roomAbove = start >= TIP_GAP && now.clear.every(clears(start, end));
    assert.equal(bottom <= item.top, roomAbove, `${what}: the readout is ${roomAbove ? 'not above an option with room' : 'above an option with no room'} above it`);
    return now;
  }

  const texts = (i) => row(i).evaluate((el) => [...el.querySelectorAll('.ui-dropdown__label, .ui-dropdown__desc')].map((line) => {
    const copy = line.cloneNode(true);
    copy.querySelectorAll('.ui-sr').forEach((hidden) => hidden.remove());
    return copy.textContent;
  }));
  const tip = page.locator('[role="tooltip"]');
  const shows = () => tip.waitFor();
  async function rested() {
    rest = null;
    rest = await check('open');
    assert.ok(rest.cut.some(Boolean) && rest.cut.some((cut) => !cut), `${name}, ${kind}: the story needs a cut and an uncut option`);
    return rest;
  }

  async function withNoWait() {
    await dd.locator('.ui-dropdown__trigger').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await check('ArrowDown 2 times with no wait', { full: await texts(1) });
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await check('second Escape', { open: false });
  }

  async function byKey() {
    if (focus) { await openRowByKey(); return; }
    await withNoWait();
    await dd.locator('.ui-dropdown__trigger').focus();
    await page.keyboard.press('ArrowDown');
    await rested();
    for (let i = 1; i < rest.rows.length; i += 1) {
      await page.keyboard.press('ArrowDown');
      const now = await check(`ArrowDown to option ${i}`, { full: rest.cut[i] ? await texts(i) : null });
      assert.equal(now.current, i, `${name}, ${kind}: ArrowDown went to option ${now.current}, not ${i}`);
      assert.ok(kind === 'search' ? now.onField : now.onRow === i, `${name}, ${kind}: the focus is not where the keys need it`);
    }
    while (!rest.cut[(await read()).current]) await page.keyboard.press('ArrowUp');
    const { current } = await check('ArrowUp', { full: await texts((await read()).current) });
    await page.keyboard.press('Escape');
    const kept = await check('first Escape');
    assert.equal(kept.current, current, `${name}, ${kind}: the first Escape moved the option`);
    await page.keyboard.press('Escape');
    const shut = await check('second Escape', { open: false });
    assert.ok(shut.onTrigger, `${name}, ${kind}: the second Escape does not give the focus to the trigger`);
    if (kind !== 'search') return;
    await page.keyboard.press('ArrowDown');
    await page.keyboard.type('software');
    rest = null;
    await check('typing');
    await page.keyboard.press('ArrowDown');
    const found = await read();
    await check('ArrowDown after typing', { full: await texts(found.current) });
    await page.keyboard.press('Enter');
    const picked = await check('Enter', { open: false });
    assert.equal(picked.value, (await texts(found.current))[0], `${name}: Enter does not pick the option`);
  }

  async function openRowByKey() {
    if (shiftsAtLoad) loadShift = (await read()).cls;
    await dd.locator(focus).focus();
    await rested();
    const cut = rest.cut.indexOf(true);
    for (let i = 0; i <= rest.rows.length * 3 && (await read()).current !== cut; i += 1) await page.keyboard.press('ArrowDown');
    await check('ArrowDown', { full: await texts(cut) });
    await page.keyboard.press('Escape');
    assert.equal((await check('first Escape')).current, cut, `${name}, ${kind}: the first Escape moved the option`);
    await page.keyboard.press('Escape');
    if (kind === 'query') { await dd.locator('.ui-dropdown__panel').waitFor({ state: 'detached' }); return; }
    assert.ok((await check('second Escape', { open: false })).onTrigger, `${name}, ${kind}: the second Escape does not give the focus to the trigger`);
  }

  async function openRowByPointer() {
    if (shiftsAtLoad) loadShift = (await read()).cls;
    await rested();
    const cut = rest.cut.indexOf(true);
    await row(cut).scrollIntoViewIfNeeded();
    if (client) await finger('down', cut);
    else await row(cut).locator('.ui-dropdown__main').hover();
    await shows();
    await check(client ? 'hold' : 'hover', { full: await texts(cut), option: cut });
    if (client) {
      await finger('up');
      const now = await check('lift', { full: await texts(cut), option: cut });
      assert.equal(now.value, rest.value, `${name}, ${kind}: a long press picks the option`);
    }
    await page.keyboard.press('Escape');
    await check('first Escape');
  }

  async function picks(cut) {
    const now = await check('pick', { option: cut, give: 1, open: kind === 'multiple', full: kind === 'multiple' && !client ? await texts(cut) : null });
    if (kind === 'multiple') {
      assert.equal(await row(cut).getAttribute('aria-checked'), 'true', `${name}: the pick does not check the option`);
      await page.keyboard.press('Escape');
      if (!client) await page.keyboard.press('Escape');
      await check('Escape after the pick', { open: false });
    } else if (kind !== 'menu') assert.equal(now.value, (await texts(cut))[0], `${name}, ${kind}: the pick does not reach the trigger`);
  }

  async function byMouse() {
    if (focus) { await openRowByPointer(); return; }
    await dd.locator('.ui-dropdown__trigger').click();
    await rested();
    const cut = rest.cut.indexOf(true);
    const plain = rest.cut.indexOf(false);
    for (const i of rest.cut.keys()) {
      await row(i).hover();
      if (rest.cut[i]) await shows();
      await check(`hover option ${i}`, { option: i, full: rest.cut[i] ? await texts(i) : null });
    }
    await row(plain).hover();
    await check('leave');
    await row(cut).hover();
    await shows();
    await page.keyboard.press('Escape');
    await check('first Escape');
    await page.keyboard.press('Escape');
    const shut = await check('second Escape', { open: false });
    assert.ok(shut.onTrigger, `${name}, ${kind}: the second Escape does not give the focus to the trigger`);
    await dd.locator('.ui-dropdown__trigger').click();
    await rested();
    await row(cut).hover();
    await shows();
    await page.mouse.down();
    await check('press', { option: cut, full: await texts(cut) });
    await page.mouse.up();
    await picks(cut);
  }

  async function finger(type, i) {
    const box = i === undefined ? null : await row(i).boundingBox();
    await client.send('Input.dispatchTouchEvent', { type: TOUCH[type],
      touchPoints: box ? [{ x: box.x + box.width / 3, y: box.y + box.height / 2 }] : [] });
  }

  async function byTouch() {
    if (focus) { await openRowByPointer(); return; }
    await dd.locator('.ui-dropdown__trigger').tap();
    await rested();
    for (const i of rest.cut.keys()) {
      if (!rest.cut[i]) continue;
      await row(i).scrollIntoViewIfNeeded();
      await settled();
      await finger('down', i);
      await shows();
      await check(`hold option ${i}`, { option: i, full: await texts(i) });
      await finger('up');
      const now = await check(`lift from option ${i}`, { option: i, full: await texts(i) });
      assert.equal(now.value, rest.value, `${name}, ${kind}: a long press picks the option`);
    }
    await page.keyboard.press('Escape');
    await check('first Escape');
    const cut = rest.cut.indexOf(true);
    await row(cut).scrollIntoViewIfNeeded();
    await settled();
    await finger('down', cut);
    await shows();
    await finger('up');
    await row(cut).tap();
    await picks(cut);
  }

  return { byKey, byPointer: client ? byTouch : byMouse };
}

async function open(browser, options, theme, port, { story = STORY, root: scope = DROPDOWN }) {
  const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=${story}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
  await page.locator(scope).first().waitFor();
  await page.evaluate(() => Promise.all([...document.fonts].map((font) => font.load())));
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page, client: options.hasTouch ? await ctx.newCDPSession(page) : null };
}

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('a cut option keeps its height and shows its full text in a readout, by key and by pointer, in the menu, the select, the multiple select, the search panel, a popover row and a query suggestion',
  { skip: !mode && 'set DROPDOWN_READOUT=1, or DROPDOWN_READOUT=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    const browsers = [];
    let walked = 0;
    let planned = 0;
    try {
      const runs = matrix(pw).flatMap(([device, options]) => {
        assert.ok(options, `${device}: Playwright has no such device`);
        const looks = EVERY_LOOK.includes(device) ? LOOKS : LOOKS.slice(0, 1);
        return looks.flatMap(([theme, look]) => ['byPointer', 'byKey'].flatMap((how) => STORIES.map((parts) => ({ device, options, theme, look, how, parts }))));
      }).sort((a, b) => b.parts.length - a.parts.length);
      planned = runs.reduce((sum, { parts }) => sum + parts.length, 0);
      const work = async () => {
        const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
        browsers.push(browser);
        for (let run = runs.shift(); run; run = runs.shift()) {
          const { device, options, theme, look, how, parts } = run;
          const name = `${device}, ${how}, ${theme} ${Object.values(look)}`;
          const { ctx, page, client } = await open(browser, { ...options, ...look }, theme, port, parts[0]);
          try {
            for (const part of parts) {
              await walker(page, client, part, name)[how]();
              walked += 1;
            }
          } finally {
            await ctx.close();
          }
        }
      };
      await Promise.all(Array.from({ length: AT_ONCE }, work));
    } finally {
      await Promise.all(browsers.map((browser) => browser.close()));
      serve.kill();
    }
    assert.ok(planned >= matrix(pw).length * 2 * (KINDS.length + OPEN_ROWS.length), 'a device was not planned');
    assert.equal(walked, planned, 'a device was not walked');
  });
