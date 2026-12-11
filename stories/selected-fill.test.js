// Rule: a selected item is marked by a background highlight, and the highlight is one
// a reader can see on the ground that item stands on.
//
// Artur settled it on #578 round r34, on the open rail's current row: "Outline only for
// focus. Selected - use background highlight." Taking the edges off is half the change;
// the other half is that the fill left behind has to carry the mark. It did not. The
// kit paints a selected row `--surface`, and in the LIGHT theme `--surface` and
// `--bg-elevated` are both #ffffff — 1.000:1 — so on a card, a menu panel or a rail the
// fill drew nothing at all and the edge had been the whole mark. Removing the edge
// without moving the fill would have left those rows unmarked.
//
// So this measures the pair: every selected item's fill against the ground its own
// component paints under it, in both themes, against a floor.
//
// THE FLOOR is 1.1:1, which is not a WCAG number and is not pretending to be. WCAG has
// no contrast requirement for a background that carries no information by itself —
// these rows carry their own text at the kit's own ink ratios, which stories/contrast
// .test.js measures. 1.1:1 is the step the kit's own surfaces take between rungs, and
// it is the number below which a fill stops reading as a fill: --surface on
// --bg-elevated is 1.000 and was invisible, --surface-3 on --bg-elevated is 1.041 and
// is the next thing to it.
//
// EVERY FILL, NOT THE FIRST ONE. The #590 review appended
// `.ui-nav__item.is-active { background: var(--surface) }` to this gate's own copy of
// the sheets and all three tests still passed: the reading took the FIRST rule matching
// a selector and a later rule is what a reader sees. So a subject is now measured
// against EVERY background its selector is given, wherever it is given — a second rule
// later in the file, a rule inside a width query, a consumer sheet's override. The last
// test below proves it by making exactly that mutation and watching it fail. Measuring
// all of them rather than the cascade winner also keeps a width query honest: the narrow
// branch's plate is a fill a reader sees at that width, not one a desk-width cascade
// hides. src/styles/code-chip.test.js takes the winner instead, because the step a chip
// takes is a question about one rendered pair rather than about every rule.
//
// DISCOVERY, so a new selected fill cannot ship unmeasured. Every rule in src/**.css and
// react/src/**.css whose own last compound carries a selected marker — `.is-active`,
// `.is-current`, `.is-selected`, `.cur`, `aria-pressed`, `aria-selected`, `:has(:checked)` — and which declares a
// background, has to land in one of four buckets or this gate fails naming it:
//
//  - a SUBJECT, measured below;
//  - NO FILL, a rule that takes a fill away (`none`, `transparent`) because the mark is
//    somewhere else — the underline strip's bar, the folded rail's plate, the check of a
//    dropdown's chosen row (the owner took that row's fill off in #1079);
//  - an ACCENT mark, whose contrast is the accent ledger's subject and
//    stories/contrast.test.js's, not a step between two surfaces;
//  - a named EXCLUSION, each with the issue that owns it; none stands today.
//
// A box painted WITHIN a selected row rather than being the row's own mark — a count
// badge, an icon tile — is not discovered at all: its marker sits on an ancestor
// compound and the rule is about the box, not about the selection. What step such a box
// takes is stories/code-chip.test.js's and stories/contrast.test.js's subject.
//
// COVERAGE LIMITS. The grounds are named, not discovered: a row's ground is the
// component's own container, and no reader of the stylesheets can tell which container
// a given row ends up inside. Each one is cited to the rule that paints it, and every
// subject and exclusion below is asserted to still resolve to a real rule, so a renamed
// selector fails rather than silently measuring nothing. An item whose ground is not
// fixed by its own component cannot be a subject: the pager stands on the page in one
// showcase and on a card in another, so its accent fill is checked against both grounds
// in a test of its own.
// Interaction states (`:hover`, `:focus-visible`) are not discovered — they paint over
// the mark rather than being it, and stories/focus-ring.test.js owns what focus draws.
// `@media (forced-colors: active)` is dropped whole: the mode repaints author colours,
// and a ratio between two system colours is not a number this gate can hold anyone to.
// This reads the sheets as text and measures no pixels.
//
// why: docs/foundations.md#the-focus-ring
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { AA_TEXT, colourOf, kitCssFor, parseColour, ratio, rgbOf, substitute, tokensFor } from './lib/contrast.js';
import { icon } from '../src/assets/icons.js';
import { reactKit } from './lib/react-markup.js';

// The subjects are the React SidebarNav and Pagination, rendered to static markup, and a
// palette row written the way the React CommandPalette writes one; the rules under test
// are the kit's CSS.
const { h, render, kit } = await reactKit();
const pagination = (props) => render(h(kit.Pagination, props));
const sidebarNav = ({ items, active, collapsed }) => render(h(kit.SidebarNav, { items, active, collapsed }));
/** One palette row as <CommandPalette> draws the first, active row of its list. */
const commandPaletteRow = ({ label, description, icon: glyph, badge, shortcut = [], danger, confirm }) =>
  render(h('div', {
    className: ['ui-cmdk__item', danger && 'is-danger', 'is-active'].filter(Boolean).join(' '),
    role: 'option', tabIndex: -1, 'aria-selected': true, 'aria-haspopup': danger && confirm ? 'dialog' : undefined,
  },
  glyph && h('span', { className: 'ui-cmdk__ic', 'aria-hidden': 'true', dangerouslySetInnerHTML: { __html: icon(glyph) } }),
  h('span', { className: 'ui-cmdk__main' }, h('span', { className: 'ui-cmdk__label' }, label),
    description && h('span', { className: 'ui-cmdk__desc' }, description)),
  badge && h('span', { className: 'ui-cmdk__badge' }, badge),
  shortcut.length > 0 && h('span', { className: 'ui-cmdk__keys', 'aria-hidden': 'true' },
    ...shortcut.map((k) => h('kbd', { key: k, className: 'ui-cmdk__key' }, k)))));

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The floor a fill has to clear to read as a fill. See the header. */
export const FILL_FLOOR = 1.1;

/** Comments blanked, newlines kept, so a reason beside a rule is never read as CSS. */
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));

/** `@media (forced-colors: active) { ... }` removed whole, braces matched. */
const dropForcedColours = (css) => {
  let out = css;
  for (;;) {
    const at = out.search(/@media\s*\(\s*forced-colors\s*:\s*active\s*\)[^{]*\{/);
    if (at < 0) return out;
    let depth = 0;
    let end = out.indexOf('{', at);
    for (let i = end; i < out.length; i += 1) {
      if (out[i] === '{') depth += 1;
      if (out[i] === '}') { depth -= 1; if (depth === 0) { end = i; break; } }
    }
    out = out.slice(0, at) + out.slice(end + 1);
  }
};

const files = ['src', 'react/src'].flatMap((base) => readdirSync(path.join(root, base), { recursive: true })
  .filter((file) => String(file).endsWith('.css')).map((file) => `${base}/${file}`));
const source = files.map((file) => readFileSync(path.join(root, file), 'utf8')).join('\n');
const sheets = dropForcedColours(decomment(source));

/** Split a selector list at top-level commas, so `:not(a, b)` stays one selector. */
const selectorsOf = (list) => {
  const out = [];
  let depth = 0;
  let current = '';
  for (const char of list) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) { out.push(current.trim()); current = ''; continue; }
    current += char;
  }
  out.push(current.trim());
  return out.filter(Boolean);
};

/** Every rule in the sheets, in document order, at-rule preludes skipped. */
const rules = [...sheets.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, selector]) => !selector.trim().startsWith('@'))
  .map(([, selector, body]) => ({ selector: selector.trim().replace(/\s+/g, ' '), body }));

/** The `background` values a rule declares, as written. A rule may declare one. */
const backgroundIn = (body) => {
  const value = /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/.exec(body);
  return value ? value[1].trim() : undefined;
};

/**
 * Every background a selector is given, in document order, across every rule whose
 * selector list contains it. See EVERY FILL, NOT THE FIRST ONE in the header.
 */
const fillsOf = (selector, css = rules) => css
  .filter((rule) => selectorsOf(rule.selector).includes(selector))
  .flatMap((rule) => {
    const fill = backgroundIn(rule.body);
    return fill ? [fill] : [];
  });

/**
 * The selected items, each with the selector that paints it, the selector that paints
 * the ground under it, and what that ground is. `ground` is named rather than read,
 * because which container an item ends up in is not in the stylesheets.
 */
const SUBJECTS = [
  ...['.is-active', '[aria-pressed="true"]', '[aria-selected="true"]'].map((state) => ({
    name: `the disabled chosen segmented tile (${state})`,
    rule: `.ui-seg button${state}:where(:disabled)`, ground: '--surface',
    paintedBy: 'the card under the tiles; the strip paints no track since #979',
  })),
  ...['.is-active', '[aria-pressed="true"]', '[aria-selected="true"]'].map((state) => ({
    name: `the chosen segmented tile (${state})`,
    rule: `.ui-seg button${state}`, ground: '--surface',
    paintedBy: 'the card under the tiles; the strip paints no track since #979',
  })),
  {
    name: 'the disabled current page of a busy pager',
    rule: '.ui-pager__page.is-current[disabled]', ground: '--surface',
    paintedBy: 'a card; on the bare page the weight and ink carry the mark',
  },
  // #877: one selected style, `--selected-fill` and `--selected-ink`. The nav row stands on
  // the page, on a --surface rail and in a floating drawer, and a floating panel re-declares
  // the fill in tokens.css, so `panel` names the container whose declaration it takes.
  {
    name: "the standalone rail's current row",
    rule: '.ui-nav__item.is-active', ground: '--bg',
    paintedBy: 'the page ground',
  },
  {
    name: "the open shell rail's and the account window rail's current row",
    rule: '.ui-nav__item.is-active', ground: '--surface',
    paintedBy: '.ui-app__rail and .rx-account__rail, which layout.css and AccountWindow.css paint --surface',
  },
  ...['.ui-app__drawer', '.ui-react-app__menu'].map((panel) => ({
    name: `the phone drawer's current row (${panel})`,
    rule: '.ui-nav__item.is-active', ground: '--bg-elevated', panel,
    paintedBy: '.ui-drawer__panel, which paints --bg-elevated',
  })),
  {
    name: "the account menu's current page",
    rule: '.amenu a.cur', ground: '--bg-elevated', panel: '.amenu',
    paintedBy: '.ui-dropdown__panel, which dropdown.css paints --bg-elevated',
  },
  {
    name: 'the current view of the view switch',
    rule: '.dtsw a.cur', ground: '--surface',
    paintedBy: '.dtsw, which topbar.css paints --surface',
  },
  {
    name: "the split layout's Fit while it is on",
    rule: '.ui-split__tools > .ui-btn[aria-pressed="true"]:enabled', ground: '--bg',
    paintedBy: '.ui-split__controls, which SplitLayout.css paints --bg',
  },
  {
    name: 'the row a menu would pick',
    rule: '.ui-dropdown__item.is-active', ground: '--bg-elevated', panel: '.ui-dropdown__panel',
    paintedBy: '.ui-dropdown__panel, which dropdown.css paints --bg-elevated',
  },
  {
    name: 'the chosen row of the version switch',
    rule: '.vopt[aria-selected="true"]', ground: '--bg-elevated', panel: '.vsw__menu',
    paintedBy: '.vsw__menu, which topbar.css paints --bg-elevated',
  },
  {
    name: 'the chosen ThemeChoice card',
    rule: '.ui-theme-choice__option:has(:checked)', ground: '--surface',
    paintedBy: 'the card that holds it, which card.css paints --surface',
  },
  {
    name: 'the row the command palette would run',
    rule: '.ui-cmdk__item.is-active', ground: '--bg-elevated', panel: '.ui-cmdk__panel',
    paintedBy: '.ui-cmdk__panel, through --cmdk-surface',
  },
  {
    name: "the folded standalone rail's current plate",
    rule: '.ui-nav--side.is-collapsed .ui-nav__item.is-active::before', ground: '--bg',
    paintedBy: 'the page ground',
  },
  {
    name: "the folded shell rail's current plate",
    rule: ':where(.ui-app.is-collapsed) .ui-app__rail .ui-nav__item.is-active::before', ground: '--surface',
    paintedBy: '.ui-app__rail, which layout.css paints --surface',
  },
];

/**
 * A selected fill this gate does NOT measure, and the reason. Each one is asserted to
 * still resolve to a rule below, so an exclusion cannot outlive its selector.
 */
const EXCLUSIONS = [];

/** The custom properties a container re-declares for what it holds, such as a floating panel's fill. */
const handedDown = (panel) => rules.filter((rule) => selectorsOf(rule.selector).includes(panel))
  .flatMap((rule) => [...rule.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)].map(([, name, value]) => [name, value.trim()]));

/** What a declared value paints in one theme, inside `panel` when one is named. */
const paint = (value, theme, panel) => {
  const vars = panel ? new Map([...tokensFor(theme, 'default'), ...handedDown(panel)]) : tokensFor(theme, 'default');
  const colour = colourOf(value, vars);
  assert.ok(colour, `${value} is not a colour this gate can read in ${theme}`);
  return colour;
};

const against = (fill, ground, theme, panel) => ratio(paint(fill, theme, panel), paint(`var(${ground})`, theme));

// ---- discovery ------------------------------------------------------------------

/** `:not(...)` groups removed, so a rule ABOUT a row that is not selected is not one. */
const withoutNot = (selector) => {
  let out = selector;
  for (let at = out.indexOf(':not('); at >= 0; at = out.indexOf(':not(')) {
    let depth = 0;
    let end = at + 4;
    for (; end < out.length; end += 1) {
      if (out[end] === '(') depth += 1;
      if (out[end] === ')' && --depth === 0) break;
    }
    out = out.slice(0, at) + out.slice(end + 1);
  }
  return out;
};
const SELECTED = /\.is-active|\.is-current|\.is-selected|\.cur\b|\[aria-pressed="true"\]|\[aria-selected="true"\]|:has\(:checked\)/;
const INTERACTION = /:hover|:focus|:active\b/;
/** The compound the rule is ABOUT: the one after the last combinator. */
const subjectCompound = (selector) => withoutNot(selector).split(/\s+|>|\+|~/).filter(Boolean).at(-1) ?? '';

const discovered = rules.flatMap((rule) => {
  const fill = backgroundIn(rule.body);
  if (!fill) return [];
  return selectorsOf(rule.selector)
    .filter((selector) => SELECTED.test(subjectCompound(selector)))
    .filter((selector) => !INTERACTION.test(withoutNot(selector)))
    .map((selector) => ({ selector, fill }));
});

const measured = new Set(SUBJECTS.map((s) => s.rule));
const noFill = ({ fill }) => /^(?:none|transparent)$/.test(fill);
const accent = ({ fill }) => /var\(\s*--(?:accent|glow-|signal-)/.test(fill);
test('every selected fill in the kit is measured here or answered here', () => {
  const unanswered = [];
  const buckets = { subject: [], 'no fill': [], accent: [] };
  for (const found of discovered) {
    if (measured.has(found.selector)) buckets.subject.push(found);
    else if (noFill(found)) buckets['no fill'].push(found);
    else if (accent(found)) buckets.accent.push(found);
    else unanswered.push(found);
  }
  assert.deepEqual(unanswered, [],
    'a selected item paints a fill this gate neither measures nor answers: '
    + unanswered.map((f) => `${f.selector} -> ${f.fill}`).join('; ')
    + '. Add it to SUBJECTS with the ground its own component paints, or to EXCLUSIONS '
    + 'with the reason and the issue that owns it. A selected mark that nothing measures '
    + 'is how the chosen segmented pill shipped at 1.000:1 on its own track (#590 review)');
  // Anti-vacuity: discovery ran, and each bucket's predicate was exercised by real rules.
  for (const [name, found] of Object.entries(buckets)) {
    assert.ok(found.length > 0, `the "${name}" bucket matched nothing — discovery is not reading the sheets`);
  }
});

test('every subject and every exclusion still names a rule that exists', () => {
  for (const subject of SUBJECTS) {
    const fills = fillsOf(subject.rule);
    assert.ok(fills.length > 0,
      `${subject.rule} is given no background by any rule; move or retire this subject`);
    assert.ok(discovered.some((found) => found.selector === subject.rule),
      `${subject.rule} is not discovered as a selected fill; this subject measures nothing`);
  }
  for (const exclusion of EXCLUSIONS) {
    assert.ok(discovered.some((found) => found.selector === exclusion.rule),
      `${exclusion.rule} is excluded but no longer paints a selected fill; drop the exclusion`);
  }
});

for (const theme of ['light', 'dark']) {
  test(`a selected item's highlight is visible on its own ground: ${theme}`, () => {
    for (const subject of SUBJECTS) {
      if (subject.themes && !subject.themes.includes(theme)) continue;
      const fills = fillsOf(subject.rule);
      assert.ok(fills.length > 0, `${subject.rule} is given no background at all`);
      for (const fill of fills) {
        const contrast = against(fill, subject.ground, theme, subject.panel);
        assert.ok(contrast >= FILL_FLOOR,
          `${subject.name}: ${fill} on ${subject.ground} measures `
          + `${contrast.toFixed(3)}:1 in ${theme}, under the ${FILL_FLOOR}:1 floor. Its ground is `
          + `${subject.paintedBy}. A selected item is marked by a background highlight since `
          + '#578 round r34, so a fill that does not step is an item with no mark on it');
        assert.ok(Number.isFinite(contrast) && contrast >= 1, `${subject.name} did not resolve to a pair`);
      }
    }
  });
}

test('the fill gate rejects a highlight that does not step off its ground', () => {
  // The exact regression this exists for: --surface on a --bg-elevated panel, which is
  // what the menu row and the palette row painted until #578 round r34 and which is
  // 1.000:1 in light. Read through the gate's own arithmetic, not a paraphrase.
  const flat = against('var(--surface)', '--bg-elevated', 'light');
  assert.equal(flat.toFixed(3), '1.000',
    'light --surface and --bg-elevated have come apart; this gate\'s subject has changed');
  assert.ok(flat < FILL_FLOOR, 'the floor no longer rejects the fill that was invisible');
  // And the fill each item actually takes clears it in both themes, by more than rounding.
  for (const theme of ['light', 'dark']) {
    for (const subject of SUBJECTS) {
      if (subject.themes && !subject.themes.includes(theme)) continue;
      for (const fill of fillsOf(subject.rule)) {
        assert.ok(against(fill, subject.ground, theme, subject.panel) > flat,
          `${subject.name} is no better than the flat pair in ${theme}`);
      }
    }
  }
});

test('a later rule that flattens a subject\'s fill fails this gate', () => {
  // The #590 review's mutation, run here against every subject rather than reported as
  // a gap: append a rule that repaints the item in its own ground, which is what a
  // consumer sheet or a careless override does, and watch the reading reject it. The
  // reading is fillsOf + against, the same path the measurements above use.
  for (const subject of SUBJECTS) {
    const flattened = [...rules, { selector: subject.rule, body: `background: var(${subject.ground});` }];
    const fills = fillsOf(subject.rule, flattened);
    assert.ok(fills.length > fillsOf(subject.rule).length, 'the mutation did not reach the reading');
    const worst = Math.min(...fills.map((fill) => against(fill, subject.ground, 'light', subject.panel)));
    assert.ok(worst < FILL_FLOOR,
      `${subject.name} still passes with a later rule repainting it var(${subject.ground}) — `
      + 'the reading is taking one declaration and ignoring the rest, which is the defect '
      + 'the #590 review found. Measure every background the selector is given');
  }
});

// #877: one selected style. Each current or selected entry of a list or menu, in every state,
// takes the ground and the ink of the shared token pair, and a label or a glyph in it takes the
// row's ink. Only src/tokens/tokens.css writes the values. Discovery, not a list: every selector
// whose compound carries a selected marker is a selected thing, and each one is either a list or
// menu entry, which takes the shared pair, or a non-list part answered in NON_LIST with the reason.
// A box with its own mark is answered in OWN_MARKS with the reason. A disabled or a destructive
// entry keeps its state ink. Limit: it reads declarations, and the PR's captures show the paint.
const SELECTED_MARKER = /\.is-selected|\.is-active|\.is-current|\.cur\b|\[aria-pressed="true"\]|\[aria-selected="true"\]|\[aria-current|:checked/;
const NON_LIST = [
  [/\.ui-seg\b/, 'a segmented control choice, measured by the segmented-pill tests'],
  [/\.ui-nav__tab\b|\.ui-tabs__tab\b/, 'a tab, which takes strong ink and its own accent or pill mark'],
  [/\.ui-pager__page\b/, "the pager's current page, an accent mark measured by the pager tests"],
  [/\.ui-check\b|\.ui-table__selection\b/, 'a checked box or radio, a form control, not a list row'],
  [/\.ui-switch\b/, 'a switch, a form control, not a list row'],
  [/\.ui-chart__period\b/, 'a chart period toggle, a chart part, not a list row'],
  [/\.ui-wizard__step\b/, 'a wizard step, a step indicator, not a list row'],
  [/\.ui-datepicker__opt\b/, 'a date-picker day, a calendar part, not a list row'],
  [/\.dtsw\b/, 'the view switch, a segmented control, not a menu row'],
  [/\.vsw__btn\b/, "the version switch trigger's current label, a button label, not a menu row"],
  [/\.ui-split__tools\b/, "the split layout's Fit toggle, a toolbar button, not a list row"],
];
const OWN_MARKS = [
  ['.ui-nav__item.is-active .ui-nav__badge.is-neutral', 'a count chip, which takes the card surface to stand off the fill'],
  ['.ui-nav__item.is-active .ui-nav__badge.is-accent', 'a count chip, which takes the card surface to stand off the fill'],
  ['.ui-cmdk--roomy .ui-cmdk__item.is-active .ui-cmdk__ic', 'an icon tile, which takes the card surface to stand off the fill'],
];
// A disabled or destructive entry keeps its state ink, so its rule is not an own colour.
// Read it with :not(...) groups removed: `:not(.is-disabled)` names an ENABLED entry and
// must not take the disabled exemption.
const STATE_INK = /is-disabled|:disabled|\[disabled\]|is-danger/;
const FILL = ['var(--selected-fill)', 'none', 'transparent'];
const INK = ['var(--selected-ink)'];
const EDGE = ['var(--selected-ink)', 'transparent', 'none', 'currentColor'];
const SHARED_PAIR = {
  background: FILL,
  'background-color': FILL,
  'background-image': FILL,
  color: INK,
  'border-color': EDGE,
  'outline-color': EDGE,
};
/** The selected compound a rule is about, when it is a list or menu entry, else null. */
const entryAt = (selector) => {
  const marked = withoutNot(selector).split(/\s+|>|\+|~/).filter(Boolean)
    .filter((compound) => SELECTED_MARKER.test(compound));
  if (marked.length === 0) return null;
  if (NON_LIST.some(([pattern]) => pattern.test(selector))) return null;
  return marked[marked.length - 1];
};
/** Each place that paints a selected entry or a box in it with a colour of its own. */
const ownColours = (css) => css.flatMap((rule) => selectorsOf(rule.selector)
  .filter((selector) => entryAt(selector) && !STATE_INK.test(withoutNot(selector)) && !OWN_MARKS.some(([mark]) => mark === selector))
  .flatMap((selector) => Object.entries(SHARED_PAIR).flatMap(([property, allowed]) => valuesOf(selector, property, [rule])
    .filter((value) => !allowed.includes(value)).map((value) => `${selector} ${property}: ${value}`))));
const valuesOf = (selector, property, css) => css
  .filter((rule) => selectorsOf(rule.selector).includes(selector))
  .flatMap((rule) => [...rule.body.matchAll(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, 'g'))].map(([, v]) => v.trim()));
/** Every entry rule discovery found that declares one of the colours the gate checks. */
const paintedEntries = () => [...new Set(rules.flatMap((rule) => selectorsOf(rule.selector)
  .filter((selector) => entryAt(selector))
  .filter((selector) => Object.keys(SHARED_PAIR).some((property) => valuesOf(selector, property, [rule]).length))))];
// The values live in tokens.css alone: the two theme blocks and the floating panels' one rule.
const tokenSheet = path.join('src', 'tokens', 'tokens.css');
const pairDeclarations = (sheetsByFile) => sheetsByFile.flatMap(([file, css]) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, , body]) => /--selected-(?:fill|ink)\s*:/.test(body))
  .map(([, selector]) => `${file}: ${selector.trim().replace(/\s+/g, ' ')}`));
const declaredIn = files.map((file) => [file, dropForcedColours(decomment(readFileSync(path.join(root, file), 'utf8')))]);
// The copies that #877 removed: a rail, a drawer or the account window that repaints its current row.
const copies = (css) => css.filter((rule) => selectorsOf(rule.selector)
  .some((sel) => /\S \.ui-nav__item\.is-active$/.test(sel) && !/is-collapsed/.test(sel)) && backgroundIn(rule.body));

const strayPair = (sheetsByFile) => pairDeclarations(sheetsByFile).filter((at) => !at.startsWith(`${tokenSheet}: `));

test('every current or selected entry takes the one shared selected style', () => {
  assert.deepEqual(ownColours(rules), [], 'a place paints a selected entry with a colour of its own: point it at --selected-fill and --selected-ink');
  assert.deepEqual(strayPair(declaredIn), [], 'only src/tokens/tokens.css may write --selected-fill or --selected-ink');
  assert.equal(pairDeclarations(declaredIn).length, 3, 'tokens.css writes the pair in the two theme blocks and the floating panels\' rule');
  // Coverage: discovery found this many entry rules that declare a checked colour, and the
  // gate checked each one. A new entry, a removed one or a renamed one changes the count.
  // 31 since #810: the account menu's current row gained glyph and label ink rules.
  assert.equal(paintedEntries().length, 31, 'discovery found a different set of selected or current entries');
  for (const [pattern, reason] of NON_LIST) {
    assert.ok(rules.some((rule) => selectorsOf(rule.selector).some((sel) => pattern.test(sel))),
      `the non-list part ${pattern} (${reason}) no longer exists; drop it from the allow-list`);
  }
  for (const [mark] of OWN_MARKS) assert.ok(rules.some((rule) => selectorsOf(rule.selector).includes(mark)), `${mark} is answered but no longer exists`);
  // The copies that #877 removed: a rail, a drawer or the account window that repaints its current row.
  assert.deepEqual(copies(rules).map((r) => r.selector), [], 'a container repaints its current row instead of handing down the shared fill');
});

test('the shared-style gate rejects each own colour it is written for', () => {
  const own = (selector, body) => ownColours([...rules, { selector, body }]);
  assert.match(own('.ui-dropdown__item.is-selected', 'background: color-mix(in srgb, var(--accent) 12%, var(--bg-elevated));').join(), /is-selected background/);
  assert.match(own('.vopt[aria-selected="true"]:hover:not(:focus-visible)', 'background: var(--surface-2);').join(), /vopt.*background/);
  assert.match(own('.ui-theme-choice__option:has(:checked)', 'background: var(--surface-3);').join(), /theme-choice.*background/);
  assert.match(own('.amenu a.cur', 'color: var(--accent);').join(), /\.amenu a\.cur color/);
  assert.match(own('.ui-cmdk__item.is-active .ui-cmdk__ic', 'color: var(--accent);').join(), /cmdk__ic color/);
  assert.match(own('.ui-dropdown__item.is-selected .ui-dropdown__label', 'color: var(--text);').join(), /dropdown__label color/);
  // The three cases the review finding named: a background longhand on a hover state, an
  // aria-current spelling, and a new selected menu class that the fixed list did not know.
  assert.match(own('.ui-dropdown__item.is-selected:hover', 'background-color: var(--accent);').join(), /is-selected.*background-color/);
  // A negated disabled marker still names an enabled entry: `:not(.is-disabled)` must not
  // take the state exemption and hide a hover rule that repaints the fill.
  assert.match(own('.ui-dropdown__item.is-selected:hover:not(:focus-visible):not(.is-disabled)', 'background-color: var(--accent);').join(), /is-selected.*background-color/);
  assert.match(own('.ui-nav__item[aria-current="page"]', 'background: var(--accent); color: var(--accent);').join(), /aria-current.*background/);
  assert.match(own('.ui-menu__item.is-selected', 'background: var(--accent);').join(), /ui-menu__item.*background/);
  assert.deepEqual(strayPair([...declaredIn, ['react/src/AccountWindow.css', '.rx-account { --selected-fill: var(--surface-3); }']]),
    ['react/src/AccountWindow.css: .rx-account']);
  assert.equal(copies([...rules, { selector: '.rx-account .ui-nav__item.is-active', body: 'background: var(--surface-3);' }]).length, 1);
});

// Removing a fill is not the same as moving the mark to the folded shell's plate.
test('a later rule that removes a selected fill fails this gate', () => {
  for (const subject of SUBJECTS) {
    const removed = [...rules, { selector: subject.rule, body: 'background: none;' }];
    assert.ok(fillsOf(subject.rule, removed).includes('none'),
      `${subject.name}: the reading ignored a removed selection fill`);
    assert.throws(() => against('none', subject.ground, 'light'), /not a colour/);
  }
});

// #1079: the owner took the fill off a dropdown's chosen row, so its check is the whole mark.
// The no-fill bucket holds it only while the check shows on that row and on no other.
const chosenRowMark = (css) => {
  const fills = fillsOf('.ui-dropdown__item.is-selected', css);
  const shown = css.some((rule) => selectorsOf(rule.selector).includes('.ui-dropdown__item.is-selected .ui-dropdown__tick')
    && /visibility\s*:\s*visible/.test(rule.body));
  const hidden = css.some((rule) => selectorsOf(rule.selector).includes('.ui-dropdown__tick') && /visibility\s*:\s*hidden/.test(rule.body));
  return { fills, shown, hidden };
};
test("a dropdown's chosen row paints no fill, and its check marks it", () => {
  assert.deepEqual(chosenRowMark(rules), { fills: ['none'], shown: true, hidden: true });
  const unmarked = rules.map((rule) => ({ ...rule, body: rule.body.replace(/visibility\s*:\s*visible/, 'visibility: hidden') }));
  assert.equal(chosenRowMark(unmarked).shown, false, 'the reading missed a chosen row with no check');
});

/** The colour of each 1px edge a selector is given: an inset `box-shadow: inset 0 0 0 1px
 *  <colour>`, or the `border-color` of a tile that draws its 1px border (#979). */
const INSET_EDGE = /(?:^|;)\s*(?:box-shadow\s*:\s*inset 0 0 0 1px|border-color\s*:)\s*([^;,]+)\s*(?:;|$)/;
const edgesOf = (selector, css = rules) => css
  .filter((rule) => selectorsOf(rule.selector).includes(selector))
  .flatMap((rule) => {
    const edge = INSET_EDGE.exec(rule.body.replace(/\/\*[\s\S]*?\*\//g, ''));
    return edge && edge[1].trim() !== 'transparent' ? [edge[1].trim()] : [];
  });

// Without the edge, the dark theme's strong fill alone is under 3:1 on its track. #832
test('a selected tile without its accent edge falls under 3:1 in the dark theme', () => {
  const selector = '.ui-seg--accent button[aria-pressed="true"]';
  assert.ok(edgesOf(selector).length > 0, 'the selected tile has no edge to remove');
  const bare = rules.map((rule) => ({ ...rule, body: rule.body.replace(/(?:box-shadow\s*:\s*inset 0 0 0 1px|border-color\s*:)[^;]+;?/, '') }));
  assert.deepEqual(edgesOf(selector, bare), []);
  const vars = tokensFor('dark', 'default');
  const fill = discovered.find((found) => found.selector === selector).fill;
  assert.ok(ratio(parseColour(substitute(fill, vars)), parseColour(substitute('var(--surface)', vars))) < 3,
    'the dark fill passes alone, so the edge proves nothing');
});

/** Every edge declaration a selector is given, as written, in document order: a box-shadow,
 *  a border-color, or a border that a tile writes (#979). An edge is off at `none`,
 *  `transparent` or `0`. */
const shadowsOf = (selector, css = rules) => css
  .filter((rule) => selectorsOf(rule.selector).includes(selector))
  .flatMap((rule) => [...rule.body.replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/(?:^|;)\s*(?:box-shadow|border-color|border)\s*:\s*([^;]+)/g)].map((m) => m[1].trim()));
const EDGE_OFF = new Set(['none', 'transparent', '0']);

// The edge belongs to the enabled pill's fill. A disabled pill takes no focus and an
// underline tab has its bar, so on each the edge would be a second mark. #832
// Limits: this reading drops the forced-colours block, so the edge it takes off there
// is not checked here.
const EDGELESS = [
  ...['.is-active', '[aria-pressed="true"]', '[aria-selected="true"]'].map((state) => `.ui-seg button${state}:where(:disabled)`),
  ...['.is-active', '[aria-pressed="true"]'].map((state) => `.ui-seg--underline button${state}`),
];
test('a disabled selected pill and a selected underline tab take the edge off', () => {
  for (const selector of EDGELESS) assert.ok(EDGE_OFF.has(shadowsOf(selector).at(-1)), `${selector} keeps the tile's edge`);
  const bare = rules.map((rule) => ({ ...rule, body: rule.body.replace(/(?:box-shadow\s*:\s*none|border-color\s*:\s*transparent|border\s*:\s*0)\s*;?/g, '') }));
  assert.ok(EDGELESS.every((selector) => shadowsOf(selector, bare).length === 0), 'the mutation did not reach the reading');
});

// This source check covers every selected spelling and accent. The contrast ledger
// measures label ink and interaction states; browser evidence covers painted pixels.
test('segmented pills use an accent mark with at least 3:1 against their track', () => {
  const accents = ['default', ...new Set([...readFileSync(path.join(root, 'src/tokens/accents.css'), 'utf8')
    .matchAll(/data-accent="([^"]+)"/g)].map((match) => match[1]))];
  assert.ok(accents.length >= 4, 'accent discovery lost a shipped accent');
  const states = ['[aria-pressed="true"]', '[aria-selected="true"]', '.is-active'];
  let count = 0;
  for (const state of states) {
    const selector = `.ui-seg--accent button${state}`;
    const marks = discovered.filter((found) => found.selector === selector);
    assert.ok(marks.length > 0, `${selector}: no selected fill found`);
    assert.ok(!measured.has(selector), `${selector}: an accent mark is still a grey-fill subject`);
    for (const mark of marks) {
      assert.ok(accent(mark), `${selector}: the selected mark must enter the accent ledger`);
      for (const theme of ['light', 'dark']) for (const name of accents) {
        const vars = tokensFor(theme, name);
        const fill = parseColour(substitute(mark.fill, vars));
        const track = parseColour(substitute('var(--surface)', vars));
        assert.ok(fill && track, `${theme}/${name}: unresolved paint`);
        // An inset edge in the same rule can carry the mark where the fill is dark. #832
        const edges = edgesOf(selector).map((edge) => parseColour(substitute(edge, vars)));
        assert.ok(edges.every(Boolean), `${theme}/${name}: unresolved edge`);
        const best = Math.max(ratio(fill, track), ...edges.map((edge) => ratio(edge, track)));
        assert.ok(best >= 3, `${theme}/${name}: selected fill and edge are below 3:1`);
        count += 1;
      }
    }
  }
  assert.equal(count, states.length * accents.length * 2);
});

// Source paint only. Browser evidence must also check the winning disabled ink.
test('disabled selected pills retain the quiet fill and readable ink in both themes', () => {
  for (const state of ['.is-active', '[aria-pressed="true"]', '[aria-selected="true"]']) {
    const fills = fillsOf(`.ui-seg button${state}:where(:disabled)`);
    assert.deepEqual(fills, ['var(--surface-3)']);
    for (const theme of ['light', 'dark']) {
      assert.ok(against('var(--disabled-ink)', '--surface-3', theme) >= 5);
    }
  }
});

test('the pager current page uses an accent mark with at least 3:1 against a page and a card', () => {
  const accents = ['default', ...new Set([...readFileSync(path.join(root, 'src/tokens/accents.css'), 'utf8')
    .matchAll(/data-accent="([^"]+)"/g)].map((match) => match[1]))];
  const selector = '.ui-pager__page.is-current:not([disabled])';
  const marks = discovered.filter((found) => found.selector === selector);
  assert.ok(marks.length > 0, `${selector}: no selected fill found`);
  assert.ok(marks.every(accent), `${selector}: the selected mark must enter the accent ledger`);
  let count = 0;
  for (const mark of marks) for (const theme of ['light', 'dark']) for (const name of accents) {
    const vars = tokensFor(theme, name);
    const fill = parseColour(substitute(mark.fill, vars));
    for (const ground of ['--bg', '--surface']) {
      const under = parseColour(substitute(`var(${ground})`, vars));
      assert.ok(fill && under, `${theme}/${name}: unresolved paint`);
      assert.ok(ratio(fill, under) >= 3, `${theme}/${name}: current page on ${ground} is below 3:1`);
      count += 1;
    }
  }
  assert.equal(count, marks.length * accents.length * 2 * 2);
});

// A busy pager must not look live, and its current page must still be marked: it takes the
// mark a disabled selected Segmented pill takes. Fails when the rule is missing (the page
// then has no fill, weight 500 and the bare ghost ink). Source paint only; the React half
// is in react/src/Pagination.test.tsx.
test('a busy numbered pager keeps the quiet fill, semibold weight and readable ink on its current page', () => {
  const html = pagination({ page: 4, pageSize: 10, total: 400, variant: 'numbered', loading: true });
  assert.match(html, /ui-pager__page is-current"[^>]* disabled(?:="")? aria-disabled="true"[^>]*>4</,
    'the busy pager no longer emits a disabled current page');
  const selector = '.ui-pager__page.is-current[disabled]';
  assert.deepEqual(fillsOf(selector), ['var(--surface-3)']);
  const body = rules.filter((rule) => selectorsOf(rule.selector).includes(selector)).map((rule) => rule.body).join(';');
  assert.match(body, /font-weight:\s*var\(--weight-semibold\)/);
  assert.match(body, /color:\s*var\(--disabled-ink\)/);
  assert.ok(!/hover/.test(selector));
  for (const theme of ['light', 'dark']) {
    // Limit: on the bare page ground in light the same fill is 1.03:1, as it is for the Segmented pill;
    // the weight and the ink carry the mark there. Only the card ground is held to the fill floor.
    assert.ok(against('var(--surface-3)', '--surface', theme) >= FILL_FLOOR, `${theme}: fill on a card does not step`);
    assert.ok(against('var(--disabled-ink)', '--surface-3', theme) >= AA_TEXT,
      `${theme}: the busy current page label is under the text floor on its fill`);
  }
});

// Forced-colour coverage is limited to these sheets and the fixtures below.
// Discovery includes state rules without fills and pseudo-elements. Child paint
// belongs to its selected parent. The source half checks the declared system-colour fill.
// The browser half checks the cascade and measures computed outlines,
// the fill against Canvas and the label against the fill, not Windows themes or screenshot pixels.
// Run it with SELECTED_FORCED=1 and UI_PLAYWRIGHT pointing at Playwright.
const forcedFiles = ['nav', 'layout', 'command-palette', 'segmented', 'pagination'];
const forcedSource = forcedFiles.map((name) => readFileSync(path.join(root, `src/styles/${name}.css`), 'utf8')).join('\n');
const readRules = (css) => [...decomment(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, selector]) => !selector.trim().startsWith('@'))
  .flatMap(([, selector, body]) => selectorsOf(selector).map((selector) => ({ selector, body })));
const forcedSubjects = [...new Set(readRules(dropForcedColours(forcedSource))
  .map(({ selector }) => selector)
  .filter((selector) => SELECTED.test(withoutNot(selector)) && !INTERACTION.test(withoutNot(selector)))
  .map((selector) => selector.replace(/^:where\(:root\[[^\]]*\]\)\s*/, ''))
  .map((selector) => {
    const parts = selector.split(/\s+/);
    const selected = parts.findLastIndex((part) => SELECTED.test(withoutNot(part)));
    return parts.slice(0, selected + 1).join(' ');
  })
  .map((selector) => selector.replace(/::(?:before|after)$/, '')))];
const row = '<a href="#" class="ui-nav__item is-active">Selected</a>';
const forcedFixtures = [
  ...['is-active', 'aria-pressed="true"', 'aria-selected="true"'].flatMap((state) => ['', 'ui-seg--underline', 'ui-seg--accent'].map((kind) => [
    `segmented ${kind} ${state}`, `<div class="ui-seg ${kind}"><button ${state === 'is-active' ? 'class="is-active"' : state}>Selected</button></div>`,
  ])),
  ...['is-active', 'aria-pressed="true"', 'aria-selected="true"'].map((state) => [
    `wordless segmented ${state}`, `<div class="ui-seg"><button ${state === 'is-active' ? 'class="ui-seg--icon is-active"' : `class="ui-seg--icon" ${state}`}>Selected</button></div>`,
  ]),
  ...['is-active', 'aria-pressed="true"', 'aria-selected="true"'].map((state) => [
    `disabled segmented ${state}`, `<div class="ui-seg"><button disabled ${state === 'is-active' ? 'class="is-active"' : state}>Selected</button></div>`,
  ]),
  ['current group', '<nav class="ui-nav"><button class="ui-nav__item ui-nav__toggle is-current">Selected group</button></nav>'],
  ['standalone row', `<nav class="ui-nav">${row}</nav>`],
  ['folded standalone row', `<nav class="ui-nav ui-nav--side is-collapsed">${row}</nav>`],
  ['shell row', `<div class="ui-app"><nav class="ui-app__rail ui-nav">${row}</nav></div>`],
  ['folded shell row', `<div class="ui-app is-collapsed"><nav class="ui-app__rail ui-nav">${row}</nav></div>`],
  ['drawer row', `<div class="ui-app__drawer"><nav class="ui-nav">${row}</nav></div>`],
  ['React drawer row', `<div class="ui-react-app__menu"><nav class="ui-nav">${row}</nav></div>`],
  ...['', 'is-pill', 'is-underline'].map((kind) => [`tab ${kind}`, `<nav class="ui-nav ui-nav--tabs ${kind}"><a href="#" class="ui-nav__tab is-active">Selected</a></nav>`]),
  ['pager current page', '<nav class="ui-pager"><button class="ui-btn ui-pager__page is-current" aria-current="page">4</button></nav>'],
  ['busy pager current page', '<nav class="ui-pager"><button class="ui-btn ui-pager__page is-current" aria-current="page" disabled aria-disabled="true">4</button></nav>'],
  ...['', 'ui-cmdk--roomy'].flatMap((density) => ['', 'is-danger'].map((danger) => [
    `palette ${density} ${danger}`,
    `<div class="ui-cmdk is-open ${density}"><div class="ui-cmdk__panel"><div class="ui-cmdk__list"><div class="ui-cmdk__item is-active ${danger}" role="option"><span class="ui-cmdk__label">Selected</span></div></div></div></div>`,
  ])),
];
const fixtureDocument = new JSDOM(forcedFixtures.map(([, html]) => html).join('')).window.document;

function checkForcedRules(css) {
  // Removing normal rules leaves only the forced-colour blocks for this check.
  const normalRules = new Set(readRules(dropForcedColours(css)).map((rule) => JSON.stringify(rule)));
  const marks = readRules(css).filter((rule) => !normalRules.has(JSON.stringify(rule)))
    // A disabled selection takes GrayText with Canvas ink, so it never looks live.
    .filter(({ body }) => /forced-color-adjust:\s*none\s*;/.test(body)
      && /(?:^|[\s;])background:\s*(?:Highlight|GrayText)\s*(?:!important\s*)?;/.test(body)
      && /(?:^|[\s;])color:\s*(?:HighlightText|Canvas)\s*(?:!important\s*)?;/.test(body));
  assert.ok(forcedSubjects.length >= 10, 'forced-colour discovery lost selected states');
  for (const selector of forcedSubjects) {
    const elements = [...fixtureDocument.querySelectorAll(selector)];
    assert.ok(elements.length, `no forced-colour fixture covers ${selector}`);
    for (const element of elements) {
      assert.ok(marks.some((mark) => element.matches(mark.selector)), `${selector} has no forced-colour fill`);
    }
  }
}

test('every selected state has a forced-colour mark and a fixture', () => checkForcedRules(forcedSource));
test('the forced-colour gate rejects background-only selected states', () => {
  assert.throws(() => checkForcedRules(dropForcedColours(forcedSource)), /no forced-colour fill/);
});

// The designer review's four findings on the fill look, each held by a case that fails
// without its fix (the mutations below delete exactly that fix). Source half; the
// Chromium half below measures the cascade that wins.
const fixtureElements = new Map();
const fixtureElement = (name) => {
  if (!fixtureElements.has(name)) {
    const html = forcedFixtures.find(([label]) => label === name)?.[1];
    assert.ok(html, `no forced-colour fixture named ${name}`);
    fixtureElements.set(name, new JSDOM(html).window.document.querySelector('.is-active, .is-current, [aria-pressed="true"], [aria-selected="true"]'));
  }
  return fixtureElements.get(name);
};
const stripPseudo = (selector) => selector.replace(/::(?:before|after)$/, '');
const pseudoOf = (selector) => /::(before|after)$/.exec(selector)?.[1];
/** Forced-colour rules only, with the pseudo-element their selector names. */
const forcedRulesOf = (css) => {
  const normal = new Set(readRules(dropForcedColours(css)).map((rule) => JSON.stringify(rule)));
  return readRules(css).filter((rule) => !normal.has(JSON.stringify(rule)))
    .map((rule) => ({ ...rule, pseudo: pseudoOf(rule.selector), subject: stripPseudo(rule.selector) }));
};
const declares = (body, property, value) => new RegExp(`(?:^|[\\s;])${property}:\\s*${value}\\s*(?:!important\\s*)?(?:;|$|/)`).test(body);

function checkForcedFixes(css) {
  const forced = forcedRulesOf(css);
  const matching = (name, pseudo) => forced.filter((rule) => rule.pseudo === pseudo && fixtureElement(name).matches(rule.subject));
  // B1: a folded row is an icon strip; the plate carries the fill, so the row paints none.
  for (const name of ['folded shell row', 'folded standalone row']) {
    // The desktop fold needs its own rule: the phone rule would match the same row by class alone.
    assert.ok(matching(name).some((rule) => declares(rule.body, 'background', 'none') && /is-collapsed/.test(rule.subject))
      || name === 'folded standalone row', `${name}: the folded row is filled; only its plate may be`);
  }
  // B2 and B4: the underline bar is not drawn, for tabs and for Segmented, so the fill is the one mark.
  assert.ok(matching('tab is-underline', 'after').some((rule) => declares(rule.body, 'display', 'none')),
    'the underline tab draws its accent bar inside the fill');
  for (const state of ['is-active', 'aria-pressed="true"', 'aria-selected="true"']) {
    assert.ok(matching(`segmented ui-seg--underline ${state}`, 'before').some((rule) => declares(rule.body, 'display', 'none')),
      `the underline Segmented choice (${state}) draws a bar inside the fill`);
  }
  assert.ok(!forced.some((rule) => /ui-seg--underline/.test(rule.selector) && declares(rule.body, 'background', 'Highlight')),
    'a Highlight bar sits on the Highlight fill of an underline Segmented choice');
  // B3: a disabled selected control does not take the live pair.
  for (const name of ['disabled segmented is-active', 'disabled segmented aria-pressed="true"',
    'disabled segmented aria-selected="true"', 'busy pager current page']) {
    assert.ok(matching(name).some((rule) => declares(rule.body, 'background', 'GrayText')),
      `${name} takes no disabled system colour`);
    // The pager's live rule is guarded; Segmented's is not, so the disabled rule must out-rank it
    // with :disabled. Source reading cannot run the cascade; the Chromium half below does.
    const guard = name.startsWith('busy pager') ? /:not\(\[disabled\]\)/ : /:disabled/;
    const gray = matching(name).filter((rule) => declares(rule.body, 'background', 'GrayText'));
    const live = matching(name).filter((rule) => declares(rule.body, 'background', 'Highlight'));
    assert.ok(name.startsWith('busy pager') ? live.every((rule) => guard.test(rule.selector)) : gray.every((rule) => guard.test(rule.selector)),
      `${name} gets the live Highlight pair with no disabled guard`);
  }
}

test('the forced-colour fixes for the fill hold', () => checkForcedFixes(forcedSource));
test('the forced-colour fix gate rejects each missing fix', () => {
  const without = (pattern) => forcedSource.replace(pattern, (m) => m.replace(/[^\n]/g, ' '));
  const mutations = [
    ['B1 folded row', /\.ui-app\.is-collapsed \.ui-app__rail \.ui-nav__item:is\(\.is-active, \.is-current\) \{[^{}]*\}/, /folded row is filled/],
    ['B2 tab bar', /\.ui-nav--tabs\.is-underline \.ui-nav__tab\.is-active::after \{ display: none[^{}]*\}/, /accent bar inside the fill/],
    ['B3 disabled segmented', /\.ui-seg button\.is-active:disabled,[^{}]*\{[^{}]*\}/, /no disabled system colour/],
    ['B3 busy pager', /\.ui-pager__page\.is-current\[disabled\] \{\s*forced-color-adjust[^{}]*\}/, /no disabled system colour/],
  ];
  for (const [label, pattern, message] of mutations) {
    assert.ok(pattern.test(forcedSource), `${label}: the mutation no longer finds its target`);
    assert.throws(() => checkForcedFixes(without(pattern)), message, label);
  }
  // B4 is a rule that must stay absent: put the old bar back.
  assert.throws(() => checkForcedFixes(`${forcedSource}\n@media (forced-colors: active) {\n.ui-seg--underline button.is-active::before { background: Highlight; }\n}`),
    /Highlight bar sits on the Highlight fill/);
});

test('selected marks survive forced colours in Chromium', { skip: process.env.SELECTED_FORCED !== '1' }, async () => {
  const { chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {}) });
  try {
    const css = [...readFileSync(path.join(root, 'src/index.css'), 'utf8').matchAll(/@import "(.+?)";/g)]
      .map(([, file]) => readFileSync(path.join(root, 'src', file), 'utf8')).join('\n');
    let measured = 0;
    for (const scheme of ['light', 'dark']) {
      const page = await browser.newPage({ forcedColors: 'active', colorScheme: scheme, reducedMotion: 'reduce' });
      await page.setContent(`<style>${css}</style>`);
      for (const width of [390, 600, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        for (const [name, fixtureHtml] of forcedFixtures) {
          // The shell draws no rail at a phone width: its row is the drawer's, an open row.
          if (width <= 720 && name === 'folded shell row') continue;
          // The drawer is not drawn above the phone step: its row is the rail's, hidden.
          if (width > 720 && name === 'drawer row') continue;
          const html = width <= 720 && name === 'shell row'
            ? `<div class="ui-app"><div class="ui-app__drawer"><div class="ui-drawer is-open"><aside class="ui-drawer__panel"><div class="ui-drawer__body"><nav class="ui-nav">${row}</nav></div></aside></div></div></div>`
            : fixtureHtml;
          await page.evaluate((markup) => { document.body.innerHTML = markup; }, html);
          const result = await page.evaluate(() => {
            const element = document.querySelector('.is-active, .is-current, [aria-pressed="true"], [aria-selected="true"]');
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            const canvas = document.createElement('span');
            canvas.style.background = 'Canvas';
            document.body.append(canvas);
            const plate = getComputedStyle(element, '::before');
            const fill = style.backgroundColor === 'rgba(0, 0, 0, 0)' ? plate.backgroundColor : style.backgroundColor;
            const gray = document.createElement('span');
            gray.style.background = 'GrayText';
            document.body.append(gray);
            return {
              rowFill: style.backgroundColor, plateFill: plate.backgroundColor,
              plateReady: plate.content !== 'none' && plate.content !== 'normal'
                && plate.display !== 'none' && plate.visibility === 'visible'
                && Number(plate.opacity) > 0 && parseFloat(plate.width) > 0 && parseFloat(plate.height) > 0,
              barBefore: getComputedStyle(element, '::before').display,
              barAfter: getComputedStyle(element, '::after').display,
              grayText: getComputedStyle(gray).backgroundColor,
              active: matchMedia('(forced-colors: active)').matches,
              adjust: style.forcedColorAdjust, fill, ink: style.color,
              ground: getComputedStyle(canvas).backgroundColor,
              rect: { width: rect.width, height: rect.height },
            };
          });
          const label = `${name}, ${width}px, ${scheme}`;
          assert.ok(result.active, label);
          assert.equal(result.adjust, 'none', `${label}: the pair needs forced-color-adjust: none`);
          assert.ok(result.rect.width > 4 && result.rect.height > 4, `${label}: empty mark`);
          assert.ok(ratio(parseColour(result.fill), parseColour(result.ground)) >= 3, `${label}: fill blends into Canvas`);
          assert.ok(ratio(parseColour(result.ink), parseColour(result.fill)) >= AA_TEXT, `${label}: label is unreadable on the fill`);
          const disabled = /^(?:disabled segmented|busy pager)/.test(name);
          assert.equal(result.fill === result.grayText, disabled,
            `${label}: ${disabled ? 'a disabled selection must take GrayText' : 'a live selection must not take GrayText'}`);
          const folded = name.startsWith('folded');
          if (folded) {
            assert.equal(result.rowFill, 'rgba(0, 0, 0, 0)', `${label}: the folded row is filled, not just its plate`);
            assert.ok(result.plateReady, `${label}: the folded plate is not generated and visible`);
            assert.notEqual(result.plateFill, 'rgba(0, 0, 0, 0)', `${label}: the folded plate has no fill`);
          }
          if (name === 'tab is-underline') assert.equal(result.barAfter, 'none', `${label}: the underline bar shows inside the fill`);
          if (name.startsWith('segmented ui-seg--underline')) assert.equal(result.barBefore, 'none', `${label}: the underline bar shows inside the fill`);
          measured += 1;
        }
        // Mutation: the drawer is hidden above the phone step, so measuring its
        // row at this width reads an empty mark. The skip above is what keeps the
        // pass — taking it away must fail the `empty mark` assertion.
        if (width === 1280) {
          const hidden = await page.evaluate((markup) => {
            document.body.innerHTML = markup;
            const rect = document.querySelector('.is-active').getBoundingClientRect();
            return { width: rect.width, height: rect.height };
          }, `<div class="ui-app__drawer"><nav class="ui-nav">${row}</nav></div>`);
          assert.ok(hidden.width <= 4 && hidden.height <= 4,
            'the drawer row is drawn at 1280px, so the skip above would skip a visible row and hide a real defect');
        }
      }
      await page.close();
    }
    assert.equal(measured, forcedFixtures.length * 6 - 6);
  } finally {
    await browser.close();
  }
});

// The children of a selected item. `forced-color-adjust: none` is inherited, so every
// child that paints its own colour keeps the kit's colour unless it is repainted. The
// test above reads the selected element only; this one reads each child, and each state
// the item can be in, and expects an exact system colour. Each case names the keyword
// it expects, so a kit colour that happens to equal a system colour cannot pass for one.
// The mutation test below appends the defect each fix removed and expects a failure.
const toneBadge = (tone) => ({ text: 3, tone });
const shellOf = (collapsed, inner) => `<div class="ui-app${collapsed ? ' is-collapsed' : ''}"><div class="ui-app__rail">${inner}</div></div>`;
const rowOf = (item, extra = {}) => sidebarNav({ items: [{ id: 'a', label: 'Inbox', icon: 'home', href: '#', ...item }], active: 'a', ...extra });
const PAIR = { bg: 'Highlight', ink: 'HighlightText' };
const OFF = { bg: 'GrayText', ink: 'Canvas' };
const phone = (width) => width <= 720;
/** At a phone width the shell has no rail: its rows are the open drawer's rows, drawn as an
 *  open row. A folded rail is not drawn there at all, so that fixture has no phone reading. */
const atWidth = (html, width) => {
  if (!phone(width) || !html.startsWith('<div class="ui-app')) return html;
  if (html.startsWith('<div class="ui-app is-collapsed"')) return null;
  const inner = /<div class="ui-app__rail">([\s\S]*)<\/div><\/div>$/.exec(html)?.[1];
  return `<div class="ui-app"><div class="ui-app__drawer"><div class="ui-drawer is-open"><aside class="ui-drawer__panel"><div class="ui-drawer__body">${inner}</div></aside></div></div></div>`;
};
const palette = (item) => `<div class="ui-cmdk is-open"><div class="ui-cmdk__panel"><div class="ui-cmdk__list">${commandPaletteRow({ label: 'Open', description: 'Go there', icon: 'home', badge: 'New', shortcut: ['⌘', 'K'], ...item })}</div></div></div>`;
const group = (collapsed) => sidebarNav({
  items: [{ id: 'g', label: 'Settings', icon: 'home', defaultOpen: true, items: [{ id: 'c', label: 'Profile', href: '#' }] }],
  active: 'c', collapsed,
});
/** A folded row paints no fill of its own; its plate does. */
const plateOf = (selector, expected) => [[selector, null, { bg: 'transparent' }], [selector, '::before', { bg: expected, plate: true }]];
const childFixtures = [
  ...['neutral', 'accent', 'live', 'danger'].map((tone) => ({
    name: `badge on a selected row (${tone})`, html: rowOf({ badge: toneBadge(tone) }),
    checks: () => [['.is-active', null, PAIR], ['.is-active .ui-nav__ic svg', null, { stroke: 'HighlightText' }], ['.ui-nav__badge', null, { bg: 'HighlightText', ink: 'Highlight' }]],
  })),
  {
    name: 'badge on a selected shell row', html: shellOf(false, rowOf({ badge: toneBadge('neutral') })),
    checks: (width) => [['.is-active', null, PAIR], ['.ui-nav__badge', null, { bg: 'HighlightText', ink: 'Highlight' }]],
  },
  {
    name: 'badge on a selected tab', html: `<nav class="ui-nav ui-nav--tabs"><a href="#" class="ui-nav__tab is-active">Open<span class="ui-nav__badge is-neutral">3</span></a></nav>`,
    checks: () => [['.is-active', null, PAIR], ['.ui-nav__badge', null, { bg: 'HighlightText', ink: 'Highlight' }]],
  },
  ...['', 'is-danger'].map((danger) => ({
    name: `palette row with a shortcut ${danger}`.trim(), html: palette(danger ? { danger: true, confirm: 'Sure?' } : {}),
    checks: () => [['.ui-cmdk__item.is-active', null, PAIR], ['.ui-cmdk__label', null, { ink: 'HighlightText' }],
      ['.ui-cmdk__desc', null, { ink: 'HighlightText' }], ['.ui-cmdk__ic', null, { ink: 'HighlightText' }],
      ['.ui-cmdk__badge', null, { bg: 'HighlightText', ink: 'Highlight' }],
      ['.ui-cmdk__key', null, { bg: 'Highlight', ink: 'HighlightText', edge: 'HighlightText' }]],
  })),
  ...['hover', 'tab'].flatMap((act) => [
    {
      name: `folded shell row with its label (${act})`, html: shellOf(true, rowOf({})), act: act === 'hover' ? 'hover:.ui-nav__item' : 'tab',
      checks: () => [...plateOf('.is-active', 'Highlight'), ['.ui-nav__label', null, { bg: 'Canvas', ink: 'CanvasText', edge: 'CanvasText', shadow: 'none' }]],
    },
    {
      name: `folded shell current group with its label (${act})`, html: shellOf(true, group(true)), act: act === 'hover' ? 'hover:.ui-nav__toggle' : 'tab',
      checks: () => [...plateOf('.ui-nav__toggle.is-current', 'Highlight'), ['.ui-nav__toggle > .ui-nav__label', null, { bg: 'Canvas', ink: 'CanvasText', edge: 'CanvasText', shadow: 'none' }]],
    },
  ]),
  ...[[undefined, 'resting'], ['hover:.ui-nav__item', 'hover'], ['tab', 'keyboard focus']].flatMap(([act, state]) => [
    {
      name: `selected danger row (${state})`, html: rowOf({ danger: true, label: 'Sign out' }), act,
      checks: () => [['.is-active', null, { ...PAIR, ...(state === 'keyboard focus' ? { outline: 'CanvasText' } : {}) }]],
    },
    {
      name: `selected danger shell row (${state})`, html: shellOf(false, rowOf({ danger: true, label: 'Sign out' })), act,
      checks: () => [['.is-active', null, { ...PAIR, ...(state === 'keyboard focus' ? { outline: 'CanvasText' } : {}) }]],
    },
  ]),
  {
    name: 'disabled selected nav item', html: rowOf({ disabled: true, badge: toneBadge('accent') }),
    checks: () => [['.is-active', null, OFF], ['.is-active .ui-nav__ic svg', null, { stroke: 'Canvas' }], ['.ui-nav__badge', null, { bg: 'Canvas', ink: 'GrayText' }]],
  },
  {
    name: 'disabled selected shell row', html: shellOf(false, rowOf({ disabled: true })),
    checks: () => [['.is-active', null, OFF]],
  },
  { name: 'disabled selected folded standalone row', html: rowOf({ disabled: true }, { collapsed: true }), checks: () => plateOf('.is-active', 'GrayText') },
  { name: 'disabled selected folded shell row', html: shellOf(true, rowOf({ disabled: true })), checks: () => plateOf('.is-active', 'GrayText') },
  {
    name: 'nested current group, open', html: shellOf(false, group(false)),
    checks: () => [['.ui-nav__toggle.is-current', null, PAIR], ['.ui-nav__toggle.is-current .ui-nav__caret', null, { caret: 'HighlightText' }],
      ['.ui-nav__item--sub.is-active', null, PAIR]],
  },
  {
    name: 'nested current group, desktop fold (standalone)', html: group(true),
    checks: () => [...plateOf('.ui-nav__toggle.is-current', 'Highlight'), ...plateOf('.ui-nav__item--sub.is-active', 'Highlight')],
  },
  {
    name: 'nested current group, desktop fold (shell)', html: shellOf(true, group(true)),
    checks: () => [...plateOf('.ui-nav__toggle.is-current', 'Highlight'), ...plateOf('.ui-nav__item--sub.is-active', 'Highlight')],
  },
];

/** Measure every child fixture in Chromium. Returns the failures, so the mutation test can read them. */
async function measureChildren(browser, extraCss = '', changeCss = (css) => css) {
  const css = changeCss([...readFileSync(path.join(root, 'src/index.css'), 'utf8').matchAll(/@import "(.+?)";/g)]
    .map(([, file]) => readFileSync(path.join(root, 'src', file), 'utf8')).join('\n'));
  const failures = [];
  let measured = 0;
  for (const scheme of ['light', 'dark']) {
    const page = await browser.newPage({ forcedColors: 'active', colorScheme: scheme, reducedMotion: 'reduce' });
    await page.setContent(`<style>${css}${extraCss}</style>`);
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const fixture of childFixtures) {
        if (fixture.only && !fixture.only(width)) continue;
        const html = atWidth(fixture.html, width);
        if (html === null) continue;
        await page.mouse.move(0, 0);
        await page.evaluate((markup) => { document.body.innerHTML = markup; document.activeElement?.blur?.(); }, html);
        if (fixture.act === 'tab') await page.keyboard.press('Tab');
        if (fixture.act?.startsWith('hover:')) await page.hover(fixture.act.slice(6));
        // A hover or focus starts a colour transition; reading before it ends reports the old colour.
        await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))));
        const checks = fixture.checks(width);
        const results = await page.evaluate((list) => {
          const resolve = (keyword) => {
            if (keyword === 'transparent') return 'rgba(0, 0, 0, 0)';
            if (keyword === 'none') return 'none';
            const probe = document.createElement('span');
            probe.style.color = keyword;
            document.body.append(probe);
            const value = getComputedStyle(probe).color;
            probe.remove();
            return value;
          };
          return list.map(([selector, pseudo, expected]) => {
            const element = document.querySelector(selector);
            if (!element) return [selector, 'missing element'];
            const style = getComputedStyle(element, pseudo || undefined);
            const read = { bg: style.backgroundColor, ink: style.color, stroke: element.matches('svg') ? style.stroke : undefined,
              caret: style.borderRightColor, edge: style.borderTopColor, shadow: style.boxShadow,
              outline: style.outlineStyle === 'none' ? 'no outline' : style.outlineColor,
              plate: style.content !== 'none' && style.content !== 'normal'
                && style.display !== 'none' && style.visibility === 'visible'
                && Number(style.opacity) > 0 && parseFloat(style.width) > 0 && parseFloat(style.height) > 0 };
            return [selector + (pseudo || ''), Object.entries(expected).map(([key, keyword]) => {
              if (key === 'plate') return read.plate ? null : 'plate is not generated and visible';
              const want = resolve(keyword);
              return read[key] === want ? null : `${key} is ${read[key]}, expected ${keyword} (${want})`;
            }).filter(Boolean)];
          });
        }, checks);
        for (const [selector, problems] of results) {
          measured += 1;
          for (const problem of [].concat(problems)) failures.push(`${fixture.name}, ${width}px, ${scheme}: ${selector} ${problem}`);
        }
      }
    }
    await page.close();
  }
  return { failures, measured };
}

test('children of a selected item keep the system pair in every state', { skip: process.env.SELECTED_FORCED !== '1' }, async () => {
  const { chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {}) });
  try {
    const { failures, measured } = await measureChildren(browser);
    assert.deepEqual(failures, []);
    assert.ok(measured >= childFixtures.length * 2 * 2, `only ${measured} child measurements were taken`);
  } finally {
    await browser.close();
  }
});

test('the child gate rejects each defect it was written for', { skip: process.env.SELECTED_FORCED !== '1' }, async () => {
  const { chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {}) });
  const defects = [
    ['a badge that keeps its kit colours', '@media (forced-colors: active) { .ui-nav .ui-nav__item.is-active .ui-nav__badge.is-neutral { background: #211e2d !important; color: #fff !important; } }', /badge on a selected row \(neutral\)/],
    ['a shortcut cap that keeps its kit colours', '@media (forced-colors: active) { .ui-cmdk .ui-cmdk__item.is-active .ui-cmdk__key { background: #fff !important; color: #000 !important; } }', /palette row with a shortcut/],
    ['a floating label that keeps its kit colours', '@media (forced-colors: active) { .ui-app .ui-app__rail .ui-nav__item.is-active:hover > .ui-nav__label { background: #fff !important; color: #000 !important; box-shadow: 0 0 4px #000 !important; } }', /folded shell row with its label \(hover\)/],
    ['a danger row that keeps the author wash', '@media (forced-colors: active) { .ui-nav .ui-nav__item.is-active.is-danger:hover { background: #ffd7e0 !important; color: #a30032 !important; } }', /selected danger row \(hover\)/],
    ['a danger row that keeps the author ink in the shell', '@media (forced-colors: active) { .ui-app .ui-app__rail .ui-nav__item.is-active.is-danger { color: #a30032 !important; } }', /selected danger shell row \(resting\)/],
    ['a disabled selected row that takes the live pair', '@media (forced-colors: active) { .ui-nav .ui-nav__item.is-active.is-disabled { background: Highlight !important; color: HighlightText !important; } }', /disabled selected nav item/],
    ['a current group that fills its whole folded row', '@media (forced-colors: active) { .ui-nav--side.is-collapsed .ui-nav .ui-nav__item.is-current, .ui-nav--side.is-collapsed .ui-nav__item.is-current { background: Highlight !important; } }', /nested current group, desktop fold \(standalone\)/],
  ];
  try {
    for (const [label, extra, expected] of defects) {
      const { failures } = await measureChildren(browser, extra);
      assert.ok(failures.some((failure) => expected.test(failure)), `${label}: the gate did not fail on it`);
    }
  } finally {
    await browser.close();
  }
});

test('the browser gate rejects a folded plate without generated content', { skip: process.env.SELECTED_FORCED !== '1' }, async () => {
  const { chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({ headless: true, ...(process.env.UI_CHROME ? { executablePath: process.env.UI_CHROME } : {}) });
  const withoutContent = (pattern, count) => (css) => {
    assert.equal([...css.matchAll(pattern)].length, count, 'the plate mutation lost its targets');
    return css.replace(pattern, '$1');
  };
  const mutations = [
    [/(\.ui-nav__item\.is-current:not\(\.is-active\)::before\s*\{\s*)content: "";/g, 2, /nested current group, desktop fold/],
    [/(\.ui-nav--side\.is-collapsed \.ui-nav__item\.is-active::before\s*\{\s*)content: "";/g, 1, /disabled selected folded standalone row/],
  ];
  try {
    for (const [pattern, count, fixture] of mutations) {
      const { failures } = await measureChildren(browser, '', withoutContent(pattern, count));
      assert.ok(failures.some((failure) => fixture.test(failure) && /plate is not generated and visible/.test(failure)),
        'the browser gate accepted a missing folded plate');
    }
  } finally {
    await browser.close();
  }
});

// A rail row draws its focus ring from --ring-scroll, which the root resolved from its own
// --ring. In forced colours the filled row sets --ring to the page text colour, so it must
// take --ring-scroll again, or the ring stays the accent on the Highlight fill (#843).
// Limit: this reads the source; the colour a forced-colours engine draws is not measured.
test('a filled rail row rings in the page text colour in forced colours', () => {
  const nav = readFileSync(path.join(root, 'src/styles/nav.css'), 'utf8');
  const block = nav.match(/\.ui-nav__item\.is-current:not\(\.is-disabled\),[^{]*\{[^}]*\}/)?.[0] ?? '';
  assert.match(block, /--ring: var\(--ring-width\) solid CanvasText;/);
  assert.match(block, /--ring-scroll: var\(--ring\)/, 'the filled row must re-take --ring-scroll');
});

// #877: a glyph in a current or selected entry takes the row's ink. The test above reads
// declarations, and a glyph's ink comes from a rule about the glyph, so a chosen dropdown
// row kept its --muted icon (#981 review) and then its --muted external-link sign (#981
// round 5). So this finds the glyphs in two places and reads each one it finds:
//
// - The CSS. In the block of each entry kind that discovery finds, a glyph part is a box
//   that holds an `svg`, a mark drawn by two solid borders (a caret), or a generated box
//   painted in currentColor (the dot that stands for a missing icon on a folded rail).
//   Each part is read in a fixture, or answered in GLYPH_MARKS or OUTSIDE_ENTRY.
// - The React markup. Each fixture renders an entry with every optional part its
//   component draws, and each `svg`, caret and dot in the entry is read.
//
// Each glyph is read in JSDOM with the kit's sheets, in both themes. Its ink, `currentColor`
// resolved, must be --selected-ink, and each box from the glyph up to the entry must be
// fully opaque. A glyph that is not drawn, at opacity 0 or not displayed, is skipped. A text
// part reads the same way: the entry's text takes the row's ink, and TEXT_MARKS answers a
// part that keeps its own. A disabled or destructive entry keeps its state ink and is not
// rendered here.
//
// The rule for each part that can sit in a current or selected entry:
//
// | Part                                              | Ink                     |
// | ------------------------------------------------- | ----------------------- |
// | leading icon: dropdown, palette, nav, account row | the row's ink           |
// | trailing sign: external link or submenu chevron   | the row's ink           |
// | a group's caret                                   | the row's ink           |
// | the dot of a folded row with no icon              | the row's ink           |
// | the check                                         | --text (GLYPH_MARKS)    |
// | a sidebar status sign                             | its status ink          |
// | an avatar: initials or the anonymous glyph        | its own disc and ink    |
// | a description, a current value, a shortcut key    | its own ink, TEXT_MARKS |
// | a badge or a count                                | its own ink, TEXT_MARKS |
//
// Limits: the resting state only, and JSDOM applies no width query. The PR's captures show the paint.
const reactCss = files.filter((file) => file.startsWith('react/')).map((file) => readFileSync(path.join(root, file), 'utf8')).join('\n');
const glyphSheet = (theme) => {
  const { vars, css } = kitCssFor(theme);
  return { vars, css: `${css}\n${substitute(decomment(reactCss), vars)}` };
};
/** The entry kind of a selected selector: its marked compound without markers and pseudo-classes. */
const entryKind = (selector) => {
  const compounds = withoutNot(selector).split(/\s+|>|\+|~/).filter(Boolean);
  const at = compounds.findLastIndex((compound) => SELECTED_MARKER.test(compound));
  const bare = (compound) => compound.replace(/:has\([^)]*\)/g, '').replace(new RegExp(SELECTED_MARKER, 'g'), '').replace(/::?[\w-]+/g, '');
  const kind = bare(compounds[at]);
  return /^[a-z]+$/.test(kind) ? `${bare(compounds[at - 1])} ${kind}` : kind;
};
/** The block of an entry kind, the text each of its parts' selectors carries: `.ui-nav__` or `.vopt`. */
const blockOf = (kind) => kind.split(' ')[0].replace(/__.*$/, '__');

/** A selector cut at its top-level combinators, so `:is(a, b)` and `:has(> c)` stay whole. */
const compoundsOf = (selector) => {
  const out = [];
  let depth = 0;
  let current = '';
  for (const char of selector) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (depth === 0 && /[\s>+~]/.test(char)) { if (current) out.push(current); current = ''; continue; }
    current += char;
  }
  if (current) out.push(current);
  return out;
};
/** `:x(...)` groups removed, so a state or a condition on a part does not rename it. `:is()` and `:where()` stay when `keepLists`. */
const withoutGroups = (compound, keepLists = false) => {
  let out = '';
  for (let i = 0; i < compound.length;) {
    const group = /^:([\w-]+)\(/.exec(compound.slice(i));
    if (!group) { out += compound[i]; i += 1; continue; }
    let depth = 0;
    let end = i + group[0].length - 1;
    for (; end < compound.length; end += 1) {
      if (compound[end] === '(') depth += 1;
      if (compound[end] === ')' && --depth === 0) break;
    }
    if (keepLists && /^(?:is|where)$/.test(group[1])) out += compound.slice(i, end + 1);
    i = end + 1;
  }
  return out;
};
/** The names a compound gives a part: `.ui-dropdown__ic`, or each name in `:is(.a, .b)`. */
const namesOf = (compound) => {
  const kept = withoutGroups(compound, true);
  const list = /:(?:is|where)\((.*)\)/.exec(kept);
  if (list) return selectorsOf(list[1]).flatMap(namesOf);
  const name = kept.replace(/\[[^\]]*\]/g, '').replace(new RegExp(SELECTED_MARKER.source, 'g'), '').replace(/::?[\w-]+/g, '');
  return name ? [name] : [];
};
const CARET = /(?:^|;)\s*border-right\s*:[^;]*solid[\s\S]*(?:^|;)\s*border-bottom\s*:[^;]*solid|(?:^|;)\s*border-bottom\s*:[^;]*solid[\s\S]*(?:^|;)\s*border-right\s*:[^;]*solid/;
const DOT = /(?:^|;)\s*background\s*:\s*currentColor\s*(?:;|$)/;
/** Every glyph part the sheets draw in a block: `[part, how it is drawn]`, the part named as a selector. */
const glyphParts = (block, css = rules) => {
  const parts = new Map();
  for (const rule of css) {
    for (const selector of selectorsOf(rule.selector).filter((sel) => sel.includes(block))) {
      const compounds = compoundsOf(selector);
      const last = compounds.at(-1);
      const scoped = (name) => (name.startsWith(block) ? name : `${block} ${name}`);
      if (/^svg\b/.test(last) && compounds.length > 1) for (const name of namesOf(compounds.at(-2))) parts.set(scoped(name), 'svg');
      if (CARET.test(rule.body)) for (const name of namesOf(last)) parts.set(scoped(name), 'caret');
      if (/::(?:before|after)$/.test(last) && DOT.test(rule.body)) {
        for (const name of namesOf(last)) parts.set(`${scoped(name)}::${/::(before|after)$/.exec(last)[1]}`, 'dot');
      }
    }
  }
  return parts;
};

const GLYPH_MARKS = [
  ['.ui-dropdown__tick', 'the check, neutral --text ink at rest and the chosen row\'s ink (rev_32e9894c9f71/d76)'],
  ['.vopt .vtick', "the version menu's check, the same neutral --text ink (rev_32e9894c9f71/d76)"],
  ['.ui-nav__sign', 'a status sign, which keeps its status ink so the row still says what is wrong (#965)'],
  ['.ui-avatar', "a person's avatar, drawn on its own disc in its own ink"],
];
/** Parts of an entry kind's block that the CSS draws outside any entry. */
const OUTSIDE_ENTRY = [
  ['.ui-dropdown__trigger', 'the trigger button, which opens the panel'],
  ['.ui-dropdown__search-ic', "the search field's glyph, at the head of the panel"],
  ['.ui-cmdk__search-ic', "the search field's glyph, at the head of the palette"],
];
// A text part with its own meaning keeps its own ink. docs/foundations.md#elevation says
// which: a description, a current value, a shortcut key, a badge or a count, and an avatar.
const TEXT_MARKS = [
  ['.ui-dropdown__desc', 'a description, which tells two rows apart'],
  ['.ui-dropdown__aside', "a submenu row's current value"],
  ['.ui-dropdown__badge', 'a status word in plain text, which keeps the row\'s text ink at rest'],
  ['.ui-cmdk__desc', 'a description, which tells two rows apart'],
  ['.ui-cmdk__badge', 'a badge, a chip with its own ink and edge'],
  ['.ui-cmdk__key', 'a shortcut key, a key cap with its own ink and edge'],
  ['.vbadge', 'a version badge, a chip with its own ink on its own fill'],
  ['.ui-nav__badge', 'a count chip, which takes the card surface to stand off the fill'],
  ['.ui-avatar', "a person's initials, on the avatar's own disc"],
];
const NO_GLYPH = [
  ['.ui-theme-choice__option', 'the card shows a picture of its theme in that theme\'s own colours, and no glyph'],
];
const themeRow = `<div class="ui-dropdown__panel ui-dropdown__panel--portal ui-dropdown__panel--sub is-open"><div role="menu" class="ui-dropdown__sub">`
  + `<div role="menuitemradio" aria-checked="true" class="ui-dropdown__item is-selected"><span class="ui-dropdown__ic" aria-hidden="true">${icon('moon')}</span>`
  + `<span class="ui-dropdown__main"><span class="ui-dropdown__label">Dark</span></span><span class="ui-dropdown__tick" aria-hidden="true">${icon('check')}</span></div></div></div>`;
const signRow = rowOf({ status: { text: '2 failed syncs' }, badge: 3 });
const bareRow = (collapsed) => rowOf({ icon: undefined }, { collapsed });
const dropdown = (props, items) => render(h(kit.Dropdown, { defaultOpen: true, ariaLabel: 'Pick', ...props, items }));
const GLYPH_FIXTURES = [
  { name: 'dropdown chosen row', entry: '.ui-dropdown__item.is-selected',
    html: dropdown({}, [{ label: 'Light', value: 'l', icon: 'sun', description: 'Bright ground', badge: 'New', selected: true }, { label: 'Dark', value: 'd', icon: 'moon' }]) },
  { name: 'dropdown chosen external link', entry: '.ui-dropdown__item.is-selected',
    html: dropdown({ variant: 'menu' }, [{ label: 'Docs', href: 'https://example.com/docs', external: true, icon: 'doc', description: 'Guides', badge: 'New', selected: true }]) },
  { name: 'dropdown chosen person', entry: '.ui-dropdown__item.is-selected',
    html: dropdown({ search: true }, [{ label: 'Rows', value: 'r' }, { label: 'Guest', value: 'g', avatar: { key: 'g', name: '' }, selected: true }, { label: 'Ann Lee', value: 'a', avatar: { key: 'a', name: 'Ann Lee' }, selected: true }]) },
  { name: 'dropdown search cursor row', entry: '.ui-dropdown__item.is-active',
    html: dropdown({ search: true }, [{ label: 'Home', value: 'h', icon: 'home', description: 'Start page', badge: 'New' }]) },
  { name: 'app sidebar account menu, chosen theme', entry: '.ui-dropdown__item.is-selected', html: `<div class="ui-app__user-panel">${themeRow}</div>` },
  { name: 'TopBar account menu current page', entry: '.amenu a.cur', html: render(h(kit.AccountMenu, { name: 'Mira Dane', email: 'mira@example.com', defaultOpen: true })) },
  { name: 'version menu chosen row', entry: '.vopt[aria-selected="true"]',
    html: render(h(kit.VersionSwitcher, { versions: [{ label: 'v2', value: '2', badge: 'live' }, { label: 'v1', value: '1' }], value: '2', defaultOpen: true })) },
  { name: 'command palette active row', entry: '.ui-cmdk__item.is-active', html: palette({}) },
  { name: 'roomy command palette active row', entry: '.ui-cmdk__item.is-active', html: palette({}).replace('class="ui-cmdk is-open"', 'class="ui-cmdk ui-cmdk--roomy is-open"') },
  { name: 'nav row', entry: '.ui-nav__item.is-active', html: signRow },
  { name: 'app sidebar row', entry: '.ui-nav__item.is-active', html: shellOf(false, signRow) },
  { name: 'folded app sidebar row', entry: '.ui-nav__item.is-active', html: shellOf(true, signRow) },
  { name: 'folded nav row with no icon', entry: '.ui-nav__item.is-active', html: bareRow(true) },
  { name: 'folded app sidebar row with no icon', entry: '.ui-nav__item.is-active', html: shellOf(true, bareRow(false)) },
  { name: 'phone drawer row', entry: '.ui-nav__item.is-active', html: atWidth(shellOf(false, signRow), 390) },
  { name: 'account window section', entry: '.ui-nav__item.is-active', html: `<div class="rx-modal rx-account"><div class="rx-account__rail">${signRow}</div></div>` },
  { name: 'current nav group', entry: '.ui-nav__toggle.is-current', html: shellOf(false, group(false)) },
  { name: 'folded current nav group with no icon', entry: '.ui-nav__toggle.is-current', html: shellOf(true, sidebarNav({ items: [{ id: 'g', label: 'Settings', defaultOpen: true, items: [{ id: 'c', label: 'Profile', href: '#' }] }], active: 'c' })) },
];
/** The element of `part` that holds `el`, inside the entry or the entry itself, or null. */
const holderOf = (el, part, entry) => {
  const held = el.closest(part);
  return held && entry.contains(held) ? held : null;
};
/** Each glyph and text part in each fixture's entries, read in one theme. */
function readGlyphs(theme, change = (css) => css, parts = allParts()) {
  const { vars, css } = glyphSheet(theme);
  const ink = rgbOf(substitute(vars.get('--selected-ink'), vars));
  const { window } = new JSDOM(`<!doctype html><html data-theme="${theme}"><head><style>${change(css)}</style></head><body></body></html>`);
  const failures = [];
  const seen = new Set();
  let read = 0;
  let texts = 0;
  const drawnChain = (el, entry) => {
    const chain = [];
    for (let at = el; at !== entry; at = at.parentElement) chain.push(window.getComputedStyle(at));
    return chain.some((style) => style.display === 'none' || Number(style.opacity) === 0) ? null : chain;
  };
  const check = (at, colour, opacity) => {
    if (colour !== ink) failures.push(`${at} draws ${colour}, not the row's ink ${ink}`);
    if (opacity !== 1) failures.push(`${at} is at opacity ${opacity}`);
  };
  for (const fixture of GLYPH_FIXTURES) {
    window.document.body.innerHTML = fixture.html;
    const entries = [...window.document.querySelectorAll(fixture.entry)];
    if (entries.length === 0) failures.push(`${fixture.name}: no ${fixture.entry}`);
    for (const entry of entries) {
      const glyphs = [...entry.querySelectorAll('svg')].filter((svg) => !svg.parentElement.closest('svg'));
      for (const [part, how] of parts) if (how === 'caret') glyphs.push(...entry.querySelectorAll(part));
      for (const glyph of glyphs) {
        const named = [...parts.keys()].filter((part) => !part.includes('::') && holderOf(glyph, part, entry));
        const chain = drawnChain(glyph, entry);
        if (!chain) continue;
        named.forEach((part) => seen.add(part));
        const marked = GLYPH_MARKS.find(([mark]) => holderOf(glyph, mark, entry));
        if (marked) { seen.add(marked[0]); continue; }
        read += 1;
        const style = chain[0];
        const drawn = glyph.matches('svg') ? style.stroke : style.borderRightColor;
        const colour = /^currentcolor$/i.test(drawn) ? style.color : drawn;
        const opacity = chain.reduce((product, s) => product * Number(s.opacity || 1), 1);
        check(`${fixture.name}, ${theme}: ${named.join(' ') || (glyph.matches('svg') ? glyph.parentElement.className || 'svg' : glyph.className)}`, colour, opacity);
      }
      for (const [part, how] of parts) {
        if (how !== 'dot') continue;
        const [base, pseudo] = part.split('::');
        if (!entry.matches(compoundsOf(base).at(-1))) continue;
        const style = window.getComputedStyle(entry, `::${pseudo}`);
        if (/^(?:none|normal)?$/.test(style.content) || style.display === 'none' || Number(style.opacity) === 0) continue;
        seen.add(part);
        read += 1;
        check(`${fixture.name}, ${theme}: ${part}`, style.backgroundColor, Number(style.opacity || 1));
      }
      const walker = window.document.createTreeWalker(entry, window.NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const box = node.parentElement;
        if (!node.textContent.trim() || box.closest('svg, .ui-sr') || !drawnChain(box, entry)) continue;
        if (TEXT_MARKS.some(([mark]) => holderOf(box, mark, entry))) continue;
        texts += 1;
        check(`${fixture.name}, ${theme}: text "${node.textContent.trim()}"`, window.getComputedStyle(box).color, 1);
      }
    }
  }
  window.close();
  return { failures, read, texts, seen };
}
/** The entry kinds discovery finds, and every glyph part of their blocks. */
const entryKinds = () => [...new Set(paintedEntries().filter((selector) => !STATE_INK.test(withoutNot(selector))).map(entryKind))].sort();
function allParts(css = rules) {
  return new Map(entryKinds().flatMap((kind) => [...glyphParts(blockOf(kind), css)]));
}

test('a glyph in a current or selected entry takes the row\'s ink', () => {
  const kinds = entryKinds();
  const covered = new Set([...GLYPH_FIXTURES.map((f) => entryKind(f.entry)), ...NO_GLYPH.map(([kind]) => kind)]);
  assert.deepEqual(kinds.filter((kind) => !covered.has(kind)), [], 'an entry kind has no glyph fixture and no answer in NO_GLYPH');
  assert.deepEqual(kinds, ['.amenu a', '.ui-cmdk__item', '.ui-dropdown__item', '.ui-nav__item', '.ui-nav__toggle', '.ui-theme-choice__option', '.vopt'],
    'discovery found a different set of entry kinds');
  const parts = allParts();
  // Coverage: the parts the CSS draws in the blocks of the entry kinds.
  assert.deepEqual([...parts.keys()].sort(), ['.ui-cmdk__ic', '.ui-cmdk__search-ic', '.ui-dropdown__ic',
    '.ui-dropdown__more', '.ui-dropdown__search-ic', '.ui-dropdown__tick', '.ui-dropdown__trigger', '.ui-nav__caret', '.ui-nav__ic',
    '.ui-nav__item::after', '.ui-nav__sign', '.vopt .vtick'], 'discovery found a different set of glyph parts');
  const answered = new Set(OUTSIDE_ENTRY.map(([part]) => part));
  for (const [part] of OUTSIDE_ENTRY) assert.ok(parts.has(part), `${part} is answered, but the CSS no longer draws it`);
  for (const theme of ['light', 'dark']) {
    const { failures, read, texts, seen } = readGlyphs(theme, undefined, parts);
    assert.deepEqual(failures, [], `${theme}: a glyph or a text keeps another ink`);
    assert.deepEqual([...parts.keys()].filter((part) => !seen.has(part) && !answered.has(part)), [],
      `${theme}: a glyph part of an entry is never read in a fixture: add an entry that draws it, or answer it`);
    for (const [mark] of GLYPH_MARKS) assert.ok(seen.has(mark), `${theme}: ${mark} is answered, but no fixture draws it`);
    // Coverage: 4 dropdown leading icons, 1 external-link sign, 1 account menu glyph, 2 palette
    // icons, 4 nav row icons (the folded row's icon is hidden by its sign), 3 folded dots, and
    // the group's icon and caret.
    assert.equal(read, 17, `${theme}: read a different number of glyphs`);
    // 15 labels: 6 dropdown rows, the account menu page, the version, 2 palette rows, 4 nav
    // rows that show their words and the group. A folded row hides its words.
    assert.equal(texts, 15, `${theme}: read a different number of texts`);
  }
});

test('the glyph-ink gate rejects a glyph that keeps another ink', () => {
  // Each defect takes out a fix of #877, or puts back what the fix replaced.
  const without = (pattern) => (css) => {
    assert.match(css, pattern, `the mutation lost its target: ${pattern}`);
    return css.replace(pattern, '');
  };
  const plus = (rule) => (css) => `${css}\n${rule}`;
  const defects = [
    ['a leading glyph: the chosen row icon keeps --muted', without(/\.ui-dropdown__item\.is-selected:not\(\.is-disabled, \.is-danger\) > :is\(\.ui-dropdown__ic, \.ui-dropdown__more\),\s*/), /dropdown chosen row.*ui-dropdown__ic draws/],
    ['a trailing glyph: the external-link sign keeps --muted', (css) => {
      assert.match(css, /:is\(\.ui-dropdown__ic, \.ui-dropdown__more\)/, 'the mutation lost its target');
      return css.replaceAll(':is(.ui-dropdown__ic, .ui-dropdown__more)', '.ui-dropdown__ic');
    }, /dropdown chosen external link.*ui-dropdown__more draws/],
    ['the search cursor icon keeps --muted', without(/,\s*\.ui-dropdown__item\.is-active:not\(\.is-disabled, \.is-danger\) > :is\(\.ui-dropdown__ic, \.ui-dropdown__more\)(?= \{)/), /dropdown search cursor row.*draws/],
    ['the account menu glyph stays muted', without(/\.amenu a\.cur :is\(\.ui-dropdown__ic, \.ui-dropdown__label\),\s*/), /TopBar account menu current page.*ui-dropdown__ic draws/],
    ['the group caret keeps --muted', without(/\.ui-nav__toggle\.is-current:not\(\.is-disabled\) \.ui-nav__caret \{ border-color: currentColor; \}/), /current nav group.*ui-nav__caret draws/],
    ['the folded dot stays dimmed', without(/\.ui-nav--side\.is-collapsed \.ui-nav__item:is\(\.is-active, \.is-current\):not\(:has\(\.ui-nav__ic\)\)::after \{ opacity: 1; \}/), /folded nav row with no icon.*::after is at opacity 0\.62/],
    ['a palette icon in the accent', plus('.ui-cmdk .ui-cmdk__item.is-active .ui-cmdk__ic { color: rgb(120, 80, 255); }'), /command palette active row.*draws/],
    ['a nav icon dimmed in the rail', plus('.ui-app .ui-app__rail .ui-nav__item.is-active .ui-nav__ic svg { opacity: 0.66; }'), /app sidebar row.*opacity 0\.66/],
    ['a chosen label in the accent', plus('.ui-dropdown__item.is-selected .ui-dropdown__label { color: rgb(120, 80, 255); }'), /dropdown chosen row.*text "Light" draws/],
  ];
  for (const [label, change, expected] of defects) {
    const { failures } = readGlyphs('light', change);
    assert.ok(failures.some((failure) => expected.test(failure)), `${label}: the gate did not fail on it`);
  }
  // A new glyph part in an entry's block, which no fixture draws and nothing answers, fails coverage.
  const parts = allParts([...rules, { selector: '.ui-dropdown__lead svg', body: 'width: 16px;' }]);
  const { seen } = readGlyphs('light', undefined, parts);
  assert.ok(parts.has('.ui-dropdown__lead') && !seen.has('.ui-dropdown__lead'), 'a new glyph part was not found, or was read');
});
