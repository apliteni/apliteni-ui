/* Rule: a ghost dropdown trigger that starts its row puts its value on the row's text edge, and
 * the pill hangs into the room before it. It starts its row first in a toolbar, and on a phone
 * first in the title-row tools, under a full-width toolbar field, or stacked in a card row.
 * On a phone it hangs 12px, so the pill and its focus ring stay inside the 16px page margin.
 * A ghost trigger that does not start its row keeps its place, as in a setting row on a phone. why: docs/components/actions.md#dropdown, #987
 *
 * Limits: it reads the declarations in dropdown.css, not the cascade.
 * The value stands 1px in, behind the trigger's transparent edge, as it does in a form field.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { markup } from '../../stories/lib/react-markup.js';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const { env } = process;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

// The rule this gate holds, deleted. Both halves must reject it.
const REMOVED = ['the row-start rule removed', /\.ui-toolbar > \.ui-dropdown:first-child:has\(> \.ui-dropdown__trigger--ghost\) \{[^}]*\}\n@media \(max-width: 560px\) \{\n  :is\([\s\S]*?\n  \}\n\}\n/, ''];
// The phone hang as wide as the page margin, so the ring leaves the view.
const WIDE = ['the phone hang set to 16px', /(:is\([\s\S]*?\{\n    --ui-dropdown-hang: )var\(--space-3\);/, '$1var(--space-4);'];
// The rule widened to every ghost trigger in a card row, at every width.
// The setting row pulled back too, though its control stands beside the label on a phone.
const SETTING = ['the setting row pulled back on a phone', /\.ui-card__row:not\(\.ui-card__row--setting, \.ui-card__row--open\) > \.ui-dropdown\)/, '.ui-card__row > .ui-dropdown)'];
const EVERY_ROW = ['the card row pulled back at every width', /(\.ui-toolbar > \.ui-dropdown:first-child):has/, '$1, .ui-card__row > .ui-dropdown:has'];

const mutate = (css, mutation) => {
  if (!mutation) return css;
  const broken = css.replace(mutation[1], mutation[2]);
  assert.notEqual(broken, css, `${mutation[0]}: the mutation did not apply, so it proves nothing`);
  return broken;
};

/** What the source rule lacks. */
function sourceFaults(mutation) {
  const css = decomment(mutate(read('src/styles/dropdown.css'), mutation));
  const out = [];
  const pull = 'margin-inline-start: calc(var(--ui-dropdown-hang) * -1)';
  if (!css.includes(`.ui-toolbar > .ui-dropdown:first-child:has(> .ui-dropdown__trigger--ghost) { ${pull}; }`)) out.push('no toolbar row-start rule');
  const phone = /@media \(max-width: 560px\) \{\n  :is\(([\s\S]*?)\):has\(> \.ui-dropdown__trigger--ghost\) \{([^}]*)\}/.exec(css);
  if (!phone) return [...out, 'no phone row-start rule'];
  const starts = splitSelectorList(phone[1]).map((s) => s.trim().replace(/\s+/g, ' '));
  for (const want of ['.ui-toolbar > .ui-dropdown:first-child', '.ui-app__title-row > .ui-app__tools > .ui-dropdown:first-child',
    '.ui-toolbar > :is(.ui-input, .ui-input-group) + .ui-dropdown', '.ui-card__row:not(.ui-card__row--setting, .ui-card__row--open) > .ui-dropdown']) {
    if (!starts.includes(want)) out.push(`the phone rule does not name ${want}`);
  }
  if (!/--ui-dropdown-hang: var\(--space-3\);/.test(phone[2])) out.push('the phone hang is not 12px');
  if (!phone[2].includes(pull)) out.push('the phone rule does not pull the trigger back');
  return out;
}

test('source: a ghost trigger that starts its row is pulled back by its hang', () => {
  assert.deepEqual(sourceFaults(), []);
});
for (const mutation of [REMOVED, WIDE, SETTING]) {
  test(`source: the gate rejects ${mutation[0]}`, () => {
    assert.ok(sourceFaults(mutation).length > 0);
  });
}

