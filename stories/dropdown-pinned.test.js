import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const mode = env.DROPDOWN_PINNED;
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const AT_ONCE = 6;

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
const RUNS = [['key', 'light', 'no-preference'], ['pointer', 'light', 'no-preference'], ['key', 'dark', 'reduce']];
const FORCED = ['key', 'dark', 'no-preference', 'active'];
const matrix = (pw) => (mode === 'phone'
  ? SIZES.slice(0, 2)
  : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);

const readPage = () => {
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
  const dd = document.querySelector('#storybook-root .ui-dropdown');
  const panel = dd.querySelector('.ui-dropdown__panel');
  const list = panel.querySelector('.ui-dropdown__list');
  const slot = panel.querySelector('.ui-dropdown__pinned');
  const pinned = slot.querySelector('[data-dd-item]');
  const active = document.activeElement;
  const fixed = {};
  window.__fixedIds ??= new Map();
  for (const el of document.querySelectorAll('body *')) {
    if (getComputedStyle(el).position !== 'fixed' || !el.getBoundingClientRect().width) continue;
    if (!window.__fixedIds.has(el)) window.__fixedIds.set(el, window.__fixedIds.size);
    fixed[window.__fixedIds.get(el)] = [el.getBoundingClientRect().left, el.getBoundingClientRect().top];
  }
  return {
    open: dd.classList.contains('open'),
    inPanel: panel.contains(active),
    onTrigger: active === dd.querySelector('.ui-dropdown__trigger'),
    onPinned: active === pinned || (active.getAttribute('aria-activedescendant') === pinned.id && pinned.classList.contains('is-active')),
    trigger: dd.querySelector('.ui-dropdown__trigger').innerText.trim(),
    rows: [...panel.querySelectorAll('.ui-dropdown__item')].filter((el) => el.getClientRects().length).map((el) => {
      const style = getComputedStyle(el);
      return {
        name: el.innerText.trim(), active: el.classList.contains('is-active'), chosen: el.classList.contains('is-selected'), hovered: el.matches(':hover'), focused: el.matches(':focus-visible'),
        edge: parseFloat(style.borderTopWidth), colour: style.borderTopColor, ground: style.backgroundColor,
        text: el.querySelector('.ui-dropdown__label').getBoundingClientRect().left,
        line: { style: style.outlineStyle, width: parseFloat(style.outlineWidth), colour: style.outlineColor, inside: -parseFloat(style.outlineOffset) - parseFloat(style.outlineWidth) },
        ring: Boolean(el.querySelector('.ui-avatar--empty')),
        mark: el.querySelector('.ui-avatar') && getComputedStyle(el.querySelector('.ui-avatar')).borderTopColor,
      };
    }),
    system: ['Highlight', 'HighlightText', 'CanvasText'].map((name) => {
      const probe = document.body.appendChild(document.createElement('i'));
      probe.style.color = name;
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    }),
    panel: box(panel), list: box(list), pinned: box(pinned),
    under: box(panel).bottom - box(pinned).bottom,
    over: box(slot).top - box(list).bottom,
    none: Boolean(panel.querySelector('.ui-dropdown__none')?.childElementCount),
    listScrolls: list.scrollHeight > list.clientHeight + 1,
    shown: [...list.querySelectorAll('[data-dd-item]')].filter((el) => el.getClientRects().length).length,
    view: document.documentElement.clientWidth,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed,
  };
};

const readMarks = () => {
  const square = [...document.querySelectorAll('#storybook-root .ui-avatar')].filter((el) => el.getClientRects().length).map((el) => {
    const r = el.getBoundingClientRect();
    return [r.width, r.height];
  });
  const starts = [...document.querySelectorAll('.ui-dropdown__trigger--ghost')].map((el) => {
    const style = getComputedStyle(el);
    const text = el.getBoundingClientRect().left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
    return el.querySelector('.ui-avatar').getBoundingClientRect().left - text;
  });
  const middles = [...document.querySelectorAll('.ui-dropdown--sm > .ui-dropdown__trigger')].map((el) => {
    const [out, mark] = [el, el.querySelector('.ui-avatar')].map((part) => part.getBoundingClientRect());
    return { height: out.height, start: mark.left - out.left, off: (mark.top + mark.bottom - out.top - out.bottom) / 2 };
  });
  const edges = [...document.querySelectorAll('.ui-dropdown__trigger--ghost')].map((el) => el.querySelector('.ui-avatar').getBoundingClientRect().left);
  const misses = [...document.querySelectorAll('.ui-dropdown__trigger--ghost, .ui-dropdown--sm > .ui-dropdown__trigger')].filter((el) => {
    const r = el.getBoundingClientRect();
    return [-21.5, 21.5].some((y) => !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 + y)));
  }).map((el) => el.innerText.trim());
  return { square, starts, middles, edges, misses, sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth };
};

const readLetters = () => {
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const paint = (el) => {
    const layers = [];
    for (let n = el; n; n = n.parentElement) layers.unshift(getComputedStyle(n).backgroundColor);
    for (const colour of ['#fff', ...layers]) { pen.fillStyle = colour; pen.fillRect(0, 0, 1, 1); }
    const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  };
  return [...document.querySelectorAll('#storybook-root .ui-avatar--logo:not(:has(> img.is-loaded))')]
    .filter((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((el) => {
      const [mark, ground] = [paint(el), paint(el.parentElement)];
      return { inPanel: Boolean(el.closest('.ui-dropdown__panel')), ratio: Math.max(mark, ground) / Math.min(mark, ground) };
    });
};

async function open(browser, options, [, theme, motion, forced = 'none'], port, story) {
  const ctx = await browser.newContext({ ...options, reducedMotion: motion, colorScheme: theme, forcedColors: forced, timezoneId: 'UTC' });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/iframe.html?id=react-dropdown-pinned--${story}&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
  await page.locator('#storybook-root .ui-dropdown').first().waitFor();
  await page.addScriptTag({ path: env.UI_WEB_VITALS });
  await page.addScriptTag({ content: `(() => { const shared = window.axe; ${AXE}; window.__axe = window.axe; if (shared) window.axe = shared; })();` });
  await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
  return { ctx, page };
}

const settle = (page) => page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.allSettled(document.getAnimations().map((move) => move.finished));
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
});

function cursor({ rows, system: [highlight, highlightText, canvasText] }, what, forced) {
  for (const row of rows) {
    assert.ok(Math.abs(row.text - rows[0].text) <= 0.5, `${what}: the text of ${row.name} moved to ${row.text}px`);
    const edge = row.active ? 2 : Number(row.hovered);
    assert.equal(row.edge, forced ? edge : 0, `${what}: ${row.name} has a ${row.edge}px edge`);
    if (!forced) continue;
    if (row.active) assert.equal(row.colour, highlight, `${what}: the edge of ${row.name}`);
    assert.equal(row.ground === highlight, row.chosen, `${what}: the ground of ${row.name} is ${row.ground}`);
    const { style, width, colour, inside } = row.line;
    if (row.active && row.chosen) assert.ok(style === 'solid' && width === 2 && colour === highlightText && inside >= 1, `${what}: the cursor on ${row.name} is ${JSON.stringify(row.line)}`);
    else if (!row.focused) assert.equal(style, 'none', `${what}: ${row.name} has a cursor line`);
    if (row.mark && !(row.ring && !row.chosen)) assert.equal(row.mark, row.chosen ? highlightText : canvasText, `${what}: the edge of the mark of ${row.name}`);
  }
}

function stepper(page, name) {
  const forced = name.includes(FORCED.join(' '));
  let rest = null;
  return async (step, { shown = true, pinned } = {}) => {
    await settle(page);
    const now = await page.evaluate(readPage);
    const what = `${name}, ${step}`;
    rest ??= now;
    assert.equal(now.open, shown, `${what}: the panel is ${now.open ? 'open' : 'shut'}`);
    assert.equal(now.sideways, false, `${what}: the page scrolls sideways`);
    assert.ok(now.cls < 0.1, `${what}: layout shift ${now.cls}`);
    for (const [id, [x, y]] of Object.entries(rest.fixed)) {
      const got = now.fixed[id];
      assert.ok(!got || (Math.abs(got[0] - x) <= 1 && Math.abs(got[1] - y) <= 1), `${what}: fixed element ${id} moved`);
    }
    if (!shown) { assert.ok(now.onTrigger, `${what}: the focus is not on the trigger`); return now; }
    assert.ok(now.inPanel, `${what}: the focus left the panel`);
    cursor(now, what, forced);
    assert.ok(now.panel.left >= 0 && now.panel.right <= now.view, `${what}: the panel leaves the view`);
    assert.ok(now.pinned.top >= now.list.bottom && now.pinned.bottom <= now.panel.bottom,
      `${what}: the pinned row ${JSON.stringify(now.pinned)} is not whole under the list ${JSON.stringify(now.list)} in ${JSON.stringify(now.panel)}`);
    assert.ok(Math.abs(now.under - 6) <= 0.5, `${what}: the pinned row stands ${now.under}px from the panel edge, not 6px`);
    if (!now.none) assert.ok(Math.abs(now.over - 5) <= 0.5, `${what}: the line stands ${now.over}px under the list, not 5px`);
    if (pinned !== undefined) assert.equal(now.onPinned, pinned, `${what}: the pinned row is ${now.onPinned ? '' : 'not '}active`);
    return now;
  };
}

async function clean(page, name) {
  const found = await page.evaluate(async () => (await window.__axe.run('#storybook-root')).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`));
  assert.deepEqual(found, [], `${name}: axe`);
}

const reopen = (page, how, coarse) => {
  const trigger = page.locator('.ui-dropdown__trigger');
  if (how === 'key') return trigger.press('ArrowDown');
  return coarse ? trigger.tap() : trigger.click();
};
const pick = (page, how, coarse, key) => {
  if (how === 'key') return page.keyboard.press(key);
  const row = page.locator('.ui-dropdown__pinned [data-dd-item]');
  return coarse ? row.tap() : row.click();
};

async function search(page, name, how, coarse) {
  const step = stepper(page, name);
  await page.locator('.ui-dropdown__search-input').focus();
  await step('load', { pinned: false });
  await clean(page, `${name}, load`);
  await page.keyboard.press('Escape');
  await step('Escape', { shown: false });
  for (const [text, shown] of [['', 6], ['jordan', 1], ['zz', 0]]) {
    await reopen(page, how, coarse);
    await step(`open for "${text}"`, { pinned: false });
    await page.keyboard.type(text);
    await page.keyboard.press(shown ? 'ArrowUp' : 'ArrowDown');
    if (!text) for (let at = (await page.evaluate(readPage)).onPinned; !at; at = (await page.evaluate(readPage)).onPinned) await page.keyboard.press('ArrowUp');
    const now = await step(`"${text}", arrow`, { pinned: true });
    assert.equal(now.shown, shown, `${name}: "${text}" shows ${now.shown} list rows`);
    await clean(page, `${name}, "${text}"`);
    await pick(page, how, coarse, text ? 'Enter' : ' ');
    const after = await step(`"${text}", pick`, { shown: false });
    assert.equal(after.trigger, 'Nobody', `${name}: the trigger shows ${after.trigger}`);
    if (text === 'zz') break;
    await reopen(page, how, coarse);
    const chosen = await step(`"${text}", open after the pick`);
    assert.ok(chosen.rows.some((row) => row.name === 'Nobody' && row.chosen && row.ring), `${name}: Nobody is not the chosen row with a dashed ring`);
    await page.locator('.ui-dropdown__list [data-dd-item]').first().click();
    await step('a list row', { shown: false });
  }
}

async function plain(page, name, how, coarse) {
  const step = stepper(page, name);
  await page.locator('.ui-dropdown__trigger').click();
  await page.keyboard.press('Escape');
  await reopen(page, how, coarse);
  const now = await step('open');
  assert.ok(now.listScrolls, `${name}: the list does not scroll`);
  await clean(page, `${name}, open`);
  await page.keyboard.press('End');
  await step('End', { pinned: true });
  await page.keyboard.press('ArrowDown');
  await step('ArrowDown', { pinned: false });
  await page.keyboard.press('ArrowUp');
  await step('ArrowUp', { pinned: true });
  await pick(page, how, coarse, ' ');
  const after = await step('pick', { shown: false });
  assert.equal(after.trigger, 'No row', `${name}: the trigger shows ${after.trigger}`);
}

async function several(page, name, how, coarse) {
  const step = stepper(page, name);
  await page.locator('.ui-dropdown__search-input').focus();
  await step('load');
  for (const person of ['Avery Example', 'Jordan Okafor', 'Mia Chen']) {
    for (let at = 0; at < 8 && !(await page.locator('.ui-dropdown__item.is-active', { hasText: person }).count()); at++) await page.keyboard.press('ArrowDown');
    const { rows } = await step(`cursor on ${person}`, { pinned: false });
    assert.equal(rows.filter((row) => row.chosen).length, 3, `${name}: three rows are not chosen`);
    assert.deepEqual(rows.filter((row) => row.active).map((row) => [row.name, row.chosen]), [[person, true]], `${name}: the cursor row`);
  }
  await clean(page, `${name}, cursor on a chosen row`);
  if (how === 'key') await page.keyboard.press('Enter');
  else await page.getByRole('option', { name: 'Mia Chen' })[coarse ? 'tap' : 'click']();
  const { rows } = await step('clear Mia Chen', { pinned: false });
  assert.deepEqual(rows.filter((row) => row.chosen).map((row) => row.name), ['Avery Example', 'Jordan Okafor'], `${name}: the rows that stay chosen`);
  await page.keyboard.press('Escape');
  await step('Escape', { shown: false });
}

async function letters(page, name, count, inPanel) {
  await settle(page);
  const found = (await page.evaluate(readLetters)).filter((mark) => mark.inPanel === inPanel);
  assert.equal(found.length, count, `${name}: ${found.length} letter logos`);
  for (const { ratio } of found) assert.ok(ratio >= 1.1, `${name}: the square of a letter logo is ${ratio.toFixed(3)}:1`);
}

async function grounds(page, name, coarse) {
  if (await page.locator('.ui-dropdown.open').count()) {
    await letters(page, `${name}, panel`, 2, true);
    for (const row of ['Formcraft', 'Shiftboard']) {
      if (coarse) break;
      await page.getByRole('option', { name: row }).hover();
      await letters(page, `${name}, pointer on ${row}`, 2, true);
    }
    await page.keyboard.press('Escape');
    await settle(page);
  }
  const trigger = page.locator('.ui-dropdown__trigger', { hasText: 'Formcraft' });
  if (!(await trigger.count())) return;
  await letters(page, `${name}, trigger at rest`, 1, false);
  if (!coarse) {
    await trigger.hover();
    await letters(page, `${name}, pointer on the trigger`, 1, false);
    await page.mouse.down();
    await letters(page, `${name}, pressed trigger`, 1, false);
    await page.mouse.up();
  } else await trigger.tap();
  await page.locator('.ui-dropdown.open').waitFor();
  await letters(page, `${name}, open trigger`, 1, false);
  await page.keyboard.press('Escape');
}

async function marks(page, name, how, coarse) {
  await settle(page);
  const now = await page.evaluate(readMarks);
  assert.ok(now.square.length >= 3, `${name}: ${now.square.length} marks`);
  for (const size of now.square) assert.deepEqual(size, [24, 24], `${name}: a mark is ${size.join('x')}`);
  for (const start of now.starts) assert.ok(Math.abs(start) <= 0.5, `${name}: a ghost mark starts ${start}px from the text edge`);
  for (const { height, start, off } of now.middles) {
    assert.deepEqual([height, start], [32, 4], `${name}: a small trigger is ${height}px high with its mark ${start}px in`);
    assert.ok(Math.abs(off) <= 0.5, `${name}: a mark is ${off}px off the centre of its small trigger`);
  }
  assert.ok(Math.max(0, ...now.edges) - Math.min(...now.edges, Infinity) <= 0.5, `${name}: the ghost marks start at ${now.edges}`);
  if (coarse) assert.deepEqual(now.misses, [], `${name}: a trigger has no 44px tap layer`);
  assert.equal(now.sideways, false, `${name}: the page scrolls sideways`);
  await clean(page, name);
  await grounds(page, name, coarse);
}

const STORIES = { 'pinned-row': search, 'pinned-row-without-search': plain, 'several-people': several, 'product-logos': marks, 'letter-logo-chosen': marks, 'small-marks': marks, 'ghost-marks': marks };

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }

test('the pinned row is reached and picked on each device, stays under the list, and each mark is square and starts on the text edge of a ghost trigger',
  { skip: !mode && 'set DROPDOWN_PINNED=1, or DROPDOWN_PINNED=phone' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    const todo = matrix(pw).flatMap(([device, options]) => {
      assert.ok(options, `${device}: Playwright has no such device`);
      return [
        ...RUNS.flatMap((run) => Object.keys(STORIES).map((story) => ({ device, options, run, story }))),
        ...['pinned-row', 'pinned-row-without-search', 'several-people'].map((story) => ({ device, options, run: FORCED, story })),
      ];
    });
    const planned = todo.length;
    let walked = 0;
    let browser = null;
    try {
      browser = await pw.chromium.launch({ executablePath: env.UI_CHROME });
      const work = async () => {
        for (let job = todo.shift(); job; job = todo.shift()) {
          const { device, options, run, story } = job;
          const { ctx, page } = await open(browser, options, run, port, story);
          page.setDefaultTimeout(10000);
          try {
            await STORIES[story](page, `${device}, ${run.join(' ')}, ${story}`, run[0], Boolean(options.hasTouch));
            walked += 1;
          } finally {
            await ctx.close();
          }
        }
      };
      await Promise.all(Array.from({ length: AT_ONCE }, work));
    } finally {
      await browser?.close();
      serve.kill();
    }
    assert.equal(walked, planned, 'a device was not walked');
  });
