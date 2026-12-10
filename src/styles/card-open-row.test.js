/* Rule: an open card row's band reaches past the text edge by the cell padding of a hover
 * table, on a wide screen and on a phone, so a band in a list and a band in a table in a
 * card stand out by the same distance. #987, the band of #1009.
 *
 * It reads `--cell-gap` of the plain hover table from table.css and `--ui-card-row-reach` of
 * the open row from card.css, each outside and inside the phone block, and fails a pair that
 * differs or a value it cannot find.
 *
 * Limits: it reads declarations and computes no layout. The band's measured reach, corner,
 * text edge and focus ring at 1280 and 390 are recorded on the pull request. The compact and
 * comfortable tables pad by their own steps, so they are left out.
 *
 * why: docs/components/content-and-status.md#card
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const PHONE = '@media (max-width: 560px)';
const TABLE = '.ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)';

/** Each rule as { selector, body, phone }, where phone says it sits in a phone block. */
const rulesOf = (css) => {
  const out = [];
  const stack = [];
  let at = 0;
  for (let i = 0; i < css.length; i += 1) {
    if (css[i] === '{') {
      const head = css.slice(at, i).trim();
      if (head.startsWith('@')) { stack.push(head); at = i + 1; continue; }
      const end = css.indexOf('}', i);
      out.push({ selector: head, body: css.slice(i + 1, end), phone: stack.includes(PHONE) });
      i = end; at = end + 1;
    } else if (css[i] === '}') { stack.pop(); at = i + 1; }
  }
  return out;
};

/** The value of `name` in the first rule whose selector `match` takes, outside or inside a phone block. */
export const valueOf = (css, match, name, phone) => {
  for (const rule of rulesOf(css)) {
    if (rule.phone !== phone || !match(rule.selector)) continue;
    const value = new RegExp(`${name}\\s*:\\s*([^;]+)`).exec(rule.body)?.[1].trim();
    if (value) return value;
  }
  return undefined;
};

export const checkReach = (tableCss, cardCss) => {
  const problems = [];
  for (const phone of [false, true]) {
    const where = phone ? 'on a phone' : 'on a wide screen';
    const gap = valueOf(tableCss, (s) => s === TABLE || s === `${TABLE}:is(*, .ui-table--comfortable)`, '--cell-gap', phone);
    const reach = valueOf(cardCss, (s) => s === '.ui-card__row--open', '--ui-card-row-reach', phone);
    if (!gap) problems.push(`table.css: no --cell-gap for a hover table ${where}`);
    if (!reach) problems.push(`card.css: no --ui-card-row-reach for an open row ${where}`);
    if (gap && reach && gap !== reach) problems.push(`${where} an open row reaches ${reach} and a table row ${gap}`);
  }
  return problems;
};

test('an open row reaches past the text edge by a hover table\'s cell padding', () => {
  assert.deepEqual(checkReach(read('table.css'), read('card.css')), []);
});

test('the check reports an open row that reaches by another step', () => {
  const card = read('card.css').replace('--ui-card-row-reach: var(--space-4);', '--ui-card-row-reach: var(--space-6);');
  assert.deepEqual(checkReach(read('table.css'), card), ['on a wide screen an open row reaches var(--space-6) and a table row var(--space-4)']);
  const phone = read('card.css').replace('--ui-card-row-reach: var(--space-3);', '--ui-card-row-reach: var(--space-4);');
  assert.deepEqual(checkReach(read('table.css'), phone), ['on a phone an open row reaches var(--space-4) and a table row var(--space-3)']);
});
