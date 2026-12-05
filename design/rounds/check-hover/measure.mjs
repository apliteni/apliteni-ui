// Measures each hover cue against its ground in a real browser, and writes contrast.json.
// Run from the repository root, after build.mjs:
//   UI_PLAYWRIGHT=…/playwright/index.mjs node design/rounds/check-hover/measure.mjs
// Then run build.mjs again, so that the page shows the new numbers.
//
// What it reads: it puts the pointer on a label, a table box or a block, takes a picture, and
// reads painted pixels on the mid-line of the box, to the left of it. A fill is the colour that
// the browser painted, not the declared one. An edge is the computed colour of the box border.
// Floors: the kit asks 3:1 of a control edge. It asks 1.1:1 of the selected fill and sets no floor
// for a hover fill, so the fill rows use the selected fill's floor as the reference.
// Limits: one engine (Chromium), one width (1280), the default accent, one device pixel for each
// CSS pixel.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodePNG, pixelAt } from '../../../stories/lib/table-edge-shade.js';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));
const { chromium } = await import(process.env.UI_PLAYWRIGHT);

const EDGE_FLOOR = 3;
const FILL_FLOOR = 1.1;
const THEMES = ['light', 'dark'];
// Distances to the left of the box, in CSS pixels. The disc ends 6.5px from the box and the
// label fill ends 8px from it, so each pair has one point inside the cue and one outside it.
const IN_DISC = 3;
const OUT_DISC = 11;
const IN_FILL = 4;
const OUT_FILL = 13;

const luminance = ([r, g, b]) => {
  const f = (x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
};
const round = (value) => Math.round(value * 100) / 100;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 }, deviceScaleFactor: 1 });

const settle = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const probe = (name) => `[data-probe="${name}"]`;
// The pointer goes on the box in a table, and on the words elsewhere.
const target = (name) => (name.startsWith('table') ? probe(name) : `${probe(name)} + span`);
const rest = async () => { await page.mouse.move(2, 2); await settle(); };
const hover = async (name) => { await page.hover(target(name)); await settle(); };
const box = (name) => page.evaluate((selector) => {
  const rect = document.querySelector(selector).getBoundingClientRect();
  return { left: rect.left, mid: rect.top + rect.height / 2 };
}, probe(name));
const edge = (name) => page.evaluate((selector) => {
  const [r, g, b] = getComputedStyle(document.querySelector(selector)).borderLeftColor.match(/[\d.]+/g).map(Number);
  return [r, g, b];
}, probe(name));
/** The painted colours at the given distances to the left of a probe's box. */
const left = async (name, ...distances) => {
  const at = await box(name);
  const img = decodePNG(await page.screenshot());
  return distances.map((distance) => pixelAt(img, at.left - distance, at.mid));
};
const token = (name) => page.evaluate((value) => {
  const el = document.body.appendChild(document.createElement('i'));
  el.style.color = `var(${value})`;
  const [r, g, b] = getComputedStyle(el).color.match(/[\d.]+/g).map(Number);
  el.remove();
  return [r, g, b];
}, name);
const onPage = (flat) => page.evaluate((on) => document.querySelector('#rules').classList.toggle('ui-card--flat', on), flat);

async function open(option, theme) {
  await page.goto(`file://${here('prototype.html')}#${option}`);
  await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
  await page.evaluate(() => document.fonts.ready);
  await rest();
}

/** One theme of one option, as rows of { cue, against, value, floor }. */
const MEASURES = {
  async edge() {
    const rows = [];
    await rest();
    const atRest = await edge('list-off');
    await hover('list-off');
    const [card] = await left('list-off', OUT_DISC);
    const strong = await edge('list-off');
    rows.push(['Edge of an unchecked box under the pointer', 'the card', ratio(strong, card), EDGE_FLOOR]);
    rows.push(['Edge of an unchecked box under the pointer', 'the same edge at rest', ratio(strong, atRest), null]);
    rows.push(['Second pixel of the edge on a checked box or radio', 'the fill of the box', ratio(await token('--strong'), await token('--field-bg')), EDGE_FLOOR]);
    await hover('table-off');
    const [band] = await left('table-off', OUT_DISC);
    rows.push(['Edge of an unchecked box under the pointer', 'a table row under the pointer', ratio(await edge('table-off'), band), EDGE_FLOOR]);
    return rows;
  },
  async disc() {
    const rows = [];
    const pair = async (name, against) => {
      await hover(name);
      const [disc, ground] = await left(name, IN_DISC, OUT_DISC);
      rows.push(['Disc behind the box', against, ratio(disc, ground), FILL_FLOOR]);
      return disc;
    };
    const disc = await pair('list-on', 'the card');
    await onPage(true);
    await pair('list-on', 'the page');
    await onPage(false);
    await pair('table-off', 'a table row under the pointer');
    await pair('table-on', 'a selected table row under the pointer');
    await pair('block-off', 'a block under the pointer');
    await pair('block-on', 'a chosen block');
    await hover('list-off');
    rows.push(['Edge of an unchecked box under the pointer', 'the disc', ratio(await edge('list-off'), disc), EDGE_FLOOR]);
    return rows;
  },
  async row() {
    const rows = [];
    const pair = async (against) => {
      await hover('list-on');
      const [fill, ground] = await left('list-on', IN_FILL, OUT_FILL);
      rows.push(['Fill behind a label', against, ratio(fill, ground), FILL_FLOOR]);
      return fill;
    };
    await pair('the card');
    await onPage(true);
    await pair('the page');
    await onPage(false);
    await hover('list-off');
    const [fill] = await left('list-off', IN_FILL);
    rows.push(['Edge of an unchecked box under the pointer', 'the fill', ratio(await edge('list-off'), fill), EDGE_FLOOR]);
    rows.push(['Fill behind a label', 'the selected fill', ratio(fill, await token('--selected-fill')), null]);
    // The kit's own hover, which this option keeps.
    const step = async (name, cue) => {
      await rest();
      const [before] = await left(name, OUT_DISC);
      await hover(name);
      const [after] = await left(name, OUT_DISC);
      rows.push([cue, 'the same place at rest', ratio(after, before), FILL_FLOOR]);
    };
    await step('table-off', 'Kit hover today: a table row under the pointer');
    await step('table-on', 'Kit hover today: a selected table row under the pointer');
    await step('block-off', 'Kit hover today: a block under the pointer');
    await step('block-on', 'Kit hover today: a chosen block under the pointer');
    return rows;
  },
};

const options = {};
for (const option of Object.keys(MEASURES)) {
  const byTheme = {};
  for (const theme of THEMES) {
    await open(option, theme);
    byTheme[theme] = await MEASURES[option]();
  }
  options[option] = byTheme.light.map(([cue, against, light, floor], index) => ({
    cue, against, light: round(light), dark: round(byTheme.dark[index][2]), floor,
  }));
}
await browser.close();

writeFileSync(here('contrast.json'), `${JSON.stringify({ floors: { edge: EDGE_FLOOR, fill: FILL_FLOOR }, options }, null, 2)}\n`);
for (const [option, rows] of Object.entries(options)) {
  console.log(`\n${option}`);
  for (const row of rows) {
    const flag = (value) => (row.floor && value < row.floor ? ' UNDER' : '');
    console.log(`  ${row.cue} | ${row.against} | light ${row.light}${flag(row.light)} | dark ${row.dark}${flag(row.dark)} | floor ${row.floor ?? 'none'}`);
  }
}
