/* Rule: a table scroll frame draws no shade on its edges, and a pinned column casts none
 * on the columns that scroll under it (#770). On a phone no column is pinned. The scroller's own border and the pinned
 * column's divider are the only lines left. docs/components.md states it.
 *
 * The source half reads src/styles/table.css and refuses any paint that was the shade:
 * the `--table-edge` colour, a pseudo-element on the scroll frame, a gradient on the
 * frame, and a box-shadow anywhere in the sheet. It reads the source, so it cannot see
 * a shade that another sheet paints on the frame. The browser measurement is reported
 * by hand in the pull request.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitSelectorList } from '../scripts/lib/selector-list.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = readFileSync(path.join(root, 'src/styles/table.css'), 'utf8');

/** What in one table sheet is a scroll shade, as lines. */
function shadeFindings(css) {
  const out = [];
  if (/--table-edge\b/.test(css)) out.push('the sheet names --table-edge, the colour the scroll shade was drawn in');
  const leaves = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selector, decl]) => ({ selectors: splitSelectorList(selector.trim()), decl }));
  for (const { selectors, decl } of leaves) {
    for (const sel of selectors) {
      if (/\.ui-table-scroll(?::[\w-]+)*::(?:before|after)\b/.test(sel)) out.push(`${sel} puts a pseudo-element on the scroll frame`);
      if (/\.ui-table-scroll(?::[\w-]+)*$/.test(sel) && /gradient\(/.test(decl)) out.push(`${sel} paints a gradient on the scroll frame`);
    }
    if (/box-shadow\s*:/.test(decl)) out.push(`${selectors.join(', ')} casts a box-shadow`);
  }
  return out;
}

test('the table sheet draws no scroll shade', () => {
  assert.deepEqual(shadeFindings(SOURCE), [], 'src/styles/table.css paints a scroll shade again; #770 removed it');
});

test('the gate refuses each part of the old shade', () => {
  // The shade as #736 shipped it, cut down to one declaration of each kind.
  const shade = `
.ui-table-scroll { --table-edge: color-mix(in srgb, var(--sheen) 12%, transparent); }
.ui-table-scroll { background: radial-gradient(farthest-side at 0 50%, red, transparent); }
@container scroll-state(scrollable: right) {
  .ui-table-scroll::after { background: linear-gradient(to left, red, transparent); }
}
.ui-table--pinned .ui-table__identity { box-shadow: 4px 0 4px red; }
`;
  assert.deepEqual(shadeFindings(`${SOURCE}\n${shade}`), [
    'the sheet names --table-edge, the colour the scroll shade was drawn in',
    '.ui-table-scroll paints a gradient on the scroll frame',
    '.ui-table-scroll::after puts a pseudo-element on the scroll frame',
    '.ui-table--pinned .ui-table__identity casts a box-shadow',
  ]);
});

test('this gate rejects a card ground read from a transparent card', () => {
  // The mutation: read the card's own background. The light card is transparent
  // (#850), so its background reads rgba(0,0,0,0) — black — while the page ground
  // shows through. The rig must walk up to the nearest ancestor that paints.
  const rig = readFileSync(path.join(root, 'stories/lib/table-edge-shade.js'), 'utf8');
  const direct = rig.replace(/\bground:\s*painted\(f\.parentElement\)/, 'ground: rgb(getComputedStyle(f.parentElement).backgroundColor)');
  assert.notEqual(direct, rig, 'The mutation did not apply, so it proves nothing.');
  assert.ok(
    !/\bground:\s*painted\(f\.parentElement\)/.test(direct),
    'The ground still resolves through the ancestor walk, so the check above would pass '
    + 'over a transparent light card measured as black.',
  );
});

test('this gate rejects a frame that keeps its focus stop when nothing scrolls', () => {
  // The mutation: #845 reversed — `tabIndex: 0` always, so at desktop width a table
  // that fits still takes keyboard focus. The gate asserts no focus stop while
  // nothing scrolls, so the tabindex must be gated on overflow.
  const rig = readFileSync(path.join(root, 'react/src/DataTable.tsx'), 'utf8');
  const always = rig.replace(/\btabIndex:\s*overflows\s*\?\s*0\s*:\s*undefined\b/, 'tabIndex: 0');
  assert.notEqual(always, rig, 'The mutation did not apply, so it proves nothing.');
  assert.ok(
    !/\btabIndex:\s*overflows\s*\?\s*0\s*:\s*undefined\b/.test(always),
    'The frame still gates its tab stop on overflow, so the no-focus-stop assertion would pass '
    + 'over a frame that keeps its stop when nothing scrolls.',
  );
});

/** What is wrong after one key, as lines. */
const keyFindings = (was, now, label) => [
  ...(now.focus ? [] : [`${label}: the focus left the frame`]),
  ...(now.over > 0 ? [`${label}: the page scrolls ${now.over}px sideways`] : []),
  ...(now.cls >= 0.1 ? [`${label}: the layout shift is ${now.cls}`] : []),
  ...now.fixed.filter((b, i) => was.fixed[i] && Math.max(Math.abs(b[0] - was.fixed[i][0]), Math.abs(b[1] - was.fixed[i][1])) > 1)
    .map(() => `${label}: a fixed element moved`),
];

/** What is wrong with the first column after the frame scrolled, as lines. */
const pinFindings = (start, end, width, label) => {
  if (end.scroll === 0) return [];
  const phone = width <= 560;
  const off = start.first.filter((x, i) => (phone ? Math.abs(x - end.first[i] - end.scroll) > 1 : Math.abs(x - end.first[i]) > 1));
  return off.length ? [`${label}: ${off.length} first cells ${phone ? 'stayed in place on a phone' : 'scrolled away above the phone step'}`] : [];
};

test('the keyboard walk rejects a stuck first column on a phone and a lost pin above it', () => {
  const start = { first: [10, 10] };
  const end = { first: [10, 10], scroll: 200 };
  assert.notDeepEqual(pinFindings(start, end, 390, 'phone'), [], 'a pinned column on a phone passed');
  assert.deepEqual(pinFindings(start, end, 820, 'tablet'), []);
  assert.notDeepEqual(pinFindings(start, { first: [-190, -190], scroll: 200 }, 820, 'tablet'), [], 'a lost pin above the phone step passed');
  assert.equal(keyFindings({ fixed: [[0, 0]] }, { focus: false, over: 4, cls: 0.2, fixed: [[0, 3]] }, 'x').length, 4);
});
