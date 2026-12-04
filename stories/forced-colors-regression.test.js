// Browser only: Chromium paints forced system colours that JSDOM cannot measure.
// This fixture covers the shared Dropdown, its separator, chosen row, version row, the account
// menu's current row, and table scroll rules in both themes. It does not measure every menu or table composition. The
// chosen row is measured at rest, under the pointer, as the search cursor and with focus, on a
// fixture row and not on a story. The ring contrast reads the rgb channels and ignores alpha.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cssText } from '../src/inline.js';

const enabled = process.env.FORCED_REGRESSION === '1';
const subjects = ['chevron', 'dropdown', 'chosen at rest', 'chosen under hover', 'chosen as search cursor', 'chosen focus ring', 'separator', 'version', 'account current', 'scroll'];
const hasChevron = widths => { assert.notEqual(widths[0], '0px'); assert.notEqual(widths[1], '0px'); };
// The chosen row keeps the system highlight, so its HighlightText tick stays visible (#888).
const keepsHighlight = (row, system, state) => {
  assert.equal(row.ground, system.highlight, `${state} row keeps Highlight`);
  assert.equal(row.tick, system.highlightText, `${state} tick keeps HighlightText`);
  assert.notEqual(row.tick, row.ground, `${state} tick differs from its row`);
};
// WCAG contrast on the rgb() strings the forced-colours engine computes. It ignores alpha.
const channel = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const contrast = (a, b) => {
  const read = (color) => {
    const m = /rgba?\((\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)/.exec(color);
    const [r, g, bl] = m.slice(1).map(Number);
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(bl);
  };
  const [hi, lo] = [read(a), read(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// The chosen row's ring must clear 3:1 on its own Highlight ground, or a keyboard user loses
// the focus (#1018).
const ringClears = (ring, ground, state) => {
  assert.ok(contrast(ring, ground) >= 3, `${state} ring ${ring} on ${ground} reads ${contrast(ring, ground).toFixed(2)}:1, below 3:1`);
};

test('forced colours keep the chevron, hover rows, and table focus band', { skip: !enabled }, async () => {
  const imported = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const playwright = imported.default || imported;
  const browser = await playwright.chromium.launch({ executablePath: process.env.UI_CHROME || undefined, args: ['--no-sandbox'] });
  try {
    let measured = 0;
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ forcedColors: 'active' });
      await page.setContent(`<html data-theme="${theme}"><head><style>${cssText}</style></head><body>
        <div class="ui-dropdown open"><button class="ui-dropdown__trigger">Choose <span class="ui-dropdown__chevron"></span></button>
        <div class="ui-dropdown__panel" style="position:static;visibility:visible;opacity:1"><button class="ui-dropdown__item">Choice</button><button class="ui-dropdown__item is-selected" data-chosen><span class="ui-dropdown__main"><span class="ui-dropdown__label">Chosen</span></span><span class="ui-dropdown__tick"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span></button><div class="ui-dropdown__sep"></div></div></div>
        <button class="vopt">Version</button>
        <div class="ui-dropdown open"><div class="ui-dropdown__panel amenu" style="position:static;visibility:visible;opacity:1"><a class="ui-dropdown__item cur" href="#" data-current>Preferences</a></div></div>
        <div class="ui-table-scroll" tabindex="0"><table class="ui-table"><thead><tr><th>Invoice</th></tr></thead><tbody><tr><td>1162</td></tr></tbody></table></div>
      </body></html>`);
      const system = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.color = 'Canvas';
        document.body.append(probe);
        const canvas = getComputedStyle(probe).color;
        probe.style.color = 'Highlight';
        const highlight = getComputedStyle(probe).color;
        probe.style.color = 'ButtonText';
        const buttonText = getComputedStyle(probe).color;
        probe.style.color = 'HighlightText';
        const highlightText = getComputedStyle(probe).color;
        probe.remove();
        return { canvas, highlight, buttonText, highlightText };
      });
      const chevron = await page.locator('.ui-dropdown__chevron').evaluate(el => {
        const css = getComputedStyle(el);
        return [css.borderRightColor, css.borderBottomColor, css.borderRightWidth, css.borderBottomWidth];
      });
      hasChevron(chevron.slice(2));
      assert.equal(chevron[0], system.buttonText);
      assert.equal(chevron[1], system.buttonText);
      measured++;
      for (const selector of ['.ui-dropdown__panel > .ui-dropdown__item:not(.is-selected, .cur)', '.vopt']) {
        await page.locator(selector).hover();
        const border = await page.locator(selector).evaluate(el => {
          const css = getComputedStyle(el);
          return { color: css.borderTopColor, width: css.borderTopWidth };
        });
        assert.equal(border.color, system.highlight, `${theme} ${selector} hover border`);
        assert.equal(border.width, '1px');
        measured++;
      }
      const chosen = page.locator('[data-chosen]');
      const chosenPaint = () => chosen.evaluate(el => ({
        ground: getComputedStyle(el).backgroundColor,
        tick: getComputedStyle(el.querySelector('.ui-dropdown__tick')).color,
      }));
      await page.mouse.move(0, 0);
      keepsHighlight(await chosenPaint(), system, `${theme} chosen at rest`);
      measured++;
      await chosen.hover();
      keepsHighlight(await chosenPaint(), system, `${theme} chosen under hover`);
      measured++;
      await page.mouse.move(0, 0);
      await chosen.evaluate(el => el.classList.add('is-active'));
      keepsHighlight(await chosenPaint(), system, `${theme} chosen as search cursor`);
      measured++;
      // The chosen row's own ring must clear its Highlight ground, not meet it (#1018).
      const ringPaint = () => chosen.evaluate(el => ({
        visible: el.matches(':focus-visible'),
        outline: getComputedStyle(el).outlineStyle,
        ring: getComputedStyle(el).outlineColor,
        ground: getComputedStyle(el).backgroundColor,
      }));
      await chosen.evaluate(el => el.focus());
      const focusPaint = await ringPaint();
      assert.ok(focusPaint.visible, `${theme} chosen row takes keyboard focus`);
      assert.equal(focusPaint.outline, 'solid', `${theme} chosen row ring is an outline`);
      ringClears(focusPaint.ring, focusPaint.ground, `${theme} chosen focus ring`);
      measured++;
      // A separator painted as a background vanishes, because forced colours drop it (#824).
      const sep = await page.locator('.ui-dropdown__sep').evaluate(el => {
        const css = getComputedStyle(el);
        return { box: el.getBoundingClientRect().height, width: css.borderTopWidth, ink: css.borderTopColor };
      });
      assert.equal(sep.width, '1px', `${theme} separator draws a line`);
      assert.notEqual(sep.ink, system.canvas, `${theme} separator line differs from the canvas`);
      assert.equal(sep.box, 1, `${theme} separator keeps its 1px height`);
      measured++;
      // The account menu's current row is marked by a fill alone, which forced colours drop (#877).
      const current = page.locator('[data-current]');
      const currentPaint = () => current.evaluate(el => ({ ground: getComputedStyle(el).backgroundColor, ink: getComputedStyle(el).color }));
      for (const state of ['at rest', 'under hover']) {
        if (state === 'under hover') await current.hover(); else await page.mouse.move(0, 0);
        const paint = await currentPaint();
        assert.equal(paint.ground, system.highlight, `${theme} account current row ${state} keeps Highlight`);
        assert.equal(paint.ink, system.highlightText, `${theme} account current row ${state} keeps HighlightText`);
      }
      measured++;
      await page.mouse.move(0, 0);
      const scroll = page.locator('.ui-table-scroll');
      assert.equal(await scroll.evaluate(el => getComputedStyle(el).borderLeftColor), system.canvas);
      await scroll.focus();
      const focus = await scroll.evaluate(el => ({ visible: el.matches(':focus-visible'), outline: getComputedStyle(el).outlineStyle, ink: getComputedStyle(el).outlineColor }));
      assert.ok(focus.visible, `${theme} scroller takes keyboard focus`);
      assert.equal(focus.outline, 'solid');
      assert.notEqual(focus.ink, system.canvas, `${theme} focus band differs from its reserved border`);
      measured++;
      await page.addStyleTag({ content: '@media (forced-colors: active) { .ui-dropdown__chevron { border: 0 !important; } }' });
      const removed = await page.locator('.ui-dropdown__chevron').evaluate(el => {
        const css = getComputedStyle(el);
        return [css.borderRightWidth, css.borderBottomWidth];
      });
      assert.throws(() => hasChevron(removed), 'a missing chevron fallback fails the browser check');
      await page.addStyleTag({ content: '@media (forced-colors: active) { .ui-dropdown__item.is-selected { --ring: var(--ring-width) solid Highlight !important; --ring-scroll: var(--ring) !important; } }' });
      await chosen.evaluate(el => el.focus());
      const mutatedRing = await ringPaint();
      await assert.rejects(async () => ringClears(mutatedRing.ring, mutatedRing.ground, 'mutated'), 'a Highlight ring on Highlight fails the browser check');
      await page.addStyleTag({ content: '@media (forced-colors: active) { .ui-dropdown__item.is-selected.is-active { background: var(--surface-2) !important; } }' });
      await assert.rejects(async () => keepsHighlight(await chosenPaint(), system, 'mutated'), 'a lost highlight fails the browser check');
      await page.close();
    }
    assert.equal(measured, subjects.length * 2, 'every subject was measured in both themes');
  } finally { await browser.close(); }
});
