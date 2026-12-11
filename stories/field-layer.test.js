/* Rule: to a coarse pointer, a sm or md field and select keep the size they draw — 32px or
 * 36px — and a 44px tap layer around the wrapper takes the finger. A field's own label and
 * hint leave the room the layer grows into, a pager opens its row, and a toolbar opens its
 * row too, so the layer reaches the floor in all three without growing the control or
 * covering a neighbour. A tap on the band above or below the control reaches it: the field
 * wrapper and the pager's two wrappers focus their control, and a select opens its picker
 * where the engine has one — held by react/src/Pagination.test.tsx in JSDOM.
 *
 * The browser half of stories/control-ladder.test.js and react/src/Pagination.test.tsx,
 * which read the cascade and the handlers in CI. This half measures the pixels, off unless
 * FIELD_LAYER=1, because Playwright is deliberately not a dependency:
 *
 *   npm run build -w react
 *   UI_PLAYWRIGHT=…/playwright/index.mjs FIELD_LAYER=1 node --test stories/field-layer.test.js
 *
 * Limits: it measures Chromium only, in the dark theme, with the default accent. The floor
 * is read with the probe of stories/tap-zone.test.js, which samples each edge on the centre
 * lines, not each corner; the probe answers which control owns each point, so a layer that
 * reached the floor on the lines it walks is a layer whose band reaches its control.
 *
 * why: docs/foundations.md#a-tap-reaches-the-floor-on-a-touch-screen
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { env } from 'node:process';
import { markup } from './lib/react-markup.js';
import { kitStylesheet, playwright, pass, flatten, name } from './lib/tap-zone.js';
import { TAP_MIN } from './guidelines/_accessibility-floor.js';

// The three contexts the review measured: a field in a card (the form step), the pager's
// jump field and rows select, and a toolbar's search fields.
const subjects = async () => {
  const form = await markup(({ h, kit }) => h('div', { className: 'ui-card', style: { padding: '24px', maxWidth: '400px' } },
    h('div', { className: 'ui-stack' },
      h(kit.TextField, { size: 'sm', label: 'Small field', hint: 'Hint below.', defaultValue: 'Ada' }),
      h(kit.SelectField, { size: 'sm', label: 'Small select', hint: 'Hint below.' },
        h('option', { value: 'EUR' }, 'EUR')),
      h(kit.TextField, { size: 'md', label: 'Medium field', hint: 'Hint below.', defaultValue: 'Ada' }),
      h(kit.SelectField, { size: 'md', label: 'Medium select', hint: 'Hint below.' },
        h('option', { value: 'EUR' }, 'EUR')))));
  const pager = await markup(({ h, kit }) => h('div', { className: 'ui-card', style: { padding: '24px', maxWidth: '400px' } },
    h(kit.Pagination, { page: 5, pageSize: 10, total: 400, variant: 'jump', pageSizes: [10, 25, 50] })));
  const toolbar = await markup(({ h, kit }) => h('div', { className: 'ui-toolbar', style: { padding: '48px' } },
    h(kit.SearchField, { ariaLabel: 'Search invoices', size: 'sm' }),
    h(kit.SearchField, { ariaLabel: 'Search medium', size: 'md' })));
  return [
    { id: 'field-layer form', html: form },
    { id: 'field-layer pager', html: pager },
    { id: 'field-layer toolbar', html: toolbar },
  ];
};

const on = env.FIELD_LAYER === '1';

test('every sm and md field and select reaches the 44px floor without growing or covering', { skip: !on && 'set FIELD_LAYER=1' }, async () => {
  const pw = await playwright();
  assert.ok(pw, 'no Playwright could be resolved: point UI_PLAYWRIGHT at its index.mjs');
  const css = kitStylesheet();
  const browser = await pw.chromium.launch();
  try {
    const { media, rows } = await pass(browser, {
      subjects: await subjects(), css, width: 390, coarse: true, size: TAP_MIN, families: ['.ui-tap'],
    });
    assert.ok(media.coarse, 'the pass ran as a mouse, so the tap layer never applied');
    const targets = flatten(rows).filter((t) => t.fam.length > 0);
    // Four fields in the form, two in the pager, two in the toolbar.
    assert.equal(targets.length, 8, `measured ${targets.map((t) => `${t.story} ${name(t)}`).join(', ')}`);
    for (const t of targets) {
      // The control keeps the size it draws: sm 32px, md 36px, never grown to the floor.
      assert.ok(t.drawn[1] <= 36 + 0.5, `${t.story}: ${name(t)} grew to ${t.drawn[1]}px`);
      // The wrapper's layer reaches the 44px floor on the vertical axis.
      assert.ok(t.reach[1] >= TAP_MIN - 0.5,
        `${t.story}: ${name(t)} reaches ${t.reach.join('x')} tall, not ${TAP_MIN}px`);
      // No layer takes a point nearer another control's box than its own.
      assert.deepEqual(t.stolen, [],
        `${t.story}: ${name(t)} took ${t.stolen.join(', ')} from a neighbour`);
    }
  } finally {
    await browser.close();
  }
});
