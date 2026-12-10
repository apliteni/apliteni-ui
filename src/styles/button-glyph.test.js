// What button.css gives a button's glyphs at each size, a link button and a quiet button on hover, and an sm button's height, on the React Button's markup.
// The cascade is resolved in JSDOM; nothing is laid out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { markup } from '../../stories/lib/react-markup.js';
import { substitute, tokensFor } from '../../stories/lib/contrast.js';

const css = substitute(readFileSync(new URL('./button.css', import.meta.url), 'utf8'),
  tokensFor('dark', 'default'));

// Limit: substitute() collapses a component-local property to its last definition, so the
// link tests drop --btn-font and --btn-line and let JSDOM resolve them through the cascade.
const linkCss = substitute(readFileSync(new URL('./button.css', import.meta.url), 'utf8'),
  (() => { const vars = new Map(tokensFor('dark', 'default')); vars.delete('--btn-font'); vars.delete('--btn-line'); return vars; })());

const glyphs = async (size, sheet = css) => {
  const html = await markup(({ h, kit }) => h(kit.Button, { size, icon: 'copy', iconRight: 'arrowRight' }, 'Copy'));
  const dom = new JSDOM(`<style>${sheet}</style>${html}`);
  try {
    return [...dom.window.document.querySelectorAll('svg')].map((svg) => {
      const style = dom.window.getComputedStyle(svg);
      return { width: style.width, height: style.height, stroke: style.strokeWidth };
    });
  } finally {
    dom.window.close();
  }
};

test('xs sizes both glyph slots while existing sizes keep their glyph dimensions', async () => {
  for (const size of ['xs', 'sm', 'md', 'lg']) {
    const found = await glyphs(size);
    assert.equal(found.length, 2, `${size}: the button draws a leading and a trailing glyph`);
    for (const g of found) {
      assert.equal(g.width, size === 'xs' ? '13px' : '16px', `${size}: glyph width`);
      assert.equal(g.height, g.width, `${size}: glyph is square`);
      assert.equal(g.stroke, size === 'xs' ? '2.8' : '2.4', `${size}: glyph stroke`);
    }
  }
});

test('the check reports an xs glyph that keeps the default size', async () => {
  const broken = css.replace(/\.ui-btn--xs[^{]*svg[^{]*\{[^}]*\}/g, '');
  assert.notEqual(broken, css, 'no xs glyph rule found to remove');
  assert.notEqual((await glyphs('xs', broken))[0].width, '13px');
});

// A hovered link button keeps one underline: the label's, at its offset (#765). JSDOM has no
// pointer, so the sheet's :hover is read as a class. It reads the cascade, not the paint.
const hovered = async () => {
  const html = await markup(({ h, kit }) => h(kit.Button, { variant: 'link' }, 'Open report'));
  const dom = new JSDOM(`<style>${linkCss.replaceAll(':hover', '.is-hover')}</style>${html}`);
  try {
    const button = dom.window.document.querySelector('.ui-btn--link');
    button.classList.add('is-hover');
    const label = button.querySelector('.ui-btn__label');
    const style = (el) => dom.window.getComputedStyle(el);
    return {
      button: style(button).textDecoration,
      color: style(button).color,
      label: style(label).textDecoration,
      offset: style(label).textUnderlineOffset,
    };
  } finally {
    dom.window.close();
  }
};

test('a hovered link button underlines its label once, at the label offset', async () => {
  const found = await hovered();
  assert.ok(!/underline/.test(found.button), `the button draws a second underline: ${found.button}`);
  assert.match(found.label, /underline/);
  assert.equal(found.offset, '2.6px', 'the underline sits 0.2em under the label');
  assert.equal(found.color, 'rgb(255, 255, 255)');
});

const inlineLink = async (container, size) => {
  const html = await markup(({ h, kit }) => h(container, { style: { fontSize: '18px', lineHeight: '27px' } },
    'Created by ', h(kit.Button, { variant: 'link', size }, 'Maya Lindqvist')));
  const dom = new JSDOM(`<style>${linkCss}</style>${html}`);
  try {
    const button = dom.window.document.querySelector('.ui-btn--link');
    const style = dom.window.getComputedStyle(button);
    return { font: style.fontSize, line: style.lineHeight, min: style.minHeight, pad: style.paddingTop, edge: style.borderTopWidth };
  } finally {
    dom.window.close();
  }
};

test('a link button in a line of text takes the line size and leading, and adds no box', async () => {
  assert.deepEqual(await inlineLink('p'), { font: '18px', line: '27px', min: '0px', pad: '0px', edge: '0px' });
});

test('a link button in a text div takes the line size and leading', async () => {
  assert.deepEqual(await inlineLink('div'), { font: '18px', line: '27px', min: '0px', pad: '0px', edge: '0px' });
});

test('a link button in a table cell takes the line size and leading', async () => {
  const html = await markup(({ h, kit }) => h('table', null,
    h('tbody', null, h('tr', null,
      h('td', { style: { fontSize: '18px', lineHeight: '27px' } },
        'Created by ', h(kit.Button, { variant: 'link' }, 'Maya Lindqvist'))))));
  const dom = new JSDOM(`<style>${linkCss}</style>${html}`);
  try {
    const button = dom.window.document.querySelector('.ui-btn--link');
    const style = dom.window.getComputedStyle(button);
    assert.deepEqual(
      { font: style.fontSize, line: style.lineHeight, min: style.minHeight, pad: style.paddingTop, edge: style.borderTopWidth },
      { font: '18px', line: '27px', min: '0px', pad: '0px', edge: '0px' });
  } finally {
    dom.window.close();
  }
});

test('an sm link in a line of text keeps its size and its own leading, so the line does not grow', async () => {
  assert.deepEqual(await inlineLink('p', 'sm'), { font: '13px', line: '16px', min: '0px', pad: '0px', edge: '0px' });
});

const standaloneLink = async () => {
  const html = await markup(({ h, kit }) => h(kit.Button, { variant: 'link' }, 'Open report'));
  const dom = new JSDOM(`<style>${linkCss}</style>${html}`);
  try {
    const button = dom.window.document.querySelector('.ui-btn--link');
    const style = dom.window.getComputedStyle(button);
    return { font: style.fontSize, line: style.lineHeight, min: style.minHeight };
  } finally {
    dom.window.close();
  }
};

test('a standalone link button keeps the 13px base size and the 24px tap floor', async () => {
  assert.deepEqual(await standaloneLink(), { font: '13px', line: '16px', min: '24px' });
});

const sizedLink = async (size) => {
  const html = await markup(({ h, kit }) => h(kit.Button, { variant: 'link', size }, 'Open report'));
  const dom = new JSDOM(`<style>${linkCss}</style>${html}`);
  try {
    const button = dom.window.document.querySelector('.ui-btn--link');
    const style = dom.window.getComputedStyle(button);
    return { font: style.fontSize, min: style.minHeight };
  } finally {
    dom.window.close();
  }
};

test('an sm or lg link keeps its size font and the 24px tap floor', async () => {
  assert.deepEqual(await sizedLink('sm'), { font: '13px', min: '24px' });
  assert.deepEqual(await sizedLink('lg'), { font: '15px', min: '24px' });
});

// An sm button and a pill dropdown trigger stand level at 32px. #814
// The trigger's line is the button's tight line since #822. If it is `normal`, this reads
// IBM Plex Sans's normal line, 1.3 of its size (ascender 1025 and descender 275 per 1000).
// Limit: nothing here lays the line out, and a fallback face draws another line.
test('an sm button is 32px tall with or without a glyph, level with a pill trigger', async () => {
  for (const icon of [undefined, 'copy']) {
    const html = await markup(({ h, kit }) => h(kit.Button, { size: 'sm', icon }, 'Export'));
    const dom = new JSDOM(`<style>${css}</style>${html}`);
    try {
      assert.equal(dom.window.getComputedStyle(dom.window.document.querySelector('.ui-btn')).minHeight, '32px', `glyph ${icon}`);
    } finally {
      dom.window.close();
    }
  }
  const dropdown = substitute(readFileSync(new URL('./dropdown.css', import.meta.url), 'utf8'), tokensFor('dark', 'default'));
  const dom = new JSDOM(`<style>${dropdown}</style><button class="ui-dropdown__trigger">All</button>`);
  try {
    const s = dom.window.getComputedStyle(dom.window.document.querySelector('button'));
    const px = (v) => parseFloat(v);
    const drawn = px(s.paddingTop) + px(s.paddingBottom) + px(s.borderTopWidth) + px(s.borderBottomWidth)
      + (s.lineHeight === 'normal' ? Math.round(px(s.fontSize) * 1.3) : px(s.lineHeight));
    assert.equal(drawn, 32, `trigger: ${s.paddingTop} padding, ${s.fontSize} type, ${s.lineHeight} line`);
  } finally {
    dom.window.close();
  }
});

// A secondary, outline or soft button answers a pointer with a grey fill and keeps its own edge:
// no accent at rest, on hover or when pressed. A ghost button takes the grey fill and no edge on hover. Only
// primary takes the accent edge, and danger its pink edge (#1027).
// Keyboard focus draws the kit ring, as on every control; the approved prototype does the same. #979
// Limit: :hover is read as a class, and the colours are the substituted tokens, not a paint.
const quietHover = async (theme, variant, sheet = readFileSync(new URL('./button.css', import.meta.url), 'utf8')) => {
  const vars = tokensFor(theme, 'default');
  const html = await markup(({ h, kit }) => h(kit.Button, { variant }, 'Import'));
  const dom = new JSDOM(`<style>${substitute(sheet, vars).replaceAll(':hover', '.is-hover')}</style>${html}`);
  try {
    const button = dom.window.document.querySelector('.ui-btn');
    const rest = dom.window.getComputedStyle(button);
    const before = { background: rest.backgroundColor, border: rest.borderTopColor };
    button.classList.add('is-hover');
    const hover = dom.window.getComputedStyle(button);
    return { before, background: hover.backgroundColor, border: hover.borderTopColor, color: hover.color };
  } finally {
    dom.window.close();
  }
};
const rgbOf = (value) => {
  const dom = new JSDOM(`<p style="color: ${value}"></p>`);
  try { return dom.window.getComputedStyle(dom.window.document.querySelector('p')).color; } finally { dom.window.close(); }
};

for (const theme of ['light', 'dark']) {
  test(`a quiet button takes the grey fill on hover and keeps its edge, in ${theme}`, async () => {
    const vars = tokensFor(theme, 'default');
    const grey = rgbOf(substitute('var(--surface-3)', vars));
    const darker = rgbOf(substitute('var(--border-strong)', vars));
    const secondary = await quietHover(theme, 'secondary');
    assert.equal(secondary.background, grey, 'secondary hover fill');
    assert.equal(secondary.border, secondary.before.border, 'secondary keeps its edge');
    const outline = await quietHover(theme, 'outline');
    assert.equal(outline.background, grey, 'outline hover fill');
    assert.equal(outline.border, outline.before.border, 'outline keeps its edge');
    const soft = await quietHover(theme, 'soft');
    assert.equal(soft.before.background, grey, 'soft rest fill');
    assert.equal(soft.before.border, 'rgba(0, 0, 0, 0)', 'soft has no edge');
    assert.equal(soft.background, darker, 'soft hover fill');
    assert.equal(soft.border, 'rgba(0, 0, 0, 0)', 'soft has no edge on hover');
    assert.equal(soft.color, rgbOf(substitute('var(--strong)', vars)));
    const ghost = await quietHover(theme, 'ghost');
    assert.equal(ghost.background, grey, 'ghost hover fill');
    assert.equal(ghost.border, 'rgba(0, 0, 0, 0)', 'ghost takes an edge on hover');
    // A danger button takes its pink edge and ink on hover, never the accent edge. #1027
    const pink = rgbOf(substitute('var(--pink)', vars));
    const danger = await quietHover(theme, 'danger');
    assert.equal(danger.border, pink, 'danger hover edge');
    assert.equal(danger.color, pink, 'danger hover ink');
  });
}

test('the check reports the accent hover edge back on a quiet button', async () => {
  const sheet = readFileSync(new URL('./button.css', import.meta.url), 'utf8');
  const broken = sheet.replace('.ui-btn.ui-btn--primary:hover:not(:focus-visible)', '.ui-btn:hover:not(:focus-visible)');
  assert.notEqual(broken, sheet, 'no primary hover edge found to widen');
  const vars = tokensFor('light', 'default');
  assert.equal((await quietHover('light', 'outline', broken)).border, rgbOf(substitute('var(--accent)', vars)));
  // The 0.235.1 case (#1027): the wide accent edge outranks the danger hover edge.
  assert.equal((await quietHover('light', 'danger', broken)).border, rgbOf(substitute('var(--accent)', vars)));
  // The review's case (#979): the edge rule listing ghost again.
  const ghosted = sheet.replace('.ui-btn.ui-btn--primary:hover:not(:focus-visible)', '.ui-btn:is(.ui-btn--primary, .ui-btn--ghost):hover:not(:focus-visible)');
  assert.equal((await quietHover('light', 'ghost', ghosted)).border, rgbOf(substitute('var(--accent)', vars)));
  // The ghost fill of the review's case (#979): the ground, so the hover showed nothing.
  const grounded = sheet.replace(/(\.ui-btn--ghost:hover \{[^}]*?background: )var\(--surface-3\)/, '$1var(--surface)');
  assert.notEqual(grounded, sheet, 'no ghost hover fill found to change');
  assert.notEqual((await quietHover('light', 'ghost', grounded)).background, rgbOf(substitute('var(--surface-3)', vars)));
});

// Keyboard focus on a quiet button: the kit ring is the one indicator, and the paint under it stays
// the rest paint, so focus adds no accent edge or fill. The ring is the kit's for every control, and
// its contrast is the accessibility floor's to measure. #979
// Limit: :focus-visible is read as a class in JSDOM, and the colours are substituted tokens.
const quietFocus = async (theme, variant, sheet = readFileSync(new URL('./button.css', import.meta.url), 'utf8')) => {
  const vars = tokensFor(theme, 'default');
  const base = readFileSync(new URL('./base.css', import.meta.url), 'utf8');
  const html = await markup(({ h, kit }) => h(kit.Button, { variant }, 'Import'));
  const dom = new JSDOM(`<style>${substitute(base + sheet, vars).replaceAll(':focus-visible', '.is-focus')}</style>${html}`);
  try {
    const button = dom.window.document.querySelector('.ui-btn');
    const rest = dom.window.getComputedStyle(button);
    const before = { background: rest.backgroundColor, border: rest.borderTopColor };
    button.classList.add('is-focus');
    const f = dom.window.getComputedStyle(button);
    return { before, background: f.backgroundColor, border: f.borderTopColor, outline: `${f.outlineWidth} ${f.outlineStyle} ${f.outlineColor}`, offset: f.outlineOffset };
  } finally {
    dom.window.close();
  }
};

for (const theme of ['light', 'dark']) {
  test(`a focused quiet button keeps its rest paint under the kit ring, in ${theme}`, async () => {
    const vars = tokensFor(theme, 'default');
    const ring = `1px solid ${rgbOf(substitute('var(--ring-color)', vars))}`;
    for (const variant of ['soft', 'outline', 'secondary']) {
      const focus = await quietFocus(theme, variant);
      assert.equal(focus.outline, ring, `${variant}: focus draws the kit ring`);
      assert.equal(focus.offset, '2px', `${variant}: the ring stands 2px off`);
      assert.equal(focus.background, focus.before.background, `${variant}: focus keeps the rest fill`);
      assert.equal(focus.border, focus.before.border, `${variant}: focus keeps the rest edge`);
    }
  });
}

test('the focus check reports an accent edge added under the ring', async () => {
  const sheet = readFileSync(new URL('./button.css', import.meta.url), 'utf8');
  const broken = `${sheet}\n.ui-btn--outline:focus-visible { border-color: var(--accent); }`;
  const focus = await quietFocus('light', 'outline', broken);
  assert.notEqual(focus.border, focus.before.border, 'an accent edge on focus passed');
});
