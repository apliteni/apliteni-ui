// Measures the focus band of each style in a real browser, and writes contrast.json and contrast.md.
// Run from the repository root, after build.mjs:
//   UI_PLAYWRIGHT=…/playwright/index.mjs node design/rounds/860-focus/measure.mjs
// Then run build.mjs again, so that the page shows the new numbers.
//
// What it reads: it reaches each control with the Tab key, takes a picture, and reads the pixels
// across the left edge of the control at mid-height. So the band colour and both neighbours are
// the colours that the browser painted, not the declared ones. The picture has 4 device pixels
// for each CSS pixel. A run of one device pixel is a smoothed edge, and the scan ignores it.
// Limits: one engine (Chromium), one width (1280), the default accent, the left edge only, and no
// control in its hover, pressed, invalid or disabled state except the table row under the pointer.
// The system high-contrast mode is the one that Chromium emulates, not the mode of a real system.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodePNG } from '../../../stories/lib/table-edge-shade.js';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const { chromium } = await import(process.env.UI_PLAYWRIGHT);

const FLOOR = 3;
const SCALE = 4;
const SPAN = 12;
const STYLES = { ring: 'Ink ring', edge: 'Ink edge', keep: 'Purple ring' };
const THEMES = ['light', 'dark'];
// Each kind of stop on the page. A kind that the walk does not reach is a failure.
const KINDS = [
  ['switch', '.proto-bar [role="radio"]'],
  ['text field', 'input.ui-input'],
  ['select', 'select'],
  ['dropdown trigger', '.ui-dropdown__trigger'],
  ['chosen menu row', '.ui-dropdown__item.is-selected'],
  ['menu row', '.ui-dropdown__item'],
  ['radio', 'input[type="radio"]'],
  ['checkbox', 'input[type="checkbox"]'],
  ['segmented', '.ui-seg [role="radio"]'],
  ['primary button', '.ui-btn--primary'],
  ['soft button', '.ui-btn--soft'],
  ['ghost button', '.ui-btn--ghost:not(.ui-pager__step)'],
  ['link', 'p > a'],
  ['tab', '[role="tab"]'],
  ['tab panel', '[role="tabpanel"]'],
  ['row action', '.ui-btn--link'],
  ['pager step', '.ui-pager__step'],
];
const REQUIRED = KINDS.map(([kind]) => kind).filter((kind) => kind !== 'switch');
const GROUND_NAMES = {
  page: 'Page', card: 'Card', row: 'Table row', rowHover: 'Table row under the pointer',
  selected: 'Selected entry', menuSelected: 'Selected entry in a menu', primary: 'Fill of the main button',
};

const luminance = ([r, g, b]) => {
  const f = (x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};
const hex = (c) => `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) <= 2);
const rgb = (text) => text.match(/[\d.]+/g).slice(0, 3).map(Number);
const round = (n) => Math.round(n * 100) / 100;

// One row of device pixels, `width` CSS pixels long, from the CSS point (x, y).
const strip = async (page, x, y, width) => {
  const png = decodePNG(await page.screenshot({ clip: { x, y, width, height: 1 } }));
  const row = Math.floor(png.height / 2) * png.width;
  return Array.from({ length: png.width }, (_, i) => [...png.data.subarray((row + i) * 4, (row + i) * 4 + 3)]);
};
const pixelAt = async (page, x, y) => (await strip(page, Math.round(x), Math.round(y), 1))[0];

// Transitions and the reduced-motion net must end before a picture is honest.
const settle = (page) => page.evaluate(async () => {
  await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
});

// The colours across the left edge of the focused control: SPAN pixels outside to SPAN inside.
async function scan(page) {
  const stop = await page.evaluate((kinds) => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return {
      kind: kinds.find(([, selector]) => el.matches(selector))?.[0] ?? `other: ${el.tagName.toLowerCase()}.${el.className}`,
      name: (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || (el.matches('button, a, [role="option"]') ? el.textContent : '') || '').trim().slice(0, 40),
      visible: el.matches(':focus-visible'),
      outline: { style: style.outlineStyle, width: parseFloat(style.outlineWidth), offset: parseFloat(style.outlineOffset), color: style.outlineColor },
      left: rect.left, mid: rect.top + rect.height / 2,
    };
  }, KINDS);
  const x0 = Math.floor(stop.left) - SPAN;
  const line = await strip(page, x0, Math.floor(stop.mid), SPAN * 2);
  const runs = [];
  line.forEach((colour, at) => {
    const last = runs.at(-1);
    if (last && same(last.colour, colour)) last.length += 1;
    else runs.push({ colour, at, length: 1 });
  });
  // The band is where the outline's width and offset put it. A run of one device pixel is a smoothed edge.
  const centre = (stop.left - stop.outline.offset - stop.outline.width / 2 - x0) * SCALE;
  const solid = runs.filter((run) => run.length > 1);
  const at = solid.findIndex((run) => run.at <= centre && centre < run.at + run.length);
  const painted = stop.outline.style !== 'none' && at > 0 && at < solid.length - 1;
  return {
    ...stop,
    declared: rgb(stop.outline.color),
    painted,
    band: painted ? solid[at].colour : null,
    bandPx: painted ? solid[at].length / SCALE : 0,
    outer: painted ? solid[at - 1].colour : null,
    inner: painted ? solid[at + 1].colour : null,
    runs: runs.map((run) => `${hex(run.colour)}x${run.length}`).join(' '),
  };
}

async function open(browser, style, theme, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1600 }, deviceScaleFactor: SCALE, reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  await page.goto(`file://${here('prototype.html')}#${style}`);
  await page.waitForSelector('h1');
  await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
  return page;
}

// Tab through the page once. Returns one record for each stop.
async function walk(page) {
  const stops = [];
  for (let press = 0; press < 60; press += 1) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement === document.body)) break;
    await settle(page);
    stops.push(await scan(page));
    if (stops.at(-1).kind !== 'dropdown trigger') continue;
    // The arrow keys move the focus through the rows of the open menu.
    await page.keyboard.press('Enter');
    await page.waitForSelector('.ui-dropdown__item');
    for (let row = 0; row < 2; row += 1) {
      await page.keyboard.press('ArrowDown');
      await settle(page);
      stops.push(await scan(page));
    }
    await page.keyboard.press('Escape');
    await settle(page);
  }
  return stops;
}

// The painted colour of each ground, read from a pixel of it.
async function grounds(page) {
  const points = await page.evaluate(() => {
    const box = (selector) => document.querySelector(selector).getBoundingClientRect();
    const card = box('.ui-card');
    const cell = box('tbody tr:nth-child(2) td:nth-child(2)');
    const chosen = box('.ui-card .ui-seg [aria-checked="true"]');
    const main = box('.ui-btn--primary');
    return {
      page: [card.left - 6, card.top + 40],
      card: [card.left + 10, card.top + 40],
      row: [cell.right - 6, cell.top + cell.height / 2],
      selected: [chosen.left + 4, chosen.top + chosen.height / 2],
      primary: [main.left + 6, main.top + main.height / 2],
    };
  });
  const out = {};
  await page.mouse.move(2, 2);
  await settle(page);
  for (const [key, [x, y]] of Object.entries(points)) out[key] = await pixelAt(page, x, y);
  await page.mouse.move(...points.row);
  await settle(page);
  out.rowHover = await pixelAt(page, ...points.row);
  await page.mouse.move(2, 2);
  await page.locator('.ui-dropdown__trigger').click();
  await page.waitForSelector('.ui-dropdown__item.is-selected');
  await page.mouse.move(2, 2);
  await settle(page);
  const item = await page.evaluate(() => { const r = document.querySelector('.ui-dropdown__item.is-selected').getBoundingClientRect(); return [r.left + 6, r.top + 6]; });
  out.menuSelected = await pixelAt(page, ...item);
  await page.keyboard.press('Escape');
  await settle(page);
  return out;
}

const browser = await chromium.launch(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {});
const table = {};
const detail = {};
const failures = [];
for (const style of Object.keys(STYLES)) {
  table[style] = {};
  detail[style] = {};
  for (const theme of THEMES) {
    const groundPage = await open(browser, style, theme);
    const ground = await grounds(groundPage);
    await groundPage.context().close();
    const page = await open(browser, style, theme);
    const stops = await walk(page);
    await page.context().close();

    const at = `${style} ${theme}`;
    const missing = REQUIRED.filter((kind) => !stops.some((stop) => stop.kind === kind));
    if (missing.length) failures.push(`${at}: the walk did not reach ${missing.join(', ')}`);
    for (const stop of stops) {
      if (stop.kind.startsWith('other')) failures.push(`${at}: a stop of no known kind, ${stop.kind}`);
      if (!stop.visible) failures.push(`${at}: ${stop.kind} "${stop.name}" has no visible focus`);
      else if (!stop.painted) failures.push(`${at}: no band found at ${stop.kind} "${stop.name}": ${stop.runs}`);
      else if (!same(stop.band, stop.declared)) failures.push(`${at}: ${stop.kind} "${stop.name}" paints ${hex(stop.band)}, not the declared ${hex(stop.declared)}`);
    }
    const found = stops.filter((stop) => stop.painted);
    const bands = [...new Set(found.map((stop) => hex(stop.band)))];
    if (bands.length !== 1) { failures.push(`${at}: the band has ${bands.length} colours: ${bands.join(', ')}`); continue; }
    const { band } = found[0];

    // The band touches the main button's fill only where a style puts it on the edge of the control.
    const touchesMain = found.some((stop) => same(stop.inner, ground.primary));
    table[style][theme] = Object.fromEntries(Object.keys(GROUND_NAMES)
      .filter((key) => key !== 'primary' || touchesMain)
      .map((key) => [key, round(ratio(band, ground[key]))]));
    detail[style][theme] = { band, ground, stops };
  }
}

// The system high-contrast mode, as Chromium emulates it. The system repaints the band.
const forced = {};
for (const style of Object.keys(STYLES)) {
  forced[style] = {};
  for (const theme of THEMES) {
    const page = await open(browser, style, theme, { forcedColors: 'active', colorScheme: theme });
    const canvas = await pixelAt(page, 4, 300);
    const stops = (await walk(page)).filter((stop) => stop.kind !== 'switch');
    await page.context().close();
    for (const stop of stops) if (!stop.painted) failures.push(`${style} ${theme}, system mode: no band found at ${stop.kind} "${stop.name}": ${stop.runs}`);
    forced[style][theme] = { canvas, stops };
  }
}
await browser.close();

// -- The report ---------------------------------------------------------------
const mark = (value) => `${value.toFixed(2)}:1${value < FLOOR ? ' **under the floor**' : ''}`;
const pair = (stop, key) => (stop?.painted ? `\`${hex(stop[key])}\` ${mark(ratio(stop.band, stop[key]))}` : 'not found');
const lines = ['# Focus band contrast', '',
  `Kit floor: ${FLOOR}:1 for a focus indicator against each ground that it reaches (Accessibility floor, "Focus ring contrast").`,
  'Each number is a WCAG contrast ratio between two painted pixels. `measure.mjs` states the method and its limits.', ''];
for (const [style, name] of Object.entries(STYLES)) {
  if (!detail[style].light || !detail[style].dark) continue;
  const { light, dark } = detail[style];
  lines.push(`## ${name}`, '', `Band colour: light \`${hex(light.band)}\`, dark \`${hex(dark.band)}\`.`, '',
    '| Ground | Light | Dark |', '| --- | --- | --- |');
  for (const [key, label] of Object.entries(GROUND_NAMES)) {
    if (table[style].light[key] == null && table[style].dark[key] == null) continue;
    lines.push(`| ${label} | ${mark(table[style].light[key])} | ${mark(table[style].dark[key])} |`);
  }
  lines.push('', 'Each stop of the Tab key. "Outside" and "inside" are the colours that touch the band on each side.', '',
    '| Stop | Band | Light outside | Light inside | Dark outside | Dark inside |', '| --- | --- | --- | --- | --- | --- |');
  light.stops.forEach((stop, i) => {
    const other = dark.stops[i];
    lines.push(`| ${stop.kind}${stop.name ? ` (${stop.name})` : ''} | ${stop.bandPx}px, offset ${stop.outline.offset}px | ${pair(stop, 'outer')} | ${pair(stop, 'inner')} | ${pair(other, 'outer')} | ${pair(other, 'inner')} |`);
  });
  lines.push('');
}
lines.push('## System high-contrast mode', '',
  'Chromium emulated the mode with its light palette and its dark palette. The system repaints the band, so a style keeps only its width and its offset.', '',
  '| Style | Palette | Page | Band colours, each against the colour outside it | Band width | Offset |', '| --- | --- | --- | --- | --- | --- |');
for (const [style, name] of Object.entries(STYLES)) {
  for (const theme of THEMES) {
    const { canvas, stops } = forced[style][theme];
    const found = stops.filter((stop) => stop.painted);
    const worst = new Map();
    for (const stop of found) worst.set(hex(stop.band), Math.min(worst.get(hex(stop.band)) ?? Infinity, ratio(stop.band, stop.outer)));
    const list = (values) => [...new Set(values)].sort((a, b) => a - b).join(', ');
    lines.push(`| ${name} | ${theme} | \`${hex(canvas)}\` | ${[...worst].map(([colour, value]) => `\`${colour}\` ${mark(value)}`).join(', ')} | ${list(found.map((s) => s.bandPx))}px | ${list(found.map((s) => s.outline.offset))}px |`);
  }
}
lines.push('');

writeFileSync(here('contrast.json'), `${JSON.stringify(table, null, 2)}\n`);
writeFileSync(here('contrast.md'), lines.join('\n'));
if (process.env.MEASURE_DETAIL) writeFileSync(process.env.MEASURE_DETAIL, JSON.stringify({ detail, forced }, null, 1));
console.log(JSON.stringify(table));
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
