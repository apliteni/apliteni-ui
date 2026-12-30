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
// shell that reports the needed job's result and exits non-zero unless it
// passed. Extract that script so the guard can evaluate it for every result,
// not just read its text.
function gateRunScript(buildJob) {
  const run = buildJob.match(/run: \|\n((?:[ \t]+[^\n]*(?:\n|$))+)/);
  assert.ok(run, 'the build job has a run: | gate step');
  const lines = run[1].split('\n');
  lines.pop(); // the trailing newline produced an empty last line
  const indent = Math.min(...lines.map((line) => line.match(/^[ \t]*/)[0].length));
  return lines.map((line) => line.slice(indent)).join('\n');
}

// Substitute the compile result expression with a concrete value and run the gate
// as `sh`, returning the child result. The workflow's comparison is the gate: it
// exits non-zero unless the expression equals `success`.
function runGate(script, compileResult) {
  const substituted = script.replaceAll('${{ needs.compile.result }}', compileResult);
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

test('the compile job builds Storybook only, and no job runs a test suite', () => {
  // The unit suites moved out of CI entirely: a person runs them locally through
  // `make check` and `make check-slow`, and CI runs no tests at all. `compile` builds Storybook and no
  // test suite.
  const compile = ci.slice(ci.indexOf('  compile:'), ci.indexOf('  build:'));
  assert.match(compile, /name: Compile/,
    'the job that builds Storybook is named Compile');
  assert.doesNotMatch(compile, /run:\s*npm test/,
    'the compile job runs no test suite');
  assert.match(compile, /run:\s*npm run build-storybook\b/,
    'the compile job builds Storybook');
  assert.match(compile, /upload-artifact@/,
    'the compile job uploads the Storybook artifact');
  assert.doesNotMatch(ci, /unit-tests/,
    'no unit-tests job remains in the workflow');
});

test('the build job needs compile only and fails unless it passed', () => {
  // Main branch protection requires the check named `build`. This job keeps
  // that name, reports the compile result, and exits non-zero unless it passed.
  const build = ci.slice(ci.indexOf('  build:'), ci.indexOf('  shipped-surface:'));
  assert.match(build, /needs:\s*\[compile\]/,
    'the build job needs compile only');
  assert.match(build, /if:\s*always\(\)/,
    'the build job runs even when compile fails');
  assert.match(build, /needs\.compile\.result/,
    'the build job reports the compile result');
  assert.doesNotMatch(build, /needs\.unit-tests\.result/,
    'the build job reports no unit-tests result');
  assert.match(build, /exit 1/,
    'the build job fails unless compile passed');
});

test('the build gate exits zero only when compile passed', () => {
  // Evaluate the actual gate shell for every compile result. The gate must exit
  // zero only for `success`, and non-zero for every other result.
  const build = ci.slice(ci.indexOf('  build:'), ci.indexOf('  shipped-surface:'));
  const script = gateRunScript(build);
  assert.match(script, /\$\{\{\s*needs\.compile\.result\s*\}\}/,
    'the gate substitutes the compile result');

  for (const result of ['success', 'failure', 'skipped', 'cancelled']) {
    const { status } = runGate(script, result);
    if (result === 'success') {
      assert.equal(status, 0, `compile ${result} passes the gate`);
    } else {
      assert.notEqual(status, 0, `compile ${result} fails the gate`);
    }
  }

  // The mutation this guard rejects: dropping the `if` comparison entirely
  // would make the gate always exit zero. Asserting the `failure` result
  // non-zero here proves the test fails under that mutation.
  const mutation = runGate(script, 'failure');
  assert.notEqual(mutation.status, 0,
    'compile failure must exit non-zero, the case a gate with no comparison would pass');
});
