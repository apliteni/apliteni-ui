// The source half of the kit rule gate: the rule table, the changed-story
// mapping, the report lines, and the probes exercised against a JSDOM window.
// The browser half of the probes is scripts/kit-rules.mjs; a planted rule break
// is its test drive on the PR. why: docs/contributing.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { installDomGlobals } from '../stories/lib/contrast.js';
import {
  SIZES, RULES, repoPath, changedStoryIds, findingLine, fieldTextProbe, targetSizeProbe, tapZoneProbe,
  ringContrastProbe, disabledContrastProbe, renderFailure, storyRendered, measure, pageRules, pageScript,
} from './lib/kit-rules.js';
import { TAP_EXEMPT } from '../stories/guidelines/_accessibility-floor.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

/* One JSDOM window per probe call, with the browser globals the probes read and
 * a fake box the probes can measure. JSDOM lays out no boxes, so the box is
 * read from data attributes; a zero attribute is the "drawn at 0x0" state a
 * visually hidden control reaches. */
const withDom = (html, fn) => {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { pretendToBeVisual: true, runScripts: 'outside-only' });
  const win = dom.window;
  win.Element.prototype.getBoundingClientRect = function () {
    const w = this.hasAttribute('data-w') ? parseFloat(this.getAttribute('data-w')) : 20;
    const h = this.hasAttribute('data-h') ? parseFloat(this.getAttribute('data-h')) : 20;
    return { x: 0, y: 0, top: 0, left: 0, right: w, bottom: h, width: w, height: h, toJSON: () => ({}) };
  };
  installDomGlobals(win);
  return fn(win);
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
  assert.deepEqual(RULES.map((r) => r.probe.name),
    ['targetSizeProbe', 'tapZoneProbe', 'fieldTextProbe', 'ringContrastProbe', 'disabledContrastProbe']);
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

  const tap = findingLine({ rule: RULES[1], story, width: 390, height: 844, target: 'button "Add"', value: [32, 32], floor: [44, 32] });
  assert.match(tap, /is 32x32px, floor 44x32px/, 'a tap finding names the zone its container allows');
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

test('the field probe reads the effective size the scale and zoom properties leave', () => {
  const measured = withDom(`
    <div style="scale: 0.5"><input style="font-size:16px" aria-label="Ancestor scale"></div>
    <input style="font-size:16px; scale: 0.5" aria-label="Own scale">
    <div style="scale: 2 0.5"><input style="font-size:16px" aria-label="Uneven scale"></div>
    <div style="scale: 2"><input style="font-size:16px; transform: scale(0.25)" aria-label="Both"></div>
    <div style="zoom: 0.5"><input style="font-size:16px" aria-label="Zoomed"></div>
  `, () => fieldTextProbe({ bound: 16 }));
  const value = (label) => measured.find((m) => m.target.includes(label)).value;
  assert.equal(measured.length, 5);
  assert.equal(value('Ancestor scale'), 8, 'a 16px field inside scale: 0.5 renders 8px');
  assert.equal(value('Own scale'), 8, 'a 16px field with its own scale: 0.5 renders 8px');
  assert.equal(value('Uneven scale'), 8, 'the shorter axis of scale: 2 0.5 decides');
  assert.equal(value('Both'), 8, 'the scale property and the transform multiply');
  assert.equal(value('Zoomed'), 8, 'a 16px field inside zoom: 0.5 renders 8px');
  assert.ok(measured.every((m) => !m.pass));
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

test('the tap probe holds a control to the zone that the sheet and its container allow', () => {
  const tokens = '--tap-min: 44px; --tap-aa: 24px; --tap-clear-x: 0px; --tap-clear-y: 0px';
  const measured = withDom(`
    <style>.layer { position: relative; } .layer::after { content: ""; position: absolute; width: 44px; height: 44px; }</style>
    <div style="${tokens}">
      <button data-w="32" data-h="32" style="display:inline-block">Closed in</button>
      <button data-w="20" data-h="20" style="display:inline-block">Tiny</button>
      <div style="--tap-clear-x: 12px; --tap-clear-y: 12px">
        <button data-w="32" data-h="32" style="display:inline-block">Bare</button>
        <button data-w="32" data-h="32" class="layer" style="display:inline-block">Layered</button>
      </div>
      <div style="--tap-clear-x: 12px">
        <button data-w="36" data-h="28" style="display:inline-block">Short</button>
      </div>
      <div style="--tap-clear-y: 12px">
        <span class="layer"><input data-w="160" data-h="36" aria-label="Wrapped field"></span>
        <input data-w="160" data-h="36" aria-label="Bare field">
      </div>
      <div style="--tap-min: 48px; --tap-clear-x: 20px; --tap-clear-y: 20px">
        <button data-w="32" data-h="32" class="layer" style="display:inline-block">Taller floor</button>
      </div>
      <div class="ui-dropdown__item" style="--tap-clear-y: 12px"><button data-w="24" data-h="24" style="display:inline-block">Row</button></div>
    </div>
    <button data-w="32" data-h="32" style="display:inline-block">No sheet</button>
  `, () => tapZoneProbe({ exempt: ['.ui-dropdown__item'] }));
  const tap = (label) => measured.find((m) => m.target.includes(`"${label}"`));
  assert.equal(measured.length, 9, 'each control outside an exempt row is measured');
  assert.equal(tap('Wrapped field').pass, true, 'a field takes the layer of the wrapper around it');
  assert.equal(tap('Bare field').pass, false, 'a field with room and no layer fails');
  assert.deepEqual(tap('Closed in').floor, [32, 32], 'with no clearance the zone is the drawn control');
  assert.equal(tap('Closed in').pass, true);
  assert.deepEqual(tap('Tiny').floor, [24, 24], 'the zone never drops under --tap-aa');
  assert.equal(tap('Tiny').pass, false);
  assert.deepEqual(tap('Bare').floor, [44, 44], 'a 32px control with 12px of room reaches --tap-min');
  assert.equal(tap('Bare').pass, false, 'a control with room and no layer fails');
  assert.equal(tap('Layered').pass, true, 'a 44px layer fills the zone');
  assert.deepEqual(tap('Short').floor, [44, 28], 'each axis takes its own clearance');
  assert.equal(tap('Taller floor').pass, false, 'the floor is the --tap-min that the sheet declares');
  assert.equal(tap('No sheet').floor, 'unreadable', 'a control with no tap tokens cannot be measured');
  assert.equal(tap('No sheet').pass, false);
  assert.ok(!tap('Row'), 'a row that shares an edge is exempt');
});

test('the ring probe focuses each control and reads the outline it paints against its ground', () => {
  const { measured, active } = withDom(`
    <style>
      .ring:focus-visible { outline: 2px solid var(--ring-color); outline-offset: 2px; }
      .white:focus-visible { outline: 2px solid rgb(255, 255, 255); outline-offset: 2px; }
      .inside:focus-visible { outline: 2px solid rgb(255, 255, 255); outline-offset: -2px; }
      .wrap:focus-within { outline: 2px solid rgb(26, 26, 26); outline-offset: 2px; }
      .wrap > input:focus-visible, .bare:focus-visible { outline: none; }
      .odd:focus-visible { outline: 2px solid oklch(0.5 0.1 200); }
    </style>
    <div style="background-color: rgb(255, 255, 255); --ring-color: #1a1a1a">
      <button class="ring" aria-label="Kit">Kit</button>
      <button class="ring" style="--ring-color: #b4b4b4" aria-label="Dull">Dull</button>
      <button class="white" aria-label="Override">Override</button>
      <button class="inside" style="background-color: rgb(26, 26, 26)" aria-label="Inside">Inside</button>
      <button class="bare" aria-label="Bare">Bare</button>
      <div class="wrap"><input aria-label="Wrapped"></div>
      <input id="start" class="ring" aria-label="Start">
      <button class="odd" aria-label="Odd">Odd</button>
      <div style="background-image: linear-gradient(red, blue)"><button class="ring" aria-label="Pictured">Pictured</button></div>
    </div>
  `, (win) => {
    win.document.getElementById('start').focus();
    return { measured: ringContrastProbe({ bound: 3 }), active: win.document.activeElement.id };
  });
  const ring = (label) => measured.find((m) => m.target.includes(`"${label}"`));
  assert.equal(measured.length, 8, 'each shown control that takes focus is measured, except on a picture');
  assert.ok(!measured.some((m) => m.target.includes('Pictured')), 'a band on a picture ground has no flat ground to measure');
  assert.equal(ring('Odd').value, 'unreadable', 'a colour the probe cannot read fails');
  assert.equal(ring('Odd').pass, false);
  assert.equal(ring('Kit').pass, true, 'a #1a1a1a band on white clears 3:1');
  assert.equal(ring('Dull').pass, false, 'a #b4b4b4 band on white is under 3:1');
  assert.equal(ring('Override').value, 1, 'a white outline on white is 1:1 while the token stays dark');
  assert.equal(ring('Override').pass, false);
  assert.equal(ring('Inside').pass, true, 'a band inside the control is read against its own fill');
  assert.equal(ring('Bare').value, 'none', 'a control that paints no outline on focus has no indicator');
  assert.equal(ring('Bare').pass, false);
  assert.equal(ring('Wrapped').pass, true, 'a band that an ancestor paints for the focused control is read');
  assert.equal(active, 'start', 'the probe gives the focus back');
});

test('the ring probe clears focus before the resting outline, so a focused first control and a shared wrapper still paint', () => {
  const { measured, active } = withDom(`
    <style>
      .ring:focus-visible { outline: 2px solid rgb(26, 26, 26); outline-offset: 2px; }
      .wrap:focus-within { outline: 2px solid rgb(26, 26, 26); outline-offset: 2px; }
      .wrap > input:focus-visible { outline: none; }
    </style>
    <div style="background-color: rgb(255, 255, 255)">
      <button class="ring" id="first" aria-label="First">First</button>
      <div class="wrap">
        <input aria-label="Left">
        <input aria-label="Right">
      </div>
    </div>
  `, (win) => {
    win.document.getElementById('first').focus();
    return { measured: ringContrastProbe({ bound: 3 }), active: win.document.activeElement.id };
  });
  const ring = (label) => measured.find((m) => m.target.includes(`"${label}"`));
  assert.equal(measured.length, 3, 'each control is measured');
  assert.equal(ring('First').pass, true, 'a control that already has focus still paints its ring');
  assert.equal(ring('Left').pass, true, 'the first control in a shared wrapper reads the wrapper band');
  assert.equal(ring('Right').pass, true, 'the second control in the same wrapper reads the wrapper band');
  assert.equal(active, 'first', 'the probe gives the focus back');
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

test('the disabled probe fades a label by every opacity between it and the page, and skips a label it paints not at all', () => {
  const measured = withDom(`
    <div style="background-color: rgb(255, 255, 255)">
      <button disabled aria-label="Faded" style="color: rgb(0, 0, 0); background-color: rgb(255, 255, 255)"><span style="opacity: 0.1">Faded</span></button>
      <button disabled aria-label="Deep" style="color: rgb(0, 0, 0); background-color: rgb(255, 255, 255)"><span style="opacity: 0.5"><b style="opacity: 0.2">Deep</b></span></button>
      <button disabled aria-label="Whole" style="color: rgb(0, 0, 0); background-color: rgb(255, 255, 255)"><span>Whole</span></button>
      <button disabled aria-label="Gone" style="color: rgb(0, 0, 0); background-color: rgb(255, 255, 255)"><span style="opacity: 0"><b>Gone</b></span><b style="visibility: hidden">Unseen</b><span style="display: none"><b>Absent</b></span></button>
    </div>
  `, () => disabledContrastProbe({ bound: 3 }));
  const label = (text) => measured.find((m) => m.target === `span "${text}"` || m.target === `b "${text}"`);
  for (const text of ['Gone', 'Unseen', 'Absent']) {
    assert.equal(label(text), undefined, `a label at opacity 0, visibility hidden or display none is not measured: ${text}`);
  }
  assert.equal(label('Faded').pass, false, 'a black label at opacity 0.1 on white is under 3:1');
  assert.equal(label('Deep').pass, false, 'a label inside opacity 0.5 and 0.2 is at 0.1 and under 3:1');
  assert.equal(label('Whole').pass, true, 'a black label with no fade clears 3:1');
  assert.equal(label('Whole').value, 21);
});

test('the page script measures each rule with no reference to this module', () => {
  const html = `
    <div style="background-color: rgb(255, 255, 255)">
      <input style="font-size:14px" aria-label="Field">
      <button data-w="20" data-h="20" style="display:inline-block; outline-offset: 2px">Small</button>
      <button disabled style="color: rgb(180, 180, 180)">Dim</button>
    </div>`;
  const direct = withDom(html, () => measure(pageRules()));
  const paged = withDom(html, (win) => {
    win.eval(pageScript());
    return JSON.parse(JSON.stringify(win.kitRules.measure(pageRules())));
  });
  assert.deepEqual(paged, direct, 'the page script and the module read the same values');
  assert.deepEqual(Object.keys(paged), RULES.map((r) => r.id));
  assert.equal(paged['touch-field-size'].length, 1, 'one field');
  assert.equal(paged['target-size'].length, 2, 'the field and the enabled button');
  assert.equal(paged['tap-zone'].length, 2, 'the field and the enabled button, each with no tap tokens');
  assert.equal(paged['ring-contrast'].length, 2, 'the field and the enabled button take focus');
  assert.equal(paged['disabled-legibility'].length, 1, 'one disabled label');
  assert.equal(paged['disabled-legibility'][0].pass, false);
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

const FAKE_GIT = `#!/bin/sh
case "$1" in
  merge-base) [ "$FAKE_GIT_FAIL" = merge-base ] && { echo 'fatal: no merge base' >&2; exit 1; }; echo base0 ;;
  rev-parse) [ "$FAKE_GIT_FAIL" = head ] && { echo 'fatal: bad HEAD' >&2; exit 128; }; echo head0 ;;
  diff) [ "$FAKE_GIT_FAIL" = diff ] && { echo 'fatal: bad diff' >&2; exit 128; }; echo stories/fake.stories.js ;;
  *) exit 2 ;;
esac
`;

const FAKE_PLAYWRIGHT = `
let keyed = false;
const unkeyed = [{ target: 'button "Clicked first"', value: 'none', pass: false }];
const page = {
  goto: async () => { keyed = false; },
  waitForFunction: async () => {},
  screenshot: async () => {},
  keyboard: { press: async () => { keyed = true; } },
  evaluate: async (fn, arg) => {
    const source = String(fn);
    if (source.includes('currentRender')) return process.env.FAKE_PHASE;
    if (source.includes('storybook-root')) return true;
    if (source.includes('kitRules.measure')) {
      return Object.fromEntries(arg.map((r) => [r.id, r.id === 'ring-contrast' && !keyed ? unkeyed : []]));
    }
    return undefined;
  },
};
const context = { newPage: async () => page, close: async () => {} };
export const chromium = { launch: async () => ({ newContext: async () => context, close: async () => {} }) };
`;

const run = promisify(execFile);

const runCli = async (env) => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'kit-rules-cli-'));
  try {
    writeFileSync(path.join(dir, 'git'), FAKE_GIT);
    chmodSync(path.join(dir, 'git'), 0o755);
    writeFileSync(path.join(dir, 'playwright.mjs'), FAKE_PLAYWRIGHT);
    writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ entries: {
      'fake--one': { type: 'story', id: 'fake--one', title: 'Fake', name: 'One', importPath: './stories/fake.stories.js' },
    } }));
    const options = {
      cwd: root,
      env: {
        ...process.env,
        PATH: `${dir}${path.delimiter}${process.env.PATH}`,
        KIT_RULES_STORYBOOK: dir,
        KIT_RULES_OUT: path.join(dir, 'out'),
        UI_PLAYWRIGHT: path.join(dir, 'playwright.mjs'),
        FAKE_PHASE: 'finished',
        ...Object.fromEntries(Object.entries(env).map(([k, v]) => [k, v.replace('<dir>', dir)])),
      },
      encoding: 'utf8',
      timeout: 30000,
    };
    const r = await run(process.execPath, [path.join(here, 'kit-rules.mjs')], options)
      .then((out) => ({ ...out, status: 0 }), (err) => ({ stdout: err.stdout, stderr: err.stderr, status: err.code }));
    let report = null;
    try { report = JSON.parse(readFileSync(path.join(dir, 'out', 'report.json'), 'utf8')); } catch { report = null; }
    return { ...r, report };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test('the browser half measures each changed story with every input, and fails on each missing one', async () => {
  const cases = [
    { name: 'no merge base', env: { FAKE_GIT_FAIL: 'merge-base' }, stderr: /no merge base with .*fatal: no merge base/ },
    { name: 'no HEAD', env: { FAKE_GIT_FAIL: 'head' }, stderr: /cannot resolve HEAD: fatal: bad HEAD/ },
    { name: 'no diff', env: { FAKE_GIT_FAIL: 'diff' }, stderr: /cannot list changed files against base0: fatal: bad diff/ },
    { name: 'no build', env: { KIT_RULES_STORYBOOK: '<dir>/none' }, stderr: /index\.json is missing/, error: /index\.json is missing/ },
    { name: 'no Playwright', env: { UI_PLAYWRIGHT: '<dir>/none.mjs' }, stderr: /no Playwright/, error: /no Playwright/ },
    { name: 'a failed render', env: { FAKE_PHASE: 'errored' }, stderr: /fake--one at 390x844 did not render, so it was not measured: render errored/ },
  ];
  const [whole, ...results] = await Promise.all([{}, ...cases.map((c) => c.env)].map(runCli));
  assert.equal(whole.status, 0, `a key press before the ring probe lets a script focus match :focus-visible: ${whole.stderr}`);
  assert.match(whole.stdout, /measured 1 changed stories at 3 sizes/);
  assert.equal(whole.report.results.length, 3);
  assert.deepEqual(Object.keys(whole.report.results[0].rules), RULES.map((rule) => rule.id));
  for (const [i, c] of cases.entries()) {
    const r = results[i];
    assert.equal(r.status, 1, `${c.name}: expected exit 1, got ${r.status}: ${r.stderr}`);
    assert.match(r.stderr, c.stderr, c.name);
    if (c.error) assert.match(r.report.error, c.error, `${c.name}: the report names the cause`);
  }
});
