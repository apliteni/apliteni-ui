// Every glyph the kit ships is decorative. This is the rule the rest of the kit
// leans on: because icon() is hidden, an icon-only control has to name itself.
// If this file ever goes green with the attributes removed, that contract is
// broken and every icon-only button in the kit quietly loses its name.
//
// Measure behavior instead of matching the source text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { icon, iconNames, iconCategories, iconOnlyAllowed, iconOnlyNames, sun, moon } from './icons.js';

test('icon() hides every glyph from assistive tech', () => {
  for (const name of iconNames) {
    const svg = icon(name);
    assert.match(svg, /<svg[^>]*\saria-hidden="true"/, `${name} is not aria-hidden`);
    assert.match(svg, /<svg[^>]*\sfocusable="false"/, `${name} is focusable`);
  }
});

test('an unknown name still emits a hidden, empty glyph — never a bare graphic', () => {
  const svg = icon('no-such-glyph');
  assert.match(svg, /aria-hidden="true"/);
  assert.match(svg, /><\/svg>$/);
});

test('a class still lands on the svg alongside the a11y attributes', () => {
  const svg = icon('check', 'ui-lead');
  assert.match(svg, /class="ui-lead"/);
  assert.match(svg, /aria-hidden="true"/);
});

// Rule: a glyph is declared in exactly one group.
//
// `card`, `chart` and `doc` were once declared twice, and nothing broke: the flat ICONS
// map takes the last spread, so icon() still resolved. What went wrong was quieter —
// iconCategories listed both, so the catalogue filed one glyph under two headings.
//
// The groups are discovered from iconCategories rather than named here, so a group added
// to that array joins this gate by existing.
test('no glyph is declared in more than one group', () => {
  const homes = new Map();
  for (const { name, names } of iconCategories) {
    for (const glyph of names) homes.set(glyph, [...(homes.get(glyph) || []), name]);
  }
  const shared = [...homes].filter(([, groups]) => groups.length > 1);
  assert.deepEqual(
    shared.map(([glyph, groups]) => `${glyph}: ${groups.join(' + ')}`),
    [],
    'a glyph is catalogued under more than one heading',
  );
});

// The count the gate above cannot see on its own. iconNames comes from the flat map,
// which silently collapses a re-declaration while the groups still carry both, so holding
// the two totals equal is what makes a duplicate arithmetic rather than a judgement.
test('the groups declare exactly as many glyphs as the kit ships', () => {
  const declared = iconCategories.reduce((n, { names }) => n + names.length, 0);
  assert.equal(declared, iconNames.length,
    `${declared} declarations for ${iconNames.length} glyphs — ${declared - iconNames.length} of them reuse a name already taken`);
});

// Rule: the numbers icon()'s own header argues for are the numbers it emits.
//
// The header at the top of icons.js promises 24×24, a 1.7 stroke, currentColor and no
// fill, and every glyph is drawn against those. They lived only in the template literal,
// so a stray edit could change every glyph at once and no test would notice.
// Measure behavior instead of matching the source text.
test('the emitter ships the numbers its header argues for', () => {
  for (const [attr, value] of Object.entries({
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.7',
  })) {
    assert.match(icon('check'), new RegExp(`<svg[^>]*\\s${attr}="${value}"`),
      `the emitter no longer sets ${attr}="${value}"`);
  }
});

// Rule: icon-only is allowed for a closed list of actions, and every glyph on
// that list is one the kit actually ships. The list is what stories/guidelines/
// iconography.test.js reviews call sites against; if a name here stopped
// existing, that gate would pass by checking against nothing.
test('every glyph the icon-only list allows is a glyph the kit ships', () => {
  for (const glyph of Object.keys(iconOnlyAllowed)) {
    assert.ok(iconNames.includes(glyph), `iconOnlyAllowed names ${glyph}, which the kit does not ship`);
  }
});

// Rule: the closed list and the names its actions go by stay one decision. Two
// maps keyed the same way drift apart silently, and a glyph with no names entry
// would pass the semantic half of the gate by having nothing to check against.
test('every allowed glyph names the words its action goes by', () => {
  assert.deepEqual(Object.keys(iconOnlyNames), Object.keys(iconOnlyAllowed),
    'iconOnlyNames and iconOnlyAllowed list different glyphs, in a different order');
  for (const [glyph, words] of Object.entries(iconOnlyNames)) {
    assert.ok(words.length > 0, `${glyph} allows every name, which checks nothing`);
    for (const word of words) {
      assert.equal(word, word.toLowerCase(), `${glyph}: "${word}" is compared lowercased`);
      assert.doesNotMatch(word, /\s/, `${glyph}: "${word}" is an opening word, not a phrase`);
    }
  }
});

test('the standalone theme glyphs are hidden too', () => {
  for (const [name, svg] of Object.entries({ sun, moon })) {
    assert.match(svg, /aria-hidden="true"/, `${name} is not aria-hidden`);
    assert.match(svg, /focusable="false"/, `${name} is focusable`);
  }
});

// Rule: brand marks are the vendors' filled artwork, and the X platform mark
// sits in BRAND beside github and linkedin. `x` is the close glyph, so the X
// mark is `xBrand`. A filled path carries fill="currentColor" stroke="none",
// while github and linkedin keep the line stroke they entered with (#51).
test('brand marks are filled vendor artwork, and the close x stays a line glyph', () => {
  const brand = iconCategories.find((c) => c.name === 'Brand').names;
  const filled = brand.filter((n) => n !== 'github' && n !== 'linkedin');
  assert.ok(filled.includes('xBrand'), 'the X platform mark is in the Brand group');
  for (const name of filled) {
    assert.match(icon(name), /fill="currentColor"[\s\S]*stroke="none"/, `${name} is not a filled mark`);
  }
  for (const name of ['github', 'linkedin']) {
    assert.doesNotMatch(icon(name), /fill="currentColor"/, `${name} must keep its line stroke`);
  }
  assert.match(icon('x'), /M18 6L6 18/, 'the close glyph x is unchanged');
});
