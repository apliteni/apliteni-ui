// Limit: jsdom reads the cascade and lays out nothing. stories/supplier-drawer.test.js measures the boxes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { kitStylesheet } from '../../stories/lib/tap-zone.js';
import { liveMarkup } from '../../stories/lib/react-markup.js';

const read = (css, html, reading) => {
  const { window } = new JSDOM(`<!doctype html><html><head><style>${css}</style></head><body>${html}</body></html>`);
  try {
    return reading((selector) => window.getComputedStyle(window.document.querySelector(selector)));
  } finally {
    window.close();
  }
};
const drawer = (props, children) => liveMarkup(({ h, kit }) => h(kit.Drawer, { open: true, title: 'Record', onClose: () => {}, ...props }, children?.({ h, kit })));

test('xl takes the reading measure and the other sizes keep their panel tokens', async () => {
  const css = kitStylesheet();
  const widths = {};
  for (const side of ['left', 'right']) {
    for (const size of ['sm', 'md', 'lg', 'xl']) {
      const html = await drawer({ side, size });
      widths[`${side} ${size}`] = read(css, html, (style) => style('.ui-drawer').getPropertyValue('--drawer-w').trim());
    }
  }
  const want = { sm: ['--panel-sm', '320px'], md: ['--panel-md', '420px'], lg: ['--panel-lg', '560px'], xl: ['--measure', '860px'] };
  for (const [key, got] of Object.entries(widths)) {
    const [token, px] = want[key.split(' ')[1]];
    assert.ok([`var(${token})`, px].includes(got), `${key}: ${got}`);
  }
  assert.doesNotMatch(css, /--panel-xl/);
});

const invoices = (stickyHeader) => ({ h, kit }) => h(kit.DrawerSection, { title: 'Invoices' },
  h('div', { className: 'ui-toolbar' }, 'Tools'),
  h(kit.DataTable, { columns: [{ key: 'name', label: 'Invoice' }], rows: [{ name: 'INV-1' }], selectable: false, pager: false, stickyHeader }));
const readTable = (style) => ({
  head: style('.ui-table thead th').position,
  body: style('.ui-drawer__body').display,
  gutter: style('.ui-drawer__body').getPropertyValue('scrollbar-gutter'),
  title: style('.ui-drawer__section-title').position,
  toolbar: style('.ui-toolbar').position,
});

test('a head that sticks in the parent holds the title and the toolbar in the drawer body', async () => {
  const css = kitStylesheet();
  const parent = await drawer({ size: 'xl' }, invoices('parent'));
  assert.deepEqual(read(css, parent, readTable), { head: 'sticky', body: 'grid', gutter: 'stable', title: 'sticky', toolbar: 'sticky' });
  assert.equal(parent.includes('ui-table-scroll'), false, 'the table draws a second scroll');
  const own = read(css, await drawer({ size: 'xl' }, invoices(true)), readTable);
  assert.deepEqual([own.head, own.body, own.gutter, own.title], ['sticky', 'block', 'auto', 'static']);
});
