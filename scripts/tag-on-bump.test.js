// Release automation — a failed publish must not become permanently green, and
// every number tag-on-bump.yml argues for is pinned by a measured test.
//
// Verify publication against npm, not just the release tag.
// Measure behavior instead of matching the source text.
//
// The long comments below sit on the test they belong to, and each says what
// that scenario proves and which shipped defect it exists for — a release the
// job called green, a deadline read from the wrong side. Moved to a document
// they would stop being reachable from the assertion that holds them.
import { test as nodeTest } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Two ceilings keep a stuck step bounded: each spawned step gets its own
// timeout, and every test gets a node:test timeout as the outer net for a
// loop that never spawns. A real hang fails in seconds instead of hours.
const STEP_TIMEOUT_MS = 20_000;
const TEST_TIMEOUT_MS = 30_000;

/**
 * node:test `test`, with a per-test timeout on every test.
 *
 * Handles the two forms this file uses: `test(name, fn)` and
 * `test(name, {skip}, fn)`.
 */
function test(name, optionsOrFn, maybeFn) {
  const fn = typeof optionsOrFn === 'function' ? optionsOrFn : maybeFn;
  const options = typeof optionsOrFn === 'function' ? {} : (optionsOrFn ?? {});
  return nodeTest(name, { timeout: TEST_TIMEOUT_MS, ...options }, fn);
}

/**
 * Fail the test rather than let a spawned step fall through to the real gh or
 * npm. `bin` is first on PATH, so resolving the name inside that same PATH
 * proves the stub shadows the real binary; a missing stub fails here, before
 * the step could reach the network.
 */
function assertStubsFirstOnPath(bin, names) {
  const pathEnv = `${bin}${path.delimiter}${process.env.PATH}`;
  const resolved = execFileSync(
    'sh',
    ['-c', `for n in ${names.join(' ')}; do command -v "$n" || { echo "missing stub: $n" >&2; exit 1; }; done`],
    { encoding: 'utf8', timeout: STEP_TIMEOUT_MS, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PATH: pathEnv } },
  ).trim().split('\n');
  assert.deepEqual(
    resolved,
    names.map((n) => path.join(bin, n)),
    `the step's ${names.join(', ')} must resolve to the stubs in ${bin}, not the real binaries`,
  );
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workflowPath = path.join(root, '.github/workflows/tag-on-bump.yml');
const workflow = readFileSync(workflowPath, 'utf8');
const registryStatusPath = path.join(root, 'scripts/registry-status.mjs');
const registryStatusSource = readFileSync(registryStatusPath, 'utf8');

// ---------------------------------------------------------------------------
// Reading the job out of the YAML
// ---------------------------------------------------------------------------

/**
 * The `tag` job's steps, as {name, id, if, run}.
 *
 * Hand-rolled rather than a YAML library because the repo has no runtime
 * dependencies and this is not worth acquiring one for. It knows exactly the
 * shape this one file has and throws the moment that stops being true, so a
 * restructure fails loudly here rather than quietly matching nothing.
 */
function parseSteps(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^ {4}steps:\s*$/.test(l));
  assert.notEqual(start, -1, 'tag-on-bump.yml has no `    steps:` block — has the job changed shape?');

  const steps = [];
  let current = null;
  let block = null;
  const flush = () => {
    if (block && current) current[block.key] = block.lines.map((l) => l.slice(10)).join('\n');
    block = null;
  };

  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*$/.test(line)) {
      if (block) block.lines.push('');
      continue;
    }
    if (/^\S/.test(line)) break;
    if (block) {
      if (line.match(/^ */)[0].length >= 10) {
        block.lines.push(line);
        continue;
      }
      flush();
    }
    const item = line.match(/^ {6}- (.*)$/);
    if (item) {
      if (current) steps.push(current);
      current = {};
      const kv = item[1].match(/^(\w+):\s*(.*)$/);
      if (kv) current[kv[1]] = kv[2];
      continue;
    }
    const key = line.match(/^ {8}(\w+):\s*(.*)$/);
    if (key && current) {
      if (key[2] === '|') block = { key: key[1], lines: [] };
      else if (key[2] !== '') current[key[1]] = key[2].replace(/^['"](.*)['"]$/s, '$1');
    }
  }
  flush();
  if (current) steps.push(current);
  return steps;
}

const steps = parseSteps(workflow);

function step(name) {
  const found = steps.find((s) => s.name === name);
  assert.ok(found, `tag-on-bump.yml has no step named "${name}" — steps are: ${steps.map((s) => s.name)}`);
  return found;
}

/**
 * A number the job declares to the runner rather than one a step spends.
 *
 * The only thing in this file read out of the YAML as a value, and only
 * because `timeout-minutes` is a runner setting: no `run:` body can exercise
 * it, so there is nothing to measure. It is not asserted on directly either —
 * it is one side of a relation whose other side is measured. See
 * `every wait is well inside the job’s own ceiling`.
 */
function jobNumber(key) {
  const found = workflow.match(new RegExp(`^ {4}${key}:\\s*(\\d+)\\s*$`, 'm'));
  assert.ok(found, `tag-on-bump.yml has no \`    ${key}:\` line — has the job changed shape?`);
  return Number(found[1]);
}

/**
 * A wait the publish step's own `run:` body declares, in seconds.
 *
 * The three polling loops that stop on a wall-clock deadline — appear, follow,
 * registry — each writes theirs as `now + N` inside the step. The value is read
 * out of the YAML the way `jobNumber` reads `timeout-minutes`: the loop's exit
 * is measured on the virtual clock elsewhere, and this number is what turns
 * that exit into the arithmetic the ceiling test spends.
 */
const WAITS = {
  appear: /appear_deadline=.*?\+ (\d+)/s,
  follow: /\bdeadline=.*?\+ (\d+)/s,
  registry: /registry_deadline=.*?\+ (\d+)/s,
};

function stepWaitSeconds(key) {
  const body = step('Publish it, and wait for the answer').run;
  const found = body.match(WAITS[key]);
  assert.ok(found, `the publish step's run body has no ${key} wait — has the step changed shape?`);
  return Number(found[1]);
}

/**
 * The timeout registry-status.mjs gives npm, in seconds.
 *
 * Read rather than written down, because the ceiling arithmetic below is built
 * out of it four times over and the workflow's job-level comment describes it
 * in prose. A literal here would be one more copy to leave behind, and the
 * whole point of that test is that a number nothing holds drifts silently.
 *
 * Throws on anything it does not recognise, the way parseSteps throws when the
 * YAML changes shape. A regex allowed to match nothing is worse than the
 * literal it replaced: it would feed a zero into the sum and keep every
 * assertion green while the thing being checked had gone.
 */
function npmTimeoutSeconds(source) {
  const found = [...source.matchAll(/\btimeout:\s*([\d_]+)/g)];
  if (found.length === 0) {
    throw new Error(
      'scripts/registry-status.mjs has no `timeout:` on the npm call any more. The ceiling arithmetic in this file ' +
        'is spending that number; it cannot spend one that is not there.',
    );
  }
  if (found.length > 1) {
    throw new Error(
      `scripts/registry-status.mjs has ${found.length} \`timeout:\` settings in it, and this file cannot know which ` +
        'one the npm call gets. Teach it which, do not let it guess.',
    );
  }
  const ms = Number(found[0][1].replaceAll('_', ''));
  if (!Number.isInteger(ms) || ms <= 0 || ms % 1000 !== 0) {
    throw new Error(
      `scripts/registry-status.mjs gives npm ${found[0][1]}ms, which is not a whole number of seconds. Every sum ` +
        'below is in seconds and the workflow comment describes them in seconds.',
    );
  }
  return ms / 1000;
}

// ---------------------------------------------------------------------------
// Actions' `if:` semantics, restricted to the forms this job uses
// ---------------------------------------------------------------------------

/**
 * Evaluate one `if:` expression the way Actions would.
 *
 * The implicit `success()` is the whole point: the wedge was a step declining
 * to run because of its own `if:`, on a job that was otherwise fine. A step
 * with no `if:` runs while nothing has failed; one whose expression names
 * `always()` runs regardless.
 *
 * Only conjunctions are understood. `||` is refused out loud rather than
 * quietly mis-read: the comparison regex is happy to swallow a whole
 * disjunction into one string literal, so `a == 'x' || b == 'y'` would compare
 * `a` against `x' || b == 'y` and come back false for every input — a step that
 * always runs, tested as a step that never does. Nothing in the job uses `||`
 * today, which is exactly why this has to be a throw and not a comment.
 */
function evaluateIf(expr, { outputs = {}, outcomes = {}, jobFailed = false }) {
  if (expr === undefined) return !jobFailed;
  if (expr.includes('||')) {
    throw new Error(`this test cannot evaluate \`${expr}\` — it has a \`||\` in it. Teach it, do not weaken it`);
  }
  const terms = expr.split('&&').map((t) => t.trim());
  const unconditional = /\balways\(\)/.test(expr);
  const resolveRef = (ref) => {
    let m = ref.match(/^steps\.plan\.outputs\.([\w-]+)$/);
    if (m) return outputs[m[1]] ?? '';
    m = ref.match(/^steps\.([\w-]+)\.outcome$/);
    if (m) return outcomes[m[1]] ?? 'skipped';
    throw new Error(`this test cannot resolve \`${ref}\` — teach it, do not weaken it`);
  };
  const truth = terms.map((term) => {
    if (term === 'always()') return true;
    if (term === 'success()') return !jobFailed;
    const cmp = term.match(/^(.+?)\s*(==|!=)\s*'(.*)'$/);
    assert.ok(cmp, `this test cannot evaluate \`${term}\``);
    const value = resolveRef(cmp[1].trim());
    return cmp[2] === '==' ? value === cmp[3] : value !== cmp[3];
  });
  return (unconditional || !jobFailed) && truth.every(Boolean);
}

/** Would Actions run this step? */
function wouldRun(stepName, context) {
  return evaluateIf(step(stepName).if, context);
}

// ---------------------------------------------------------------------------
// Running the plan step for real
// ---------------------------------------------------------------------------

const VERSION = '0.10.0';
const TAG = `v${VERSION}`;

/** Where the real git lives, for the pass-through in the stub below. */
const REAL_GIT = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8', timeout: STEP_TIMEOUT_MS, stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/**
 * An `npm` that answers a different thing each time it is called.
 *
 * `--json` puts npm's error object on stdout, which is what these bodies are.
 * The last answer repeats, so a one-element list is a constant npm.
 */
function writeNpmStub(binDir, scratch, answers) {
  const body = (answer) =>
    answer === 'unreachable'
      ? { exit: 1, out: JSON.stringify({ error: { code: 'ENOTFOUND', summary: 'getaddrinfo ENOTFOUND' } }) }
      : answer === 'published'
        ? { exit: 0, out: JSON.stringify(VERSION) }
        : { exit: 1, out: JSON.stringify({ error: { code: 'E404', summary: `No match found for version ${VERSION}` } }) };
  const counter = path.join(scratch, 'npm-calls');
  writeFileSync(counter, '0');
  const cases = answers
    .map((answer, i) => {
      const { exit, out } = body(answer);
      const label = i === answers.length - 1 ? '*' : String(i + 1);
      return `  ${label}) cat <<'NPMEOF'\n${out}\nNPMEOF\n  exit ${exit} ;;`;
    })
    .join('\n');
  writeFileSync(
    path.join(binDir, 'npm'),
    `#!/bin/sh\nn=$(cat '${counter}')\nn=$((n + 1))\necho "$n" > '${counter}'\ncase "$n" in\n${cases}\nesac\n`,
  );
  chmodSync(path.join(binDir, 'npm'), 0o755);
  return counter;
}

/**
 * Execute the plan step's own `run:` body.
 *
 * Real git and a real bare remote, because `git ls-remote --exit-code` against
 * a remote is the thing being relied on and a fake would only prove the fake
 * works. npm is the one stub: the answer it gives is the input to the decision,
 * and `published` is what selects it.
 *
 * `registryAnswers` overrides `published` when a run needs npm to change its
 * mind between calls. `breakPeelLookup` fails the second `git ls-remote` — the
 * one that reads which commit an existing tag points at — and nothing else.
 *
 * @param {{published?: boolean|'unreachable', registryAnswers?: string[],
 *          tagAt: 'this-commit'|'another-commit'|null, breakPeelLookup?: boolean}} world
 */
function runPlanStep({ published, registryAnswers, tagAt, breakPeelLookup = false }) {
  const scratch = mkdtempSync(path.join(realpathSync(os.tmpdir()), 'apliteni-ui-tagonbump-'));
  try {
    const remote = path.join(scratch, 'remote.git');
    const work = path.join(scratch, 'work');
    const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout: STEP_TIMEOUT_MS, stdio: ['ignore', 'pipe', 'pipe'] });

    execFileSync('git', ['init', '--quiet', '--bare', '-b', 'main', remote], { timeout: STEP_TIMEOUT_MS, stdio: ['ignore', 'pipe', 'pipe'] });
    execFileSync('git', ['init', '--quiet', '-b', 'main', work], { timeout: STEP_TIMEOUT_MS, stdio: ['ignore', 'pipe', 'pipe'] });
    writeFileSync(
      path.join(work, 'package.json'),
      JSON.stringify({ name: '@apliteni/apliteni-ui', version: VERSION }, null, 2),
    );
    mkdirSync(path.join(work, 'scripts'));
    cpSync(path.join(root, 'scripts/registry-status.mjs'), path.join(work, 'scripts/registry-status.mjs'));
    git(work, 'add', '-A');
    git(work, '-c', 'user.email=t@t.t', '-c', 'user.name=T', 'commit', '--quiet', '-m', 'first');
    git(work, 'remote', 'add', 'origin', remote);
    git(work, 'push', '--quiet', 'origin', 'main');

    if (tagAt === 'another-commit') {
      // Somebody else's release of the same version: the tag is on an earlier
      // commit and this push is a later one.
      git(work, '-c', 'user.email=t@t.t', '-c', 'user.name=T', 'tag', '-a', TAG, '-m', 'other', 'HEAD');
      git(work, 'push', '--quiet', 'origin', `refs/tags/${TAG}`);
      writeFileSync(path.join(work, 'note.txt'), 'later\n');
      git(work, 'add', '-A');
      git(work, '-c', 'user.email=t@t.t', '-c', 'user.name=T', 'commit', '--quiet', '-m', 'second');
      git(work, 'push', '--quiet', 'origin', 'main');
    } else if (tagAt === 'this-commit') {
      git(work, '-c', 'user.email=t@t.t', '-c', 'user.name=T', 'tag', '-a', TAG, '-m', 'ours', 'HEAD');
      git(work, 'push', '--quiet', 'origin', `refs/tags/${TAG}`);
    }

    // The `npm` the copied registry-status.mjs will find.
    const bin = path.join(scratch, 'bin');
    mkdirSync(bin);
    const answers =
      registryAnswers ?? [published === 'unreachable' ? 'unreachable' : published ? 'published' : 'unpublished'];
    const npmCalls = writeNpmStub(bin, scratch, answers);
    writeFileSync(path.join(bin, 'gh'), GH_STUB);
    chmodSync(path.join(bin, 'gh'), 0o755);

    // Retries are the behaviour under test, not the waiting — so `sleep`
    // returns at once. It writes down what it was asked to wait for, though:
    // the backoff between the registry retries is a number the comment above
    // them budgets for, and the argument is the only place it is observable.
    const sleepLog = path.join(scratch, 'sleeps');
    writeFileSync(sleepLog, '');
    writeFileSync(path.join(bin, 'sleep'), `#!/bin/sh\nprintf '%s\\n' "$1" >> '${sleepLog}'\nexit 0\n`);
    chmodSync(path.join(bin, 'sleep'), 0o755);

    if (breakPeelLookup) {
      // Only the peeled-ref read fails: `git ls-remote origin refs/tags/v…
      // refs/tags/v…^{}`. Everything else is the real git, because the
      // three-way `--exit-code` answer above is the thing being relied on.
      writeFileSync(
        path.join(bin, 'git'),
        `#!/bin/sh\nfor a in "$@"; do\n  case "$a" in\n    *'^{}') echo 'fatal: could not read from remote repository' >&2; exit 128 ;;\n  esac\ndone\nexec ${REAL_GIT} "$@"\n`,
      );
      chmodSync(path.join(bin, 'git'), 0o755);
    }

    const outputFile = path.join(scratch, 'step-output');
    writeFileSync(outputFile, '');
    assertStubsFirstOnPath(bin, ['gh', 'npm']);
    const run = spawnSync('bash', ['-c', step('Decide whether this push is a release').run], {
      cwd: work,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
        GITHUB_SHA: git(work, 'rev-parse', 'HEAD').trim(),
        GITHUB_OUTPUT: outputFile,
      },
      timeout: STEP_TIMEOUT_MS,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    return {
      status: run.status,
      log: `${run.stdout ?? ''}${run.stderr ?? ''}`,
      npmCalls: Number(readFileSync(npmCalls, 'utf8').trim()),
      sleeps: readFileSync(sleepLog, 'utf8').split('\n').filter(Boolean),
      outputs: Object.fromEntries(
        readFileSync(outputFile, 'utf8')
          .split('\n')
          .filter(Boolean)
          .map((l) => l.split(/=(.*)/s).slice(0, 2)),
      ),
    };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------

test('an unpublished version with no tag is a release, and gets one', () => {
  const plan = runPlanStep({ published: false, tagAt: null });

  assert.equal(plan.status, 0, plan.log);
  assert.equal(plan.outputs.release, 'true');
  assert.equal(plan.outputs.tag_exists, 'false');
  assert.equal(plan.outputs.tag, TAG);
  assert.equal(wouldRun('Tag the commit', plan), true);
  assert.equal(wouldRun('Publish it, and wait for the answer', plan), true);
});

test('a version whose publish never landed keeps trying, and keeps its tag', () => {
  // THE REGRESSION. Everything the first run left behind is here — the tag, and
  // by implication the Release — and the version is still not on npm. Deciding
  // from the tag made this `release=false` and skipped the publish, green, for
  // ever. Deciding from the registry makes it a release that is not finished.
  const plan = runPlanStep({ published: false, tagAt: 'this-commit' });

  assert.equal(plan.status, 0, plan.log);
  assert.equal(
    plan.outputs.release,
    'true',
    'an unpublished version is unreleased no matter what tags exist — this is the wedge',
  );
  assert.equal(plan.outputs.tag_exists, 'true');

  // The tag stays where it is. Re-tagging would move a released version's tag
  // onto whichever commit happened to retry.
  assert.equal(wouldRun('Tag the commit', plan), false);
  // …and because that step is skipped rather than successful, the rollback can
  // never delete a tag this run did not create.
  assert.equal(
    wouldRun('Undo the tag if the Release never got made', {
      ...plan,
      outcomes: { tag: 'skipped', release: 'failure' },
      jobFailed: true,
    }),
    false,
  );
  // The Release step is a `view || create`, so it fills in a missing Release
  // and no-ops on one that is already there.
  assert.equal(wouldRun('Cut the Release', plan), true);
  assert.equal(
    wouldRun('Publish it, and wait for the answer', plan),
    true,
    'the publish must be retried while the version is unpublished',
  );
});

test('a version that is on npm is terminal — the run touches nothing', () => {
  const plan = runPlanStep({ published: true, tagAt: 'this-commit' });

  assert.equal(plan.status, 0, plan.log);
  assert.equal(plan.outputs.release, 'false');
  for (const name of [
    'Write the release notes, or stop here',
    'Tag the commit',
    'Cut the Release',
    'Publish it, and wait for the answer',
  ]) {
    assert.equal(wouldRun(name, plan), false, `${name} should not run for a published version`);
  }
});

test('a registry that cannot be reached stops the job rather than guessing', () => {
  const plan = runPlanStep({ published: 'unreachable', tagAt: null });

  assert.equal(plan.status, 1, `expected the step to fail, log:\n${plan.log}`);
  assert.match(plan.log, /::error::/);
  assert.match(plan.log, /ENOTFOUND/, 'the reason has to reach the run log');
  // Neither reading. Not "unpublished" — that would re-dispatch a publish over
  // a released version. Not "published" — that would go green over an
  // unreleased one.
  assert.equal(plan.outputs.release, undefined);
  assert.equal(wouldRun('Publish it, and wait for the answer', { ...plan, jobFailed: true }), false);
  assert.equal(wouldRun('Tag the commit', { ...plan, jobFailed: true }), false);
});

test('a tag that belongs to somebody else’s pull request is named out loud', () => {
  // Two pull requests each bumped to 0.10.0, each green against its own base
  // (branch protection is `strict: false`). The other one tagged first, so
  // nothing in this push will ever be published under v0.10.0.
  const plan = runPlanStep({ published: true, tagAt: 'another-commit' });

  assert.equal(plan.status, 0, plan.log);
  assert.match(plan.log, /::warning::.*already exists and points at/);
  assert.match(plan.log, /Bump the version again/);
  assert.equal(plan.outputs.release, 'false');
});

test('the ordinary resumed release says nothing about foreign tags', () => {
  // The warning below fires when v0.10.0 points at somebody else's commit. Its
  // absence is the property with no test: make the condition unconditional and
  // every finished-the-release run tells the reader to bump the version again,
  // over a tag that is theirs and correct.
  const plan = runPlanStep({ published: false, tagAt: 'this-commit' });

  assert.equal(plan.status, 0, plan.log);
  assert.doesNotMatch(plan.log, /already exists and points at/);
  assert.doesNotMatch(plan.log, /Bump the version again/);
});

test('one npm blip does not fail a push that has nothing to do with a release', () => {
  // The plan step runs on every push to main, README included. Asking the
  // registry once and reding on `unknown` turns a five-second npm wobble into a
  // failed build of an unrelated change. The publish step already retries three
  // times; this is the same patience at the front.
  const plan = runPlanStep({ registryAnswers: ['unreachable', 'unreachable', 'unpublished'], tagAt: null });

  assert.equal(plan.status, 0, plan.log);
  assert.equal(plan.outputs.release, 'true');
  assert.equal(plan.npmCalls, 3, 'the registry has to be asked again, not once');
});

test('a registry that stays unreachable still stops the job', () => {
  const plan = runPlanStep({ published: 'unreachable', tagAt: null });

  assert.equal(plan.status, 1, `expected the step to fail, log:\n${plan.log}`);
  assert.ok(plan.npmCalls > 1, `expected more than one attempt, got ${plan.npmCalls}`);

  // Three, and not "more than one". The comment above the loop says three and
  // the job's arithmetic budgets 195s for them — three npm timeouts of 60s each
  // plus the two sleeps below. A fourth attempt spends another minute that
  // nothing upstairs has counted, and `npmCalls > 1` is as happy with six as
  // with three.
  assert.equal(plan.npmCalls, 3, `the registry is asked three times, not ${plan.npmCalls}`);

  // The backoff, which is otherwise invisible: five seconds then ten, and
  // nothing after the last attempt, because there is nothing left to wait for.
  assert.deepEqual(
    plan.sleeps,
    ['5', '10'],
    'the backoff is attempt * 5, and the third attempt is not followed by a wait',
  );
});

test('a warning that cannot be printed is not a reason to fail the release', () => {
  // The `git ls-remote | awk` below exists to read which commit an existing tag
  // points at, and its only consumer is a `::warning::`. Under `set -euo
  // pipefail` a transient failure there reds the run — before anything has been
  // tagged, over a line nobody would have read.
  const plan = runPlanStep({ published: false, tagAt: 'this-commit', breakPeelLookup: true });

  assert.equal(plan.status, 0, `a failed warning lookup must not fail the step, log:\n${plan.log}`);
  assert.equal(plan.outputs.release, 'true');
  assert.equal(plan.outputs.tag_exists, 'true');
});

test('a tag whose Release never got made is cleaned up even though the job has failed', () => {
  // The other rollback assertion expects `false`, and got it whether or not
  // `always()` was there — the implicit `success()` answers false on a failed
  // job all by itself. Delete `always()` and nothing noticed. This is the case
  // that needs it: the Release step failed, so the job has failed, so every
  // ordinary `if:` is already false, and the tag would be left behind.
  assert.equal(
    wouldRun('Undo the tag if the Release never got made', {
      outputs: { release: 'true', tag_exists: 'false' },
      outcomes: { tag: 'success', release: 'failure' },
      jobFailed: true,
    }),
    true,
    'the rollback has to run on a failed job — that is the only time there is anything to roll back',
  );

  // …and a cancellation, which `failure()` would miss and `!cancelled()` would
  // exclude on purpose. Same shape: the job did not succeed, the tag is there.
  assert.equal(
    wouldRun('Undo the tag if the Release never got made', {
      outputs: { release: 'true', tag_exists: 'false' },
      outcomes: { tag: 'success', release: 'cancelled' },
      jobFailed: true,
    }),
    true,
  );
});

test('the if: evaluator refuses a disjunction instead of quietly reading it as false', () => {
  // Nothing in the job uses `||` yet. If something does, the comparison regex
  // would swallow the whole expression into one string literal and answer false
  // for every input, and a step that always runs would be tested as a step that
  // never does.
  assert.throws(
    () =>
      evaluateIf("steps.plan.outputs.release == 'true' || steps.plan.outputs.tag_exists == 'false'", {
        outputs: { release: 'true', tag_exists: 'false' },
      }),
    /\|\|/,
  );
});

test('a version that is not semver stops before anything is written', () => {
  const scratch = mkdtempSync(path.join(realpathSync(os.tmpdir()), 'apliteni-ui-semver-'));
  try {
    writeFileSync(
      path.join(scratch, 'package.json'),
      JSON.stringify({ name: '@apliteni/apliteni-ui', version: '0.10.0\ntag=vEVIL' }),
    );
    const outputFile = path.join(scratch, 'step-output');
    writeFileSync(outputFile, '');
    const run = spawnSync('bash', ['-c', step('Decide whether this push is a release').run], {
      cwd: scratch,
      encoding: 'utf8',
      env: { ...process.env, GITHUB_SHA: 'deadbeef', GITHUB_OUTPUT: outputFile },
      timeout: STEP_TIMEOUT_MS,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    assert.equal(run.status, 1);
    assert.equal(readFileSync(outputFile, 'utf8'), '', 'nothing may be written before the version is trusted');
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
});

// Everything the publish step talks to is a script first on PATH: `gh`, and a
// `date`/`sleep` pair sharing one file that holds the current time. The clock is
// virtual so that "how long did it wait" is an assertion rather than a comment.

/** The stub's zero point, so run timestamps are readable in a failure message. */
const CLOCK_EPOCH = '2026-01-01T00:00:00Z';

/**
 * `date`, over the virtual clock. Only the forms the step actually uses.
 *
 * A shell script calling the real `date` binary, not a Node one: this stub sits in the
 * hot loop of every polling test, and a fresh Node process pays about 45ms to start
 * before it reads a byte — measured at 9.03s for 200 calls against 0.38s for 200 calls
 * of this shape, a ~24x difference that was the dominant cost in this file's slowest
 * tests. `BASE_EPOCH` is `Date.parse(CLOCK_EPOCH)/1000`, folded in at template-build
 * time so the shell script never has to parse the epoch string itself.
 */
const BASE_EPOCH = Date.parse(CLOCK_EPOCH) / 1000;

/** Where the real date lives, so the stub's own fallback formatting does not call itself. */
const REAL_DATE = execFileSync('sh', ['-c', 'command -v date'], { encoding: 'utf8', timeout: STEP_TIMEOUT_MS, stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const DATE_STUB = `#!/bin/sh
now=$(cat "$CLOCK_FILE")
if [ "$1" = "+%s" ]; then
  printf '%s\\n' "$now"
  exit 0
fi
sec="$now"
if [ "$1" = "-d" ]; then
  n=$(printf '%s' "$2" | sed -n 's/^\\([0-9][0-9]*\\) minutes\\{0,1\\} ago$/\\1/p')
  if [ -z "$n" ]; then
    printf 'date stub: unsupported -d %s\\n' "$2" >&2
    exit 1
  fi
  sec=$((now - n * 60))
fi
exec ${REAL_DATE} -u -d "@$((${BASE_EPOCH} + sec))" +'%Y-%m-%dT%H:%M:%SZ'
`;

/** `sleep`, which moves the virtual clock instead of the real one. */
const SLEEP_STUB = `#!/bin/sh
n=$(cat "$CLOCK_FILE")
amount=${'${1%%.*}'}
[ -n "$JUMP_SLEEP" ] && amount=$JUMP_SLEEP
[ -n "$SLEEP_LOG" ] && printf '%s\\n' "$amount" >> "$SLEEP_LOG"
echo $((n + amount)) > "$CLOCK_FILE"
`;

/**
 * `gh`, driven by a JSON scenario.
 *
 * It answers the four calls the step makes — list runs, dispatch a workflow,
 * view a run, view/delete a Release — and hands every `--jq` program to the
 * real jq over the real field set gh would have returned, so a filter that is
 * wrong is wrong here too. Every invocation is logged, so "did it dispatch"
 * and "which run did it follow" are answerable.
 */
const GH_STUB = `#!/bin/sh
# One jq call reads the scenario and decides everything; the shell only applies the answer.
# A Node stub paid for a process start on each of the hundreds of calls a polling loop makes.
now=0
[ -n "$CLOCK_FILE" ] && now=$(cat "$CLOCK_FILE")
answer=$(jq -r --argjson t "$now" --argjson base ${Date.parse(CLOCK_EPOCH) / 1000} '
def flag($n): (index($n)) as $i | if $i == null then null else .[$i + 1] end;
def iso($sec): ($base + $sec) | floor | todate;
def statusOf($t): . as $r | ($r.timeline | map(select(.at <= $t)) | last) // $r.timeline[0];
def say($s): .stderr += $s;
def fail($s; $code): (if .exit == null then .stderr += $s | .exit = $code else . end);
def maybeFail($key):
  if .exit != null then .
  else
    (.state.failures[$key]) as $f
    | if $f == null then .
      elif ($f.after // 0) > 0 then .state.failures[$key].after -= 1
      elif $f.times != null and $f.times <= 0 then .
      else
        (if $f.times != null then .state.failures[$key].times -= 1 else . end)
        | fail($f.stderr // "gh: something went wrong\\n"; $f.exit // 1)
      end
  end;
def chatter($key): if .exit == null and .state.warnings[$key] then say(.state.warnings[$key]) else . end;
def pick($fields): . as $o | reduce $fields[] as $f ({}; if $o | has($f) then .[$f] = $o[$f] else . end);
def show($value): .out = ($value | tojson);
. as $state
| $ARGS.positional as $argv
| ($argv | flag("--json") // "" | split(",") | map(select(. != ""))) as $fields
| {state: $state, stderr: "", exit: null, out: null, jq: ($argv | flag("--jq"))}
| if ($argv[0] == "run" and $argv[1] == "list") then
    maybeFail("runList") | chatter("runList")
    | if .exit != null then . else
        ($argv | flag("--event")) as $event
        | show([.state.runs[]
            | select(.visibleAt <= $t)
            | select($event == null or .event == $event)
            | . as $r | statusOf($t) as $s
            | {databaseId: $r.id, createdAt: iso($r.createdAt), headBranch: ($r.ref // $r.tag),
               displayTitle: ($r.title // ("Release " + $r.tag)), status: $s.status,
               conclusion: ($s.conclusion // null), event: $r.event,
               url: ("https://github.test/runs/" + ($r.id | tostring))}]
            | sort_by(-.databaseId) | map(pick($fields)))
      end
  elif ($argv[0] == "run" and $argv[1] == "view") then
    maybeFail("runView")
    | (if ($fields | join(",")) == "conclusion" then maybeFail("runViewConclusion") else . end)
    | chatter("runView")
    | if .exit != null then . else
        (.state.runs | map(select((.id | tostring) == $argv[2])) | first) as $run
        | if $run == null then fail("could not find any workflow run with ID " + $argv[2] + "\\n"; 1)
          else ($run | statusOf($t)) as $s
            | show({databaseId: $run.id, status: $s.status, conclusion: ($s.conclusion // null),
                    url: ("https://github.test/runs/" + ($run.id | tostring))} | pick($fields))
          end
      end
  elif ($argv[0] == "workflow" and $argv[1] == "run") then
    maybeFail("workflowRun")
    | if .exit != null then . else
        (.state.dispatch // {}) as $spec
        | if $spec.creates == false then . else
            .state.runs += [{
              id: ((.state.runs | map(.id) | max // 0) + 1),
              ref: ($argv | flag("--ref")),
              tag: (($argv | flag("--field")) // "" | sub("^tag="; "")),
              event: "workflow_dispatch",
              createdAt: $t,
              visibleAt: ($t + ($spec.appearAfter // 0)),
              timeline: (($spec.timeline // [{at: 0, status: "completed", conclusion: "success"}])
                | map(.at += $t))}]
          end
      end
  elif ($argv[0] == "release" and $argv[1] == "view") then
    maybeFail("releaseView")
    | if .exit != null then . elif .state.release then . else fail("release not found\\n"; 1) end
  elif ($argv[0] == "release" and $argv[1] == "create") then
    maybeFail("releaseCreate")
    | if .exit != null then .
      elif .state.release then fail("HTTP 422: Validation Failed (already_exists)\\n"; 1)
      else .state.release = true end
  elif ($argv[0] == "release" and $argv[1] == "delete") then
    maybeFail("releaseDelete")
    | if .exit != null then .
      elif .state.release then .state.release = false
      else fail("release not found\\n"; 1) end
  else fail("gh stub: unknown command " + ($argv | join(" ")) + "\\n"; 64)
  end
| if .exit == null then .exit = 0 else . end
| "log=" + ([$argv | tojson] | @sh) + "\\n"
  + "state=" + ([.state | tojson] | @sh) + "\\n"
  + "err=" + ([.stderr] | @sh) + "\\n"
  + "code=" + (.exit | tostring) + "\\n"
  + "out=" + ([.out // ""] | @sh) + "\\n"
  + "has_out=" + (if .out == null then "0" else "1" end) + "\\n"
  + "prog=" + ([.jq // ""] | @sh) + "\\n"
  + "has_prog=" + (if .jq == null then "0" else "1" end) + "\\n"
' "$GH_STUB_STATE" --args -- "$@")
eval "$answer"
printf '%s\\n' "$log" >> "$GH_STUB_LOG"
printf '%s' "$state" > "$GH_STUB_STATE"
[ -n "$err" ] && printf '%s' "$err" >&2
if [ "$has_out" = 1 ]; then
  if [ "$has_prog" = 1 ]; then
    printf '%s' "$out" | jq -r "$prog" || exit 1
  else
    printf '%s\\n' "$out"
  fi
fi
exit "$code"
`;

/** A `git` that records what it was asked to do and does none of it. */
const GIT_STUB = `#!/bin/sh
printf '%s\\n' "$*" >> "$GIT_STUB_LOG"
exit 0
`;

/**
 * What a missing jq means, which differs by where it happens — and the ledger
 * of what this suite does not reach.
 * State what this test cannot measure.
 *
 * Every test carrying `needsJq` runs the publish step, which hands the
 * workflow's own `--jq` programs to the real jq through the gh stub. Without
 * jq they all skip and `node --test` exits 0 having run none of them — the
 * publish step's whole coverage gone without a word, resting on nothing but
 * `ubuntu-latest` carrying jq. No count is given: it moves with every test.
 *
 * The Release and rollback steps are deliberately NOT gated — neither `run:`
 * body contains a `--jq`, and the gh stub's `release view|create|delete` paths
 * answer out of the scenario. Read the `run:` body before gating anything else.
 */
function jqRequirement({ hasJq, ci }) {
  if (hasJq) return 'run';
  return ci ? 'fail' : 'skip';
}

const HAS_JQ = spawnSync('sh', ['-c', 'command -v jq'], { encoding: 'utf8', timeout: STEP_TIMEOUT_MS, stdio: ['ignore', 'pipe', 'pipe'] }).status === 0;
const JQ = jqRequirement({ hasJq: HAS_JQ, ci: Boolean(process.env.CI) });
if (JQ === 'fail') {
  throw new Error(
    'jq is not installed and CI is set. The gh stub hands the workflow’s own --jq programs to the real jq, so ' +
      'without jq every publish-step test in this file skips itself and the suite still exits 0 — the publish ' +
      'step’s entire coverage, gone silently. Install jq on the runner rather than running without it.',
  );
}
const needsJq = JQ === 'run' ? {} : { skip: 'jq is not installed — the gh stub hands it the workflow’s own --jq programs' };

test('a CI run without jq is a failure, not most of the file skipping in silence', () => {
  assert.equal(jqRequirement({ hasJq: true, ci: true }), 'run');
  assert.equal(jqRequirement({ hasJq: true, ci: false }), 'run');
  assert.equal(
    jqRequirement({ hasJq: false, ci: true }),
    'fail',
    'skipping the publish step’s whole test suite on CI is the coverage silently not existing',
  );
  assert.equal(
    jqRequirement({ hasJq: false, ci: false }),
    'skip',
    'a developer without jq should still get the rest of the suite',
  );
});

function executable(file, contents) {
  writeFileSync(file, contents);
  chmodSync(file, 0o755);
}

/**
 * Execute the publish step's own `run:` body against a stubbed world.
 *
 * @param {object} world
 * @param {Array} [world.runs]        release.yml runs that already exist
 * @param {object} [world.dispatch]   what `gh workflow run` creates
 * @param {object} [world.failures]   per-command failures
 * @param {object} [world.warnings]   per-command stderr chatter on success
 * @param {string[]} [world.registryAnswers] what npm says, call by call
 */
function runPublishStep(world) {
  const scratch = mkdtempSync(path.join(realpathSync(os.tmpdir()), 'apliteni-ui-publish-'));
  try {
    const bin = path.join(scratch, 'bin');
    const work = path.join(scratch, 'work');
    mkdirSync(bin);
    mkdirSync(path.join(work, 'scripts'), { recursive: true });
    writeFileSync(
      path.join(work, 'package.json'),
      JSON.stringify({ name: '@apliteni/apliteni-ui', version: VERSION }, null, 2),
    );
    cpSync(path.join(root, 'scripts/registry-status.mjs'), path.join(work, 'scripts/registry-status.mjs'));

    const clockFile = path.join(scratch, 'clock');
    const startedAt = 100_000;
    writeFileSync(clockFile, `${startedAt}\n`);
    const statePath = path.join(scratch, 'gh-state.json');
    const ghLog = path.join(scratch, 'gh-log');
    writeFileSync(ghLog, '');
    const sleepLog = path.join(scratch, 'sleep-log');
    writeFileSync(sleepLog, '');
    writeFileSync(
      statePath,
      JSON.stringify({
        runs: (world.runs ?? []).map((r) => ({
          visibleAt: startedAt,
          event: 'workflow_dispatch',
          tag: TAG,
          ...r,
          createdAt: startedAt + (r.createdAt ?? 0),
          timeline: r.timeline.map((e) => ({ ...e, at: startedAt + e.at })),
        })),
        dispatch: world.dispatch ?? {},
        failures: world.failures ?? {},
        warnings: world.warnings ?? {},
        release: true,
      }),
    );

    executable(path.join(bin, 'gh'), GH_STUB);
    executable(path.join(bin, 'date'), DATE_STUB);
    executable(path.join(bin, 'sleep'), SLEEP_STUB);
    const npmCalls = writeNpmStub(bin, scratch, world.registryAnswers ?? ['published']);

    assertStubsFirstOnPath(bin, ['gh', 'npm']);
    const run = spawnSync('bash', ['-c', step('Publish it, and wait for the answer').run], {
      cwd: work,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
        CLOCK_FILE: clockFile,
        GH_STUB_STATE: statePath,
        GH_STUB_LOG: ghLog,
        SLEEP_LOG: sleepLog,
        JUMP_SLEEP: world.jump === true ? '1000000' : (world.jump ?? ''),
        GH_TOKEN: 'stub',
        TAG,
        VERSION,
      },
      timeout: STEP_TIMEOUT_MS,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const log = `${run.stdout ?? ''}${run.stderr ?? ''}`;
    return {
      status: run.status,
      log,
      lines: log.split('\n'),
      calls: readFileSync(ghLog, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)),
      waits: readFileSync(sleepLog, 'utf8').split('\n').filter(Boolean).map(Number),
      waited: Number(readFileSync(clockFile, 'utf8').trim()) - startedAt,
      npmCalls: Number(readFileSync(npmCalls, 'utf8').trim()),
    };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** Did the step ask GitHub to start a run? */
const dispatched = (result) => result.calls.some((c) => c[0] === 'workflow' && c[1] === 'run');

/**
 * How many times each polling loop went round.
 *
 * A deadline says how long a loop may run for; the sleep inside it says how
 * many times GitHub gets asked in that window, and the two are independent —
 * halving the sleep leaves every wall-clock assertion in this file green and
 * doubles the API traffic the job-level comment adds up. So both get counted.
 *
 * The appear loop is the only `gh run list` carrying `--event`, which is what
 * tells it apart from the in-flight search and the watermark read above it.
 */
const appearLookups = (result) =>
  result.calls.filter((c) => c[0] === 'run' && c[1] === 'list' && c.includes('--event')).length;

/**
 * Reads of a run's `status` — the follow loop, and nothing else.
 *
 * The confirming read on the green path is the same gh invocation, argument for
 * argument, so nothing in the call itself tells the two apart. What does is the
 * url read that sits between them: the follow loop is entirely above it and the
 * confirming read entirely below. Counting the whole file would fold the
 * confirming read into the poll count and leave the fifteen-second interval
 * pinned at a number that no longer means what it says.
 */
const followViews = (result) => statusViews(result).before;

/** The one status read after the url read — the green path's confirming ask. */
const confirmingViews = (result) => statusViews(result).after;

function statusViews(result) {
  const isStatusRead = (c) => c[0] === 'run' && c[1] === 'view' && c.includes('status');
  const url = result.calls.findIndex((c) => c[0] === 'run' && c[1] === 'view' && c.includes('url'));
  if (url === -1) return { before: result.calls.filter(isStatusRead).length, after: 0 };
  return {
    before: result.calls.slice(0, url).filter(isStatusRead).length,
    after: result.calls.slice(url + 1).filter(isStatusRead).length,
  };
}

/**
 * Execute the Release step's own `run:` body against the same stubbed `gh`.
 *
 * The step reads `release-notes.md` through `--notes-file`, so the scratch
 * directory it runs in gets one — the stub never opens it, but a real gh would,
 * and a harness that only works because nothing looks is a harness that stops
 * working the moment something does.
 *
 * No CLOCK_FILE, unlike the publish harness. This step calls neither `date` nor
 * `sleep`, and the gh stub reads the clock only on its `run list` and `run view`
 * paths, which this step never takes. One was written here anyway and nothing
 * ever read it.
 *
 * @param {{release?: boolean, failures?: object}} world
 */
function runReleaseStep({ release = false, failures = {} } = {}) {
  const scratch = mkdtempSync(path.join(realpathSync(os.tmpdir()), 'apliteni-ui-release-'));
  try {
    const bin = path.join(scratch, 'bin');
    mkdirSync(bin);
    const statePath = path.join(scratch, 'gh-state.json');
    const ghLog = path.join(scratch, 'gh-log');
    writeFileSync(ghLog, '');
    writeFileSync(path.join(scratch, 'release-notes.md'), `## ${TAG}\n\nwhat changed\n`);
    writeFileSync(statePath, JSON.stringify({ runs: [], release, failures, warnings: {} }));
    executable(path.join(bin, 'gh'), GH_STUB);
    writeNpmStub(bin, scratch, ['published']);

    assertStubsFirstOnPath(bin, ['gh', 'npm']);
    const run = spawnSync('bash', ['-c', step('Cut the Release').run], {
      cwd: scratch,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
        GH_STUB_STATE: statePath,
        GH_STUB_LOG: ghLog,
        GH_TOKEN: 'stub',
        TAG,
      },
      timeout: STEP_TIMEOUT_MS,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    return {
      status: run.status,
      log: `${run.stdout ?? ''}${run.stderr ?? ''}`,
      calls: readFileSync(ghLog, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)),
    };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** Did the step ask GitHub to cut a Release? */
const created = (result) => result.calls.filter((c) => c[0] === 'release' && c[1] === 'create');

/**
 * Execute the rollback step's `run:` body, with gh and git both stubbed.
 *
 * No CLOCK_FILE here either, for the reason given at `runReleaseStep`: this step
 * calls neither `date` nor `sleep`, and nothing in the gh stub's Release paths
 * reads the clock.
 */
function runRollbackStep({ release = true, failures = {} } = {}) {
  const scratch = mkdtempSync(path.join(realpathSync(os.tmpdir()), 'apliteni-ui-rollback-'));
  try {
    const bin = path.join(scratch, 'bin');
    mkdirSync(bin);
    const statePath = path.join(scratch, 'gh-state.json');
    const ghLog = path.join(scratch, 'gh-log');
    const gitLog = path.join(scratch, 'git-log');
    writeFileSync(ghLog, '');
    writeFileSync(gitLog, '');
    writeFileSync(statePath, JSON.stringify({ runs: [], release, failures, warnings: {} }));
    executable(path.join(bin, 'gh'), GH_STUB);
    executable(path.join(bin, 'git'), GIT_STUB);
    writeNpmStub(bin, scratch, ['published']);

    assertStubsFirstOnPath(bin, ['gh', 'npm']);
    const run = spawnSync('bash', ['-c', step('Undo the tag if the Release never got made').run], {
      cwd: scratch,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
        GH_STUB_STATE: statePath,
        GH_STUB_LOG: ghLog,
        GIT_STUB_LOG: gitLog,
        GH_TOKEN: 'stub',
        TAG,
      },
      timeout: STEP_TIMEOUT_MS,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    return {
      status: run.status,
      log: `${run.stdout ?? ''}${run.stderr ?? ''}`,
      gitCalls: readFileSync(gitLog, 'utf8').split('\n').filter(Boolean),
      releaseLeft: JSON.parse(readFileSync(statePath, 'utf8')).release,
    };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------

test('a run already in flight is followed, not duplicated', needsJq, () => {
  const result = runPublishStep({
    runs: [{ id: 100, timeline: [{ at: 0, status: 'in_progress' }, { at: 30, status: 'completed', conclusion: 'success' }] }],
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(dispatched(result), false, 'a second dispatch queues a second publish behind the same approval');
  assert.match(result.log, /already in flight \(run 100\)/);
});

test('a run held at a status this job has never heard of is still in flight', needsJq, () => {
  // The list of in-flight statuses used to be enumerated, and `action_required`
  // was not in it. Anything GitHub has not called `completed` is a run that has
  // not finished, and dispatching alongside it is the duplicate this avoids.
  const result = runPublishStep({
    runs: [{ id: 100, timeline: [{ at: 0, status: 'action_required' }, { at: 30, status: 'completed', conclusion: 'success' }] }],
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(dispatched(result), false);
  assert.match(result.log, /already in flight \(run 100\)/);
});

test('the run that failed a minute ago is not the run this push just started', needsJq, () => {
  // MUST FIX. The dispatch lookup matched on "this tag, created since two
  // minutes ago" and nothing else, so a run that failed seconds before this job
  // began matched — while the freshly dispatched one had not reached the API
  // yet. The step then read `completed/failure` off a corpse and told a human to
  // fix the cause, with the real publish still building.
  const result = runPublishStep({
    jump: true,
    runs: [{ id: 100, createdAt: -30, timeline: [{ at: 0, status: 'completed', conclusion: 'failure' }] }],
    dispatch: {
      appearAfter: 20,
      timeline: [{ at: 0, status: 'queued' }, { at: 60, status: 'in_progress' }, { at: 120, status: 'completed', conclusion: 'success' }],
    },
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(dispatched(result), true, 'a finished run is not in flight, so this one has to be dispatched');
  assert.match(result.log, /Following run 101/);
  assert.doesNotMatch(result.log, /run 100/, 'the failed run must not be mistaken for the one just started');
});

test('a chatty gh is not a run id', needsJq, () => {
  // MUST FIX. `2>&1` folded gh's stderr into the value channel, so one version
  // notice became the run id: the step decided a run was already in flight,
  // skipped the dispatch, failed three lookups on the notice text and exited 1
  // — on every push, so the release never started at all.
  const notice = 'gh: A new release of gh is available: 2.62.0 → 2.63.0\n';
  const result = runPublishStep({
    warnings: { runList: notice, runView: notice },
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(dispatched(result), true, 'nothing was in flight — a warning is not a run');
  assert.match(result.log, /Following run 1\b/);
});

test('a publish still waiting at the follow deadline says so and goes green', needsJq, () => {
  // A run held at its approval used to be red, and 0.9.1's release proved the
  // cost: approved 35 minutes later, published, and the job that started it red
  // for ever over a human who took longer than a minute to click. What the job
  // owes is that a release is started and not silently lost, and by here it has
  // paid all of it; verify the registry result.
  //
  // THE GREEN IS EARNED BY THE FULL DEADLINE, NOT BY THE FIRST SIGHT OF
  // `waiting`. Breaking the follow loop there is how this was first written and
  // is the defect the test below exists for: release.yml reaches `waiting` about
  // half a minute in, so every failure downstream — the tarball check, the
  // `./`-prefix publish bug that burned v0.8.0, provenance — arrived as a green
  // tick. On the jumped clock the loop still reads `waiting` twice before the
  // deadline stops it, so breaking on the first sight would still fail here.
  const result = runPublishStep({ jump: true, dispatch: { timeline: [{ at: 0, status: 'waiting' }] } });

  assert.equal(result.status, 0, result.log);
  assert.match(result.log, /::warning::/, 'a queued approval is a warning — not a notice, and not an error');
  assert.doesNotMatch(result.log, /::error::/, 'nothing here is broken, so nothing here is an error');
  assert.match(result.log, /approve/i, 'the reader has to be told what the run is waiting for');
  assert.match(result.log, /npm-publish/, '…and which environment they are approving');
  assert.match(result.log, /https:\/\/github\.test\/runs\/\d+/, '…and where to go and do it');
  assert.match(result.log, /is not on npm yet/, 'green must not be read as published');
  assert.match(result.log, /version-drift/, 'the backstop for an approval that never comes has to be named');
  assert.doesNotMatch(
    result.log,
    /re-run|run this job again|dispatch(ing)? again|push to main again/i,
    'telling a reader to start it over is how one release becomes two',
  );
  assert.equal(
    followViews(result),
    2,
    'the follow loop reads the waiting run, sleeps, and reads it again before the deadline stops it — breaking on ' +
      'the first sight of `waiting` would leave after one read',
  );
});

test('an approval that arrives, on a publish that then fails, is a failed publish', needsJq, () => {
  // The shape of a real release, and the case breaking the follow loop on
  // `waiting` got wrong: release.yml hits the npm-publish gate about half a
  // minute in, somebody approves, and the publish job then does the work that
  // can actually break — the tarball check, `npm publish`, provenance. A job
  // that leaves at the first `waiting` never observes any of it.
  //
  // Timed the way a reviewer measured it: waiting at 0s, approved at 30s,
  // finished failure at 200s. Exit 1, the log says the publish finished
  // failure, and it tells nobody to go and approve anything — there is nothing
  // left to approve.
  const result = runPublishStep({
    jump: true,
    dispatch: {
      timeline: [
        { at: 0, status: 'waiting' },
        { at: 30, status: 'in_progress' },
        { at: 200, status: 'completed', conclusion: 'failure' },
      ],
    },
  });

  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /finished failure/, 'the publish failed, and that is what the reader has to be told');
  assert.match(result.log, /left alone/, 'the tag and the Release are correct and stay');
  assert.doesNotMatch(result.log, /approve/i, 'the approval already happened — there is nothing to click');
  assert.doesNotMatch(result.log, /::warning::/, 'a failed publish is not a release still holding');
});

test('the confirming read agreeing the run is still waiting changes nothing', needsJq, () => {
  // The green exit is the one way out of this step that never asks npm, so it
  // is asked to confirm itself: one more read of the run's status before the
  // warning is printed. When that read says `waiting` too, nothing about the
  // answer moves — the same green, the same warning, and the registry still not
  // consulted, because there is nothing published to consult it about.
  //
  // The cost is pinned as well, and it is a round trip and not a second. A
  // confirming read that slept, or that retried, would be spending the job's
  // ceiling on a question whose answer changes nothing here.
  const result = runPublishStep({ jump: true, dispatch: { timeline: [{ at: 0, status: 'waiting' }] } });

  assert.equal(result.status, 0, result.log);
  assert.match(result.log, /::warning::/, 'a queued approval is still a warning');
  assert.doesNotMatch(result.log, /::error::/);
  assert.match(result.log, /approve/i, 'the reader still has to be told what the run is waiting for');
  assert.equal(confirmingViews(result), 1, 'the green path asks the run once more before taking it');
  assert.equal(result.npmCalls, 0, 'a release nobody has approved has nothing on npm to check');
});

test('a run that finished while the last read was failing does not get the green', needsJq, () => {
  // The hole the confirming read exists to close. $run_status holds the last
  // status the follow loop managed to *read*, not the last status there was: a
  // run sitting at `waiting` fifteen seconds before the deadline, approved,
  // failing fast, and then read through a 502 on the last poll leaves a stale
  // `waiting` standing. The job would take the green exit on it — and the green
  // exit is the one path out of this step that never asks npm, so a failed
  // publish would be reported as a release still holding.
  //
  // Timed to that: `waiting` throughout, `completed/failure` at 600s, and the
  // last follow read failing so the loop leaves on the stale value. The
  // confirming read happens after it, sees the run has finished, and the job
  // goes down the conclusion branch like any other finished run.
  const result = runPublishStep({
    jump: true,
    runs: [{ id: 100, timeline: [
      { at: 0, status: 'waiting' },
      { at: 600, status: 'completed', conclusion: 'failure' },
    ] }],
    failures: { runView: { after: 1, times: 1, exit: 1, stderr: 'HTTP 502: bad gateway\n' } },
  });

  assert.equal(result.status, 1, `a publish that failed must not exit green, log:\n${result.log}`);
  assert.match(result.log, /finished failure/, 'the conclusion is read, and it is what the reader is told');
  assert.doesNotMatch(result.log, /::warning::/, 'a failed publish is not a release still waiting on somebody');
  assert.equal(confirmingViews(result), 1, 'one ask, not a retry loop — a failed confirming read changes no answer');
  assert.equal(
    result.npmCalls,
    0,
    'the registry is asked only to confirm a success; a failed conclusion has to be red without it',
  );
});

test('a confirming read that finds the run building takes the red, not the green', needsJq, () => {
  // The other answer the confirming read can come back with, and the one a
  // narrowing to `completed` threw away. The approval landed inside the last
  // fifteen-second gap and release.yml is building; the read at the deadline
  // 502s, so the loop leaves on a `waiting` that stopped being true. Honour only
  // `completed` and the stale value stands: the job warns the reader to approve
  // a run it has just read as running, and exits 0.
  //
  // `in_progress` at the deadline is red on purpose — the step has run out of
  // anything useful to say — and a blip must not exempt one run from that.
  // Timed to the gap: `waiting` throughout, `in_progress` from 595s, and the
  // last follow read failing.
  const result = runPublishStep({
    jump: true,
    runs: [{ id: 100, timeline: [
      { at: 0, status: 'waiting' },
      { at: 595, status: 'in_progress' },
    ] }],
    failures: { runView: { after: 1, times: 1, exit: 1, stderr: 'HTTP 502: bad gateway\n' } },
  });

  assert.equal(result.status, 1, `a run nobody can approve must not take the green, log:\n${result.log}`);
  assert.match(result.log, /still in_progress/, 'the run is named as what the last successful read said it is');
  assert.doesNotMatch(result.log, /::warning::/, 'the green exit belongs to a run that is still waiting, and this is not one');
  assert.doesNotMatch(result.log, /approve/i, 'there is nothing left to approve — somebody already did');
  assert.equal(confirmingViews(result), 1, 'still one ask, and now its answer is used whatever it says');
});

test('a run that is still building is reported as still building, not as an approval', needsJq, () => {
  // The other half of the guarantee the sticky-waiting flag used to break: what
  // the annotation says has to be read off the run's status now, not off a
  // memory of what it once was. A run that never reaches `waiting` and is still
  // going when the follow deadline expires is a run nobody can approve, and
  // sending its reader to click something is the exact confusion that replacing
  // `gh run watch` was meant to end, only backwards.
  const result = runPublishStep({
    jump: true,
    dispatch: { timeline: [{ at: 0, status: 'queued' }, { at: 30, status: 'in_progress' }] },
  });

  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /still in_progress/);
  assert.doesNotMatch(result.log, /approve/i);
});

test('the timeout registry-status.mjs gives npm is read out of it, not written down again here', () => {
  // The ceiling test below spends this number four times over — once for the
  // call in flight when a deadline expires, three times for the plan step's
  // retries — and a copy of it here would be a fourth place to forget. That is
  // the failure this file exists to catch, not to commit: 60_000 → 120_000 in
  // registry-status.mjs would leave every assertion green while the job-level
  // comment's arithmetic ran three minutes short.
  //
  // So it is read, and the read throws rather than quietly matching nothing —
  // the bargain parseSteps makes with the YAML. A regex that comes back empty
  // would put a zero into the sum and pass everything, which is worse than the
  // literal it replaced.
  const seconds = npmTimeoutSeconds(registryStatusSource);
  assert.ok(
    Number.isInteger(seconds) && seconds > 0,
    `read ${seconds} out of registry-status.mjs, which is not a count of seconds`,
  );
  // Held as the literal spelling, and the message has to say that is what it
  // is. The reader above takes any run of digits and underscores, so
  // `timeout: 60000` gives back the same 60 seconds and arrives here anyway —
  // and this used to greet it with "the seconds read back have to be the
  // milliseconds actually written down", sending whoever wrote it hunting for a
  // value error that is not there. The pin stays strict rather than accepting
  // both spellings: one form of the number in one place is the whole point.
  assert.ok(
    registryStatusSource.includes(`timeout: ${seconds}_000`),
    `scripts/registry-status.mjs does not write the timeout as \`timeout: ${seconds}_000\`. The value is fine — ` +
      `${seconds} seconds is what came back out of it — so this is about the form: \`timeout: ${seconds * 1000}\`, ` +
      'or any other spacing, means the same and reads differently. Put the `_000` separator this repository uses ' +
      'back rather than teaching this line a second spelling.',
  );

  // Each of the three ways the read could go quiet instead of loud.
  assert.throws(
    () => npmTimeoutSeconds("execFileAsync('npm', args, { encoding: 'utf8' })"),
    /no `timeout:`/,
    'a timeout that has been deleted is an error here, not a zero in the sum',
  );
  assert.throws(
    () => npmTimeoutSeconds('{ timeout: 60_000 } … { timeout: 30_000 }'),
    /cannot know which one/,
    'two of them and this file cannot tell which one npm is given',
  );
  assert.throws(
    () => npmTimeoutSeconds('{ timeout: 1_500 }'),
    /whole number of seconds/,
    'the sums below are in seconds, so a timeout that is not whole seconds has to stop them',
  );
});

const worstWaits = {};
// Each worst-case run is its own test, so none of the three adds its time to the others.
test('the appear loop is run at its worst, for the ceiling check', needsJq, () => {
  worstWaits.appear = runPublishStep({ jump: true, dispatch: { creates: false } });
});
test('the follow loop is run at its worst, for the ceiling check', needsJq, () => {
  worstWaits.follow = runPublishStep({ jump: true, runs: [{ id: 100, timeline: [{ at: 0, status: 'in_progress' }] }] });
});
test('the tail is run at its worst, for the ceiling check', needsJq, () => {
  worstWaits.tail = runPublishStep({
    jump: true,
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    failures: { runViewConclusion: { times: 2, exit: 1, stderr: 'HTTP 502: bad gateway\n' } },
    registryAnswers: ['unreachable'],
  });
});

test('every wait is well inside the job’s own ceiling', needsJq, () => {
  // `timeout-minutes` has to be the backstop for a `gh` or an `npm` that hangs,
  // not the thing that stops an ordinary run: a job the runner kills prints
  // none of the annotations below it, which is the "red with no message" this
  // rewrite existed to remove.
  //
  // It is the one number in the workflow no `run:` body can exercise, so this
  // is the one test that reads a number out of the YAML — but it does not
  // assert on it. It relates it to time actually spent on the virtual clock,
  // which is what makes the job-level comment's arithmetic something other
  // than a promise. This test used to be `result.waited <= 700` against a
  // budget written down nowhere, and 30 → 5 left it green.
  //
  // Every wait in the step, each measured at its own worst:
  const { appear, follow, tail } = worstWaits;
  assert.ok(appear && follow && tail, 'the three worst-case runs above this test must have run first');
  assert.equal(appear.status, 1, appear.log);
  assert.equal(follow.status, 1, follow.log);
  assert.equal(tail.status, 0, tail.log);

  // The three deadline waits are read out of the YAML, the way `jobNumber`
  // reads `timeout-minutes`: the jumped runs above prove each loop stops at its
  // deadline, and the short loops below pin each poll interval. The conclusion
  // loop has no deadline; its worst is two absorbed blips, ten seconds, pinned
  // by `the conclusion is re-read after five seconds`.
  const sleeps =
    stepWaitSeconds('appear') + stepWaitSeconds('follow') + stepWaitSeconds('registry') + 10;

  // The two costs the comment names that no clock here can see, both built out
  // of the one timeout registry-status.mjs gives npm and read back out of that
  // file — so 60_000 → 120_000 there fails `the timeout registry-status.mjs
  // gives npm is read out of it, not written down again here` above.
  //
  // The first is the call in flight when a deadline expires, since a deadline is
  // checked between calls and not during one: one allowance, and the npm ask
  // specifically, that being the only call in the job with a timeout of its own.
  // The second is the plan step's three asks of the registry, spent before this
  // step is reached, with a five- and then a ten-second sleep between them —
  // all counted by `a registry that stays unreachable still stops the job`.
  const npmTimeout = npmTimeoutSeconds(registryStatusSource);
  const CALL_IN_FLIGHT = npmTimeout;
  const PLAN_STEP_RETRIES = 3 * npmTimeout + 5 + 10;
  const pathological = sleeps + CALL_IN_FLIGHT + PLAN_STEP_RETRIES;

  const ceiling = jobNumber('timeout-minutes') * 60;
  const minutes = (s) => `${(s / 60).toFixed(1)} min`;

  // A third of the ceiling stays free, for the checkout, the setup-node, the
  // round trips below, and the headroom the comment insists on keeping.
  assert.ok(
    pathological <= (ceiling * 2) / 3,
    `the waits in this step come to ${minutes(sleeps)}, and ${minutes(pathological)} with the plan step's retries and ` +
      `one call in flight — which is more than two thirds of the ${minutes(ceiling)} ceiling. Either a deadline grew ` +
      `or timeout-minutes shrank; a job the runner kills prints none of its annotations.`,
  );

  // …and not so far above them that the cap has stopped being a backstop for a
  // hung call and become a quarter of an hour of an idle runner.
  assert.ok(
    pathological >= ceiling / 2,
    `the waits in this step come to ${minutes(pathological)} against a ${minutes(ceiling)} ceiling. timeout-minutes ` +
      `is the backstop for a call that hangs, and one set to more than twice the longest thing below it is a hung ` +
      `job nobody hears about for that long.`,
  );

  // The other half of the arithmetic: round trips, not seconds — halving a sleep
  // leaves every wall-clock assertion above green and doubles the traffic. One
  // un-jumped worst case runs the loops in full and the gh log counts the calls,
  // so a call added to the step moves this number instead of matching a constant.
  const worst = runPublishStep({
    dispatch: {
      appearAfter: 120,
      timeline: [
        { at: 0, status: 'waiting' },
        { at: 720, status: 'completed', conclusion: 'failure' },
      ],
    },
    failures: {
      runView: { after: 40, times: 1, exit: 1, stderr: 'HTTP 502: bad gateway\n' },
      runViewConclusion: { times: 2, exit: 1, stderr: 'HTTP 502: bad gateway\n' },
    },
  });
  assert.equal(worst.status, 1, worst.log);
  assert.equal(appearLookups(worst), 24, 'the appear loop has to be paid in full for this to be the worst case');
  assert.equal(followViews(worst), 41, '…and the follow loop too');
  assert.equal(confirmingViews(worst), 1, '…and the confirming read has to be reached, which the stale `waiting` does');
  assert.equal(
    worst.calls.length,
    73,
    `the worst single job makes ${worst.calls.length} API round trips; the job-level comment says seventy-odd. ` +
      'That is the in-flight search, the watermark read, the dispatch, 24 appear lookups, 41 follow reads, the url ' +
      'read, the confirming read and three tries at the conclusion — every one of them a call to an API with a ' +
      'rate limit on it.',
  );
});

test('a dispatch whose run never appears gives up at two minutes', needsJq, () => {
  // The appear deadline is the only thing standing between "GitHub accepted the
  // dispatch but the run is not in the API yet" and a job that polls until the
  // runner kills it. A killed job prints none of the annotations below, so the
  // reader gets a red tick and no sentence — which is the failure mode this
  // whole step was rewritten to remove, reached by the wait meant to avoid it.
  const result = runPublishStep({ jump: true, dispatch: { creates: false } });

  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /no matching run appeared within two minutes/);
  assert.equal(
    appearLookups(result),
    1,
    'the jumped clock makes one poll cover the whole deadline, so the loop is paid once rather than twenty-four times',
  );
  // The deadline itself, read out of the YAML: the message above says two
  // minutes and the ceiling is budgeted on this being 120.
  assert.equal(stepWaitSeconds('appear'), 120, 'two minutes');
});

test('following a run that never finishes takes ten minutes, fifteen seconds at a time', needsJq, () => {
  // The follow deadline, on its own: an already-in-flight run means no
  // dispatch and no appear loop. The jumped clock pays the loop once, and the
  // deadline's value is read out of the YAML; the fifteen-second interval is
  // pinned by the short loop below.
  const result = runPublishStep({
    jump: true,
    runs: [{ id: 100, timeline: [{ at: 0, status: 'in_progress' }] }],
  });

  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /still in_progress/);
  assert.equal(
    followViews(result),
    2,
    'the follow loop reads once, sleeps, and reads again before the deadline stops it',
  );
  assert.equal(stepWaitSeconds('follow'), 600, 'ten minutes');
});

test('the appear loop polls five seconds apart', needsJq, () => {
  // The deadline alone says nothing about how often GitHub is asked: at
  // `sleep 10` the same two minutes is half the lookups, at `sleep 1` it is six
  // hundred. The sleeps below are what the step really did, read off the sleep
  // log, so the interval is measured rather than matched against the source.
  const result = runPublishStep({
    dispatch: { appearAfter: 11, timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(appearLookups(result), 3, 'a run that appears after 11s is found by the third poll');
  assert.deepEqual(result.waits, [5, 5, 5], 'three polls, five seconds apart');
});

test('the follow loop polls fifteen seconds apart', needsJq, () => {
  const result = runPublishStep({
    runs: [{ id: 100, timeline: [{ at: 0, status: 'in_progress' }, { at: 30, status: 'completed', conclusion: 'success' }] }],
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(followViews(result), 3, 'a run that finishes at 30s is read at 0, 15 and 30');
  assert.deepEqual(result.waits, [15, 15], 'two sleeps, fifteen seconds each');
});

test('the registry wait polls thirty seconds apart', needsJq, () => {
  const result = runPublishStep({
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    registryAnswers: ['unpublished', 'unpublished', 'published'],
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(result.npmCalls, 3, 'two unpublished answers and then a published one is three asks');
  assert.deepEqual(result.waits.slice(1), [30, 30], 'two sleeps, thirty seconds each, after the appear poll');
});

test('the conclusion is re-read after five seconds, not fifteen', needsJq, () => {
  // The one wait in this step whose length is argued for out loud: "Five
  // seconds between tries, not fifteen: this is the last thing the step does
  // before the registry check and two of them is the whole cost, so ten
  // seconds is what this adds to the job's arithmetic." Ten seconds is
  // therefore a number the sum under `timeout-minutes` contains, and nothing
  // measured it.
  //
  // Measured as the difference between the same release with and without the
  // blips, so the answer is the conclusion loop's own cost and not the appear
  // wait in front of it. A single run's clock would be pinning three numbers
  // at once and failing for whichever of them moved.
  const world = { dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] } };
  const clean = runPublishStep(world);
  const blipped = runPublishStep({
    ...world,
    failures: { runViewConclusion: { times: 2, exit: 1, stderr: 'HTTP 502: bad gateway\n' } },
  });

  assert.equal(clean.status, 0, clean.log);
  assert.equal(blipped.status, 0, blipped.log);
  assert.match(blipped.log, /is on npm/);
  assert.equal(
    blipped.waited - clean.waited,
    10,
    `two absorbed blips cost ${blipped.waited - clean.waited}s, and the job's arithmetic says ten`,
  );
});

test('the registry gets two and a half minutes of asking, thirty seconds apart', needsJq, () => {
  // §5d's budget. The jumped clock pays the loop once and the deadline's value
  // is read out of the YAML; the thirty-second interval is pinned by the short
  // loop below. A registry that never answers is a warning, not a red run.
  const world = { jump: true, dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] } };
  const answered = runPublishStep({ ...world, registryAnswers: ['published'] });
  const silent = runPublishStep({ ...world, registryAnswers: ['unreachable'] });

  assert.equal(silent.status, 0, silent.log);
  assert.match(silent.log, /::warning::/);
  assert.equal(answered.npmCalls, 1, 'a registry that answers is asked once');
  assert.equal(silent.npmCalls, 2, 'the jumped clock pays the registry loop once, then the deadline stops it');
  assert.equal(stepWaitSeconds('registry'), 150, 'two and a half minutes');
});

test('a watermark that could not be read stops before dispatching, not after', needsJq, () => {
  // The newest run id is read *before* the dispatch, and it is the only thing
  // that tells the run this job started from every run that already existed.
  // A dispatch made without it is a dispatch whose run cannot be identified:
  // the appear loop takes the highest id it can see, and until the new run
  // reaches the API that is the one that failed thirty seconds ago. §5c then
  // reads `completed/failure` off a corpse and sends a human to fix a publish
  // that is still building.
  //
  // So a failed watermark read has to stop, and stop before anything has been
  // started. The lookup that fails here is the second `gh run list` — the
  // in-flight search above it succeeds, as it would.
  const result = runPublishStep({
    runs: [{ id: 100, createdAt: -30, timeline: [{ at: 0, status: 'completed', conclusion: 'failure' }] }],
    failures: { runList: { after: 1, times: 1, exit: 1, stderr: 'HTTP 500: internal error\nx-github-request-id: 42\n' } },
    dispatch: {
      appearAfter: 20,
      timeline: [{ at: 0, status: 'queued' }, { at: 60, status: 'completed', conclusion: 'success' }],
    },
  });

  assert.equal(result.status, 1, result.log);
  assert.equal(
    dispatched(result),
    false,
    'nothing may be dispatched when the run it starts could not be told apart from the runs that already exist',
  );
  assert.doesNotMatch(result.log, /Following run 100/, 'the run that failed a minute ago is not the run this job started');
  const annotation = result.lines.find((l) => l.startsWith('::error::'));
  assert.ok(annotation, `no ::error:: annotation in:\n${result.log}`);
  assert.match(annotation, /Nothing has been dispatched/);
  assert.match(annotation, /%0A/, 'gh said two lines and both have to survive into the annotation');
});

test('three failed lookups in a row while waiting for the run is the lookup failing, not patience', needsJq, () => {
  // The appear loop tolerates blips on purpose — that is what it is for — but
  // a token without actions:read, a malformed jq program and a rate limit all
  // fail every time, and reading those as patience burns the whole two minutes
  // and then reports that the run never appeared. Three in a row is not a blip:
  // one annotation says look at the Actions tab, the other says fix your token.
  //
  // Exactly three failures and then a working lookup, rather than a stream with
  // no end to it: a stream fails this step at a threshold of four as readily as
  // at three, and the annotation says "three times in a row" whatever the number
  // is, because that string is written by hand. Three then recovery tells them
  // apart — at four the loop would go on, find the run, and end green.
  const result = runPublishStep({
    dispatch: { appearAfter: 40, timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    failures: {
      runList: { after: 2, times: 3, exit: 1, stderr: 'HTTP 403: rate limit exceeded\nX-RateLimit-Reset: 1700000000\n' },
    },
  });

  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /failed three times in a row/);
  assert.ok(result.waited <= 60, `waited ${result.waited}s before calling three consecutive failures what they are`);
});

test('two failed lookups in a row are the blip the appear loop exists to absorb', needsJq, () => {
  // The other side of the threshold. Tightening it to one turns every ordinary
  // 502 into a failed release.
  const result = runPublishStep({
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    failures: { runList: { after: 2, times: 2, exit: 1, stderr: 'HTTP 502: bad gateway\n' } },
  });

  assert.equal(result.status, 0, result.log);
  assert.match(result.log, /is on npm/);
});

test('three failed reads of the run in a row is the lookup failing, not the run being gone', needsJq, () => {
  // Same threshold, the other loop. Without it a `gh run view` that fails every
  // time spends the full ten-minute follow deadline and then reports the run as
  // "still unreadable" — which reads as a stuck publish rather than as a broken
  // lookup, and sends the reader to watch a run that may well have finished.
  //
  // Three failures and then a working read, for the reason given at the appear
  // loop's copy of this test: a stream with no end to it exits at four exactly
  // as it exits at three, so it pins the threshold from one side only.
  const result = runPublishStep({
    runs: [{ id: 100, timeline: [{ at: 0, status: 'in_progress' }] }],
    failures: { runView: { times: 3, exit: 1, stderr: 'HTTP 502: bad gateway\nx-github-request-id: 7\n' } },
  });

  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /Reading release\.yml run 100 failed three times in a row/);
  assert.equal(dispatched(result), false);
  assert.ok(result.waited <= 120, `waited ${result.waited}s before calling three consecutive failures what they are`);
});

test('two failed reads of the run in a row are the blip the follow loop exists to absorb', needsJq, () => {
  const result = runPublishStep({
    runs: [
      { id: 100, timeline: [{ at: 0, status: 'in_progress' }, { at: 60, status: 'completed', conclusion: 'success' }] },
    ],
    failures: { runView: { times: 2, exit: 1, stderr: 'HTTP 502: bad gateway\n' } },
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(dispatched(result), false);
  assert.match(result.log, /is on npm/);
});

test('a dispatch gh refuses is an error with a sentence, not a bare non-zero exit', needsJq, () => {
  // Every other call in this step goes through gh_capture and ends in an
  // ::error:: that says what happened. `gh workflow run` did not, so under
  // `set -euo pipefail` a refused dispatch — a revoked token, a workflow file
  // that lost its workflow_dispatch trigger, a 422 on the ref — ended the step
  // with gh's own stderr somewhere up the log and nothing at the bottom saying
  // that nothing was published.
  const result = runPublishStep({
    failures: {
      workflowRun: {
        exit: 1,
        stderr: 'HTTP 422: Workflow does not have workflow_dispatch trigger\nsee the docs for more\n',
      },
    },
  });

  assert.equal(result.status, 1, result.log);
  const annotation = result.lines.find((l) => l.startsWith('::error::'));
  assert.ok(annotation, `a refused dispatch is the one exit from this step with no sentence:\n${result.log}`);
  assert.match(annotation, /%0A/);
  assert.ok(
    annotation.includes('HTTP 422') && annotation.includes('see the docs for more'),
    `gh's reason did not survive into the annotation:\n${annotation}`,
  );
});

test('a lookup that keeps failing says so, with every line of what gh said', needsJq, () => {
  // A workflow command is one line. gh's errors are not, and interpolating one
  // raw truncates the annotation at the first newline — losing exactly the part
  // that says what went wrong.
  const result = runPublishStep({
    failures: { runList: { exit: 1, stderr: 'HTTP 403: rate limit\nX-RateLimit-Reset: 1700000000\ntry again later\n' } },
  });

  assert.equal(result.status, 1, result.log);
  const annotation = result.lines.find((l) => l.startsWith('::error::'));
  assert.ok(annotation, `no ::error:: annotation in:\n${result.log}`);
  assert.match(annotation, /%0A/);
  assert.ok(
    annotation.includes('HTTP 403: rate limit') && annotation.includes('try again later'),
    `the last line of gh's error did not survive into the annotation:\n${annotation}`,
  );
});

test('a version npm has not caught up with yet is waited for, not declared missing', needsJq, () => {
  const result = runPublishStep({
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    registryAnswers: ['unpublished', 'unpublished', 'published'],
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(result.npmCalls, 3);
  assert.match(result.log, /is on npm/);
});

test('a successful run whose version never appears blames propagation before it blames the publish', needsJq, () => {
  // Twenty seconds against npm's read-after-write lag, and a message telling a
  // person to freeze releases over it. The lag can run to minutes; the freeze
  // is the expensive thing to be wrong about.
  const result = runPublishStep({
    jump: true,
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    registryAnswers: ['unpublished'],
  });

  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /propagat|read-after-write|not yet readable/i);

  // The ordering the name of this test promises, which nothing here used to
  // check. What stood here was `doesNotMatch(/Do not bump past this version/)`,
  // and that string occurs nowhere but in the assertion that forbids it — no
  // version of this workflow has printed it, so it could never have gone red.
  // Underneath it, though, the requirement is real: the reader is sent to npm
  // before this job blames the publish, and the blame is still conditional when
  // they get there. So a rewrite that turned the advice into an order to stop
  // releasing would drop the `Only if`, and these two go red.
  const annotation = result.lines.find((l) => l.startsWith('::error::'));
  assert.ok(annotation, `no ::error:: annotation in:\n${result.log}`);
  const npmFirst = annotation.search(/npm\b[^.]*\bfirst\b/i);
  assert.ok(npmFirst > -1, `nothing sends the reader to npm before anything else:\n${annotation}`);
  const blamesPublish = annotation.search(/\bonly if\b[^.]*\bpublish(ed)? nothing\b/i);
  assert.ok(
    blamesPublish > npmFirst,
    `the publish is blamed unconditionally, or ahead of npm — a freeze is the expensive thing to be wrong about:\n${annotation}`,
  );
});

test('a registry that blips on the green path is asked again, not shrugged at', needsJq, () => {
  // The retries were on the branch that fails safe and missing from the branch
  // that goes green. `unpublished` got two and a half minutes of asking;
  // `unknown` — the answer that ends the job green having confirmed nothing —
  // got one attempt and a warning. One npm wobble was enough to make the whole
  // "believe the registry, not the run" check say nothing at all.
  const result = runPublishStep({
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    registryAnswers: ['unreachable', 'unreachable', 'published'],
  });

  assert.equal(result.status, 0, result.log);
  assert.equal(result.npmCalls, 3, 'an unknown has to be asked again — it is not an answer');
  assert.match(result.log, /is on npm/);
  assert.doesNotMatch(result.log, /could not reach the registry/, 'the registry was reached, on the third ask');
});

test('a registry unreachable for the whole wait is a warning, not a red run', needsJq, () => {
  // …and the other end of it: a registry this job cannot reach still is not a
  // release that did not happen, so the run's own answer stands and
  // version-drift.yml is the backstop.
  const result = runPublishStep({
    jump: true,
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    registryAnswers: ['unreachable'],
  });

  assert.equal(result.status, 0, result.log);
  assert.match(result.log, /::warning::/);
  assert.match(result.log, /version-drift/);
});

test('two failed reads of the conclusion in a row are absorbed like every other blip', needsJq, () => {
  // The conclusion read was a single ask with no tolerance — `|| echo ""` —
  // sitting twenty lines below two loops that deliberately absorb two
  // consecutive failures. One blip emptied `$conclusion`, which the next line
  // reads as "finished with no conclusion this job could read", and a publish
  // that succeeded reds the job that started it.
  const result = runPublishStep({
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    failures: { runViewConclusion: { times: 2, exit: 1, stderr: 'HTTP 502: bad gateway\n' } },
  });

  assert.equal(result.status, 0, result.log);
  assert.match(result.log, /is on npm/, 'the green path has to carry on to the registry check');
  assert.ok(result.npmCalls >= 1, 'the registry check is the point of getting here at all');
  assert.doesNotMatch(result.log, /::error::/);
});

test('three failed reads of the conclusion is the lookup failing, not a run without one', needsJq, () => {
  // The other side of the threshold, and the distinction the message has to
  // draw. "Finished with no conclusion this job could read" describes the run;
  // this is the lookup, and the run may well have published. Reporting the
  // first as the second sends a reader to debug a publish that worked.
  //
  // Three and then a working read, for the reason given at the appear loop's
  // copy of this test: failures with no end to them pin the threshold from
  // below and leave it free to grow.
  const result = runPublishStep({
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'success' }] },
    failures: {
      runViewConclusion: { times: 3, exit: 1, stderr: 'HTTP 403: rate limit exceeded\nX-RateLimit-Reset: 1700000000\n' },
    },
  });

  assert.equal(result.status, 1, result.log);
  const annotation = result.lines.find((l) => l.startsWith('::error::'));
  assert.ok(annotation, `no ::error:: annotation in:\n${result.log}`);
  assert.match(annotation, /conclusion of release\.yml run \d+ failed three times in a row/);
  assert.match(annotation, /the lookup failing rather than the run having no conclusion/);
  assert.doesNotMatch(
    annotation,
    /with no conclusion this job could read/,
    'that sentence is about the run, and this is the lookup — telling them apart is the whole fix',
  );
  assert.ok(
    annotation.includes('HTTP 403: rate limit exceeded'),
    `gh's reason did not reach the annotation:\n${annotation}`,
  );
  assert.match(annotation, /%0A/, 'gh said two lines and both have to survive into the annotation');
});

test('a failed publish is reported as a failed publish', needsJq, () => {
  const result = runPublishStep({
    dispatch: { timeline: [{ at: 0, status: 'completed', conclusion: 'failure' }] },
  });

  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /finished failure/);
  assert.match(result.log, /left alone/);
});

// ---------------------------------------------------------------------------

test('a Release lookup that failed is not a Release that has to be created', () => {
  // `gh release view "$TAG" >/dev/null 2>&1 || gh release create …` is
  // character-for-character the conflation the rollback step one step below had
  // removed from it: `gh release view` exits 1 for a Release that is not there
  // and for a 502, a rate limit or a read timeout alike. So a blip fell through
  // to `create`, which then 422s on the Release that does exist — a red job over
  // a transient read, on a release that had nothing wrong with it.
  const result = runReleaseStep({
    release: true,
    failures: { releaseView: { exit: 1, stderr: 'HTTP 502: Bad gateway\nx-github-request-id: abc\n' } },
  });

  assert.equal(result.status, 1, `a lookup that failed has to fail the step, log:\n${result.log}`);
  assert.deepEqual(created(result), [], 'nothing may be created on a guess about what the lookup meant');
  const annotation = result.log.split('\n').find((l) => l.startsWith('::error::'));
  assert.ok(annotation, `no ::error:: annotation in:\n${result.log}`);
  assert.match(annotation, /cannot tell an absent Release from a lookup that failed/);
  assert.match(annotation, /[Nn]othing has been created/);
  assert.ok(annotation.includes('HTTP 502: Bad gateway'), `gh's reason did not reach the annotation:\n${annotation}`);
  assert.match(annotation, /%0A/, 'gh said two lines and both have to survive into the annotation');
});

test('a Release that genuinely is not there gets cut, with the tag verified', () => {
  const result = runReleaseStep({ release: false });

  assert.equal(result.status, 0, result.log);
  assert.equal(created(result).length, 1, `expected exactly one create, got: ${JSON.stringify(result.calls)}`);
  assert.ok(
    created(result)[0].includes('--verify-tag'),
    `without --verify-tag gh invents a missing tag, and a lightweight one: ${JSON.stringify(created(result)[0])}`,
  );
});

test('a create gh refuses is an error with a sentence, not a bare non-zero exit', () => {
  // The same defect the dispatch had, in the other half of this step. The
  // `view` arm got its annotation and `create` was left as the last statement
  // in its branch, so under `set -euo pipefail` a 502, a 422 or a 404 ended the
  // step with gh's stderr somewhere up the log and nothing at the bottom saying
  // that no Release had been cut and nothing had been published.
  const result = runReleaseStep({
    release: false,
    failures: { releaseCreate: { exit: 1, stderr: 'HTTP 502: Bad gateway\nx-github-request-id: abc\n' } },
  });

  assert.equal(result.status, 1, `a create that failed has to fail the step, log:\n${result.log}`);
  const annotation = result.log.split('\n').find((l) => l.startsWith('::error::'));
  assert.ok(annotation, `a refused create is an exit from this step with no sentence:\n${result.log}`);
  assert.match(annotation, /Release for v0\.10\.0/, 'the reader has to be told which Release was not cut');
  assert.match(annotation, /next push to main/, '…and that the release resumes on its own');
  assert.ok(
    annotation.includes('HTTP 502: Bad gateway') && annotation.includes('x-github-request-id: abc'),
    `gh's reason did not survive into the annotation:\n${annotation}`,
  );
  assert.match(annotation, /%0A/, 'gh said two lines and both have to survive into the annotation');
});

test('a 404 is a Release that is not there, in both steps that ask', () => {
  // The match that decides absence is `release not found|HTTP 404`, and only
  // the first half of it had a test: the stub says "release not found", which
  // is what gh prints when it has parsed the API's answer. It does not always
  // get that far — a 404 with an HTML body, or a `gh api` path, and what
  // reaches stderr is the status line. Changing `HTTP 404` to anything else
  // left the whole suite green, and the branch a 404 would then take is the
  // one that stops the release.
  const notFound = { releaseView: { exit: 1, stderr: 'HTTP 404: Not Found\n' } };

  const release = runReleaseStep({ release: false, failures: notFound });
  assert.equal(release.status, 0, `a 404 means there is no Release, so one gets cut, log:\n${release.log}`);
  assert.equal(created(release).length, 1, `expected exactly one create, got: ${JSON.stringify(release.calls)}`);

  // Same match, same reasoning, the other step: a tag whose Release is
  // genuinely absent is removed rather than left behind for nobody.
  const rollback = runRollbackStep({ release: false, failures: notFound });
  assert.equal(rollback.status, 0, rollback.log);
  assert.deepEqual(rollback.gitCalls, [`push origin :refs/tags/${TAG}`]);
});

test('a Release that is already cut is left alone, which is what makes a resumed release cheap', () => {
  const result = runReleaseStep({ release: true });

  assert.equal(result.status, 0, result.log);
  assert.deepEqual(created(result), [], 'create is not safe to retry — that is the whole reason for the view');
  // The arm goes green having done nothing, which is indistinguishable from the
  // step being skipped unless it says so. A resumed release is the ordinary way
  // this repository publishes after a failed attempt, and the run log is where
  // somebody works out how far the first attempt got.
  assert.match(
    result.log,
    /::notice::A Release for v0\.10\.0 already exists/,
    'a step that deliberately does nothing has to say that is what it did',
  );
});

test('a Release that cannot be deleted does not get its tag deleted out from under it', () => {
  // `delete || git push :tag` read every delete failure as "there was no
  // Release". A 5xx then removed the tag and left the Release pointing at a ref
  // that no longer exists — and the next attempt's `gh release view` finds that
  // orphan, skips creating one, and keeps notes written for another commit.
  const result = runRollbackStep({ release: true, failures: { releaseDelete: { exit: 1, stderr: 'HTTP 502\n' } } });

  assert.notEqual(result.status, 0, `the step has to fail loudly, log:\n${result.log}`);
  assert.deepEqual(result.gitCalls, [], 'the tag must not be deleted when the Release could not be');
});

test('a Release lookup that failed is not a Release that is absent', () => {
  // The conflation moved from `delete` to `view`; it did not go away.
  // `gh release view` exits 1 for a Release that is not there and for a 502, a
  // rate limit or a read timeout alike, and reading all of those as "there was
  // no Release" deletes the tag, leaves the Release behind, and exits 0.
  //
  // That is the orphan the comment above this step says it prevents, produced
  // by the code written to prevent it and reported green. The next run finds
  // the orphaned Release, skips `create` on it, and ships a Release whose notes
  // were written for a different commit — the thing the wedge test above says
  // must never happen.
  const result = runRollbackStep({
    release: true,
    failures: { releaseView: { exit: 1, stderr: 'HTTP 502: Bad gateway\nx-github-request-id: abc\n' } },
  });

  assert.notEqual(result.status, 0, `a lookup that failed has to fail the step, log:\n${result.log}`);
  assert.deepEqual(result.gitCalls, [], 'the tag must not be deleted on a guess about what the lookup meant');
  assert.equal(result.releaseLeft, true, 'and the Release has to still be there for the next run to finish');
  const annotation = result.log.split('\n').find((l) => l.startsWith('::error::'));
  assert.ok(annotation, `no ::error:: annotation in:\n${result.log}`);
  assert.match(annotation, /%0A/, 'gh said two lines and both have to survive into the annotation');
});

test('a tag with no Release behind it is simply removed', () => {
  const result = runRollbackStep({ release: false });

  assert.equal(result.status, 0, result.log);
  assert.deepEqual(result.gitCalls, [`push origin :refs/tags/${TAG}`]);
});

test('dispatches trusted main with the release tag as input', needsJq, () => {
  const result = runPublishStep({});
  assert.equal(result.status, 0, result.log);
  const call = result.calls.find(c => c[0] === 'workflow' && c[1] === 'run');
  assert.equal(call[call.indexOf('--ref') + 1], 'main');
  assert.equal(call[call.indexOf('--field') + 1], `tag=${TAG}`);
});

test('follows the matching main dispatch and ignores another tag title', needsJq, () => {
  const result = runPublishStep({ jump: true, runs: [
    { id: 90, ref: 'main', title: `Release ${TAG}`, timeline: [{ at: 0, status: 'waiting' }] },
    { id: 91, ref: 'main', title: 'Release v999.0.0', timeline: [{ at: 0, status: 'waiting' }] },
  ] });
  assert.equal(result.status, 0, result.log);
  assert.equal(dispatched(result), false);
  assert.ok(result.calls.some(c => c[0] === 'run' && c[1] === 'view' && c[2] === '90'));
  assert.equal(result.calls.some(c => c[0] === 'run' && c[1] === 'view' && c[2] === '91'), false);
});

test('a step that outlives its timeout is killed in seconds, not left to hang', () => {
  // The proof this fail-fast actually fails fast. spawnSync with a timeout must
  // kill a child that sleeps past it and return an error, so a `gh` or `npm`
  // call that hangs cannot hold the suite open for hours. If someone drops the
  // timeout option, this test hangs with it.
  const started = Date.now();
  const run = spawnSync('bash', ['-c', 'sleep 30'], {
    encoding: 'utf8',
    timeout: 2_000,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const elapsed = Date.now() - started;
  assert.ok(run.error, `a child that outlives its timeout must come back with an error; status=${run.status}`);
  assert.equal(run.error.code, 'ETIMEDOUT');
  assert.ok(elapsed < 15_000, `the timeout must fire in seconds, measured ${elapsed}ms`);
});
