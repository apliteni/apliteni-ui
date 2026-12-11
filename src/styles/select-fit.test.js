/* Rule: a native select in a form field fits its longest option, capped at the field
 * width. A short list does not fill the field, and a long option does not outgrow it.
 * why: docs/components.md#fields, #874
 *
 * Limits: the source half reads declarations. The browser half (SELECT_FIT=1 with
 * UI_PLAYWRIGHT, optionally UI_CHROME) draws a native select inside a field in Chromium
 * and measures the short and the long case. It proves the two floors, not the exact
 * option width, and reads only this rule: the chevron and the pill are held by
 * stories/select-chevron.test.js and src/styles/control-shape.test.js.
 *
 * Rule: a select keeps one height while a web font loads, so a hover does not move the rows
 * under it. why: #987, round r78
 *
 * Limits: the source half reads that `.ui-select` sets a line height that is a number. The
 * browser half serves Storybook's Nunito Sans with a delay, so Chromium first draws the select
 * in its fallback font. It then compares the select's height after the font loads with its
 * height after a restyle, the change a hover makes. It proves this for Chromium only, and for
 * one font whose line differs from the fallback font's.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const { env } = process;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const RULE = '.ui-field > .ui-select';
const SHEET = 'src/styles/input.css';
// The rule this gate holds, and the two things in it that must stay: the fit and the cap.
const FIT_OFF = ['the select fit removed', SHEET,
  /(\.ui-field > \.ui-select \{ width: )fit-content(; max-width: 100%; \})/, '$1' + '100%$2'];
const CAP_OFF = ['the select field cap removed', SHEET,
  /(\.ui-field > \.ui-select \{ width: fit-content; max-width: )100%(; \})/, '$1' + 'none$2'];

/** The width and cap of the rule that sizes a form select, read from one sheet's text. */
function selectWidthDeclarations(css) {
  for (const m of decomment(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!splitSelectorList(m[1]).map((s) => s.trim().replace(/\s+/g, ' ')).includes(RULE)) continue;
    const body = m[2];
    return {
      width: /(?:^|;)\s*width\s*:\s*([^;]+)/.exec(body)?.[1].trim(),
      maxWidth: /(?:^|;)\s*max-width\s*:\s*([^;]+)/.exec(body)?.[1].trim(),
    };
  }
  return null;
}

/** What the select's width rule does wrong, read from source. */
function sourceFaults(css) {
  const d = selectWidthDeclarations(css);
  if (!d) return [`input.css has no ${RULE} rule`];
  const out = [];
  if (d.width !== 'fit-content') out.push(`width ${d.width}, not fit-content`);
  if (d.maxWidth !== '100%') out.push(`max-width ${d.maxWidth}, not 100%`);
  return out;
}

test('source: a form select fits its longest option and caps at the field width', () => {
  assert.deepEqual(sourceFaults(read(SHEET)), []);
});

// The select's line height is a fixed length, not `normal`: Chromium sizes a select by the
// font it first draws with and keeps that height after a web font loads, until a hover
// restyles it and the rows below jump. The shared input/textarea/select block sets
// --line-detail (1rem), where the chevron block used to set the number 1.3. #987, #1103
const LINE_OFF = ['the select line height removed', SHEET,
  /(\.ui-select\s*\{[\s\S]*?line-height:\s*)var\(--line-detail\);/,
  '$1' + 'normal;'];
function lineFaults(css) {
  const text = decomment(css);
  let chevron = false;
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (m[1].trim() === '.ui-select' && /appearance\s*:\s*none/.test(m[2])) { chevron = true; break; }
  }
  if (!chevron) return ['input.css has no .ui-select block with appearance: none'];
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!splitSelectorList(m[1]).map((s) => s.trim()).includes('.ui-select')) continue;
    const lh = /(?:^|;)\s*line-height\s*:\s*([^;]+)/.exec(m[2])?.[1].trim();
    if (lh === undefined) continue;
    if (/^(?:\d+(?:\.\d+)?|var\(--line-detail\))$/.test(lh)) return [];
    return [`.ui-select sets line-height ${lh}, not a fixed number or --line-detail`];
  }
  return ['input.css sets no line-height for .ui-select'];
}

test('source: a select sets a line height that is a number, not one from the font', () => {
  assert.deepEqual(lineFaults(read(SHEET)), []);
});

test(`source: the gate rejects ${LINE_OFF[0]}`, () => {
  const broken = read(SHEET).replace(LINE_OFF[2], LINE_OFF[3]);
  assert.notEqual(broken, read(SHEET), `${LINE_OFF[0]}: the mutation did not apply, so it proves nothing`);
  assert.ok(lineFaults(broken).length > 0);
});

for (const mutation of [FIT_OFF, CAP_OFF]) {
  test(`source: the gate rejects ${mutation[0]}`, () => {
    const broken = read(mutation[1]).replace(mutation[2], mutation[3]);
    assert.notEqual(broken, read(mutation[1]), `${mutation[0]}: the mutation did not apply, so it proves nothing`);
    assert.ok(sourceFaults(broken).length > 0);
  });
}

// The whole kit sheet, in the order index.css imports it.
const SHEETS = [...read('src/index.css').matchAll(/@import "\.\/([^"]+)"/g)].map((m) => `src/${m[1]}`);
const sheet = (mutation) => SHEETS.map((p) => {
  if (!mutation || mutation[1] !== p) return read(p);
  const broken = read(p).replace(mutation[2], mutation[3]);
  assert.notEqual(broken, read(p), `${mutation[0]}: the mutation did not apply, so it proves nothing`);
  return broken;
}).join('\n');

// A field 360px wide: the short list should fit far under it, the long option should cap at it.
const form = () => `<div style="width: 360px">
  <div class="ui-field"><label class="ui-field__label" for="short">Currency</label>
    <select id="short" class="ui-select"><option>EUR</option><option>USD</option></select></div>
  <div class="ui-field"><label class="ui-field__label" for="long">Owner</label>
    <select id="long" class="ui-select"><option>Northwind Studio, the design and print office on the third floor</option><option>EUR</option></select></div>
</div>`;

const WIDTHS = [390, 1440];

async function measure(css) {
  const pw = await import(env.UI_PLAYWRIGHT || 'playwright');
  const { chromium } = pw.chromium ? pw : pw.default;
  const browser = await chromium.launch({ executablePath: env.UI_CHROME || undefined });
  try {
    const out = [];
    for (const width of WIDTHS) {
      for (const theme of ['light', 'dark']) {
        const context = await browser.newContext({ viewport: { width, height: 800 } });
        const page = await context.newPage();
        await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}</style></head><body>${form()}</body></html>`, { waitUntil: 'load' });
        const box = await page.evaluate(() => {
          const short = document.querySelector('#short').getBoundingClientRect().width;
          const long = document.querySelector('#long').getBoundingClientRect().width;
          const field = document.querySelector('#short').closest('.ui-field').getBoundingClientRect().width;
          return { short, long, field };
        });
        out.push({ cell: `${width}px ${theme}`, ...box });
        await context.close();
      }
    }
    return out;
  } finally {
    await browser.close();
  }
}

/** What a measured form does wrong. One expression, so the gate and the mutation run the same code. */
function faults(cells) {
  const out = [];
  if (cells.length !== WIDTHS.length * 2) out.push(`${cells.length} of ${WIDTHS.length * 2} cells measured`);
  for (const c of cells) {
    // The fit: a short list takes its options' width, so it sits well inside the field.
    if (c.short >= c.field - 0.5) out.push(`${c.cell}: the short select is ${c.short}px, the field ${c.field}px — it fills the field instead of fitting its options`);
    // The cap: the longest option must not push the select past the field.
    if (c.long > c.field + 0.5) out.push(`${c.cell}: the long select is ${c.long}px, wider than the field ${c.field}px — the cap is lost`);
  }
  return out;
}

test('measured in Chromium: a form select fits its options and caps at the field width', {
  skip: !env.SELECT_FIT && 'set SELECT_FIT=1 and UI_PLAYWRIGHT to run the Chrome layout gate',
}, async (t) => {
  const cells = await measure(sheet());
  for (const c of cells) t.diagnostic(`${c.cell}: short ${c.short}px, long ${c.long}px, field ${c.field}px`);
  assert.deepEqual(faults(cells), []);
  for (const mutation of [FIT_OFF, CAP_OFF]) {
    await t.test(`the gate rejects ${mutation[0]}`, async () => {
      const found = faults(await measure(sheet(mutation)));
      assert.ok(found.length > 0, `the gate passed a sheet with ${mutation[0]}`);
      t.diagnostic(found[0]);
    });
  }
});

// A web font that arrives late: Chromium draws the select in its fallback font first.
const LATE_FONT = path.join(root, 'node_modules/storybook/assets/browser/nunito-sans-regular.woff2');

async function heights(css) {
  const pw = await import(env.UI_PLAYWRIGHT || 'playwright');
  const { chromium } = pw.chromium ? pw : pw.default;
  const browser = await chromium.launch({ executablePath: env.UI_CHROME || undefined });
  try {
    const out = [];
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 800 } });
      await context.route('http://kit.test/**', async (route) => {
        if (route.request().url().endsWith('.woff2')) {
          await new Promise((done) => setTimeout(done, 400));
          return route.fulfill({ body: readFileSync(LATE_FONT), contentType: 'font/woff2' });
        }
        return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}
          @font-face { font-family: Late; src: url(/late.woff2) format("woff2"); }
          :root { --font-sans: Late, sans-serif; }</style></head><body>${form()}</body></html>` });
      });
      const page = await context.newPage();
      await page.goto('http://kit.test/');
      await page.waitForFunction(() => [...document.fonts].some((f) => f.family === 'Late' && f.status === 'loaded'));
      await page.waitForTimeout(100);
      const loaded = await page.evaluate(() => document.querySelector('#short').getBoundingClientRect().height);
      await page.evaluate(() => { document.querySelector('#short').style.color = 'red'; });
      const restyled = await page.evaluate(() => document.querySelector('#short').getBoundingClientRect().height);
      out.push({ cell: theme, loaded, restyled });
      await context.close();
    }
    return out;
  } finally {
    await browser.close();
  }
}

function heightFaults(cells) {
  const out = [];
  if (cells.length !== 2) out.push(`${cells.length} of 2 cells measured`);
  for (const c of cells) {
    if (Math.abs(c.loaded - c.restyled) > 0.25) out.push(`${c.cell}: the select is ${c.loaded}px after the font loads and ${c.restyled}px after a restyle`);
  }
  return out;
}

test('measured in Chromium: a select keeps its height when a late web font loads', {
  skip: !env.SELECT_FIT && 'set SELECT_FIT=1 and UI_PLAYWRIGHT to run the Chrome layout gate',
}, async (t) => {
  const cells = await heights(sheet());
  for (const c of cells) t.diagnostic(`${c.cell}: ${c.loaded}px after the font, ${c.restyled}px after a restyle`);
  assert.deepEqual(heightFaults(cells), []);
  await t.test(`the gate rejects ${LINE_OFF[0]}`, async () => {
    const found = heightFaults(await heights(sheet(LINE_OFF)));
    assert.ok(found.length > 0, `the gate passed a sheet with ${LINE_OFF[0]}`);
    t.diagnostic(found[0]);
  });
});
