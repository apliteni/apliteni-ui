/* Rule: a native select in a form field fits its longest option, capped at the field
 * width. A short list does not fill the field, and a long option does not outgrow it.
 * why: docs/components/forms.md#fields, #874
 *
 * Limits: it reads declarations. The chevron and the pill are held by
 * stories/select-chevron.test.js and src/styles/control-shape.test.js.
 *
 * Rule: a select keeps one height while a web font loads, so a hover does not move the rows
 * under it. why: #987, round r78
 *
 * Limits: it reads that `.ui-select` sets a line height that is a number.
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

