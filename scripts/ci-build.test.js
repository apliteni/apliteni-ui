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

test('the build-time job times the build and does not build before it', () => {
  // Its own job, so the timing is off the critical path. The install skips
  // scripts, so the only tsup build in the job is the one being timed.
  assert.match(ci, /run:\s*node scripts\/build-time\.mjs/,
    'the timing check runs the build-time script');
  assert.match(ci, /run:\s*npm ci --ignore-scripts\b/,
    'the install skips scripts, so the timed build is the only one');
});

test('the compile job builds Storybook only, and the unit suites run in their own job', () => {
  // The unit suites moved out of `compile` so the job a person watches stays
  // under one minute (issue #1028). `compile` runs no test suite.
  const compile = ci.slice(ci.indexOf('  compile:'), ci.indexOf('  unit-tests:'));
  assert.match(compile, /name: Compile/,
    'the job that builds Storybook is named Compile');
  assert.doesNotMatch(compile, /run:\s*npm test/,
    'the compile job runs no test suite');
  assert.match(compile, /run:\s*npm run build-storybook\b/,
    'the compile job builds Storybook');
  assert.match(compile, /upload-artifact@/,
    'the compile job uploads the Storybook artifact');

  const unit = ci.slice(ci.indexOf('  unit-tests:'), ci.indexOf('  build:'));
  assert.match(unit, /name: Unit tests/,
    'the job that runs the suites is named Unit tests');
  assert.match(unit, /run:\s*npm test --if-present/,
    'the root suite runs in the Unit tests job');
  assert.match(unit, /run:\s*npm test -w react/,
    'the React suite runs in the Unit tests job');
});

test('the build job needs compile and unit-tests and fails unless both passed', () => {
  // Main branch protection requires the check named `build`. This job keeps
  // that name, reports the two results, and exits non-zero unless both passed.
  const build = ci.slice(ci.indexOf('  build:'), ci.indexOf('  shipped-surface:'));
  assert.match(build, /needs:\s*\[compile,\s*unit-tests\]/,
    'the build job needs compile and unit-tests');
  assert.match(build, /if:\s*always\(\)/,
    'the build job runs even when a needed job fails');
  assert.match(build, /needs\.compile\.result/,
    'the build job reports the compile result');
  assert.match(build, /needs\.unit-tests\.result/,
    'the build job reports the unit-tests result');
  assert.match(build, /exit 1/,
    'the build job fails unless both needed jobs passed');
});
