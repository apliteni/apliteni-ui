/**
 * Rule: a form has one control height. In a kit Modal, Drawer, Card or AuthShell card that holds
 * a field, a default-size button takes the 50px form height of the field. A stated md, sm or xs,
 * a wordless button, a link button and a button in a toolbar keep their own size, and a card
 * with no field keeps the default button. rev_9c03480b8ff5/d2, #987
 *
 * It reads the cascade in jsdom, which matches :has() and resolves min-height through var().
 * It does not lay out the boxes.
 * why: docs/components/forms.md#one-control-size-in-a-form
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { kitStylesheet } from '../../stories/lib/tap-zone.js';
import { liveMarkup, markup } from '../../stories/lib/react-markup.js';

const FORM = '50px';
const DEFAULT = '36px';
const SMALL = '32px';

/** The form parts, each with a field, the default action and the parts that keep their size. */
const form = ({ h, kit }) => h('div', null,
  h(kit.TextField, { label: 'Invoice number' }),
  h(kit.Button, { 'data-probe': 'default' }, 'Save'),
  h(kit.Button, { size: 'md', 'data-probe': 'md' }, 'Save draft'),
  h(kit.Button, { size: 'sm', 'data-probe': 'sm' }, 'Retry'),
  h(kit.Button, { iconOnly: true, icon: 'copy', 'data-probe': 'icon' }, 'Copy'),
  h('div', { className: 'ui-toolbar' }, h(kit.Button, { 'data-probe': 'toolbar' }, 'Filter')));

const SURFACES = {
  Modal: ({ h, kit }) => h(kit.Modal, { open: true, title: 'New invoice', onClose: () => {} }, form({ h, kit })),
  Drawer: ({ h, kit }) => h(kit.Drawer, { open: true, title: 'New invoice', onClose: () => {} }, form({ h, kit })),
  Card: ({ h, kit }) => h(kit.Card, { title: 'New invoice' }, form({ h, kit })),
  'AuthShell card': ({ h, kit }) => h(kit.AuthShell, { brand: 'Cedar' }, form({ h, kit })),
};

const heights = (css, html) => {
  const dom = new JSDOM(`<!doctype html><html><head><style>${css}</style></head><body>${html}</body></html>`);
  try {
    return Object.fromEntries([...dom.window.document.querySelectorAll('[data-probe]')]
      .map((el) => [el.dataset.probe, dom.window.getComputedStyle(el).minHeight]));
  } finally {
    dom.window.close();
  }
};

const WANT = { default: FORM, md: DEFAULT, sm: SMALL, icon: DEFAULT, toolbar: DEFAULT };

test('a default button in a kit form part stands as high as the field', async () => {
  const css = kitStylesheet();
  for (const [name, build] of Object.entries(SURFACES)) {
    const html = name === 'Modal' || name === 'Drawer' ? await liveMarkup(build) : await markup(build);
    assert.deepEqual(heights(css, html), WANT, name);
  }
});

test('a card with no field keeps the default button', async () => {
  const html = await markup(({ h, kit }) => h(kit.Card, { title: 'Usage' }, h(kit.Button, { 'data-probe': 'default' }, 'Export')));
  assert.deepEqual(heights(kitStylesheet(), html), { default: DEFAULT });
});

test('the check reports a form whose button keeps the default height', async () => {
  const css = kitStylesheet();
  const rule = /:where\(\.rx-modal, \.ui-drawer, \.ui-card, \.ui-auth__card\):has\(\.ui-field\)[^{]*\{[^}]*\}/;
  assert.match(css, rule, 'the form rule is not in the kit sheet');
  const html = await markup(SURFACES.Card);
  assert.notDeepEqual(heights(css.replace(rule, ''), html), WANT, 'the check passes without the form rule');
});

// Limit: JSDOM lays out no webkit datetime pseudo, so the test reads the declaration that
// clears the browser's wrapper padding, not a resolved height.
test('a date input clears the browser wrapper padding, so it matches a text input', () => {
  assert.match(kitStylesheet(), /\.ui-input\[type="date"\]::-webkit-datetime-edit-fields-wrapper\s*\{\s*padding-block:\s*0;\s*\}/);
});
