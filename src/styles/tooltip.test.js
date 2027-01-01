// What tooltip.css guarantees about the hover readout, read as text and as a JSDOM cascade: showing a
// readout moves nothing on the page. JSDOM has no layout, so the defect this holds
// is a declaration that puts the readout back into flow. The React Tooltip's own
// tests drive the placement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const CSS = readFileSync(new URL('./tooltip.css', import.meta.url), 'utf8');
const TIP = readFileSync(new URL('../../react/src/tip.ts', import.meta.url), 'utf8');

/** Every leaf rule in a sheet as { selector, body }, comments stripped. */
function rules(css) {
  const out = [];
  const open = [];
  let buf = '';
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') { open.push(buf.trim()); buf = ''; } else if (ch === '}') {
      const selector = open.pop() ?? '';
      if (buf.trim()) out.push({ selector, body: buf.trim() });
      buf = '';
    } else buf += ch;
  }
  return out;
}

const RULES = rules(CSS);
const decl = (rule, prop) => {
  const m = [...rule.body.matchAll(new RegExp(`(?:^|;)\\s*${prop}\\s*:([^;]*)`, 'g'))];
  return m.length ? m[m.length - 1][1].trim() : null;
};
// A rule about the readout box itself — not its host, not its parts.
const isReadout = (selector) => splitSelectorList(selector).some((s) => /\.ui-tip(?![\w-])/.test(s));
const base = RULES.find((r) => r.selector.trim() === '.ui-tip');

// ---- The stylesheet ------------------------------------------------------
// The subjects are discovered from the sheet, so a new state joins the sweep by
// being written.
// Discover subjects from source and check the coverage count.

test('the readout is out of flow in every state the sheet gives it', () => {
  const subjects = RULES.filter((r) => isReadout(r.selector));
  assert.ok(subjects.length >= 3, `found ${subjects.length} readout rules — the sweep is broken, not the sheet`);
  assert.equal(decl(base, 'position'), 'absolute', 'the base readout is absolutely placed');
  for (const rule of subjects) {
    const position = decl(rule, 'position');
    if (position === null) continue;
    assert.match(
      position, /^(absolute|fixed)$/,
      `${rule.selector} puts the readout in flow (position: ${position}), and a readout in flow `
      + 'pushes the page when it opens — the fault this component exists to prevent',
    );
  }
});

test('a closed readout has no box, and opening it changes paint, never a size', () => {
  // A hidden box still counts in its scroller's width, so a closed readout at a
  // table's last column widened the page (#770).
  const closed = RULES.find((r) => r.selector.trim() === '.ui-tip:not(.is-open)');
  assert.ok(closed, 'the sheet has no closed state');
  assert.equal(decl(closed, 'display'), 'none', 'a closed readout is display: none');
  const open = RULES.find((r) => r.selector.trim() === '.ui-tip.is-open');
  assert.ok(open, 'the sheet has no open state');
  const props = [...open.body.matchAll(/(?:^|;)\s*([\w-]+)\s*:/g)].map((m) => m[1]);
  assert.deepEqual(props.sort(), ['opacity', 'visibility'],
    'the open state may only change opacity and visibility — a size or a margin in it '
    + 'is a readout that takes up room the moment it appears');
});

// A readout that shows the full text of a cut cell wraps inside its box (#814). A table cell
// is one line, and the readout inherited that line and ran out of its box. Limits: JSDOM
// resolves the cascade, not layout, so this holds the wrap and not where the lines break.
const TABLE = readFileSync(new URL('./table.css', import.meta.url), 'utf8');
function readoutWrap(tipCss) {
  const dom = new JSDOM(`<style>${TABLE}\n${tipCss}</style><table class="ui-table"><tbody><tr>`
    + '<td id="cell"><span class="ui-tip-host"><a href="#">Meridian Coastal Logistics</a>'
    + '<span class="ui-tip is-open" role="tooltip">Meridian Coastal Logistics and Cold Storage</span></span></td>'
    + '</tr></tbody></table>');
  try {
    const { document, getComputedStyle } = dom.window;
    return { cell: getComputedStyle(document.getElementById('cell')).whiteSpace, tip: getComputedStyle(document.querySelector('.ui-tip')).whiteSpace };
  } finally { dom.window.close(); }
}

test('a readout in a one-line table cell wraps', () => {
  const { cell, tip } = readoutWrap(CSS);
  assert.equal(cell, 'nowrap', 'the table cell is no longer one line, so this proves nothing');
  assert.equal(tip, 'normal', 'the readout takes the cell\'s one-line rule, so a long name runs out of its box');
  assert.equal(decl(base, 'overflow-wrap'), 'anywhere', 'a long word such as an email runs out of its box');
});

test('the readout-wrap check rejects a readout that inherits the cell line', () => {
  const broken = CSS.replace(/\n\s*white-space: normal;/, '');
  assert.notEqual(broken, CSS, 'mutation must remove the readout wrap');
  assert.equal(readoutWrap(broken).tip, 'nowrap');
});

test('the readout never takes the pointer', () => {
  assert.equal(decl(base, 'pointer-events'), 'none');
});

test('both placements read one gap, so neither can drift from the other', () => {
  const gap = decl(base, '--ui-tip-gap');
  assert.match(gap, /^\d+(\.\d+)?px$/, '--ui-tip-gap is declared on the readout as a length');
  const offsets = RULES.filter((r) => isReadout(r.selector)).map((r) => decl(r, 'translate')).filter(Boolean);
  assert.ok(offsets.length >= 2, 'an above offset and a below one');
  for (const value of offsets) {
    assert.match(value, /var\(--ui-tip-gap\)/, `${value} writes its own offset instead of reading --ui-tip-gap`);
  }
});

test('the React placement falls back to the number the sheet declares', () => {
  const css = parseFloat(decl(base, '--ui-tip-gap'));
  const js = parseFloat(/const TIP_GAP = ([\d.]+)/.exec(TIP)?.[1]);
  assert.equal(js, css, 'TIP_GAP in react/src/tip.ts is the fallback for a document without the sheet');
});
