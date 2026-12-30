// The browser half of the kit rule check: one Chromium, one pass over the
// stories whose files changed since the merge base, and every numbered kit rule
// measured on each at the three viewports the design review reads. A broken
// rule names the rule, the story, the size and the measured value, and fails
// `make check-slow`. The evidence — every measured value and one screenshot per
// story and size — lands in the git-ignored `ui-evidence/` folder.
//
// why: docs/contributing.md
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SIZES, RULES, changedStoryIds, findingLine, pageRules, pageScript, repoPath, renderFailure, storyRendered,
} from './lib/kit-rules.js';
import { settle } from './evidence/settle.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const EVIDENCE = process.env.KIT_RULES_OUT || path.join(ROOT, 'ui-evidence');
const STORYBOOK = process.env.KIT_RULES_STORYBOOK || path.join(ROOT, 'storybook-static');

const git = (args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });

// The branch the change is measured against. `make check-slow` runs the ship's own
// test command with KIT_RULES_BASE set to the PR's base; a human on a branch of
// main gets origin/main. why: docs/contributing.md
const baseRef = process.env.KIT_RULES_BASE || 'origin/main';
const merged = git(['merge-base', 'HEAD', baseRef]);
if (merged.status !== 0) {
  console.error(`kit-rules: no merge base with ${baseRef}: ${merged.stderr.trim()}`);
  process.exit(1);
}
const base = merged.stdout.trim();
const headRun = git(['rev-parse', 'HEAD']);
if (headRun.status !== 0) {
  console.error(`kit-rules: cannot resolve HEAD: ${headRun.stderr.trim()}`);
  process.exit(1);
}
const head = headRun.stdout.trim();
const diff = git(['diff', '--name-only', '--diff-filter=ACMR', `${base}...HEAD`]);
if (diff.status !== 0) {
  console.error(`kit-rules: cannot list changed files against ${base}: ${diff.stderr.trim()}`);
  process.exit(1);
}
const changedFiles = diff.stdout.split('\n').filter(Boolean);

const report = {
  base, head, baseRef,
  changedFiles,
  sizes: SIZES,
  stories: [],
  results: [],
  screenshots: [],
};

const indexFile = path.join(STORYBOOK, 'index.json');
if (!existsSync(indexFile)) {
  mkdirSync(EVIDENCE, { recursive: true });
  report.error = 'storybook-static/index.json is missing — run `npm run build-storybook` first';
  writeFileSync(path.join(EVIDENCE, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.error(`kit-rules: ${report.error}`);
  process.exit(1);
}

const entries = Object.values(JSON.parse(readFileSync(indexFile, 'utf8')).entries)
  .filter((entry) => entry.type === 'story');
const stories = changedStoryIds(entries, changedFiles);
report.stories = stories.map((s) => ({
  id: s.id, title: s.title, name: s.name, file: repoPath(s.importPath),
}));

if (!stories.length) {
  mkdirSync(EVIDENCE, { recursive: true });
  writeFileSync(path.join(EVIDENCE, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`kit-rules: no changed stories since ${base}`);
  process.exit(0);
}

let chromium = null;
let chromiumError = '';
try {
  ({ chromium } = await import(process.env.UI_PLAYWRIGHT || 'playwright'));
} catch (err) {
  chromiumError = String((err && err.message) || err);
}
if (!chromium || typeof chromium.launch !== 'function') {
  mkdirSync(EVIDENCE, { recursive: true });
  report.error = `no Playwright — point UI_PLAYWRIGHT at its index.mjs to measure kit rules${chromiumError ? ` (${chromiumError})` : ''}`;
  writeFileSync(path.join(EVIDENCE, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.error(`kit-rules: ${report.error}`);
  process.exit(1);
}

const serve = (root) => new Promise((resolve, reject) => {
  const proc = spawn(process.execPath, [path.join(HERE, 'evidence/serve.mjs'), root]);
  proc.stdout.once('data', (d) => resolve({ port: Number(String(d).trim()), proc }));
  proc.stderr.on('data', (d) => process.stderr.write(d));
  proc.once('error', reject);
});

const server = await serve(STORYBOOK);

// Stable text metrics, so a width measured here is the width measured next time.
const RASTER = ['--font-render-hinting=none', '--disable-lcd-text', '--disable-gpu',
  '--disable-partial-raster', '--disable-skia-runtime-opts'];
const browser = await chromium.launch({
  executablePath: process.env.UI_CHROME,
  args: RASTER,
});

/* Theme comes from Storybook's own `theme` global: the canvas paints from it in a
 * decorator, so a story rendering its own value reads as the global however the
 * attribute is set. why: scripts/evidence/README.md */
const storyUrl = (id) => `http://127.0.0.1:${server.port}/iframe.html`
  + `?id=${id}&viewMode=story&globals=theme:light`;

/* A story's play function still runs after its first paint, so a measure taken
 * then reads a screen its play is moving. Wait for the render's own end. */
const played = (page) => page.waitForFunction(() => {
  const r = window.__STORYBOOK_PREVIEW__ && window.__STORYBOOK_PREVIEW__.currentRender;
  return !!r && ['finished', 'errored', 'aborted'].includes(r.phase);
}, null, { timeout: 30000 });

const slug = (id) => id.replace(/[^a-z0-9_-]+/gi, '-');

const findings = [];
const unrendered = [];
try {
  for (const story of stories) {
    for (const size of SIZES) {
      const ctx = await browser.newContext({
        viewport: { width: size.width, height: size.height },
        deviceScaleFactor: 1,
        hasTouch: true,
        reducedMotion: 'reduce',
      });
      const page = await ctx.newPage();
      try {
        await page.goto(storyUrl(story.id), { waitUntil: 'load' });
        await played(page);
        const phase = await page.evaluate(() => window.__STORYBOOK_PREVIEW__?.currentRender?.phase);
        const failure = renderFailure(phase);
        if (failure) throw new Error(failure);
        try { await settle(page); } catch { /* measured anyway, as the other gates do */ }
        if (!(await page.evaluate(storyRendered))) throw new Error('the story rendered nothing');
        const shot = path.join(EVIDENCE, `${slug(story.id)}--${size.width}x${size.height}.png`);
        await page.screenshot({ path: shot });
        report.screenshots.push({
          story: story.id, size: `${size.width}x${size.height}`,
          path: path.relative(ROOT, shot),
        });
        // Why: after a click in a play function, Chromium matches :focus-visible on a script focus only after a key press.
        await page.keyboard.press('Shift');
        await page.evaluate(pageScript());
        const all = await page.evaluate((rules) => window.kitRules.measure(rules), pageRules());
        const byRule = {};
        for (const rule of RULES) {
          const measured = all[rule.id];
          byRule[rule.id] = {
            source: rule.source,
            measured: measured.map(({ target, value, floor }) => ({ target, value, floor })),
            findings: measured.filter((m) => !m.pass).map(({ target, value, floor }) => ({ target, value, floor })),
          };
          for (const m of measured.filter((item) => !item.pass)) {
            findings.push({ rule, story, width: size.width, height: size.height, ...m });
          }
        }
        report.results.push({
          story: story.id, title: story.title, name: story.name,
          width: size.width, height: size.height, rules: byRule,
        });
      } catch (err) {
        unrendered.push({ story: story.id, width: size.width, height: size.height,
          error: String(err.message).split('\n')[0] });
      } finally {
        await ctx.close();
      }
    }
  }
} finally {
  await browser.close();
  server.proc.kill();
}

mkdirSync(EVIDENCE, { recursive: true });
report.findings = findings.map(({ rule, story, width, height, target, value, floor }) => ({
  rule: rule.id, story: story.id, width, height, target, value, floor,
}));
report.unrendered = unrendered;
writeFileSync(path.join(EVIDENCE, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);

console.log(`kit-rules: measured ${stories.length} changed stories at ${SIZES.length} sizes`);
console.log(`kit-rules: ${findings.length} broken measurement(s), evidence in ui-evidence/`);
for (const u of unrendered) {
  console.error(`kit-rules: ${u.story} at ${u.width}x${u.height} did not render, so it was not measured: ${u.error}`);
}
for (const f of findings) {
  console.error(findingLine(f));
}
process.exit(findings.length || unrendered.length ? 1 : 0);
