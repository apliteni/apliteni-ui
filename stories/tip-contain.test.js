/* Rule: an open readout shows whole, and opening it changes the size of nothing. An
 * ancestor too small to hold it, such as a pinned name cell that cuts its text on a
 * phone, does not cut it, and no sticky cell paints over it (#814).
 * docs/components/overlays.md#tooltip states it.
 *
 * Limits: the source half finds the story files that render a React Tooltip, which
 * are the subjects of the browser measurement recorded on the pull request. It does
 * not open a readout itself: jsdom moves no page and lays out nothing.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The story files that render a React Tooltip, relative to the root. */
function tipStoryFiles() {
  const dir = path.join(root, 'react/src');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.stories.tsx') && /<Tooltip\b/.test(readFileSync(path.join(dir, f), 'utf8')))
    .map((f) => `./react/src/${f}`);
}

test('the source half finds the story files that render a readout', () => {
  const files = tipStoryFiles();
  assert.ok(files.includes('./react/src/Tooltip.stories.tsx'), `the Tooltip stories are not found: ${files}`);
  // A count that falls means a subject was lost. Raise it when a story file adds a readout.
  // The Period picker showcase was the third, and it went at the owner's word (#987).
  assert.ok(files.length >= 2, `only ${files.length} story files render a Tooltip: ${files}`);
});
