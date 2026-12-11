/* One summary line for a green run, full failure detail for a red run. The slow-test lines
 * come from scripts/slow-tests.mjs, which keeps its own reporter. A run that fails prints every
 * failure in full and the summary after it. why: AGENTS.md#verification
 */
import path from 'node:path';

const relative = (file) => (file ? path.relative(process.cwd(), file) : '');
const indent = (text) => text.split('\n').map((line) => `  ${line}`).join('\n');
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/* The node --test failure event wraps the real error as `error.cause`. The real error carries
 * the message, the assertion diff and the stack; the wrapper carries none of the frames. */
const nodeFailure = (name, file, details) => {
  const error = details?.error;
  const body = error?.cause ?? error;
  const stack = body?.stack ?? body?.message ?? String(body ?? 'unknown error');
  const where = file ? `${relative(file)} > ${name}` : name;
  return `✖ ${where}\n${indent(stack)}`;
};

export default async function* quietReporter(source) {
  const failures = [];
  const files = new Set();
  let summary = null;
  for await (const event of source) {
    const data = event.data ?? {};
    if (data.file) files.add(path.resolve(data.file));
    if (event.type === 'test:fail') failures.push(nodeFailure(data.name, data.file, data.details));
    if (event.type === 'test:summary' && data.file === undefined) summary = data.counts;
  }
  if (failures.length) yield `${failures.join('\n')}\n`;
  if (summary) {
    yield `${plural(summary.tests, 'test', 'tests')} in ${plural(files.size, 'file', 'files')}: ${plural(summary.passed, 'pass', 'passed')}, ${plural(summary.skipped, 'skip', 'skipped')}, ${plural(summary.failed, 'fail', 'failed')}\n`;
  }
}

/* The vitest failure error already carries its message, diff and stack in `errors`. */
const vitestFailure = (test, file) => {
  const lines = [`FAIL  ${file} > ${test.fullName}`];
  for (const error of test.result().errors ?? []) {
    if (error?.stack) lines.push(indent(error.stack));
    else if (error?.message) lines.push(indent(String(error.message)));
    if (error?.diff) lines.push(indent(error.diff));
    if (error?.actual !== undefined || error?.expected !== undefined) {
      lines.push(indent(`actual: ${JSON.stringify(error?.actual)} expected: ${JSON.stringify(error?.expected)}`));
    }
  }
  return lines.join('\n');
};

export class QuietReporter {
  onTestRunEnd(testModules) {
    let passed = 0;
    let failed = 0;
    let skipped = 0;
    const failures = [];
    for (const module of testModules) {
      for (const test of module.children.allTests()) {
        const state = test.result().state;
        if (state === 'passed') passed += 1;
        else if (state === 'failed') {
          failed += 1;
          failures.push(vitestFailure(test, module.relativeModuleId));
        } else if (state === 'skipped') skipped += 1;
      }
    }
    if (failures.length) process.stdout.write(`${failures.join('\n')}\n`);
    process.stdout.write(
      `${plural(passed + failed + skipped, 'test', 'tests')} in ${plural(testModules.length, 'file', 'files')}: ${plural(passed, 'pass', 'passed')}, ${plural(skipped, 'skip', 'skipped')}, ${plural(failed, 'fail', 'failed')}\n`,
    );
  }
}
