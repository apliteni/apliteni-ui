// CI build path — react/dist is built exactly once per job, by `npm ci`'s root
// `prepare` (tsup). Every later tarball listing reads that build with
// `--ignore-scripts` instead of running tsup a second time. The shipped-surface
// half of that contract is pinned by scripts/shipped-surface.test.js; this file
// pins the workflow half.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
const security = readFileSync(new URL('../.github/workflows/security.yml', import.meta.url), 'utf8');

test('CI builds react/dist exactly once, through npm ci', () => {
  // `npm ci` runs the root `prepare`, which builds react/dist with tsup. There
  // is no separate `npm run build` step after it; Storybook's build stays.
  assert.match(ci, /run:\s*npm ci\b/);
  assert.match(ci, /run:\s*npm run build-storybook\b/);
  assert.doesNotMatch(ci, /run:\s*npm run build(?: |$)/);
});

test('the package-contents pack lists the build, it does not rebuild it', () => {
  // `--ignore-scripts` skips `prepare`, so the pack reads the react/dist that
  // `npm ci` built above it instead of running tsup a second time.
  assert.match(security, /npm pack --dry-run --json --ignore-scripts/);
});
