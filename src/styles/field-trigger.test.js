/* Rule: in a form field a dropdown trigger has the text input's height and keeps the pill.
 * The text input has the field corner since #836, so the two corners differ. The chosen
 * value has the input's regular weight and normal letter spacing, and no colour of its own.
 * why: docs/components/forms.md#fields, #812, #836
 *
 * Limits: it reads declarations and resolves tokens from tokens.css. It does not lay
 * anything out, and it reads no cascade, so a later rule that overrides the field trigger
 * is not caught here.
 *
 * The same cells hold a second rule: a dropdown with a search field keeps its 280px floor in a
 * field, so the field shows its search text, and stays inside the view. #924
 *
 * A third rule: in a field the day calendar keeps its own width, so its month caption and its
 * seven weekday names each keep one line, while a list panel stays as wide as its trigger. #1006
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { markup } from '../../stories/lib/react-markup.js';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';
import { inlineLocals } from '../../stories/lib/contrast.js';

// The browser half's switches, read from the environment.
const { env } = process;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const mediaBody = (css, media) => new RegExp(`@media ${media.replace(/[()]/g, '\\$&')} \\{([\\s\\S]*?)\\n\\}`).exec(decomment(css))?.[1];

const TRIGGER = '.ui-field > .ui-dropdown > .ui-dropdown__trigger';
const VALUE = `${TRIGGER} .ui-dropdown__value`;
// The rule this gate holds, deleted. Both halves must reject it.
const MUTATION = ['the field trigger rule removed', 'src/styles/dropdown.css',
  /\.ui-field > \.ui-dropdown > \.ui-dropdown__trigger \{\n[^}]*\}\n/, ''];
// The touch size written as an offset of the host's scale, as it was before #812's review.
const SCALED = ['the touch size scaled with --text-base', 'src/styles/dropdown.css',
  /(\.ui-field > \.ui-dropdown > \.ui-dropdown__trigger \{ font-size: )16px;/, '$1calc(var(--text-base) + 1.5px);'];
// The value semibold again, as the top bar's switcher drew it.
const HEAVY = ['the field value rule removed', 'src/styles/dropdown.css',
  /\.ui-field > \.ui-dropdown > \.ui-dropdown__trigger \.ui-dropdown__value \{[^}]*\}\n/, ''];
// A long value let wrap again.
const WRAP = ['a long value let wrap', 'src/styles/dropdown.css', /(overflow: hidden;)\n  white-space: nowrap;(\n  text-overflow: ellipsis;\n  text-align: start;)/, '$1$2'];
// The search floor in a field removed, as it was before #924.
const SEARCH_FLOOR_OFF = ['the search floor in a field removed', 'src/styles/dropdown.css',
  /\.ui-field > \.ui-dropdown > \.ui-dropdown__panel\.ui-dropdown__panel--search \{[^}]*\}\n/, ''];
const SEARCH_FLOOR = 280;
// The calendar's own width in a field removed, as it was before #1006.
const CALENDAR = '.ui-field > .ui-dropdown > .ui-dropdown__panel.ui-datepicker__panel';
const SQUEEZED = ['the calendar width in a field removed', 'react/src/DatePicker.css',
  /\.ui-field > \.ui-dropdown > \.ui-dropdown__panel\.ui-datepicker__panel \{[^}]*\}\n/, ''];

const mutate = (p, css, mutation) => {
  if (!mutation || mutation[1] !== p) return css;
  const broken = css.replace(mutation[2], mutation[3]);
  assert.notEqual(broken, css, `${mutation[0]}: the mutation did not apply, so it proves nothing`);
  return broken;
};

const tokens = Object.fromEntries([...read('src/tokens/tokens.css').matchAll(/(--[\w-]+):\s*([^;]+);/g)]
  .reverse().map((m) => [m[1], m[2].trim()]));
// Tokens, then one `calc(<px> ± <px>)`, the only arithmetic the kit's offsets use.
const resolve = (value) => value.replace(/var\((--[\w-]+)\)/g, (_, name) => {
  // Height tokens live in button.css, not tokens.css; the gate does not compare height,
  // so an unknown token stays spelled out and a compared value still differs on a typo.
  return name in tokens ? resolve(tokens[name]) : `var(${name})`;
}).replace(/^calc\(([\d.]+)px ([+-]) ([\d.]+)px\)$/, (_, a, op, b) => `${op === '+' ? +a + +b : a - b}px`);

/** The declarations of every rule whose selector list holds exactly `selector`, outside any @media, later ones last. */
function declarations(css, selector, media = null) {
  let body = decomment(css);
  if (media) {
    const block = new RegExp(`@media ${media.replace(/[()]/g, '\\$&')} \\{([\\s\\S]*?)\\n\\}`).exec(body);
    if (!block) return null;
    body = block[1];
  } else {
    body = body.replace(/@media[^{]*\{[\s\S]*?\n\}/g, '');
  }
  let found = null;
  for (const m of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (splitSelectorList(m[1]).map((s) => s.trim().replace(/\s+/g, ' ')).includes(selector)) {
      found = { ...found, ...Object.fromEntries([...inlineLocals(m[2]).matchAll(/([\w-]+)\s*:\s*([^;]+)/g)].map((d) => [d[1], resolve(d[2].trim())])) };
    }
  }
  return found;
}

/** What the field trigger does wrong against the input, read from source. */
function sourceFaults(mutation) {
  const dropdown = mutate('src/styles/dropdown.css', read('src/styles/dropdown.css'), mutation);
  const input = declarations(read('src/styles/input.css'), '.ui-input');
  const field = declarations(dropdown, TRIGGER);
  const touch = declarations(dropdown, TRIGGER, '(pointer: coarse)');
  const pill = declarations(dropdown, '.ui-dropdown__trigger');
  const out = [];
  if (!field) return [`dropdown.css has no ${TRIGGER} rule`];
  // The trigger is a control the reader presses, so it keeps the pill. #836
  const corner = field['border-radius'] ?? pill['border-radius'];
  if (corner !== resolve('var(--radius-pill)')) out.push(`radius ${corner}, not the pill`);
  const block = (padding) => padding.split(/\s+/)[0];
  // The field rule holds the grid; the trigger's own rule holds the size, so a field
  // dropdown of each size keeps the trigger's step. A field trigger with no size class
  // reads the same as the input: md, and the form promotion raises both to lg.
  if (block(field.padding ?? pill.padding) !== block(input.padding)) out.push(`block padding ${block(field.padding ?? pill.padding)}, the input's is ${block(input.padding)}`);
  if ((field['font-size'] ?? pill['font-size']) !== input['font-size']) out.push(`font size ${field['font-size'] ?? pill['font-size']}, the input's is ${input['font-size']}`);
  const net = /font-size:\s*(\d+px)/.exec(read('src/styles/field-zoom.css'))[1];
  if (touch?.['font-size'] !== net) out.push(`touch font size ${touch?.['font-size']}, the input's is ${net}`);
  // Written flat, as the net is, so a host's scale cannot move it off the input.
  if (!new RegExp(`\\{\\s*font-size:\\s*${net};`).test(mediaBody(dropdown, '(pointer: coarse)') ?? '')) out.push(`touch font size is not the net's flat ${net}`);
  if (pill['border-radius'] !== resolve('var(--radius-pill)')) out.push(`the trigger outside a field lost the pill: ${pill['border-radius']}`);
  // The value reads as the input's text. A colour here would outrank the off and placeholder inks.
  const value = declarations(dropdown, VALUE);
  if (value?.['font-weight'] !== resolve('var(--weight-normal)')) out.push(`value weight ${value?.['font-weight']}, the input's is regular`);
  if (value?.['letter-spacing'] !== 'normal') out.push(`value letter spacing ${value?.['letter-spacing']}, the input's is normal`);
  if (value && 'color' in value) out.push(`the value sets colour ${value.color}`);
  const calendar = declarations(mutate('react/src/DatePicker.css', read('react/src/DatePicker.css'), mutation), CALENDAR);
  if (calendar?.['inline-size'] !== 'max-content') out.push(`the calendar in a field is ${calendar?.['inline-size'] ?? 'the field rule\'s'} wide, not its own`);
  return out;
}

test('source: the field trigger keeps the pill and takes the input block padding and size', () => {
  assert.deepEqual(sourceFaults(), []);
});

for (const mutation of [MUTATION, SCALED, HEAVY, SQUEEZED]) {
  test(`source: the gate rejects ${mutation[0]}`, () => {
    assert.ok(sourceFaults(mutation).length > 0);
  });
}

