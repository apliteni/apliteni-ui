// The toolbar separator: the short line between filter tiles and each control beside them on a
// toolbar (the owner, r85, #987). This reads its rule in layout.css, measures its line against
// both grounds in both themes, and finds each use in the stories and showcases.
/* Limits: the rule and the ratios are read from the source, not from a browser, so this does not
 * see a later rule that hides the line. The ratio is the `--border` token over the page and over
 * the card, under the default accent: the line is decoration, as every line inside a surface, so
 * it has no 3:1 floor. The 1.2 floor here only keeps the line from vanishing. A use is found by
 * its class name in a .tsx file. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { composite, parseColour, ratio, tokensFor } from '../../stories/lib/contrast.js';

const css = readFileSync(new URL('./layout.css', import.meta.url), 'utf8');
const rule = (sheet) => sheet.match(/(?:^|\n)\.ui-toolbar__sep\s*\{([^}]*)\}/)?.[1];
const decl = (body, prop) => body.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`))?.[1].trim();
const docs = readFileSync(new URL('../../docs/components/bars.md', import.meta.url), 'utf8');

/** Problems with the separator rule, or [] when it is the line the docs describe. */
export function ruleProblems(sheet) {
  const body = rule(sheet);
  if (!body) return ['layout.css declares no .ui-toolbar__sep rule'];
  const want = { 'border-inline-start': '1px solid var(--border)', width: '0', 'align-self': 'stretch', 'margin-block': 'var(--space-2)', flex: 'none' };
  const problems = Object.entries(want).filter(([prop, value]) => decl(body, prop) !== value)
    .map(([prop, value]) => `.ui-toolbar__sep sets ${prop} to ${decl(body, prop)}, not ${value}`);
  if (/(?:^|;)\s*background/.test(body)) problems.push('.ui-toolbar__sep paints a fill, which forced colours remove');
  return problems;
}

test('the separator is a 1px --border line that follows the row height and survives forced colours', () => {
  assert.deepEqual(ruleProblems(css), []);
});

test('the rule check rejects a fill, a fixed height and a missing rule', () => {
  const swap = (a, b) => css.replace(a, b);
  assert.ok(ruleProblems(swap('border-inline-start: 1px solid var(--border);', 'background: var(--border); width: 1px;')).length > 0, 'a fill');
  assert.ok(ruleProblems(swap('align-self: stretch;', 'height: 24px;')).length > 0, 'a fixed height');
  assert.deepEqual(ruleProblems(swap('.ui-toolbar__sep {', '.ui-toolbar__line {')), ['layout.css declares no .ui-toolbar__sep rule'], 'no rule');
});

test('the line reads at the ratios the docs record, on the page and on a card, in both themes', () => {
  const measured = {};
  for (const theme of ['light', 'dark']) {
    const vars = tokensFor(theme);
    const line = parseColour(vars.get('--border'));
    for (const ground of ['--bg', '--surface']) {
      const under = parseColour(vars.get(ground));
      const value = ratio(composite(line, under), under);
      assert.ok(value >= 1.2, `${theme} ${ground}: the line reads ${value.toFixed(2)}:1, under the 1.2 that keeps it visible`);
      (measured[theme] ??= []).push(value.toFixed(2));
    }
  }
  const range = (values) => { const [lo, hi] = [...values].sort(); return lo === hi ? `${lo}:1` : `${lo}:1 to ${hi}:1`; };
  const said = `${range(measured.light)} in light and ${range(measured.dark)} in dark`;
  assert.ok(docs.replace(/\s+/g, ' ').includes(said), `docs/components.md must say the separator reads ${said}`);
});

test('each separator in a story or showcase is hidden from a screen reader', () => {
  const files = execFileSync('git', ['ls-files', '*.tsx'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const uses = files.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/<span className="ui-toolbar__sep"[^>]*\/>/g)].map((m) => ({ file, tag: m[0] })));
  assert.ok(uses.length >= 4, `found ${uses.length} separators: the Component choice do, Empty states, Month close and Button labels each draw one`);
  assert.deepEqual(uses.filter((u) => !u.tag.includes('aria-hidden="true"')).map((u) => u.file), [], 'a separator a screen reader would reach');
});

test('on a phone a separator after a full-width field is hidden, so it never starts a line alone', () => {
  const phone = [...css.matchAll(/@media \(max-width: 560px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).join('\n');
  const hide = phone.match(/\.ui-toolbar > :is\(\.ui-input, \.ui-input-group\) \+ \.ui-toolbar__sep\s*\{([^}]*)\}/);
  assert.ok(hide, 'the phone query does not hide a separator after a full-width toolbar field');
  assert.equal(decl(hide[1], 'display'), 'none');
});
