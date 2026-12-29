// Rule: a surface the kit reveals and focuses into in the same frame carries no
// transition inside it under reduced motion.
//
// The reduced-motion net turns every transition off with `* { transition: none
// !important }` (#1195), so under reduced motion no element transitions `visibility`
// and a surface revealed and focused in the same frame has its field reachable at once.
// Before #1195 the net only shortened transitions to 0.01ms, and an element that
// declared none of its own transitions transitioned `all` — which includes
// `visibility`, a property that is inherited and moves in a discrete step. So a wrapper
// inside a revealed surface held its own subtree at `hidden` for one tick after the
// surface turned visible, and `focus()` on a hidden element did nothing. This gate
// measures the per-surface `* { transition: none !important }` rules that carried the
// guarantee then, so it survives a net that goes back to shortening.
//
// #519 was that, in the dropdown: the search field sits inside `.ui-dropdown__search`,
// which names no property, so the field was still hidden in the frame openDropdown()
// focused it. The topbar's account menu lost its first row to the same tick from the
// other shape — `.amenu a` names no property, so the row held itself. The drawer and
// the confirm were given this rule in #271 and the palette in #274, one at a time, so
// it was known and the dropdown was simply not asked the question. This gate asks every
// curtain in the kit, discovered rather than listed, so the next one cannot be
// forgotten either.
//
// Coverage limits:
// - jsdom evaluates no media query and runs no transition, so what is measured here is
//   that the rules reach the markup, not that Chrome obeys them. The behaviour itself
//   was measured by hand in Chrome with reduced motion forced; #519 carries the before
//   and after.
// - A curtain is found by `visibility: hidden` in the kit's own sheets. One written by a
//   consumer, or in a script's inline style, is not seen.
// - Coverage is asked of every element inside an open surface, not only of the ones
//   whose transition list would really hold the subtree. That is the guarantee the
//   drawer, the confirm and the palette already state in their sheets, and a narrower
//   one would have to re-derive each element's cascade to be worth anything.
//
// why: docs/foundations.md#reduced-motion-travels-with-the-stylesheet
// Weaken the rule and confirm that its test fails.

import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { sheets, leafRules, inNet } from './lib/motion-css.js';
import { splitSelectorList } from '../scripts/lib/selector-list.js';

// A DOM has to exist before the kit's wiring runs — wireDropdown() compares its scope
// against the global `document`.
const dom = new JSDOM('<!doctype html><html lang="en"><body></body></html>', { pretendToBeVisual: true });
for (const key of ['window', 'document', 'navigator', 'Node', 'Element', 'HTMLElement', 'Event', 'KeyboardEvent', 'MouseEvent']) {
  Object.defineProperty(globalThis, key, { value: dom.window[key] ?? dom.window, configurable: true, writable: true });
}

const { markup, liveMarkup } = await import('./lib/react-markup.js');

// The React components, opened the way each one opens: a dropdown, the version menu and
// the account menu render open; a drawer and the palette portal, so they are mounted and
// read from the whole document. The vanilla confirm and the vanilla portalled panel stay
// until the owner decides what happens to CSS only the vanilla kit drew.
const reactMarkup = async () => ({
  dropdown: await markup(({ h, kit }) => h(kit.Dropdown, { label: 'country:', variant: 'select', search: true, items: ITEMS, defaultOpen: true })),
  version: await markup(({ h, kit }) => h(kit.VersionSwitcher, {
    versions: [{ value: 'v1', label: 'v1', badge: 'archive' }, { value: 'v2', label: 'v2', badge: 'live' }], value: 'v2', onChange() {}, defaultOpen: true,
  })),
  account: await markup(({ h, kit }) => h(kit.AccountMenu, { name: 'Ada Lovelace', email: 'ada@apliteni.com', defaultOpen: true })),
  drawer: await liveMarkup(({ h, kit }) => h(kit.Drawer, { open: true, title: 'Filters', onClose() {} }, h('input', { 'aria-label': 'Name' }))),
  palette: await liveMarkup(({ h, kit }) => h(kit.CommandPalette, { open: true, onClose() {}, groups: [{ items: [{ id: 'n', label: 'New campaign' }, { id: 's', label: 'Open settings' }] }] })),
});

/* -- what counts as cover ------------------------------------------------------ */

/** Every rule inside a reduced-motion block that switches transitions off. */
const switchesOff = (d) => (d.prop === 'transition' || d.prop === 'transition-property')
  && d.important && /^(none|0|0s|0ms)$/.test(d.value);

const netRules = () => {
  const out = [];
  for (const { where, text } of sheets()) {
    for (const rule of leafRules(text)) {
      if (!inNet(rule) || !rule.decls.some(switchesOff)) continue;
      // The net's own `*` rule turns every transition off, which reduced-motion.test.js
      // holds the net to. This gate measures the per-surface rules, so a rule that
      // covers every element would make the check vacuous.
      if (splitSelectorList(rule.selector).includes('*')) continue;
      out.push({ where, line: rule.line, selector: rule.selector });
    }
  }
  return out;
};

const NET = netRules();

/** Is `el` reached by one of these rules? A selector list is matched as written. */
const covered = (el, rules) => rules.some((r) => el.matches(r.selector));

// `className` on an SVG element is an SVGAnimatedString and stringifies to nothing
// readable, so the class list is read off the attribute.
const name = (el) => `${el.tagName.toLowerCase()}.${(el.getAttribute('class') || '').split(' ')[0] || '—'}`;

/* -- the subjects -------------------------------------------------------------- */

const ITEMS = [
  { label: 'Germany', value: 'de', selected: true },
  { label: 'France', value: 'fr' },
  { label: 'Spain', value: 'es' },
];
const REACT = await reactMarkup();

/** Mount markup, hand back the host. */
function mount(html) {
  const host = dom.window.document.createElement('div');
  host.innerHTML = html;
  dom.window.document.body.replaceChildren(host);
  return host;
}

/**
 * `.open` written by the wiring, asserted rather than assumed.
 */
const assertOpen = (surface, open) => assert.ok(
  surface.closest(open) || surface.matches(open),
  `nothing matching ${open} holds the panel after ArrowDown — the open state has moved`,
);

/**
 * Every `visibility: hidden` curtain in the kit, and what happens when it is drawn
 * back. `open()` returns the surface in its open state; `noFocus` is the reason a
 * curtain is not one of these — it holds nothing that takes focus, so the tick its
 * subtree spends hidden costs nothing.
 */
const LEDGER = {
  '.ui-dropdown__panel': {
    open: () => {
      const surface = mount(REACT.dropdown).querySelector('.ui-dropdown__panel');
      assertOpen(surface, '.ui-dropdown.open');
      return surface;
    },
    focuses: 'the search field, through the wrapper that held it hidden — #519',
  },
  // The portalled panel the kit's sheet still ships for a CSS-only consumer:
  // it carries `is-open` instead of a descendant `.open`.
  '.ui-dropdown__panel--portal': {
    open: () => {
      const surface = mount(`<div class="ui-dropdown__panel--portal is-open" data-dropdown-panel>
        <div class="ui-dropdown__search"><input aria-label="Search countries"></div>
        <div class="ui-dropdown__list"><div class="ui-dropdown__item" role="option">Any</div>
        <div class="ui-dropdown__item" role="option">USD</div></div></div>`)
        .querySelector('.ui-dropdown__panel--portal');
      assertOpen(surface, '.ui-dropdown__panel--portal.is-open');
      return surface;
    },
    focuses: 'the search field in a portalled panel',
    extra: true,
  },
  '.ui-dropdown__tick': {
    noFocus: 'the check room every row keeps before its name is aria-hidden and holds no control. '
      + 'Choosing a row shows it and the panel closes, so nothing is focused into it (#1061)',
  },
  '.vsw__menu': {
    open: () => {
      const surface = mount(REACT.version).querySelector('.vsw__menu');
      assertOpen(surface, '.vsw .ui-dropdown.open');
      return surface;
    },
    focuses: 'a version row — the React VersionSwitcher opens as a Dropdown',
  },
  '.amenu': {
    open: () => {
      const surface = mount(REACT.account).querySelector('.amenu');
      assertOpen(surface, '.acct .ui-dropdown.open');
      return surface;
    },
    focuses: 'the first menu row, through its wrapper — found with #519',
  },
  // The three overlays take their open state from the factory rather than from
  // openDrawer()/openConfirm()/openCommandPalette(), so this gate stays clear of the
  // overlay stack those push onto. That the class is the open one is held next door,
  // by stories/overlay-css.test.js.
  '.ui-drawer': {
    open: () => mount(REACT.drawer).querySelector('.ui-drawer'),
    focuses: 'the first control in the panel',
  },
  '.ui-confirm': {
    open: () => mount(`<div class="ui-confirm is-open">
      <div class="ui-confirm__scrim"></div>
      <div class="ui-confirm__panel" role="alertdialog" aria-labelledby="c-title" aria-describedby="c-body" tabindex="-1" data-confirm-panel>
        <h2 class="ui-confirm__title" id="c-title">Delete campaign?</h2>
        <p class="ui-confirm__body" id="c-body">This cannot be undone.</p>
        <div class="ui-confirm__acts">
          <button type="button" class="ui-btn ui-btn--ghost" data-confirm-cancel>Keep</button>
          <button type="button" class="ui-btn ui-btn--danger" data-confirm-accept>Delete</button>
        </div>
      </div>
    </div>`).querySelector('.ui-confirm'),
    focuses: 'the safe answer',
  },
  '.ui-cmdk': {
    open: () => mount(REACT.palette).querySelector('.ui-cmdk'),
    focuses: 'the text box',
  },
  '.ui-card--movable.is-held > *': {
    noFocus: 'a held card hides its own content while its copy follows the pointer (#866). The drop '
      + 'ends the hold and nothing is focused into the card; the focus stays where the person left it',
  },
  '.ui-tip': {
    noFocus: 'a tooltip is named by aria-describedby and never focused; it holds text and no control',
  },
  '.ui-field > .ui-dropdown > .ui-dropdown__trigger > .ui-dropdown__fit': {
    noFocus: 'the fit labels size a form dropdown and are never shown or focused; they hold text and no control',
  },
  ':where(.ui-app.is-collapsed) .ui-app__rail .ui-app__brand': {
    noFocus: 'the rail hides its wordmark as it collapses. Nothing is focused when it comes back — the '
      + 'reader expanded the rail, they did not open it',
  },
  '.ui-btn[aria-busy="true"] > span[aria-hidden="true"]:not(.ui-btn__dots)': {
    noFocus: 'a busy button hides its own label and keeps the focus it already had; there is nothing '
      + 'inside the label to focus',
  },
  '.ui-selection-bar__measure': {
    noFocus: 'the selection bar measures its action names in this box and never shows it; it is '
      + 'hidden from assistive technology and holds no control',
  },
  '.ui-btn__hold-hint': {
    noFocus: 'the hold hint is text the button names by aria-describedby. The button keeps the focus it '
      + 'already had, and the hint holds no control',
  },
  '.ui-pager__step[aria-hidden="true"]': {
    noFocus: 'the First step that keeps its place on page 1 is aria-hidden and disabled, so it is no '
      + 'stop. A page turn shows it as a live step, and the focus stays on the step the reader pressed',
  },
  '.ui-filter-bar .is-reserved': {
    noFocus: 'the room a remove mark and Clear all keep while they draw nothing is aria-hidden and never '
      + 'revealed — a value or a clearable chip swaps it for the real control. The clear copy is inert '
      + 'and its button carries tabIndex -1, so nothing inside it can take focus',
  },
  '.ui-chart__views > .ui-chart__frame.is-away': {
    noFocus: 'the chart frame hides while its table view is shown. The view switch keeps the focus when '
      + 'the chart returns, so nothing is focused into the frame',
  },
  '.ui-file__drop': {
    noFocus: 'the drop words wait under the idle words while no file is over the zone; they hold text '
      + 'and no control, and a drag moves no focus',
  },
  '.ui-file.is-dragging .ui-file__idle': {
    noFocus: 'the idle words hide while a file is over the zone, so the zone keeps its height; they '
      + 'hold text and no control, and the Choose files button sits outside them',
  },
  ".ui-step-form__back[aria-hidden='true']": {
    noFocus: 'Back shows after Continue, and the focus goes to the name of the new step',
  },
  '.topbar--reading .ui-nav__tab-label::after': {
    noFocus: 'the semibold copy of a tab label that reserves its room in the reading bar is never shown; '
      + 'it holds text and no control',
  },
};

/** Every curtain the sheets declare, as `selector → [where:line]`. */
function curtains() {
  const found = new Map();
  for (const { where, text } of sheets()) {
    for (const rule of leafRules(text)) {
      if (inNet(rule)) continue;
      const d = rule.decls.find((x) => x.prop === 'visibility' && x.value === 'hidden');
      if (!d) continue;
      // A selector list declaring one curtain is one subject; the ledger keys on the
      // part that names the surface, which is the last one written.
      const key = splitSelectorList(rule.selector).at(-1);
      found.set(key, `${where}:${d.line}`);
    }
  }
  return found;
}

const FOUND = curtains();
const EXTRA = Object.entries(LEDGER).filter(([, v]) => v.extra).map(([k]) => k);
const FOCUSING = Object.entries(LEDGER).filter(([, v]) => v.open);

/* -- the gate ------------------------------------------------------------------ */

test(`every curtain in the kit is classified (${FOUND.size} found, ${Object.keys(LEDGER).length - EXTRA.length} in the ledger)`, () => {
  assert.ok(FOUND.size >= 8, `only ${FOUND.size} \`visibility: hidden\` rules were found across the kit's `
    + 'sheets. The drawer, the confirm, the palette, the dropdown panel and the topbar\'s two menus are '
    + 'six of them, so the sweep has stopped reading the trees');

  const unledgered = [...FOUND].filter(([sel]) => !LEDGER[sel]).map(([sel, at]) => `${at}  ${sel}`);
  assert.deepStrictEqual(
    unledgered, [],
    'a surface hides itself with `visibility: hidden` and this gate does not know what happens when it '
    + 'comes back. This gate measures the per-surface rule that keeps the revealed subtree free of a '
    + 'transition if the net goes back to shortening, so without an entry it cannot say whether the '
    + 'surface opens into a control. Add it to LEDGER with an `open()` that returns it open, or with '
    + '`noFocus` saying why nothing is focused into it:\n  ' + unledgered.join('\n  '),
  );

  const stale = Object.keys(LEDGER).filter((sel) => !FOUND.has(sel) && !LEDGER[sel].extra);
  assert.deepStrictEqual(stale, [], 'the ledger names a curtain the sheets no longer declare — drop the entry');
});

test(`an open surface carries no transition inside it under reduced motion (${FOCUSING.length} subjects)`, (t) => {
  assert.ok(NET.length > 0, 'no reduced-motion rule in the kit switches a transition off — the net has gone');
  assert.ok(FOCUSING.length >= 6, `only ${FOCUSING.length} surfaces are opened and measured here`);

  const offences = [];
  for (const [sel, entry] of FOCUSING) {
    const surface = entry.open();
    const inside = [...surface.querySelectorAll('*')];
    // A surface that renders nothing inside it would pass every assertion below
    // without measuring anything.
    assert.ok(inside.length >= 3, `${sel} opened with ${inside.length} elements inside it — too few to be the `
      + 'subject this entry describes, so the specimen has stopped rendering');
    const bare = inside.filter((el) => !covered(el, NET));
    if (bare.length) {
      offences.push(`${sel} (opens, then focuses ${entry.focuses})\n      `
        + `${bare.length} of ${inside.length} elements inside it keep a transition: `
        + bare.slice(0, 4).map(name).join(', '));
    } else t.diagnostic(`${sel}: ${inside.length} elements inside, all reached by the net`);
  }
  assert.deepStrictEqual(
    offences, [],
    'an element inside an open surface keeps a transition when the net does not turn transitions off. '
    + '`visibility` is inherited and discrete, so it holds its own subtree at `hidden` for the frame the '
    + 'surface opens in — the frame the kit focuses into it — and focus stays where it was. '
    + 'Add `@media (prefers-reduced-motion: reduce) { <the open surface> * { transition: none !important; } }` '
    + 'to that component\'s sheet:\n  ' + offences.join('\n  '),
  );
});

// The mutation that proves the case. With the dropdown's own rule out of the net, the
// three panels the dropdown wiring opens go bare again — so a gate that stayed green
// without it would be measuring nothing but its own ledger.
test('without the dropdown\'s rule, the panels it opens go bare again', () => {
  const without = NET.filter((r) => !/\[data-dropdown-panel\]/.test(r.selector));
  assert.ok(without.length < NET.length, 'no net rule names [data-dropdown-panel] — the fix for #519 has gone');

  const bare = FOCUSING
    .filter(([, entry]) => [...entry.open().querySelectorAll('*')].some((el) => !covered(el, without)))
    .map(([sel]) => sel);
  assert.deepStrictEqual(
    bare.sort(),
    ['.amenu', '.ui-dropdown__panel', '.ui-dropdown__panel--portal', '.vsw__menu'],
    'the rule keyed on [data-dropdown-panel] is what covers the dropdown panel, its portalled twin and the '
    + 'topbar\'s two menus. If removing it changes nothing, something else is covering them and the claim '
    + 'this gate makes about that rule is no longer true',
  );
});
