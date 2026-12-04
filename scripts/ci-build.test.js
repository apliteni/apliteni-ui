// CI build path — react/dist is built exactly once per job, by `npm ci`'s root
// `prepare` (tsup). Every later tarball listing reads that build with
// `--ignore-scripts` instead of running tsup a second time. The shipped-surface
// half of that contract is pinned by scripts/shipped-surface.test.js; this file
// pins the workflow half.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
const security = readFileSync(new URL('../.github/workflows/security.yml', import.meta.url), 'utf8');

// The build job's gate step is a literal YAML block: its `run: |` script is the
// shell that reports the two needed jobs' results and exits non-zero unless
// both passed. Extract that script so the guard can evaluate it for every
// combination of results, not just read its text.
function gateRunScript(buildJob) {
  const run = buildJob.match(/run: \|\n((?:[ \t]+[^\n]*(?:\n|$))+)/);
  assert.ok(run, 'the build job has a run: | gate step');
  const lines = run[1].split('\n');
  lines.pop(); // the trailing newline produced an empty last line
  const indent = Math.min(...lines.map((line) => line.match(/^[ \t]*/)[0].length));
  return lines.map((line) => line.slice(indent)).join('\n');
}

// Substitute the two result expressions with concrete values and run the gate
// as `sh`, returning the child result. The workflow's `||` is the gate: it
// exits non-zero unless both expressions equal `success`.
function runGate(script, compileResult, unitResult) {
  const substituted = script
    .replaceAll('${{ needs.compile.result }}', compileResult)
    .replaceAll('${{ needs.unit-tests.result }}', unitResult);
  return spawnSync('sh', ['-c', substituted], { encoding: 'utf8' });
}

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

test('the build gate exits zero only when compile and unit-tests both passed', () => {
  // Evaluate the actual gate shell for every combination of the two needed
  // jobs' results. The gate must exit zero only for the one pair where both
  // are `success`, and non-zero for every other pair.
  const build = ci.slice(ci.indexOf('  build:'), ci.indexOf('  shipped-surface:'));
  const script = gateRunScript(build);
  assert.match(script, /\$\{\{\s*needs\.compile\.result\s*\}\}/,
    'the gate substitutes the compile result');
  assert.match(script, /\$\{\{\s*needs\.unit-tests\.result\s*\}\}/,
    'the gate substitutes the unit-tests result');

  const results = ['success', 'failure', 'skipped', 'cancelled'];
  for (const compile of results) {
    for (const unit of results) {
      const bothPassed = compile === 'success' && unit === 'success';
      const { status } = runGate(script, compile, unit);
      if (bothPassed) {
        assert.equal(status, 0,
          `compile ${compile} and unit-tests ${unit} pass the gate`);
      } else {
        assert.notEqual(status, 0,
          `compile ${compile} and unit-tests ${unit} fail the gate`);
      }
    }
  }

  // The mutation this guard rejects: turning the workflow's `||` into `&&`
  // would make the gate exit zero for compile success and a failed unit suite,
  // because `&&` only fails when both parts fail. This single pair is the one
  // that flips, so asserting it non-zero here proves the test fails under that
  // mutation.
  const mutation = runGate(script, 'success', 'failure');
  assert.notEqual(mutation.status, 0,
    'compile success and unit-tests failure must exit non-zero, the case a wrong && would pass');
});
