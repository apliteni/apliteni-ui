// Rule: the reading bar keeps one row of 52px above 720px and two rows of 104px up to
// 720px, on the reading column, and the section links sit on the second row at the
// phone width. Chromium checks the shipped stylesheet on the React TopBar's reading
// markup at the two ends. It is opt-in, because Playwright is no dependency here:
// READING_ROWS=1 with UI_PLAYWRIGHT (and optionally UI_CHROME).
// why: docs/components/page-structure.md#top-bar
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markup } from '../../stories/lib/react-markup.js';

const SECTIONS = [
  { id: 'mission', label: 'Mission' },
  { id: 'values', label: 'Values' },
  { id: 'strategy', label: 'Strategy' },
];
const VERSIONS = [
  { value: 'phoenix.2026.002', label: 'phoenix.2026.002', badge: 'live' },
  { value: 'phoenix.2026.001', label: 'phoenix.2026.001', badge: 'archive' },
];

const reading = () => markup(({ h, kit }) => h('div', { className: 'ui-read' },
  h(kit.TopBar, {
    reading: true, word: 'Handbook', brandHref: '#top',
    view: h(kit.NavTabs, { items: SECTIONS, active: 'mission', 'aria-current': 'location', 'aria-label': 'Sections' }),
    version: h(kit.VersionSwitcher, { versions: VERSIONS, value: VERSIONS[0].value, onChange() {}, align: 'end' }),
    account: h(kit.AccountMenu, { name: 'Ada Lovelace', email: 'ada@apliteni.com' }),
  }),
  h('main', { className: 'ui-read__col' },
    h('div', { className: 'ui-read__head' }, h('h1', { className: 'ui-page-title' }, 'Apliteni Strategy')),
    SECTIONS.map((s) => h('section', { className: 'ui-read__part', id: s.id, key: s.id },
      h('h2', {}, s.label), h('p', {}, `${s.label} paragraph.`))),
  ),
));

const HEIGHTS = { 390: 104, 1280: 52 };

test('the reading bar keeps its rows at 390px and 1280px', { skip: process.env.READING_ROWS !== '1' }, async () => {
  const { kitStylesheet, playwright } = await import('../../stories/lib/tap-zone.js');
  const html = await reading();
  const pw = await playwright();
  assert.ok(pw, 'READING_ROWS requires UI_PLAYWRIGHT');
  const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME || undefined });
  const css = kitStylesheet();
  let measured = 0;
  let mutated = 0;
  try {
    for (const width of [390, 1280]) for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport: { width, height: 800 }, hasTouch: width === 390 });
      await page.setContent(`<html data-theme="${theme}"><head><style>${css}</style></head><body>${html}</body></html>`);
      const measure = () => page.evaluate(() => {
        const box = (selector) => {
          const element = document.querySelector(selector);
          if (!element) return null;
          const { left, right, top, bottom, height } = element.getBoundingClientRect();
          return { left, right, top, bottom, height };
        };
        return { width: innerWidth, scroll: document.documentElement.scrollWidth,
          bar: box('.topbar'), nav: box('.topbar .ui-nav--tabs'),
          brand: box('.topbar .brand'), account: box('.topbar .acct'), head: box('.ui-read__head') };
      });
      const m = await measure();
      const rows = width <= 720 ? 2 : 1;
      const height = HEIGHTS[width];
      assert.ok(m.bar && m.nav && m.brand && m.account && m.head, `${width}px ${theme}: the bar holds every control and the title is measured`);
      assert.ok(Math.abs(m.bar.height - height) < 1, `${width}px ${theme}: ${rows} row(s) of ${height}px, got ${m.bar.height}`);
      assert.equal(m.scroll, m.width, `${width}px ${theme}: no sideways scroll`);
      if (rows === 2) {
        assert.ok(m.nav.top >= m.brand.bottom - 1, `${width}px ${theme}: the links sit below the logo row`);
      } else {
        assert.ok(m.nav.top < m.brand.bottom, `${width}px ${theme}: the links share the one row`);
      }
      assert.ok(Math.abs(m.brand.left - m.head.left) < 1, `${width}px ${theme}: the logo starts on the title's left edge`);
      assert.ok(Math.abs(m.account.right - m.head.right) < 1, `${width}px ${theme}: the account button ends on the title's right edge`);
      measured++;
      if (rows === 2) {
        // Forcing the one-row flex must bring the links onto the logo row.
        await page.addStyleTag({ content: '.topbar--reading > .topbar__in { display: flex !important; flex-wrap: nowrap !important; }' });
        const forced = await page.evaluate(() => {
          const brand = document.querySelector('.topbar .brand').getBoundingClientRect();
          const nav = document.querySelector('.topbar .ui-nav--tabs').getBoundingClientRect();
          return nav.top < brand.bottom;
        });
        assert.equal(forced, true, `${width}px ${theme}: the one-row mutation must fail`);
        mutated++;
      }
      await page.close();
    }
    assert.equal(measured, 4, 'every width and theme was measured');
    assert.equal(mutated, 2, 'the two-row mutation ran at both themes');
  } finally { await browser.close(); }
});
