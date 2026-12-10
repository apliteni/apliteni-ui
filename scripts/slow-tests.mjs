/* After every run: the ten slowest tests, the ten slowest files, a warning for a file over 2
 * seconds, and a warning for a suite over its budget. The report only reports — a fault in here
 * prints one line and leaves the run's result alone.
 *
 * Two adapters over one report: the default export is a `node --test` reporter for the kit's
 * suite, and SlowTests is a vitest reporter for the React suite.
 *
 * why: AGENTS.md#verification
 */
import path from 'node:path';

const TEST_BUDGET_MS = 5_000;
const FILE_WARN_MS = 2_000;
const KIT_SUITE_BUDGET_MS = 60_000;
const REACT_SUITE_BUDGET_MS = 400_000;
const TOP = 10;

const seconds = (ms) => `${(ms / 1000).toFixed(2)}s`;
const slowestFirst = (a, b) => b.duration - a.duration;
const list = (label, entries) =>
  entries.length === 0
    ? `  ${label}: none\n`
    : `  ${label}\n${entries.map((e) => `    ${seconds(e.duration).padStart(8)}  ${e.name}`).join('\n')}\n`;

/* A report that can fail a run is worse than no report, so both adapters format through here. */
const report = (tests, files, wallMs, suiteBudgetMs) => {
  try {
    tests.sort(slowestFirst);
    files.sort(slowestFirst);
    const slowFiles = files.filter((f) => f.duration > FILE_WARN_MS).sort(slowestFirst);
    const overTests = tests.filter((t) => t.duration > TEST_BUDGET_MS).sort(slowestFirst);
    const overSuite = wallMs > suiteBudgetMs;
    return (
      `\nslow tests — ${tests.length} tests in ${files.length} files; ${seconds(wallMs)} wall, ` +
      `budget ${seconds(suiteBudgetMs)} a suite; warn a file over ${seconds(FILE_WARN_MS)}, ` +
      `a test over ${seconds(TEST_BUDGET_MS)}\n` +
      list(`the slowest ${Math.min(TOP, tests.length)} tests`, tests.slice(0, TOP)) +
      list(`the slowest ${Math.min(TOP, files.length)} files`, files.slice(0, TOP)) +
      list('files over 2s', slowFiles) +
      list('tests over budget', overTests) +
      (overSuite ? `  suite over budget: ${seconds(wallMs)} > ${seconds(suiteBudgetMs)}\n` : '') +
      'This report never fails the run.\n'
    );
  } catch (error) {
    return `\nslow tests: no report this run (${error}); the run itself is unaffected.\n`;
  }
};

/* `node --test` wraps each file in a test of its own, named by the file's path; that event carries
 * the file's time, and every other event is a test inside it. A nested test is listed under its
 * own name, without its parents. */
export default async function* slowTests(source) {
  const tests = [];
  const files = [];
  const start = process.hrtime.bigint();
  /* A fault is kept and told at the end. Leaving this loop early aborts Node's event stream, and
   * an aborted stream is a failed run — so the `for await` itself is inside the try, not only its
   * body: a stream that rejects must still end in a sentence rather than in a thrown reporter. */
  let fault;
  try {
    for await (const event of source) {
      const { name, file, details } = event.data ?? {};
      const duration = details?.duration_ms;
      if (typeof duration !== 'number' || !file) continue;
      const relative = path.relative(process.cwd(), file);
      /* The file-level event is named by the path `node --test` was GIVEN, which is absolute when
       * the command was given an absolute one. Compared as a path rather than as a string, so a
       * `node --test /abs/file` run still gets its file row. */
      if (path.resolve(name) === path.resolve(file)) {
        if (event.type === 'test:complete') files.push({ name: relative, duration });
      } else if (details.type !== 'suite' && (event.type === 'test:pass' || event.type === 'test:fail')) {
        /* A describe block reports its children's time as its own, so it is not a test here. */
        tests.push({ name: `${relative} > ${name}`, duration });
      }
    }
  } catch (error) {
    fault ??= error;
  }
  const wallMs = Number(process.hrtime.bigint() - start) / 1e6;
  yield fault
    ? `\nslow tests: no report this run (${fault}); the run itself is unaffected.\n`
    : report(tests, files, wallMs, KIT_SUITE_BUDGET_MS);
}

export class SlowTests {
  start = 0n;

  onTestRunStart() {
    this.start = process.hrtime.bigint();
  }

  onTestRunEnd(testModules) {
    const tests = [];
    const files = [];
    try {
      this.collect(testModules, tests, files);
    } catch (error) {
      process.stdout.write(`\nslow tests: no report this run (${error}); the run itself is unaffected.\n`);
      return;
    }
    const wallMs = Number(process.hrtime.bigint() - this.start) / 1e6;
    process.stdout.write(report(tests, files, wallMs, REACT_SUITE_BUDGET_MS));
  }

  collect(testModules, tests, files) {
    for (const module of testModules) {
      /* A file's figure is the time its tests and hooks took, which is what the file budget is
       * against; transform and environment time are in vitest's own Duration line. */
      const fileDuration = module.diagnostic()?.duration;
      if (typeof fileDuration === 'number') {
        files.push({ name: module.relativeModuleId, duration: fileDuration });
      }
      for (const test of module.children.allTests()) {
        const duration = test.diagnostic()?.duration; // a skipped test has none
        if (typeof duration === 'number') {
          tests.push({
            name: `${module.relativeModuleId} > ${test.fullName}`,
            duration,
          });
        }
      }
    }
  }
}
