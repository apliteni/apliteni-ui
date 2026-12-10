/* Rule: a ghost dropdown trigger that starts its row puts its value on the row's text edge, and
 * the pill hangs into the room before it. It starts its row first in a toolbar, and on a phone
 * first in the title-row tools, under a full-width toolbar field, or stacked in a card row.
 * On a phone it hangs 12px, so the pill and its focus ring stay inside the 16px page margin.
 * A ghost trigger that does not start its row keeps its place, as in a setting row on a phone. why: docs/components/actions.md#dropdown, #987
 *
 * Limits: the source half reads the declarations in dropdown.css, not the cascade. The browser
 * half (GHOST_EDGE=1 with UI_PLAYWRIGHT, optionally UI_CHROME) draws kit markup from react/dist
 * in Chromium at 1280 and at 390 with touch, in both themes, in the fallback font. It measures
 * the value against the row's text edge, the trigger's box (the hover and open ground) and its
 * ring against the view and the parts beside it, for the medium, small, off and open triggers.
 * The value stands 1px in, behind the trigger's transparent edge, as it does in a form field.
 * It does not walk a toolbar or a setting row that wraps a trigger to a new line for lack of room:
 * that trigger keeps its padding, and the rule says so. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { markup } from '../../stories/lib/react-markup.js';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const { env } = process;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// The rule this gate holds, deleted. Both halves must reject it.
const REMOVED = ['the row-start rule removed', /\.ui-toolbar > \.ui-dropdown:first-child:has\(> \.ui-dropdown__trigger--ghost\) \{[^}]*\}\n@media \(max-width: 560px\) \{\n  :is\([\s\S]*?\n  \}\n\}\n/, ''];
// The phone hang as wide as the page margin, so the ring leaves the view.
const WIDE = ['the phone hang set to 16px', /(:is\([\s\S]*?\{\n    --ui-dropdown-hang: )var\(--space-3\);/, '$1var(--space-4);'];
// The rule widened to every ghost trigger in a card row, at every width.
// The setting row pulled back too, though its control stands beside the label on a phone.
const SETTING = ['the setting row pulled back on a phone', /\.ui-card__row:not\(\.ui-card__row--setting, \.ui-card__row--open\) > \.ui-dropdown\)/, '.ui-card__row > .ui-dropdown)'];
const EVERY_ROW = ['the card row pulled back at every width', /(\.ui-toolbar > \.ui-dropdown:first-child):has/, '$1, .ui-card__row > .ui-dropdown:has'];

const mutate = (css, mutation) => {
  if (!mutation) return css;
  const broken = css.replace(mutation[1], mutation[2]);
  assert.notEqual(broken, css, `${mutation[0]}: the mutation did not apply, so it proves nothing`);
  return broken;
};

/** What the source rule lacks. */
function sourceFaults(mutation) {
  const css = decomment(mutate(read('src/styles/dropdown.css'), mutation));
  const out = [];
  const pull = 'margin-inline-start: calc(var(--ui-dropdown-hang) * -1)';
  if (!css.includes(`.ui-toolbar > .ui-dropdown:first-child:has(> .ui-dropdown__trigger--ghost) { ${pull}; }`)) out.push('no toolbar row-start rule');
  const phone = /@media \(max-width: 560px\) \{\n  :is\(([\s\S]*?)\):has\(> \.ui-dropdown__trigger--ghost\) \{([^}]*)\}/.exec(css);
  if (!phone) return [...out, 'no phone row-start rule'];
  const starts = splitSelectorList(phone[1]).map((s) => s.trim().replace(/\s+/g, ' '));
  for (const want of ['.ui-toolbar > .ui-dropdown:first-child', '.ui-app__title-row > .ui-app__tools > .ui-dropdown:first-child',
    '.ui-toolbar > :is(.ui-input, .ui-input-group) + .ui-dropdown', '.ui-card__row:not(.ui-card__row--setting, .ui-card__row--open) > .ui-dropdown']) {
    if (!starts.includes(want)) out.push(`the phone rule does not name ${want}`);
  }
  if (!/--ui-dropdown-hang: var\(--space-3\);/.test(phone[2])) out.push('the phone hang is not 12px');
  if (!phone[2].includes(pull)) out.push('the phone rule does not pull the trigger back');
  return out;
}

test('source: a ghost trigger that starts its row is pulled back by its hang', () => {
  assert.deepEqual(sourceFaults(), []);
});
for (const mutation of [REMOVED, WIDE, SETTING]) {
  test(`source: the gate rejects ${mutation[0]}`, () => {
    assert.ok(sourceFaults(mutation).length > 0);
  });
}

const SHEETS = [...read('src/index.css').matchAll(/@import "\.\/([^"]+)"/g)].map((m) => `src/${m[1]}`);
const sheet = (mutation) => SHEETS.map((p) => (p === 'src/styles/dropdown.css' ? mutate(read(p), mutation) : read(p))).join('\n');
const ITEMS = ['Any', 'Verified', 'Pending'].map((label) => ({ label, value: label }));

// Each row is marked with what it is and whether its ghost trigger starts it at each width.
// data-edge marks the part that holds the row's text edge. Fabricated labels only.
const page = () => markup(({ h, kit }) => {
  const ghost = (extra = {}) => h(kit.Dropdown, { variant: 'select', ghost: true, ariaLabel: 'Status', items: ITEMS, value: 'Pending', selectedValue: 'Pending', ...extra });
  const row = (name, starts, ...kids) => h('section', { 'data-row': name, 'data-starts': starts }, ...kids);
  return h('div', { className: 'gx-page' },
    row('toolbar first', 'both', h('div', { className: 'ui-toolbar', 'data-edge': '' }, ghost(), h(kit.Button, { variant: 'secondary' }, 'Filter'))),
    row('toolbar first, small', 'both', h('div', { className: 'ui-toolbar', 'data-edge': '' }, ghost({ size: 'sm' }), h(kit.Button, { variant: 'secondary', size: 'sm' }, 'Filter'))),
    row('toolbar first, off', 'both', h('div', { className: 'ui-toolbar', 'data-edge': '' }, ghost({ disabled: true }), h(kit.Button, { variant: 'secondary' }, 'Filter'))),
    row('toolbar first, open', 'both', h('div', { className: 'ui-toolbar', 'data-edge': '', 'data-open': '' }, ghost(), h(kit.Button, { variant: 'secondary' }, 'Filter'))),
    row('toolbar after a field', 'phone', h('div', { className: 'ui-toolbar', 'data-edge': '' },
      h(kit.SearchField, { ariaLabel: 'Search invoices', placeholder: 'Vendor' }), ghost())),
    row('toolbar after a filter bar', 'never', h('div', { className: 'ui-toolbar', 'data-edge': '' },
      h(kit.FilterBar, { filters: [{ id: 'state', label: 'State', items: ITEMS, value: 'Any' }], onChange: () => {} }), ghost())),
    row('title-row tools', 'phone', h('div', { className: 'ui-app__main' }, h('div', { className: 'ui-app__title-row' },
      h('h1', { 'data-edge': '' }, 'Dashboard'), h('div', { className: 'ui-app__tools' }, ghost({ size: 'sm', align: 'end' }))))),
    row('card row', 'phone', h(kit.Card, { title: 'Appearance' }, h('div', { className: 'ui-card__row' },
      h('div', { 'data-edge': '' }, h('div', { className: 'lab' }, 'Theme')), ghost({ align: 'end' })))),
    row('setting row', 'never', h(kit.Card, { title: 'Region' }, h('div', { className: 'ui-card__row ui-card__row--setting' },
      h('div', { 'data-edge': '' }, h('div', { className: 'lab' }, 'Country')), ghost({ align: 'end' })))));
});
const ROWS = 9;

const CELLS = [{ name: 'desktop', width: 1280, touch: false, margin: 32 }, { name: 'touch phone', width: 390, touch: true, margin: 16 }];

async function measure(css) {
  const pw = await import(env.UI_PLAYWRIGHT || 'playwright');
  const { chromium } = pw.chromium ? pw : pw.default;
  const browser = await chromium.launch({ executablePath: env.UI_CHROME || undefined });
  const html = await page();
  try {
    const out = [];
    for (const { name, width, touch, margin } of CELLS) {
      for (const theme of ['light', 'dark']) {
        const context = await browser.newContext({ viewport: { width, height: 1200 }, hasTouch: touch, isMobile: touch });
        const tab = await context.newPage();
        await tab.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><meta name="viewport" content="width=device-width"><style>${css}\nbody { margin: 0; }`
          + ` .gx-page { padding: 0 ${margin}px; display: grid; gap: 24px; }</style></head><body>${html}</body></html>`, { waitUntil: 'load' });
        // The markup is static, so the marked dropdown takes the open class: its open ground is the box measured.
        await tab.evaluate(() => document.querySelector('[data-open] .ui-dropdown').classList.add('open'));
        const rows = await tab.evaluate(() => [...document.querySelectorAll('[data-row]')].map((row) => {
          const trigger = row.querySelector('.ui-dropdown__trigger--ghost');
          const box = trigger.getBoundingClientRect();
          const value = trigger.querySelector('.ui-dropdown__value').getBoundingClientRect();
          const edge = row.querySelector('[data-edge]');
          const pad = parseFloat(getComputedStyle(edge).paddingInlineStart) || 0;
          const ring = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ring-width')) || 0;
          // The parts on the same line as the trigger, beside it.
          const dd = trigger.parentElement;
          const beside = [...dd.parentElement.children].filter((el) => el !== dd).map((el) => el.getBoundingClientRect())
            .filter((r) => r.width && r.bottom > box.top + 1 && r.top < box.bottom - 1).map((r) => ({ left: r.left, right: r.right }));
          return { row: row.dataset.row, starts: row.dataset.starts, open: dd.classList.contains('open'),
            box: { left: box.left, right: box.right }, value: value.left, edge: edge.getBoundingClientRect().left + pad, ring, beside,
            pulled: parseFloat(getComputedStyle(dd).marginInlineStart) < 0, view: document.documentElement.clientWidth };
        }));
        out.push({ cell: `${name} ${theme}`, phone: width <= 560, coarse: await tab.evaluate(() => matchMedia('(pointer: coarse)').matches), touch, rows });
        await context.close();
      }
    }
    return out;
  } finally {
    await browser.close();
  }
}

/** What a measured page does wrong. */
function faults(cells) {
  const out = [];
  if (cells.length !== CELLS.length * 2) out.push(`${cells.length} of ${CELLS.length * 2} cells measured`);
  for (const c of cells) {
    if (c.coarse !== c.touch) out.push(`${c.cell}: (pointer: coarse) is ${c.coarse}, so the cell proves nothing`);
    if (c.rows.length !== ROWS) out.push(`${c.cell}: ${c.rows.length} of ${ROWS} rows measured`);
    for (const r of c.rows) {
      const at = `${c.cell}, ${r.row}`;
      const starts = r.starts === 'both' || (r.starts === 'phone' && c.phone);
      // The value stands 1px in, behind the trigger's transparent edge, as in a field and a table.
      if (starts && Math.abs(r.value - r.edge) > 1.5) out.push(`${at}: the value starts ${(r.value - r.edge).toFixed(1)}px from the text edge`);
      if (!starts && r.pulled) out.push(`${at}: the trigger is pulled back, but it does not start its row`);
      if (r.row.endsWith('open') && !r.open) out.push(`${at}: the trigger did not open`);
      if (r.box.left - r.ring < -0.5 || r.box.right + r.ring > r.view + 0.5) out.push(`${at}: the ring runs ${r.box.left - r.ring} to ${r.box.right + r.ring}px, outside the ${r.view}px view`);
      for (const n of r.beside) {
        if (r.box.left - r.ring < n.right - 0.5 && r.box.right + r.ring > n.left + 0.5) out.push(`${at}: the ring covers the part at ${n.left} to ${n.right}px`);
      }
    }
  }
  return out;
}

test('measured in Chromium: a ghost trigger that starts its row has its value on the text edge', {
  skip: !env.GHOST_EDGE && 'set GHOST_EDGE=1 and UI_PLAYWRIGHT to run the Chrome layout gate',
}, async (t) => {
  const cells = await measure(sheet());
  for (const c of cells) t.diagnostic(`${c.cell}: ${c.rows.map((r) => `${r.row} ${(r.value - r.edge).toFixed(1)}px`).join(', ')}`);
  assert.deepEqual(faults(cells), []);
  for (const mutation of [REMOVED, WIDE, EVERY_ROW, SETTING]) {
    await t.test(`the gate rejects ${mutation[0]}`, async () => {
      const found = faults(await measure(sheet(mutation)));
      assert.ok(found.length > 0, `the gate passed a sheet with ${mutation[0]}`);
      t.diagnostic(found[0]);
    });
  }
});
