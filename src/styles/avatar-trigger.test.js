/* Rule: a picker trigger holding a mark is as high as a trigger without one. In a field
 * that is 42px: the 16px line, 12px of padding on each side and the 1px edges. #812
 * why: docs/components/content-and-status.md#avatar
 *
 * The mark is 24px and gives back room with a negative block margin on each side, so the
 * row stays as tall as the 16px value line. A pull of 3px left the row 18px and the
 * trigger 44px; 4px leaves 16px.
 *
 * Limits: the fixture pins the trigger's line to 16px, because the kit's own face sets a
 * `normal` line that depends on the font file and this host has none; the built Storybook
 * measure in the PR carries the real face. It reads the pull and does the arithmetic
 * against the 16px value line a browser measured; it does not lay anything out.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(path.join(root, p), 'utf8');
const VALUE_LINE = 16;
const PULL = /--ui-avatar-pull:\s*(\d+)px/;

test('the pull gives back exactly the room the 24px mark takes over the value line', () => {
  const m = PULL.exec(read('src/styles/dropdown.css'));
  assert.ok(m, 'dropdown.css no longer declares --ui-avatar-pull');
  assert.equal(24 - 2 * Number(m[1]), VALUE_LINE, `a pull of ${m[1]}px leaves the mark ${24 - 2 * Number(m[1])}px against a ${VALUE_LINE}px value line`);
});

test('a pull of 3px is rejected by the sweep', () => {
  const css = read('src/styles/dropdown.css').replace(PULL, '--ui-avatar-pull: 3px');
  assert.notEqual(css, read('src/styles/dropdown.css'));
  assert.notEqual(24 - 2 * Number(PULL.exec(css)[1]), VALUE_LINE);
});
