// A ghost-danger button keeps the ghost's no-box rest and takes the danger ink on
// hover and on keyboard focus, in both themes. It keeps the ghost's disabled state:
// no box, and the bare disabled ink. The contrast of that ink is measured in
// stories/signal-contrast.test.js; this file reads the cascade, not the paint.
//
// why: docs/components/actions.md#button, guidelines/destructive-actions.md
//
// Limit: :hover and :focus-visible are read as classes in JSDOM, and the colours
// are the substituted tokens, not a rendered paint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { substitute, tokensFor } from '../../stories/lib/contrast.js';

const BUTTON = readFileSync(new URL('./button.css', import.meta.url), 'utf8');
const BASE = readFileSync(new URL('./base.css', import.meta.url), 'utf8');

const transparent = 'rgba(0, 0, 0, 0)';

const rgbOf = (value) => {
  const dom = new JSDOM(`<p style="color: ${value}"></p>`);
  try { return dom.window.getComputedStyle(dom.window.document.querySelector('p')).color; }
  finally { dom.window.close(); }
};

const states = (theme, { hover = false, focus = false, disabled = false } = {}) => {
  const vars = tokensFor(theme, 'default');
  const css = `${substitute(BASE, vars)}${substitute(BUTTON, vars)}`
    .replaceAll(':hover', '.is-hover')
    .replaceAll(':focus-visible', '.is-focus');
  const attrs = disabled ? ' disabled' : '';
  const dom = new JSDOM(`<style>${css}</style><button class="ui-btn ui-btn--ghost-danger"${attrs}>Remove</button>`);
  const button = dom.window.document.querySelector('button');
  if (hover) button.classList.add('is-hover');
  if (focus) button.classList.add('is-focus');
  const style = dom.window.getComputedStyle(button);
  const read = {
    background: style.backgroundColor,
    border: style.borderTopColor,
    color: style.color,
    outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`,
    offset: style.outlineOffset,
  };
  dom.window.close();
  return { read, vars };
};

for (const theme of ['light', 'dark']) {
  test(`a ghost-danger button is boxless with body ink at rest, in ${theme}`, () => {
    const { read, vars } = states(theme);
    assert.equal(read.background, transparent, 'rest fill');
    assert.equal(read.border, transparent, 'rest edge');
    assert.equal(read.color, rgbOf(substitute('var(--text)', vars)), 'rest ink');
  });

  test(`a ghost-danger button turns its ink the danger colour on hover, in ${theme}`, () => {
    const { read, vars } = states(theme, { hover: true });
    assert.equal(read.background, transparent, 'hover fill stays boxless');
    assert.equal(read.border, transparent, 'hover edge stays boxless');
    assert.equal(read.color, rgbOf(substitute('var(--pink)', vars)), 'hover ink');
  });

  test(`a ghost-danger button keeps the kit ring and the danger ink on focus, in ${theme}`, () => {
    const { read, vars } = states(theme, { focus: true });
    assert.equal(read.outline, `1px solid ${rgbOf(substitute('var(--ring-color)', vars))}`, 'focus ring');
    assert.equal(read.offset, '2px', 'ring offset');
    assert.equal(read.background, transparent, 'focus fill stays boxless');
    assert.equal(read.border, transparent, 'focus edge stays boxless');
    assert.equal(read.color, rgbOf(substitute('var(--pink)', vars)), 'focus ink');
  });

  test(`a ghost-danger button keeps the ghost's disabled paint, in ${theme}`, () => {
    const { read, vars } = states(theme, { disabled: true });
    assert.equal(read.background, transparent, 'disabled fill stays boxless');
    assert.equal(read.border, transparent, 'disabled edge stays boxless');
    assert.equal(read.color, rgbOf(substitute('var(--disabled-ink-bare)', vars)), 'disabled ink');
  });
}
