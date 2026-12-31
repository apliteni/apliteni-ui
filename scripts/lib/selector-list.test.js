/* Rule: a CSS selector list is split on its top-level commas and nowhere else.
 *
 * Discover subjects from source and check the coverage count.
 *
 * Two sweeps. The first takes every rule the kit's stylesheets declare whose
 * prelude carries a comma inside parentheses and requires the shared splitter
 * to hand each one back whole; a naive split has to fail the same sweep, so the
 * subjects are known to exercise the bug. The second takes every comma split in
 * the five swept paths below and requires each one to be either the shared
 * splitter or a listed value split — a selector split written by hand is the
 * defect of #521 arriving again, and no gate reads it.
 */

/* State what this test cannot measure.
 *
 * WHAT THIS GATE DOES NOT REACH:
 *   - A selector list that never reaches `splitSelectorList` at all. A gate
 *     matching a whole rule head as one string, or slicing it with a regex, is
 *     invisible to both sweeps.
 *   - Whether the split parts are then USED correctly. A gate that takes the
 *     right selector and compares it against the wrong list reads as green.
 *   - A comma split spelled any other way: through a variable (`const c = ','`),
 *     built at run time, written as a regex (`.split(/,/)`, `.split(/[\s,]+/)`)
 *     or with the space inside the string (`.split(', ')`). The sweep matches the
 *     one literal spelling `.split(',')`. One regex split exists today —
 *     stories/glyph-stroke.test.js splitting an SVG `viewBox` — and it reads a
 *     value, not a selector list. No selector list is split any of these ways.
 *   - A file outside the five swept paths — `react/test/`, `.storybook/`,
 *     `.storybook/`. None of them holds a comma split of any spelling
 *     today, so nothing is hiding there; they are simply not swept.
 *   - The CSS subjects come from the stylesheets this repository tracks, so a
 *     parenthesised comma a consumer writes in its own sheet is covered by the
 *     splitter but is not in the subject list.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { splitSelectorList } from './selector-list.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const RULE = /([^{}]+)\{([^{}]*)\}/g;
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

/* ---- the splitter itself ------------------------------------------------- */

test('a comma inside a functional pseudo-class stays with its selector', () => {
  const cases = [
    [':where(.a, .b) :focus-visible', [':where(.a, .b) :focus-visible']],
    [':is(a,b), c', [':is(a,b)', 'c']],
    ['.a:not(.b, .c) .d, .e', ['.a:not(.b, .c) .d', '.e']],
    ['.a:has(:is(b, c)), .d', ['.a:has(:is(b, c))', '.d']],
    ['[data-x="a,b"], .y', ['[data-x="a,b"]', '.y']],
    ["[data-x='a,b']", ["[data-x='a,b']"]],
    ['.a\\,b, .c', ['.a\\,b', '.c']],
    ['li:nth-child(2n + 1), li:nth-child(3)', ['li:nth-child(2n + 1)', 'li:nth-child(3)']],
    ['  .a ,  .b  ', ['.a', '.b']],
    ['.a,, .b', ['.a', '.b']],
    ['.only', ['.only']],
  ];
  for (const [input, want] of cases) {
    assert.deepEqual(splitSelectorList(input), want, `split of ${input}`);
  }
});

test('a selector list with no parentheses splits exactly as a plain comma split did', () => {
  // The replacement is not allowed to move the parts of the lists the kit is
  // already full of; only the parenthesised ones may change.
  const plain = ['.a, .b', '.ui-card', 'thead th, tbody td, tfoot td', '.a > .b, .c ~ .d'];
  for (const one of plain) {
    assert.deepEqual(splitSelectorList(one), one.split(',').map((s) => s.trim()).filter(Boolean), one);
  }
});

/* ---- sweep one: the kit's own parenthesised selectors -------------------- */

/** Every file git tracks in the five swept paths: the four trees `npm test`
 *  walks, plus react/src, whose gates run under vitest. */
const tracked = execFileSync('git', ['ls-files', '-z', 'src', 'stories', 'site', 'scripts', 'react/src'], { cwd: root, encoding: 'utf8' })
  .split('\0').filter(Boolean);

/** Every rule prelude the tracked stylesheets declare, with its sheet.
 *  Tracked, not walked: a site or Storybook build drops a bundled copy of the
 *  kit inside these trees, and counting it would count every rule twice. */
const SHEETS = tracked.filter((file) => file.endsWith('.css'));
const PRELUDES = SHEETS
  .flatMap((file) => [...decomment(readFileSync(path.join(root, file), 'utf8')).matchAll(RULE)]
    .map(([, selector]) => ({ file, selector: selector.trim() }))
    .filter(({ selector }) => !selector.startsWith('@')));

/** A prelude a plain comma split cannot handle: a comma inside parentheses. */
const PARENTHESISED = PRELUDES.filter(({ selector }) => /\([^()]*,[^()]*\)/.test(selector));

/**
 * Two things have to hold of a split. Every part must carry its own brackets —
 * a fragment ending inside `:where(` is not a selector and matches nothing —
 * and the parts must put the prelude back, so a splitter cannot pass by
 * dropping the halves it could not place.
 */
function offences(selector, split) {
  const parts = split(selector);
  const out = [];
  const bare = (s) => s.replace(/\s+/g, '');
  for (const part of parts) {
    const depth = [...part].reduce((d, c) => d + (c === '(' || c === '[' ? 1 : (c === ')' || c === ']' ? -1 : 0)), 0);
    if (depth !== 0) out.push(`${part} — a part ends mid-parenthesis`);
  }
  if (bare(parts.join(',')) !== bare(selector)) out.push(`${selector} — the parts do not put it back`);
  return out;
}

test('every parenthesised selector the kit writes survives the shared splitter', () => {
  // A floor rather than an exact count: every CSS edit in the repository would
  // move an exact one, and the subject set this gate measures is the next line.
  assert.ok(PRELUDES.length > 500, `only ${PRELUDES.length} rules discovered — the sweep lost its sheets`);
  assert.equal(
    PARENTHESISED.length, 166,
    'the kit\'s parenthesised selector lists changed; #1276 adds one: one dropdown rule for the height of a panel with a search or a pinned row whose list has its own cap; #1272 adds eleven: nine layout rules for the pair of a search field and one control on a phone toolbar, and two drawer rules, the height of the largest top or bottom drawer and the groups that stay beside a table whose head sticks in the body; #1208 adds four: the accent fill and mark of a checked or partial row box, and the accent tint of a checked row at rest and under the pointer; the current set is twelve base rules, six of them rich-text headings, lists and table cells (#1149), one for a heading that takes the focus (#903), three for a link in running text and its hover and press (#869, #1062), one for the thin scroll bar where an engine has no bar parts (#877) and three for the idle thumb of a table scroll area and its state rule (#1009), one field-zoom rule, '
    + 'seven layout rail rules, one of them the dot of a current row or group (#877), one layout filter-bar gap rule, the same in both themes (#849), two layout rules for a wordless button on a toolbar (#831), one layout rule for a toolbar before an open band (#849), one layout rule for a toolbar separator after a full-width field on a phone (#987), five nav rules, one of them the dot of a current row or group (#877) (the dot that a shown status sign replaces nests its list, so this count leaves it out, #965), seventy-four table rules, one the cells of the current row (#1177), two of them the rounded ends of a row band in a card, two the square inner corners of adjacent selected rows (#1140), five the round ends, clear ground, rules and ring clip of a hovered row band in a flat card (#1104), four the header rule on the card text edge, one a labelled end action in a card and one the phone reach of a table card (#1009), five of them a table in a drawer group (#811), two the title cell that a row header takes too (#866), two the gap after a pinned divider (#832), three a pinned selection on the text edge and the gap after it (#911), four tap-zone rules, one of them a wordless button or switch on a toolbar (#938), two checkbox mark rules, two drawer control-row rules, one of them the touch height of a row with a copy glyph (#979), one danger hold-fill rule, one button rule for the one control size in a form (#987), one code block ink rule, one dropdown description-row rule, one dropdown rule for the glyph of the chosen or search cursor row (#877), one dropdown rule for a ghost trigger that starts its row on a phone (#987), one forced-colours rule for the chosen dropdown row\'s label and check (#888), one dropdown rule for the chosen row\'s status word and description (#1061), one dropdown field-trigger rule for the default size in a field (#1103), two input rules that hold the default field at the md step and two that promote it to the form size inside a modal, drawer, card or auth card (#1103), one segmented rule, the hover of an unchosen tile (#979), five rules in the design-variable sheet, two of them the drawer group’s chip hand-off (#811), three AppShell rules for the phone menu’s columns (#869), eleven card rules for the light row line, the title step, the row with a control, the flat group title, the flat group gap, the header line, the step under a flat title for every body kind, a first open row under a flat title, the open row\'s text and its band under the pointer in both themes and in light (#987), one button rule for the pressed fill of every button but the primary, link, danger and hold forms (#1063), one table rule for the forced-colours border of a hovered row (#1065), and one for the right border of a focused card frame (#1065), one account-menu rule for the glyph and label of the current page\'s row (#810), one row card rule for the title and the disc of a row that is not available (#979), and one range slider rule for the label, the value and the hint of a slider that is off (#979). The callout rule for a link on the success wash went in #1079, when a hovered link kept its ink, and one notification-panel rule for a row that returns its fill while a person link or a button is under the pointer came in #1103 and went with the panel in #1235. Five of the seventy-three table rules left this count in #792: a table frame in a busy region in a flat card nests their comma one level deeper, where this flat match does not read it'
  );
  const bad = PARENTHESISED.flatMap(({ file, selector }) => offences(selector, splitSelectorList).map((o) => `${file}  ${o}`));
  assert.deepEqual(bad, [], `the shared splitter tore a selector apart:\n  ${bad.join('\n  ')}`);
});

test('a plain comma split fails that same sweep, so the subjects exercise the bug', () => {
  const naive = (selector) => selector.split(',').map((s) => s.trim()).filter(Boolean);
  const torn = PARENTHESISED.filter(({ selector }) => offences(selector, naive).length > 0);
  assert.equal(
    torn.length, PARENTHESISED.length,
    'a plain comma split now handles a subject, so this sweep no longer proves anything',
  );
});

/* ---- sweep two: no gate splits a selector by hand ----------------------- */

const SPLIT = /([A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*|\]|\))\s*\??\.split\(\s*(['"]),\2\s*\)/g;
const SOURCE = /\.(js|mjs|cjs|ts|tsx)$/;

/**
 * Comma splits that are not selector lists. An entry is a claim about what the
 * receiver holds; the gate requires every one of them to still be there, so a
 * stale entry fails rather than widening the allowance silently.
 */
const VALUE_SPLITS = [
  ['react/src/query.ts', ')', 'the values of one search key, such as state:open,done'],
  ['react/src/fileChecks.ts', ')', 'the file types of an accept attribute, such as .pdf,image/*'],
  ['scripts/evidence/guideline.mjs', 'widths', 'a command-line width list'],
  ['scripts/font-loading.test.js', 'stack', 'a font-family stack'],
  ['src/motion.js', ')', 'a transition duration list'],
  ['src/styles/typeface-roles.test.js', ']', 'a font-family stack'],
  ['stories/lib/css-at-width.js', ')', 'a media-query condition list'],
  ['stories/motion-missing-element.test.js', 'params', 'an animation timing parameter list'],
  ['stories/motion-tokens.test.js', 'd.value', 'a transition value'],
  ['src/styles/button-press.test.js', 'style.transitionProperty', 'a transition property list'],
  ['src/styles/button-press.test.js', 'style.transitionDuration', 'a transition duration list'],
];

/** Every literal comma split in the trees `npm test` walks, as file + receiver. */
function commaSplits(files, readFile) {
  const out = [];
  for (const file of files) {
    if (!SOURCE.test(file)) continue;
    if (file === 'scripts/lib/selector-list.js' || file === 'scripts/lib/selector-list.test.js') continue;
    const src = readFile(file);
    for (const line of src.split('\n')) {
      SPLIT.lastIndex = 0;
      let m;
      while ((m = SPLIT.exec(line)) !== null) out.push({ file, receiver: m[1] });
    }
  }
  return out;
}

const found = commaSplits(tracked, (file) => readFileSync(path.join(root, file), 'utf8'));

test('no gate splits a selector list by hand', () => {
  assert.ok(found.length > 0, 'the source sweep found no comma split at all — it is measuring nothing');
  const listed = new Set(VALUE_SPLITS.map(([file, receiver]) => `${file}\t${receiver}`));
  const unlisted = [...new Set(found
    .filter(({ file, receiver }) => !listed.has(`${file}\t${receiver}`))
    .map(({ file, receiver }) => `${file}  ${receiver}.split(',')`))];
  assert.deepEqual(
    unlisted, [],
    'a comma split that is not the shared splitter and not a listed value split. If it reads a '
    + 'CSS selector list, use splitSelectorList from scripts/lib/selector-list.js (#521); if it '
    + 'reads a value, add it to VALUE_SPLITS with what it splits:\n  ' + unlisted.join('\n  '),
  );
  const seen = new Set(found.map(({ file, receiver }) => `${file}\t${receiver}`));
  const stale = VALUE_SPLITS.filter(([file, receiver]) => !seen.has(`${file}\t${receiver}`))
    .map(([file, receiver]) => `${file}  ${receiver}`);
  assert.deepEqual(stale, [], `VALUE_SPLITS names a split that is gone:\n  ${stale.join('\n  ')}`);
});

test('the source sweep reports a selector split put back', () => {
  const fixture = { 'stories/made-up.test.js': "const a = rule.selector.split(',').map((s) => s.trim());" };
  const reported = commaSplits(Object.keys(fixture), (file) => fixture[file]);
  assert.deepEqual(reported, [{ file: 'stories/made-up.test.js', receiver: 'rule.selector' }]);
});

test('the shared splitter is read by every gate that was reading a selector list', () => {
  const self = ['scripts/lib/selector-list.js', 'scripts/lib/selector-list.test.js'];
  const callers = tracked.filter((file) => SOURCE.test(file) && !self.includes(file)
    && /splitSelectorList\s*\(/.test(readFileSync(path.join(root, file), 'utf8')));
  assert.equal(
    callers.length, 53,
    'the set of gates reading a selector list changed; the scroll-ring and story CSS gates share this splitter '
    + 'with the React date-picker, chart-target, tap-zone, table-edge, card-fit, table, guideline page, dropdown panel, dropdown row, field focus, tooltip, document sheet, split toolbar, code block shade, field trigger, ghost row edge, switch off edge, control shape, back link, hover census, menu trigger press, ring carrier, scroll bar, press and other style gates; the filter selected mark gate stopped reading tokens.css in #1079, when the chosen row lost its fill',
  );
});
