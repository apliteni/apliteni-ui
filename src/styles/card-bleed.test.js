/* Rule: a card and the parts in it keep one geometry in both themes, so nothing moves or
 * changes size when the theme changes (#900). A plain card draws its fill and its edge in
 * both themes. 0.190.0 took the light card's box away and kept its inset (#987). A flat
 * card draws no box and keeps no inset, so its text and its table start on the column edge.
 *
 * Before #900 the light card hung its side inset outside the column and sat its table flush
 * on the column edges, so every box moved when the theme changed. The light card now keeps
 * the dark card's 24px inset and no hang, and a row table, its frame and a viewer bleed by
 * that inset in both themes alike. A flat card that frames a row table hangs past the column
 * by the band's reach and pads by the same reach, so its text edge is the column's edge. Its
 * table and frame bleed by that reach, and their end cells give it back, so only a row's band
 * reaches past the column (#1009). The kit makes a table card flat only when the app marks it
 * flat (owner, r84).
 *
 * This gate builds the cascade of the shell, card, table and stat sheets at each width
 * and theme in JSDOM, with the shared reader of stories/lib/css-at-width.js, and lets JSDOM
 * resolve each custom property per element. It checks:
 * - a card's side inset is 24px in both themes at every width,
 * - a card never hangs past the column, in either theme, except a flat card that frames a
 *   row table, which hangs by the reach and pads by it,
 * - a row table and its frame bleed by the card's side inset in both themes,
 * - a viewer bleeds by the card's side inset in both themes,
 * - a stat tile keeps its box and does not hang, with a 24px side inset in both themes
 *   at every width,
 * - a plain card paints a fill and a 1px edge that are not transparent, in both themes, also
 *   when it holds a row table,
 * - a flat card paints no fill, edge or shadow, keeps no inset, and does not hang, in both
 *   themes, also with `pad-sm` or `pad-lg`,
 * - in a flat card, a row table and its frame keep the card's height and put the first
 *   column's text on the column edge, in both themes, and so does a setting row's label,
 * - in a flat card, a row table and its frame bleed by the reach, and their header rule leaves
 *   the bleed out: the end header cells draw it as a background that their padding holds in
 *   from the band's ends, and draw no bottom border. JSDOM drops a background-size with
 *   calc(), so the size is read from the declaration in table.css,
 * - a card that holds a row table keeps its 12px corners at the top, and in a flat card a
 *   selected or hovered row's end cells take the same corner. A hovered row's end cells draw
 *   its rules round that corner, and its rules run under a cell's border. The hovered row
 *   paints no ground of its own, and while a pinned frame holds the ring, the clip of its
 *   first cell keeps the round start. JSDOM has no :hover or :focus-visible, so the gate
 *   reads each in table.css as a class,
 * - the soft line of `.ui-hairline` draws only on a light block with no box, such as a
 *   flat card, and never in a boxed card or in dark.
 *
 * Limits: JSDOM has no layout, so the gate adds computed margins, borders and paddings,
 * and measures no box. It reads the computed colours, not the pixels, so it does not
 * measure the edge's contrast against the page. The pointer queries are left out. The card is placed in the shell's
 * main area only. The boxes and the scroll width are measured in Chromium and recorded on
 * the pull request.
 *
 * why: docs/components/content-and-status.md#card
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
  + '<tr class="picked"><td class="ui-table__selection"><input type="checkbox" checked></td><td>7</td></tr>'
  + '<tr class="hovered"><td class="ui-table__selection"><input type="checkbox"></td><td>3</td></tr></tbody>';
const PAGE = `<div class="ui-app"><main class="ui-app__main"><h1>Campaigns</h1>
  <section class="ui-card" id="rows"><table class="ui-table ui-table--hover">${ROWS}</table></section>
  <section class="ui-card" id="frame"><div class="ui-table-scroll"><table class="ui-table ui-table--hover">${ROWS}</table></div></section>
  <section class="ui-card" id="dense"><div class="ui-table-scroll"><table class="ui-table ui-table--hover ui-table--dense">${ROWS}</table></div></section>
  <section class="ui-card" id="busy"><div class="ui-busy"><span class="ui-sr">Rows loaded</span><div class="ui-busy__body"><div class="ui-table-scroll"><table class="ui-table ui-table--hover">${ROWS}</table></div></div></div></section>
  <section class="ui-card" id="viewer"><div class="ui-card__viewer"><div class="ui-toolbar"></div></div></section>
  <section class="ui-card ui-card--flat" id="flat"><table class="ui-table ui-table--hover">${ROWS}</table></section>
  <section class="ui-card ui-card--flat" id="flat-frame"><div class="ui-table-scroll"><table class="ui-table ui-table--hover">${ROWS}</table></div></section>
  <section class="ui-card ui-card--flat" id="flat-run"><table class="ui-table ui-table--hover"><thead><tr><th>Campaign</th><th>Clicks</th></tr></thead><tbody><tr class="run-a"><td class="ui-table__selection"><input type="checkbox" checked></td><td>7</td></tr><tr class="run-b"><td class="ui-table__selection"><input type="checkbox" checked></td><td>3</td></tr></tbody></table></section>
  <section class="ui-card ui-card--flat" id="flat-busy"><div class="ui-busy"><span class="ui-sr">Rows loaded</span><div class="ui-busy__body"><div class="ui-table-scroll"><table class="ui-table ui-table--hover">${ROWS}</table></div></div></div></section>
  <section class="ui-card" id="busy-titled"><h2 class="ui-card__title">Campaigns</h2><div class="ui-busy"><span class="ui-sr">Rows loaded</span><div class="ui-busy__body"><div class="ui-table-scroll"><table class="ui-table ui-table--hover">${ROWS}</table></div></div></div></section>
  <section class="ui-card ui-card--flat" id="flat-ring"><div class="ui-table-scroll ringed"><table class="ui-table ui-table--hover ui-table--pinned">${ROWS}</table></div></section>
  <section class="ui-card ui-card--flat ui-card--pad-sm" id="flat-sm"><table class="ui-table ui-table--hover">${ROWS}</table></section>
  <section class="ui-card ui-card--flat" id="flat-row"><div class="ui-card__row"><div>Weekly summary</div></div></section>
  <section class="ui-card ui-hairline" id="closing">Revoke access</section>
  <section class="ui-card ui-card--flat ui-hairline" id="flat-closing">Revoke access</section>
  <section class="ui-card ui-card--flat ui-card--pad-lg" id="flat-lg"><table class="ui-table ui-table--hover">${ROWS}</table></section>
  <div class="ui-stats ui-stats--tiles"><div class="ui-stats__list"><div class="ui-stat ui-card" id="tile">12</div></div></div>
</main></div>`;

/** The margin, border and padding of one side of an element, in px. */
function side(getComputedStyle, el, end) {
  const s = getComputedStyle(el);
  return { margin: px(s[`margin${end}`]), border: px(s[`border${end}Width`]), padding: px(s[`padding${end}`]) };
}

const framed = (card) => card.querySelector(':scope > .ui-busy > .ui-busy__body > *') ?? card.firstElementChild;

/** True when a computed colour paints nothing: transparent, or an alpha of 0. */
const clear = (colour) => /^rgba\(0, 0, 0, 0\)$|^transparent$|\/\s*0\)$/.test(colour);

/** Every finding for the sheets in both themes at each width, and the count of cases read. */
export function checkBleed(given = SHEETS, widths = WIDTHS) {
  const sheets = { ...given, table: given.table.replaceAll(':hover', '.hovered').replaceAll(':focus-visible', '.ringed') };
  const problems = [];
  let measured = 0;
  for (const theme of ['light', 'dark']) for (const width of widths) {
    const css = [TOKENS, ...Object.values(sheets)].map((sheet) => flatAt(sheet, width, SKIP)).join('\n');
    const dom = new JSDOM(`<!doctype html><html data-theme="${theme}"><head><style>${css}</style></head><body>${PAGE}</body></html>`);
    try {
      const { document, getComputedStyle } = dom.window;
      const at = (what) => `${theme} ${width}px ${what}`;
      const radius = getComputedStyle(document.documentElement).getPropertyValue('--radius-md').trim();
      for (const id of ['rows', 'frame', 'busy', 'dense', 'viewer']) {
        const card = document.getElementById(id);
        const part = framed(card);
        const c = side(getComputedStyle, card, 'Left');
        const bleed = -side(getComputedStyle, part, 'Left').margin;
        const hang = -c.margin;
        if (![hang, c.padding, bleed].every(Number.isFinite)) { problems.push(at(`#${id}: a value does not resolve to px`)); continue; }
        // The one geometry in both themes, so nothing moves when the theme changes (#900).
        if (c.padding !== SPACE_6) problems.push(at(`#${id}: the side inset moved to ${c.padding}px`));
        if (hang !== 0) problems.push(at(`#${id}: the card hangs ${hang}px past the column`));
        if (['rows', 'frame', 'busy'].includes(id) && bleed !== c.padding) problems.push(at(`#${id}: the part bleeds ${bleed}px through a ${c.padding}px side inset`));
        if (id === 'viewer' && bleed !== c.padding) problems.push(at(`#viewer: the viewer bleeds ${bleed}px through a ${c.padding}px side inset`));
        measured += 1;
      }
      // A flat card that frames a row table hangs by the reach and pads by it, so its text edge
      // is the column's edge, and only a row's band reaches past it (#1009).
      for (const id of ['flat', 'flat-frame', 'flat-busy']) {
        const card = document.getElementById(id);
        const part = framed(card);
        const c = side(getComputedStyle, card, 'Left');
        const bleed = -side(getComputedStyle, part, 'Left').margin;
        const hang = -c.margin;
        if (c.border + c.padding - hang !== 0) problems.push(at(`#${id}: the card's text edge sits ${c.border + c.padding - hang}px off the page's content edge`));
        if (!(bleed > 0 && bleed === c.padding)) problems.push(at(`#${id}: the part bleeds ${bleed}px through a ${c.padding}px reach`));
        // The end cell, and the frame's side band, give the bleed back to the text edge.
        const given = side(getComputedStyle, card.querySelector('th'), 'Left').padding + (part.classList.contains('ui-table-scroll') ? side(getComputedStyle, part, 'Left').border : 0);
        if (given !== bleed) problems.push(at(`#${id}: the first column sits ${bleed - given}px off the card's text edge`));
        // The header rule starts on the text edge, so only a band reaches past it.
        const th = getComputedStyle(card.querySelector('th'));
        const inset = !clear(th.borderBottomColor) || !/linear-gradient/.test(th.backgroundImage) || th.backgroundRepeat !== 'no-repeat';
        // JSDOM drops a calc() size, so the end cells' size is read from the sheet text.
        const sized = [...decomment(sheets.table).matchAll(/([^{}]*thead th:is\(:first-child, :last-child\)[^{}]*)\{([^{}]*)\}/g)]
          .some((m) => /background-size:\s*calc\(100% - var\(--cell-edge\)\) 1px/.test(m[2]));
        if (inset || !sized) problems.push(at(`#${id}: the header rule runs past the card's text edge`));
        const picked = card.querySelector('tr.picked');
        const ends = [getComputedStyle(picked.firstElementChild).borderTopLeftRadius, getComputedStyle(picked.lastElementChild).borderBottomRightRadius];
        if (ends.some((r) => r !== radius)) problems.push(at(`#${id}: the selected row's band ends are ${ends.join(' and ')}`));
        const hovered = [...card.querySelector('tr.hovered').children].map((cell) => getComputedStyle(cell));
        const hoverEnds = [hovered[0].borderTopLeftRadius, hovered[0].borderBottomLeftRadius, hovered[1].borderTopRightRadius, hovered[1].borderBottomRightRadius];
        if (hoverEnds.some((r) => r !== radius)) problems.push(at(`#${id}: the hovered row's band ends are ${hoverEnds.join(' and ')}`));
        if (hovered.some((cell) => (cell.backgroundImage.match(/radial-gradient/g) || []).length !== 2)) problems.push(at(`#${id}: the hovered row's rules stop short of its round ends`));
        if (hovered.some((cell) => cell.backgroundOrigin !== 'border-box')) problems.push(at(`#${id}: the hovered row's rules break at a cell's border`));
        if (!clear(getComputedStyle(card.querySelector('tr.hovered')).backgroundColor)) problems.push(at(`#${id}: the hovered row's own ground shows behind its round ends`));
      }
      // Adjacent selected rows read as one block: only its outer corners round (#1140).
      const corners = (cls) => { const row = document.querySelector(`#flat-run tr.${cls}`); const [first, last] = [getComputedStyle(row.firstElementChild), getComputedStyle(row.lastElementChild)];
        return [first.borderTopLeftRadius, last.borderTopRightRadius, first.borderBottomLeftRadius, last.borderBottomRightRadius]; };
      const block = [...corners('run-a'), ...corners('run-b')].join(' ');
      const solid = [radius, radius, '0px', '0px', '0px', '0px', radius, radius].join(' ');
      if (block !== solid) problems.push(at(`#flat-run: the selected block's corners are ${block}, not ${solid}`));
      const ringed = getComputedStyle(document.querySelector('#flat-ring tr.hovered').firstElementChild).clipPath;
      if (!/^inset\(.* round /.test(ringed)) problems.push(at(`#flat-ring: the ring's clip cuts the hovered row's round start square, as ${ringed}`));
      // A card that holds a row table keeps its 12px corners at the top, plain or flat (#1009).
      const edges = (id) => { const cs = getComputedStyle(framed(document.getElementById(id))); return [cs.marginTop, cs.marginBottom, cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius]; };
      for (const [direct, busy] of [['frame', 'busy'], ['flat-frame', 'flat-busy']]) {
        if (direct === 'frame' && edges(direct)[1] === '0px') problems.push(at(`#${direct}: the frame stops short of the card's bottom edge`));
        if (edges(busy).join() !== edges(direct).join()) problems.push(at(`#${busy}: the frame's top, bottom and corners are ${edges(busy).join(' ')}, not ${edges(direct).join(' ')} as in #${direct}`));
      }
      const titled = edges('busy-titled');
      if (titled.slice(0, 1).concat(titled.slice(2, 4)).some((v) => v !== '0px')) problems.push(at(`#busy-titled: a frame under the title moves up or rounds its top, as ${titled.join(' ')}`));
      for (const id of ['rows', 'frame', 'flat', 'flat-frame']) {
        const cs = getComputedStyle(document.getElementById(id));
        const top = [cs.borderTopLeftRadius, cs.borderTopRightRadius];
        if (top.some((r) => r !== radius)) problems.push(at(`#${id}: the card's top corners are ${top.join(' and ')}`));
      }
      // A tile keeps its own 24px inset in both themes at every width (#900).
      const tile = side(getComputedStyle, document.getElementById('tile'), 'Left');
      if (tile.padding !== SPACE_6 || tile.margin !== 0) problems.push(at(`#tile: the tile pads ${tile.padding}px and hangs ${-tile.margin}px`));
      measured += 1;
      // A plain card keeps its box as the default in both themes. 0.190.0 dropped it in light (#987).
      // It keeps it when it holds a row table too: only the app makes a card flat (owner, r84, #1009).
      const plain = getComputedStyle(document.getElementById('rows'));
      if (clear(plain.backgroundColor)) problems.push(at('#rows: the card paints no fill'));
      if (plain.borderLeftWidth !== '1px' || plain.borderLeftStyle !== 'solid' || clear(plain.borderLeftColor)) problems.push(at('#rows: the card draws no edge'));
      measured += 1;
      // A flat card has no visible edge, so it keeps no inset and its text starts on the column edge.
      // A padding modifier does not give the inset back (#987).
      for (const id of ['flat', 'flat-frame', 'flat-sm', 'flat-lg']) {
        const flatCard = document.getElementById(id);
        const flat = getComputedStyle(flatCard);
        if (!clear(flat.backgroundColor) || flat.boxShadow !== 'none') problems.push(at(`#${id}: the flat card paints a fill or a shadow`));
        const ends = ['Left', 'Right', 'Top', 'Bottom'].map((end) => side(getComputedStyle, flatCard, end));
        const off = ends.map((e) => e.margin + e.border + e.padding);
        if (off.some((value) => value !== 0)) problems.push(at(`#${id}: the text stands ${off.join('/')}px off the card's edges`));
        // The table, or its frame and band, starts on the column edge and keeps the card's height.
        const part = side(getComputedStyle, flatCard.firstElementChild, 'Left');
        const cell = side(getComputedStyle, flatCard.querySelector('th'), 'Left');
        const text = part.margin + part.border + cell.padding;
        if (text !== 0) problems.push(at(`#${id}: the first column's text stands ${text}px off the column edge`));
        const block = ['Top', 'Bottom'].map((end) => side(getComputedStyle, flatCard.firstElementChild, end).margin);
        if (block.some((value) => value !== 0)) problems.push(at(`#${id}: the table hangs ${block.map((v) => -v).join('/')}px out of the card's height`));
        measured += 1;
      }
      // A setting row's label in a flat card starts on the column edge too (#987).
      // The card's own edge and inset count too, as the only flat card here with no row table (#1009).
      const rowEdge = side(getComputedStyle, document.querySelector('#flat-row .ui-card__row'), 'Left');
      const rowCard = side(getComputedStyle, document.getElementById('flat-row'), 'Left');
      const label = rowCard.margin + rowCard.border + rowCard.padding + rowEdge.padding + rowEdge.margin;
      if (label !== 0) problems.push(at(`#flat-row: the row label stands ${label}px off the column edge`));
      const rowPaint = getComputedStyle(document.getElementById('flat-row'));
      if (!clear(rowPaint.backgroundColor) || rowPaint.boxShadow !== 'none') problems.push(at('#flat-row: the flat card paints a fill or a shadow'));
      // The soft line draws on a light block with no box, never inside a boxed card (#987).
      const line = (id) => getComputedStyle(document.getElementById(id), '::before').borderTopWidth === '1px';
      const wants = { closing: false, 'flat-closing': theme === 'light' };
      for (const [id, want] of Object.entries(wants)) {
        if (line(id) !== want) problems.push(at(`#${id}: the soft line ${want ? 'is missing' : 'draws inside the card'}`));
      }
      measured += 1;
    } finally { dom.window.close(); }
  }
  return { problems, measured };
}

test('a card and its parts keep one geometry in both themes, so a theme change moves nothing', () => {
  const { problems, measured } = checkBleed();
  assert.deepEqual(problems, []);
  assert.equal(measured, 2 * WIDTHS.length * 12, 'every theme, width and part must be measured');
});

test('the bleed check rejects the hangs, bleeds, insets and lost box of 0.190.0', () => {
  // The light theme has no card rule of its own now, so a mutation adds one before the flat card.
  const LIGHT = '.ui-card--flat {';
  const light = (body) => `:root[data-theme="light"] .ui-card { ${body} }\n${LIGHT}`;
  const swap = (sheet, from, to) => {
    const next = SHEETS[sheet].replaceAll(from, to);
    assert.notEqual(next, SHEETS[sheet], `the mutation edits ${sheet}.css: ${from}`);
    return { ...SHEETS, [sheet]: next };
  };
  const cases = [
    // A light card that hangs again steals the column and moves its box off the dark theme's.
    ['the light hang', swap('card', LIGHT, light('margin-inline: calc(-1 * var(--ui-card-inset));')), 'light 390px #rows: the card hangs', 390],
    // A light card whose side inset shrinks moves the text off the dark theme's edge.
    ['the light inset', swap('card', LIGHT, light('padding-inline: var(--space-4);')), 'light 390px #rows: the side inset moved to 16px', 390],
    // A table that stops bleeding leaves the card's side band empty in both themes.
    ['the table bleed', swap('table', '  margin-inline: calc(-1 * var(--ui-card-inset));\n}', '  margin-inline: 0;\n}'), '#rows: the part bleeds 0px', 390],
    // The kit rule of option A: every card that frames a row table goes flat. The owner refused
    // it in r84 (#1009), so a plain card with a row table loses no inset.
    ['the kit flat table card', swap('table', '.ui-card.ui-card--flat:not(.ui-card--accent)', '.ui-card:not(.ui-card--accent)'), 'dark 1280px #rows: the card paints no fill', 1280],
    // A flat table card that pads by the 24px inset sets its text inside the page's edge.
    ['the inset table card', swap('table', '  padding-inline: var(--ui-table-reach);\n  margin-inline', '  padding-inline: var(--space-6);\n  margin-inline'), "#flat: the card's text edge sits 8px off the page's content edge", 1280],
    // A flat table card that stops hanging sets its text inside the page's edge by the reach.
    ['the table card hang', swap('table', '  margin-inline: calc(-1 * var(--ui-table-reach));\n  background', '  margin-inline: 0;\n  background'), "#flat: the card's text edge sits 16px off the page's content edge", 1280],
    // A flat table that stops bleeding by the reach leaves the band short of the card's side.
    ['the flat table bleed', swap('table', '  width: calc(100% + 2 * var(--ui-table-reach));\n  margin-inline: calc(-1 * var(--ui-table-reach));\n}', '  width: auto;\n}'), '#flat: the part bleeds 0px', 1280],
    // End cells that keep the old 24px push the columns off the card's text edge.
    ['the end cell', swap('table', '.ui-card--flat > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense) { --cell-edge: var(--cell-gap); }', '.ui-card--flat > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense) { --cell-edge: var(--space-6); }'), "#flat: the first column sits -8px off the card's text edge", 1280],
    // A header rule drawn as the cell's border again runs to the band's ends.
    ['the header rule', swap('table', '  border-bottom-color: transparent;\n  background-image: linear-gradient(var(--border), var(--border));', '  background-image: none;'), "#flat: the header rule runs past the card's text edge", 1280],
    // The square top of #850, put back.
    ['the square top', swap('card', LIGHT, '.ui-card:has(> .ui-table), .ui-card:has(> .ui-table-scroll) { border-top-left-radius: 0; border-top-right-radius: 0; }\n' + LIGHT), "#rows: the card's top corners are 0px and 0px", 1280],
    // A band whose ends square off again.
    // Adjacent selected rows that each round again break the block into cards (#1140).
    ['the selected block', swap('table', '  border-start-start-radius: 0;\n  border-start-end-radius: 0;', '  border-start-start-radius: var(--radius-md);\n  border-start-end-radius: var(--radius-md);'), "#flat-run: the selected block's corners are", 1280],
    ['the band ends', swap('table', '  border-start-start-radius: var(--radius-md);\n  border-end-start-radius: var(--radius-md);', '  border-start-start-radius: 0;\n  border-end-start-radius: 0;'), "#flat-frame: the selected row's band ends are 0px", 1280],
    ['the hovered band ends', swap('table', '    --ui-hover-x: 100%;\n    border-start-start-radius: var(--radius-md);', '    --ui-hover-x: 100%;\n    border-start-start-radius: 0;'), "#flat-frame: the hovered row's band ends are 0px", 1280],
    ['the hovered rules', swap('table', 'radial-gradient(circle at var(--ui-hover-x) 0, var(--ui-hover-arc)), ', ''), "#flat: the hovered row's rules stop short of its round ends", 1280],
    // An inset rule whose background fills the cell again runs to the band's ends.
    ['the hovered row ground', swap('table', ':has(> .ui-table__selection :checked)) { background-color: transparent; }', ':has(> .ui-table__selection :checked)) { }'), "#flat: the hovered row's own ground shows behind its round ends", 1280],
    ['the hovered ring clip', swap('table', ' round calc(var(--radius-md) - var(--ring-gap-width) - var(--ring-width)) 0 0 calc(var(--radius-md) - var(--ring-gap-width) - var(--ring-width)))', ')'), "#flat-ring: the ring's clip cuts the hovered row's round start square", 1280],
    ['the hovered rule origin', swap('table', '    background-repeat: no-repeat;\n    background-origin: border-box;\n', '    background-repeat: no-repeat;\n'), "#flat-frame: the hovered row's rules break at a cell's border", 1280],
    ['the header rule size', swap('table', '  background-size: calc(100% - var(--cell-edge)) 1px;', '  background-size: 100% 1px;'), "#flat: the header rule runs past the card's text edge", 1280],
    // A viewer that stops bleeding does the same.
    ['the viewer bleed', swap('card', 'margin: var(--space-4) calc(-1 * var(--ui-card-inset)) 0;', 'margin: var(--space-4) 0 0;'), '#viewer: the viewer bleeds 0px', 390],
    // A light tile that narrows moves its text off the tile's 24px box.
    ['the tile inset', swap('stat', '--ui-card-inset: var(--ui-tile-inset, var(--space-6));', '--ui-card-inset: var(--ui-tile-inset, var(--space-4));'), '#tile: the tile pads 16px', 640],
    // A phone tile that pads 16px again moves its label 8px off the dark theme's box.
    ['the phone tile inset', swap('card', LIGHT, '@media (max-width: 560px) {\n  :root[data-theme="light"] .ui-stats--tiles { --ui-tile-inset: var(--space-4); }\n}\n' + LIGHT), '#tile: the tile pads 16px', 390],
    // The 0.190.0 light card: no fill, no edge and no shadow, with its inset kept (#987).
    ['the light box', swap('card', LIGHT, light('background: transparent; border: 1px solid transparent; box-shadow: none;')), 'light 390px #rows: the card draws no edge', 390],
    ['the light fill', swap('card', LIGHT, light('background: transparent;')), 'light 390px #rows: the card paints no fill', 390],
    // A flat card that keeps the plain card's inset stands its text off the column edge.
    // Each flat card here frames a row table, whose reach sets its sides (#1009), so the inset shows above and below.
    ['the flat inset', swap('card', '  padding: 0;\n}', '  padding: var(--space-6);\n}'), '#flat-lg: the text stands 0/0/24/24px off', 390],
    ['the flat edge', swap('card', '  border-width: 0;\n', ''), '#flat-row: the row label stands 1px', 390],
    // A row table card takes the reach, not the inset (#1009), so the inset shows on a setting row.
    ['the flat bleed', swap('card', '--ui-card-inset: 0px;', '--ui-card-inset: var(--space-6);'), '#flat-row: the row label stands 2px', 390],
    // The flat table of #987's review: the plain card's 24px block bleed and end-cell inset.
    ['the flat table height', swap('card', '--ui-card-pad-block: 0px;', '--ui-card-pad-block: var(--space-6);'), '#flat: the table hangs 24/24px out', 390],
    ['the flat table margins', swap('table', 'margin-top: calc(-1 * var(--ui-card-pad-block));', 'margin-top: calc(-1 * var(--space-6));'), '#flat: the table hangs 24/0px out', 1280],
    // The flat card's table takes the row table card's reach and end cells (#1009).
    ['the flat cell inset', swap('table', '{ --cell-edge: var(--cell-gap); }', '{ --cell-edge: var(--space-6); }'), "#flat: the first column's text stands 8px", 1280],
    ['the flat frame inset', swap('table', ':is(.ui-card--flat, :where(.ui-card--flat > .ui-busy > .ui-busy__body)) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense) { --cell-edge: var(--cell-gap); }\n/* #900', ':is(.ui-card--flat, :where(.ui-card--flat > .ui-busy > .ui-busy__body)) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense) { --cell-edge: var(--space-6); }\n/* #900'), "#flat-frame: the first column's text stands 8px", 1280],
    // A frame that keeps its 4px side bands again sets the text 4px inside the card's edge.
    ['the flat frame band', swap('table', '{ border-width: var(--space-1) 0 0; }', '{ border-width: var(--space-1) var(--space-1) 0; }'), "#flat-frame: the first column's text stands 4px", 1280],
    ['the flat phone cell', swap('table', ':is(*, .ui-table--comfortable)) { --ui-table-reach: var(--space-3); }', ':is(*, .ui-table--comfortable)) { --ui-table-reach: var(--space-4); }'), "#flat: the first column's text stands -4px", 390],
    // The row and the soft line of 7e215a8e (#987's design review).
    ['the row side room', swap('card', 'padding: var(--ui-card-row-pad, var(--space-4)) min(2px, var(--ui-card-inset, 2px));', 'padding: var(--ui-card-row-pad, var(--space-4)) 2px;'), '#flat-row: the row label stands 2px', 390],
    ['the boxed soft line', swap('card', '.ui-hairline:not(.ui-card:not(.ui-card--flat))::before', '.ui-hairline::before'), 'light 390px #closing: the soft line draws inside the card', 390],
    ['the flat soft line', swap('card', '.ui-hairline:not(.ui-card:not(.ui-card--flat))::before', '.ui-hairline:not(.ui-card)::before'), 'light 390px #flat-closing: the soft line is missing', 390],
    // Padding modifiers after the flat card gave its inset back, as at df62cac9.
    // The row table's reach sets the sides (#1009), so the padding shows above and below.
    ['the flat small pad', swap('card', '  padding: 0;\n}', '  padding: 0;\n}\n.ui-card--pad-sm { padding: var(--space-5) var(--space-6); }'), '#flat-sm: the text stands 0/0/20/20px off', 390],
    ['the flat large pad', swap('card', '  padding: 0;\n}', '  padding: 0;\n}\n.ui-card--pad-lg { padding: var(--space-8) var(--space-10); }'), '#flat-lg: the text stands 0/0/32/32px off', 390],
    ['the flat paint', swap('card', '  background: transparent;\n  border-width: 0;', '  border-width: 0;'), '#flat-row: the flat card paints a fill or a shadow', 390],
  ];
  for (const [name, sheets, says, width] of cases) {
    const { problems } = checkBleed(sheets, [width]);
    assert.ok(problems.some((p) => p.includes(says)), `${name} must be rejected, found: ${problems.join('; ') || 'nothing'}`);
  }
});

test('the docs no longer say that a plain light card draws no box', () => {
  // 0.190.0 wrote this in the elevation and card sections, and #987 put the box back.
  // Limits: the check reads the two pages for the old sentences, not for every wording.
  const OLD = /(plain|light|lone) card (draws|paints) (no (box|fill)|none)|a card is a\s+grouping of space/i;
  for (const page of ['../../docs/foundations.md', '../../docs/components/content-and-status.md']) {
    const stale = read(page).split(/\n\s*\n/).filter((block) => OLD.test(block.replace(/\s+/g, ' ')));
    assert.deepEqual(stale, [], `${page} still says that a plain card draws no box`);
  }
});
