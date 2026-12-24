/* Rule: the card header's two vertical gaps — title to description, description to what
 * follows — are steps of the spacing scale.
 *
 * Scope is those two declarations, not the sheet. `stories/table-rhythm.test.js` says why a
 * whole-sheet sweep is a different argument ("~160 declarations of argument about which are
 * rhythm and which are a component's own interior"), and card.css carries its share of those:
 * the icon gap and a setting row's hint offset are interior, and neither is this rule.
 *
 * The gap was 5px, which is off the scale and tight enough that a card's description read as
 * part of its heading rather than under it. Artur marked it on #532. The steps are read out of
 * tokens.css, never repeated here. A card with tools (#736) wraps its title in a row, and the
 * row's gap is held to the same step.
 *
 * why: docs/foundations.md#spacing-and-rhythm
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';


const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(path.join(here, rel), 'utf8');

/** Blank out comments, keeping newlines so line numbers stay true. */
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

const CSS = decomment(read('card.css'));

/** The scale, by name and by px, read from the tokens. */
const SPACE = Object.fromEntries(
  [...decomment(read('../tokens/tokens.css')).matchAll(/--(space-[\w-]+):\s*(\d+(?:\.\d+)?)px/g)]
    .map((m) => [`--${m[1]}`, Number(m[2])]),
);

test('the scale this gate measures against was actually found', () => {
  assert.ok(Object.keys(SPACE).length >= 8, `only ${Object.keys(SPACE).length} steps read from tokens.css`);
});

/** The bottom margin of one rule, as written. */
function bottomMargin(css, selector) {
  const rule = new RegExp(`(?:^|\\})\\s*\\${selector}\\s*\\{([^}]*)\\}`).exec(css);
  if (!rule) return null;
  const body = rule[1];
  const shorthand = /(?:^|;)\s*margin:\s*([^;]+)/.exec(body);
  const longhand = /(?:^|;)\s*margin-bottom:\s*([^;]+)/.exec(body);
  if (longhand) return longhand[1].trim();
  if (!shorthand) return null;
  const parts = shorthand[1].trim().split(/\s+/);
  // top | right | bottom | left, with CSS's own fallbacks for 1-3 values.
  return (parts.length >= 3 ? parts[2] : parts[0]);
}

/** A written value as a step name, or null when it is off the scale. */
function step(value) {
  if (value === null) return null;
  const token = /^var\(\s*(--space-[\w-]+)\s*\)$/.exec(value.trim());
  if (token) return SPACE[token[1]] === undefined ? null : token[1];
  const px = /^(\d+(?:\.\d+)?)px$/.exec(value.trim());
  if (!px) return value.trim() === '0' ? '0' : null;
  const found = Object.entries(SPACE).find(([, n]) => n === Number(px[1]));
  return found ? found[0] : null;
}

const PAIR = [
  ['.ui-card__title', 'the gap under a card title is what separates it from its description'],
  ['.ui-card__sub', 'the gap under a card description is what separates the header from the card'],
  ['.ui-card__head', 'the gap under a title row with tools is the title gap, carried by the row'],
];

test('every card-header gap is a step of the scale', () => {
  const problems = [];
  let measured = 0;
  for (const [selector, what] of PAIR) {
    const value = bottomMargin(CSS, selector);
    if (value === null) {
      problems.push(`${selector}: no bottom margin found at all — ${what}`);
      continue;
    }
    measured += 1;
    if (!step(value)) problems.push(`${selector}: ${value} is not 0 and not a --space-* step — ${what}`);
  }
  assert.equal(measured, PAIR.length, 'every gap must be measured, not some');
  assert.deepStrictEqual(problems, []);
});

// The description has to read as its own line under the heading, so the gap above it is not
// the tightest step the scale has. 4px put it back where it was.
test('the title gap is roomy enough to separate two text ranks', () => {
  const name = step(bottomMargin(CSS, '.ui-card__title'));
  assert.ok(name && name !== '0', 'the card title lost its bottom margin');
  assert.ok(
    SPACE[name] >= SPACE['--space-2'],
    `the card title's bottom margin is ${SPACE[name]}px; a description one step above the `
    + 'floor reads as part of the heading, which is what #532 was marked for',
  );
});

// #736: a card with tools wraps its title in a row. The row takes the gap and the title
// inside gives its own up, so the row adds no second gap. #987: the row's actions are taller
// than the title line, so the row stands 24px over what follows, the step the owner chose
// in round r51 (rev_ab1c3e5ec57c/d2).
// Limit: this reads the declarations; the row's height is in the captures on the issue.
const headTitle = (css) => /\.ui-card__head\s*>\s*\.ui-card__title\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
test('a title row carries the owner\'s 24px step, and the title inside it carries none', () => {
  assert.equal(step(bottomMargin(CSS, '.ui-card__head')), '--space-6');
  assert.match(headTitle(CSS), /(?:^|;)\s*margin:\s*0\s*;/, 'the title inside a row keeps its own gap, so the row adds a second');
});

test('the title-row check rejects a row that adds a second gap, or another step', () => {
  const doubled = CSS.replace(/(\.ui-card__head\s*>\s*\.ui-card__title\s*\{[^}]*?)margin:\s*0\s*;/, '$1');
  assert.notEqual(doubled, CSS);
  assert.doesNotMatch(headTitle(doubled), /(?:^|;)\s*margin:\s*0\s*;/);
  const off = CSS.replace(/(\.ui-card__head\s*\{[^}]*?)margin:\s*0 0 var\(--space-6\);/, '$1margin: 0 0 var(--space-3);');
  assert.notEqual(off, CSS);
  assert.notEqual(step(bottomMargin(off, '.ui-card__head')), '--space-6');
});

/* -- The gate's own gate ---------------------------------------------------- */

test('the gate rejects the value it was written to retire, and its neighbours', () => {
  const survived = [];
  for (const [what, mutate] of [
    ['the original off-scale 5px', (css) => css.replace('margin: 0 0 var(--space-2);', 'margin: 0 0 5px;')],
    ['an off-scale value in the shorthand\'s 2-value form', (css) => css.replace('margin: 0 0 var(--space-2);', 'margin: 7px 0;')],
    ['a longhand that is off the scale', (css) => css.replace('margin: 0 0 var(--space-2);', 'margin-bottom: 13px;')],
    ['the description gap taken off the scale', (css) => css.replace('margin-bottom: var(--space-5);', 'margin-bottom: 18px;')],
    ['a token that is not a spacing step', (css) => css.replace('margin: 0 0 var(--space-2);', 'margin: 0 0 var(--radius-sm);')],
  ]) {
    const mutated = mutate(CSS);
    assert.notEqual(mutated, CSS, `the mutation "${what}" changes nothing, so it proves nothing`);
    const problems = PAIR.filter(([sel]) => !step(bottomMargin(mutated, sel)));
    if (problems.length === 0) survived.push(what);
  }
  assert.deepStrictEqual(survived, [], 'an off-scale card-header gap passed this gate');
});

test('the roominess check rejects the floor step', () => {
  const tight = CSS.replace('margin: 0 0 var(--space-2);', 'margin: 0 0 var(--space-1);');
  assert.notEqual(tight, CSS);
  assert.ok(SPACE[step(bottomMargin(tight, '.ui-card__title'))] < SPACE['--space-2']);
});

test('a title that only names the card to a screen reader takes no room above the content', () => {
  const rules = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, sel, body]) => sel.includes('.ui-card__title:has(> .ui-sr:only-child)') && /(?:^|;)\s*margin\s*:\s*0\s*(?:;|$)/.test(body.trim()));
  assert.ok(rules.length, 'a hidden card title keeps its margins, so an empty band shows above a table');
  assert.ok(rules.some(([sel]) => sel.includes(':not(.ui-card--flat) > .ui-card__title:has(> .ui-sr:only-child):first-child')),
    'the leading title step of a framed card still adds its top margin to a hidden title');
});
