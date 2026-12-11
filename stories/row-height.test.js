/* Rule: a file drop's file row is a bordered two-line card. The name stands
 * over its second line — the size, or the word and percent while the upload is
 * measurable — and the actions end the name's line. A measurable upload draws a
 * full-width track under the name and the actions, and a refused file's reason
 * takes the same full width. The name gives way first by truncating its stem;
 * the extension never does. At a row of 352px or less the 40px type tile leaves.
 *
 * The source half reads the sheet in CI with a mutation per declaration. The
 * browser measurement is reported by hand in the pull request.
 *
 * why: docs/components/forms.md#file-drop
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHEET = 'src/styles/file-drop.css';
const CSS = readFileSync(path.join(root, SHEET), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The body of one rule, by its exact selector at the start of a line. */
const ruleFor = (css, selector) =>
  new RegExp(`(?:^|\\n)${escape(selector)}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';

/* -- The source half -------------------------------------------------------- */

/**
 * Every declaration the browser half depends on. Each one is a layout claim: if
 * it leaves the sheet, a measurement below changes, so each is also a mutation.
 */
const CLAIMS = [
  {
    selector: '.ui-drop__row', prop: 'min-height', pattern: /min-height:\s*var\(--space-8\)/,
    why: 'the resting row carries no height floor, so the picker row is whatever its own line box comes to',
  },
  {
    selector: '.ui-drop__row', prop: 'container-type', pattern: /container-type:\s*inline-size/,
    why: 'the row is no size container, so the tile query reads nothing and the tile never leaves a narrow row',
  },
  {
    selector: '.ui-drop__row', prop: 'contain-intrinsic-inline-size', pattern: /contain-intrinsic-inline-size:\s*var\(--panel-md\)/,
    why: 'the size container gives the row no width of its own, so a parent that sizes to its content collapses it to 0px',
  },
  {
    selector: '.ui-drop:not(.ui-drop--area)', prop: 'grid-template-columns', pattern: /grid-template-columns:\s*minmax\(0, 1fr\)/,
    why: 'the row cannot ask for less than its stated width, so a parent with less room than that overflows',
  },
  {
    selector: '.ui-drop__file', prop: 'grid-template-columns', pattern: /grid-template-columns:\s*40px minmax\(0, 1fr\) auto/,
    why: 'the file card loses its three columns, so the tile, the name and the actions no longer share the row',
  },
  {
    selector: '.ui-drop__file', prop: 'padding', pattern: /padding:\s*var\(--space-2\) var\(--space-2\) var\(--space-2\) var\(--space-3\)/,
    why: 'the card loses its inset, so the tile and the actions touch its edges',
  },
  {
    selector: '.ui-drop__icon', prop: 'width', pattern: /width:\s*40px/,
    why: 'the type tile is not 40px, so the name line no longer leads from a fixed tile',
  },
  {
    selector: '.ui-drop__name', prop: 'font-weight', pattern: /font-weight:\s*var\(--weight-medium\)/,
    why: 'the name is not the strong line, so it does not read as the row\'s title',
  },
  {
    selector: '.ui-drop__stem', prop: 'text-overflow', pattern: /text-overflow:\s*ellipsis/,
    why: 'the name stem does not truncate, so a long name overflows the row rather than giving way',
  },
  {
    selector: '.ui-drop__stem', prop: 'white-space', pattern: /white-space:\s*nowrap/,
    why: 'the name stem may break, so a long name takes a second line',
  },
  {
    selector: '.ui-drop__ext', prop: 'flex', pattern: /flex:\s*none/,
    why: 'the extension can shrink, so a cut name stops saying what kind of file it is',
  },
  {
    selector: '.ui-drop__meta', prop: 'font-size', pattern: /font-size:\s*var\(--text-sm\)/,
    why: 'the second line is not the small step, so the size or the progress does not sit under the name',
  },
  {
    selector: '.ui-drop__meta', prop: 'white-space', pattern: /white-space:\s*nowrap/,
    why: 'the second line may wrap, so the row grows a third line',
  },
  {
    selector: '.ui-drop__bar', prop: 'grid-column', pattern: /grid-column:\s*2 \/ 4/,
    why: 'the track does not span the name and the actions, so it stops under the name',
  },
  {
    selector: '.ui-drop__error', prop: 'grid-column', pattern: /grid-column:\s*2 \/ 4/,
    why: 'the reason does not span the name and the actions, so two buttons cut it short',
  },
];

/** The claims a sheet fails. One expression, so the check and the mutations below
 *  run the same code rather than two spellings of it. */
const faults = (css) => CLAIMS
  .filter((c) => !c.pattern.test(ruleFor(css, c.selector)))
  .map((c) => `${c.selector} { ${c.prop} } — ${c.why}`);

/** The same declaration removed from that rule, and only from that rule. */
const without = (css, { selector, prop }) => {
  const body = ruleFor(css, selector);
  const stripped = body.replace(new RegExp(`(^|;)\\s*${escape(prop)}\\s*:[^;}]*;?`), '$1');
  return css.replace(`${selector} {${body}}`, `${selector} {${stripped}}`);
};

test('the sheet declares every layout claim the browser half measures', () => {
  assert.ok(CLAIMS.length === 15, `${CLAIMS.length} claims; the count is what says one was not dropped`);
  assert.deepEqual(faults(CSS), [], `${SHEET}: a layout claim the measurement depends on is not declared`);
});

test('the gate rejects the sheet with any one claim removed', () => {
  for (const claim of CLAIMS) {
    const mutated = without(CSS, claim);
    assert.notEqual(mutated, CSS,
      `${SHEET}: the mutation for ${claim.selector} { ${claim.prop} } edits nothing — rewrite it against the current sheet`);
    assert.ok(faults(mutated).length > 0,
      `the gate passed a sheet with ${claim.selector} { ${claim.prop} } removed`);
  }
});

/** The body of the one container query, between its own braces. */
const containerBlock = (css) => /@container[^{]*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';

/** What a sheet removes from the row at some width, as faults. */
const narrowFaults = (css) => {
  const out = [];
  const block = containerBlock(css);
  if (!/@container\s*\(width <= 352px\)/.test(css)) out.push('no query exists at 352px or less');
  if (!/\.ui-drop__icon\s*\{[^}]*display:\s*none/.test(block)) out.push('the type tile does not leave a row of 352px or less');
  if (!/\.ui-drop__file\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto/.test(block))
    out.push('the name and the actions do not take the whole narrow row');
  if (!/\.ui-drop__bar\s*\{[^}]*grid-column:\s*1 \/ 3/.test(block))
    out.push('the track does not span the whole narrow row');
  if (!/\.ui-drop__error\s*\{[^}]*grid-column:\s*1 \/ 3/.test(block))
    out.push('the reason does not span the whole narrow row');
  if ((css.match(/@container/g) ?? []).length !== 1) out.push('there is more than one container query');
  if (/\.ui-drop__meta[^{]*\{[^}]*display:\s*none/.test(css)) out.push('the size is hidden from the row');
  return out;
};

test('only the type tile leaves the row, and only at a row of 352px or less', () => {
  assert.deepEqual(narrowFaults(CSS), [], `${SHEET}: the narrow row changed`);
  const block = containerBlock(CSS);
  assert.ok(narrowFaults(CSS.replace(block, '')).length > 0, 'the gate passed a sheet with the container query removed');
  assert.ok(narrowFaults(CSS.replace('(width <= 352px)', '(width <= 400px)')).length > 0,
    'the gate passed a container query at another width');
  assert.ok(narrowFaults(CSS.replace('.ui-drop__icon { display: none; }', '.ui-drop__icon { display: grid; }')).length > 0,
    'the gate passed a tile that never leaves the narrow row');
  assert.ok(narrowFaults(`${CSS}\n@container (width <= 352px) {\n  .ui-drop__meta { display: none; }\n}\n`).length > 0,
    'the gate passed a second thing leaving the narrow row');
});

