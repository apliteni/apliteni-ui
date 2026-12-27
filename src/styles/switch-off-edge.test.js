/* Rule: an off switch shows on every dark surface it stands on — a dialog, a card
 * and a menu — through a 1px inner edge in --muted. The quiet --surface-3 fill is a
 * near-match for those surfaces, so the edge is the control's boundary and is held to
 * the 3:1 non-text floor, as the checkbox's --muted edge is (#814, rev_136bd26bc559/d21).
 * The on state keeps the plain accent fill, and light keeps its look: the edge is
 * transparent there, where the knob's own edge already draws the track. why: #1236
 *
 * Limits: a declaration and token gate, as the checkbox's is. It reads input.css and
 * tokens.css and resolves the tokens, so it proves what the sheet says, not what a
 * browser paints; the browser captures are in the PR. The dark surfaces are DISCOVERED
 * from tokens.css and the count is asserted, so a new dark surface a switch stands on
 * cannot escape the gate, and a mutation proves that an added failing one is rejected.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { colourOf, parseColour, ratio } from '../../stories/lib/contrast.js';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const INPUT_CSS = readFileSync(path.join(here, 'input.css'), 'utf8');
const TOKENS = readFileSync(path.join(here, '../tokens/tokens.css'), 'utf8');

const blank = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
const rules = (css) => [...blank(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, selector]) => !selector.trim().startsWith('@'))
  .map(([, selector, body]) => ({ selector: selector.trim(), body }));
const bodyOf = (css, selector) => rules(css).filter((r) => splitSelectorList(r.selector).includes(selector)).map((r) => r.body).join(' ') || undefined;

const OFF = '.ui-switch input:not(:checked) + .ui-switch__track';
const ON = '.ui-switch input:checked + .ui-switch__track';
const TRACK = '.ui-switch__track';

function themeBlock(tokensCss, theme) {
  const at = tokensCss.indexOf(`:root[data-theme="${theme}"]`);
  assert.notEqual(at, -1, `no :root[data-theme="${theme}"] block in tokens.css`);
  return tokensCss.slice(at, tokensCss.indexOf('\n}', at));
}

/** The token's declared value in one theme block of a tokens sheet. */
function themeToken(tokensCss, theme, name) {
  const m = new RegExp(`(?:^|\\n)\\s*${name}:\\s*([^;]+);`).exec(themeBlock(tokensCss, theme));
  return m ? m[1].trim() : undefined;
}

/** A theme block resolved from the sheet text, not the disk, so a mutation's new token resolves. */
function themeVars(tokensCss, theme) {
  const vars = new Map();
  for (const [, name, value] of themeBlock(tokensCss, theme).matchAll(/(?:^|\n)\s*(--[\w-]+):\s*([^;]+);/g)) {
    vars.set(name, value.trim());
  }
  return vars;
}

/**
 * The dark elevation ladder's opaque surface steps, discovered from the dark block of
 * a tokens sheet. A step is named --bg, --surface or --bg-elevated and holds a literal
 * colour — a var() alias of another step is the same ground, and a gradient is nobody's
 * to measure. A new dark surface is discovered the day it is declared, so the count
 * check below fails until a person measures it.
 */
function surfaceTokens(tokensCss) {
  return [...themeBlock(tokensCss, 'dark').matchAll(/(?:^|\n)\s*(--(?:bg|surface)(?:-[\w-]+)?):\s*([^;]+);/g)]
    .map(([, name, value]) => ({ name, value: value.trim() }))
    .filter(({ value }) => {
      const colour = parseColour(value);
      return colour !== null && colour[3] > 0;
    })
    .map(({ name }) => name)
    .sort();
}

/** Everything the off edge needs, as one finding per missing piece. */
function offEdgeFindings(inputCss, tokensCss) {
  const out = [];
  const off = bodyOf(inputCss, OFF);
  if (off === undefined) out.push('the off track draws no edge');
  else if (!/box-shadow:\s*inset 0 0 0 1px var\(--switch-off-edge\)/.test(off)) out.push('the off track edge is not a 1px inner edge in --switch-off-edge');
  const checked = bodyOf(inputCss, ON);
  if (checked !== undefined && /box-shadow/.test(checked)) out.push('the on track draws the off edge');
  const base = bodyOf(inputCss, TRACK);
  if (base !== undefined && /box-shadow/.test(base)) out.push('the resting track draws an edge the on state keeps');
  const dark = themeToken(tokensCss, 'dark', '--switch-off-edge');
  const light = themeToken(tokensCss, 'light', '--switch-off-edge');
  if (dark !== 'var(--muted)') out.push(`the dark off edge is ${dark}, not --muted`);
  if (light !== 'transparent') out.push(`the light off edge is ${light}, not transparent`);
  return out;
}

test('the off switch track declares a 1px inner edge in the switch-off-edge token', () => {
  assert.deepEqual(offEdgeFindings(INPUT_CSS, TOKENS), []);
});

test('the off-edge gate rejects each way of losing or leaking it', () => {
  const mutateInput = (from, to) => {
    assert.ok(INPUT_CSS.includes(from), `mutation target moved: ${from}`);
    return INPUT_CSS.replace(from, to);
  };
  const inputSurvivors = [
    ['the edge removed', mutateInput('  box-shadow: inset 0 0 0 1px var(--switch-off-edge);\n', '')],
    ['the edge moved to the on state', mutateInput(`${OFF} {`, `${ON} {`)],
    ['the edge on the resting track', `${INPUT_CSS}\n${TRACK} { box-shadow: inset 0 0 0 1px var(--switch-off-edge); }`],
    ['the edge as an outer border', mutateInput('  box-shadow: inset 0 0 0 1px var(--switch-off-edge);', '  border: 1px solid var(--switch-off-edge);')],
  ].filter(([, css]) => offEdgeFindings(css, TOKENS).length === 0).map(([name]) => name);
  const tokenSurvivors = [
    ['the light override removed', TOKENS.replace('  --switch-off-edge: transparent;\n', '')],
    ['the dark edge in the hairline grey', TOKENS.replace('  --switch-off-edge: var(--muted);', '  --switch-off-edge: var(--border);')],
  ].filter(([, css]) => offEdgeFindings(INPUT_CSS, css).length === 0).map(([name]) => name);
  assert.deepEqual([...inputSurvivors, ...tokenSurvivors], [], 'these changes leave the off edge looking complete');
});

/* The edge is read on each dark surface a switch stands on: the page, a card, a
 * floating surface (a dialog, a menu, a drawer), the sunken rung and the track's own
 * fill. The set is discovered from the dark block, and the count is held, so a new
 * dark surface cannot join the ladder without being measured. */
const GROUNDS = surfaceTokens(TOKENS);

test('the off edge clears 3:1 on every dark surface a switch stands on', () => {
  assert.deepEqual(GROUNDS, ['--bg', '--bg-elevated', '--surface', '--surface-2', '--surface-3'],
    'the dark surfaces a switch stands on changed; measure the new set');
  assert.equal(themeToken(TOKENS, 'dark', '--switch-off-edge'), 'var(--muted)', 'the dark edge is not --muted');
  const vars = themeVars(TOKENS, 'dark');
  const edge = colourOf('var(--switch-off-edge)', vars);
  assert.ok(edge, 'the dark edge did not resolve to a colour');
  const low = GROUNDS.flatMap((ground) => {
    const r = ratio(edge, colourOf(`var(${ground})`, vars));
    assert.ok(Number.isFinite(r), `${ground} was not measured`);
    return r < 3 ? [`${ground} ${r.toFixed(2)}:1`] : [];
  });
  assert.deepEqual(low, [], 'the off edge misses 3:1');
  // A hairline grey edge misses 3:1, so the check can fail.
  const hairline = colourOf('var(--border)', vars);
  assert.ok(GROUNDS.some((ground) => ratio(hairline, colourOf(`var(${ground})`, vars)) < 3),
    'a hairline edge measured clear, so the check passes over a weak edge');
});

test('an added dark surface the edge misses is discovered and rejected', () => {
  const added = TOKENS.replace('  --seg-active-bg: #383350;', '  --surface-4: #8f89a6;\n  --seg-active-bg: #383350;');
  assert.ok(added !== TOKENS, 'the added surface did not land');
  const grounds = surfaceTokens(added);
  assert.ok(grounds.includes('--surface-4'), `the added surface was not discovered: ${grounds.join(', ')}`);
  const vars = themeVars(added, 'dark');
  const edge = colourOf('var(--switch-off-edge)', vars);
  assert.ok(edge, 'the dark edge did not resolve to a colour');
  const low = grounds.filter((ground) => ratio(edge, colourOf(`var(${ground})`, vars)) < 3);
  assert.deepEqual(low, ['--surface-4'], 'the added failing surface was not rejected');
});
