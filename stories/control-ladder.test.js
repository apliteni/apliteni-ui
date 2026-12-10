/* Rule: every control has one of four heights, 24, 32, 36 or 50 px, and keeps that
 * height to a coarse pointer. Below 50 px a 44 px tap layer takes the finger, never a
 * grown control. The ladder is one `size` prop: `xs`, `sm`, `md` or `lg`, where a
 * control has the step.
 *
 * The browser half: it measures each control at each step with a mouse and with touch at
 * 390 px, and fails when a drawn height leaves the ladder or a touch target is below
 * 44 px. Off unless CONTROL_LADDER=1, because Playwright is not a dependency:
 *
 *   npm run build -w react
 *   UI_PLAYWRIGHT=…/playwright/index.mjs CONTROL_LADDER=1 node --test stories/control-ladder.test.js
 *
 * Limits: it measures Chromium only, in the dark theme, with the default accent. The
 * tap layer's height is read from the computed `::after` of the element that carries it:
 * the field's wrapper, the chip's trigger, and the control itself for the rest. The
 * 44px floor is asserted for the sm and md steps in a toolbar; the xs step reaches it in
 * a table row, its own context, and lg has no layer. The width of the floor is the
 * control's natural width, held by stories/tap-zone.test.js.
 *
 * why: docs/foundations.md#control-height-ladder
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from 'node:process';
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

const subjects = async () => {
  const out = [];
  for (const [control, sizes, selector, carrier, render] of CASES) {
    for (const size of sizes) {
      out.push({
        id: `${control} ${size}`,
        size,
        selector,
        carrier,
        body: await markup(({ h, kit }) => h('div', { className: 'ui-toolbar', style: { padding: '48px' } }, render(h, kit, size))),
      });
    }
  }
  return out;
};

const on = env.CONTROL_LADDER === '1';

test('every control stands on the height ladder at every pointer, and reaches the 44px tap floor', { skip: !on && 'set CONTROL_LADDER=1' }, async () => {
  const pw = await playwright();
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
            return { drawn, layerHeight: parseFloat(after.height) };
          }, { body: s.body, selector: s.selector, carrier: s.carrier });
          assert.ok(measured, `${s.id}: ${s.selector} rendered nothing`);
          assert.equal(Math.round(measured.drawn * 100) / 100, LADDER[s.size],
            `${s.id}: drawn ${measured.drawn}px, off the ${LADDER[s.size]}px ladder step`);
          if (coarse && (s.size === 'sm' || s.size === 'md')) {
            assert.ok(Number.isFinite(measured.layerHeight) && measured.layerHeight >= TAP_MIN - 0.5,
              `${s.id}: a touch target ${measured.layerHeight}px high, below ${TAP_MIN}px`);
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
