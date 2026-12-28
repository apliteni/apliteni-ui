// The source half of the kit rule gate: the rule table, the changed-story
// mapping, the report lines, and the probes exercised against a JSDOM window.
// The browser half of the probes is scripts/kit-rules.mjs; a planted rule break
// is its test drive on the PR. why: docs/contributing.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { installDomGlobals } from '../stories/lib/contrast.js';
import {
  SIZES, RULES, repoPath, changedStoryIds, findingLine, fieldTextProbe, targetSizeProbe,
  ringContrastProbe, disabledContrastProbe, renderFailure, storyRendered,
} from './lib/kit-rules.js';
import { TAP_EXEMPT } from '../stories/guidelines/_accessibility-floor.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

/* One JSDOM window per probe call, with the browser globals the probes read and
 * a fake box the probes can measure. JSDOM lays out no boxes, so the box is
 * read from data attributes; a zero attribute is the "drawn at 0x0" state a
 * visually hidden control reaches. */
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
  assert.deepEqual(RULES.map((r) => r.bound), [24, 44, 16, 3, 3],
    'the five numbered floors: a target 24, a tap 44, a field 16, a ring 3, a disabled label 3');
  assert.deepEqual(RULES.map((r) => r.id),
    ['target-size', 'tap-zone', 'touch-field-size', 'ring-contrast', 'disabled-legibility']);
  assert.deepEqual(RULES.map((r) => r.unit), ['px', 'px', 'px', ':1', ':1']);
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
  const story = { title: 'Button', name: 'Primary' };
  const target = findingLine({ rule: RULES[0], story, width: 390, height: 844, target: 'button.ui-btn "Save"', value: [22, 40] });
  assert.match(target, /Minimum target size \(target-size\)/);
  assert.match(target, /Button > Primary/);
  assert.match(target, /390x844/);
  assert.match(target, /is 22x40px, floor 24px/);

  const field = findingLine({ rule: RULES[2], story, width: 390, height: 844, target: 'input.ui-input "Search"', value: 14 });
  assert.match(field, /Touch field text \(touch-field-size\)/);
  assert.match(field, /is 14px, floor 16px/);

  const ring = findingLine({ rule: RULES[3], story, width: 390, height: 844, target: 'button.ui-btn "Save"', value: 2.4 });
  assert.match(ring, /Focus ring contrast \(ring-contrast\)/);
  assert.match(ring, /is 2.4:1, floor 3:1/);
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
  `, () => fieldTextProbe({ bound: 16 }));

  assert.deepEqual(measured.map((m) => m.value), [14, 16, 12],
    'a checkbox, a hidden and a disabled or hidden field are not fields a reader types into');
  assert.deepEqual(measured.map((m) => m.pass), [false, true, false],
    'below the floor fails, at it passes');
  assert.match(measured[0].target, /Search/);
});

test('the field probe reads the effective size a transform leaves', () => {
  const measured = withDom(`
    <div style="transform: scale(0.5)"><input style="font-size:16px" aria-label="Shrunk"></div>
    <input style="font-size:16px" aria-label="Full">
  `, () => fieldTextProbe({ bound: 16 }));
  const shrunk = measured.find((m) => m.target.includes('Shrunk'));
  assert.equal(shrunk.value, 8, 'a 16px field inside scale(0.5) renders 8px');
  assert.equal(shrunk.pass, false, 'a scaled-down field fails the 16px floor');
  const full = measured.find((m) => m.target.includes('Full'));
  assert.equal(full.value, 16);
  assert.equal(full.pass, true);
});

test('the target probe holds a definite control to the floor and spares an inline link', () => {
  const measured = withDom(`
    <button data-w="20" data-h="20" style="display:inline-block">B</button>
    <button data-w="48" data-h="32" style="display:inline-block">Wide</button>
    <a href="#" style="display:inline">sentence link</a>
    <a href="#" style="display:inline;min-height:24px">sized link</a>
    <input data-w="0" data-h="0" type="checkbox">
  `, () => targetSizeProbe({ bound: 24 }));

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

test('the tap rule carries the exempt rows the guideline names', () => {
  assert.deepEqual(RULES.find((r) => r.id === 'tap-zone').exempt, TAP_EXEMPT.map((e) => e.selector));
});

test('the tap probe holds a control to 44 and spares an exempt row', () => {
  const measured = withDom(`
    <button data-w="32" data-h="32" style="display:inline-block">Small</button>
    <button data-w="48" data-h="48" style="display:inline-block">Big</button>
    <div class="ui-dropdown__item"><button data-w="24" data-h="24" style="display:inline-block">Row</button></div>
  `, () => targetSizeProbe({ bound: 44, exempt: ['.ui-dropdown__item'] }));
  assert.equal(measured.find((m) => m.target.includes('"Small"')).pass, false, 'a 32px control has no 44px tap layer in JSDOM');
  assert.equal(measured.find((m) => m.target.includes('"Big"')).pass, true);
  assert.ok(!measured.some((m) => m.target.includes('"Row"')), 'a row that shares an edge is exempt');
});

test('the ring probe reads the ring colour against its ground', () => {
  const measured = withDom(`
    <div style="background-color: rgb(255, 255, 255)">
      <button style="--ring-color: #b4b4b4" aria-label="Dull">Dull</button>
      <button style="--ring-color: #1a1a1a" aria-label="Clear">Clear</button>
    </div>
  `, () => ringContrastProbe({ bound: 3 }));
  assert.equal(measured.find((m) => m.target.includes('Dull')).pass, false, '#b4b4b4 on white is under 3:1');
  assert.equal(measured.find((m) => m.target.includes('Clear')).pass, true, '#1a1a1a on white clears 3:1');
});

test('the disabled probe reads a disabled label against its ground', () => {
  const measured = withDom(`
    <div style="background-color: rgb(255, 255, 255)">
      <button disabled style="color: rgb(180, 180, 180); background-color: rgb(250, 250, 250)">Dim</button>
      <button disabled style="color: rgb(30, 30, 30); background-color: rgb(250, 250, 250)">Readable</button>
    </div>
  `, () => disabledContrastProbe({ bound: 3 }));
  assert.equal(measured.find((m) => m.target.includes('Dim')).pass, false, 'grey text on a near-white fill is under 3:1');
  assert.equal(measured.find((m) => m.target.includes('Readable')).pass, true, 'dark text clears 3:1');
});

test('a render phase other than finished is a failure', () => {
  assert.equal(renderFailure('finished'), null);
  assert.equal(renderFailure('errored'), 'render errored');
  assert.equal(renderFailure('aborted'), 'render aborted');
  assert.equal(renderFailure(undefined), 'render undefined');
});

test('storyRendered reads the story root or a portal, not the chrome', () => {
  assert.equal(withDom('<div id="storybook-root"><span>x</span></div>', () => storyRendered()), true);
  assert.equal(withDom('<div id="storybook-root"></div>', () => storyRendered()), false);
  assert.equal(withDom('<div class="sb-toolbar">chrome</div>', () => storyRendered()), false);
  assert.equal(withDom('<div class="ui-modal">portal</div>', () => storyRendered()), true);
});

test('the browser half fails when the merge base cannot be resolved', () => {
  const r = spawnSync(process.execPath, [path.join(here, 'kit-rules.mjs')], {
    cwd: root,
    env: { ...process.env, KIT_RULES_BASE: 'origin/no-such-branch-1261' },
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(r.status, 1, `expected exit 1, got ${r.status}: ${r.stderr}`);
  assert.match(r.stderr, /no merge base/);
});
