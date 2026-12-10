/* Rule: a disabled checkbox or radio reads as unavailable — and keeps reading that
 * way under a pointer. why: #429, guidelines/accessibility-floor.md#disabled-control-legibility
 *
 * Rule: the Row hover. Under the pointer, a box or a radio and its label are one target: half of
 * the selected fill stands behind the label, checked or not, and an unchecked box takes the strong
 * edge. A block keeps its own hover, and only a device with hover shows it.
 * why: #860 rev_00a8058fcdd5/check-hover, docs/components/forms.md#checkbox-and-switch
 *
 * The paint is measured where every other disabled control is measured, by
 * stories/guidelines/accessibility-floor.test.js against the specimen #429 added.
 * Two things that walk cannot see are held here: it renders no hover, and it reads
 * no pseudo-element, so the mark inside a checked-and-off box is invisible to it.
 *
 * Limits: a declaration gate proves what the sheet says, not what a browser paints;
 * the browser evidence is in the PR. It scans `.ui-check` only. `.ui-input`,
 * `.ui-select` and `.ui-textarea` also carry unqualified `:hover` rules, outranked
 * by their own later `:disabled` rules at equal specificity — this gate models
 * neither specificity nor source order, so it would miss that pair drifting apart.
 * The Row hover gate reads the sheet too, so it proves the rules and their `(hover: hover)`
 * gate, not the paint. stories/choices.test.js rests the pointer on a label in a browser, and
 * the captures are in the PR. Its fill is 1.07:1 on a white card, under the 1.1:1 of a selected
 * fill: the owner chose it at that strength in rev_00a8058fcdd5.
 *
 * A floating panel re-declares the fill, so the Row hover shows on it: the floating-panel test
 * reads that rule in tokens.css, and measures half of the fill on `--bg-elevated` in both themes.
 * Limits: it names the modal, the drawer panel and the other panels of that one rule, so a new
 * floating surface must join the rule and this list. It resolves tokens, not the browser paint.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { colourOf, composite, parseColour, ratio, tokensFor } from '../../stories/lib/contrast.js';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(path.join(here, rel), 'utf8');
const INPUT_CSS = read('input.css');
const TOKENS = read('../tokens/tokens.css');

// Comments are blanked, not stripped: a commented-out rule must not count as a
// declaration, and the line numbers stay usable in a failure message.
const blank = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
const rules = (css) => [...blank(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, selector]) => !selector.trim().startsWith('@'))
  .map(([, selector, body]) => ({ selector: selector.trim(), body }));

/* Every way a hover rule can reach a `.ui-check` control, and whether the rule
 * excuses a disabled one. The subject is the SELECTOR, not the property: a hover
 * rule that moved from `border-color` to `background` or `box-shadow` would be the
 * same defect, so nothing here reads the body. `:enabled` and `:not(:disabled)`
 * are both accepted spellings; anything else is a leak. */
const ENABLED_ONLY = /:enabled\b|:not\(\s*:disabled\s*\)/;
function hoverLeaks(css) {
  return rules(css).flatMap(({ selector }) => splitSelectorList(selector)
    .filter((part) => /\.ui-check|\.ui-table__selection/.test(part) && part.includes(':hover') && !ENABLED_ONLY.test(part)));
}

/* A rule may list the kit's box and DataTable's selection box together, so a
 * selector is found as one member of a list, not as the whole prelude. */
const declaredIn = (selector) => {
  const rule = rules(INPUT_CSS).find((r) => splitSelectorList(r.selector).includes(selector));
  assert.ok(rule, `${selector} is not declared in input.css`);
  return rule.body;
};

const themeVars = (theme) => {
  const at = TOKENS.indexOf(`:root[data-theme="${theme}"]`);
  assert.notEqual(at, -1, `no :root[data-theme="${theme}"] block in tokens.css`);
  const body = TOKENS.slice(at, TOKENS.indexOf('\n}', at));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
};
const resolve = (vars, name, depth = 0) => {
  const value = vars[name];
  if (value === undefined || depth > 12) return value;
  const alias = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value);
  return alias ? resolve(vars, alias[1], depth + 1) : value;
};
const THEMES = ['dark', 'light'];

test('no hover rule lights a disabled checkbox or radio', () => {
  assert.deepEqual(hoverLeaks(INPUT_CSS), [],
    'a .ui-check hover rule fires on a control that cannot be clicked');
});

test('the hover scan rejects every way of writing the leak, and nothing else', () => {
  const caught = (rule) => hoverLeaks(rule).length > 0;
  const missed = [
    '.ui-check input:hover { border-color: var(--accent); }',
    '.ui-check:hover input { border-color: var(--accent); }',
    '.ui-check input[type="radio"]:hover { border-color: var(--accent); }',
    // A different property is the same defect: the subject is the selector.
    '.ui-check input:hover { background: var(--accent); }',
    '.ui-check input:hover { box-shadow: 0 0 0 2px var(--accent); }',
    '.ui-check input:hover { border-color: var(--accent) !important; }',
    '@media (min-width: 560px) { .ui-check input:hover { border-color: var(--accent); } }',
    '@supports (color: red) { .ui-check input:hover { border-color: var(--accent); } }',
    '.ui-check input:enabled:hover, .ui-check input:hover { border-color: var(--accent); }',
    '.ui-check input:focus-visible, .ui-check input:hover { border-color: var(--accent); }',
    ':where(.ui-check) input:hover { border-color: var(--accent); }',
    '.ui-check input:not(:checked):hover { border-color: var(--accent); }',
    '.ui-table__selection input[type="checkbox"]:hover { border-color: var(--accent); }',
  ].filter((rule) => !caught(rule));
  assert.deepEqual(missed, [], 'these light a disabled control and the scan lets them through');

  for (const fine of [
    '.ui-check input:enabled:hover { border-color: var(--accent); }',
    '.ui-check input:hover:enabled { border-color: var(--accent); }',
    '.ui-check input:not(:disabled):hover { border-color: var(--accent); }',
    '.ui-check input:enabled:hover, .ui-check input:enabled:focus-visible { border-color: var(--accent); }',
    '.ui-table__selection input[type="checkbox"]:enabled:hover:not(:focus-visible) { border-color: var(--accent); }',
    // Not a .ui-check rule, and not a hover rule.
    '.ui-input:hover { border-color: var(--field-edge-hover); }',
    '.ui-check input:disabled { cursor: not-allowed; }',
    '/* .ui-check input:hover { border-color: var(--accent); } */',
  ]) {
    assert.equal(caught(fine), false, `false positive on: ${fine}`);
  }
});

/* The `@media (hover: hover)` bodies of a sheet, and the sheet without them. */
function hoverGated(css) {
  const text = blank(css);
  const inside = [];
  let outside = '';
  let from = 0;
  for (const m of text.matchAll(/@media\s*\(hover:\s*hover\)\s*\{/g)) {
    if (m.index < from) continue;
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < text.length && depth > 0; i += 1) depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0;
    outside += text.slice(from, m.index);
    inside.push(text.slice(m.index + m[0].length, i - 1));
    from = i;
  }
  return { inside: inside.join('\n'), outside: outside + text.slice(from) };
}

const ROW_FILL = '.ui-check:not(.ui-check-list--blocks *):has(input:enabled):hover::after';
const ROW_EDGE = '.ui-check:hover input:enabled:not(:focus-visible)';
const BLOCK_HOVER = '.ui-check-list--blocks > .ui-check:has(input:enabled):hover:not(:has(input:checked))';
// A `.ui-check` hover rule outside a block: the label or its box, not `.ui-check-list`.
const LABEL_HOVER = /(?:^|[\s>+~(])\.ui-check(?![-\w])[^,]*:hover/;

/** Everything the Row hover needs, as one finding per missing piece. */
function rowHoverFindings(css) {
  const out = [];
  const { inside, outside } = hoverGated(css);
  const body = (sheet, selector) => rules(sheet).filter((r) => splitSelectorList(r.selector).includes(selector)).map((r) => r.body).join(' ');
  const fill = body(inside, ROW_FILL);
  if (!fill) out.push('the row fill is not declared under (hover: hover)');
  const half = /background:\s*([^;]+);/.exec(body(css, BLOCK_HOVER))?.[1].trim();
  if (!half || !/var\(--selected-fill\) 50%/.test(half)) out.push('the block hover is no longer half of the selected fill');
  if (fill && /background:\s*([^;]+);/.exec(fill)?.[1].trim() !== half) out.push('the row fill is not the block hover fill');
  if (fill && !/content:\s*""/.test(fill)) out.push('the row fill draws nothing');
  if (fill && !/z-index:\s*-1/.test(fill)) out.push('the row fill covers the words');
  if (!/isolation:\s*isolate/.test(body(inside, '.ui-check:not(.ui-check-list--blocks *)'))) out.push('the row fill can fall behind the card');
  if (!/border-color:\s*var\(--strong\)/.test(body(inside, ROW_EDGE))) out.push('the pointer on the words leaves the box edge at rest');
  const ungated = rules(outside).flatMap((r) => splitSelectorList(r.selector))
    .filter((part) => LABEL_HOVER.test(part) && !part.includes('.ui-check-list--blocks'));
  for (const part of ungated) out.push(`${part} shows a hover on a touch screen`);
  return out;
}

test('the Row hover is declared under (hover: hover) and stays out of a block', () => {
  assert.deepEqual(rowHoverFindings(INPUT_CSS), []);
});

test('the Row hover gate rejects each way of losing it', () => {
  const mutate = (from, to) => {
    assert.ok(INPUT_CSS.includes(from), `mutation target moved: ${from}`);
    return INPUT_CSS.replace(from, to);
  };
  const survivors = [
    ['the gate removed', mutate('@media (hover: hover) {\n  .ui-check:hover', '@media (min-width: 0) {\n  .ui-check:hover')],
    ['the fill reaches a block', INPUT_CSS.replaceAll('.ui-check:not(.ui-check-list--blocks *)', '.ui-check')],
    ['the fill at full strength', mutate('border-radius: var(--radius-xs);\n    background: color-mix(in srgb, var(--selected-fill) 50%, transparent);', 'border-radius: var(--radius-xs);\n    background: var(--selected-fill);')],
    ['the fill over the words', mutate('z-index: -1;\n    inset', 'z-index: 0;\n    inset')],
    ['the fill under the card', mutate('position: relative; isolation: isolate; }', 'position: relative; }')],
    ['the label edge removed', mutate('.ui-check:hover input:enabled:not(:focus-visible) { border-color: var(--strong); }', '')],
    ['the box edge back outside the gate', `${INPUT_CSS}\n.ui-check input:enabled:hover:not(:focus-visible) { border-color: var(--strong); }`],
  ].filter(([, css]) => rowHoverFindings(css).length === 0).map(([name]) => name);
  assert.deepEqual(survivors, [], 'these changes leave the Row hover looking complete');
  // A disabled row: the leak scan above catches a fill that lost `:has(input:enabled)`.
  assert.ok(hoverLeaks(mutate(ROW_FILL, '.ui-check:not(.ui-check-list--blocks *):hover::after')).length > 0,
    'a row fill on a disabled row passes the leak scan');
});

/* Elevation: a floating panel re-declares the selected fill as --surface-2, because --surface-3
 * is 1.04:1 on the dark --bg-elevated, and the Row hover takes half of it. */
const PANELS = ['.amenu', '.ui-app__drawer', '.ui-cmdk__panel', '.ui-dropdown__panel', '.ui-drawer__panel',
  '.ui-react-app__menu', '.rx-modal', '.vsw__menu'];
const ROW_HOVER_FLOOR = 1.07; // the owner's 1.07:1 on a white card, rev_00a8058fcdd5
const floatingFindings = (tokens) => {
  const out = [];
  const rule = rules(tokens).find((r) => /--selected-fill:\s*var\(--surface-[23]\)/.test(r.body) && r.selector.includes('.amenu'));
  const declared = /--selected-fill:\s*(var\(--surface-\d\))/.exec(rule?.body ?? '')?.[1] ?? 'var(--surface-3)';
  const listed = rule ? splitSelectorList(rule.selector) : [];
  for (const panel of PANELS) if (!listed.includes(panel)) out.push(`${panel} does not re-declare the selected fill`);
  const half = 'color-mix(in srgb, var(--selected-fill) 50%, transparent)';
  for (const theme of THEMES) {
    const vars = new Map(tokensFor(theme)).set('--selected-fill', declared);
    const ground = colourOf('var(--bg-elevated)', vars);
    const step = ratio(ground, composite(colourOf(half, vars), ground));
    if (step < ROW_HOVER_FLOOR) out.push(`the Row hover is ${step.toFixed(2)}:1 on --bg-elevated in ${theme}`);
  }
  return out;
};

test('the Row hover shows on a floating panel, in light and in dark', () => {
  assert.deepEqual(floatingFindings(TOKENS), []);
});

test('the floating-panel gate rejects a panel that keeps the surface-3 fill', () => {
  for (const panel of ['.rx-modal', '.ui-drawer__panel']) {
    const at = TOKENS.indexOf('.amenu,\n.ui-app__drawer,');
    const dropped = TOKENS.slice(0, at) + TOKENS.slice(at).replace(`${panel},\n`, '');
    assert.ok(at > 0 && dropped !== TOKENS, `mutation target moved: ${panel}`);
    assert.equal(floatingFindings(dropped).length, 1, `${panel} dropped from the rule passes`);
  }
  assert.ok(floatingFindings(TOKENS.replace(/(\.vsw__menu \{\s*--selected-fill:\s*)var\(--surface-2\)/, '$1var(--surface-3)')).length > 0,
    'a surface-3 fill on a floating panel passes');
});

/* The state has to be visible whether the box is empty or marked. An empty box
 * changes its own background and edge; a marked one also has to drop the accent,
 * because a full-strength accent fill IS the kit's "on and available" — the same
 * reason a disabled primary button gives its accent up (#220). */
test('the disabled box repaints, empty and marked', () => {
  const declared = (selector) => declaredIn(selector);
  const empty = declared('.ui-check input:disabled');
  assert.match(empty, /background:\s*var\(--disabled-surface\)/, 'the empty box keeps the live surface');
  assert.match(empty, /border-color:\s*var\(--disabled-border\)/, 'the empty box keeps the live edge');
  assert.match(empty, /cursor:\s*not-allowed/, 'the empty box still invites a click');

  const marked = declared('.ui-check input:disabled:checked');
  assert.doesNotMatch(marked, /var\(--accent\b/, 'a marked disabled box keeps the accent');
  assert.match(marked, /background:\s*var\(--disabled-ink\)/, 'a marked disabled box has no fill of its own');

  const label = declared('.ui-check:has(input:disabled)');
  assert.match(label, /color:\s*var\(--disabled-ink\)/, 'the words beside a disabled box keep body ink');
  assert.match(label, /cursor:\s*not-allowed/, 'the label is the click target and still invites a click');
  // A paint, not a fade: `opacity` takes the label and its box toward the ground
  // together, which is what #220 settled against.
  for (const selector of ['.ui-check input:disabled', '.ui-check input:disabled:checked', '.ui-check:has(input:disabled)']) {
    assert.doesNotMatch(declared(selector), /opacity\s*:/, `${selector} fades instead of painting`);
  }
});

/* The tick and the dot live in `::after`, which the story walk does not read, so
 * their pair is measured here. Inverting the token pair keeps the mark's contrast
 * on the off fill equal to the ink-on-surface pair the rest of the kit measures. */
test('the mark inside a marked disabled box stays legible on it, in both themes', () => {
  const tick = declaredIn('.ui-check input[type="checkbox"]:disabled:checked::after');
  const dot = declaredIn('.ui-check input[type="radio"]:disabled:checked::after');
  const dash = declaredIn('.ui-check input[type="checkbox"]:disabled:indeterminate::after');
  assert.match(tick, /border-color:\s*var\(--disabled-surface\)/, 'the disabled tick keeps --accent-contrast');
  assert.match(dot, /background:\s*var\(--disabled-surface\)/, 'the disabled dot keeps --accent-contrast');
  assert.match(dash, /border-color:\s*var\(--disabled-surface\)/, 'the disabled dash keeps --accent-contrast');

  const expected = { dark: '6.24', light: '6.11' };
  for (const theme of THEMES) {
    const vars = themeVars(theme);
    const mark = parseColour(resolve(vars, '--disabled-surface'));
    const fill = parseColour(resolve(vars, '--disabled-ink'));
    assert.equal(ratio(mark, fill).toFixed(2), expected[theme],
      `${theme}: the disabled mark's pair moved off the measured token pair`);
  }
});

/* The resting box, which every live state starts from. Its edge is the control's only
 * boundary, so it is held to the 3:1 non-text floor on each ground a box stands on: its
 * own fill, the page, a card, a menu and a hovered row. A grey fill read as off (#814,
 * rev_136bd26bc559/d21), so the fill is a field's.
 * Limits: the grounds are a named list, not discovered; a selected row is left out because
 * a box on it is checked and wears the accent. Disabled paint is held by the tests above. */
test('the resting box takes a field fill and an edge of 3:1 on every ground, in both themes', () => {
  const body = declaredIn('.ui-check input');
  assert.match(body, /background:\s*var\(--field-bg\)/, 'the resting box is not filled as a field');
  const edge = /border:\s*[\d.]+px\s+solid\s+(var\(--[\w-]+\))/.exec(body);
  assert.ok(edge, 'the resting box has no solid edge in a custom property');
  const grounds = ['--field-bg', '--bg', '--surface', '--bg-elevated', '--surface-3'];
  const low = THEMES.flatMap((theme) => grounds.map((ground) => {
    const vars = tokensFor(theme);
    return { theme, ground, step: ratio(colourOf(edge[1], vars), colourOf(`var(${ground})`, vars)) };
  })).filter(({ step }) => step < 3).map(({ theme, ground, step }) => `${theme} ${ground} ${step.toFixed(2)}`);
  assert.deepEqual(low, [], `the resting edge ${edge[1]} misses 3:1`);
});

/* The specimen is the gate's subject. Without it the accessibility-floor walk finds
 * the new rules in the sheet and measures none of them, and this whole state goes
 * back to being unrendered. */
test('a story renders a disabled checkbox and a disabled radio', () => {
  const story = readFileSync(path.join(here, '../../react/src/SwitchCheckbox.stories.tsx'), 'utf8');
  const calls = [...story.matchAll(/<Checkbox\b([^>]*)\/>/g)].map((m) => m[1]);
  const off = calls.filter((props) => /\bdisabled\b/.test(props));
  assert.ok(off.some((props) => !/type=/.test(props)), 'no disabled checkbox in the specimen');
  assert.ok(off.some((props) => /type="radio"/.test(props)), 'no disabled radio in the specimen');
  assert.ok(off.some((props) => /\b(?:defaultChecked|checked)\b/.test(props)), 'no marked-and-disabled control in the specimen');
});
