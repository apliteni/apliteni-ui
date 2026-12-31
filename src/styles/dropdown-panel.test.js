// The dropdown panel's stylesheet, read as text where the defect is a declaration:
// which way the panel opens, the gap and padding it reads, the caret, and the
// portalled panel's own rules. JSDOM has no layout, so nothing here is measured.
//
// why: docs/components/actions.md#dropdown

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';
import { AA_TEXT, colourOf, composite, kitCssFor, ratio, substitute, tokensFor } from '../../stories/lib/contrast.js';
import { markup } from '../../stories/lib/react-markup.js';

const CSS = readFileSync(new URL('./dropdown.css', import.meta.url), 'utf8');
const ACCENTS_CSS = readFileSync(new URL('../tokens/accents.css', import.meta.url), 'utf8');
const TOKENS_CSS = readFileSync(new URL('../tokens/tokens.css', import.meta.url), 'utf8');
const PLACEMENT = readFileSync(new URL('../logic/dropdown-placement.js', import.meta.url), 'utf8');

/** The sheet as CSSOM rules, so a media query and its rules can be read apart. */
function sheet() {
  const doc = new JSDOM('<style></style>').window.document;
  doc.querySelector('style').textContent = CSS;
  return [...doc.styleSheets[0].cssRules];
}

/** Every leaf rule in a sheet as { selector, body }, comments stripped. */
function rules(css) {
  const out = [];
  const open = [];
  let buf = '';
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') { open.push(buf.trim()); buf = ''; } else if (ch === '}') {
      const selector = open.pop() ?? '';
      if (buf.trim()) out.push({ selector, body: buf.trim() });
      buf = '';
    } else buf += ch;
  }
  return out;
}

const RULES = rules(CSS);
const decl = (rule, prop) => {
  const m = [...rule.body.matchAll(new RegExp(`(?:^|;)\\s*${prop}\\s*:([^;]*)`, 'g'))];
  return m.length ? m[m.length - 1][1].trim() : null;
};

// ---- The stylesheet ------------------------------------------------------
// The subjects are discovered from the sheet, so a second upward variant joins
// the sweep by being written.
// Discover subjects from source and check the coverage count.

test('a panel rule that pins `bottom` releases `top` in the same rule', () => {
  const subjects = RULES.filter((r) => /\.ui-dropdown__panel/.test(r.selector) && decl(r, 'bottom'));
  assert.ok(subjects.length, 'the sheet has no upward panel rule to check');
  for (const rule of subjects) {
    assert.equal(
      decl(rule, 'top'), 'auto',
      `${rule.selector} sets bottom without releasing top — an absolutely positioned box with `
      + 'both edges pinned is stretched between them, which is the fourteen-pixel panel in #255',
    );
  }
});

/* A row names its item in the body weight, as the browser's own list does; the closed
   field's value keeps its own rule (#852). Every rule that weighs a row label is a subject.
   The one exception is an unread row's label, which is semibold by the owner's decision (#970).
   Limit: this reads this sheet only; a consumer rule or an inline style is outside it. */
const UNREAD_LABEL = '.ui-dropdown__item.is-unread .ui-dropdown__label';
test('a row label takes the body weight in every rule that weighs it', () => {
  const subjects = RULES.filter((r) => /\.ui-dropdown__label$/.test(r.selector) && decl(r, 'font-weight'));
  assert.ok(subjects.some((r) => r.selector === '.ui-dropdown__label'), 'the sheet must weigh the row label itself');
  const unread = subjects.find((r) => r.selector === UNREAD_LABEL);
  assert.equal(unread && decl(unread, 'font-weight'), 'var(--weight-semibold)', `${UNREAD_LABEL} must be semibold (#970)`);
  for (const rule of subjects.filter((r) => r !== unread)) {
    assert.match(decl(rule, 'font-weight'), /^(var\(--weight-normal\)|400|normal)$/, `${rule.selector} sets a heavier row label`);
  }
});

/* Groups are set apart by space, not a rule (#852). Limit: reads the declaration, not layout. */
test('a group stands apart from the one before it by space and draws no rule', () => {
  const subjects = RULES.filter((r) => /\.ui-dropdown__section\b/.test(r.selector));
  const between = subjects.find((r) => /~\s*\.ui-dropdown__section/.test(r.selector));
  assert.ok(between, 'the sheet has no rule between two groups');
  assert.equal(decl(between, 'margin-top'), 'var(--space-4)');
  for (const rule of subjects) {
    assert.equal(decl(rule, 'border-top'), null, `${rule.selector} draws a rule between groups`);
  }
});

test('both directions read one gap, so neither can drift from the other', () => {
  const panel = RULES.find((r) => splitSelectorList(r.selector).includes('.ui-dropdown__panel'));
  const gap = decl(panel, '--ui-dropdown-gap');
  assert.match(gap, /^\d+(\.\d+)?px$/, '--ui-dropdown-gap is declared on the panel as a length');

  const offsets = RULES
    .filter((r) => /\.ui-dropdown__panel/.test(r.selector))
    .flatMap((r) => [decl(r, 'top'), decl(r, 'bottom')])
    .filter((v) => v && v !== 'auto');
  assert.ok(offsets.length >= 2, 'a downward offset and an upward one');
  for (const value of offsets) {
    assert.match(
      value, /var\(--ui-dropdown-gap\)/,
      `${value} writes its own offset instead of reading --ui-dropdown-gap`,
    );
  }
});

/** A shorthand's top-level terms, so `calc(var(--x) * -1)` counts as one. */
function terms(value) {
  const out = [];
  let depth = 0;
  let buf = '';
  for (const ch of value) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) { if (buf) out.push(buf); buf = ''; } else buf += ch;
  }
  if (buf) out.push(buf);
  return out;
}

/** Every margin the sheet writes, whichever axis it names. */
const MARGINS = RULES.flatMap((r) =>
  [...r.body.matchAll(/(?:^|;)\s*(margin(?:-[\w-]+)?)\s*:([^;]*)/g)]
    .map((m) => ({ selector: r.selector, prop: m[1], value: m[2].trim().replace(/\s+/g, ' ') })));

// A negative LENGTH, which is what a bleed is written with. The `-1` inside
// `calc(… * -1)` carries no unit and is a multiplier, not a length.
const NEG_LEN = /-\s*\d+(?:\.\d+)?(?:px|rem|em|%|ch)/;
const BLEED = 'calc(var(--ui-dropdown-pad) * -1)';

test('the panel names its padding and pads itself with it', () => {
  const panel = RULES.find((r) => splitSelectorList(r.selector).includes('.ui-dropdown__panel'));
  const pad = decl(panel, '--ui-dropdown-pad');
  assert.match(pad, /^\d+(\.\d+)?px$/, '--ui-dropdown-pad is declared on the panel as a length');
  assert.equal(
    decl(panel, 'padding'), 'var(--ui-dropdown-pad)',
    'the panel pads itself with the property it declares, so the two cannot disagree',
  );
});

test('a block bleeding through the panel reads the padding, never a number of its own', () => {
  // Discovered from the sheet: any margin that pulls a block back out through
  // the padding is a subject, whether it is the head, the foot or the next one.
  // Discover subjects from source and check the coverage count.
  const bleeds = MARGINS.filter((d) => NEG_LEN.test(d.value) || d.value.includes('--ui-dropdown-pad'));
  assert.ok(
    bleeds.length >= 2,
    'the head and the foot both bleed, so the sweep finds at least two — it found '
    + `${bleeds.length}, which means a block stopped bleeding or stopped being seen`,
  );
  for (const d of bleeds) {
    assert.doesNotMatch(
      d.value, NEG_LEN,
      `${d.selector} { ${d.prop}: ${d.value} } writes the panel's padding out as a number. That is `
      + `the magic number #306 is about: a consumer copying it out of this file has nothing to read `
      + `when it changes. Pull back with ${BLEED}.`,
    );
    assert.ok(
      d.value.includes(BLEED),
      `${d.selector} { ${d.prop}: ${d.value} } pulls through the padding without reading `
      + '--ui-dropdown-pad',
    );
  }
});

test('the pinned row bleeds to the bottom edge at rest and while it sticks', () => {
  const pinned = RULES.find((r) => r.selector === '.ui-dropdown__pinned');
  assert.equal(decl(pinned, 'bottom'), BLEED, 'a sticky row stops at the padding, so a bottom of 0 lifts it 5px off the edge');
  assert.ok(decl(pinned, 'margin').endsWith(BLEED));
});

// The caret is an L of two borders on a rotated square, so the ink is not the
// box and centring the box leaves the mark off centre — measured in Chrome at
// dSF 8: 1.75px low closed, 3.88px high open, against the trigger's middle.
// Both halves of the fix are read here, because either one alone leaves it wrong.
// why: docs/components/actions.md#dropdown
test('the caret is centred in both states, and shifted in page space', () => {
  const closed = RULES.find((r) => splitSelectorList(r.selector).includes('.ui-dropdown__chevron'));
  const open = RULES.find((r) => splitSelectorList(r.selector).includes('.ui-dropdown.open .ui-dropdown__chevron'));
  assert.ok(closed && open, 'the sheet draws a caret and flips it');

  const off = decl(closed, '--caret-off');
  assert.ok(
    off && off.includes('var(--caret)') && off.includes('var(--caret-ink)'),
    `--caret-off is derived from the square and its stroke, not typed: ${off}`,
  );

  const shift = (rule) => terms(decl(rule, 'transform'));
  for (const [state, rule] of [['closed', closed], ['open', open]]) {
    const [first, second] = shift(rule);
    assert.match(
      first, /^translateY\(/,
      `the ${state} caret rotates before it shifts (${first}), so the shift travels along the `
      + 'turned axis and moves the mark sideways as well — which is what the hand-tuned numbers '
      + 'this replaces were doing',
    );
    assert.match(second, /^rotate\(/, `the ${state} caret turns`);
    assert.ok(
      first.includes('var(--caret-off)'),
      `the ${state} caret shifts by something other than --caret-off: ${first}`,
    );
  }
  // Opposite ways: the mark points down in one state and up in the other, so the
  // ink sits on opposite sides of the box and the correction flips with it.
  const negated = (t) => /\*\s*-1|-\s*var\(--caret-off\)|calc\(\s*-/.test(t);
  assert.notEqual(
    negated(shift(closed)[0]), negated(shift(open)[0]),
    'both states shift the caret the same way, so one of them is now further off centre than it '
    + 'was before the correction',
  );
});

test('the head and the foot are one pair, bleeding to opposite edges', () => {
  const sel = (cls) => `.ui-dropdown__panel > .${cls}`;
  const rulesFor = (cls) => RULES.filter((r) => splitSelectorList(r.selector).includes(sel(cls)));
  // Whatever the cascade ends on, gathered across every rule that names the
  // block — so splitting one rule in two, or adding a third, is still read.
  const of = (cls, prop) => rulesFor(cls).map((r) => decl(r, prop)).filter((v) => v != null).at(-1) ?? null;

  const shared = RULES.find((r) => {
    const list = splitSelectorList(r.selector);
    return list.includes(sel('ui-dropdown__head')) && list.includes(sel('ui-dropdown__foot'));
  });
  assert.ok(shared && decl(shared, 'padding'), 'the pair takes its inner padding from one rule, not two that can drift');
  assert.ok(rulesFor('ui-dropdown__head').length && rulesFor('ui-dropdown__foot').length,
    'the panel styles both a head and a foot');

  const hm = terms(of('ui-dropdown__head', 'margin'));
  const fm = terms(of('ui-dropdown__foot', 'margin'));
  assert.deepEqual(hm.slice(0, 2), [BLEED, BLEED], 'the head bleeds to the top edge and both sides');
  assert.deepEqual(fm.slice(1), [BLEED, BLEED], 'the foot bleeds to both sides and the bottom edge');
  assert.equal(hm[2], fm[0], 'the head and the foot leave the same gap to the rows between them');

  assert.equal(of('ui-dropdown__head', 'border-bottom'), of('ui-dropdown__foot', 'border-top'),
    'one line, drawn on the edge each faces');
  assert.equal(of('ui-dropdown__head', 'border-top'), null, 'the head draws no line on the panel\'s own edge');
  assert.equal(of('ui-dropdown__foot', 'border-bottom'), null, 'the foot draws no line on the panel\'s own edge');

  const hr = terms(of('ui-dropdown__head', 'border-radius'));
  const fr = terms(of('ui-dropdown__foot', 'border-radius'));
  assert.deepEqual(hr.slice(2), ['0', '0'], 'the head rounds the two corners it sits in and no others');
  assert.deepEqual(fr.slice(0, 2), ['0', '0'], 'the foot rounds the two corners it sits in and no others');
  assert.deepEqual([hr[0], hr[1]], [fr[2], fr[3]], 'both take the panel\'s own radius');
});

test('the portalled panel takes its open state from itself, not from an ancestor', () => {
  const opens = RULES.filter((r) => decl(r, 'visibility') === 'visible' && /ui-dropdown__panel/.test(r.selector));
  const portal = opens.filter((r) => /--portal/.test(r.selector));
  assert.ok(portal.length, 'no rule opens a portalled panel');
  for (const rule of portal) {
    assert.doesNotMatch(
      rule.selector, /\.ui-dropdown[\s.]*\.open\s/,
      `${rule.selector} needs a .ui-dropdown ancestor, which stops matching the moment the panel `
      + 'is moved onto <body>',
    );
  }
});

test('the portalled panel is fixed, and starts from no edge of its own', () => {
  const rule = RULES.find((r) => r.selector.trim() === '.ui-dropdown__panel--portal');
  assert.equal(decl(rule, 'position'), 'fixed');
  for (const edge of ['top', 'right', 'bottom', 'left']) {
    assert.equal(decl(rule, edge), 'auto', `${edge} is left for the wiring to write inline`);
  }
});

// Found in Chromium, where jsdom cannot look: with `visibility` transitioned on
// open, the panel is still `hidden` when the field is focused, and the focus is
// lost. So the open search panel transitions everything but visibility.
// The rule this reads is every panel's now, not the search variant's alone (#286):
// a menu opened with the arrows puts focus on a row, and a row inside a box that
// still resolves `hidden` cannot take it either. So the selectors matched here are
// the general ones, and what the search variant needs is that they cover it.
test('the open search panel does not transition visibility, so the field can take focus', () => {
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  const open = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .filter(([, sel]) => /\.ui-dropdown\.open \.ui-dropdown__panel\b/.test(sel)
      && /\.ui-dropdown__panel--portal\.is-open/.test(sel));
  const swapped = open.filter(([, , body]) => /transition-property/.test(body));
  assert.equal(swapped.length, 1, 'one rule opens the panel, in place and portalled — and it is the '
    + 'one that takes `visibility` off the clock so a key can put focus inside');
  const property = /transition-property\s*:([^;]*)/.exec(swapped[0][2])?.[1] ?? '';
  assert.ok(property.includes('opacity') && !/visibility/.test(property), `transition-property: ${property.trim()}`);
});

// iOS Safari zooms the page into a focused field whose text is under 16px, and
// opening the panel focuses this one. What it is sized to on a touch screen is
// the kit's one net, src/styles/field-zoom.css, held by react/src/field-zoom.test.tsx
// over every field the kit renders. This sheet states the mouse size and carries
// no (pointer: coarse) rule that reaches the field, which is the second answer that
// could disagree with the net. #294 A touch rule for the trigger in a form field is
// not one: the trigger takes no typing, and it is 16px to match the input. #812
test('the field is 13px with a mouse, and this sheet does not size it on touch', async () => {
  const rules = sheet();
  const base = rules.find((r) => r.selectorText === '.ui-dropdown__search-input');
  // The size token is a rem length now, so read the substituted value at its 16px root.
  const font = /font-size:\s*([^;]+)/.exec(substitute(base.cssText, tokensFor('light')))?.[1]?.trim() ?? '';
  const rem = /^([\d.]+)rem$/.exec(font);
  assert.ok(rem && Number(rem[1]) * 16 === 13, `a mouse keeps the size the rows use, not ${font}`);
  const coarse = rules
    .filter((r) => r.media && /\(\s*pointer\s*:\s*coarse\s*\)/.test(r.media.mediaText))
    .flatMap((r) => [...r.cssRules].map((inner) => inner.cssText))
    .filter((text) => /\.ui-dropdown__search/.test(text));
  assert.deepEqual(coarse, [], 'a local touch rule beside the net is a second answer to one question');
  // The net is written over element selectors, so what puts this field inside it
  // is that the field is an <input>.
  const html = await markup(({ h, kit }) => h(kit.Dropdown, { variant: 'select', search: true, items: [{ label: 'Euro (EUR)', value: 'EUR' }] }));
  const field = new JSDOM(html).window.document.querySelector('.ui-dropdown__search-input');
  assert.equal(field?.tagName, 'INPUT', 'the net reaches the field through its element');
});

test('the search field wrapper is the tap wrapper, so a coarse pointer gets its layer', async () => {
  const html = await markup(({ h, kit }) => h(kit.Dropdown, { variant: 'select', search: true, items: [{ label: 'Euro (EUR)', value: 'EUR' }] }));
  const search = new JSDOM(html).window.document.querySelector('.ui-dropdown__search');
  assert.ok(
    search?.classList.contains('ui-tap'),
    'the search field wrapper is not the kit tap wrapper, so the field keeps its own hit box and falls under the 44px floor',
  );
});

test('the placement falls back to the number the sheet declares', () => {
  const panel = RULES.find((r) => splitSelectorList(r.selector).includes('.ui-dropdown__panel'));
  const css = parseFloat(decl(panel, '--ui-dropdown-gap'));
  const js = parseFloat(/const DD_GAP = ([\d.]+)/.exec(PLACEMENT)?.[1]);
  assert.equal(js, css, 'DD_GAP in src/logic/dropdown-placement.js is the fallback for a document without the sheet');
});

// ---- The rounded popover (#888, rev_32e9894c9f71/d76) ----------------------
// Read as declarations: the sheet states the corner, the inset, the row ground, the check
// ink and the scroll bar, and a browser draws what it states. The row ground's contrast is
// stories/selected-fill.test.js and stories/dropdown-row-states.test.js. Not reached here:
// how an engine draws the -webkit- scroll bar parts, which only a browser shows.

const rulesOf = (selector) => RULES.filter((r) => splitSelectorList(r.selector).includes(selector));
const px = (value, theme = 'light') => parseFloat(substitute(value, tokensFor(theme)));

test('the panel has the --radius-xl corner and a --radius-xs inset, and a row is an inset with a rounded corner', () => {
  const panel = rulesOf('.ui-dropdown__panel').find((r) => decl(r, 'border-radius'));
  assert.equal(decl(panel, 'border-radius'), 'var(--radius-xl)', 'the panel corner is the popover corner');
  const pad = rulesOf('.ui-dropdown__panel').find((r) => decl(r, '--ui-dropdown-pad'));
  const border = parseFloat(decl(panel, 'border'));
  for (const theme of ['light', 'dark']) {
    assert.equal(px(decl(pad, '--ui-dropdown-pad'), theme) + border, px('var(--radius-xs)', theme),
      `${theme}: the padding and the border make the --radius-xs inset`);
  }
  const item = rulesOf('.ui-dropdown__item').find((r) => decl(r, 'border-radius'));
  // The owner took the full-width band back in #1079: a row stands inside the panel pad, and its
  // corner is the panel corner less the inset, so its curve follows the panel's.
  assert.equal(decl(item, 'border-radius'), 'calc(var(--radius-xl) - var(--radius-xs))', 'a row has the panel corner less the inset');
  assert.equal(decl(item, 'width'), '100%', 'a row fills the panel content box, also as a <button>');
  assert.ok(!rulesOf('.ui-dropdown__item').some((r) => decl(r, 'margin-inline')), 'a row does not bleed past the panel padding');
  const squircle = RULES.filter((r) => /corner-shape/.test(r.body)).flatMap((r) => splitSelectorList(r.selector));
  assert.ok(!squircle.some((s) => /^\.ui-dropdown__panel(\s*>|$)/.test(s)), 'the popover has round corners, not the squircle');
});

test('a hovered row takes --float-row-fill, a chosen row no fill, and a focused row paints no ground', () => {
  // #1079: the chosen row paints no fill, because its check is the mark. Under the pointer it
  // takes the hover grey as any row does.
  const background = (selector) => {
    const rule = rulesOf(selector).find((r) => decl(r, 'background'));
    return rule && decl(rule, 'background');
  };
  assert.equal(background('.ui-dropdown__item:hover:not(:focus-visible)'), 'var(--float-row-fill)', 'a hovered row takes the quiet row ground');
  assert.equal(background('.ui-dropdown__item.is-selected'), 'none', 'a chosen row paints no fill');
  assert.notEqual(background('.ui-dropdown__item.is-selected:hover:not(:focus-visible)'), 'var(--selected-fill)',
    'no rule keeps a chosen row off the hover grey');
  const focus = rulesOf('.ui-dropdown__item:focus-visible');
  assert.ok(focus.length, 'the sheet has a focus rule for a row');
  assert.ok(focus.every((r) => !decl(r, 'background')), 'a focused row paints no ground of its own');
  assert.ok(focus.some((r) => decl(r, 'outline') === 'var(--ring-scroll)' && decl(r, 'outline-offset') === 'var(--ring-scroll-offset)'),
    'a focused row keeps the inward ring');
});

// #970: a row with parts takes no hover ground while the pointer is off its title. Since #1079 a
// chosen row with parts paints no fill either, at rest or there. The kit's sheets in a window,
// with `:hover` read as the attribute desugar() writes, over the rendered rows.
test('a chosen row with parts paints no fill and shows its check, at rest or with the pointer off its title', async () => {
  const html = await markup(({ h, kit }) => h(kit.Dropdown, { variant: 'menu', ariaLabel: 'Notifications', triggerContent: 'Notifications',
    defaultOpen: true, selectedValue: 'payout', items: ['payout', 'report'].map((value) => ({ label: value, value, href: `#${value}`,
      description: 'The bank refused 2 transfers.', onArchive: () => {} })) }));
  for (const theme of ['light', 'dark']) {
    const doc = new JSDOM(`<!doctype html><html data-theme="${theme}"><head><style>${kitCssFor(theme).css}</style></head><body>${html}</body></html>`).window.document;
    const [chosen, plain] = [...doc.querySelectorAll('.ui-dropdown__item.has-parts')];
    assert.ok(chosen?.classList.contains('is-selected') && !plain.classList.contains('is-selected'), 'the first row is the chosen one');
    const fill = (row) => doc.defaultView.getComputedStyle(row).backgroundColor;
    assert.equal(fill(chosen), 'rgba(0, 0, 0, 0)', `${theme}: the chosen row paints a fill at rest`);
    // With no fill the check is the mark, so the chosen row shows it and the plain row keeps its room hidden.
    const tick = (row) => row.querySelector('.ui-dropdown__tick');
    assert.ok(tick(chosen) && tick(plain), `${theme}: a row of a menu with a chosen row draws no check`);
    assert.equal(doc.defaultView.getComputedStyle(tick(chosen)).visibility, 'visible', `${theme}: the chosen row's check is hidden`);
    assert.equal(doc.defaultView.getComputedStyle(tick(plain)).visibility, 'hidden', `${theme}: a plain row shows a check`);
    assert.equal(chosen.querySelector('.ui-dropdown__open').getAttribute('aria-checked'), 'true', `${theme}: the chosen title is not checked`);
    for (const row of [chosen, plain]) for (const el of [row, row.querySelector('.ui-dropdown__desc')]) el.setAttribute('data-ui-state', 'hover');
    assert.equal(fill(chosen), 'rgba(0, 0, 0, 0)', `${theme}: the pointer on the text gives the chosen row a ground`);
    assert.equal(fill(plain), 'rgba(0, 0, 0, 0)', `${theme}: the pointer on the text gives a plain row a hover ground`);
  }
});

// The selected fill in all eight theme and accent cells, as the panel re-declares it in
// tokens.css. Since #1079 only the search cursor row takes it: it differs from the panel by the
// 1.1:1 floor of a selected fill and from a hovered row. The chosen row paints no fill, so its
// label, check, status word and description keep 4.5:1 in the selected ink on the panel, on the
// hover grey and on the cursor fill. LIMITS: token values only, sRGB mixing as colourOf reads it.
// The rendered rows are the contrast walk's.
test('the selected fill and the chosen row\'s ink clear the floors in every theme and accent', () => {
  const accents = ['default', ...new Set([...ACCENTS_CSS.matchAll(/\[data-accent="([\w-]+)"\]/g)].map((m) => m[1]))];
  assert.equal(accents.length, 4, `measured ${accents.length} accents, not 4`);
  const handed = rules(TOKENS_CSS).filter((r) => splitSelectorList(r.selector).includes('.ui-dropdown__panel'))
    .flatMap((r) => [...r.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)].map(([, name, value]) => [name, value.trim()]));
  assert.ok(handed.some(([name]) => name === '--selected-fill'), 'tokens.css does not hand the panel its selected fill');
  // #1061: the badge and the description are plain text on the chosen row, so they take the
  // selected ink directly on the selected fill, as the label and the check do.
  const parts = [
    ['label', '.ui-dropdown__item.is-selected .ui-dropdown__label'],
    ['check', '.ui-dropdown__item.is-selected .ui-dropdown__tick'],
    ['status word and description', '.ui-dropdown__item.is-selected :is(.ui-dropdown__badge, .ui-dropdown__desc)'],
  ];
  for (const [name, selector] of parts) {
    assert.ok(rulesOf(selector).some((r) => decl(r, 'color') === 'var(--selected-ink)'),
      `the sheet does not paint the ${name} in the selected ink`);
  }
  let cells = 0;
  for (const theme of ['light', 'dark']) for (const accent of accents) {
    const vars = new Map([...tokensFor(theme, accent), ...handed]);
    const at = `${theme} ${accent}`;
    const [panel, hover, chosen, label, text] = ['--bg-elevated', '--float-row-fill', '--selected-fill', '--selected-ink', '--text']
      .map((name) => colourOf(`var(${name})`, vars));
    for (const [name, c] of Object.entries({ panel, hover, chosen, label, text })) assert.ok(c, `${at}: ${name} does not resolve`);
    assert.ok(ratio(chosen, panel) >= 1.1, `${at}: the search cursor row is ${ratio(chosen, panel).toFixed(3)}:1 on the panel`);
    assert.notDeepEqual(chosen, hover, `${at}: the search cursor row is the hovered row's grey`);
    // The label, the check and the status word all take --selected-ink on each ground a chosen row meets.
    for (const [ground, c] of Object.entries({ panel, hover, cursor: chosen })) {
      assert.ok(ratio(label, c) >= AA_TEXT, `${at}: the selected ink is ${ratio(label, c).toFixed(2)}:1 on the ${ground}`);
    }
    // A resting check or status word sits on the panel in --text, which must clear 4.5:1.
    assert.ok(ratio(text, panel) >= AA_TEXT, `${at}: the body ink is ${ratio(text, panel).toFixed(2)}:1`);
    cells++;
  }
  assert.equal(cells, 8, `measured ${cells} cells, not 8`);
});

test('the square of a letter logo clears 1.1:1 on each ground of the panel and the trigger', () => {
  const avatar = rules(readFileSync(new URL('./avatar.css', import.meta.url), 'utf8'));
  const logo = avatar.find((r) => r.selector === '.ui-avatar--logo');
  for (const theme of ['light', 'dark']) {
    const vars = tokensFor(theme);
    const paint = (value) => colourOf(value, vars);
    for (const name of ['--bg', '--surface', '--surface-3', '--bg-elevated', '--float-row-fill', '--surface-2']) {
      const ground = paint(`var(${name})`);
      const square = composite(paint(decl(logo, 'background')), ground);
      assert.ok(ratio(square, ground) >= 1.1, `${theme}: the square is ${ratio(square, ground).toFixed(3)}:1 on ${name}`);
      assert.ok(ratio(paint(decl(logo, 'color')), square) >= AA_TEXT, `${theme}: the letter fails on ${name}`);
    }
  }
});

test('forced colours put one edge on the search cursor row, and draw the marks of a chosen row in HighlightText', () => {
  const forced = sheet().filter((rule) => rule.conditionText === '(forced-colors: active)').flatMap((rule) => [...rule.cssRules]);
  const of = (selector) => forced.find((rule) => rule.selectorText === selector)?.style;
  assert.equal(of('.ui-dropdown__item.is-active')?.border, '2px solid highlight');
  assert.equal(of('.ui-dropdown__item.is-active').padding, 'calc(var(--space-3) - 2px)', 'the edge moves the text');
  const chosen = of('.ui-dropdown__item.is-selected.is-active:not(:focus-visible)');
  assert.equal(chosen?.outline, 'var(--ring-width) solid HighlightText', 'the cursor on a chosen row meets its Highlight ground');
  assert.equal(chosen.outlineOffset, 'var(--ring-scroll-offset)', 'the cursor on a chosen row is not inside the fill');
  assert.equal(of('.ui-dropdown__item.is-selected:not(.is-disabled) .ui-avatar')?.borderColor, 'highlighttext', 'the edge of a mark meets the Highlight ground of the chosen row');
});

test('the check is neutral ink at rest, the chosen row\'s ink when chosen, never the accent', () => {
  const rest = rulesOf('.ui-dropdown__tick').find((r) => decl(r, 'color') === 'var(--text)');
  assert.ok(rest, 'the resting check keeps neutral --text ink');
  const chosen = rulesOf('.ui-dropdown__item.is-selected .ui-dropdown__tick')
    .some((r) => decl(r, 'color') === 'var(--selected-ink)');
  assert.ok(chosen, 'the chosen row\'s check takes the selected ink');
  assert.ok(!RULES.some((r) => /__tick/.test(r.selector) && /--accent/.test(r.body)), 'no rule paints the check in the accent');
});

// The owner asked for the check at the row's end, as in the Tasks Group by menu (#1079 round 2).
// Limit: the declarations only. The row order is held by react/src/Dropdown.test.tsx, and the
// browser half of stories/dropdown-tag-parity.test.js lays the rows out.
test('the check stands at the row\'s end, and a row name and a group label start on the row\'s padding edge', () => {
  assert.ok(!RULES.some((r) => /__tick/.test(r.selector) && decl(r, 'order') !== null), 'no rule moves the check before the name');
  assert.equal(decl(rulesOf('.ui-dropdown__tick')[0], 'margin'), '0 0 0 auto', 'the check takes the free room before it');
  for (const before of ['.ui-dropdown__badge ~ .ui-dropdown__tick', '.ui-dropdown__aside ~ .ui-dropdown__tick']) {
    assert.equal(decl(rulesOf(before)[0] ?? { body: '' }, 'margin-left'), '0', `${before}: the badge or the aside takes the free room`);
  }
  assert.ok(!RULES.some((r) => /__group/.test(r.selector) && decl(r, 'padding-inline-start') !== null),
    'no rule indents a group label past the row names');
});

// A notification list fitted its trigger's box, so its titles wrapped word by word (#1079 round 2).
// Limit: the declarations only.
test('a notification list fits its widest row, up to a medium panel and the view\'s room', () => {
  for (const selector of ['.ui-dropdown__panel:where(:has(> .ui-dropdown__head > .ui-dropdown__head-actions))',
    '.ui-dropdown__panel:where(:has(.ui-dropdown__item.is-unread))', '.ui-dropdown__panel:where(:has(.ui-dropdown__item.has-parts))']) {
    const rule = rulesOf(selector)[0];
    assert.ok(rule, `no rule for ${selector}`);
    assert.equal(decl(rule, 'inline-size'), 'max-content', selector);
    assert.match(decl(rule, 'max-inline-size') ?? '', /^min\(var\(--panel-md\), var\(--ui-dropdown-ceiling/, selector);
  }
});

// The bar itself is the kit's, drawn once in base.css and held by src/styles/scrollbar.test.js.
test('the panel and the search list take the kit scroll bar, with a track short of the corners', () => {
  for (const box of ['.ui-dropdown__panel', '.ui-dropdown__list']) {
    for (const prop of ['scrollbar-width', 'scrollbar-color']) {
      const own = rulesOf(box).find((r) => decl(r, prop) && decl(r, prop) !== 'auto');
      assert.ok(!own, `${box} sets its own ${prop}, so Chromium leaves the kit's parts`);
    }
    assert.ok(!rulesOf(`${box}::-webkit-scrollbar-thumb`).length, `${box} paints a thumb of its own`);
    const track = rulesOf(`${box}::-webkit-scrollbar-track`)[0] ?? { body: '' };
    assert.equal(decl(track, 'margin-block'), 'var(--radius-xl)', `${box}: the track stops short of the rounded corners`);
  }
});
