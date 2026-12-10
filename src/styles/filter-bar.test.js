/**
 * Rule: no box on the filter row puts its words on a grey block, in every state and
 * not just the one that was photographed. The first fix turned the clear action's
 * resting fill off and left the rest to the kit — which kept their fill, the thing
 * being turned off, so a disabled or busy bar put the label back on
 * `rgb(33, 30, 45)`. #518's add control arrived with the same fill, from the kit's
 * trigger instead of the kit's button, and kept it when the row was off.
 *
 * So this reads button.css, works out which of its greys can land on THIS
 * control, and requires filter-bar.css to answer each. Read as text, like
 * pagination.test.js next door, because the package ships CSS as its artifact.
 * It measures the cascade and not pixels; the paint is measured in a browser.
 * why: docs/components/bars.md#filter-bar
 */
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';
import { markup } from '../../stories/lib/react-markup.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel) => readFileSync(path.join(here, rel), 'utf8');
/** Blank out comments, keeping newlines so line numbers stay true. */
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

const BUTTON = decomment(read('button.css'));
const DROPDOWN = decomment(read('dropdown.css'));
const BAR = decomment(read('filter-bar.css'));
const ENTRY = read('../index.css');

const rules = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((m) => !m[1].trimStart().startsWith('@'))
  .flatMap((m) => splitSelectorList(m[1]).map((selector) => ({
    selector: selector.trim().replace(/\s+/g, ' '), body: m[2],
  })));
/** The last value a body declares for a property, `!important` stripped. */
const valueOf = (body, property) => {
  const found = [...body.matchAll(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;}]+)`, 'g'))];
  return found.length ? found.at(-1)[1].trim().replace(/!\s*important\s*$/i, '') : null;
};
const fillOf = (body) => valueOf(body, 'background') ?? valueOf(body, 'background-color');

/* The ways a sheet can spell "paint nothing here", borrowed from
   button-disabled.test.js: a fully transparent colour however it is written, and
   the keywords that resolve a background to one. */
const INVISIBLE = /^\s*(transparent|none|initial|inherit|unset|revert(-layer)?|#(0{3,4}|0{6}|0{8})|rgba?\([^)]*[,/]\s*0*(\.0+)?%?\s*\)|hsla?\([^)]*[,/]\s*0*(\.0+)?%?\s*\))\s*$/i;
/* A fill carrying the control's own colour is not a grey block: `.ui-btn:hover`
   washes --accent over the surface, and that wash is the kit's and stays. */
const ACCENTED = /--accent|--pink/;

/* A `:where()` weighs nothing, so it is cut out whole, nested parentheses and all. */
const withoutWhere = (selector) => {
  let out = selector;
  for (let at = out.indexOf(':where('); at !== -1; at = out.indexOf(':where(')) {
    let depth = 0;
    let end = at + ':where'.length;
    do { depth += out[end] === '(' ? 1 : out[end] === ')' ? -1 : 0; end += 1; } while (depth > 0 && end < out.length);
    out = out.slice(0, at) + out.slice(end);
  }
  return out;
};
/* Specificity, counted for the shapes these two sheets actually use. Any other functional
   pseudo-class would make the count a lie, so one fails the parse instead. */
const specificity = (full) => {
  const selector = withoutWhere(full);
  assert.doesNotMatch(selector, /:(not|is|where|has)\(/,
    `\`${selector}\` carries a functional pseudo-class this comparator cannot weigh`);
  const ids = selector.match(/#[\w-]+/g) ?? [];
  const classes = selector.match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+(?!\()/g) ?? [];
  const types = selector.replace(/\[[^\]]+\]/g, '').match(/(?:^|[\s>+~])[a-z][\w-]*/gi) ?? [];
  return [ids.length, classes.filter((c) => !/^::/.test(c)).length, types.length];
};
const outranks = (a, b) => {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] > b[i];
  return true; // A tie goes to the sheet imported later, asserted below.
};
/** The state qualifiers on a compound selector: `:disabled`, `[aria-busy="true"]`. A
 *  `data-filter-*` attribute is which box the rule is for, not a state it is in. */
const qualifiers = (compound) => (withoutWhere(compound).match(/\[[^\]]+\]|:[\w-]+(?!\()/g) ?? [])
  .filter((q) => !/^\[data-filter-/.test(q)).sort();
const subset = (small, big) => small.every((q) => big.includes(q));

/* Read the rendered default action. Explicit consumer variants are outside this check. */
const clear = JSDOM.fragment(await markup(({ h, kit }) => h(kit.FilterBar, { filters: [{ id: 'sector', label: 'Sector', value: 'Retail' }] })))
  .querySelector('[data-filter-clear] button');
assert.ok(clear, 'the React FilterBar must render a clear action');
const CLEAR_VARIANT = [...clear.classList].find(c => /^ui-btn--(?!sm$)/.test(c))?.slice('ui-btn--'.length);
const CLEAR_SIZE = 'sm';

/* The kit fills that can land on one of the row's boxes: a rule on the kit class itself,
   with or without state qualifiers, carrying no OTHER variant's class. */
const kitFillsOf = (css, kit) => rules(css).filter(({ selector, body }) => {
  if (!selector.startsWith(kit)) return false;
  // Any kit modifier is another control, the ghost trigger (#888) as much as a button variant.
  const variants = selector.match(/\.ui-[\w-]+--[\w-]+/g) ?? [];
  if (variants.some((v) => ![`.ui-btn--${CLEAR_VARIANT}`, `.ui-btn--${CLEAR_SIZE}`].includes(v))) return false;
  if (/[\s>+~]/.test(selector)) return false; // a descendant, not the control itself
  const fill = fillOf(body);
  return !!fill && !INVISIBLE.test(fill) && !ACCENTED.test(fill);
});
const kitFills = kitFillsOf(BUTTON, '.ui-btn');
/* And the ones the kit's trigger paints, which is the box `[data-filter-add]` holds. */
const triggerFills = kitFillsOf(DROPDOWN, '.ui-dropdown__trigger');

/* The sheet's answers: a fill written for one of the row's boxes that is not a grey block —
   transparent, or carrying the control's own colour. Limit: ACCENTED asks which token a fill
   mixes, not how opaque the result is or what the ink on it then measures; the contrast walk
   reads the paint. */
const answersFor = (attr, css = BAR) => rules(css)
  .filter(({ selector, body }) => selector.includes(`[${attr}]`)
    && (INVISIBLE.test(fillOf(body) ?? '') || ACCENTED.test(fillOf(body) ?? '')));
const answers = answersFor('data-filter-clear');
const addAnswers = answersFor('data-filter-add');

/* A kit rule lands on a live control and on a dead one alike, and `:enabled` and `:disabled`
   are the two halves of that, so each half is asked on its own. An answer may qualify itself
   with the half it is written for — the pointer wash is for a live control — and the other
   half then has to be answered as well. */
const HALVES = [':enabled', ':disabled'];
const unanswered = (kit, given) => kit.filter(({ selector }) => {
  const state = qualifiers(selector);
  const weight = specificity(selector);
  return !HALVES.every((half) => given.some(
    (answer) => subset(qualifiers(answer.selector), [...state, half])
      && outranks(specificity(answer.selector), weight)));
}).map(({ selector }) => selector);

test('both sheets are being read, and the later one is the filter bar', () => {
  // Every assertion below compares one sheet against the other, so an empty read
  // on either side passes whatever the kit does.
  assert.ok(rules(BUTTON).length >= 20, `parsed ${rules(BUTTON).length} rules out of button.css`);
  assert.ok(rules(DROPDOWN).length >= 20, `parsed ${rules(DROPDOWN).length} rules out of dropdown.css`);
  assert.ok(rules(BAR).length >= 8, `parsed ${rules(BAR).length} rules out of filter-bar.css`);
  assert.equal(CLEAR_VARIANT, 'ghost', `the button factory now defaults to ${CLEAR_VARIANT}`);
  // A tie on specificity is decided by import order, so the comparator above only
  // holds while filter-bar.css is the one imported second.
  assert.ok(ENTRY.indexOf('styles/filter-bar.css') > ENTRY.indexOf('styles/button.css'),
    'index.css imports filter-bar.css before button.css, so a tie now goes the other way');
});

test('every neutral fill the kit can paint on this control is discovered', () => {
  // The states, not a count: a kit that stopped painting one of these would make
  // the sweep below pass by having nothing to find.
  const states = kitFills.map((r) => r.selector).sort();
  assert.deepEqual(states, [
    '.ui-btn',
    '.ui-btn--ghost:hover',
    '.ui-btn:disabled',
    '.ui-btn:hover',
    '.ui-btn[aria-busy="true"]',
    '.ui-btn[aria-busy="true"]:active',
    '.ui-btn[aria-busy="true"]:hover',
    '.ui-btn[aria-busy="true"][data-btn-disabled]',
    '.ui-btn[aria-disabled="true"]',
  ], 'button.css paints a different set of neutral fills now — answer the new ones in filter-bar.css');
  // The plain hover is the quiet grey fill since #979, so it is one of the greys to answer.
});

test('the clear action answers every one of them with no grey block', () => {
  assert.ok(answers.length >= 2, `filter-bar.css writes ${answers.length} answering fills for it`);
  assert.deepEqual(unanswered(kitFills, answers), [],
    'these kit fills out-rank the clear action\'s own, so its words land on a grey block in that state',
  );
});

/* Clear all is a quiet action, so no rule of the row paints the accent on it under a pointer or
   when it is pressed (#979). Limit: it reads the declarations of the rules that name it. */
const accentedPointer = (css) => rules(css).filter(({ selector, body }) => selector.includes('[data-filter-clear]')
  && /:hover|:active/.test(selector) && /var\(--accent\b/.test(body)).map(({ selector }) => selector);

test('Clear all takes no accent under the pointer', () => {
  assert.deepEqual(accentedPointer(BAR), [], 'Clear all paints the accent under a pointer');
  const wash = BAR.replace('button:enabled:hover { border-color: transparent; background: transparent;',
    'button:enabled:hover { border-color: transparent; background: color-mix(in srgb, var(--accent) 14%, transparent);');
  assert.notEqual(wash, BAR, 'the mutation changed nothing, so it proves nothing');
  assert.equal(accentedPointer(wash).length, 1, 'the accent wash of the review went unseen');
});

test('the sweep refuses a grey fill written into the clear action\'s pointer answer', () => {
  // The mutation for the answer this gate learned to accept: the pointer answer\'s clear ground
  // (#979). Swapped for the kit\'s grey surface it stops being an answer, and both pointer greys are uncovered.
  const grey = BAR.replace('button:enabled:hover { border-color: transparent; background: transparent;', 'button:enabled:hover { border-color: transparent; background: var(--surface);');
  assert.notEqual(grey, BAR, 'the mutation changed nothing, so it proves nothing');
  assert.deepEqual(unanswered(kitFills, answersFor('data-filter-clear', grey)).sort(), ['.ui-btn--ghost:hover', '.ui-btn:hover'],
    'a grey hover fill on the clear action is being read as an answer');
});

test('the sweep refuses a sheet that answers only the half a pointer is in', () => {
  // The other side of the two halves: with the live control's wash in place but the dead
  // control's flat fill gone, the kit's greys reach a disabled control and the sweep says so.
  const group = '.ui-filter-bar [data-filter-clear] button:disabled,\n'
    + '.ui-filter-bar [data-filter-clear] button[aria-disabled="true"],\n'
    + '.ui-filter-bar [data-filter-clear] button[aria-busy="true"],';
  const live = BAR.replace(group, group.split('\n').slice(1).join('\n'));
  assert.notEqual(live, BAR, 'the mutation changed nothing, so it proves nothing');
  assert.deepEqual(unanswered(kitFills, answersFor('data-filter-clear', live)).sort(),
    ['.ui-btn--ghost:hover', '.ui-btn:disabled', '.ui-btn:hover'],
    'the enabled half alone is being read as answering a kit fill');
});

test('the sweep refuses a sheet that answers only the resting fill', () => {
  // The mutation that kills its case — the bug this gate was written for. Without
  // it, a comparator that stopped matching would report the sheet as covered
  // whatever it says.
  const restOnly = answers.filter((a) => qualifiers(a.selector).length === 0);
  assert.equal(restOnly.length, 1, 'expected exactly one unqualified resting answer');
  assert.deepEqual(unanswered(kitFills, restOnly).sort(), [
    '.ui-btn--ghost:hover',
    '.ui-btn:disabled',
    '.ui-btn:hover',
    '.ui-btn[aria-busy="true"]',
    '.ui-btn[aria-busy="true"]:active',
    '.ui-btn[aria-busy="true"]:hover',
    '.ui-btn[aria-busy="true"][data-btn-disabled]',
    '.ui-btn[aria-disabled="true"]',
  ], 'the resting rule alone is being read as covering the states it loses to');

  // And an answer written at too low a specificity is refused on weight alone.
  const weak = [{ selector: '[data-filter-clear] button:disabled', body: 'background: transparent' }];
  assert.deepEqual(unanswered(kitFills.filter((r) => r.selector === '.ui-btn[aria-busy="true"][data-btn-disabled]'), weak),
    ['.ui-btn[aria-busy="true"][data-btn-disabled]'],
    'a (0,2,1) answer is being read as out-ranking a (0,3,0) kit rule');
  // A rule for a different control is not an answer either.
  assert.equal(answers.every((a) => a.selector.includes('[data-filter-clear]')), true);
});

test('every neutral fill the kit can paint on the add control is discovered', () => {
  // The trigger paints at rest, and the quiet grey under the pointer and while pressed (#979),
  // both held at the resting weight by a `:where()`. The open fill names the open box first,
  // so this sweep, which reads the control itself, does not list it: it weighs (0,1,0) too.
  assert.deepEqual(triggerFills.map((r) => r.selector).sort(), [
    '.ui-dropdown__trigger',
    '.ui-dropdown__trigger:where(:enabled:not([aria-disabled]):active)',
    '.ui-dropdown__trigger:where(:enabled:not([aria-disabled]):hover)',
  ],
    'dropdown.css paints a different set of neutral fills now — answer the new ones in filter-bar.css');
});

test('the add control answers every one of them with no fill at all', () => {
  assert.ok(addAnswers.length >= 1, `filter-bar.css writes ${addAnswers.length} transparent fills for it`);
  assert.deepEqual(unanswered(triggerFills, addAnswers), [],
    'the kit\'s trigger fill out-ranks the add control\'s own, so its words land on a grey block');
});

test('the sweep refuses a sheet that leaves the add control its kit fill', () => {
  assert.deepEqual(unanswered(triggerFills, []).sort(), [
    '.ui-dropdown__trigger',
    '.ui-dropdown__trigger:where(:enabled:not([aria-disabled]):active)',
    '.ui-dropdown__trigger:where(:enabled:not([aria-disabled]):hover)',
  ], 'with no answer at all the sweep still reports the control as covered');
  // And an answer written at the kit's own weight is refused: the row's rule has to out-rank it.
  const weak = [{ selector: '[data-filter-add] .ui-dropdown__trigger', body: 'background: transparent' }];
  assert.deepEqual(unanswered(triggerFills, weak), [],
    'a (0,2,0) answer should out-rank the kit\'s (0,1,0) resting rule');
});

/* With no fill of its own the label is read on whatever is behind the bar, which
 * is the one case button-disabled.test.js measured --disabled-ink-bare for. That
 * gate only reads button.css, so the same rule is held here for this sheet. */
test('a disabled clear action takes the ink measured on every ground', () => {
  const off = rules(BAR).filter(({ selector }) => selector.includes('[data-filter-clear]')
    && /:disabled|\[aria-disabled="true"\]/.test(selector));
  assert.ok(off.length >= 2, `filter-bar.css writes ${off.length} disabled rules for the clear action`);
  const ink = off.map(({ body }) => valueOf(body, 'color')).filter(Boolean).at(-1);
  assert.equal(ink, 'var(--disabled-ink-bare)',
    'the disabled clear action paints no fill, so its words are read on the page — and that is the'
    + ' one ink button-disabled.test.js measures against every ground the kit paints.');
});

/* Clear keeps no edge, including disabled and busy states. The browser checks the paint. */
test('the clear action has no edge at rest or when unavailable', () => {
  const edgeOf = (selector) => rules(BAR).filter((r) => r.selector === selector)
    .map(({ body }) => valueOf(body, 'border-color')).filter(Boolean).at(-1);
  const rest = '.ui-filter-bar [data-filter-clear] button';
  assert.equal(edgeOf(rest), 'transparent', 'the clear action draws an edge');
  for (const state of [':disabled', '[aria-disabled="true"]', '[aria-busy="true"][data-btn-disabled]']) {
    assert.equal(edgeOf(`${rest}${state}`) ?? restated(rest, state), 'transparent',
      `${state} is left to a kit rule this sheet's resting rule out-ranks`);
  }
});
/** The ink a grouped selector list gives one of its parts. */
function restated(rest, state) {
  const group = rules(BAR).find((r) => r.selector === `${rest}${state}`);
  return group ? valueOf(group.body, 'border-color') : null;
}

/* One row, one height (#768): a chip beside the search field stood 39.16px against the
 * field's 45px and sat 2.92px higher. Every control on a toolbar line, and both file
 * drop actions, must reach the row through boxes that stretch on the cross axis, so it
 * takes the line's height and centre. The rows come from the React kit, and the
 * cascade from every sheet index.css imports, in its order.
 *
 * WHAT THIS DOES NOT REACH: layout. JSDOM lays out nothing and skips the phone query,
 * so this reads which boxes stretch at a desktop width, not the heights. The split
 * row's phone end is held in toolbar-split.test.js, and the measured heights were
 * in docs/evidence/768-row-align — last commit
 * https://github.com/apliteni/apliteni-ui/tree/21a2fed9/docs/evidence/768-row-align. */
const SHEETS = [...ENTRY.matchAll(/@import\s+"([^"]+)"/g)].map((m) => read(path.join('..', m[1]))).join('\n');
const ROWS = await markup(({ h, kit }) => {
  const noop = () => {};
  const bar = { label: 'Invoice filters', onChange: noop, onClear: noop, onAdd: noop,
    filters: [{ id: 'status', label: 'Status', value: 'Paid', items: [{ label: 'Any', value: '' }, { label: 'Paid', value: 'Paid' }] },
      { id: 'period', label: 'Period', value: '', items: [{ label: 'Any', value: '' }, { label: 'Q3', value: 'Q3' }] }],
    add: [{ id: 'vendor', label: 'Vendor', items: [{ label: 'Northwind', value: 'Northwind' }] }] };
  const view = { label: 'View', value: 'table', onChange: noop, options: [{ label: 'Table', value: 'table' }, { label: 'Board', value: 'board' }] };
  const search = { ariaLabel: 'Search invoices', value: '', onChange: noop };
  return h('div', null,
    h('div', { className: 'ui-toolbar' }, h(kit.SearchField, search), h(kit.FilterBar, bar), h(kit.Segmented, view)),
    h('div', { className: 'ui-toolbar ui-toolbar--split' }, h(kit.SearchField, search), h(kit.Segmented, view),
      h('div', null, h(kit.FilterBar, bar)), h(kit.Button, { icon: 'download', iconOnly: true }, 'Export rows')),
    h(kit.FileDrop, { file: { name: 'statement-2026-08.pdf', status: 'error', error: 'Lost connection', retryable: true }, onRetry: noop, onRemove: noop }));
});
const ROW = '.ui-toolbar, .ui-drop__actions';
const CONTROL = '.ui-input-group, .ui-input, .ui-filter-bar__chip, .ui-dropdown__trigger, .ui-seg, .ui-btn';
const DEFAULT = new Set(['', 'auto', 'normal', 'stretch']);

const ROWS_FIELD = await markup(({ h, kit }) => {
  const noop = () => {};
  return h('div', { className: 'ui-toolbar' },
    h(kit.SelectField, { label: 'Currency' }, h('option', null, 'EUR')),
    h(kit.Segmented, { label: 'View', value: 'table', onChange: noop, options: [{ label: 'Table', value: 'table' }, { label: 'Board', value: 'board' }] }));
});

const ROWS_FIELD_HINT = await markup(({ h, kit }) => {
  const noop = () => {};
  return h('div', { className: 'ui-toolbar' },
    h(kit.SelectField, { label: 'Currency', hint: 'Base currency' }, h('option', null, 'EUR')),
    h(kit.Segmented, { label: 'View', value: 'table', onChange: noop, options: [{ label: 'Table', value: 'table' }, { label: 'Board', value: 'board' }] }));
});

/** Each control in each row, with the first box on its way to the row that does not stretch it. */
const rowWalk = (css) => {
  const { window } = new JSDOM(`<style>${css}</style>${ROWS}`);
  const style = (el) => window.getComputedStyle(el);
  const name = (el) => el.getAttribute('aria-label') || el.textContent.trim() || el.className;
  return [...window.document.querySelectorAll(ROW)].flatMap((row) => [...row.querySelectorAll(CONTROL)]
    .filter((control) => !control.parentElement.closest(CONTROL) || !row.contains(control.parentElement.closest(CONTROL)))
    .map((control) => {
      let loose = null;
      for (let box = control; box !== row && !loose; box = box.parentElement) {
        const parent = box.parentElement;
        const own = style(box).alignSelf;
        const align = DEFAULT.has(own) && own !== 'stretch' ? style(parent).alignItems : own;
        if (!/^(inline-)?(flex|grid)$/.test(style(parent).display)) loose = `a ${style(parent).display || 'block'} box`;
        else if (!DEFAULT.has(align)) loose = `align ${align} on <${box.tagName.toLowerCase()} class="${box.className}">`;
      }
      return { row: row.className, control: control.className.split(' ')[0], name: name(control), loose };
    }));
};

test('a control row: every control is found', () => {
  const walked = rowWalk(SHEETS);
  const count = (kind) => walked.filter((c) => c.control === kind).length;
  // Two toolbars of a field, two chips, the add control, Clear all and a view switch,
  // the split one ending in Export, and the file drop's Retry and Remove.
  assert.equal(count('ui-input-group'), 2);
  assert.equal(count('ui-filter-bar__chip'), 4);
  assert.equal(count('ui-dropdown__trigger'), 2, 'the add control is not in the row');
  assert.equal(count('ui-seg'), 2);
  assert.equal(count('ui-btn'), 5, 'Clear all twice, Export, Retry and Remove');
  assert.equal(walked.length, 15);
});

test('a control row: every control takes the row\'s height and centre', () => {
  const loose = rowWalk(SHEETS).filter((c) => c.loose);
  assert.deepEqual(loose, [], 'a control keeps its own height in a row, so it sits off the field\'s centre');
});

test('a segmented control beside a labelled field keeps its own height', () => {
  const { window } = new JSDOM(`<style>${SHEETS}</style>${ROWS_FIELD}`);
  try {
    const seg = window.document.querySelector('.ui-toolbar > .ui-seg');
    assert.equal(window.getComputedStyle(seg).alignSelf, 'flex-start');
    assert.equal(window.getComputedStyle(seg).marginTop, '28px');
  } finally {
    window.close();
  }
});

test('a segmented control beside a field with a hint stays level with the control', () => {
  const { window } = new JSDOM(`<style>${SHEETS}</style>${ROWS_FIELD_HINT}`);
  try {
    const seg = window.document.querySelector('.ui-toolbar > .ui-seg');
    const hint = window.document.querySelector('.ui-field__hint');
    assert.equal(window.getComputedStyle(seg).alignSelf, 'flex-start');
    assert.equal(window.getComputedStyle(seg).marginTop, '28px');
    assert.equal(window.getComputedStyle(hint).position, 'static');
  } finally {
    window.close();
  }
});

test('a control row: the walk refuses each box that keeps its own height', () => {
  const MUTANTS = [
    ['.ui-toolbar :where(div:has(.ui-filter-bar)) { display: grid; }', 'Status'],
    ['.ui-toolbar > .ui-seg { align-self: stretch; }', 'View'],
    ['.ui-toolbar .ui-filter-bar { align-items: stretch; }', 'Status'],
    ['.ui-toolbar .ui-filter-bar [data-filter-clear] { display: flex; }', 'Clear all'],
    ['align-items: stretch; gap: var(--space-2); margin-left: auto;', 'Retry'],
  ];
  for (const [rule, control] of MUTANTS) {
    assert.ok(SHEETS.includes(rule), `the sheets no longer hold \`${rule}\``);
    const loose = rowWalk(SHEETS.replace(rule, rule.includes('{') ? '' : rule.replace('stretch', 'center')));
    assert.ok(loose.some((c) => c.loose && c.name.startsWith(control)),
      `without \`${rule}\` the walk still passes ${control}`);
  }
});

/**
 * Rule: the row height is a whole pixel. A fractional line moved a scrolled table below
 * the toolbar off the pixel its hit test uses, so a link took a row of its neighbour's
 * pixels. Read as text; the hit test itself is the tap zone gate's, in a browser. #768
 */
test('the filter row height is a whole pixel', () => {
  // A round() up to 1px, or a spacing step whose value is a whole px. #987 made it --space-10.
  const whole = (css) => {
    const value = css.match(/--ui-filter-row-h:\s*([^;]+);/)?.[1].trim() ?? '';
    if (/^round\(up,[\s\S]*,\s*1px\)$/.test(value)) return true;
    const step = value.match(/^var\((--space-\d+)\)$/)?.[1];
    const px = step && SHEETS.match(new RegExp(`${step}:\\s*([\\d.]+)px`))?.[1];
    return Boolean(px) && Number.isInteger(Number(px));
  };
  assert.ok(whole(BAR), '--ui-filter-row-h is not a whole pixel');
  const mutant = BAR.replace(/--ui-filter-row-h: var\(--space-10\);/, '--ui-filter-row-h: calc(2px + 2 * var(--space-1) + 1.62 * 18px);');
  assert.notEqual(mutant, BAR, 'the mutation found no --space-10 row height to replace');
  assert.ok(!whole(mutant), 'the check passes a fractional row height');
});

/**
 * Rule: a chip keeps its width when the bar turns off or on, and when its value changes. #885
 * An empty chip's name keeps the regular weight while the bar is off. The chip stops at
 * --ui-filter-chip-max, 224px. Its hidden lines and the room of an absent Clear all draw
 * nothing. The rows come from the React kit, and the cascade from
 * every sheet index.css imports, in its order.
 *
 * WHAT THIS DOES NOT REACH: layout. JSDOM lays out nothing and does not resolve var(), so this
 * reads which declaration wins, not the widths.
 */
const CHIPS = await markup(({ h, kit }) => {
  const noop = () => {};
  const bar = (busy) => h(kit.FilterBar, { busy, onChange: noop, onClear: noop,
    filters: [{ id: 'office', label: 'Office', value: '', items: [{ label: 'Any office', value: '' }, { label: 'Lisbon, head office', value: 'Lisbon, head office' }] }] });
  return h('div', null, bar(false), bar(true));
});
const chips = (css) => {
  const { window } = new JSDOM(`<style>${css}</style>${CHIPS}`);
  const style = (el) => window.getComputedStyle(el);
  const bars = [...window.document.querySelectorAll('.ui-filter-bar')];
  return {
    weights: bars.map((bar) => style(bar.querySelector('.is-placeholder')).fontWeight),
    hidden: [...window.document.querySelectorAll('.ui-filter-bar__fit > [aria-hidden="true"], .is-reserved')].map((el) => style(el).visibility),
    shown: bars.map((bar) => style(bar.querySelector('.ui-dropdown__value')).visibility),
  };
};
const OLD_WEIGHT = '.ui-filter-bar button:enabled .ui-dropdown__value.is-placeholder { color: var(--text); font-weight: var(--weight-normal); }';
const NEW_WEIGHT = '.ui-filter-bar .ui-dropdown__value.is-placeholder { font-weight: var(--weight-normal); }';

test('an empty chip keeps the name\'s weight when the bar turns off', () => {
  const { weights } = chips(SHEETS);
  assert.deepEqual(weights, ['400', '400'], 'the name changes weight, so the chip changes width');
  assert.ok(SHEETS.includes(NEW_WEIGHT), `the sheets no longer hold \`${NEW_WEIGHT}\``);
  const before = chips(SHEETS.replace(NEW_WEIGHT, '').replace('.ui-filter-bar button:enabled .ui-dropdown__value.is-placeholder { color: var(--text); }', OLD_WEIGHT));
  assert.notEqual(before.weights[0], before.weights[1], 'the check passes the weight that only a live chip takes');
});

test('the hidden lines and the kept room draw nothing, and the shown line draws', () => {
  const { hidden, shown } = chips(SHEETS);
  // Two lines each for the name and the one value, and Clear all in each bar.
  assert.equal(hidden.length, 6);
  assert.deepEqual([...new Set(hidden)], ['hidden']);
  assert.deepEqual(shown, ['visible', 'visible']);
  const rule = '.ui-filter-bar .is-reserved { visibility: hidden; }';
  assert.ok(SHEETS.includes('.ui-filter-bar__fit > [aria-hidden="true"],\n.ui-filter-bar .is-reserved { visibility: hidden; }'));
  const mutant = chips(SHEETS.replace('.ui-filter-bar__fit > [aria-hidden="true"],\n', '').replace(rule, ''));
  assert.ok(mutant.hidden.some((v) => v !== 'hidden'), 'the check passes a hidden line that draws');
});

test('a chip has the inner space of a select: 13px before the text and 11px after the chevron', () => {
  const px = (value) => value.trim().split(/\s+/).map((part) => {
    const step = part.match(/^var\((--[\w-]+)\)$/);
    return Number.parseFloat(step ? SHEETS.match(new RegExp(`${step[1]}:\\s*([\\d.]+)px`))[1] : part);
  });
  const sides = (body) => { const [top, end = top, , start = end] = px(valueOf(body, 'padding')); return { start, end }; };
  const select = sides(rules(DROPDOWN).find((r) => r.selector === '.ui-dropdown__trigger' && valueOf(r.body, 'padding')).body);
  const chip = sides(rules(BAR).find((r) => r.selector === '.ui-filter-bar__chip' && valueOf(r.body, 'padding')).body);
  const trigger = sides(rules(BAR).find((r) => r.selector === '.ui-filter-bar__chip .ui-dropdown__trigger' && valueOf(r.body, 'padding')).body);
  assert.deepEqual({ start: chip.start + trigger.start, end: chip.end + trigger.end }, select);
});

/**
 * Rule: a chip stops at 128px, or at the cap a product sets on the chip or on any box around it.
 * The 128px is the fallback of the chip's own var(), so no kit rule may declare the custom
 * property: a declaration on the bar hid a cap set on the toolbar, which is #915.
 * WHAT THIS DOES NOT REACH: layout and var() resolution.
 */
const declares = (css) => rules(css).filter((r) => valueOf(r.body, '--ui-filter-chip-max') !== null).map((r) => r.selector);
const chipCap = (css) => valueOf(rules(css).find((r) => r.selector === '.ui-filter-bar__chip' && valueOf(r.body, 'max-inline-size'))?.body ?? '', 'max-inline-size');
test('a chip stops at 128px, or at a cap that a product sets around it', () => {
  assert.equal(chipCap(BAR), 'var(--ui-filter-chip-max, 128px)');
  assert.deepEqual(declares(SHEETS), [], 'a kit rule declares --ui-filter-chip-max, so a cap on the toolbar does not reach the chip');
  const old = '.ui-filter-bar { --ui-filter-chip-max: 224px; }\n.ui-filter-bar__chip { max-inline-size: var(--ui-filter-chip-max); }';
  assert.deepEqual(declares(old), ['.ui-filter-bar'], 'the check passes the bar\'s own declaration');
  assert.notEqual(chipCap(old), chipCap(BAR), 'the check passes a cap with no fallback');
});

/**
 * Rule: a live chip takes a field's hover edge while its trigger is under the pointer, pressed
 * or open, and not under the focus ring, so it answers as the search field beside it does. The
 * chip takes the trigger's edge away, so before #915 a pointer got no answer. Until #1079 the
 * answer was the accent, while the field beside it took its grey hover edge. An off trigger is
 * not :enabled, so an off chip keeps its off edge. The add control and a dropdown trigger take
 * the same hover edge, read from the field's own hover rule.
 * WHAT THIS DOES NOT REACH: paint.
 */
const INPUT = decomment(read('input.css'));
const FIELD_HOVER = valueOf(rules(INPUT).find((r) => splitSelectorList(r.selector).map((s) => s.trim()).includes('.ui-input:hover')).body, '--ui-field-edge');
const edges = (css) => rules(css).filter((r) => r.selector.startsWith('.ui-filter-bar__chip:has(')
  && valueOf(r.body, 'border-color') === FIELD_HOVER).map((r) => r.selector);
const hoverEdge = (css, selector) => valueOf(rules(css).find((r) => r.selector.includes(selector))?.body ?? '', '--ui-dropdown-field-edge');
const underRing = (css) => {
  const reset = /\.ui-filter-bar__chip:has\(> \.ui-dropdown > \.ui-dropdown__trigger:enabled:focus-visible\) \{ border-color: var\(--control-edge\);[^}]*\}/.exec(css);
  const last = Math.max(...[...css.matchAll(/\.ui-filter-bar__chip:has\([^{]*\{ border-color: var\(--field-edge-hover\); \}/g)].map((m) => m.index));
  return Boolean(reset) && reset.index > last;
};
test('a live chip, the add control and a trigger take the field hover edge, and not under the ring', () => {
  assert.equal(FIELD_HOVER, 'var(--field-edge-hover)', 'the field hover edge moved: read it again');
  const found = edges(BAR);
  for (const state of [':hover', ':active', '.open']) {
    assert.ok(found.some((s) => s.includes(state)), `no chip rule answers ${state} with the field hover edge`);
  }
  for (const s of found) assert.match(s, /:enabled/, `\`${s}\` also paints an off chip`);
  assert.equal(hoverEdge(BAR, '[data-filter-add] .ui-dropdown__trigger:enabled:hover:not(:focus-visible)'), FIELD_HOVER, 'the add control answers a pointer with another edge');
  assert.equal(hoverEdge(DROPDOWN, '.ui-dropdown__trigger:enabled:hover:not(:focus-visible)'), FIELD_HOVER, 'a dropdown trigger answers a pointer with another edge');
  // Under the ring the chip takes its resting edge back, in a later rule that ties the answers.
  // A :not() inside :has() is a state the contrast walk cannot host, so the guard is a reset.
  assert.ok(underRing(BAR), 'no later rule gives a chip under the focus ring its resting edge');
  assert.ok(!underRing(BAR.replace(/\.ui-filter-bar__chip:has\([^{]*:focus-visible\) \{ border-color: var\(--control-edge\);[^}]*\}/, '')),
    'the check passes a chip that keeps the hover edge under the ring');
  const accent = BAR.replace(/(\.ui-filter-bar__chip:has\([^{]*\{ border-color: )var\(--field-edge-hover\)/, '$1var(--accent)');
  assert.notEqual(accent, BAR, 'the mutation found no chip edge rule to change');
  assert.deepEqual(edges(accent), [], 'the check passes a chip with the accent edge under the pointer');
  const quiet = DROPDOWN.replace(/(\.ui-dropdown__trigger:enabled:hover:not\(:focus-visible\) \{ --ui-dropdown-field-edge: )var\(--field-edge-hover\)/, '$1var(--control-edge)');
  assert.notEqual(hoverEdge(quiet, '.ui-dropdown__trigger:enabled:hover:not(:focus-visible)'), FIELD_HOVER, 'the check passes a trigger that keeps its resting edge');
});

/**
 * Rule: a story that sets a small search field passes `size` to the FilterBar of the same
 * toolbar, because the bar's height is its own size prop, not the page structure. #903, #1079
 * WHAT THIS DOES NOT REACH: a toolbar is read from its `ui-toolbar` class to the next top-level
 * declaration, so a bar rendered by a component from another file is not seen.
 */
const STORY_DIRS = [['../../stories', true], ['../../react/src', false]];
const unsizedBars = (src) => [...src.matchAll(/className="ui-toolbar"[\s\S]*?(?=className="ui-toolbar"|\n(?:export |const |function |\/[*/])|$)/g)]
  .map((m) => m[0]).filter((bar) => /<SearchField\b[^>]*\bsize=(?:"sm"|\{size\})/.test(bar))
  .flatMap((bar) => [...bar.matchAll(/<FilterBar\b[\s\S]*?\/>/g)].map((t) => t[0]).filter((tag) => !/\bsize=/.test(tag)));
test('a filter bar beside a small search field in a story passes the small size', () => {
  const files = STORY_DIRS.flatMap(([dir, deep]) => readdirSync(path.join(here, dir), { recursive: deep })
    .map(String).filter((f) => /\.tsx$/.test(f) && !/\.test\./.test(f)).map((f) => path.join(dir, f)));
  const sites = files.filter((f) => /<SearchField\b[^>]*\bsize=/.test(read(f)) && /<FilterBar\b/.test(read(f)));
  assert.ok(sites.length >= 5, `found ${sites.length} story files with a small search and a filter bar`);
  assert.deepEqual(files.filter((f) => unsizedBars(read(f)).length), [], 'a small search field stands beside a default filter bar');
  const mutant = '<div className="ui-toolbar"><SearchField size="sm" /><div><FilterBar label="x" /></div></div>';
  assert.equal(unsizedBars(mutant).length, 1, 'the check passes a default bar beside a small search field');
});
