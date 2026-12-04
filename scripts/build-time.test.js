/* Rule: the build-time gate times `npm run build` and rejects a build over one
 * minute.
 *
 * why: issue #1028
 *
 * The subject here is the TOOL, never a particular build's speed. The verdict
 * is exercised against over-limit, at-limit and under-limit times, so the limit
 * rejects what it claims to. The CLI half runs the real build and is gated
 * behind BUILD_TIME_CLI=1, because it rebuilds react/dist and nothing in the
 * test suite may do that while stories render from it (#736).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { BUILD_LIMIT_MS, verdictFor } from './build-time.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

test('the limit is one minute', () => {
  assert.equal(BUILD_LIMIT_MS, 60_000, 'the limit is the number issue #1028 set, stated in one place');
});

test('a build over the limit is rejected, and one on or under it is not', () => {
  assert.deepStrictEqual(verdictFor(60_001), { elapsedMs: 60_001, limitMs: 60_000, over: true },
    'one millisecond over the limit is over');
  assert.deepStrictEqual(verdictFor(60_000), { elapsedMs: 60_000, limitMs: 60_000, over: false },
    'a build that lands on the limit is within it');
  assert.deepStrictEqual(verdictFor(59_999), { elapsedMs: 59_999, limitMs: 60_000, over: false });
  assert.deepStrictEqual(verdictFor(1_200), { elapsedMs: 1_200, limitMs: 60_000, over: false },
    'the measured build on this host, about 1.2 s, is far within it');
});

test('the limit is a round number a reviewer can move in one place', () => {
  assert.equal(typeof BUILD_LIMIT_MS, 'number');
  assert.ok(BUILD_LIMIT_MS >= 30_000 && BUILD_LIMIT_MS <= 300_000,
    'a limit outside this range is not the one-minute figure issue #1028 set');
});

/* -- The CLI half -----------------------------------------------------------
 *
 * This is the exit code the command answers with, which no source test reads.
 * It is OFF unless the variable is set, because it runs `npm run build`, whose
 * tsup clean empties react/dist while the suite's other files render from it
 * (#736). Run it by hand:
 *
 *   BUILD_TIME_CLI=1 node --test scripts/build-time.test.js
 */

const RUN = process.env.BUILD_TIME_CLI === '1';

test('CLI: the real build is measured and within the limit',
  { skip: !RUN && 'set BUILD_TIME_CLI=1' }, () => {
    const run = spawnSync(process.execPath, [path.join(here, 'build-time.mjs')], { encoding: 'utf8', cwd: root });
    assert.equal(run.status, 0,
      `the CLI exited ${run.status} over a build that is within the limit\n${run.stdout}${run.stderr}`);
    const match = /npm run build took ([\d.]+) s; the limit is 60 s\./.exec(run.stdout);
    assert.ok(match, `the measurement did not print the time and the limit\n${run.stdout}`);
    assert.ok(Number(match[1]) < 60, `the measured build of ${match[1]} s is not under the one-minute limit`);
  });

test('CLI: a build that fails is not measured and exits 1',
  { skip: !RUN && 'set BUILD_TIME_CLI=1' }, () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'build-time-'));
    try {
      writeFileSync(path.join(dir, 'package.json'),
        JSON.stringify({ name: 'broken', version: '0.0.0', scripts: { build: 'exit 1' } }));
      const run = spawnSync(process.execPath, [path.join(here, 'build-time.mjs'), dir], { encoding: 'utf8' });
      assert.equal(run.status, 1, 'a build that fails is not measured, and must not pass');
      assert.match(run.stderr, /the build was not measured/,
        `the failure names the unmeasured build\n${run.stdout}${run.stderr}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
