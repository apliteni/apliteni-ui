/* Rule: every button, dropdown trigger, filter chip and select is a pill, and a wordless
 * button a circle. Every one-line typed field has the field corner and a text area or a
 * message box the larger corner. A card and a floating panel have the round corner. A
 * dropdown panel has the rounded popover corner and keeps the round shape. Where the browser
 * supports it, a card, another panel and a typed field use a squircle corner. Only the
 * controls in KEEPS draw another corner.
 * why: docs/foundations.md#control-corners, #823, #836, #874, rev_32e9894c9f71/d76
 *
 * The subjects are discovered: every `border-radius` the shipped style sheets declare
 * (src/styles/*.css and react/src/*.css) on a selector whose subject, its last compound,
 * carries a listed class. Each must be `var(--radius-pill)` for a control, `var(--radius-lg)`
 * for a one-line field, `var(--radius-2xl)` for a text area, `var(--radius-xl)` for a
 * dropdown panel, or `var(--radius-md)` for a card or another panel. A pseudo-element, such
 * as a scroll bar's thumb, is not the box and is not read. Every `corner-shape: squircle`
 * declaration must sit inside `@supports (corner-shape: squircle)`, every listed card,
 * panel and typed field keeps one, and a dropdown panel has none. A later rule that gives a listed class another corner fails here, whatever its
 * specificity.
 *
 * Limits: the gate reads declarations, not layout. It does not prove that the padding
 * keeps text, a glyph, a unit or the ring off the rounder edge; the PR for #823 measured
 * that in Chromium. A class missing from CONTROLS, FIELDS or SURFACES is not checked, so
 * the gate fails when a listed class is no longer found, and the counts below pin what it
 * read. The squircle check reads the source, not a rendering engine, so it does not prove
 * that a browser draws the squircle or the round fallback.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SHEETS = ['src/styles', 'react/src'].flatMap((dir) => readdirSync(path.join(root, dir))
  .filter((f) => f.endsWith('.css')).map((f) => `${dir}/${f}`));

// The classes a reader presses: a button, a dropdown trigger, a filter chip, a select, the
// back link, and a notice's action and dismiss control. #888
const CONTROLS = ['ui-btn', 'toggle', 'ui-dropdown__trigger', 'ui-filter-bar__chip',
  'ui-select', 'ui-pager__size-select', 'ui-app__search', 'ui-app__menu', 'ui-back',
  'ui-toast__action', 'ui-toast__close'];
// The fields a reader types into. They take the field corner. #836
const FIELDS = ['ui-input', 'ui-textarea', 'ui-dropdown__search-input', 'ui-pager__jump-input'];
// Cards and floating panels: dialogs, dropdown panels, menus, callouts, toasts, success
// surfaces, code blocks and hover readouts. They take the round corner. #874
const SURFACES = ['ui-card', 'ui-auth__card', 'rx-modal', 'ui-cmdk__panel',
  'ui-confirm__panel', 'ui-callout', 'ui-toast', 'ui-sx',
  'ui-snippet', 'ui-tip', 'ui-nav__help-window'];
// The dropdown panels: the rounded popover, with round corners. rev_32e9894c9f71/d76
const POPOVERS = ['ui-dropdown__panel', 'vsw__menu', 'amenu'];
// The controls that keep another corner, each with its reason.
const KEEPS = {
  'ui-app__user-trigger': 'In the side rail it is a rail row and keeps the rail rows’ corner. In the band it is a circle, held below.',
};
const PILL = 'var(--radius-pill)';
const FIELD = 'var(--radius-lg)';
const MESSAGE = 'var(--radius-2xl)';
const SURFACE = 'var(--radius-md)';
const POPOVER = 'var(--radius-xl)';
const cornerOf = (cls) => (cls === 'ui-textarea' ? MESSAGE
  : FIELDS.includes(cls) ? FIELD
    : SURFACES.includes(cls) ? SURFACE
      : POPOVERS.includes(cls) ? POPOVER : PILL);

const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const classesOf = (selector) => {
  const last = selector.trim().split(/\s*[\s>+~]\s*/).pop();
  if (last.includes('::')) return [];
  return [...last.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
};
const listedClass = (classes) => {
  const base = classes.map((c) => c.replace(/--[\w-]+$/, ''));
  return base.find((c) => c in KEEPS)
    ?? base.find((c) => [...CONTROLS, ...FIELDS, ...SURFACES, ...POPOVERS].includes(c));
};

/** Every corner declared on a control, field or surface: { sheet, selector, cls, value }. */
export function corners(sheets) {
  const out = [];
  for (const [sheet, css] of sheets) {
    for (const m of decomment(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const value = /(?:^|;)\s*border-radius\s*:\s*([^;]+)/.exec(m[2])?.[1].trim();
      if (!value) continue;
      for (const selector of splitSelectorList(m[1].trim())) {
        // A modifier such as ui-btn--lg is the control it modifies.
        const cls = listedClass(classesOf(selector));
        if (cls) out.push({ sheet, selector: selector.trim().replace(/\s+/g, ' '), cls, value });
      }
    }
  }
  return out;
}

/** The bodies of every `@supports (corner-shape: squircle)` block, brace-matched so the
 * inner rules' braces do not end the block, and the sheet with those blocks removed. */
const squircleBodies = (css) => {
  const bodies = [];
  const rest = [];
  let pos = 0;
  const open = /@supports\s*\(corner-shape:\s*squircle\)\s*\{/g;
  for (const m of css.matchAll(open)) {
    let depth = 0;
    let end = -1;
    for (let i = m.index + m[0].length - 1; i < css.length; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') { depth--; if (depth === 0) { end = i; break; } }
    }
    if (end < 0) continue;
    rest.push(css.slice(pos, m.index));
    bodies.push(css.slice(m.index + m[0].length, end));
    pos = end + 1;
  }
  rest.push(css.slice(pos));
  return { bodies, rest: rest.join('') };
};

/** Every squircle corner declared: { sheet, selector, cls, guarded }. Guarded means inside
 * `@supports (corner-shape: squircle)`, so a browser without it keeps the round fallback. */
export function squircleCorners(sheets) {
  const out = [];
  for (const [sheet, css] of sheets) {
    const clean = decomment(css);
    const { bodies, rest } = squircleBodies(clean);
    const readOne = (text, guarded) => {
      for (const r of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (!/corner-shape\s*:\s*squircle/.test(r[2])) continue;
        for (const selector of splitSelectorList(r[1].trim())) {
          out.push({ sheet, selector: selector.trim().replace(/\s+/g, ' '),
            cls: listedClass(classesOf(selector)), guarded });
        }
      }
    };
    for (const body of bodies) readOne(body, true);
    readOne(rest, false);
  }
  return out;
}

/** What breaks the rule: a control, field or surface with the wrong corner, a listed class
 * never found, and a squircle that is unguarded or missing from a card, panel or field. */
export function faults(allCorners, squircles) {
  const out = allCorners.filter((c) => !(c.cls in KEEPS) && c.value !== cornerOf(c.cls))
    .map((c) => `${c.sheet}: ${c.selector} has corner ${c.value}, not ${cornerOf(c.cls)}`);
  for (const cls of [...CONTROLS, ...FIELDS, ...SURFACES, ...POPOVERS]) {
    if (!allCorners.some((c) => c.cls === cls && c.value === cornerOf(cls))) out.push(`.${cls}: no ${cornerOf(cls)} corner found, so it was not measured`);
  }
  // A wordless button in the band: the account trigger is a circle there. #834
  const band = allCorners.find((c) => c.selector === '.ui-app__bar .ui-app__user-trigger');
  if (band?.value !== PILL) out.push(`.ui-app__bar .ui-app__user-trigger: corner ${band?.value}, not ${PILL}`);
  for (const s of squircles) {
    if (!s.guarded) out.push(`${s.sheet}: ${s.selector} has corner-shape: squircle outside @supports`);
  }
  for (const cls of [...SURFACES, ...FIELDS]) {
    if (!squircles.some((s) => s.cls === cls)) out.push(`.${cls}: no squircle corner found, so it was not measured`);
  }
  for (const s of squircles.filter((q) => POPOVERS.includes(q.cls))) {
    out.push(`${s.sheet}: ${s.selector} has corner-shape: squircle, and a dropdown panel keeps round corners`);
  }
  return out;
}

const read = (sheet) => readFileSync(path.join(root, sheet), 'utf8');
const sheets = (mutation) => SHEETS.map((sheet) => {
  const css = read(sheet);
  if (!mutation || mutation[1] !== sheet) return [sheet, css];
  const broken = css.replace(mutation[2], mutation[3]);
  assert.notEqual(broken, css, `${mutation[0]}: the mutation did not apply, so it proves nothing`);
  return [sheet, broken];
});

test('every control is a pill, every field and surface has its corner, and every squircle is guarded', (t) => {
  const allCorners = corners(sheets());
  const squircles = squircleCorners(sheets());
  for (const c of allCorners) t.diagnostic(`${c.sheet}: ${c.selector} ${c.value}`);
  for (const s of squircles) t.diagnostic(`${s.sheet}: ${s.selector} ${s.guarded ? 'guarded' : 'UNGUARDED'}`);
  assert.deepEqual(faults(allCorners, squircles), []);
  // What the tree holds today. A lower count means a class lost its declaration.
  // 18 since #847: a band action's Button and dropdown trigger take the band's 40px pill on a phone.
  // 19 since #885 and #888: a filter chip has no remove mark (one less), and a notice's action
  // and its dismiss control (two more).
  // 18 since #1009: the feedback button left the kit.
  assert.equal(allCorners.filter((c) => c.value === PILL).length, 18, 'pill corners read');
  assert.equal(allCorners.filter((c) => c.value === FIELD).length, 4, 'one-line field corners read');
  assert.equal(allCorners.filter((c) => c.value === MESSAGE).length, 1, 'message box corners read');
  // 12, 3 and 21 since rev_32e9894c9f71/d76: the three dropdown panels left the card corner,
  // and they, the two pinned blocks and the account head left the squircle.
  // 11 since #1009: the feedback composer left the kit. 10: the success panel left it too.
  assert.equal(allCorners.filter((c) => c.value === SURFACE).length, 11, 'card and panel corners read');
  assert.equal(allCorners.filter((c) => c.value === POPOVER).length, 3, 'dropdown panel corners read');
  // 17 since #1009: the feedback composer's four squircles left the kit. 16: the success panel's left too.
  assert.equal(squircles.filter((s) => s.guarded).length, 17, 'guarded squircle corners read');
  assert.equal(squircles.filter((s) => !s.guarded).length, 0, 'no unguarded squircle corner');
  assert.ok(SHEETS.length >= 45, `${SHEETS.length} style sheets read`);
});

// Each mutation puts back a corner the kit drew before #874, or drops a squircle. The gate
// must reject each.
const MUTATIONS = [
  ['the button back on --radius-sm', 'src/styles/button.css', /(line-height: var\(--btn-line\);\n  border-radius: )var\(--radius-pill\)/, '$1var(--radius-sm)'],
  ['the large button on --radius-md', 'src/styles/button.css', /(--btn-line: var\(--line-body\); min-height: var\(--control-height-form\);) \}/, '$1 border-radius: var(--radius-md); }'],
  ['the field trigger on the old input corner', 'src/styles/dropdown.css', /(\.ui-field > \.ui-dropdown > \.ui-dropdown__trigger \{\n)/, '$1  border-radius: var(--radius-md);\n'],
  ['the filter chip back on --radius-sm', 'src/styles/filter-bar.css', /(var\(--control-edge\); border-radius: )var\(--radius-pill\)/, '$1var(--radius-sm)'],
  ['the text input back on the pill', 'src/styles/input.css', /(\.ui-input \{ border-radius: )var\(--radius-lg\)/, '$1var(--radius-pill)'],
  ['the message box back on the one-line corner', 'src/styles/input.css', /(\.ui-textarea \{ border-radius: )var\(--radius-2xl\)/, '$1var(--radius-lg)'],
  ['the dropdown search field back on the pill', 'src/styles/dropdown.css', /(border-radius: )var\(--radius-lg\)(; \/\* The one-line field corner)/, '$1var(--radius-pill)$2'],
  ['the select on the field corner', 'src/styles/input.css', /(\.ui-select \{\n  border-radius: )var\(--radius-pill\)/, '$1var(--radius-md)'],
  ['the account button in the band on --radius-sm', 'src/styles/layout.css', /(justify-content: center;\n  border-radius: )var\(--radius-pill\)/, '$1var(--radius-sm)'],
  ['the notice action back on --radius-xs', 'src/styles/callout.css', /(padding: 4px 9px; border-radius: )var\(--radius-pill\)/, '$1var(--radius-xs)'],
  ['the notice dismiss focus back on --radius-xs', 'src/styles/callout.css', /(\.ui-toast__close:focus-visible \{[^}]*border-radius: )var\(--radius-pill\)/, '$1var(--radius-xs)'],
  ['the back link on --radius-sm', 'src/styles/back.css', /(\n  border-radius: )var\(--radius-pill\)/, '$1var(--radius-sm)'],
  ['the card back on the field corner', 'src/styles/card.css', /(\.ui-card \{\n[\s\S]*?  border-radius: )var\(--radius-md\)/, '$1var(--radius-lg)'],
  ['the dropdown panel back on the card corner', 'src/styles/dropdown.css', /(\.ui-dropdown__panel \{\n[\s\S]*?  border-radius: )var\(--radius-xl\)/, '$1var(--radius-md)'],
  ['the account menu back on the card corner', 'src/styles/topbar.css', /(\.amenu \{\n[\s\S]*?  border-radius: )var\(--radius-xl\)/, '$1var(--radius-md)'],
  ['the dropdown panel back on the squircle', 'src/styles/dropdown.css', /(@supports \(corner-shape: squircle\) \{\n)(  \.ui-dropdown__search-input)/, '$1  .ui-dropdown__panel,\n$2'],
  ['the card squircle dropped', 'src/styles/card.css', /\n@supports \(corner-shape: squircle\) \{\n  \.ui-card, \.ui-card__viewer > \.ui-table-scroll \{ corner-shape: squircle; \}\n\}/, ''],
];
for (const mutation of MUTATIONS) {
  test(`the gate rejects ${mutation[0]}`, () => {
    assert.notDeepEqual(faults(corners(sheets(mutation)), squircleCorners(sheets(mutation))), []);
  });
}

/**
 * Rule: a small field takes the round corner shape where the squircle is supported. Its 16px
 * corner on a 32px field then draws the round end of the pills in its row; the squircle drew
 * a squarer field beside the chip. #1079
 * WHAT THIS DOES NOT REACH: paint. It reads the source, not what an engine draws.
 */
const smallRound = (css) => squircleBodies(decomment(css)).bodies
  .some((body) => /(^|[\s}])\.ui-input--sm\s*\{[^}]*corner-shape:\s*round/.test(body));
test('a small field keeps the round corner shape beside the pills of its row', () => {
  const css = read('src/styles/input.css');
  assert.ok(smallRound(css), 'the small field takes the squircle');
  const mutant = css.replace(/\n  \.ui-input--sm \{ corner-shape: round; \}/, '');
  assert.notEqual(mutant, css, 'the mutation found no round shape to remove');
  assert.ok(!smallRound(mutant), 'the check passes a small field with the squircle');
});
