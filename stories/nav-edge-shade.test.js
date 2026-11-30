/* Browser paint regression for both tab appearances and themes at 390px.
 * Run with NAV_EDGE_SHADE=1 and UI_PLAYWRIGHT (and optionally UI_CHROME).
 * Discovers tab rows from Navigation stories. Checks start, middle, end and fit.
 * Limits: Chromium, the page ground and a plain, accent and live card, default accent. React shares this stylesheet;
 * its mounted stories still need visual inspection. CI does not measure paint.
 * The source half runs in CI: a fitting row paints only its rule. It reads the declaration,
 * not the paint, so the browser half measures a fitted row on the surface ground (#877).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markup } from './lib/react-markup.js';

// A fitting row hides no tab. Its covers would paint the page ground on a stage or any
// other ground, as the dark Colour and theming page showed (#877, owner round r12 d3).
test('a fitting tab row paints only its rule, with no edge cover or shade', () => {
  const sheet = readFileSync(new URL('../src/styles/nav.css', import.meta.url), 'utf8');
  const rule = /\.ui-nav--tabs\[data-nav-fit\]\s*\{([^}]*)\}/.exec(sheet);
  assert.ok(rule, 'no fitting-row rule in nav.css: the gate is checking nothing');
  assert.match(rule[1], /background-image:\s*linear-gradient\(var\(--border\), var\(--border\)\);/);
});

const TABS = {
  'aria-label': 'Finance views', active: 'payouts',
  items: [
    { id: 'summary', label: 'Summary' },
    { id: 'payouts', label: 'Payouts', badge: 3 },
    { id: 'transactions', label: 'Transactions' },
    { id: 'disputes', label: 'Disputes', badge: { text: 2, tone: 'danger' } },
    { id: 'exports', label: 'Exports', disabled: true },
  ],
};
const subjects = [
  { name: 'Underline', html: await markup(({ h, kit }) => h(kit.NavTabs, TABS)) },
  { name: 'Pill', html: await markup(({ h, kit }) => h(kit.NavTabs, { ...TABS, variant: 'pill' })) },
].filter(({ html }) => html.includes('ui-nav--tabs'));

test('tab row shades mark only edges with hidden tabs', {
  skip: process.env.NAV_EDGE_SHADE !== '1' && 'set NAV_EDGE_SHADE=1',
}, async () => {
  const { kitStylesheet, playwright } = await import('./lib/tap-zone.js');
  const { decodePNG, pixelAt } = await import('./lib/table-edge-shade.js');
  assert.equal(subjects.length, 2, 'measure both navigation tab stories');
  const pw = await playwright();
  assert.ok(pw, 'NAV_EDGE_SHADE requires UI_PLAYWRIGHT');
  const browser = await pw.chromium.launch({
    executablePath: process.env.UI_CHROME || undefined, args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 200 } });
    for (const theme of ['light', 'dark']) for (const { name, html } of subjects) {
      await page.setViewportSize({ width: 390, height: 200 });
      // The row hangs its ring room past its box, so an inset keeps both edges inside the shot.
      await page.setContent(`<html data-theme="${theme}"><style>${kitStylesheet()}</style><body><div style="padding: 0 8px">${html}</div></body></html>`);
      for (const state of ['start', 'middle', 'end', 'fit']) {
        if (state === 'fit') await page.setViewportSize({ width: 1280, height: 200 });
        const geo = await page.locator('.ui-nav--tabs').evaluate((row, state) => {
          row.scrollLeft = state === 'middle' ? 90 : state === 'end' ? row.scrollWidth : 0;
          const { x, y, width, height } = row.getBoundingClientRect();
          return { x, y, width, height, max: row.scrollWidth - row.clientWidth };
        }, state);
        assert.equal(geo.max > 0, state !== 'fit', `${name}: ${state} fixture`);
        const shaded = decodePNG(await page.screenshot());
        const strip = await page.addStyleTag({ content: '.ui-nav--tabs { --ui-tabs-edge: transparent !important; }' });
        const plain = decodePNG(await page.screenshot());
        await strip.evaluate(el => el.remove());
        for (const side of ['left', 'right']) {
          const x = side === 'left' ? Math.ceil(geo.x + 1) : Math.floor(geo.x + geo.width - 2);
          // A label can cross the edge column, and the shade shows less on ink, so the column's
          // strongest change is the reading.
          let delta = 0;
          for (let y = Math.ceil(geo.y + 2); y < geo.y + geo.height - 2; y += 1) {
            const before = pixelAt(plain, x, y);
            const after = pixelAt(shaded, x, y);
            const step = before.reduce((sum, channel, i) => sum + channel - after[i], 0) / 3;
            if (Math.abs(step) > Math.abs(delta)) delta = step;
          }
          const expected = state === 'middle' || (state === 'start' && side === 'right') || (state === 'end' && side === 'left');
          const label = `${theme} ${name} ${state} ${side}`;
          if (expected) {
            assert.ok(theme === 'light' ? delta >= 15 : delta <= -15, `${label}: shade delta ${delta}`);
          } else {
            assert.equal(delta, 0, `${label}: reached edge has no shade`);
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
});

// A tinted ground is mixed in the gradient and in the card separately, so one 8-bit step may differ.
test('on a card the reached edge shows the card ground, and a fitted row on a stage shows the stage', {
  skip: process.env.NAV_EDGE_SHADE !== '1' && 'set NAV_EDGE_SHADE=1',
}, async () => {
  const { kitStylesheet, playwright } = await import('./lib/tap-zone.js');
  const { decodePNG, pixelAt } = await import('./lib/table-edge-shade.js');
  const pw = await playwright();
  assert.ok(pw, 'NAV_EDGE_SHADE requires UI_PLAYWRIGHT');
  const browser = await pw.chromium.launch({
    executablePath: process.env.UI_CHROME || undefined, args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 240 } });
    for (const theme of ['light', 'dark']) for (const cardClass of ['ui-card', 'ui-card ui-card--accent', 'ui-card ui-card--live']) for (const { name, html } of subjects) {
      await page.setContent(`<html data-theme="${theme}"><style>${kitStylesheet()}</style><body><div class="${cardClass}">${html}</div></body></html>`);
      const geo = await page.locator('.ui-nav--tabs').evaluate((row) => {
        row.scrollLeft = 0;
        const { x, y, height } = row.getBoundingClientRect();
        return { x, y, height, max: row.scrollWidth - row.clientWidth };
      });
      assert.ok(geo.max > 0, `${name}: the row scrolls on a card`);
      const shot = decodePNG(await page.screenshot());
      const card = pixelAt(shot, Math.ceil(geo.x + 1), Math.round(geo.y) - 6);
      const edge = pixelAt(shot, Math.ceil(geo.x + 1), Math.round(geo.y + geo.height / 2));
      assert.ok(edge.every((c, i) => Math.abs(c - card[i]) <= 1),
        `${theme} ${cardClass} ${name}: the left edge at the start is the card's ground, ${edge} against ${card}`);
    }
    // A fitted row on a ground that is not the page ground shows that ground at both edges.
    // The stage is the guideline stage's surface, as on the Colour and theming page (#877).
    await page.setViewportSize({ width: 1280, height: 240 });
    let measured = 0;
    for (const theme of ['light', 'dark']) for (const { name, html } of subjects) {
      await page.setContent(`<html data-theme="${theme}"><style>${kitStylesheet()}</style><body>`
        + `<div style="background: var(--surface); padding: 24px">${html}</div></body></html>`);
      const geo = await page.locator('.ui-nav--tabs').evaluate((row) => {
        row.setAttribute('data-nav-fit', '');
        const { x, y, width, height } = row.getBoundingClientRect();
        return { x, y, width, height, max: row.scrollWidth - row.clientWidth };
      });
      assert.ok(geo.max <= 1, `${name}: the row fits at 1280`);
      const shot = decodePNG(await page.screenshot());
      const ground = pixelAt(shot, Math.round(geo.x + geo.width / 2), Math.round(geo.y) - 10);
      for (const x of [Math.ceil(geo.x + 1), Math.floor(geo.x + geo.width - 2)]) {
        const edge = pixelAt(shot, x, Math.round(geo.y + geo.height / 2));
        assert.ok(edge.every((c, i) => Math.abs(c - ground[i]) <= 1),
          `${theme} ${name} at x ${x}: the edge is ${edge}, the surface is ${ground}`);
        measured += 1;
      }
    }
    assert.equal(measured, 8, 'two edges of two rows in two themes');
  } finally {
    await browser.close();
  }
});

