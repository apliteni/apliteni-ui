/* Rule: every control has one of four heights, 24, 32, 36 or 50 px, and keeps that
 * height to a coarse pointer. Below 50 px a 44 px tap layer takes the finger, never a
 * grown control. The ladder is one `size` prop: `xs`, `sm`, `md` or `lg`, where a
 * control has the step.
 *
 * The browser half: it measures each control at each step with a mouse and with touch at
 * 390 px, and fails when a drawn height leaves the ladder or a touch target is below
 * 44 px. It runs when a Playwright resolves and is skipped when none does:
 *
 *   npm run build -w react
 *   UI_PLAYWRIGHT=…/playwright/index.mjs node --test stories/control-ladder.test.js
 *
 * Limits: it measures Chromium only, in the dark theme, with the default accent. The
 * tap layer's height is read from the computed `::after` of the element that carries it:
 * the field's wrapper, the chip's trigger, and the control itself for the rest. The
 * 44px floor is asserted for the sm and md steps in a toolbar; xs draws 24 px in a table
 * action cell and reaches the floor across, and lg has no layer. A field in a card keeps
 * its own step instead of being promoted to 50 px. The width of the floor is the control's
 * natural width, held by stories/tap-zone.test.js.
 *
 * FileField has no case because the r2 design keeps it at one size (zone 86, compact 70,
 * its button 36). NumberField is not a component of its own: it is TextField with
 * type="number", so the TextField case covers it.
 *
 * why: docs/foundations.md#control-height-ladder
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { markup } from './lib/react-markup.js';
import { kitStylesheet, playwright } from './lib/tap-zone.js';
import { TAP_MIN } from './guidelines/_accessibility-floor.js';

const LADDER = { xs: 24, sm: 32, md: 36, lg: 50 };
// Each case names a control, the sizes it has, the element that draws the height, the
// carrier of the tap layer (`tap` means the field wrapper around the selector, a selector
// string means a descendant of it, and null means the element itself), and a renderer.
const CASES = [
  ['Button', ['xs', 'sm', 'md', 'lg'], '.ui-btn', null,
    (h, kit, size) => h(kit.Button, { size, children: 'Save' })],
  ['IconButton', ['xs', 'sm', 'md', 'lg'], '.ui-btn', null,
    (h, kit, size) => h(kit.Button, { size, iconOnly: true, icon: 'x', 'aria-label': 'Close' })],
  ['TextField', ['sm', 'md', 'lg'], '.ui-input', 'tap',
    (h, kit, size) => h(kit.TextField, { size, label: 'Name', defaultValue: 'Ada' })],
  ['SearchField', ['sm', 'md', 'lg'], '.ui-input', 'tap',
    (h, kit, size) => h(kit.SearchField, { size, ariaLabel: 'Search' })],
  ['SelectField', ['sm', 'md', 'lg'], '.ui-select', 'tap',
    (h, kit, size) => h(kit.SelectField, { size, label: 'Currency', defaultValue: 'EUR' }, h('option', { value: 'EUR' }, 'EUR'))],
  ['Dropdown', ['sm', 'md', 'lg'], '.ui-dropdown__trigger', null,
    (h, kit, size) => h(kit.Dropdown, { size, ariaLabel: 'Status', items: [{ label: 'Any', value: '' }, { label: 'Open', value: 'Open' }] })],
  ['DatePicker', ['sm', 'md', 'lg'], '.ui-dropdown__trigger', null,
    (h, kit, size) => h(kit.DatePicker, { size, ariaLabel: 'Date' })],
  ['Segmented', ['sm', 'md', 'lg'], '.ui-seg button', null,
    (h, kit, size) => h(kit.Segmented, { size, label: 'View', value: 'table', onChange: () => {}, options: [{ label: 'Table', value: 'table' }, { label: 'Board', value: 'board' }] })],
  ['FilterBar', ['sm', 'md', 'lg'], '.ui-filter-bar__chip', '.ui-dropdown__trigger',
    (h, kit, size) => h(kit.FilterBar, { size, label: 'Filters', onClear: () => {}, onChange: () => {}, filters: [{ id: 'status', label: 'Status', value: 'Open', items: [{ label: 'Any', value: '' }, { label: 'Open', value: 'Open' }] }] })],
];

// The contexts: a toolbar holds the sm, md and lg steps, a table action cell holds the
// xs step, and a card is the form whose promotion rule must leave an explicit step alone.
const toolbar = (h, inner) => h('div', { className: 'ui-toolbar', style: { padding: '48px' } }, inner);
const row = (h, inner) => h('table', { className: 'ui-table' }, h('tbody', null, h('tr', null, h('td', { className: 'ui-table__act' }, inner))));
const form = (h, inner) => h('div', { className: 'ui-card', style: { padding: '24px' } }, inner);

const subject = async (id, size, selector, carrier, render, wrap) => ({
  id,
  size,
  selector,
  carrier,
  context: wrap === form ? 'form' : wrap === row ? 'row' : 'toolbar',
  body: await markup(({ h, kit }) => wrap(h, render(h, kit, size))),
});

const subjects = async () => {
  const out = [];
  for (const [control, sizes, selector, carrier, render] of CASES) {
    for (const size of sizes) {
      out.push(await subject(`${control} ${size}`, size, selector, carrier, render, size === 'xs' ? row : toolbar));
    }
  }
  // A field in a form keeps its own md or lg step instead of being promoted to 50 px, and
  // its sm or md step still reaches the 44 px floor through the field's own clearance. #1103
  for (const [control, , selector, carrier, render] of CASES) {
    if (!['TextField', 'SelectField'].includes(control)) continue;
    for (const size of ['sm', 'md', 'lg']) {
      out.push(await subject(`${control} ${size} in a form`, size, selector, carrier, render, form));
    }
  }
  return out;
};

const pw = await playwright();

test('every control stands on the height ladder at every pointer, and reaches the 44px tap floor',
  { skip: !pw && 'no Playwright browser: point UI_PLAYWRIGHT at its index.mjs' },
  async () => {
    assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
    const css = kitStylesheet();
    const browser = await pw.chromium.launch();
    try {
      const all = await subjects();
      for (const coarse of [false, true]) {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 900 }, hasTouch: coarse, reducedMotion: 'reduce' });
        try {
          const page = await ctx.newPage();
          await page.setContent(`<!doctype html><html lang="en" data-theme="dark"><head><style>${css}</style></head><body></body></html>`);
          assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), coarse,
            `the context did not take the ${coarse ? 'coarse' : 'fine'} pointer it was given`);
          for (const s of all) {
            const measured = await page.evaluate(({ body, selector, carrier }) => {
              document.body.innerHTML = body;
              const el = document.querySelector(selector);
              if (!el) return null;
              const drawn = el.getBoundingClientRect().height;
              const layer = carrier === 'tap' ? el.closest('.ui-tap') : carrier ? el.querySelector(carrier) : el;
              if (!layer) return { drawn };
              const after = getComputedStyle(layer, '::after');
              return { drawn, layerHeight: parseFloat(after.height), layerWidth: parseFloat(after.width) };
            }, { body: s.body, selector: s.selector, carrier: s.carrier });
            assert.ok(measured, `${s.id}: ${s.selector} rendered nothing`);
            assert.equal(Math.round(measured.drawn * 100) / 100, LADDER[s.size],
              `${s.id}: drawn ${measured.drawn}px, off the ${LADDER[s.size]}px ladder step`);
            if (coarse && (s.context === 'toolbar' || s.context === 'form') && (s.size === 'sm' || s.size === 'md')) {
              assert.ok(Number.isFinite(measured.layerHeight) && measured.layerHeight >= TAP_MIN - 0.5,
                `${s.id}: a touch target ${measured.layerHeight}px high, below ${TAP_MIN}px`);
            }
            // A table action cell opens across, not down, so the xs step reaches the floor
            // on its width. #1103
            if (coarse && s.context === 'row' && s.size === 'xs') {
              assert.ok(Number.isFinite(measured.layerWidth) && measured.layerWidth >= TAP_MIN - 0.5,
                `${s.id}: a touch target ${measured.layerWidth}px wide, below ${TAP_MIN}px`);
            }
          }
        } finally {
          await ctx.close();
        }
      }
    } finally {
      await browser.close();
    }
  });
