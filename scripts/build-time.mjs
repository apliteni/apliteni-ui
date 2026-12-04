#!/usr/bin/env node
/**
 * build-time — fail `npm run build` that takes longer than one minute.
 *
 * why: issue #1028
 *
 * The build must finish in one minute or less. A build that grows past the
 * limit stays past it, because nothing measures it. This check times
 * `npm run build` for real, so a build that is over the limit fails, and so
 * does a build that could not be measured.
 *
 * The subject is `npm run build`, the root command that runs the react/tsup
 * build. The limit is BUILD_LIMIT_MS, one minute, the number issue #1028 set.
 * On the build host the build takes about 1.2 s, so the limit leaves a wide
 * margin for a slower machine.
 *
 * Usage: node scripts/build-time.mjs [<dir>]
 *
 * Exit 0 and the measured time when the build finishes within the limit.
 * Exit 1 when it is over the limit, or when it was not measured.
 */

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const execFileAsync = promisify(execFile);

/** One minute in milliseconds. The number issue #1028 set. */
export const BUILD_LIMIT_MS = 60_000;

/**
 * One measured build's verdict.
 *
 * @param {number} elapsedMs  how long `npm run build` took
 * @param {number} limitMs    the limit to hold it to
 * @returns {{elapsedMs: number, limitMs: number, over: boolean}}
 */
export function verdictFor(elapsedMs, limitMs = BUILD_LIMIT_MS) {
  return { elapsedMs, limitMs, over: elapsedMs > limitMs };
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Time `npm run build` in `cwd`, and return its elapsed milliseconds.
 * Rejects when the build fails or the wait exceeds the timeout, so a build
 * that is not measured is a failure, not a pass.
 */
async function timeBuild(cwd) {
  const started = performance.now();
  await execFileAsync('npm', ['run', 'build'], {
    cwd,
    encoding: 'utf8',
    // Three minutes: well past the one-minute limit, so an over-limit build is
    // still measured and rejected, while a wedged build fails as unmeasured.
    timeout: 180_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  return performance.now() - started;
}

async function main(argv) {
  const cwd = argv[0] ? resolve(argv[0]) : root;
  let elapsedMs;
  try {
    elapsedMs = await timeBuild(cwd);
  } catch (error) {
    process.stderr.write(`build-time: the build was not measured in ${cwd}: ${error.message}\n`);
    process.exitCode = 1;
    return;
  }

  const { limitMs, over } = verdictFor(elapsedMs);
  process.stdout.write(
    `npm run build took ${(elapsedMs / 1000).toFixed(2)} s; the limit is ${(limitMs / 1000).toFixed(0)} s.\n`,
  );
  if (over) {
    process.stderr.write(
      `build-time: npm run build took ${(elapsedMs / 1000).toFixed(2)} s, over the ` +
        `${(limitMs / 1000).toFixed(0)} s limit.\n`,
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}
