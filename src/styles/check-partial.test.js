/* Rule: a checkbox with some of its group on reads as partly on — the checked fill with
 * a level dash where the tick goes — for the kit's box and for DataTable's selection
 * box alike. why: #619
 *
 * Rule: a checked or partial box is the quiet mark: the field fill with an ink edge and an
 * ink mark, and no accent. A table row box takes the accent fill and edge instead (#1208).
 * The edge and the mark clear 3:1 under every accent in both
 * themes. why: #979, which replaced the accent tint of #814 (rev_813ccb2322b5/d27)
 *
 * Rule: a chosen check or radio block keeps its resting 1px `--control-edge` with the selected
 * fill and ink. why: #860, the owner's note on rev_00a8058fcdd5
 *
 * Browsers hold `indeterminate` as a property, so no story or markup sets it by
 * attribute and the paint is never reached by a walk that reads attributes. This gate
 * reads the sheet for the rules that draw it, measures the dash against its fill, and
 * proves it fails when a rule is removed.
 *
 * Limits: a declaration gate proves what the sheet says, not what a browser paints. The
 * contrast test reads the sheets, not a render: it composites the fill over --surface and
 * the row fills over the two row grounds, so it does not see a consumer's own row fill.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { colourOf, composite, ratio, tokensFor } from '../../stories/lib/contrast.js';
import { ACCENTS } from '../../stories/lib/accessibility-walks.js';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const INPUT_CSS = readFileSync(path.join(here, 'input.css'), 'utf8');
const TABLE_CSS = readFileSync(path.join(here, 'table.css'), 'utf8');

const blank = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
// A rule may sit inside @media, so the at-rule prelude is not a rule and the body is.
const rules = (css) => [...blank(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, selector]) => !selector.trim().startsWith('@'))
  .map(([, selector, body]) => ({ selector: selector.trim(), body }));
const bodiesOf = (css, selector) => rules(css).filter((r) => splitSelectorList(r.selector).includes(selector)).map((r) => r.body);
const bodyOf = (css, selector) => bodiesOf(css, selector).join(' ') || undefined;

/* The two boxes that take the partial paint. */
const HOSTS = ['.ui-check input[type="checkbox"]', '.ui-table__selection input[type="checkbox"]'];
/* The checked and partial box: the field fill with an ink edge. #979 */
const FILL = 'var(--field-bg)';
const TINTED = [[/background:\s*var\(--field-bg\)/, 'lost the field fill'],
  [/border-color:\s*var\(--strong\)/, 'lost the ink edge']];
const MARK = [/border:\s*solid var\(--strong\)/, 'lost its ink'];
const ROW_BOX = '.ui-table__selection input[type="checkbox"]:enabled:is(:checked, :indeterminate)';

/** Everything the partial paint needs, as one finding per missing piece. */
function partialFindings(css) {
  const out = [];
  const need = (host, suffix, patterns, why) => {
    const selector = `${host}${suffix}`;
    const body = bodyOf(css, selector);
    if (body === undefined) { out.push(`${selector} is not declared — ${why}`); return; }
    for (const [pattern, what] of patterns) if (!pattern.test(body)) out.push(`${selector} ${what}`);
  };
  for (const host of ['.ui-check input', '.ui-table__selection input[type="checkbox"]']) {
    need(host, ':checked', TINTED, 'a checked box looks empty');
  }
  need(ROW_BOX, '', [[/background:\s*var\(--accent-strong\)/, 'lost the accent fill'], [/border-color:\s*var\(--accent\)/, 'lost the accent edge']], 'a checked row box is the quiet mark again');
  need(ROW_BOX, '::after', [[/border-color:\s*var\(--accent-contrast\)/, 'lost the mark ink on the accent']], 'a checked row box hides its mark');
  for (const host of HOSTS) {
    need(host, ':checked::after', [MARK], 'a checked box has no tick');
    need(host, ':indeterminate', TINTED, 'the partial box is an empty box again');
    need(host, ':indeterminate::after', [
      [/content:\s*""/, 'draws nothing'],
      [/inset:\s*0\b/, 'is not centred in the box by its own edges'],
      [/margin:\s*auto/, 'is not centred in the box by its own edges'],
      [/width:\s*11px/, 'lost the dash width'],
      [/height:\s*0\b/, 'is not a single line'],
      [/border-width:\s*2px 0 0/, 'is not a 2px dash'],
      MARK,
    ], 'the partial box has no dash');
    need(host, ':disabled:indeterminate', [
      [/background:\s*var\(--disabled-ink\)/, 'lost the disabled fill'],
    ], 'an unavailable partial box keeps the live ink');
    need(host, ':disabled:indeterminate::after', [
      [/border-color:\s*var\(--disabled-surface\)/, 'lost the disabled dash ink'],
    ], 'an unavailable partial box has the live dash');
    need(host, ':disabled:is(:checked, :indeterminate)::after', [
      [/border-color:\s*GrayText/, 'is not GrayText'],
    ], 'forced colours draw an unavailable mark like an available one');
  }
  // The mark is --strong in both themes, so a theme rule that re-inks it breaks the measured pair.
  for (const { selector } of rules(css)) {
    if (/data-theme/.test(selector) && /:checked|:indeterminate/.test(selector)) out.push(`${selector} re-inks the mark for one theme`);
  }
  for (const selector of [
    '.ui-check input:disabled',
    '.ui-check input:disabled:is(:checked, :indeterminate)',
    '.ui-check input[type="checkbox"]:disabled:is(:checked, :indeterminate)',
    '.ui-table__selection input[type="checkbox"]:disabled',
    '.ui-table__selection input[type="checkbox"]:disabled:is(:checked, :indeterminate)',
  ]) {
    if (!/border-color:\s*GrayText/.test(bodyOf(css, selector) ?? '')) out.push(`${selector} has no GrayText edge in forced colours`);
  }
  for (const selector of ['.ui-check:has(input:disabled)', '.ui-check-list--blocks > .ui-check:has(input:disabled)']) {
    if (!/(?:^|[\s;])color:\s*GrayText/.test(bodyOf(css, selector) ?? '')) out.push(`${selector} has no GrayText label in forced colours`);
  }
  for (const [selector, ink] of [['.ui-check input[type="radio"]:enabled:checked::after', 'CanvasText'], ['.ui-check input[type="radio"]:disabled:checked::after', 'GrayText']]) {
    if (!new RegExp(`background:\\s*${ink}`).test(bodyOf(css, selector) ?? '')) out.push(`${selector} has no ${ink} dot in forced colours`);
  }
  // The radio shares the checked fill, so its dot is a fill in the mark's ink.
  const dot = '.ui-check input[type="radio"]:checked::after';
  if (!/background:\s*var\(--strong\)/.test(bodyOf(css, dot) ?? '')) out.push(`${dot} is not --strong on the fill`);
  return out;
}

test('the checked and partial paint is declared for the kit box and DataTable\'s selection box', () => {
  assert.deepEqual(partialFindings(INPUT_CSS), [], 'the checked or partial paint is incomplete');
});

test('the sweep rejects each way of losing the partial paint', () => {
  const mutate = (from, to) => {
    assert.ok(INPUT_CSS.includes(from), `mutation target moved: ${from}`);
    return INPUT_CSS.replace(from, to);
  };
  const caught = (css) => partialFindings(css).length > 0;
  const survivors = [
    // The dash removed.
    ['dash rule renamed', mutate('.ui-check input[type="checkbox"]:indeterminate::after,', '.ui-check input[type="checkbox"]:indeterminate-x::after,')],
    ['dash narrowed to nothing', mutate('width: 11px; height: 0;', 'width: 0; height: 0;')],
    ['dash given a fill instead of a border', mutate('border-width: 2px 0 0;', 'border-width: 0;')],
    // The fill removed: an empty box again.
    ['fill removed', mutate('.ui-check input[type="checkbox"]:indeterminate,', '.ui-check input[type="checkbox"]:indeterminate-x,')],
    // The selection box left on the browser's paint.
    ['selection box left out', INPUT_CSS.replaceAll('.ui-table__selection input[type="checkbox"]:indeterminate', '.ui-x input')],
    // The accent back on the fill, edge or mark, or a theme rule over the mark.
    ['row box back on the quiet mark', mutate(`${ROW_BOX} { background: var(--accent-strong);`, `${ROW_BOX} { background: var(--field-bg);`)],
    ['row box mark in the fill colour', mutate(`${ROW_BOX}::after { border-color: var(--accent-contrast); }`, `${ROW_BOX}::after { border-color: var(--accent-strong); }`)],
    ['checked box an accent tint again', mutate('.ui-table__selection input[type="checkbox"]:checked { background: var(--field-bg);', '.ui-table__selection input[type="checkbox"]:checked { background: color-mix(in srgb, var(--accent) 14%, var(--surface));')],
    ['partial box an accent tint again', mutate('.ui-table__selection input[type="checkbox"]:indeterminate { background: var(--field-bg);', '.ui-table__selection input[type="checkbox"]:indeterminate { background: color-mix(in srgb, var(--accent) 14%, var(--surface));')],
    ['checked edge back on the accent', mutate('.ui-check input:checked,\n.ui-table__selection input[type="checkbox"]:checked { background: var(--field-bg); border-color: var(--strong);', '.ui-check input:checked,\n.ui-table__selection input[type="checkbox"]:checked { background: var(--field-bg); border-color: var(--accent);')],
    ['tick back on the accent', mutate('  width: 5px; height: 10px;\n  border: solid var(--strong);', '  width: 5px; height: 10px;\n  border: solid var(--accent);')],
    ['dash back on the accent', mutate('  border: solid var(--strong);\n  border-width: 2px 0 0;', '  border: solid var(--accent);\n  border-width: 2px 0 0;')],
    ['dark theme re-inks the mark', `${INPUT_CSS}\n:where(:root[data-theme="dark"]) .ui-check input[type="checkbox"]:enabled:is(:checked, :indeterminate)::after { border-color: var(--signal-contrast); }`],
    ['unavailable dash keeps the live ink', mutate('.ui-check input[type="checkbox"]:disabled:indeterminate::after,', '.ui-check input[type="checkbox"]:disabled:indeterminate-x::after,')],
    ['forced-colours radio dot removed', mutate('.ui-check input[type="radio"]:enabled:checked::after { background: CanvasText; }', '')],
    ['radio dot back on the accent', mutate('  border-radius: 50%;\n  background: var(--strong);', '  border-radius: 50%;\n  background: var(--accent);')],
    ['dash placed by offsets', mutate('  inset: 0;\n  margin: auto;\n  width: 11px; height: 0;', '  left: 3px; top: 7px;\n  width: 11px; height: 0;')],
    ['forced-colours checked edge removed', mutate('.ui-check input:disabled:is(:checked, :indeterminate),\n', '')],
    ['forced-colours partial edge outranked', mutate('  .ui-check input[type="checkbox"]:disabled:is(:checked, :indeterminate),\n  .ui-table__selection input[type="checkbox"]:disabled,', '  .ui-table__selection input[type="checkbox"]:disabled,')],
    ['forced-colours label left on CanvasText', mutate('.ui-check-list--blocks > .ui-check:has(input:disabled) { color: GrayText; }', '.ui-check-list--blocks > .ui-check:has(input:disabled) { color: CanvasText; }')],
    ['forced-colours edge removed', mutate('{ border-color: GrayText; }\n  .ui-check input[type="checkbox"]:disabled:is', '{ border-color: CanvasText; }\n  .ui-check input[type="checkbox"]:disabled:is')],
  ].filter(([, css]) => !caught(css)).map(([name]) => name);
  assert.deepEqual(survivors, [], 'these removals leave the partial paint looking complete');
});

/* A chosen block keeps the edge of a resting block: no rule for a chosen, enabled block sets an
 * edge of its own, and the resting block draws 1px of --control-edge.
 * Limits: a declaration gate. It reads input.css only, so a consumer's own rule can still drop
 * the edge, and the browser captures are in the PR. A disabled block takes --disabled-border by
 * its own rule, which names no :checked. */
const BLOCKS = ['.ui-check-list--blocks > .ui-check', '.ui-check-list--blocks > .ui-check-item'];
function blockEdgeFindings(css) {
  const out = [];
  for (const block of BLOCKS) {
    if (!/border:\s*1px solid var\(--control-edge\)/.test(bodyOf(css, block) ?? '')) out.push(`${block} lost its resting edge`);
    const chosen = bodyOf(css, `${block}:has(input:checked)`) ?? '';
    if (!/background:\s*var\(--selected-fill\)/.test(chosen) || !/color:\s*var\(--selected-ink\)/.test(chosen)) out.push(`${block} chosen lost the selected pair`);
  }
  for (const { selector, body } of rules(css)) {
    for (const part of splitSelectorList(selector)) {
      if (part.includes('.ui-check-list--blocks') && /:checked/.test(part) && !/:disabled/.test(part) && /\bborder(-color)?\s*:/.test(body)) {
        out.push(`${part} gives a chosen block an edge of its own`);
      }
    }
  }
  return out;
}

test('a chosen block keeps its resting edge with the selected fill and ink', () => {
  assert.deepEqual(blockEdgeFindings(INPUT_CSS), []);
  const chosen = '  background: var(--selected-fill); /* code-bg';
  assert.ok(INPUT_CSS.includes(chosen), 'mutation target moved');
  const survivors = [
    ['the edge dropped again', INPUT_CSS.replace(chosen, `  border-color: transparent;\n${chosen}`)],
    ['the edge in another colour', `${INPUT_CSS}\n.ui-check-list--blocks > .ui-check-item:has(input:checked) { border: 1px solid var(--strong); }`],
    ['the resting edge removed', INPUT_CSS.replace('border: 1px solid var(--control-edge);\n  border-radius: var(--radius-xs);\n}', 'border-radius: var(--radius-xs);\n}')],
    ['the selected fill removed', INPUT_CSS.replace(chosen, '  background: var(--surface-3); /* code-bg')],
  ].filter(([, css]) => blockEdgeFindings(css).length === 0).map(([name]) => name);
  assert.deepEqual(survivors, [], 'these changes leave the chosen block looking right');
});

/* The fill the sheet declares, read back so a changed fill is measured. */
const SHEET_FILL = /background:\s*([^;]+);/.exec(bodyOf(INPUT_CSS, '.ui-check input:checked') ?? '')?.[1];
/* The selected-row fills, discovered from table.css. A checked row takes the quiet fill at
   rest and keeps it under the pointer, where the rule paints it as background-color. The
   target row's :not(:has(:checked)) rules name the checked box too, so they are left out. */
const WASHES = rules(TABLE_CSS).filter((r) => r.selector.includes('.ui-table__selection :checked') && !r.selector.includes('.is-target') && /background(?:-color)?\s*:/.test(r.body))
  .map((r) => ({ state: /:hover/.test(r.selector) ? 'hovered selected row' : 'selected row', fill: /background(?:-color)?\s*:\s*([^;]+)/.exec(r.body)[1].trim() }));

const declared = (selector, property) => new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+);`).exec(bodyOf(INPUT_CSS, selector) ?? '')?.[1].trim();
const BOXES = [
  { name: 'kit box', fill: SHEET_FILL, edge: 'var(--strong)', mark: 'var(--strong)' },
  { name: 'row box', fill: declared(ROW_BOX, 'background'), edge: declared(ROW_BOX, 'border-color'), mark: declared(`${ROW_BOX}::after`, 'border-color') },
];

/** Every pair of one box in one theme and accent, as [pair, ratio]. */
function checkedPairs(theme, accent, box = BOXES[0]) {
  const vars = tokensFor(theme, accent);
  const edge = colourOf(box.edge, vars);
  const card = colourOf('var(--surface)', vars);
  const pairs = [['mark on fill', ratio(colourOf(box.mark, vars), composite(colourOf(box.fill, vars), card))], ['edge on the card', ratio(edge, card)]];
  for (const ground of [card, colourOf('var(--table-bg)', vars)]) {
    for (const w of WASHES) {
      const row = composite(colourOf(w.fill, new Map(vars).set('--table-bg', ground === card ? 'var(--surface)' : vars.get('--table-bg'))), ground);
      pairs.push([`edge on a ${w.state}`, ratio(edge, row)]);
    }
  }
  return pairs;
}

/* The tick, the dash and the radio dot are marks, and the edge is the box's boundary, so each
 * answers to the 3:1 a graphic needs (WCAG 1.4.11). The edge is read on the card, on a
 * selected row and on a hovered selected row; a row is the card's --surface or --table-bg. */
test('the checked edge and mark clear 3:1 under every accent in both themes', (t) => {
  assert.equal(SHEET_FILL, FILL, 'the checked fill is not the fill this gate measures');
  assert.deepEqual(WASHES.map((w) => w.state).sort(), ['hovered selected row', 'hovered selected row', 'selected row'], 'the selected fills were not found in table.css');
  assert.deepEqual(BOXES[1], { name: 'row box', fill: 'var(--accent-strong)', edge: 'var(--accent)', mark: 'var(--accent-contrast)' }, 'the row box is not the box this gate measures');
  assert.ok(ACCENTS.length >= 4, `only ${ACCENTS.length} accents discovered`);
  const failures = [];
  let measured = 0;
  for (const theme of ['light', 'dark']) {
    const lowest = {};
    for (const accent of ACCENTS) {
      for (const box of BOXES) {
        for (const [pair, r] of checkedPairs(theme, accent, box)) {
          const name = `${box.name} ${pair}`;
          assert.ok(Number.isFinite(r), `${theme} ${accent}: ${name} was not measured`);
          measured++;
          if (r < 3) failures.push(`${theme} ${accent}: ${name} ${r.toFixed(2)}:1`);
          if (!(lowest[name]?.r <= r)) lowest[name] = { r, accent };
        }
      }
    }
    t.diagnostic(`${theme}: ${Object.entries(lowest).map(([pair, { r, accent }]) => `${pair} ${r.toFixed(2)} (${accent})`).join(', ')}`);
  }
  assert.equal(measured, 2 * ACCENTS.length * BOXES.length * (2 + 2 * WASHES.length), 'a pair was skipped');
  assert.deepEqual(failures, [], 'a checked box falls under 3:1');
  // A mark in the hairline grey falls under 3:1, so the check can fail.
  const pale = checkedPairs('dark', 'default', { ...BOXES[0], edge: 'var(--border)', mark: 'var(--border)' });
  assert.ok(pale.some(([, r]) => r < 3), 'a hairline mark measured clear, so the check passes over a weak mark');
  const blank = checkedPairs('light', 'default', { ...BOXES[1], mark: 'var(--accent-strong)' });
  assert.ok(blank.some(([pair, r]) => pair === 'mark on fill' && r < 3), 'a row box mark in its own fill colour measured clear');
});
