// What a scroll region's focus indicator IS, resolved from the source CSS.
//
// react/src/focus-ring.test.tsx triages the boxes and says which carry a ring; this
// file says what each one draws and that exactly one indicator is drawn per focus.
// The two readings are separate on purpose: a triage that reads "a rule answers this
// box" cannot tell the kit's outward band from the inward one a scroll region takes,
// and on #531 round r30 the difference was the whole review. Since #578 both bands are
// outlines of the same ink and width, so the OFFSET is the whole of the difference —
// which makes reading it here the only way to tell them apart at all.
//
// The pattern is stories/snippet-focus.test.js's, for the same reason: the kit's
// sheets are resolved with the tokens substituted and `:focus-visible` desugared to
// an attribute, so JSDOM computes a real outline for a focused box.
//
// WHY AN OUTLINE AND NOT A SHADOW, which is the fact every check below rests on. An
// inset box-shadow is painted under the box's OWN CHILDREN. Six of these eight have
// transparent children and would have been fine; the two with a table in them are
// not, and a card scrolled sideways at scrollLeft 300 came back in Chrome with its
// left and right sides erased by the table's own background. An outline is painted
// over the children, stays on the border box while the content scrolls under it, and
// follows the radius. `outline-offset` is what draws it inward.
//
// WHAT THIS GATE WILL NOT CATCH. JSDOM lays nothing out and paints nothing, so it
// cannot prove a box scrolls, that Chrome makes it a stop, or that the band survives
// a scroll — the measurement above is a Chromium one, re-taken on #531 at 390 and
// 1280 in both themes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { splitSelectorList } from '../scripts/lib/selector-list.js';
import { STYLE_FILES, desugar, outlineBare, shadowQuiet, substitute, tokensFor } from './lib/contrast.js';
import { leafRules } from './lib/motion-css.js';
import { liveMarkup, markup } from './lib/react-markup.js';

// The React components draw every subject but one, the vanilla confirm's body, whose CSS
// stays with the vanilla confirm until the owner decides what happens to vanilla-only CSS.
// A dropdown and a tab row render on a server; a drawer and the palette portal, so they
// are mounted and read from the whole document.
const DROPDOWN = await markup(({ h, kit }) => h(kit.Dropdown, {
  label: 'Account', search: true, defaultOpen: true,
  items: [{ label: 'Nebula', value: 'nebula' }, { label: 'Vela', value: 'vela' }],
}));
const DRAWER = await liveMarkup(({ h, kit }) => h(kit.Drawer, { open: true, title: 'Record', onClose() {} }, h('p', null, 'A line of prose.')));
const TABS = await markup(({ h, kit }) => h(kit.NavTabs, {
  'aria-label': 'Finance views',
  items: [{ id: 'summary', label: 'Summary', disabled: true }, { id: 'payouts', label: 'Payouts', disabled: true }],
}));
const PALETTE = await liveMarkup(({ h, kit }) => h(kit.CommandPalette, {
  open: true, onClose() {}, groups: [{ label: 'Go', items: [{ id: 'a', label: 'Overview' }] }],
}));

const source = STYLE_FILES.map((file) => readFileSync(file, 'utf8')).join('\n');
/** No shadow at all — the reading for a box that carries none at rest. */
const quiet = shadowQuiet;
/** Nothing a reader can see where an outline would be. */
const bareOutline = outlineBare;

const tableMarkup = () => '<table class="ui-table"><tbody>'
  + '<tr><td>Nebula</td><td>42</td></tr><tr><td>Vela</td><td>17</td></tr>'
  + '</tbody></table>';

/**
 * The seven scroll regions the kit rings, each with the markup that renders it and
 * the reason it draws the band rather than the kit's outset ring. Six sit inside a
 * surface; the tab row sits on the page and still takes the band, because what
 * decides the picture is that the box CLIPS, not what it stands on.
 * Every one of them paints its own: nothing here delegates, which is itself a
 * guarantee the checks below hold.
 *
 * A card around a table is written out rather than taken from a factory: `card()`
 * wraps its body, and the rule keys on a table that is the card's own child, which
 * is the shape the Table stories and the shell write by hand. The scrolling table
 * wrapper is written out for the same reason — the stories compose it by hand.
 */
const SUBJECTS = [
  {
    name: 'a table card',
    box: '.ui-card:has(> .ui-table)',
    why: 'the card is the scroller and has the radius the band follows; an outset ring '
      + 'here lights the whole card for a stop inside it',
    markup: () => `<div class="ui-card">${tableMarkup()}</div>`,
  },
  {
    name: 'a scrolling table wrapper',
    box: '.ui-table-scroll',
    why: 'a scroll region inside a card, like the rest, so it stops spending a halo '
      + 'across the card around it',
    markup: () => '<div class="ui-card"><div class="ui-table-scroll" role="region" '
      + `aria-label="Payouts" tabindex="0">${tableMarkup()}</div></div>`,
  },
  {
    name: "a dropdown's search list",
    box: '.ui-dropdown__list',
    why: 'the list sits 6px inside a 16px corner, where an outset ring leaves the panel '
      + 'and lights a box that is not the one that scrolls',
    markup: () => DROPDOWN,
  },
  {
    name: "a drawer's body",
    box: '.ui-drawer__body',
    why: 'the body is flush with a panel that is flush with a screen edge, so an outset '
      + 'ring on either box is painted off-screen; the 20px padding is the room for it',
    markup: () => DRAWER,
  },
  {
    name: 'a tab row with every tab disabled',
    box: '.ui-nav--tabs',
    why: 'a row that scrolls clips at its own padding edge, so an outset ring on it is '
      + 'cut off by the box that scrolls; its 4px of padding is the room the band draws '
      + 'in. A row with room for its links scrolls nothing and is no stop either',
    markup: () => TABS,
  },
  {
    name: "the command palette's list",
    box: '.ui-cmdk__list',
    why: 'the panel clips with overflow: hidden, so an outset ring on the list is cut off',
    markup: () => PALETTE,
  },
];

/* The two references every subject is read against: a plain kit control on the page,
 * which draws the outset ring, and a bare box taking the scroll ring. Both are on the
 * page rather than inside a panel, which they could not have been before r30: the
 * band reads neither --ring-gap nor any token a surface re-points, so it resolves the
 * same wherever it stands. That is the whole reason it needs no per-surface
 * recomposition, and a reference that had to be re-homed would be the first sign it
 * had started reading one. */
const REFERENCE = `
  .fx-ref-scroll:focus-visible { outline: var(--ring-scroll); outline-offset: var(--ring-scroll-offset); }
`;

function stage(css, theme, accent) {
  const resolved = desugar(substitute(css + REFERENCE, tokensFor(theme, accent)))
    .replace(/calc\(([-\d.]+)px \+ ([-\d.]+)px\)/g, (_, a, b) => `${Number(a) + Number(b)}px`);
  const html = `<style>${resolved}</style>${SUBJECTS.map((s) => s.markup()).join('')}`
    + '<button class="ui-focusable">Reference</button><span class="fx-ref-scroll"></span>';
  return new JSDOM(html).window;
}

/** The band's two numbers, as a reader would measure them off the box. */
function bandOf(win, el) {
  const style = win.getComputedStyle(el);
  return { outline: style.outline, offset: style.outlineOffset };
}

function check(css, theme, accent) {
  const win = stage(css, theme, accent);
  const focus = (el) => el.setAttribute('data-ui-state', 'focus-visible');
  const ringOf = (selector) => {
    const reference = win.document.querySelector(selector);
    assert.ok(reference, `no ${selector} to read the reference from`);
    focus(reference);
    return reference;
  };
  const outward = win.getComputedStyle(ringOf('.ui-focusable'));
  assert.ok(outward.outline && !/transparent|none/.test(outward.outline),
    'the outward band resolved nothing');
  assert.ok(Number.parseFloat(outward.outlineOffset) > 0,
    'the outward band is no longer drawn outside the border box, so the two are not '
    + 'distinguishable by their offsets and the reading below proves nothing');
  const band = bandOf(win, ringOf('.fx-ref-scroll'));
  assert.ok(band.outline && !/transparent|none/.test(band.outline),
    'the scroll ring resolved no visible outline');

  // The band lies flush inside the box's own edge: --ring-width of ink, its inner edge
  // --ring-width from that edge. Read off the tokens rather than retyped, so retuning the
  // ring moves this with it.
  const tokens = tokensFor(theme, accent);
  const px = (name) => Number.parseFloat(tokens.get(name));
  assert.ok(band.outline.startsWith(`${px('--ring-width')}px solid `),
    `the band is no longer --ring-width of solid ink: ${band.outline}`);
  assert.equal(band.offset, `${-px('--ring-width')}px`,
    'the band no longer lies flush inside the edge of its box');

  for (const { name, box, why } of SUBJECTS) {
    const el = win.document.querySelector(box);
    assert.ok(el, `${name}: nothing rendered ${box}`);
    assert.ok(bareOutline(win.getComputedStyle(el)),
      `${name}: ${box} draws a band before anything has focused it`);
    // What every box around it paints at rest, so the reading below is what FOCUS
    // changed rather than what the surface already casts: a card and the three panels
    // all carry an elevation shadow whether or not anything has focus.
    const hosts = [];
    for (let host = el.parentElement; host; host = host.parentElement) {
      const style = win.getComputedStyle(host);
      hosts.push({ host, atRest: { shadow: style.boxShadow, outline: style.outline } });
    }

    focus(el);
    assert.deepEqual(bandOf(win, el), band,
      `${name}: ${box} does not draw the shared band (${why})`);
    // One indicator, not two. Nothing delegates after r30, so no box around this one
    // may answer its focus — the defect #474 found, read from the other end.
    for (const { host, atRest } of hosts) {
      const style = win.getComputedStyle(host);
      assert.deepEqual({ shadow: style.boxShadow, outline: style.outline }, atRest,
        `${name}: ${host.className || host.tagName} draws a second indicator for ${box}`);
    }
    el.removeAttribute('data-ui-state');
    assert.ok(bareOutline(win.getComputedStyle(el)), `${name}: the band outlives the focus`);
  }

  // Anti-vacuity: the subjects are six and the reading above ran on each.
  assert.equal(SUBJECTS.length, 6,
    'the kit draws the inward band on six scroll regions; React\'s modal body is the seventh, '
    + 'in react/src/focus-ring.test.tsx');
  win.close();
}

for (const theme of ['light', 'dark']) for (const accent of ['default', 'ocean']) {
  test(`a scroll region draws the kit's band inward, and only it: ${theme}/${accent}`,
    () => check(source, theme, accent));
}

// Each mutation takes out one declaration the fix rests on, so an edit that drops it
// fails here rather than in a capture nobody re-takes. One per subject, so no subject
// is proved only by its neighbours.
const DROP = (selector) => (css) => css.replace(
  new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:focus-visible \\{[^}]*\\}`), '');

for (const [name, mutate, expected] of [
  ...SUBJECTS.map(({ name, box }) => [
    `the band on ${name}`, DROP(box),
    new RegExp(`${box.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} does not draw the shared band`),
  ]),
  // The one that is not a missing rule: the offset is what draws the band INWARD, and
  // a rule that keeps the outline and loses it paints the band outside the box. The
  // reference keeps its offset — it is appended to the sheets rather than part of them
  // — so the subjects are read against a band that is still in the right place.
  ['the offset that draws the band inward',
    (css) => css.replace(/ outline-offset: var\(--ring-scroll-offset\);/g, ''),
    /does not draw the shared band/],
]) {
  test(`rejects removing ${name}`, () => {
    const mutated = mutate(source);
    assert.notEqual(mutated, source, 'the mutation found its declaration');
    assert.throws(() => check(mutated, 'light', 'default'), expected);
  });
}

// ---- forced colours -------------------------------------------------------
//
// Forced colours drops every box-shadow and repaints the outlines it is left. Until #578
// that was the reason every outward-ring consumer carried `outline: 2px solid
// transparent`: with the shadow gone, the stand-in was the only thing left to repaint,
// and a scroll region owed none because its band already was a real outline. The band is
// an outline everywhere now, so no consumer owes a stand-in and no block corrects one.
//
// What is left to hold is that nothing brings either back — a region given a stand-in and
// a shadow is a region forced colours cannot draw, which is the defect this reading is for
// and which the band check above now catches on its own.
test('nothing is left for forced colours to correct', () => {
  const standIns = [...source.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) => /outline\s*:\s*2px solid transparent/.test(body))
    .map(([, selector]) => selector.trim().replace(/\s+/g, ' '));
  assert.deepEqual(standIns, [],
    'a transparent stand-in outline is back; with the band on the same property it is '
    + 'either silencing the band or waiting to be repainted beside it');
  checkForcedFocus(source);
});

// Forced colours drops the fill that shows a press or a card's hover, so a pressed control and a
// hovered card draw a Highlight outline instead (#1063). The rule names :active or :hover and
// stays off the focus ring through :not(:focus-visible), so a focused control keeps one indicator.
// Why: a border on a chosen row meets the panel, so its search cursor is an outline inside the fill.
const PRESS_SIGN = /:(?:active|hover)|\.is-selected\.is-active/;
const SELECTION = /\.is-(?:active|current|selected)|\[aria-(?:pressed|selected)="true"\]/;

// Selection can need a mark when the browser replaces fills. Those rules must
// leave focused elements alone. selected-fill.test.js measures the selection.
function checkForcedFocus(css) {
  const forced = [...css.replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/@media\s*\(forced-colors:\s*active\)\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g)]
    .map(([, body]) => body);
  assert.ok(forced.length, 'the forced-colour reading found no blocks');
  for (const block of forced) {
    for (const [, selectors, body] of block.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      assert.doesNotMatch(body, /box-shadow\s*:/, 'forced colours must not correct a shadow focus ring');
      if (!/outline(?:-offset|-width|-style|-color)?\s*:/.test(body)) continue;
      for (const selector of splitSelectorList(selectors)) {
        const subject = selector.trim().split(/\s+|>|\+|~/).at(-1);
        assert.match(subject, /:not\(:focus-visible\)/, 'a forced-colour outline can replace the focus ring');
        assert.match(subject, new RegExp(`${SELECTION.source}|${PRESS_SIGN.source}`),
          'only selection and a press or hover sign need a forced-colour outline');
      }
    }
  }
}

test('forced-colour selection marks cannot replace focus rings', () => {
  const selectedFocus = source + `
    @media (forced-colors: active) {
      .ui-nav__item.is-active:focus-visible { outline: 2px solid Highlight; }
    }`;
  assert.throws(() => checkForcedFocus(selectedFocus), /replace the focus ring/);
  const ancestorGuard = source + `
    @media (forced-colors: active) {
      .host:not(:focus-visible) .ui-nav__item.is-active:focus-visible { outline: 2px solid Highlight; }
    }`;
  assert.throws(() => checkForcedFocus(ancestorGuard), /replace the focus ring/);
});



/**
 * The forced-colours blocks that are NOT about a focus indicator, each named by its
 * exact selector with the declarations it is permitted to carry.
 *
 * WHY A TABLE AND NOT A FILTER. The count below reads the blocks that touch an
 * indicator, because a region that starts delegating one takes a block that drops its
 * own outline. Excusing every block that merely names no outline and no shadow is the
 * cheap way to let the rows through, and round r1's review showed what it admits:
 *
 *     @media (forced-colors: active) {
 *       .ui-card:has(.ui-table-scroll:focus-visible) { border: 3px solid Highlight; }
 *     }
 *
 * A card that answers a focused child with a 3px border is a second indicator by any
 * reading a person would give it, and it names neither property. So a block gets
 * through by being WRITTEN DOWN here, declaration by declaration; anything else fails
 * whatever it declares, and a permitted block that grows a declaration fails too.
 */
const FORCED = /forced-colors\s*:\s*active/;
const INDICATOR = /^(outline|box-shadow)/;
const PERMITTED_FORCED = {
  '.ui-dropdown__chevron': {
    why: 'forced colours remove gradient images, so the chevron needs two system-colour borders. The mark is decorative and carries no focus indicator.',
    props: ['background', 'border-right', 'border-bottom'],
  },
  '.ui-dropdown__item:hover': {
    why: 'forced colours remove the quiet hover fill. A Highlight border restores pointer feedback, while reduced padding keeps the row and text in place.',
    props: ['border', 'padding'],
  },
  '.ui-dropdown__item.is-selected:not(.is-disabled), .ui-dropdown__item.is-selected:not(.is-disabled):hover:not(:focus-visible), .ui-dropdown__item.is-selected:not(.is-disabled).is-active': {
    why: 'forced colours remove the chosen row\'s tint, so the row takes Highlight and its tick '
      + 'HighlightText, also under the pointer and as the search cursor. A disabled chosen row '
      + 'takes no Highlight, so its GrayText label stays on Canvas. `:focus-visible` is '
      + 'there only inside :not(), to outrank the normal hover rule. It draws no outline or '
      + 'shadow, and the focused row keeps its ring. #888 #1106',
    props: ['background', 'color'],
  },
  '.ui-dropdown__item.is-selected:focus-visible': {
    why: 'the chosen row stands on Highlight, so the system Highlight ring would meet its ground. '
      + 'The focused row sets its ring to HighlightText, the pair\'s other half. Only the '
      + 'focused row sets them, so a control inside the row keeps its own ring. The row is in no '
      + 'scroll region of its own. #1018',
    props: ['--ring', '--ring-scroll'],
  },
  '.vopt:hover': {
    why: 'forced colours remove the quiet hover fill. A Highlight border restores pointer feedback, while reduced padding keeps the row and text in place.',
    props: ['border', 'padding'],
  },
  '.ui-dropdown__unread.ui-dot': {
    why: 'forced colours drop the accent of the unread row\'s dot, the mark beside its weight. '
      + 'It keeps its paint in the text colour. It takes no focus. #970',
    props: ['forced-color-adjust', 'background'],
  },
  '.amenu a.cur, .amenu a.cur:hover:not(:focus-visible)': {
    why: 'the account menu marks its current page with the shared selected fill alone, so '
      + 'forced colours repaint that fill as Highlight and HighlightText, at rest and under the '
      + 'pointer, as a nav row does. `:focus-visible` is there only inside :not(), to outrank the '
      + 'normal hover rule. It carries no outline or shadow and belongs to no scroll region. #877',
    props: ['forced-color-adjust', 'background', 'color', '--ring'],
  },
  '.ui-nav--side.is-collapsed .ui-nav__item:not(:has(.ui-nav__ic))::after, :where(.ui-app.is-collapsed) .ui-app__rail .ui-nav__item:not(:has(.ui-nav__ic))::after': {
    why: 'forced colours paint a background as the canvas, so a folded sub-row\'s dot vanished. '
      + 'Its fill comes back as a border in the text colour. It takes no focus. #843',
    props: ['box-sizing', 'background', 'border'],
  },
  '.ui-dropdown__sep': {
    why: 'forced colours remove the separator\'s background, so its 1px line comes back as a '
      + 'border and its height goes to 0 to keep the row in place. It takes no focus. #824',
    props: ['height', 'border-top'],
  },
  '.ui-toast__ring': {
    why: 'forced colours replace the ring\'s tone mix, so an undo notice\'s countdown ring takes ButtonText and keeps showing the time left. The ring is a graphic and carries no focus indicator. #888',
    props: ['color'],
  },
  '.ui-toast__ring-track': {
    why: 'forced colours keep the track\'s author mix, so the full circle behind the countdown arc takes GrayText and stays apart from the ButtonText arc. The track is a graphic and carries no focus indicator. #888',
    props: ['color'],
  },
  '.ui-table-scroll': {
    why: 'forced colours repaint transparent borders black. Canvas keeps reserved ring space light so the inward focus band remains distinct.',
    props: ['border-color'],
  },
  '.ui-app.is-collapsed .ui-app__rail .ui-nav__item:is(.is-active, .is-current):is(:hover, :focus-visible) > .ui-nav__label': {
    why: 'the rail\'s floating name for a selected row on hover or focus. It is the rail\'s own '
      + 'label, painted Canvas and CanvasText so it reads over the page. It carries no '
      + 'outline or shadow and replaces no ring, which the row keeps. Neither block touches '
      + 'a tab row or a scroll region.',
    props: ['forced-color-adjust', 'background', 'color', 'border-color'],
  },
  '.ui-check input:disabled, .ui-check input:disabled:is(:checked, :indeterminate), .ui-check input[type="checkbox"]:disabled:is(:checked, :indeterminate), .ui-table__selection input[type="checkbox"]:disabled, .ui-table__selection input[type="checkbox"]:disabled:is(:checked, :indeterminate)': {
    why: 'forced colours replace every fill, so an unavailable box keeps its edge only by naming '
      + 'GrayText. It is a border on a disabled box, takes no focus, and draws no outline or '
      + 'shadow. It touches no tab row or scroll region. #619',
    props: ['border-color'],
  },
  '.ui-check input[type="checkbox"]:disabled:is(:checked, :indeterminate)::after, .ui-table__selection input[type="checkbox"]:disabled:is(:checked, :indeterminate)::after': {
    why: 'the tick and the dash of an unavailable box are borders, so they take GrayText to match '
      + 'the box edge. It is a border on a disabled box, takes no focus, and draws no outline or '
      + 'shadow. It touches no tab row or scroll region. #619',
    props: ['border-color'],
  },
  '.ui-check:has(input:disabled), .ui-check-list--blocks > .ui-check:has(input:disabled)': {
    why: 'forced colours replace the disabled ink of an unavailable check label with CanvasText, '
      + 'so the label names GrayText to match its box. It is text ink on a disabled control, '
      + 'takes no focus, and draws no outline or shadow. It touches no tab row or scroll region. #1106',
    props: ['color'],
  },
  '.ui-check input[type="radio"]:disabled:checked::after': {
    why: 'forced colours drop the radio dot, which is a fill, so an unavailable radio names '
      + 'GrayText for it. It is a fill on a disabled control, takes no focus, and draws no '
      + 'outline or shadow. It touches no tab row or scroll region. #619',
    props: ['background'],
  },
  '.ui-check input[type="radio"]:enabled:checked::after': {
    why: 'forced colours drop the radio dot, which is a fill, so an available radio names '
      + 'CanvasText for it. It is a fill inside the box, replaces no ring, and draws no '
      + 'outline or shadow. It touches no tab row or scroll region. #619',
    props: ['background'],
  },
  '.dtsw a.cur': {
    why: 'the top bar\'s view switch marks its current view with the Segmented raised fill, so '
      + 'forced colours repaint that fill as Highlight and HighlightText, the way the Segmented '
      + 'control\'s own block does. It carries no outline or shadow and belongs to no scroll '
      + 'region. #429',
    props: ['forced-color-adjust', 'background', 'color', '--ring'],
  },
  '.ui-nav--tabs': {
    why: 'forced colours drop background images, so the row\'s rule comes back as a border '
      + 'and the last pixel of the bottom padding pays for it, with a border image that leaves '
      + 'the ring room bare at both ends. It answers no focus and '
      + 'belongs to no focused box: the row\'s own band is declared outside this mode and '
      + 'is a real outline the system repaints. #429',
    props: ['padding-bottom', 'border-bottom', 'border-image'],
  },
  '.ui-badge': {
    why: 'forced colours drop the chip\'s fill, so it would read as bold text beside other facts. '
      + 'A 1px CanvasText border keeps its shape, and the padding gives the pixel back. A badge '
      + 'takes no focus and belongs to no scroll region. #1044',
    props: ['border', 'padding'],
  },
  '.ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense) tbody tr:hover:not(:where(.ui-table__empty)):not(.is-target):not(:focus-visible) > :is(td, th)': {
    why: 'forced colours drop the hovered row\'s fill and its two background lines, so the row\'s cells '
      + 'take a CanvasText border above and below. A focused row is left out and keeps its ring, so the '
      + 'block draws no outline and no shadow and answers no focus. The padding gives the border its pixel back. #1065',
    props: ['--ui-hover-line', 'border-block', 'padding-top', 'padding-bottom'],
  },
  '.ui-meter': {
    why: 'forced colours drop the meter track\'s fill, so the length of the whole limit would not show. '
      + 'A 1px CanvasText border draws the track inside its own box. The meter takes no focus and '
      + 'belongs to no scroll region. #979',
    props: ['border'],
  },
  '.ui-meter__fill': {
    why: 'forced colours remove gradient images, so the share of the limit in use would vanish. '
      + 'The fill takes Highlight in place of its gradient. It takes no focus and belongs to no '
      + 'scroll region. #979',
    props: ['background'],
  },
  '.ui-avatar:not(.ui-avatar--empty)': {
    why: 'forced colours drop the mark\'s fill, so its letters would stand bare beside the name. '
      + 'A 1px CanvasText border keeps the round mark inside its fixed box. The mark takes no '
      + 'focus and belongs to no scroll region. #1044',
    props: ['border'],
  },
  ':root, :root[data-theme]': {
    why: 'forced colours paints an edge and the ring in one system colour, so a ring on a field edge or '
      + 'on the edge of a scroll region would add only 1px to it. The two offsets move the ring off that '
      + 'edge. The block sets only the offsets and draws no outline of its own.',
    props: ['--ring-field-offset', '--ring-scroll-offset'],
  },
  '.ui-coachmark__line, .ui-coachmark__line::before': {
    why: 'forced colours would repaint the accent line and its dot as the canvas, so nothing would point '
      + 'from the tip to its part. Both take CanvasText. They are decorative, take no focus and belong '
      + 'to no scroll region. #979',
    props: ['forced-color-adjust', 'background'],
  },
};

function emulateForcedColors(css) {
  const blocks = leafRules(css).filter((rule) => rule.at.some((prelude) => FORCED.test(prelude)));
  // Every block is flattened in, which is the proof each one is reachable.
  const flattened = blocks
    .map((rule) => `${rule.selector} { ${rule.decls.map((d) => `${d.prop}: ${d.value}`).join('; ')} }`);
  // A real outline needs no forced-colour correction.
  // A press or hover sign that keeps off the focus ring is the outline #1063 owes forced colours.
  const pressSigns = blocks.filter((rule) => PRESS_SIGN.test(rule.selector)
    && /:not\(:focus-visible\)/.test(rule.selector)
    && rule.decls.every((d) => /^outline(?:-offset)?$/.test(d.prop)));
  const indicators = blocks.filter((rule) => !pressSigns.includes(rule)
    && rule.decls.some((d) => INDICATOR.test(d.prop)));
  assert.equal(indicators.length, 0,
    'a forced-colors block touching a focus indicator was added or removed; a scroll '
    + 'region that needs one is a scroll region that has started delegating');
  // And every OTHER block is one this file has triaged, carrying only what it was
  // triaged for. A new block fails here whatever it declares — which is the half the
  // indicator count on its own could not say.
  // A selection mark with no :focus in its selector is on a selected element whether or
  // not anything has focus. The table lists every other block, a selected-and-focused one
  // included. checkForcedFocus reads only outline and box-shadow, so it does not police
  // these blocks: a border on a selected focused tab would pass it.
  const selection = /\.is-(?:active|current|selected)|\[aria-(?:pressed|selected)="true"\]/;
  const others = blocks.filter((rule) => !indicators.includes(rule) && !pressSigns.includes(rule)
    && !(selection.test(rule.selector) && !/:focus/.test(rule.selector)));
  const named = (rule) => rule.selector.replace(/\s+/g, ' ').trim();
  assert.deepEqual(
    others.map(named).sort(),
    Object.keys(PERMITTED_FORCED).sort(),
    'a forced-colors block that is not about a focus indicator was added or removed; '
    + 'triage it into PERMITTED_FORCED with the declarations it may carry, and say why',
  );
  for (const rule of others) {
    const { why, props } = PERMITTED_FORCED[named(rule)];
    assert.ok(why.length >= 80, `${rule.selector} needs the reason it is permitted in prose`);
    assert.deepEqual(rule.decls.map((d) => d.prop).sort(), [...props].sort(),
      `${named(rule)} no longer declares what it was permitted for; re-triage it`);
  }
  return [css.replace(/box-shadow\s*:[^;}]+/g, 'box-shadow: none'), ...flattened].join('\n');
}

function checkForcedColors(css, theme) {
  const win = stage(emulateForcedColors(css), theme, 'default');
  for (const { name, box } of SUBJECTS) {
    const el = win.document.querySelector(box);
    el.setAttribute('data-ui-state', 'focus-visible');
    assert.ok(quiet(win.getComputedStyle(el)),
      `${name}: forced colors leaves no box-shadow at all, so the outline is the only signal`);
    assert.ok(!bareOutline(win.getComputedStyle(el)),
      `${name}: ${box} declares no outline the system can repaint`);
    // And exactly one box does, counting the region and every box around it.
    const drawing = [el];
    for (let host = el.parentElement; host; host = host.parentElement) {
      if (!bareOutline(win.getComputedStyle(host))) drawing.push(host);
    }
    assert.equal(drawing.length, 1, `${name}: one focused region draws one indicator, not two`);
    el.removeAttribute('data-ui-state');
  }
  win.close();
}

for (const theme of ['light', 'dark']) {
  test(`a scroll region draws one indicator in forced colors: ${theme}`,
    () => checkForcedColors(source, theme));
}

// The narrowed count, proved to still fire: a region that starts delegating takes a
// forced-colors block that drops its own outline, which is a second indicator-bearing
// block whether or not any other block exists beside it.
test('rejects a second forced-colors block that drops a region\'s indicator', () => {
  const mutated = `${source}\n@media (forced-colors: active) {\n`
    + '  .ui-drawer__body:focus-visible { outline: none; }\n}\n';
  assert.throws(() => checkForcedColors(mutated, 'light'),
    /a forced-colors block touching a focus indicator was added or removed/);
});

// A press sign that does not step aside for the focus ring is a second indicator, so it is not
// let through by the press allowance.
test('rejects a press sign that can replace the focus ring', () => {
  for (const selector of ['.ui-btn:active', '.ui-dropdown__item.is-selected.is-active']) {
    const mutated = `${source}\n@media (forced-colors: active) {\n`
      + `  ${selector} { outline: 2px solid Highlight; }\n}\n`;
    assert.throws(() => checkForcedColors(mutated, 'light'),
      /a forced-colors block touching a focus indicator was added or removed/);
    assert.throws(() => checkForcedFocus(mutated), /replace the focus ring/);
  }
});

// The escape round r1's review found, now rejected. A card that grows a 3px border
// while a child is focused is a second indicator, and it names neither `outline` nor
// `box-shadow` — so the indicator count passes it and only the triage can refuse it.
test('rejects a forced-colors block nobody triaged', () => {
  const mutated = `${source}\n@media (forced-colors: active) {\n`
    + '  .ui-card:has(.ui-table-scroll:focus-visible) { border: 3px solid Highlight; }\n}\n';
  assert.throws(() => checkForcedColors(mutated, 'light'),
    /a forced-colors block that is not about a focus indicator was added or removed/);
});

// The other half of the triage: a permitted block is permitted for its declarations,
// not for its selector. The row's rule-restoring block growing a paint declaration is
// a change nobody read, so it fails rather than riding in on the selector.
test('rejects a permitted forced-colors block that grows a declaration', () => {
  const mutated = source.replace(
    '    border-bottom: var(--ui-tabs-rule) solid;',
    '    border-bottom: var(--ui-tabs-rule) solid;\n    background-color: Canvas;');
  assert.notEqual(mutated, source, 'the mutation found the declaration');
  assert.throws(() => checkForcedColors(mutated, 'light'),
    /no longer declares what it was permitted for/);
});

// And the anti-vacuity end of it: a table listing a block the sheets no longer carry
// would quietly stop checking anything, so a deleted block fails too.
test('rejects a triaged forced-colors block that has gone', () => {
  const mutated = source.replace(
    '  .ui-nav--tabs {\n    padding-bottom: calc(',
    '  .ui-nav--tabs-gone {\n    padding-bottom: calc(');
  assert.notEqual(mutated, source, 'the mutation found the rule');
  assert.throws(() => checkForcedColors(mutated, 'light'),
    /a forced-colors block that is not about a focus indicator was added or removed/);
});

// The defect that reading exists for, restored: give a region back a transparent
// outline and forced colors has nothing to repaint.
test('rejects a scroll region whose band forced colors cannot repaint', () => {
  const mutated = source.replace(
    '.ui-drawer__body:focus-visible { outline: var(--ring-scroll); outline-offset: var(--ring-scroll-offset); }',
    '.ui-drawer__body:focus-visible { outline: 2px solid transparent; box-shadow: var(--ring); }');
  assert.notEqual(mutated, source, 'the mutation found the rule');
  assert.throws(() => check(mutated, 'light', 'default'),
    /\.ui-drawer__body does not draw the shared band/);
});
