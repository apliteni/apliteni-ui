import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kitTests, SLOW } from './kit-tests.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { MAKEFLAGS, MFLAGS, MAKELEVEL, NODE_TEST_CONTEXT, ...env } = process.env;
const lines = (command, args) => execFileSync(command, args, { cwd: root, env, encoding: 'utf8' }).split('\n').filter(Boolean);
const commandsOf = (target) => lines('make', ['-n', target]);

const misplaced = (subjects, targets) => subjects
  .map((subject) => ({ subject, runs: targets.flat().filter((entry) => entry === subject).length }))
  .filter(({ runs }) => runs !== 1);

test('each kit test file runs in exactly one of the two check targets', () => {
  const files = lines('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.test.js'])
    .filter((file) => !file.startsWith('react/'));
  const { fast, slow } = kitTests();
  assert.ok(files.length >= 200, `only ${files.length} kit test files found`);
  assert.ok(slow.length > 0, 'the slow list is empty');
  assert.deepEqual(misplaced(files, [fast, slow]), []);
  assert.equal(fast.length + slow.length, files.length, 'a target runs a file that git does not list');
});

test('each make target runs in exactly one of check and check-slow', () => {
  const phony = readFileSync(path.join(root, 'Makefile'), 'utf8').match(/^\.PHONY: (.+)$/m)[1].split(' ');
  const checks = phony.filter((target) => target !== 'check' && target !== 'check-slow');
  const own = checks.map((target) => commandsOf(target).at(-1));
  assert.ok(checks.length >= 7, `only ${checks.length} check targets found`);
  assert.deepEqual(misplaced(own, [commandsOf('check'), commandsOf('check-slow')]), []);

  const { scripts } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(scripts.test, 'node scripts/kit-tests.mjs fast');
  assert.equal(scripts['test:slow'], 'node scripts/kit-tests.mjs slow');
});

test('the check rejects a subject in neither target and one in both', () => {
  assert.deepEqual(misplaced(['a', 'b', 'c'], [['a', 'b'], ['b']]), [
    { subject: 'b', runs: 2 },
    { subject: 'c', runs: 0 },
  ]);
});

test('each target runs its own files through a real path and a linked path, and exits 1 when one of them fails', () => {
  const dir = mkdtempSync(path.join(realpathSync(os.tmpdir()), 'kit-tests-'));
  try {
    const write = (file, body) => {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), body);
    };
    for (const file of ['kit-tests.mjs', 'quiet-tests.mjs', 'slow-tests.mjs']) {
      cpSync(path.join(root, 'scripts', file), path.join(dir, 'scripts', file));
    }
    for (const file of [...SLOW, 'site/pass.test.js']) write(file, '');
    symlinkSync(dir, path.join(dir, 'linked'), 'dir');
    const statuses = () => Object.fromEntries(['scripts/kit-tests.mjs', 'linked/scripts/kit-tests.mjs'].map((script) => [
      script,
      ['fast', 'slow'].map((target) => spawnSync(process.execPath, [path.join(dir, script), target], { env, encoding: 'utf8' }).status),
    ]));
    assert.deepEqual(statuses(), { 'scripts/kit-tests.mjs': [0, 0], 'linked/scripts/kit-tests.mjs': [0, 0] });
    write('src/fail.test.js', "throw new Error('planted');");
    assert.deepEqual(statuses(), { 'scripts/kit-tests.mjs': [1, 0], 'linked/scripts/kit-tests.mjs': [1, 0] });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
