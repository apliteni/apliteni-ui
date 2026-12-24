/* Rule: every scroll area shows the kit's scroll bar, a thin, rounded, neutral thumb on a
 * clear track, in both themes (#877). base.css draws it once for every element. A phone
 * table frame, a table card and a card board hide it below 560px.
 *
 * The subjects are every rule of the shipped sheets, src/styles/*.css and react/src/*.css,
 * that sets an `overflow` longhand or shorthand to `auto` or `scroll`. A scroll area added
 * later is a subject the day it lands, and the count below makes it a reviewed one. A scroll
 * area fails when a rule styles its bar outside base.css and ALLOWED. Any other bar style
 * in the shipped sheets fails too, because it can reach a scroll area through a descendant.
 *
 * Its limits: it reads declarations, not paint. A scroll area that only a script makes, such
 * as the DatePicker panel in a modal, or a native textarea, takes the same rule but is not a
 * subject here. The pull request records Chromium's picture in both themes.
 * why: docs/foundations.md#scroll-bars
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';
import { decomment } from '../../stories/lib/css-at-width.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FILES = ['src/styles/*.css', 'react/src/*.css'].flatMap((glob) => globSync(glob, { cwd: root })).sort();
const read = (file) => readFileSync(path.join(root, file), 'utf8');

// The scroll areas the shipped sheets declare. Change it with the inventory in the PR.
const AREAS = 26;
const PHONE = '@media (max-width: 560px)';
// Bar styles outside base.css, each with its reason. A phone hide is allowed only below 560px.
const ALLOWED = {
  '.ui-dropdown__panel::-webkit-scrollbar-track': 'the track stops short of the rounded panel corners',
  '.ui-dropdown__list::-webkit-scrollbar-track': 'the track stops short of the rounded panel corners',
};
const PHONE_HIDES = ['.ui-table-scroll', '.ui-card:has(> .ui-table)', '.ui-card-board'];

/** Every innermost rule of a sheet with the at-rule preludes around it. */
export function rulesOf(css, file) {
  const flat = decomment(css);
  const out = [];
  const stack = [];
  let start = 0;
  for (let i = 0; i < flat.length; i++) {
    if (flat[i] === '{') {
      stack.push(flat.slice(start, i).trim());
      start = i + 1;
    } else if (flat[i] === '}') {
      const prelude = stack.pop();
      const body = flat.slice(start, i);
      if (!prelude.startsWith('@') && !body.includes('{')) {
        out.push({ file, at: [...stack], selectors: splitSelectorList(prelude), body });
      }
      start = i + 1;
    }
  }
  return out;
}

const scrolls = (body) => /(?:^|[;\s])overflow(?:-[xy]|-block|-inline)?\s*:\s*[^;]*\b(?:auto|scroll)\b/.test(body);
const barStyle = (body) => /scrollbar-(?:color|width)\s*:\s*(?!auto\s*(?:;|$))/.test(body);
const isPart = (selector) => selector.includes('::-webkit-scrollbar');

/** The bar styles a set of rules writes outside base.css and the allow-list. */
function foreignBars(rules) {
  const out = [];
  for (const rule of rules) {
    if (rule.file === 'src/styles/base.css') continue;
    for (const selector of rule.selectors) {
      if (!isPart(selector) && !barStyle(rule.body)) continue;
      if (ALLOWED[selector]) continue;
      const host = selector.replace(/::-webkit-scrollbar.*$/, '');
      const hide = isPart(selector) ? /display\s*:\s*none/.test(rule.body) : /scrollbar-width\s*:\s*none/.test(rule.body);
      if (PHONE_HIDES.includes(host) && hide && rule.at.includes(PHONE)) continue;
      out.push({ selector, file: rule.file });
    }
  }
  return out;
}

/** The problems with a set of sheets: a missing kit rule, an uncounted area, or a foreign bar. */
export function check(sheets) {
  const rules = Object.entries(sheets).flatMap(([file, css]) => rulesOf(css, file));
  const problems = [];
  const base = rules.filter((r) => r.file === 'src/styles/base.css');
  const kit = (selector, pattern) => base.some((r) => r.at.length === 0 && r.selectors.includes(selector) && pattern.test(r.body));
  if (!kit('::-webkit-scrollbar', /width\s*:\s*var\(--space-2\)/) || !kit('::-webkit-scrollbar', /height\s*:\s*var\(--space-2\)/)) problems.push('base.css has no 8px kit bar');
  if (!kit('html', /scrollbar-gutter\s*:\s*stable/)) problems.push('base.css reserves no scrollbar room on html');
  const overlays = [
    { selector: '.ui-drawer', file: 'src/styles/drawer.css' },
    { selector: '.ui-confirm', file: 'src/styles/confirm.css' },
    { selector: '.ui-cmdk', file: 'src/styles/command-palette.css' },
    { selector: '.rx-scrim', file: 'react/src/Modal.css' },
  ];
  for (const { selector, file } of overlays) {
    const fixed = rules.filter((r) => r.file === file && r.selectors.includes(selector) && /position\s*:\s*fixed/.test(r.body));
    if (fixed.length === 0 || !fixed.some((r) => /width\s*:\s*100vw/.test(r.body))) {
      problems.push(`${selector} (${file}) does not cover the full window beside a stable scrollbar gutter`);
    }
    if (!fixed.some((r) => /(?:^|;)\s*left\s*:\s*0\b/.test(r.body)
      && !/(?:^|;)\s*right\s*:/.test(r.body)
      && !/(?:^|;)\s*inset\s*:/.test(r.body))) {
      problems.push(`${selector} (${file}) anchors both edges in RTL, leaving the gutter strip open`);
    }
  }
  if (!kit('::-webkit-scrollbar-track', /background\s*:\s*transparent/)) problems.push('base.css has no clear kit track');
  if (!kit('::-webkit-scrollbar-thumb', /background\s*:\s*var\(--muted\)/) || !kit('::-webkit-scrollbar-thumb', /border-radius\s*:\s*var\(--radius-pill\)/)) problems.push('base.css has no neutral pill kit thumb');
  if (!base.some((r) => r.at.includes('@supports not selector(::-webkit-scrollbar)') && /scrollbar-color\s*:\s*var\(--muted\)\s+transparent/.test(r.body))) problems.push('base.css has no thin bar for an engine without the parts');
  const areas = rules.filter((r) => scrolls(r.body)).flatMap((r) => r.selectors.map((selector) => ({ selector, file: r.file })));
  if (areas.length !== AREAS) problems.push(`found ${areas.length} scroll areas, recorded ${AREAS}: ${areas.map((a) => a.selector).join(', ')}`);
  const foreign = foreignBars(rules);
  for (const area of areas) {
    for (const bar of foreign.filter((f) => f.selector.replace(/::-webkit-scrollbar.*$/, '') === area.selector)) {
      problems.push(`${area.selector} (${area.file}) has no kit scroll bar: ${bar.file} restyles it`);
    }
  }
  for (const bar of foreign) problems.push(`${bar.selector} (${bar.file}) styles a scroll bar outside base.css`);
  return problems;
}

const SHEETS = Object.fromEntries(FILES.map((file) => [file, read(file)]));

test('the gate reads the shipped sheets', () => {
  assert.ok(FILES.length >= 50, `only ${FILES.length} sheets found`);
  assert.ok(FILES.includes('src/styles/base.css') && FILES.includes('react/src/Modal.css'));
});

test('every scroll area shows the kit scroll bar', () => {
  assert.deepEqual(check(SHEETS), []);
});

test('the gate rejects a scroll area that restyles its bar', () => {
  const css = `${SHEETS['src/styles/drawer.css']}\n.ui-drawer__body { scrollbar-color: red blue; }`;
  const problems = check({ ...SHEETS, 'src/styles/drawer.css': css });
  assert.ok(problems.some((p) => p.startsWith('.ui-drawer__body (src/styles/drawer.css) has no kit scroll bar')), problems.join('\n'));
});

test('the gate rejects a phone hide above 560px', () => {
  const css = `${SHEETS['src/styles/card.css']}\n.ui-card-board::-webkit-scrollbar { display: none; }`;
  assert.ok(check({ ...SHEETS, 'src/styles/card.css': css }).some((p) => p.startsWith('.ui-card-board (')));
});

test('the gate rejects a bar style that reaches a scroll area from outside', () => {
  const css = `${SHEETS['src/styles/layout.css']}\n.ui-app *::-webkit-scrollbar-thumb { background: red; }`;
  assert.ok(check({ ...SHEETS, 'src/styles/layout.css': css }).some((p) => p.includes('styles a scroll bar outside base.css')));
});

test('the gate rejects a sheet without the kit thumb', () => {
  const css = SHEETS['src/styles/base.css'].replace('background: var(--muted) padding-box;', 'background: var(--accent) padding-box;');
  assert.notEqual(css, SHEETS['src/styles/base.css']);
  assert.ok(check({ ...SHEETS, 'src/styles/base.css': css }).includes('base.css has no neutral pill kit thumb'));
});

test('the gate rejects a page that reserves no scrollbar room', () => {
  const css = SHEETS['src/styles/base.css'].replace('scrollbar-gutter: stable;', '');
  assert.notEqual(css, SHEETS['src/styles/base.css']);
  assert.ok(check({ ...SHEETS, 'src/styles/base.css': css }).includes('base.css reserves no scrollbar room on html'));
});

test('the gate rejects an overlay that stops at the scrollbar gutter', () => {
  const css = SHEETS['src/styles/drawer.css'].replace('width: 100vw;', '');
  assert.notEqual(css, SHEETS['src/styles/drawer.css']);
  assert.ok(check({ ...SHEETS, 'src/styles/drawer.css': css }).includes('.ui-drawer (src/styles/drawer.css) does not cover the full window beside a stable scrollbar gutter'));
});

test('the gate rejects an overlay that anchors both edges in RTL', () => {
  const css = SHEETS['src/styles/drawer.css'].replace('inset-block: 0;\n  left: 0;', 'inset: 0;');
  assert.notEqual(css, SHEETS['src/styles/drawer.css']);
  assert.ok(check({ ...SHEETS, 'src/styles/drawer.css': css }).includes('.ui-drawer (src/styles/drawer.css) anchors both edges in RTL, leaving the gutter strip open'));
});

test('the gate rejects a scroll area it does not count', () => {
  const css = `${SHEETS['src/styles/card.css']}\n.ui-card__body { overflow-y: auto; }`;
  assert.ok(check({ ...SHEETS, 'src/styles/card.css': css }).some((p) => p.startsWith('found 27 scroll areas')));
});

// #1009: a table scroll area hides an idle thumb on a screen that hovers, and only there. The
// thumb comes back under the pointer and with focus inside. It reads the declarations.
const IDLE = /@media \(hover: hover\) \{\s*:is\(\.ui-table-scroll, \.ui-card:has\(> \.ui-table\)\):not\(:hover, :focus-within\)::-webkit-scrollbar-thumb \{ background-color: transparent; \}/;
export const idleProblems = (base) => {
  const problems = [];
  if (!IDLE.test(decomment(base))) problems.push('base.css does not hide the idle thumb of a table scroll area on a screen that hovers');
  // Chromium repaints a bar part only when a state rule matches the area itself.
  if (!/:is\(\.ui-table-scroll, \.ui-card:has\(> \.ui-table\)\):is\(:hover, :focus-within\) \{ --ui-scroll-awake: 1; \}/.test(decomment(base))) problems.push('base.css has no state rule on the table scroll area, so Chromium keeps the thumb hidden under the pointer');
  const hides = decomment(base).match(/[^{}]*::-webkit-scrollbar-thumb \{ background-color: transparent; \}/g) ?? [];
  if (hides.length !== 1) problems.push(`base.css hides a thumb ${hides.length} times, recorded 1`);
  return problems;
};

test('a table scroll area hides its idle thumb only on a screen that hovers', () => {
  assert.deepEqual(idleProblems(SHEETS['src/styles/base.css']), []);
});

test('the idle check rejects a thumb that stays hidden under the pointer', () => {
  const base = SHEETS['src/styles/base.css'].replace(':not(:hover, :focus-within)::-webkit-scrollbar-thumb', ':not(:focus-within)::-webkit-scrollbar-thumb');
  assert.notEqual(base, SHEETS['src/styles/base.css']);
  assert.ok(idleProblems(base).length > 0);
  const touch = SHEETS['src/styles/base.css'].replace('@media (hover: hover) {\n  :is(.ui-table-scroll', '@media (min-width: 0) {\n  :is(.ui-table-scroll');
  assert.ok(idleProblems(touch).length > 0, 'a touch screen must keep its own bar');
  const asleep = SHEETS['src/styles/base.css'].replace('{ --ui-scroll-awake: 1; }', '{ }');
  assert.ok(idleProblems(asleep).length > 0, 'the area needs its own state rule');
});

test('a sideways scroll area that may hide its bar shows a fade at each edge that still scrolls', () => {
  const cue = rulesOf(SHEETS['src/styles/base.css'], 'src/styles/base.css')
    .find((r) => /animation\s*:\s*ui-scroll-cue\b/.test(r.body) && /animation-timeline\s*:\s*scroll\(x self\)/.test(r.body));
  assert.ok(cue, 'base.css has no fade cue that follows the sideways scroll');
  const missing = [...PHONE_HIDES.filter((s) => s !== '.ui-card-board'), '.ui-snippet pre', '.ui-nav--tabs']
    .filter((s) => !cue.selectors.some((sel) => sel.includes(s)));
  assert.deepEqual(missing, [], 'these scroll areas cut a column or a line with no cue');
  assert.ok(/@keyframes ui-scroll-cue\s*\{[^]*?mask-image/.test(SHEETS['src/styles/base.css']), 'the cue keyframes draw no mask');
});
