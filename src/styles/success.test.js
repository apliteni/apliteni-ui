// What success.css guarantees about a confirmation's mark: the tier the markup no longer
// has keeps no rule, and the circled mark keeps its published size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the stylesheet keeps no rule for the tier the markup no longer has', () => {
  const css = readFileSync(new URL('./success.css', import.meta.url), 'utf8');
  assert.ok(!css.includes('ui-sx__eyebrow'),
    'src/styles/success.css still paints .ui-sx__eyebrow. A rule nothing emits is an invitation to '
    + 'hand-write the element back, and it keeps a rank note src/styles/type-ranks.test.js counts.');
});

/* `circled` is one size in every layout of the confirmation, and the docs publish it.
 *
 * Limits: this reads the declaration, it does not paint. It proves the sheet states
 * the number, not that a browser draws it.
 *
 * why: docs/components/content-and-status.md#success-confirmations
 */
const sizeOf = (css, selector) => {
  const rule = new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css);
  assert.ok(rule, `no rule for \`${selector}\` — it was renamed or removed, so nothing sizes that mark`);
  const w = /width:\s*([\d.]+)px/.exec(rule[1]);
  const h = /height:\s*([\d.]+)px/.exec(rule[1]);
  assert.ok(w && h, `\`${selector}\` stopped setting both a width and a height in px`);
  return { w: Number(w[1]), h: Number(h[1]) };
};

test('the confirmation draws the circled mark at the published 20px', () => {
  const successCss = readFileSync(new URL('./success.css', import.meta.url), 'utf8');
  const page = sizeOf(successCss, '.ui-sx--check-circled .ui-sx__check');
  assert.equal(page.w, page.h, 'the mark is square; a Lucide glyph in a 24 box has no other shape');
  // The guarantee is a number a reader can look up, so hold the number.
  assert.equal(page.w, 20,
    'the circled mark left 20px. That number is published in docs/components.md, react/README.md '
    + 'and site/changelog.mjs; change those in the same commit or put it back.');
});
