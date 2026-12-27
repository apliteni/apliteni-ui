import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

// Every link and button the React shell writes must take the kit ring, so none falls
// back to the browser's own outline. Subjects are discovered from the markup, so a new
// shell control joins by existing. why: #457
//
// Limits. It reads the cascade, not paint: ring visibility against the surface behind
// it is the contrast ledger, and whether
// :focus-visible matches is the browser's, measured in the captures. Discovery reads
// literal class strings, so a className built as a template literal is invisible here
// and the count is a floor rather than a census. Controls composed from other
// components carry their own classes and are covered where those are measured.
const here = path.dirname(fileURLToPath(import.meta.url));
// The band's theme switch and the account menu are read with the shell's source.
const SHELL = ['AppShell.tsx', 'AccountMenu.tsx', 'ThemeToggle.tsx']
  .map((file) => readFileSync(path.join(here, '../../react/src', file), 'utf8')).join('\n');
const SHEETS = ['base.css', 'layout.css', 'topbar.css', 'nav.css', 'button.css']
  .map((file) => readFileSync(path.join(here, file), 'utf8')).join('\n');

// One entry per <a>/<button> the shell writes with a literal class list.
const shellControls = () => [...SHELL.matchAll(/<(a|button)\s[^>]*className="([^"{}]+)"/g)]
  .map((match) => ({ tag: match[1], classes: match[2].split(/\s+/).filter(Boolean) }));

// Rules that paint the kit ring, outward or inward, with the selectors that reach it.
// The rail rows take the inward band since #789.
const ringSelectors = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, , body]) => /outline:\s*var\(--ring(?:-scroll)?\)/.test(body))
  .flatMap(([, selector]) => splitSelectorList(selector))
  .filter((part) => part.includes(':focus-visible'));

// An element is covered when any one of its classes reaches a ring rule.
const covered = (selectors, control) => control.classes
  .some((cls) => selectors.some((part) => new RegExp(`\\.${cls}(?![\\w-])[^,]*:focus-visible`).test(part)));

test('every link and button the shell writes takes the kit ring', () => {
  const controls = shellControls();
  // 5 -> 6: the React rail layout adds the brand link on the phone band.
  assert.equal(controls.length, 6, 'every shell control with a literal class list must be measured');
  const bare = controls.filter((control) => !covered(ringSelectors(SHEETS), control))
    .map((control) => control.classes.join(' '));
  assert.deepEqual(bare, [], `these shell controls fall back to the native outline: ${bare}`);
});

// One mutation per control, listing every line that reaches it: the rejection this proves
// is a control with no ring rule at all, not one rule fewer. `.toggle` is reached twice,
// by the shared ring list in base.css and by the vanilla topbar's own one-liner, so
// dropping either alone leaves the other.
const MUTATIONS = [
  ['.toggle:focus-visible,\n', '.toggle:focus-visible { outline: var(--ring); outline-offset: var(--ring-offset); }\n'],
  ['.ui-app__brand:focus-visible { outline: var(--ring); outline-offset: var(--ring-offset); border-radius: var(--radius-xs); }\n'],
];

test('the check rejects a shell control dropped from the ring', () => {
  for (const lines of MUTATIONS) {
    let stripped = SHEETS;
    for (const line of lines) {
      const next = stripped.replace(line, '');
      assert.notEqual(next, stripped, `the mutation must remove ${line.trim()}`);
      stripped = next;
    }
    assert.ok(shellControls().some((control) => !covered(ringSelectors(stripped), control)),
      `removing ${lines.map((line) => line.trim()).join(' and ')} must be rejected`);
  }
});

// A focused field keeps its edge in its state's ink, and the accent ring lies on that edge, so
// the focused edge is one line. An invalid field keeps its pink edge inside the ring. The five fields and the
// filter chip, which is the field a filter bar shows, are measured. No focus rule repaints the edge, and no field
// fades its edge: a state sets the ink at once. why: docs/foundations.md#the-focus-ring
// Limit: it reads the declarations; the painted lines are in the PR's Chromium captures, and
// stories/ring-carrier.test.js holds that no accent edge stands beside the ring.
const FIELD_FOCUS = [
  ['input.css', '.ui-input:focus-visible'],
  ['input.css', '.ui-textarea:focus-visible'],
  ['input.css', '.ui-select:focus-visible'],
  ['dropdown.css', '.ui-dropdown__search-input:focus-visible'],
  ['dropdown.css', '.ui-dropdown__trigger:focus-visible'],
  ['filter-bar.css', '.ui-filter-bar__chip:has(> .ui-dropdown > .ui-dropdown__trigger:enabled:focus-visible)'],
];
const INVALID_FOCUS = [
  ['input.css', '.ui-input.is-invalid:focus-visible'],
  ['input.css', '.ui-textarea.is-invalid:focus-visible'],
  ['input.css', '.ui-select.is-invalid:focus-visible'],
  ['dropdown.css', '.ui-dropdown__trigger[aria-invalid="true"]:focus-visible'],
];
const FIELD_SHEETS = ['input.css', 'dropdown.css', 'filter-bar.css'];
const rulesOf = (sheet) => [...sheet.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, head, body]) => ({ selectors: splitSelectorList(head), body }));
const fieldFocusBody = (sheet, selector) => {
  const matches = rulesOf(sheet).filter(({ selectors }) => selectors.includes(selector));
  assert.equal(matches.length, 1, `${selector} needs one field focus rule`);
  return matches[0].body;
};
const checkFieldFocus = (sheets) => {
  assert.equal(FIELD_FOCUS.length, 6, 'text, textarea, select, Dropdown search, the trigger and the filter chip are measured');
  for (const [file, selector] of FIELD_FOCUS) {
    const body = fieldFocusBody(sheets[file], selector);
    assert.doesNotMatch(body, /border-color:\s*(?:transparent|color-mix)/, `${selector} hides its edge under the ring`);
    assert.doesNotMatch(body, /--[\w-]+-(?:veil|edge)\s*:/, `${selector} changes its edge's ink under the ring`);
    assert.match(body, /outline:\s*var\(--ring\)/, `${selector} keeps the kit ring`);
    assert.match(body, /outline-offset:\s*var\(--ring-field-offset\)\s*(;|$)/, `${selector} does not lay the ring on its edge`);
  }
  for (const [file, selector] of INVALID_FOCUS) {
    assert.match(fieldFocusBody(sheets[file], selector), /outline-offset:\s*0\s*(;|$)/, `${selector} covers its pink edge with the ring`);
  }
  for (const file of FIELD_SHEETS) {
    assert.doesNotMatch(sheets[file], /veil/, `${file} still fades a field's edge`);
  }
};

test('a focused field keeps its edge and lays the ring on it, and an invalid field keeps its pink edge inside the ring', () => {
  const sheets = Object.fromEntries(FIELD_SHEETS.map((file) => [file, readFileSync(path.join(here, file), 'utf8')]));
  checkFieldFocus(sheets);
  // The #578 shape, and three other ways back to it.
  const mutations = [
    ['input.css', /(\.ui-select:focus-visible \{)/, '$1 border-color: transparent;', /hides its edge/],
    ['dropdown.css', 'outline-offset: var(--ring-field-offset); }', 'outline-offset: var(--ring-offset); }', /does not lay the ring on its edge/],
    ['input.css', 'outline-offset: var(--ring-field-offset);', 'outline-offset: 0;', /does not lay the ring on its edge/],
    ['input.css', '.ui-select.is-invalid:focus-visible { outline-offset: 0; }', '.ui-select.is-invalid:focus-visible { outline-offset: var(--ring-field-offset); }', /covers its pink edge/],
    ['dropdown.css', '[aria-invalid="true"]:focus-visible { outline-offset: 0; }', '[aria-invalid="true"]:focus-visible { outline-offset: var(--ring-field-offset); }', /covers its pink edge/],
    ['input.css', /(\.ui-select:focus-visible \{)/, '$1 --ui-field-edge: var(--accent);', /changes its edge's ink/],
    ['filter-bar.css', /(:enabled:focus-visible\) \{) border-color: var\(--control-edge\); outline: var\(--ring\); outline-offset: var\(--ring-field-offset\);/, '$1 border-color: var(--control-edge);', /keeps the kit ring/],
    ['input.css', 'transition:', 'transition: --ui-field-veil 1s,', /still fades/],
  ];
  for (const [file, from, to, refusal] of mutations) {
    const changed = { ...sheets, [file]: sheets[file].replace(from, to) };
    assert.notEqual(changed[file], sheets[file], `${file}: the mutation ${from} did not apply`);
    assert.throws(() => checkFieldFocus(changed), refusal);
  }
});

// A menu's trigger is an action button, such as a row's menu, and keeps the button's 2px gap:
// only a field lays the ring on its edge. The subjects are the menus that the React source
// writes, each a trigger with aria-haspopup="menu" and its own triggerClass, and a select and a
// search select as the fields. JSDOM reads the cascade of the kit's sheets in src/index.css
// order, with :focus-visible written as a class. Limits: it reads literal triggerClass strings,
// a rule that JSDOM cannot parse is left out, and the browser paint is in the PR's captures.
const REACT = path.join(here, '../../react/src');
const MENUS = readdirSync(REACT, { recursive: true })
  .filter((f) => /\.tsx$/.test(f) && !/\.(test|stories)\.tsx$/.test(f))
  .flatMap((f) => readFileSync(path.join(REACT, f), 'utf8').split('<Dropdown ').slice(1)
    .filter((call) => call.startsWith('variant="menu"'))
    .map((call) => ({ file: f, cls: (/triggerClass=\{?[`'"]([^`'"]*)/.exec(call.slice(0, 600))?.[1] ?? '').replace(/\$\{[^}]*\}/g, '').trim() })));
const KIT_ORDER = [...readFileSync(path.join(here, '../index.css'), 'utf8').matchAll(/@import "\.\/styles\/([\w-]+\.css)"/g)].map((m) => m[1]);
// Each menu reads the token's 2px, each field -1px, and an invalid field 0.
const focusOffsets = (sheets) => {
  const css = [path.join(here, '../tokens/tokens.css'), ...KIT_ORDER.map((f) => path.join(here, f))]
    .map((file) => sheets[path.basename(file)] ?? readFileSync(file, 'utf8')).join('\n').replace(/:focus-visible/g, '.fv');
  const { window } = new JSDOM('<!doctype html><body></body>');
  const style = window.document.createElement('style');
  style.textContent = css;
  window.document.head.append(style);
  const offset = (role, cls, invalid = false) => {
    window.document.body.innerHTML = `<div class="ui-dropdown"><button class="ui-dropdown__trigger fv ${cls}" aria-haspopup="${role}"${invalid ? ' aria-invalid="true"' : ''}></button></div>`;
    return window.getComputedStyle(window.document.querySelector('button')).outlineOffset;
  };
  return [
    ...MENUS.filter((m) => offset('menu', m.cls) !== '2px').map((m) => `the menu in ${m.file} draws the ring without the 2px gap`),
    ...['listbox', 'dialog'].filter((role) => offset(role, '') !== '-1px').map((role) => `a trigger that opens a ${role} does not lay the ring on its edge`),
    ...['listbox', 'dialog'].filter((role) => offset(role, '', true) !== '0px').map((role) => `an invalid trigger that opens a ${role} covers its pink edge`),
  ];
};

test('a menu trigger keeps the gap of the button ring, and a select lays the ring on its edge', () => {
  assert.ok(MENUS.length >= 8, `${MENUS.length} menus found in react/src: the discovery reads less than it did`);
  assert.ok(MENUS.some((m) => m.file === 'showcases/Tasks.tsx' && /ui-btn/.test(m.cls)), 'the task row menu is no longer discovered');
  assert.ok(KIT_ORDER.includes('dropdown.css') && KIT_ORDER.length >= 30, 'src/index.css no longer lists the kit sheets');
  assert.deepEqual(focusOffsets({}), []);
  // The #877 shape: the field rule on every trigger, with no gap for a menu.
  const dropdown = readFileSync(path.join(here, 'dropdown.css'), 'utf8');
  const all = dropdown.replace(/\.ui-dropdown__trigger\[aria-haspopup="menu"\]:focus-visible \{[^}]*\}/, '');
  assert.notEqual(all, dropdown, 'the mutation did not apply');
  assert.ok(focusOffsets({ 'dropdown.css': all }).some((f) => f.includes('showcases/Tasks.tsx')), 'the gate passed a flush ring on the task row menu');
  // The other way: the gap given to every trigger.
  const gap = dropdown.replace('.ui-dropdown__trigger:focus-visible { outline: var(--ring); outline-offset: var(--ring-field-offset); }', '.ui-dropdown__trigger:focus-visible { outline: var(--ring); outline-offset: var(--ring-offset); }');
  assert.notEqual(gap, dropdown, 'the mutation did not apply');
  assert.ok(focusOffsets({ 'dropdown.css': gap }).some((f) => f.includes('listbox')), 'the gate passed a select with the gap');
});

// Words that take the ring, a text link and the words that open a readout, get a corner and
// room at each side, and the margin gives the side room back, so focus moves no word.
// why: #814 (rev_136bd26bc559/d22). Limits: it reads the declarations; that the ring is
// whole inside a clipped phone cell is measured in the PR's captures.
const TOOLTIP = readFileSync(path.join(here, 'tooltip.css'), 'utf8');
const ruleBody = (css, selector) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .find(([, found]) => found.trim() === selector)?.[2];
const sideRoom = (body) => {
  const room = /(?:^|;)\s*padding(?:-inline)?:\s*([^;]+);/.exec(body)?.[1].trim();
  const margin = /margin-inline:\s*([^;]+);/.exec(body)?.[1].trim();
  return Boolean(room) && margin === `calc(-1 * ${room})` ? room : undefined;
};
const roomLentBack = (body) => Boolean(sideRoom(body)) && /border-radius:\s*var\(--radius-xs\)/.test(body);

test('a text link and the words that open a readout take a corner and room that moves no word', () => {
  for (const [css, selector] of [[SHEETS, 'a:not([class]):focus-visible'], [TOOLTIP, '.ui-tip-host > .ui-focusable:focus-visible']]) {
    const body = ruleBody(css, selector);
    assert.ok(body, `${selector} has no rule of its own`);
    assert.ok(roomLentBack(body), `${selector} takes no corner, or room that its margin does not give back`);
  }
  // Rejection: room that is not given back pushes the next word along.
  assert.equal(roomLentBack('padding-inline: var(--space-1); border-radius: var(--radius-xs);'), false);
  assert.equal(roomLentBack('padding-inline: var(--space-1); margin-inline: calc(-1 * var(--space-2)); border-radius: var(--radius-xs);'), false);
  assert.equal(roomLentBack('padding-inline: var(--space-1); margin-inline: calc(-1 * var(--space-1));'), false);
});

// Why: #1150 keeps the button pill with wider room; this reads declarations, and the PR's walk measures that no word moves.
test('a short link button takes room inside its pill ring that moves no word', () => {
  const body = ruleBody(SHEETS, '.ui-btn--link:focus-visible');
  assert.ok(body, '.ui-btn--link:focus-visible has no rule of its own');
  assert.equal(sideRoom(body), 'var(--link-room, var(--space-2))', 'the link button takes no side room, or room that its margin does not give back');
  assert.doesNotMatch(body, /border-radius/, 'the link button leaves the kit pill');
  assert.equal(sideRoom('padding-inline: var(--space-2);'), undefined);
});

// Why: #1150 review; this reads declarations for the four rows that put a link button beside a control, so a new row joins ROWS.
const SCALE = readFileSync(path.join(here, '..', 'tokens', 'tokens.css'), 'utf8');
const px = (value) => {
  const named = /^var\((--[\w-]+)\)$/.exec(value.trim());
  if (named) return px(new RegExp(`${named[1]}:\\s*([^;]+);`).exec(SCALE)[1]);
  const number = /^(-?[\d.]+)(?:px)?$/.exec(value.trim());
  assert.ok(number, `cannot read ${value} as px`);
  return Number(number[1]);
};
const ROWS = [['filter-bar.css', '.ui-filter-bar'], ['layout.css', '.ui-toolbar'], ['card.css', '.ui-card__tools'], ['table.css', '.ui-table td.ui-table__act']];
const rowRules = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
const bandClearance = (sheets, tapZone) => ROWS.map(([file, row]) => {
  const rules = rowRules(sheets[file]);
  const linkRoom = rules.find((r) => r.selector.startsWith(row) && /--link-room:/.test(r.body));
  const fallback = /padding-inline:\s*var\(--link-room,\s*(.+)\);/.exec(ruleBody(sheets['button.css'], '.ui-btn--link:focus-visible'))?.[1];
  const room = px(linkRoom ? /--link-room:\s*([^;]+);/.exec(linkRoom.body)[1] : fallback ?? 'var(--space-2)');
  const gap = /(?:^|;)\s*gap:\s*([^;]+);/.exec(rules.find((r) => r.selector === row)?.body ?? '')?.[1];
  const forced = rowRules(tapZone).some((r) => r.selector.includes(row.split(' ').pop().replace(/^\w+/, '')) && /\.ui-btn \+ \.ui-btn/.test(r.selector) && /margin-inline-start:[^;]*!important/.test(r.body));
  const reach = room + px('var(--ring-gap-width)') + px('var(--ring-width)');
  return { row, room, gap: gap && px(gap), forced, reach };
});

test('a focused link button keeps its band clear of the next control in a row, and moves no word there', () => {
  const sheets = Object.fromEntries(['button.css', ...ROWS.map(([file]) => file)].map((file) => [file, readFileSync(path.join(here, file), 'utf8')]));
  const tapZone = readFileSync(path.join(here, 'tap-zone.css'), 'utf8');
  const rows = bandClearance(sheets, tapZone);
  assert.equal(rows.filter((r) => r.forced || r.gap !== undefined).length, ROWS.length, `a row was not measured: ${JSON.stringify(rows)}`);
  for (const r of rows) {
    if (r.forced) assert.equal(r.room, 0, `${r.row}: a touch screen forces the start margin, so ${r.room}px of room moves the word`);
    else assert.ok(r.reach <= r.gap, `${r.row}: the band reaches ${r.reach}px past the button, over the ${r.gap}px gap`);
  }
  const bare = Object.fromEntries(Object.entries(sheets).map(([file, css]) => [file, css.replace(/--link-room:\s*[^;]+;/g, '')]));
  const failed = bandClearance(bare, tapZone).filter((r) => (r.forced ? r.room !== 0 : r.reach > r.gap)).map((r) => r.row);
  assert.deepEqual(failed, ROWS.map(([, row]) => row), 'the gate passed a row whose band reaches the next control');
});
