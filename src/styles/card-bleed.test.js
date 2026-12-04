/* Rule: a card and the parts in it keep one geometry in both themes, so nothing moves or
 * changes size when the theme changes (#900). The light theme keeps the dark theme's
 * spacing; only the paint differs — a light card draws no fill, edge or shadow.
 *
 * Before #900 the light card hung its side inset outside the column and sat its table flush
 * on the column edges, so every box moved when the theme changed. The light card now keeps
 * the dark card's 24px inset and no hang. A viewer bleeds by that inset. A card that frames
 * a row table is the exception (#1009): it has no side inset of its own and draws no fill,
 * edge or shadow in either theme. It hangs past the column by the band's reach and pads by
 * the same reach, so its text edge is the column's edge, the edge of the page content above
 * it. The table and its frame bleed by that reach, and their end cells give it back, so only
 * a row's band reaches past the column. Both themes alike.
 *
 * This gate builds the cascade of the shell, card, table and stat sheets at each width
 * and theme in JSDOM, with the shared reader of stories/lib/css-at-width.js, and lets JSDOM
 * resolve each custom property per element. It checks:
 * - a card's side inset is 24px in both themes at every width, and it never hangs past the
 *   column, except a card that frames a row table,
 * - a card that frames a row table or its frame pads by the band's reach and hangs past the
 *   column by the same reach, so its text edge is the column's edge, and it draws no fill
 *   or edge, in both themes. The shadow is the card's own: none in light, clear in dark,
 * - that table and its frame bleed by the reach, and their first column starts on the
 *   card's text edge, in both themes,
 * - a card that holds the skeleton of a row table has no side inset, hang, edge or fill, so
 *   the rows land on the skeleton's edge. A card that holds any other table skeleton keeps
 *   its 24px inset, as the dense or zebra table that comes does,
 * - their header rule leaves the bleed out: the end header cells draw it as a background
 *   that their padding holds in from the band's ends, and draw no bottom border. JSDOM
 *   drops a background-size with calc(), so the size is read from the declaration in
 *   table.css, and stories/table-card.test.js measures the drawn ends,
 * - a card that holds a row table keeps its 12px corners at the top, and a selected row's end
 *   cells take the same corner. A hovered row shares the selector, and JSDOM has no :hover,
 * - a viewer bleeds by the card's side inset in both themes,
 * - a stat tile keeps its box and does not hang, with a 24px side inset in both themes
 *   at every width.
 *
 * Limits: JSDOM has no layout, so the gate adds computed margins, borders and paddings,
 * and measures no box. The pointer queries are left out. The card is placed in the shell's
 * main area only. The boxes and the scroll width are measured in Chromium and recorded on
 * the pull request.
 *
 * why: docs/components.md#card
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { decomment, flatAt } from '../../stories/lib/css-at-width.js';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const TOKENS = read('../tokens/tokens.css');
const SHEETS = { layout: read('./layout.css'), card: read('./card.css'), table: read('./table.css'), stat: read('./stat.css') };
const WIDTHS = [390, 560, 561, 640, 720, 721, 1280];
const SKIP = ['(pointer: coarse)', 'not (pointer: coarse)'];
const SPACE_6 = Number(/--space-6:\s*(\d+)px/.exec(TOKENS)[1]);

const px = (value) => {
  const floor = /^clamp\(\s*(-?[\d.]+)px/.exec(value);
  if (floor) return Number(floor[1]);
  const plain = /^(-?[\d.]+)px$/.exec(value);
  return plain ? Number(plain[1]) : NaN;
};

const ROWS = '<thead><tr><th>Campaign</th><th>Clicks</th></tr></thead><tbody><tr><td>Demo</td><td>12</td></tr>'
  + '<tr class="picked"><td class="ui-table__selection"><input type="checkbox" checked></td><td>7</td></tr></tbody>';
const PAGE = `<div class="ui-app"><main class="ui-app__main"><h1>Campaigns</h1>
  <section class="ui-card" id="rows"><table class="ui-table ui-table--hover">${ROWS}</table></section>
  <section class="ui-card" id="frame"><div class="ui-table-scroll"><table class="ui-table ui-table--hover">${ROWS}</table></div></section>
  <section class="ui-card" id="dense"><div class="ui-table-scroll"><table class="ui-table ui-table--hover ui-table--dense">${ROWS}</table></div></section>
  <section class="ui-card" id="skel"><div class="ui-skel ui-skel--table ui-skel--rows"></div></section>
  <section class="ui-card" id="skeldense"><div class="ui-skel ui-skel--table"></div></section>
  <section class="ui-card" id="viewer"><div class="ui-card__viewer"><div class="ui-toolbar"></div></div></section>
  <div class="ui-stats ui-stats--tiles"><div class="ui-stats__list"><div class="ui-stat ui-card" id="tile">12</div></div></div>
</main></div>`;

/** The margin, border and padding of one side of an element, in px. */
function side(getComputedStyle, el, end) {
  const s = getComputedStyle(el);
  return { margin: px(s[`margin${end}`]), border: px(s[`border${end}Width`]), padding: px(s[`padding${end}`]) };
}

/** Every finding for the sheets in both themes at each width, and the count of cases read. */
export function checkBleed(sheets = SHEETS, widths = WIDTHS) {
  const problems = [];
  let measured = 0;
  for (const theme of ['light', 'dark']) for (const width of widths) {
    const css = [TOKENS, ...Object.values(sheets)].map((sheet) => flatAt(sheet, width, SKIP)).join('\n');
    const dom = new JSDOM(`<!doctype html><html data-theme="${theme}"><head><style>${css}</style></head><body>${PAGE}</body></html>`);
    try {
      const { document, getComputedStyle } = dom.window;
      const at = (what) => `${theme} ${width}px ${what}`;
      for (const id of ['rows', 'frame', 'dense', 'skel', 'skeldense', 'viewer']) {
        const card = document.getElementById(id);
        const part = card.firstElementChild;
        const c = side(getComputedStyle, card, 'Left');
        const bleed = -side(getComputedStyle, part, 'Left').margin;
        const hang = -c.margin;
        if (![hang, c.padding, bleed].every(Number.isFinite)) { problems.push(at(`#${id}: a value does not resolve to px`)); continue; }
        // The one geometry in both themes, so nothing moves when the theme changes (#900).
        if (!['rows', 'frame', 'skel'].includes(id) && c.padding !== SPACE_6) problems.push(at(`#${id}: the side inset moved to ${c.padding}px`));
        if (!['rows', 'frame'].includes(id) && hang !== 0) problems.push(at(`#${id}: the card hangs ${hang}px past the column`));
        // The skeleton of a row table keeps the table's edge, with no inset and no paint (#1009).
        if (id === 'skel') {
          const cs = getComputedStyle(card);
          if (c.padding !== 0 || hang !== 0 || c.border !== 0 || !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor)) {
            problems.push(at(`#skel: the skeleton's card pads ${c.padding}px, hangs ${hang}px, edges ${c.border}px and fills ${cs.backgroundColor}`));
          }
        }
        if (['rows', 'frame'].includes(id)) {
          // The card has no inset of its own: its text edge is the column's edge, the edge of
          // the page content above it (#1009).
          const off = c.border + c.padding - hang;
          if (off !== 0) problems.push(at(`#${id}: the card's text edge sits ${off}px off the page's content edge`));
          // It draws no fill, edge or shadow, so the band that hangs past it crosses no edge.
          const cs = getComputedStyle(card);
          if (!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor)) problems.push(at(`#${id}: the card draws a fill`));
          if (c.border !== 0) problems.push(at(`#${id}: the card draws an edge`));
          // The band reaches past the column by the card's padding, the reach.
          if (!(bleed > 0 && bleed === c.padding)) problems.push(at(`#${id}: the part bleeds ${bleed}px through a ${c.padding}px side inset`));
          // The end cell, and the frame's side band, give the bleed back to the text edge.
          const given = side(getComputedStyle, card.querySelector('th'), 'Left').padding + (id === 'frame' ? side(getComputedStyle, part, 'Left').border : 0);
          if (given !== bleed) problems.push(at(`#${id}: the first column sits ${bleed - given}px off the card's text edge`));
          // The header rule starts on the text edge, so only a band reaches past it (#1009).
          const th = getComputedStyle(card.querySelector('th'));
          const inset = !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(th.borderBottomColor) || !/linear-gradient/.test(th.backgroundImage)
            || th.backgroundRepeat !== 'no-repeat';
          // JSDOM drops a calc() size, so the end cells' size is read from the sheet text.
          const sized = [...decomment(sheets.table).matchAll(/([^{}]*thead th:is\(:first-child, :last-child\)[^{}]*)\{([^{}]*)\}/g)]
            .some((m) => /background-size:\s*calc\(100% - var\(--cell-edge\)\) 1px/.test(m[2]));
          if (inset || !sized) problems.push(at(`#${id}: the header rule runs past the card's text edge`));
          // The card's top corners and the band's rounded ends (#1009).
          const radius = getComputedStyle(card).getPropertyValue('--radius-md').trim();
          const top = [getComputedStyle(card).borderTopLeftRadius, getComputedStyle(card).borderTopRightRadius];
          if (top.some((r) => r !== radius)) problems.push(at(`#${id}: the card's top corners are ${top.join(' and ')}`));
          const picked = card.querySelector('tr.picked');
          const ends = [getComputedStyle(picked.firstElementChild).borderTopLeftRadius, getComputedStyle(picked.lastElementChild).borderBottomRightRadius];
          if (ends.some((r) => r !== radius)) problems.push(at(`#${id}: the selected row's band ends are ${ends.join(' and ')}`));
        }
        if (id === 'viewer' && bleed !== c.padding) problems.push(at(`#viewer: the viewer bleeds ${bleed}px through a ${c.padding}px side inset`));
        measured += 1;
      }
      // A tile keeps its own 24px inset in both themes at every width (#900).
      const tile = side(getComputedStyle, document.getElementById('tile'), 'Left');
      if (tile.padding !== SPACE_6 || tile.margin !== 0) problems.push(at(`#tile: the tile pads ${tile.padding}px and hangs ${-tile.margin}px`));
      measured += 1;
    } finally { dom.window.close(); }
  }
  return { problems, measured };
}

test('a card and its parts keep one geometry in both themes, so a theme change moves nothing', () => {
  const { problems, measured } = checkBleed();
  assert.deepEqual(problems, []);
  assert.equal(measured, 2 * WIDTHS.length * 7, 'every theme, width and part must be measured');
});

test('the bleed check rejects the hangs, bleeds and insets of 0.190.0', () => {
  const swap = (sheet, from, to) => {
    const next = SHEETS[sheet].replaceAll(from, to);
    assert.notEqual(next, SHEETS[sheet], `the mutation edits ${sheet}.css: ${from}`);
    return { ...SHEETS, [sheet]: next };
  };
  const cases = [
    // A light card that hangs again steals the column and moves its box off the dark theme's.
    ['the light hang', swap('card', 'box-shadow: none;\n}', 'box-shadow: none;\n  margin-inline: calc(-1 * var(--ui-card-inset));\n}'), 'light 390px #dense: the card hangs', 390],
    // A light card whose side inset shrinks moves the text off the dark theme's edge.
    ['the light inset', swap('card', 'box-shadow: none;\n}', 'box-shadow: none;\n  padding-inline: var(--space-4);\n}'), 'light 390px #dense: the side inset moved to 16px', 390],
    // A table that stops bleeding leaves the card's side band empty in both themes.
    ['the table bleed', swap('table', 'margin-inline: calc(-1 * var(--ui-table-reach));', 'margin-inline: 0;'), '#rows: the part bleeds 0px', 390],
    // A table card that keeps the 24px inset again sets its text inside the page's edge, as
    // option B of #1009 did.
    ['the inset table card', swap('table', '  padding-inline: var(--ui-table-reach);\n  margin-inline', '  padding-inline: var(--space-6);\n  margin-inline'), "#rows: the card's text edge sits 8px off the page's content edge", 1280],
    // A table card that stops hanging sets its text inside the page's edge by the reach.
    ['the table card hang', swap('table', '  margin-inline: calc(-1 * var(--ui-table-reach));\n  background: transparent;', '  margin-inline: 0;\n  background: transparent;'), "#rows: the card's text edge sits 16px off the page's content edge", 1280],
    // A dark table card that draws its fill or its edge again puts an edge under the band.
    ['the table card fill', swap('table', '  background: transparent;\n  border-width: 0;', '  background: var(--surface);\n  border-width: 0;'), 'dark 1280px #frame: the card draws a fill', 1280],
    ['the table card edge', swap('table', '  border-width: 0;\n}', '  border-width: 1px;\n}'), 'dark 1280px #rows: the card draws an edge', 1280],
    // End cells that keep the old 24px push the columns off the card's text edge.
    ['the end cell', swap('table', '{ --cell-edge: var(--cell-gap); }', '{ --cell-edge: var(--space-6); }'), "#rows: the first column sits -8px off the card's text edge", 1280],
    // A header rule drawn as the cell's border again runs to the band's ends.
    ['the header rule', swap('table', '  border-bottom-color: transparent;\n  background-image: linear-gradient(var(--border), var(--border));', '  background-image: none;'), "#rows: the header rule runs past the card's text edge", 1280],
    // The square top of #850, put back.
    ['the square top', swap('card', 'difference. */', 'difference. */\n.ui-card:has(> .ui-table), .ui-card:has(> .ui-table-scroll) { border-top-left-radius: 0; border-top-right-radius: 0; }'), "#rows: the card's top corners are 0px and 0px", 1280],
    // A band whose ends square off again.
    ['the band ends', swap('table', '  border-start-start-radius: var(--radius-md);\n  border-end-start-radius: var(--radius-md);', '  border-start-start-radius: 0;\n  border-end-start-radius: 0;'), "#frame: the selected row's band ends are 0px", 1280],
    // An inset rule whose background fills the cell again runs to the band's ends.
    ['the header rule size', swap('table', '  background-size: calc(100% - var(--cell-edge)) 1px;', '  background-size: 100% 1px;'), "#rows: the header rule runs past the card's text edge", 1280],
    // A skeleton card that keeps its inset moves the text 24px when the rows land.
    ['the skeleton inset', swap('table', '  padding-inline: 0;\n  background: transparent;', '  background: transparent;'), '#skel: the skeleton\'s card pads 24px', 1280],
    // A card that lays every table skeleton flat moves a dense table's text 24px when its rows
    // land, and draws the dark box only then (#1009).
    ['the flat dense skeleton', swap('table', ':has(> .ui-skel--table.ui-skel--rows)', ':has(> .ui-skel--table)'), '#skeldense: the side inset moved to 0px', 1280],
    // A viewer that stops bleeding does the same.
    ['the viewer bleed', swap('card', 'margin: var(--space-4) calc(-1 * var(--ui-card-inset)) 0;', 'margin: var(--space-4) 0 0;'), '#viewer: the viewer bleeds 0px', 390],
    // A light tile that narrows moves its text off the tile's 24px box.
    ['the tile inset', swap('stat', '--ui-card-inset: var(--ui-tile-inset, var(--space-6));', '--ui-card-inset: var(--ui-tile-inset, var(--space-4));'), '#tile: the tile pads 16px', 640],
    // A phone tile that pads 16px again moves its label 8px off the dark theme's box.
    ['the phone tile inset', swap('card', 'difference. */', 'difference. */\n@media (max-width: 560px) {\n  :root[data-theme="light"] .ui-stats--tiles { --ui-tile-inset: var(--space-4); }\n}'), '#tile: the tile pads 16px', 390],
  ];
  for (const [name, sheets, says, width] of cases) {
    const { problems } = checkBleed(sheets, [width]);
    assert.ok(problems.some((p) => p.includes(says)), `${name} must be rejected, found: ${problems.join('; ') || 'nothing'}`);
  }
});
