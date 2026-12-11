/* Rule: a small search field, filter chip, Filter add button, dropdown trigger, wordless
 * button and wordless switch stand one height on one toolbar line: the 32px sm step at
 * every pointer. Their size prop gives the height, so a field in a wrapper or a filter
 * bar outside the toolbar keeps it. Each wordless view option is round inside the track.
 * To a coarse pointer, each of those controls reaches the 44px tap floor: the field by
 * the wrapper around it, the others by their height or their tap layer.
 *
 * The browser half of react/src/SearchField.test.tsx, which reads the cascade in CI. This
 * half measures the pixels, off unless CONTROL_HEIGHTS=1, because Playwright is
 * deliberately not a dependency:
 *
 *   npm run build -w react
 *   UI_PLAYWRIGHT=…/playwright/index.mjs CONTROL_HEIGHTS=1 node --test stories/control-height.test.js
 *
 * Limits: it measures Chromium only, in the dark theme, with the default accent. The floor
 * is read with the probe of stories/tap-zone.test.js, which samples each edge on the centre
 * lines, not each corner. A view option reaches across only into the toolbar's gap, so this
 * holds the outer options of a two-option switch. A middle option of a longer switch reaches
 * only its own box. #938
 *
 * why: docs/components.md#toolbar
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from 'node:process';
import { markup } from './lib/react-markup.js';
import { kitStylesheet, playwright, pass, flatten, name } from './lib/tap-zone.js';
import { TAP_MIN } from './guidelines/_accessibility-floor.js';

const CONTROLS = {
  field: '.ui-input--sm',
  chip: '.ui-filter-bar__chip',
  add: '[data-filter-add] .ui-dropdown__trigger',
  trigger: '.ui-toolbar > .ui-dropdown > .ui-dropdown__trigger',
  button: '.ui-btn--icon',
  clear: '[data-filter-clear] .ui-btn',
  view: '.ui-toolbar > .ui-seg--sm',
};
const VIEW_OPTION = '.ui-seg--sm button.ui-seg--icon';
// The two structures #903 measured: all in one toolbar, then the field in a wrapper and
// the bar outside the toolbar.
const STRUCTURES = ['one toolbar', 'wrapped'];

const html = (structure) => markup(({ h, kit }) => {
  const noop = () => {};
  const field = h(kit.SearchField, { ariaLabel: 'Search invoices', size: 'sm' });
  const bar = h(kit.FilterBar, {
    size: 'sm', label: 'Invoice filters', onChange: noop, onRemove: noop, onClear: noop, onAdd: noop,
    filters: [{ id: 'status', label: 'Status', value: 'Pending', items: [{ label: 'Any', value: '' }, { label: 'Pending', value: 'Pending' }] }],
    add: [{ id: 'currency', label: 'Currency', items: [{ label: 'EUR', value: 'EUR' }] }],
  });
  const wrapped = structure === 'wrapped';
  // The kit's page column, which spaces a toolbar from the block under it, as a page does.
  return h('div', { className: 'ui-app__body', style: { padding: '16px' } },
    h('div', { className: 'ui-toolbar' },
      wrapped ? h('div', null, field) : field,
      h(kit.Dropdown, { variant: 'select', size: 'sm', ariaLabel: 'Currency', items: [{ label: 'EUR', value: 'EUR' }] }),
      wrapped ? null : h('div', null, bar),
      h(kit.Button, { size: 'sm', iconOnly: true, icon: 'x' }, 'Close search'),
      h(kit.Segmented, { label: 'View', size: 'sm', value: 'table', onChange: noop, options: [
        { label: 'Table', value: 'table', icon: 'table', iconOnly: true }, { label: 'Board', value: 'board', icon: 'grid', iconOnly: true }] })),
    wrapped ? bar : null);
});

const on = env.CONTROL_HEIGHTS === '1';

test('the small controls stand one height in a browser, with a mouse and on a touch screen', { skip: !on && 'set CONTROL_HEIGHTS=1' }, async () => {
  const pw = await playwright();
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  const css = kitStylesheet();
  const browser = await pw.chromium.launch();
  try {
    // A mouse on a laptop, and touch on a tablet and a phone. Every small control keeps
    // the 32px sm step at every pointer: the tap floor is a layer, not a height. #1103
    for (const [width, coarse, height] of [[1280, false, 32], [820, true, 32], [390, true, 32]]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: coarse, reducedMotion: 'reduce' });
      try {
        const page = await ctx.newPage();
        await page.setContent(`<!doctype html><html lang="en" data-theme="dark"><head><style>${css}</style></head><body></body></html>`);
        assert.equal(await page.evaluate(() => matchMedia('(pointer: coarse)').matches), coarse,
          `the ${width}px context did not take the pointer it was given`);
        for (const structure of STRUCTURES) {
          const markupHtml = await html(structure);
          const got = await page.evaluate(({ body, controls, option }) => {
            document.body.innerHTML = body;
            const box = (selector) => document.querySelector(selector)?.getBoundingClientRect();
            const round = (n) => Math.round(n * 100) / 100;
            return Object.fromEntries(Object.entries(controls).map(([key, selector]) => {
              const b = box(selector);
              return [key, b ? round(b.height) : null];
            }).concat([['buttonWidth', round(box(controls.button).width)],
              ['viewOption', round(box(option).height)], ['viewOptionWidth', round(box(option).width)]]));
          }, { body: markupHtml, controls: CONTROLS, option: VIEW_OPTION });
          // A view option is a square tile of the row's height: the strip has no track since #979.
          const want = Object.fromEntries(Object.keys(got).map((key) => [key, height]));
          assert.deepEqual(got, want, `${structure} at ${width}px ${coarse ? 'with touch' : 'with a mouse'}`);
        }
      } finally {
        await ctx.close();
      }
    }
    // The tap floor to a coarse pointer, with the kit's tap-zone sheet in the cascade.
    const subjects = await Promise.all(STRUCTURES.map(async (id) => ({ id, html: await html(id) })));
    // The families that own a target here: the field's wrapper, the chip's and the add
    // control's triggers, the toolbar dropdown trigger, the wordless button, Clear all and
    // the view options. Every other target, such as the raw input inside the wrapper and the
    // chip's remove mark, is left out. #1103
    const families = ['.ui-tap', '.ui-dropdown__trigger', '.ui-btn--icon', '[data-filter-clear] .ui-btn', '.ui-seg--sm button.ui-seg--icon'];
    const { media, rows } = await pass(browser, { subjects, css, width: 390, coarse: true, size: TAP_MIN, families });
    assert.ok(media.coarse, 'the phone pass ran as a mouse');
    const targets = flatten(rows).filter((t) => t.fam.length > 0);
    // Per structure: the field wrapper, the chip's trigger, Filter, the dropdown trigger,
    // the wordless button, Clear all and the two view options.
    assert.equal(targets.length, 2 * 8, `measured ${targets.map(name).join(', ')}`);
    for (const t of targets) {
      // Every small control reaches the 44px floor on the vertical axis, the axis the
      // ladder names. A wordless button opens across only into the toolbar's 10px gap, so a
      // 32px one reaches 40px across with its 1px edge; the field wrapper and the wide
      // targets already clear 44. #938, #903, #1103
      const field = t.cls.split(/\s+/).includes('ui-tap');
      const wordless = /ui-btn--icon|ui-seg--icon/.test(t.cls);
      assert.ok(t.reach[1] >= TAP_MIN - 0.5,
        `${t.story}: ${name(t)} reaches ${t.reach.join("x")} tall, not ${TAP_MIN}px`);
      assert.ok(field || wordless || t.reach[0] >= TAP_MIN - 0.5,
        `${t.story}: ${name(t)} reaches ${t.reach.join("x")} wide, not ${TAP_MIN}px`);
    }
  } finally {
    await browser.close();
  }
});
