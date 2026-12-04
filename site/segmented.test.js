// The landing page's segmented strip, held against the kit's own.
//
// The strip in the demo card's settings column switches nothing beyond its own
// checked state, which does not excuse it from the contract: it is a real
// focusable control on a real page (#147).
//
// So this file asserts no list of attributes. It mounts the kit's own React Segmented
// beside the site's strip, drives both through the same keys and asserts they came out
// in the same state — so the gate fails if the site drifts, and as loudly if the KIT
// moves on and the site is not brought along.
//
// Unlike site/audience-switcher.test.js next door it substitutes the REAL chrome:
// the .ui-seg handler lives in site/chrome.mjs, and blanking it would leave the
// page with no handler bound at all.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { topbar, footer, CHROME_CSS, CHROME_JS } from './chrome.mjs';
import { liveKit } from '../stories/lib/react-markup.js';

// The kit's side is the React Segmented, mounted live with its own state in a window of
// its own (stories/lib/react-markup.js). The site's page gets its own JSDOM below and runs
// its own scripts inside it.
const live = await liveKit();
const kitDom = live.dom;
// The page exactly as build.mjs hands it to a browser.
const PAGE = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
  .replace('{{TOPBAR}}', topbar(''))
  .replace('{{FOOTER}}', footer())
  .replace('{{CHROME_CSS}}', CHROME_CSS)
  .replace('{{CHROME_JS}}', CHROME_JS);

// The name the specimen answers to and the options it shows, READ OFF THE PAGE
// rather than written here. The kit's strip below is then built from the same
// two, so every difference this file can report is a difference in BEHAVIOUR
// and never one in copy. Written out, the pair went stale the first time the
// page's words changed and the gate failed on a page that was correct (#463).
//
// Discovery is strict on purpose: one strip, named, with two options. A second
// strip would make "the specimen" ambiguous, and the sweep below already holds
// every strip on the page to the contract whatever its name.
const { LABEL, OPTIONS } = (() => {
  const dom = new JSDOM(PAGE);
  const strips = [...dom.window.document.querySelectorAll('.ui-seg')];
  assert.equal(strips.length, 1,
    `site/index.html carries ${strips.length} .ui-seg strips; this file compares ONE of them `
    + 'against the kit, and cannot tell you which. Name the specimen here explicitly, or take '
    + 'the extra strip off the page.');
  const label = (strips[0].getAttribute('aria-label') || '').trim();
  assert.ok(label, 'the page\u2019s segmented strip has no aria-label, so it is an unnamed control');
  const options = [...strips[0].querySelectorAll('button')].map((b) => b.textContent.trim());
  assert.equal(options.length, 2,
    `the specimen shows ${options.length} options; the key walk below is written for two`);
  assert.ok(options.every(Boolean), 'an option with no visible word is a nameless control');
  dom.window.close();
  return { LABEL: label, OPTIONS: options };
})();

// A strip, its document, and the two verbs the tests drive it with. Both sides
// are built through this so neither gets a helper the other lacks.
//
// press() RETURNS what dispatchEvent returned: false when a handler called
// preventDefault(), true when nothing cancelled it. That return value is the
// only evidence of preventDefault() there is, and dropping it is how a gate
// certifies a keyboard trap. Both ways of getting it wrong are silent
// otherwise: without preventDefault, End scrolls the landing page to the footer
// while it selects; with preventDefault hoisted above the "is this a key we
// own" guard, every keydown in the strip is cancelled including Tab, and a
// keyboard-only reader who tabs in cannot tab out.
function harness(dom, strip) {
  const doc = dom.window.document;
  const buttons = () => [...strip.querySelectorAll('button')];
  return {
    dom,
    doc,
    strip,
    buttons,
    click: (i) => buttons()[i].dispatchEvent(
      new dom.window.MouseEvent('click', { bubbles: true })),
    press: (i, key) => {
      const b = buttons()[i];
      b.focus();
      return b.dispatchEvent(new dom.window.KeyboardEvent(
        'keydown', { key, bubbles: true, cancelable: true }));
    },
  };
}

// The whole real page, with the real handler bound. Returns every .ui-seg on it,
// not just the first: the handler binds all of them, so a strip added later
// inherits the behaviour and owes the same contract. Picking one by
// querySelector would make coverage depend on document order, and a second
// strip added below this one would go ungated in silence.
function sitePage() {
  const errors = [];
  const dom = new JSDOM(PAGE, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(w) { w.addEventListener('error', (e) => errors.push(e.message)); },
  });
  assert.deepEqual(errors, [], 'the page’s own scripts must run clean');
  const strips = [...dom.window.document.querySelectorAll('.ui-seg')];
  assert.ok(strips.length, 'the page must still carry at least one .ui-seg strip');
  return { dom, strips: strips.map((s) => harness(dom, s)) };
}

// The specimen this issue is about, found by the name it answers to rather than
// by where it sits in the document.
function site() {
  const { strips } = sitePage();
  const found = strips.find((h) => h.strip.getAttribute('aria-label') === LABEL);
  assert.ok(found, `no .ui-seg on the page is named “${LABEL}”`);
  return found;
}

// The kit's strip: segmented() for the markup, wireTopbar() for the behaviour —
// the same two calls .storybook/preview.js makes after every render. Mounted
// into the one kit DOM the globals above point at, the way
// react/src/Segmented.test.tsx:36 `keeps controlled selection, keyboard focus and disabled skipping` does it.
let mounted = null;
function kit() {
  const { h, act, createRoot, kit: ui, react } = live;
  if (mounted) act(() => mounted.unmount());
  const host = kitDom.window.document.createElement('div');
  kitDom.window.document.body.replaceChildren(host);
  // The React strip is controlled, so the page that holds it keeps the choice, as a page does.
  function Strip() {
    const [value, setValue] = react.useState(OPTIONS[0]);
    return h(ui.Segmented, { options: OPTIONS.map((o) => ({ label: o, value: o })), value, onChange: setValue, label: LABEL });
  }
  mounted = createRoot(host);
  act(() => mounted.render(h(Strip)));
  const harnessed = harness(kitDom, host.querySelector('.ui-seg'));
  // A React update lands inside act, so each press and click is wrapped in one.
  return { ...harnessed, click: (i) => act(() => harnessed.click(i)), press: (i, key) => { let out; act(() => { out = harnessed.press(i, key); }); return out; } };
}

// Everything the contract is made of, and nothing incidental. data-seg and
// data-value are the kit's own caller hooks, not part of what a reader or a
// screen reader meets, so they are left out on purpose — the site is not asked
// to reproduce them.
// aria-selected is read even though neither side emits it. src/styles/segmented.css
// paints on [aria-selected="true"] as well as .is-active, so a stale one in
// hand-written markup is a paint bug and an announcement lie at the same time,
// and it is the pair the handler's own mirroring rule is about. `type` is read
// because a specimen that ever moves inside a form submits it without it.
const announcement = (h) => ({
  role: h.strip.getAttribute('role'),
  label: h.strip.getAttribute('aria-label'),
  buttons: h.buttons().map((b) => ({
    label: b.textContent.trim(),
    type: b.getAttribute('type'),
    checked: b.getAttribute('aria-checked'),
    selected: b.getAttribute('aria-selected'),
    tabindex: b.getAttribute('tabindex'),
    active: b.classList.contains('is-active'),
  })),
});

const focusedLabel = (h) => (h.doc.activeElement && h.doc.activeElement.textContent
  ? h.doc.activeElement.textContent.trim()
  : null);

// ---- the announcement -----------------------------------------------------

test('the site’s strip announces itself exactly as the kit’s does', () => {
  assert.deepEqual(announcement(site()), announcement(kit()));
});

test('the strip is a named radio group', () => {
  const { strip } = site();
  assert.equal(strip.getAttribute('role'), 'radiogroup');
  const label = strip.getAttribute('aria-label');
  assert.ok(label && label.trim(), 'a radio group with no name is an unnamed control');
});

test('every option says whether it is the one that is on', () => {
  const { buttons } = site();
  const checked = buttons().map((b) => b.getAttribute('aria-checked'));
  assert.deepEqual(checked, ['true', 'false'],
    `${OPTIONS[0]} is the one on show, and ${OPTIONS[1]} has to say it is not`);
});

test('the whole strip costs one Tab stop, not one per option', () => {
  const { buttons } = site();
  const stops = buttons().filter((b) => b.getAttribute('tabindex') === '0');
  assert.equal(stops.length, 1, 'exactly one option holds the Tab stop');
  assert.deepEqual(
    buttons().filter((b) => b.getAttribute('tabindex') !== '0')
      .map((b) => b.getAttribute('tabindex')),
    ['-1'],
    'every other option is taken out of the Tab order, not left at its default');
});

// The handler binds every .ui-seg on the page, so every .ui-seg on the page owes
// the contract — including one added long after this file was written. Without
// this, a second strip dropped in below the first is picked up by the behaviour
// and missed by the gate.
test('every segmented strip on the page owes the contract, not just the first', () => {
  const { strips } = sitePage();
  for (const h of strips) {
    const name = h.strip.getAttribute('aria-label') || '(unnamed)';
    assert.equal(h.strip.getAttribute('role'), 'radiogroup',
      `the ${name} strip must announce itself as a radio group (#979)`);
    assert.ok((h.strip.getAttribute('aria-label') || '').trim(),
      'a radio group with no name is an unnamed control');
    const btns = h.buttons();
    assert.ok(btns.length, `the ${name} strip must have options`);
    assert.deepEqual(
      btns.filter((b) => b.getAttribute('aria-checked') === null).map((b) => b.textContent.trim()),
      [], `every option in ${name} must say whether it is the one on`);
    assert.equal(btns.filter((b) => b.getAttribute('aria-checked') === 'true').length, 1,
      `exactly one option in ${name} is the one on`);
    assert.equal(btns.filter((b) => b.getAttribute('tabindex') === '0').length, 1,
      `${name} must cost exactly one Tab stop`);
  }
});

// ---- the behaviour, key for key against the kit ---------------------------

test('clicking an option moves the checked state and the Tab stop, as the kit does', () => {
  const s = site();
  const k = kit();
  s.click(1);
  k.click(1);
  assert.deepEqual(announcement(s), announcement(k));
  assert.equal(s.buttons()[1].getAttribute('aria-checked'), 'true',
    `clicking ${OPTIONS[1]} has to say ${OPTIONS[1]} is now the one on`);
});

for (const [key, from, to] of [
  ['ArrowRight', 0, 1],
  ['ArrowRight', 1, 0],
  ['ArrowLeft', 1, 0],
  ['ArrowLeft', 0, 1],
  ['Home', 1, 0],
  ['End', 0, 1],
]) {
  const expected = OPTIONS[to];
  test(`${key} from ${OPTIONS[from]} selects ${expected}, as the kit does`, () => {
    const s = site();
    const k = kit();
    const sLive = s.press(from, key);
    const kLive = k.press(from, key);
    assert.deepEqual(announcement(s), announcement(k));
    assert.equal(announcement(s).buttons.find((b) => b.active).label, expected);
    assert.equal(focusedLabel(s), expected,
      'the arrow keys move focus with the selection, or a keyboard user is left behind');
    assert.equal(focusedLabel(s), focusedLabel(k));
    // A key the strip acts on must be cancelled, or it does its own job too:
    // End selects the last option and scrolls the page to the footer under it.
    assert.equal(sLive, false, `${key} must be cancelled once the strip has acted on it`);
    assert.equal(sLive, kLive, `${key}: the site and the kit must agree about cancelling`);
  });
}

// The one key the two strips answer differently. The kit's documented contract leaves
// ArrowDown to the page, and the site keeps it; the React Segmented moves on it, through
// the shared segmentedNextIndex(). That divergence is recorded for the owner (#429) and
// not settled here, so this test holds the site to the contract and names the React side.
test('a key the strip does not own is left alone for the page to handle', () => {
  const s = site();
  const before = announcement(s);
  const sLive = s.press(0, 'ArrowDown');
  assert.deepEqual(announcement(s), before, 'ArrowDown must not move the selection');
  assert.equal(sLive, true, 'ArrowDown must reach the page — scrolling is not the strip’s to cancel');
  const k = kit();
  assert.equal(k.press(0, 'ArrowDown'), false,
    'the React Segmented no longer moves on ArrowDown: it agrees with the contract now, so take this '
    + 'exception out and hold the two strips equal again');
});

// The one that turns a specimen into a cage. If preventDefault() moves above the
// "is this a key we own" guard, the strip cancels Tab too and a keyboard-only
// reader who tabs in cannot tab out. Nothing else in this file can see it: every
// other assertion is about a key the strip DOES own.
test('Tab is never cancelled, so a keyboard reader can always leave the strip', () => {
  const s = site();
  const k = kit();
  for (const key of ['Tab', 'Escape', 'Enter', ' ']) {
    assert.equal(s.press(0, key), true, `${key} must not be cancelled by the strip`);
    assert.equal(k.press(0, key), true, `${key} must not be cancelled by the kit’s strip either`);
  }
});
