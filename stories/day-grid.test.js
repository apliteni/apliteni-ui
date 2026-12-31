// Measures the day grid pictures of the Charts guideline in the built Storybook:
//   UI_PLAYWRIGHT=… DAY_GRID=1 node --test stories/day-grid.test.js
// It writes `dayGrid` to ui-evidence/report.json. Limits: Chromium only, the default accent, no
// forced colours. The pictures are drawings, so it presses nothing and proves no keyboard use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { env } from 'node:process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const built = path.join(root, 'storybook-static');
const evidence = path.join(root, 'ui-evidence/report.json');
const skip = !env.DAY_GRID && 'set DAY_GRID=1';
const DAYS = 70;

const luminance = (rgb) => rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
};

/** Runs in the page: the boxes and the painted colours of each day grid card. */
function readGrids() {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (colour) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = colour;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const clearance = (boxes, ring, half) => {
    const sides = (a, b) => [a.x - b.x, a.y - b.y, b.x + b.width - a.x - a.width, b.y + b.height - a.y - a.height];
    const isInside = (box) => sides(box, ring).every((side) => side > 0);
    const apart = (box) => Math.max(box.x - ring.x - ring.width, ring.x - box.x - box.width, box.y - ring.y - ring.height, ring.y - box.y - box.height);
    return {
      held: boxes.filter(isInside).length,
      gap: Math.min(...boxes.map((box) => (isInside(box) ? Math.min(...sides(box, ring)) : apart(box)) - half)),
    };
  };
  const section = document.getElementById('day-grid-no-legend').closest('section');
  return [...section.querySelectorAll('.gd-stage')].map((stage) => {
    const svg = stage.querySelector('svg.ch-chart');
    const card = stage.querySelector('.ui-card');
    const days = [...svg.querySelectorAll('.gg-day')];
    const open = svg.querySelector('.gg-open');
    const ring = open.getBBox(), half = parseFloat(getComputedStyle(open).strokeWidth) / 2;
    const name = getComputedStyle(svg.querySelector('.gg-name'));
    const box = svg.getBoundingClientRect(), frame = card.getBoundingClientRect();
    return {
      days: days.map((day) => { const b = day.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }),
      shades: [0, 1, 2, 3, 4].map((step) => rgb(getComputedStyle(svg.querySelector(`.gg-day--${step}`)).fill)),
      card: rgb(getComputedStyle(card).backgroundColor),
      outline: { colour: rgb(getComputedStyle(open).stroke), width: half * 2, ...clearance(days.map((day) => day.getBBox()), ring, half) },
      name: { colour: rgb(name.fill), size: parseFloat(name.fontSize) },
      figure: stage.querySelector('.gh-figure')?.textContent ?? '',
      label: svg.getAttribute('aria-label'),
      inside: box.left >= frame.left && box.right <= frame.right,
    };
  });
}

/** Each value that the kit rules put a number on. */
function rulesOf(grid) {
  let pitch = Infinity;
  grid.days.forEach(([x, y], i) => grid.days.slice(i + 1).forEach(([u, v]) => { pitch = Math.min(pitch, Math.hypot(x - u, y - v)); }));
  const { shades, card, outline, name } = grid;
  const next = shades.slice(1).map((shade, i) => ratio(shade, shades[i]));
  const outlineOn = { shades: shades.map((shade) => ratio(outline.colour, shade)), card: ratio(outline.colour, card) };
  const outlineReads = outlineOn.card >= 3 && (outline.gap >= 2 || outlineOn.shades.every((r) => r >= 3));
  const nameOnCard = ratio(name.colour, card);
  const total = grid.figure.match(/\d+/)?.[0];
  return {
    target: { value: Math.round(pitch * 100) / 100, pass: grid.days.length === DAYS && pitch >= 24 },
    order: { value: { onCard: shades.map((shade) => ratio(shade, card)), next },
      pass: shades.every((shade, i) => i === 0 || ratio(shade, card) > ratio(shades[i - 1], card)) && next.every((step) => step >= 1.2) },
    outline: { value: { onShades: outlineOn.shades, onCard: outlineOn.card, width: outline.width, gap: outline.gap }, pass: outline.held === 1 && outline.width >= 2 && outlineReads },
    names: { value: { contrast: nameOnCard, size: name.size }, pass: nameOnCard >= 4.5 && name.size >= 12 },
    figure: { value: grid.figure, pass: Boolean(total) && grid.label.includes(total) },
    inside: { value: grid.inside, pass: grid.inside },
  };
}
const broken = (rules) => Object.keys(rules).filter((id) => !rules[id].pass);

const MUTATIONS = [
  ['target', 'svg.ch-chart { transform: scale(.8); }'],
  ['order', '.gg-day--3 { fill: var(--surface-3) !important; }'],
  ['outline', '.gg-open { stroke: var(--surface) !important; }'],
  ['outline', '.gg-open { stroke-width: 6 !important; }'],
  ['names', '.gg-name { fill: var(--surface-3) !important; }'],
  ['inside', 'svg.ch-chart { width: 2000px !important; max-width: none !important; }'],
];

test('the day grid pictures keep each kit rule with a number, and each check refuses a wrong value', { skip }, async () => {
  const pw = await import(env.UI_PLAYWRIGHT || 'playwright');
  assert.ok(existsSync(path.join(built, 'iframe.html')), 'storybook-static is not built: run `npm run build-storybook`');
  const browser = await pw.chromium.launch({ headless: true, ...(env.UI_CHROME ? { executablePath: env.UI_CHROME } : {}) });
  const serve = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), built], { stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    const port = await new Promise((resolve, reject) => {
      serve.stdout.once('data', (d) => resolve(Number(String(d).trim())));
      serve.once('error', reject);
    });
    const sizes = await Promise.all([[390, 844], [820, 1180], [1280, 800]].flatMap(([width, height]) => ['light', 'dark'].map(async (theme) => {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(`http://127.0.0.1:${port}/iframe.html?id=guidelines-charts--charts&viewMode=story&globals=theme:${theme}`);
      await page.locator('#day-grid-no-legend').waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const read = async () => (await page.evaluate(readGrids)).map(rulesOf);
      const grids = await read();
      const wrong = [];
      for (const [id, css] of MUTATIONS) {
        const style = await page.addStyleTag({ content: css });
        if (!(await read()).every((rules) => broken(rules).includes(id))) wrong.push(`the ${id} check did not refuse ${css}`);
        await style.evaluate((el) => el.remove());
      }
      await page.evaluate(() => document.querySelectorAll('.gh-figure').forEach((el) => el.remove()));
      if (!(await read()).every((rules) => broken(rules).includes('figure'))) wrong.push('the figure check did not refuse a card with no figure');
      await page.close();
      return { width, height, theme, grids, wrong };
    })));
    mkdirSync(path.dirname(evidence), { recursive: true });
    const report = existsSync(evidence) ? JSON.parse(readFileSync(evidence, 'utf8')) : {};
    writeFileSync(evidence, `${JSON.stringify({ ...report, dayGrid: sizes.map(({ wrong, ...size }) => size) }, null, 2)}\n`);
    assert.equal(sizes.length, 6, 'a size or a theme was not measured');
    for (const { width, theme, grids, wrong } of sizes) {
      assert.equal(grids.length, 2, `${width}, ${theme}: the do and the don't were not both measured`);
      grids.forEach((rules) => assert.deepEqual(broken(rules).map((id) => [id, rules[id].value]), [], `${width}, ${theme}: a rule is broken`));
      assert.deepEqual(wrong, [], `${width}, ${theme}`);
    }
  } finally {
    await browser.close();
    serve.kill();
  }
});
