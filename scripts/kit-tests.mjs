import { spawnSync } from 'node:child_process';
import { readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TREES = ['src', 'stories', 'site', 'scripts'];
const REPORTERS = ['./scripts/quiet-tests.mjs', './scripts/slow-tests.mjs']
  .flatMap((file) => [`--test-reporter=${file}`, '--test-reporter-destination=stdout']);

export const SLOW = [
  'scripts/icon-size-surfaces.test.js',
  'scripts/tag-on-bump.test.js',
  'src/styles/card-bleed.test.js',
  'src/styles/muted-ink.test.js',
  'stories/badge-tones.test.js',
  'stories/selected-fill.test.js',
];

export function kitTests() {
  const files = TREES.flatMap((tree) => readdirSync(path.join(ROOT, tree), { recursive: true })
    .filter((file) => file.endsWith('.test.js'))
    .map((file) => path.posix.join(tree, file))).sort();
  const absent = SLOW.filter((file) => !files.includes(file));
  if (absent.length) throw new Error(`kit-tests: SLOW names a file that does not exist: ${absent.join(', ')}`);
  return {
    fast: files.filter((file) => !SLOW.includes(file)),
    slow: files.filter((file) => SLOW.includes(file)),
  };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = kitTests()[process.argv[2]];
  if (!files) {
    console.error('usage: node scripts/kit-tests.mjs fast|slow');
    process.exit(2);
  }
  const run = spawnSync(process.execPath, ['--test', ...REPORTERS, ...files], { cwd: ROOT, stdio: 'inherit' });
  process.exit(run.status ?? 1);
}
