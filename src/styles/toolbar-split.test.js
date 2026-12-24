// What layout.css does with a split control row: its last control goes to the end of
// the line, and below the phone step it stays in the row beside the group before it.
// The rows that must use it are held on the React screens in
// react/src/export-at-the-row-end.test.tsx.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

/* The sheet's two declarations of the selector, told apart by the phone query
 * rather than by which one comes first: reading `match()` alone would take
 * whichever is written earlier, so moving one above the other would quietly
 * swap which rule this gate is checking. */
const splitRules = () => {
  const css = readFileSync(new URL('./layout.css', import.meta.url), 'utf8');
  const phone = css.match(/@media \(max-width: 560px\)\s*\{([\s\S]*?)\n\}/);
  const inPhone = phone ? phone[1] : '';
  const outside = css.replace(inPhone, '');
  const pick = (text) => text.match(/\.ui-toolbar--split\s*>\s*:last-child\s*\{([^}]*)\}/);
  const group = inPhone.match(/\.ui-toolbar--split\s*>\s*:nth-last-child\(2\)\s*\{([^}]*)\}/);
  const seg = inPhone.match(/\.ui-toolbar--split\s*>\s*\.ui-seg:nth-last-child\(2\)\s*\{([^}]*)\}/);
  return { base: pick(outside), phone: pick(inPhone), group, seg };
};

test('export at the row end: layout.css moves the split row\'s last control', () => {
  const { base } = splitRules();
  assert.ok(base, 'layout.css declares no `.ui-toolbar--split > :last-child` rule outside the phone query');
  assert.match(base[1], /margin-inline-start:\s*auto/,
    'the split row\'s last control needs `margin-inline-start: auto` to reach the end');
});

/* The other half of the same rule, two rounds of it. Above the phone step "the end
 * of the line" is a place; below it the margin was leaving the export alone against
 * the right edge of an otherwise empty row — measured at x=338 on a 390 screen and
 * x=268 on a 320 one, in a row 284px and 214px wide — so r31 dropped it. Dropped,
 * the export started a line of its own under the clear button, which r34 read as the
 * filter row's third control again, drawn vertically. So the group BEFORE the end
 * control is given a basis: a flex line breaks on hypothetical sizes, and a group
 * asking for more than the line takes it alone whatever it shrinks to afterwards.
 * Both declarations are read, because either alone leaves the export off the row.
 *
 * WHAT THIS DOES NOT REACH: paint, for the reason the first half records —
 * JSDOM lays out no flex, so the position is read from the source rule. The
 * rendered x positions above are in the pull request's captures. */
test('export at the row end: below the phone step the end control stays in the row', () => {
  const { phone, group, seg } = splitRules();
  assert.ok(phone, 'the 560px query declares no `.ui-toolbar--split > :last-child` rule, so the '
    + 'export keeps the auto margin on a phone and lands alone against the right edge');
  assert.match(phone[1], /margin-inline-start:\s*0/,
    'below the phone step the split row\'s last control must drop the auto margin, not keep it');
  assert.match(phone[1], /align-self:\s*start/,
    'the end control must keep its own height beside a group that wraps to two lines');
  assert.ok(group, 'the 560px query gives the group before the end control no basis, so the group '
    + 'takes the whole line and the end control drops under it');
  assert.match(group[1], /flex:\s*1\s+1\s+\d+%/,
    'the group needs a fractional basis — on `auto` its content is its hypothetical size and the '
    + 'line breaks before the end control');
  assert.match(group[1], /min-width:\s*0/, 'without this the group cannot shrink to the basis it was given');
  // #831: a segmented track before the end control grew to the basis and drew an
  // empty end, 225px of track for 131px of options at 390. Only the track stops at
  // its content. A filter group keeps growing.
  assert.doesNotMatch(group[1], /max-width/, 'a filter group before the end control must keep growing');
  assert.match(seg ? seg[1] : '', /max-width:\s*max-content/,
    'a segmented track before the end control must stop at its options\' width');
});

/* #768: below the phone step the end control keeps its own height, so beside a filter
 * bar the export stood 36px against the chips' 39.16px and sat 1.58px higher. The end
 * control takes a chip's height, which the toolbar names from the filter bar's sheet.
 *
 * WHAT THIS DOES NOT REACH: paint, for the same reason as above. The measured heights
 * and centres were in docs/evidence/768-row-align — last commit
 * https://github.com/apliteni/apliteni-ui/tree/21a2fed9/docs/evidence/768-row-align. */
const endBesideChips = (layout, filterBar) => {
  const phone = [...layout.matchAll(/@media \(max-width: 560px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
  // A small bar's row is excluded: its end control takes the small height by its own size. #903
  const end = phone.match(/\.ui-toolbar--split:has\(\.ui-filter-bar:not\(\.ui-filter-bar--sm\)\)\s*>\s*:last-child\s*\{([^}]*)\}/);
  if (!end || !/min-height:\s*var\(--ui-filter-row-h\)/.test(end[1])) return 'the phone end control takes no chip height';
  // Without comments: an apostrophe in a comment would open a string for the selector split.
  const named = [...filterBar.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*--ui-filter-row-h:[^}]*)\}/g)]
    .some(([, selector]) => splitSelectorList(selector.trim()).includes('.ui-toolbar'));
  return named ? null : 'the toolbar does not name --ui-filter-row-h, so the end control takes no height';
};
const sheet = (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');

test('export at the row end: beside a filter bar the phone end control takes a chip\'s height', () => {
  assert.equal(endBesideChips(sheet('layout.css'), sheet('filter-bar.css')), null);
});

test('export at the row end: the chip height check refuses a sheet without either half', () => {
  const layout = sheet('layout.css');
  const filterBar = sheet('filter-bar.css');
  assert.ok(endBesideChips(layout.replace(':last-child { min-height: var(--ui-filter-row-h)', ':last-child { min-height: 0'), filterBar));
  assert.ok(endBesideChips(layout, filterBar.replace('.ui-filter-bar, .ui-toolbar {', '.ui-filter-bar {')));
});

test('a control row over a whole card stack keeps the gap between blocks', () => {
  const css = readFileSync(new URL('./layout.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .find(([, sel]) => sel.trim().endsWith('> .ui-toolbar:has(+ .ui-card-stack)'));
  assert.ok(rule, 'a search over a stack of cards stands 8px above the first card title');
  assert.match(rule[2], /margin-bottom\s*:\s*0\b/);
  assert.ok(css.indexOf(rule[0]) > css.indexOf('.ui-toolbar:not(:last-child) { margin-bottom: calc(var(--space-2)'),
    'the stack rule comes before the rule of one block, so the rule of one block wins');
});
