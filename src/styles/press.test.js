/* Rule: a press shrinks the control to 98% and never moves its box, and a hovered link card casts
 * a deeper shadow at once and never lifts (#1063).
 *
 * The press scale token and its reduced-motion value, every `:active` rule that sets a transform
 * (it is the shrink or nothing, so a drop cannot come back), the hover rule of a link card (a
 * shadow in a hover-capable media block, no transform, no transition on the shadow), the full
 * values of --elev-hover in both themes, and the ink on every pressed fill in all eight theme and
 * accent cells. Limits: it reads declarations and resolved tokens. It lays nothing out.
 *
 * why: docs/foundations.md#motion
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { AA_TEXT, colourOf, ratio, tokensFor, substitute } from '../../stories/lib/contrast.js';
import { geometryOf, layersOf } from '../../scripts/lib/box-shadow.js';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const SHEETS = [
  ...readdirSync(path.join(ROOT, 'src/styles')).filter((f) => f.endsWith('.css')).map((f) => `src/styles/${f}`),
  ...readdirSync(path.join(ROOT, 'react/src')).filter((f) => f.endsWith('.css')).map((f) => `react/src/${f}`),
];
const TOKENS = read('src/tokens/tokens.css');

/** Every leaf rule of a sheet, a media block's too: the body of a rule holds no brace. */
const rulesOf = (css) => [...decomment(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, selector, body]) => ({ selector: selector.trim().replace(/\s+/g, ' '), body }));
const declared = (body, property) => [...body.matchAll(new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;}]+)`, 'g'))]
  .map((m) => m[1].trim());

/** The transform every `:active` rule of the kit sets, with the sheet that sets it. The motion
 *  library's opt-in `.m-press` effect keeps its own 97% and is not a control's press. */
function pressTransforms(sheets = SHEETS.filter((file) => !file.endsWith('/motion.css')).map((file) => ({ file, css: read(file) }))) {
  return sheets.flatMap(({ file, css }) => rulesOf(css)
    .filter(({ selector }) => /:active/.test(selector))
    .flatMap(({ selector, body }) => declared(body, 'transform').map((value) => ({ file, selector, value }))));
}

/** What the transforms of a press break. The shrink is the token, and `none` takes it off. */
const pressFaults = (found) => found
  .filter(({ value }) => value !== 'none' && value !== 'scale(var(--press-scale))')
  .map(({ file, selector, value }) => `${file}: ${selector} presses with ${value}, not the shrink`);

test('a press is the shrink or nothing, and the kit has six shrinks', () => {
  const found = pressTransforms();
  assert.deepEqual(pressFaults(found), []);
  const shrinks = found.filter(({ value }) => value !== 'none').map(({ selector }) => selector);
  assert.equal(shrinks.length, 6, `the shrinks moved: ${shrinks.join(' | ')}`);
  for (const subject of ['.ui-btn:active', '.ui-glyph-action:active:enabled', '.ui-theme-choice__option:active .ui-theme-choice__pic', '.ui-card--interactive:active', '.ui-tile:enabled:active', '.ui-range__input:enabled:active ~ .ui-range__handle']) {
    assert.ok(shrinks.includes(subject), `${subject} no longer shrinks`);
  }
});

test('a press that loses its fill in forced colours keeps a Highlight outline and the focus ring', () => {
  const forced = (css) => [...decomment(css).matchAll(/@media \(forced-colors: active\)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)]
    .flatMap(([, inner]) => rulesOf(inner));
  for (const [file, subject] of [['src/styles/button.css', '.ui-btn:active'], ['src/styles/card.css', '.ui-card--interactive:active'], ['src/styles/tile.css', '.ui-tile:enabled:active']]) {
    const outlines = forced(read(file))
      .filter(({ selector }) => splitSelectorList(selector).includes(`${subject}:not(:focus-visible)`))
      .flatMap(({ body }) => declared(body, 'outline'));
    assert.deepEqual(outlines, ['2px solid Highlight'], `${file}: ${subject} has no Highlight outline in forced colours, so a press under reduced motion shows nothing`);
  }
});

test('the press check rejects a drop that comes back', () => {
  const sheets = SHEETS.filter((file) => !file.endsWith('/motion.css')).map((file) => ({ file, css: read(file) }));
  const button = sheets.find(({ file }) => file.endsWith('button.css'));
  const drop = { ...button, css: `${button.css}\n.ui-btn.ui-btn--soft:active { transform: translateY(1px); }` };
  assert.deepEqual(pressFaults(pressTransforms(sheets.map((s) => (s === button ? drop : s)))),
    ['src/styles/button.css: .ui-btn.ui-btn--soft:active presses with translateY(1px), not the shrink']);
  assert.deepEqual(pressFaults(pressTransforms(sheets)), [], 'without the mutation the sweep is clean');
});

test('the press scale is 98%, and reduced motion takes the shrink off and keeps the tone', () => {
  const normal = rulesOf(TOKENS.replace(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\n\}\n/, ''));
  assert.deepEqual(normal.flatMap(({ body }) => declared(body, '--press-scale')), ['0.98']);
  const reduced = TOKENS.match(/@media \(prefers-reduced-motion: reduce\) \{\s*:root \{ --press-scale: 1; \}\s*\}/);
  assert.ok(reduced, 'reduced motion no longer sets --press-scale to 1');
  assert.deepEqual(rulesOf(TOKENS).flatMap(({ body }) => declared(body, '--press-tone')), ['10%']);
});

// ---- the card ------------------------------------------------------------------------------

const CARD = decomment(read('src/styles/card.css'));
const cardRules = (css = CARD) => rulesOf(css).filter(({ selector }) => /\.ui-card--interactive/.test(selector));

/** What the hover of a link card does wrong. */
function hoverFaults(css = CARD) {
  const rules = cardRules(css);
  const out = [];
  const hovers = rules.filter(({ selector }) => /:hover/.test(selector));
  const shadowed = hovers.filter(({ body }) => declared(body, 'box-shadow').length);
  if (shadowed.length !== 1 || declared(shadowed[0].body, 'box-shadow')[0] !== 'var(--elev-hover)') {
    out.push('a hovered link card does not cast --elev-hover from one rule');
  }
  for (const { selector, body } of hovers) {
    if (declared(body, 'transform').length || declared(body, 'translate').length) out.push(`${selector} moves the card on hover`);
  }
  for (const { selector, body } of rules.filter(({ body: b }) => declared(b, 'transition').length)) {
    for (const value of declared(body, 'transition')) {
      if (/box-shadow|all/.test(value) || !/^transform var\(--dur-instant\) var\(--ease\)$/.test(value)) {
        out.push(`${selector} transitions ${value}: the shadow comes at once`);
      }
    }
  }
  if (!/@media \(hover: hover\) \{[^}]*\.ui-card--interactive:not\(\.ui-card--flat\):hover[^}]*--elev-hover/.test(css)) {
    out.push('the hover shadow is not limited to a screen that hovers');
  }
  return out;
}

test('a hovered link card casts at once, inside a hover-capable screen, and does not move', () => {
  assert.deepEqual(hoverFaults(), []);
  assert.ok(!/translateY\(-2px\)/.test(CARD), 'the 2px lift is back');
});

test('the hover check rejects a lift, a faded shadow and a shadow on touch', () => {
  assert.notEqual(hoverFaults(`${CARD}\n.ui-card--interactive:hover { transform: translateY(-2px); }`).length, 0);
  assert.notEqual(hoverFaults(CARD.replace('transition: transform var(--dur-instant) var(--ease);', 'transition: transform var(--dur-instant) var(--ease), box-shadow var(--dur-fast);')).length, 0);
  assert.notEqual(hoverFaults(CARD.replace('@media (hover: hover) {', '@media (min-width: 0px) {')).length, 0);
  assert.deepEqual(hoverFaults(), [], 'without the mutations the check is clean');
});

/** The geometry of each layer of --elev-hover in a theme, read from the resolved token. */
const hoverLayers = (theme) => layersOf(substitute('var(--elev-hover)', tokensFor(theme)))
  .map((layer) => ({ inset: /(^|\s)inset(\s|$)/.test(layer), ...geometryOf(layer), layer }));

test('--elev-hover is the measured pair in light, and the deeper cast with a top edge in dark', () => {
  const light = hoverLayers('light');
  assert.deepEqual(light.map(({ inset, x, y, blur, spread }) => [inset, x, y, blur, spread]),
    [[false, 0, 4, 6, -1], [false, 0, 2, 4, -2]]);
  const dark = hoverLayers('dark');
  assert.deepEqual(dark.map(({ inset, x, y, blur, spread }) => [inset, x, y, blur, spread]),
    [[false, 0, 10, 24, -8], [false, 0, 2, 6, -2], [true, 0, 1, 0, 0]]);
  // The top edge is what lets the hover read in dark, so it is a light ink and not a cast.
  assert.match(dark[2].layer, /color-mix\(in srgb, #ffffff 7%, transparent\)$/);
  assert.match(light[0].layer, /#1e1e32 10%/);
});

// ---- the tone ------------------------------------------------------------------------------

const ACCENTS = ['default', ...new Set([...read('src/tokens/accents.css').matchAll(/\[data-accent="([\w-]+)"\]/g)].map((m) => m[1]))];
const CELLS = ['dark', 'light'].flatMap((theme) => ACCENTS.map((accent) => ({ theme, accent })));
/** The hover brightness a primary button keeps while pressed: the filter scales each channel. */
const bright = (c, k) => c.slice(0, 3).map((v) => Math.min(255, v * k)).concat(1);

test('every pressed fill keeps its ink above the text floor, in all eight cells', () => {
  assert.equal(CELLS.length, 8, 'the cells moved');
  const faults = [];
  for (const { theme, accent } of CELLS) {
    const vars = tokensFor(theme, accent);
    const tone = Number.parseFloat(vars.get('--press-tone'));
    assert.equal(tone, 10);
    const fill = colourOf(`color-mix(in srgb, var(--accent-strong) ${100 - tone}%, var(--color-apliteni-primary-black))`, vars);
    const ink = colourOf('var(--accent-contrast)', vars);
    // The primary hover brightens by 1.1 and a press keeps the pointer, so the worse is judged.
    for (const [name, c] of [['pressed', fill], ['pressed under the hover brightness', bright(fill, 1.1)]]) {
      const r = ratio(ink, c);
      if (r < AA_TEXT) faults.push(`${theme}/${accent}: primary ${name} ${r.toFixed(2)}:1`);
    }
    const neutral = colourOf('var(--press-fill)', vars);
    const soft = colourOf(`color-mix(in srgb, var(--press-fill) ${100 - tone}%, var(--text))`, vars);
    for (const name of ['--text', '--strong']) {
      const r = ratio(colourOf(`var(${name})`, vars), soft);
      if (r < AA_TEXT) faults.push(`${theme}/${accent}: ${name} on the pressed soft fill ${r.toFixed(2)}:1`);
    }
    for (const name of ['--text', '--strong']) {
      const r = ratio(colourOf(`var(${name})`, vars), neutral);
      if (r < AA_TEXT) faults.push(`${theme}/${accent}: ${name} on the pressed neutral fill ${r.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(faults, []);
});

