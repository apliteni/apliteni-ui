import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { colourOf, composite, tokensFor } from './lib/contrast.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const css = [...readFileSync(path.join(root, 'src/index.css'), 'utf8').matchAll(/@import "(.+?)";/g)]
  .map(([, file]) => readFileSync(path.join(root, 'src', file), 'utf8')).join('\n');
const evidence = path.join(root, 'ui-evidence/report.json');
const mode = env.MONTH_TINTS;
const skip = !mode && 'set MONTH_TINTS=1, or MONTH_TINTS=phone';
const STEPS = ['--heat-1', '--heat-2', '--heat-3'];

let pw = null;
try { pw = await import(env.UI_PLAYWRIGHT || 'playwright'); } catch { pw = null; }
const launch = () => {
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  return pw.chromium.launch({ headless: true, ...(env.UI_CHROME ? { executablePath: env.UI_CHROME } : {}) });
};

const LOOKS = [
  ['a row table', 'ui-table--hover', '--surface-3'],
  ['a dense table', 'ui-table--hover ui-table--dense', '--surface-2'],
  ['a dense zebra table', 'ui-table--hover ui-table--dense ui-table--zebra', '--surface-2'],
  ['a dense table in a scroll region', 'ui-table--hover ui-table--dense', '--surface-2', true],
];
const fixture = (classes, scroll) => {
  const row = `<tr><td>Fee</td>${STEPS.map((step) => `<td class="${step.slice(2)}">&nbsp;</td>`).join('')}<td>&nbsp;</td></tr>`;
  const table = `<table class="ui-table ${classes}"><tbody>${row}${row}${row}</tbody></table>`;
  return scroll ? `<div class="ui-table-scroll">${table}</div>` : table;
};
const PAINTS = {
  shadow: (step) => `box-shadow: inset 0 0 0 100vmax var(${step})`,
  image: (step) => `background-image: linear-gradient(var(${step}), var(${step}))`,
};

async function pixel(page, cell) {
  const box = await cell.boundingBox();
  const shot = await page.screenshot({ clip: { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2), width: 1, height: 1 } });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas').getContext('2d');
    canvas.drawImage(image, 0, 0);
    return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, shot.toString('base64'));
}

async function wrongTints(browser, paint) {
  const wrong = [];
  let read = 0;
  for (const theme of ['light', 'dark']) {
    const vars = tokensFor(theme);
    for (const [name, classes, fill, scroll] of LOOKS) {
      const page = await browser.newPage();
      const own = STEPS.map((step) => `.${step.slice(2)} { ${PAINTS[paint](step)}; }`).join('\n');
      await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}\n${own}</style></head><body>${fixture(classes, scroll)}</body></html>`);
      const cells = page.locator('tbody tr:nth-child(2) td');
      await cells.first().hover();
      for (const [i, step] of STEPS.entries()) {
        const want = composite(colourOf(`var(${step})`, vars), colourOf(`var(${fill})`, vars));
        const got = await pixel(page, cells.nth(i + 1));
        read += 1;
        if (got.some((channel, c) => Math.abs(channel - want[c]) > 2)) wrong.push(`${theme}: ${step} on a hovered row of ${name} is ${got}, not ${want.slice(0, 3).map(Math.round)}`);
      }
      await page.close();
    }
  }
  assert.equal(read, 2 * LOOKS.length * STEPS.length, 'a step was not read on each table look');
  return wrong;
}

test('each month tint stays above the row hover fill in every table look, and a background image does not', { skip }, async () => {
  const browser = await launch();
  try {
    assert.deepEqual(await wrongTints(browser, 'shadow'), []);
    assert.ok((await wrongTints(browser, 'image')).length > 0, 'the check did not refuse a tint that the row hover erases');
  } finally {
    await browser.close();
  }
});

const touch = { hasTouch: true, isMobile: true, deviceScaleFactor: 3 };
const SIZES = [
  ['phone', { viewport: { width: 390, height: 844 }, ...touch }],
  ['phone landscape', { viewport: { width: 844, height: 390 }, ...touch }],
  ['tablet', { viewport: { width: 820, height: 1180 }, ...touch, deviceScaleFactor: 2 }],
  ['tablet landscape', { viewport: { width: 1180, height: 820 }, ...touch, deviceScaleFactor: 2 }],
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
const matrix = () => (mode === 'phone' ? SIZES.slice(0, 2) : [...SIZES, ...DEVICES.map((name) => [name, pw.devices[name]])]);
const RUNS = [
  ['key, light', 'light', {}],
  ['pointer, dark', 'dark', {}],
  ['key, dark, reduced motion, forced colours', 'dark', { reducedMotion: 'reduce', forcedColors: 'active' }],
];

const readPage = () => {
  const card = document.querySelector('.gdt-months');
  const table = card.querySelector('.ui-table');
  const frame = table.closest('.ui-table-scroll');
  const probe = document.createElement('i');
  probe.style.forcedColorAdjust = 'none';
  card.append(probe);
  const paint = (value) => { probe.style.background = value; return getComputedStyle(probe).backgroundColor; };
  const shade = (name) => { probe.style.boxShadow = `inset 0 0 0 100vmax var(${name})`; return getComputedStyle(probe).boxShadow; };
  const size = (name) => { probe.style.fontSize = `var(${name})`; return getComputedStyle(probe).fontSize; };
  const steps = ['heat-1', 'heat-2', 'heat-3'];
  const fills = { selected: paint('var(--selected-fill)'), hover: paint('var(--surface-2)'), highlight: paint('Highlight') };
  const inks = { selected: paint('var(--selected-ink)'), highlight: paint('HighlightText'), body: paint('var(--text)') };
  const wantedTints = steps.map((name) => shade(`--${name}`));
  const smallRank = size('--text-sm');
  probe.remove();
  const cell = (mark) => {
    const el = table.querySelector(`td:has(> .gdt-${mark})`);
    const s = getComputedStyle(el);
    return { fill: s.backgroundColor, ink: getComputedStyle(el.firstElementChild).color, shadow: s.boxShadow };
  };
  const pickedRow = table.querySelector('tr:has(.gdt-picked)');
  const px = (n) => Math.round(n * 100) / 100;
  const textOf = (el) => { const range = document.createRange(); range.selectNodeContents(el); return range.getBoundingClientRect(); };
  const normal = table.cloneNode(true);
  normal.classList.remove('ui-table--dense');
  frame.after(normal);
  const normalSize = getComputedStyle(normal.querySelector('td')).fontSize;
  normal.remove();
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    cls: window.__cls ?? 0,
    fixed: [...document.querySelectorAll('body *')].filter((el) => getComputedStyle(el).position === 'fixed' && el.getClientRects().length)
      .map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top]; }),
    fills,
    inks,
    tints: steps.map((mark) => cell(mark).shadow),
    wantedTints,
    picked: cell('picked'),
    pickedRow: { hovered: pickedRow.matches(':hover'), fill: getComputedStyle(pickedRow.cells[0]).backgroundColor },
    held: getComputedStyle(table.querySelector('tr:has(.gdt-hovering) > td')).backgroundColor,
    overflows: frame.scrollWidth > frame.clientWidth + 1,
    scrolled: frame.scrollLeft,
    focused: document.activeElement === frame,
    tableWidth: table.offsetWidth,
    frameWidth: frame.clientWidth,
    frameScrolls: ['auto', 'scroll'].includes(getComputedStyle(frame).overflowX),
    density: { cells: [...new Set([...table.querySelectorAll('td')].map((el) => getComputedStyle(el).fontSize))], smallRank, normalSize },
    units: [...card.querySelectorAll('.ui-value__unit')].filter((el) => el.getClientRects().length).map((el) => {
      const s = getComputedStyle(el);
      return { text: el.textContent, ink: s.color, size: s.fontSize, labelSize: getComputedStyle(el.parentElement).fontSize };
    }),
    columns: [...table.tHead.rows[0].cells].map((head, i) => {
      const cells = [...table.rows].map((row) => {
        const el = row.cells[i];
        const s = getComputedStyle(el);
        const text = textOf(el);
        return {
          text: el.textContent,
          align: s.textAlign,
          numerals: s.fontVariantNumeric,
          gap: px(el.getBoundingClientRect().right - parseFloat(s.paddingRight) - text.right),
          need: text.width + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight),
        };
      });
      return {
        label: head.textContent,
        width: px(head.getBoundingClientRect().width),
        need: px(Math.max(...cells.map((c) => c.need))),
        cells: cells.map(({ need, ...rest }) => rest),
      };
    }),
  };
};

function rulesOf(now) {
  const months = now.columns.slice(1);
  return {
    surface: { value: { tints: now.tints, tokens: now.wantedTints },
      pass: new Set(now.tints).size === 3 && now.tints.every((tint, i) => tint === now.wantedTints[i]) },
    'selected-fill': { value: { ...now.picked, token: now.fills.selected },
      pass: now.picked.fill === now.fills.selected && now.picked.ink === now.inks.selected && now.picked.shadow === 'none' },
    units: { value: { shown: now.units, bodyInk: now.inks.body },
      pass: now.units.length === 1 && now.units[0].text === 'EUR' && now.units[0].ink === now.inks.body
        && parseFloat(now.units[0].size) < parseFloat(now.units[0].labelSize) },
    numbers: { value: months.map(({ label, cells }) => ({ label, cells })),
      pass: months.length === 5 && months.every(({ cells }) => cells.length === 5 && cells.every((c, row) => c.align === 'right'
        && Math.abs(c.gap) <= 1 && (row === 0 || c.numerals.includes('tabular-nums')))) },
    density: { value: now.density, pass: now.density.cells.length === 1 && now.density.cells[0] === now.density.smallRank },
    'content-width': { value: months.map(({ label, width, need }) => ({ label, width, need })),
      pass: months.length === 5 && months.every(({ width, need }) => Math.abs(width - need) <= 1) },
    overflow: { value: { table: now.tableWidth, frame: now.frameWidth, frameScrolls: now.frameScrolls, pageScrolls: now.sideways },
      pass: !now.sideways && (now.tableWidth <= now.frameWidth || now.frameScrolls) },
  };
}
const broken = (rules) => Object.keys(rules).filter((id) => !rules[id].pass);

function record(part, value) {
  mkdirSync(path.dirname(evidence), { recursive: true });
  const report = existsSync(evidence) ? JSON.parse(readFileSync(evidence, 'utf8')) : {};
  report.monthTable = { ...report.monthTable, [part]: value };
  writeFileSync(evidence, `${JSON.stringify(report, null, 2)}\n`);
}

async function step(page, name, before, forced) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const now = await page.evaluate(readPage);
  assert.equal(now.sideways, false, `${name}: the page scrolls sideways`);
  assert.ok(now.cls < 0.1, `${name}: layout shift ${now.cls}`);
  for (const [i, [x, y]] of (before?.fixed ?? []).entries()) {
    assert.ok(Math.abs(now.fixed[i][0] - x) <= 1 && Math.abs(now.fixed[i][1] - y) <= 1, `${name}: a fixed element moved`);
  }
  assert.equal(now.picked.shadow, 'none', `${name}: the selected cell shows a tint`);
  if (forced) {
    assert.deepEqual(now.tints, ['none', 'none', 'none'], `${name}: forced colours keep a tint`);
    assert.equal(now.picked.fill, now.fills.highlight, `${name}: the selected cell is not filled with Highlight`);
    assert.equal(now.picked.ink, now.inks.highlight, `${name}: the selected amount is not in HighlightText`);
  } else {
    assert.equal(new Set(now.tints).size, 3, `${name}: the three steps are not three tints`);
    assert.deepEqual(now.tints, now.wantedTints, `${name}: a high month has another tint`);
    assert.equal(now.picked.fill, now.fills.selected, `${name}: the selected cell has another fill`);
    assert.equal(now.picked.ink, now.inks.selected, `${name}: the selected amount has another ink`);
    assert.equal(now.held, now.fills.hover, `${name}: the held row has another fill`);
  }
  return now;
}

async function walk(page, name, { key, tap, forced }) {
  const frame = page.locator('.gdt-months .ui-table-scroll');
  await frame.scrollIntoViewIfNeeded();
  let state = await step(page, `${name}, load`, null, forced);
  const cell = page.locator('.gdt-months td:has(> .gdt-heat-3)').first();
  if (!key) {
    await (tap ? cell.tap() : cell.hover());
    await step(page, `${name}, ${tap ? 'tap' : 'hover'}`, state, forced);
    return;
  }
  if (!state.overflows) return;
  await frame.focus();
  state = await step(page, `${name}, focus`, state, forced);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.gdt-months .ui-table-scroll').scrollLeft > 0);
  state = await step(page, `${name}, ArrowRight`, state, forced);
  assert.ok(state.focused, `${name}: ArrowRight moved the focus off the table`);
  await page.keyboard.press('Escape');
  state = await step(page, `${name}, Escape`, state, forced);
  assert.ok(state.focused, `${name}: Escape moved the focus off the table`);
}

async function withStory(use) {
  const browser = await launch();
  let serve = null;
  try {
    assert.ok(env.UI_WEB_VITALS && existsSync(env.UI_WEB_VITALS), 'point UI_WEB_VITALS at web-vitals/dist/web-vitals.iife.js');
    assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
    serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    await use(async (options, theme, visit) => {
      const ctx = await browser.newContext({ ...options, timezoneId: 'UTC' });
      try {
        const page = await ctx.newPage();
        await page.goto(`http://127.0.0.1:${port}/iframe.html?id=guidelines-dense-tables--dense-tables&viewMode=story&globals=theme:${theme}`, { waitUntil: 'load' });
        await page.locator('.gdt-months .ui-table').waitFor();
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await page.addScriptTag({ path: env.UI_WEB_VITALS });
        await page.evaluate(() => window.webVitals.onCLS((m) => { window.__cls = m.value; }, { reportAllChanges: true }));
        await visit(page);
      } finally {
        await ctx.close();
      }
    });
  } finally {
    await browser.close();
    serve?.kill();
  }
}

test('the selected cell keeps its fill while the pointer is on its row, in both themes and in forced colours', { skip }, () => withStory(async (open) => {
  const seen = [];
  for (const theme of ['light', 'dark']) {
    for (const forced of [false, true]) {
      const name = `${theme}${forced ? ', forced colours' : ''}, hover on Bluebell Supply`;
      await open({ viewport: { width: 1280, height: 800 }, ...(forced ? { forcedColors: 'active' } : {}) }, theme, async (page) => {
        const before = await step(page, `${name}, before`, null, forced);
        await page.locator('.gdt-months tr:has(.gdt-picked) td').first().hover();
        const now = await step(page, name, before, forced);
        assert.ok(now.pickedRow.hovered, `${name}: the pointer is not on the row`);
        if (!forced) assert.equal(now.pickedRow.fill, now.fills.hover, `${name}: the row shows no hover fill`);
        seen.push({ theme, forced, row: now.pickedRow, rest: before.picked, hovered: now.picked,
          wanted: forced ? { fill: now.fills.highlight, ink: now.inks.highlight } : { fill: now.fills.selected, ink: now.inks.selected } });
      });
    }
  }
  assert.equal(seen.length, 4, 'a theme or a colour mode was not read');
  record('selectedCell', seen);
}));

const MUTATIONS = [
  ['surface', 'td:has(> .gdt-heat-1) { box-shadow: inset 0 0 0 100vmax var(--heat-2) !important; }'],
  ['selected-fill', 'td:has(> .gdt-picked) { background: var(--surface-2) !important; }'],
  ['units', '.ui-value__unit { color: var(--muted) !important; }'],
  ['units', '.ui-value__unit { display: none !important; }'],
  ['numbers', 'th { text-align: left !important; }'],
  ['numbers', 'td { text-align: left !important; }'],
  ['numbers', 'td { font-variant-numeric: normal !important; }'],
  ['density', 'td { font-size: var(--text-xs) !important; }'],
  ['content-width', '.ui-table { width: 800px !important; max-width: none !important; }'],
  ['overflow', '.ui-table-scroll { overflow: visible !important; } .ui-table { width: 800px !important; max-width: none !important; }'],
];

test('the table by month keeps each Dense tables rule that it touches, and each check refuses a wrong value', { skip }, () => withStory(async (open) => {
  const sizes = [];
  await Promise.all([[390, 844], [820, 1180], [1280, 800]].flatMap(([width, height]) => ['light', 'dark'].map((theme) =>
    open({ viewport: { width, height } }, theme, async (page) => {
      const name = `${width}x${height}, ${theme}`;
      const rules = rulesOf(await page.evaluate(readPage));
      assert.deepEqual(broken(rules).map((id) => [id, rules[id].value]), [], `${name}: a rule is broken`);
      if (width === 1280) assert.ok(rules.overflow.value.table <= rules.overflow.value.frame, `${name}: the table is wider than its frame`);
      for (const [id, wrong] of MUTATIONS) {
        const style = await page.addStyleTag({ content: `.gdt-months { ${wrong} }` });
        assert.ok(broken(rulesOf(await page.evaluate(readPage))).includes(id), `${name}: the ${id} check did not refuse ${wrong}`);
        await style.evaluate((el) => el.remove());
      }
      sizes.push({ width, height, theme, rules });
    }))));
  assert.equal(sizes.length, 6, 'a size or a theme was not measured');
  record('sizes', sizes.sort((a, b) => a.width - b.width || b.theme.localeCompare(a.theme)));
}));

test('the table by month keeps its tints, its selected cell and its place on each device', { skip }, () => withStory(async (open) => {
  let walked = 0;
  const jobs = matrix().flatMap(([device, options]) => RUNS.map((run) => [device, options, run]));
  const count = jobs.length;
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [device, options, [how, theme, media]] = job;
      assert.ok(options, `${device}: Playwright has no such device`);
      await open({ ...options, ...media }, theme, (page) =>
        walk(page, `${device}, ${how}`, { key: how.startsWith('key'), tap: options.hasTouch, forced: Boolean(media.forcedColors) }));
      walked += 1;
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  assert.equal(walked, count, 'a device was not walked');
}));
