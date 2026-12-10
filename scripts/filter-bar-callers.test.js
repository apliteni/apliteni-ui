/* Rule: a FilterBar takes no `onRemove` (#885), so no caller may pass it.
 *
 * The prop is gone from FilterBarProps. A caller that still passes it compiles
 * nothing and clears nothing: the prop is dead, but a reader sees a remove
 * action that never runs. The sweep reads the tracked sources, not only the
 * stories one review saw, and fails when any FilterBar element still carries
 * `onRemove`. It leaves FileDrop's own `onRemove` alone, because that one is
 * real and lives on a FileDrop element.
 *
 * why: docs/components/bars.md#filter-bar
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** The tracked source modules, absolute paths. A test, a type declaration and a
 *  built output are not subjects: a test may hold the removed prop as a fixture,
 *  and a build does not ship callers. */
const subjects = () => execFileSync('git', ['ls-files', '--', '*.ts', '*.tsx', '*.js'], { cwd: root, encoding: 'utf8' })
  .split('\n').filter(Boolean)
  .filter((file) => !/\.(test|spec)\./.test(file) && !/\.d\.ts$/.test(file))
  .map((file) => path.join(root, file));

/** `{ file, line }` for every FilterBar element that writes `onRemove` inside
 *  the 400 characters after its opening tag — room for any prop list written so
 *  far, and far past the longest one today. */
const staleIn = (files) => files.flatMap((file) => {
  const text = readFileSync(file, 'utf8');
  const found = [];
  for (const match of text.matchAll(/<FilterBar\b/g)) {
    if (/onRemove\s*=/.test(text.slice(match.index, match.index + 400))) {
      found.push({ file: path.relative(root, file), line: text.slice(0, match.index).split('\n').length });
    }
  }
  return found;
});

test('no FilterBar caller passes the removed onRemove prop', () => {
  assert.deepEqual(staleIn(subjects()), [],
    'a FilterBar caller still passes `onRemove`, which #885 removed from FilterBarProps');
});

test('the sweep sees a stale FilterBar caller', () => {
  const dir = mkdtempSync(path.join(root, '.filter-bar-callers-'));
  try {
    const file = path.join(dir, 'stale.tsx');
    writeFileSync(file, '<FilterBar onChange={noop} onRemove={noop} onClear={noop} />');
    assert.equal(staleIn([file]).length, 1,
      'a synthetic caller with `onRemove` must be caught');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
