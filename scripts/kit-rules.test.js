// The source half of the kit rule gate: the rule table, the changed-story
// mapping, the report lines, and the two probes exercised against a JSDOM
// window. The browser half of the probes is scripts/kit-rules.mjs; a planted
// rule break is its test drive on the PR. why: docs/contributing.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { installDomGlobals } from '../stories/lib/contrast.js';
import {
  SIZES, RULES, repoPath, changedStoryIds, findingLine, fieldTextProbe, targetSizeProbe,
} from './lib/kit-rules.js';

/* One JSDOM window per probe call, with the browser globals the probes read and
 * a fake box the target-size probe can measure. JSDOM lays out no boxes, so the
 * box is read from data attributes; a zero attribute is the "drawn at 0x0" state
 * a visually hidden control reaches. */
const withDom = (html, fn) => {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { pretendToBeVisual: true });
  const win = dom.window;
  win.Element.prototype.getBoundingClientRect = function () {
    const w = this.hasAttribute('data-w') ? parseFloat(this.getAttribute('data-w')) : 20;
    const h = this.hasAttribute('data-h') ? parseFloat(this.getAttribute('data-h')) : 20;
    return { x: 0, y: 0, top: 0, left: 0, right: w, bottom: h, width: w, height: h, toJSON: () => ({}) };
  };
  installDomGlobals(win);
  return fn();
};

test('the three sizes are the phone, tablet and laptop the design review reads', () => {
  assert.deepEqual(SIZES, [
    { name: 'phone', width: 390, height: 844 },
    { name: 'tablet', width: 820, height: 1180 },
    { name: 'laptop', width: 1280, height: 800 },
  ]);
});

test('each rule carries the floor the guideline states', () => {
  assert.deepEqual(RULES.map((r) => r.bound), [16, 24],
    "a field's text floor is 16, a target's floor is 24");
  assert.deepEqual(RULES.map((r) => r.id), ['touch-field-size', 'target-size']);
  for (const rule of RULES) {
    assert.equal(typeof rule.probe, 'function');
    assert.match(rule.source, /^guidelines\/accessibility-floor\.md#/);
  }
});

test('an index importPath is folded back to the repository-relative file git names', () => {
  assert.equal(repoPath('./react/src/Button.stories.tsx'), 'react/src/Button.stories.tsx');
  assert.equal(repoPath('../react/src/Button.stories.tsx'), 'react/src/Button.stories.tsx');
  assert.equal(repoPath('../stories/apps/dashboard.stories.tsx'), 'stories/apps/dashboard.stories.tsx');
});

test('only stories whose own file changed are measured', () => {
  const entries = [
    { id: 'a--b', title: 'A', name: 'B', importPath: './react/src/Button.stories.tsx' },
    { id: 'c--d', title: 'C', name: 'D', importPath: '../stories/apps/dashboard.stories.tsx' },
    { id: 'e--f', title: 'E', name: 'F', importPath: './react/src/Other.stories.tsx' },
  ];
  const changed = ['react/src/Button.stories.tsx', 'src/styles/button.css'];
  assert.deepEqual(changedStoryIds(entries, changed).map((e) => e.id), ['a--b'],
    'a stylesheet change matches no story, a changed story file matches its own');
});

test('a finding line names the rule, story, size and measured value', () => {
  const base = { rule: RULES[0], story: { title: 'Button', name: 'Primary' }, width: 390, height: 844 };
  const line = findingLine({ ...base, target: 'input.ui-input "Search"', value: 14 });
  assert.match(line, /Touch field text \(touch-field-size\)/);
  assert.match(line, /Button > Primary/);
  assert.match(line, /390x844/);
  assert.match(line, /is 14px, floor 16px/);

  const box = findingLine({ ...base, rule: RULES[1], target: 'button.ui-btn "Save"', value: [22, 40] });
  assert.match(box, /Minimum target size \(target-size\)/);
  assert.match(box, /is 22x40px, floor 24px/);
});

test('the field probe measures typeable fields and skips the rest', () => {
  const measured = withDom(`
    <input style="font-size:14px" aria-label="Search">
    <input style="font-size:16px">
    <select style="font-size:12px"></select>
    <input type="checkbox" style="font-size:10px">
    <input type="hidden" style="font-size:10px">
    <input disabled style="font-size:10px">
    <div inert><input style="font-size:10px"></div>
    <div style="display:none"><input data-w="0" data-h="0" style="font-size:10px"></div>
  `, () => fieldTextProbe(16));

  assert.deepEqual(measured.map((m) => m.value), [14, 16, 12],
    'a checkbox, a hidden and a disabled or hidden field are not fields a reader types into');
  assert.deepEqual(measured.map((m) => m.pass), [false, true, false],
    'below the floor fails, at it passes');
  assert.match(measured[0].target, /Search/);
});

test('the target probe holds a definite control to the floor and spares an inline link', () => {
  const measured = withDom(`
    <button data-w="20" data-h="20" style="display:inline-block">B</button>
    <button data-w="48" data-h="32" style="display:inline-block">Wide</button>
    <a href="#" style="display:inline">sentence link</a>
    <a href="#" style="display:inline;min-height:24px">sized link</a>
    <input data-w="0" data-h="0" type="checkbox">
  `, () => targetSizeProbe(24));

  const targets = measured.map((m) => m.target);
  assert.ok(targets.some((t) => t.includes('button') && t.includes('"B"')),
    'the 20x20 button is measured');
  assert.ok(targets.some((t) => t.includes('"Wide"')),
    'the 48x32 button is measured');
  assert.ok(targets.some((t) => t.includes('sized link')),
    'an inline target with a declared size is held to the floor');
  assert.ok(!targets.some((t) => t.includes('sentence link')),
    'an inline link sized by its sentence is the exception');
  assert.ok(!targets.some((t) => t.includes('checkbox')),
    'a target drawn at 0x0 has nothing a pointer lands on and is skipped');

  const small = measured.find((m) => m.target.includes('"B"'));
  assert.deepEqual(small.value, [20, 20]);
  assert.equal(small.pass, false);
  const wide = measured.find((m) => m.target.includes('"Wide"'));
  assert.equal(wide.pass, true);
});
