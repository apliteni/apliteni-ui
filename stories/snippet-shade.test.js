/* Rule: a code block keeps its #800 shape. It stands on its own ground, a line divides its
 * bar from its code, 12px of space sit under that line, and a shade shows at each edge that
 * has code past it. The reveal block keeps its earlier shape: no line, no space, no shade.
 * The source half reads src/styles/code.css and names each part that is gone. It reads
 * the source, so it cannot see another sheet that paints over the block.
 * docs/components.md states the ground, the line and the shade.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitSelectorList } from '../scripts/lib/selector-list.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = readFileSync(path.join(root, 'src/styles/code.css'), 'utf8');

/** The last value each selector declares for each property, as the cascade reads one sheet. */
function declarations(css) {
  const out = new Map();
  for (const [, prelude, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const selector of splitSelectorList(prelude.trim())) {
      const own = out.get(selector) ?? new Map();
      for (const [, prop, value] of body.matchAll(/([\w-]+)\s*:\s*([^;]+)/g)) own.set(prop, value.trim().replace(/\s+/g, ' '));
      out.set(selector, own);
    }
  }
  return out;
}

/* Each part of the block, as the declaration that draws it. A part is missing when its
 * selector does not declare it in this shape. Limits: exact selectors only, so the same
 * paint written under another selector reads as missing, and a later rule elsewhere that
 * undoes it is not seen. */
const PARTS = [
  ['the block ground', '.ui-snippet', 'background', (v) => v === 'var(--code-bg)'],
  ['the divider', '.ui-snippet__bar', 'border-bottom', (v) => v === '1px solid var(--card-edge)'],
  ['the space under the divider', '.ui-snippet pre', 'padding', (v) => v.startsWith('var(--space-3) ')],
  ['the shade colour', '.ui-snippet pre', '--ui-snippet-edge', (v) => /var\(--sheen\)/.test(v)],
  ['the light shade colour', ':root[data-theme="light"] .ui-snippet pre', '--ui-snippet-edge', (v) => /var\(--shadow-ink\)/.test(v)],
  ['the shade', '.ui-snippet pre', 'background-image',
    (v) => (v.match(/linear-gradient\(to (?:right|left), var\(--code-bg\) 50%, transparent\)/g) ?? []).length === 2
      && (v.match(/radial-gradient\(farthest-side at (?:0|100%) 50%, var\(--ui-snippet-edge\), transparent\)/g) ?? []).length === 2],
  ['the covers that scroll with the code', '.ui-snippet pre', 'background-attachment', (v) => v === 'local, local, scroll, scroll'],
  ['the reveal block without a divider', '.ui-snippet--reveal .ui-snippet__bar', 'border-bottom', (v) => v === '0'],
  ['the reveal block without space', '.ui-snippet--reveal pre', 'padding-top', (v) => v === '0'],
  ['the reveal block without a shade', '.ui-snippet--reveal pre', 'background-image', (v) => v === 'none'],
];

function sourceFindings(css) {
  const own = declarations(css);
  return PARTS.filter(([, selector, prop, ok]) => {
    const value = own.get(selector)?.get(prop);
    return value === undefined || !ok(value);
  }).map(([part, selector, prop]) => `${part}: ${selector} does not declare its ${prop}`);
}

test('the code block sheet draws the ground, the divider, the space and the shade', () => {
  assert.deepEqual(sourceFindings(SOURCE), [], 'src/styles/code.css lost a part of the #800 code block');
});

test('the code block source gate names each part that is removed', () => {
  const removals = [
    ['the block ground', /background: var\(--code-bg\);/],
    ['the divider', /border-bottom: 1px solid var\(--card-edge\);/],
    ['the space under the divider', /padding: var\(--space-3\) 15px 14px;/],
    ['the shade colour', /--ui-snippet-edge: color-mix\(in srgb, var\(--sheen\)[^;]+;/],
    ['the light shade colour', /--ui-snippet-edge: color-mix\(in srgb, var\(--shadow-ink\)[^;]+;/],
    ['the shade', /background-image:\s*linear-gradient[\s\S]*?transparent\);\s*background-repeat/],
    ['the covers that scroll with the code', /background-attachment: local, local, scroll, scroll;/],
    ['the reveal block without a divider', /\.ui-snippet--reveal \.ui-snippet__bar \{ border-bottom: 0; \}/],
    ['the reveal block without space', /padding-top: 0; /],
    ['the reveal block without a shade', /\.ui-snippet--reveal pre \{ background-image: none; \}/],
  ];
  assert.equal(removals.length, PARTS.length, 'a part has no removal that proves the gate sees it');
  for (const [part, pattern] of removals) {
    assert.match(SOURCE, pattern, `the removal for ${part} no longer finds its declaration`);
    const keep = part === 'the shade' ? 'background-repeat' : '';
    const found = sourceFindings(SOURCE.replace(pattern, keep));
    assert.deepEqual(found.map((line) => line.split(':')[0]), [part], `removing ${part} was not named alone`);
  }
});

