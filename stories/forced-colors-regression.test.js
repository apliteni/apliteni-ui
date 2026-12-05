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

// #970: a chosen row with parts holds a title link and an Archive button, and forced colours give
// them LinkText and ButtonText, which can vanish on the row's Highlight. The rendered rows keep
// HighlightText on the title, the leading glyph and Archive at rest and under keyboard focus,
// with no Canvas backplate behind the title, and Archive's ring is not the Highlight of its
// ground. Under the pointer Archive keeps the system button pair.
test('forced colours keep the parts of a chosen row on its Highlight', { skip: !enabled }, async () => {
  const { markup } = await import('./lib/react-markup.js');
  const html = await markup(({ h, kit }) => h(kit.Dropdown, { variant: 'menu', ariaLabel: 'Notifications', triggerContent: 'Notifications',
    defaultOpen: true, selectedValue: 'payout', items: ['payout', 'report'].map((value) => ({ label: value, value, href: `#${value}`, icon: 'bell',
      description: 'The bank refused 2 transfers.', onArchive: () => {} })) }));
  const imported = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const playwright = imported.default || imported;
  const browser = await playwright.chromium.launch({ executablePath: process.env.UI_CHROME || undefined, args: ['--no-sandbox'] });
  try {
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ forcedColors: 'active' });
      await page.setContent(`<html data-theme="${theme}"><head><style>${cssText}
        .ui-dropdown__panel { position: static !important; visibility: visible !important; opacity: 1 !important; }</style></head><body>${html}</body></html>`);
      const system = await page.evaluate(() => Object.fromEntries(['Highlight', 'HighlightText', 'ButtonFace', 'ButtonText'].map((name) => {
        const probe = document.createElement('span');
        probe.style.color = name;
        document.body.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return [name, value];
      })));
      const archive = page.locator('.ui-dropdown__item.is-selected .ui-dropdown__archive');
      const paint = () => page.locator('.ui-dropdown__item.is-selected').evaluate((row) => {
        const css = (el) => getComputedStyle(el);
        const button = row.querySelector('.ui-dropdown__archive');
        return { ground: css(row).backgroundColor, title: css(row.querySelector('.ui-dropdown__open')).color,
          glyph: css(row.querySelector(':scope > .ui-dropdown__ic')).color, archive: css(button).color,
          backplate: [row.querySelector('.ui-dropdown__open'), button].map((el) => css(el).forcedColorAdjust),
          archiveGlyph: css(button.querySelector('svg')).stroke, archiveGround: css(button).backgroundColor,
          ring: css(button).outlineStyle === 'none' ? null : css(button).outlineColor,
          rowRing: css(row).outlineStyle === 'none' ? null : css(row).outlineColor };
      });
      const onHighlight = (got, state) => {
        assert.equal(got.ground, system.Highlight, `${theme} ${state}: the row keeps Highlight`);
        for (const part of ['title', 'glyph', 'archive', 'archiveGlyph']) assert.equal(got[part], system.HighlightText, `${theme} ${state}: ${part} takes HighlightText`);
        // A Canvas backplate behind HighlightText text hides it, so the title and Archive opt out.
        assert.deepEqual(got.backplate, ['none', 'none'], `${theme} ${state}: the title and Archive draw no backplate`);
      };
      await page.mouse.move(0, 0);
      onHighlight(await paint(), 'at rest');
      await archive.focus();
      const focused = await paint();
      onHighlight(focused, 'Archive focused');
      assert.equal(focused.ring, system.HighlightText, `${theme}: Archive's ring takes HighlightText, not the Highlight of its ground`);
      await archive.hover();
      const hovered = await paint();
      assert.equal(hovered.archiveGround, system.ButtonFace, `${theme}: Archive under the pointer takes ButtonFace`);
      assert.equal(hovered.archive, system.ButtonText, `${theme}: Archive under the pointer takes ButtonText`);
      // The chosen row's HighlightText ring is for the focused row only, so Archive on ButtonFace keeps its own (#1018).
      assert.ok(hovered.ring && hovered.ring !== system.HighlightText, `${theme}: Archive under the pointer keeps its own ring, not the row's HighlightText`);
      await page.mouse.move(0, 0);
      await page.locator('.ui-dropdown__item.is-selected .ui-dropdown__open').focus();
      const title = await paint();
      onHighlight(title, 'title focused');
      assert.ok(title.rowRing && title.rowRing !== system.Highlight, `${theme}: the title's ring on the row differs from Highlight`);
      await page.close();
    }
  } finally { await browser.close(); }
});

// #1044: a Badge and an Avatar mark a fact by their fill, which forced colours drop. Each keeps a
// 1px CanvasText edge and its normal box, so it still reads as a chip or a round mark beside plain
// text. The dashed ring of no one keeps its own dashes. It measures a fixture, not every story.
const keepsEdge = (got, system, state) => {
  for (const part of ['badge', 'avatar']) {
    assert.equal(got[part].edge, `1px solid ${system.text}`, `${state}: the ${part} draws a 1px CanvasText edge`);
    assert.notEqual(system.text, system.canvas, `${state}: the edge differs from the canvas`);
  }
  assert.match(got.empty.edge, /^1px dashed /, `${state}: the empty avatar keeps its dashed ring`);
};
test('forced colours keep the edge of a badge and an avatar', { skip: !enabled }, async () => {
  const imported = await import(process.env.UI_PLAYWRIGHT || 'playwright');
  const playwright = imported.default || imported;
  const browser = await playwright.chromium.launch({ executablePath: process.env.UI_CHROME || undefined, args: ['--no-sandbox'] });
  const read = (page) => page.evaluate(() => Object.fromEntries([['badge', '.ui-badge'], ['avatar', '.ui-avatar--h2'], ['empty', '.ui-avatar--empty']]
    .map(([part, selector]) => {
      const el = document.querySelector(selector);
      const css = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return [part, { edge: `${css.borderTopWidth} ${css.borderTopStyle} ${css.borderTopColor}`, size: [box.width, box.height] }];
    })));
  try {
    let measured = 0;
    for (const theme of ['light', 'dark']) {
      const html = `<html data-theme="${theme}"><head><style>${cssText}</style></head><body>
        <span class="ui-badge ui-badge--info">Answer changed</span> <span class="ui-avatar ui-avatar--h2">AM</span> Alex Morgan
        <span class="ui-avatar ui-avatar--empty"></span></body></html>`;
      const plain = await browser.newPage();
      await plain.setContent(html);
      const normal = await read(plain);
      await plain.close();
      const page = await browser.newPage({ forcedColors: 'active' });
      await page.setContent(html);
      const system = await page.evaluate(() => Object.fromEntries([['text', 'CanvasText'], ['canvas', 'Canvas']].map(([key, name]) => {
        const probe = document.createElement('span');
        probe.style.color = name;
        document.body.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return [key, value];
      })));
      const forced = await read(page);
      keepsEdge(forced, system, theme);
      for (const part of ['badge', 'avatar']) assert.deepEqual(forced[part].size, normal[part].size, `${theme}: the ${part} keeps its size`);
      measured++;
      await page.addStyleTag({ content: '@media (forced-colors: active) { .ui-badge, .ui-avatar { border: 0 !important; } }' });
      const removed = await read(page);
      assert.throws(() => keepsEdge(removed, system, 'mutated'), 'a badge or an avatar with no edge fails the browser check');
      await page.close();
    }
    assert.equal(measured, 2, 'both themes were measured');
  } finally { await browser.close(); }
});
