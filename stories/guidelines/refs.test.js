// Test-side mapping from guideline rules to their implementation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { mono } from './_layout.js';
import * as thePage from './_the-page.js';
import { resolveEntry, filePathProblem } from '../lib/guideline-refs.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const references = JSON.parse(readFileSync(path.join(here, 'references.json'), 'utf8'));

// Every content module beside this test that publishes RULES.
const pages = readdirSync(here)
  .filter((f) => f.endsWith('.js') && !f.endsWith('.test.js'))
  .sort();

// One failure line a reader can act on without opening this file.
const fail = (page, rule, file, said) =>
  `${page} → rule "${rule}" → ${file}\n     ${said}`;

// A missing field used to reach the page as the word "undefined" — "Except
// undefined" under a rule with no boundary. Two page authors hit it and both
// invented a boundary to get rid of it, which is the opposite of what the form
// is for. `except` and the pair are optional now and the renderer omits what a
// rule does not have; what is checked here is that a field which IS there says
// something, and that a rule without a pair still gives an instruction or says why.
const shapeProblems = (page, rule) => {
  const said = (s) => `${page} → rule "${rule.id}" → ${s}`;
  const filled = (v) => typeof v === 'string' && v.trim() !== '';
  const problems = [];

  if (!filled(rule.imperative)) problems.push(said('`imperative` is the rule — it cannot be empty'));

  if (rule.except !== undefined && !filled(rule.except)) {
    problems.push(said('`except` is present but empty — leave it out instead'));
  }

  return problems;
};

// `unmet` is how a rule admits the kit does not do this yet — an issue number
// and one sentence. It is optional; a broken one points a reader at a gap they
// cannot look up, so the shape is checked here rather than seen on the page.
const unmetProblems = (page, rule) => {
  const said = (s) => `${page} → rule "${rule.id}" → unmet\n     ${s}`;
  const u = rule.unmet;

  if (u === undefined) return [];
  if (typeof u !== 'object' || u === null || Array.isArray(u)) {
    return [said(`\`unmet\` must be an object like { issue: 128, note: '…' } — got ${JSON.stringify(u)}`)];
  }

  const problems = [];
  if (!Number.isInteger(u.issue) || u.issue < 1) {
    problems.push(said(`\`issue\` must be a positive integer — got ${JSON.stringify(u.issue)}`));
  }
  if (typeof u.note !== 'string' || u.note.trim() === '') {
    problems.push(said('`note` must be a non-empty string naming what the kit does not do yet'
      + ` — got ${JSON.stringify(u.note)}`));
  }
  return problems;
};

// A page rendered from its rule text alone, the way a reader reads it: the title
// and every rule field through mono(), so the same markup the prose becomes.
const renderRules = (title, rules, css = '') => {
  const ruleHtml = (rule) => `<section class="gc-rule">`
    + `<h2 class="gc-imperative">${mono(rule.imperative)}</h2>`
    + (rule.instruction ? `<p class="gc-why">${mono(rule.instruction)}</p>` : '')
    + (rule.why ? `<p class="gc-why">${mono(rule.why)}</p>` : '')
    + (rule.doCaption ? `<div class="gc-cell__cap">${mono(rule.doCaption)}</div>` : '')
    + (rule.dontCaption ? `<div class="gc-cell__cap">${mono(rule.dontCaption)}</div>` : '')
    + (rule.unmet ? `<p class="gc-unmet"><span class="gc-except__label">Gap #${rule.unmet.issue}</span>${mono(rule.unmet.note)}</p>` : '')
    + (rule.except ? `<p class="gc-except"><span class="gc-except__label">Except</span>${mono(rule.except)}</p>` : '')
    + `</section>`;
  return `<style>${css}</style><div class="gl gc"><h1>${mono(title)}</h1>${rules.map(ruleHtml).join('')}</div>`;
};

// The page guideline keeps its rule-to-code mapping beside its gate. Check what a
// reader sees as well as the data, so moving a citation into prose still fails.
const codeFreeProblems = (mod, html = renderRules(mod.TITLE, mod.RULES, mod.SPEC_CSS)) => {
  const problems = [];
  if (mod.RULES.some((rule) => rule.kit !== undefined)) problems.push('a rule declares `kit`');
  const doc = JSDOM.fragment(html);
  if (doc.querySelector('.gc-refs, code')) problems.push('the page renders a citation or code');
  doc.querySelectorAll('style').forEach((el) => el.remove());
  if (/(?:[\w.-]+\/)+[\w.-]+|(?<!\w)\.[A-Za-z][\w-]*|--[a-z][\w-]*|\b[a-z][\w]*\(\)|\bui-[\w-]+|\b\w+(?:-\w+)+[\s`'"]+gate\b/.test(doc.textContent)) {
    problems.push('the page text contains a path, selector, token, function call or gate name');
  }
  return problems;
};

const codeFree = [];

for (const page of pages) {
  const mod = await import(path.join(here, page));
  if (!Array.isArray(mod.RULES)) continue;
  if (mod.REFERENCE_POLICY === 'code-free') codeFree.push(page);

  test(`guideline references resolve: stories/guidelines/${page}`, () => {
    assert.ok(mod.REFERENCE_POLICY === undefined || mod.REFERENCE_POLICY === 'code-free',
      `${page}: unknown reference policy`);
    if (mod.REFERENCE_POLICY === 'code-free') {
      assert.deepEqual(codeFreeProblems(mod), [], `${page}: this page renders no code references; its mapping lives beside its gate`);
      return;
    }
    assert.ok(mod.RULES.some((rule) => references[page]?.[rule.id]?.length), `${page}: no kit citations to resolve`);
    const problems = [];

    for (const rule of mod.RULES) {
      for (const entry of references[page]?.[rule.id] || []) {
        const file = entry && typeof entry === 'object' ? entry.file : undefined;
        if (typeof file !== 'string' || file.trim() === '') {
          problems.push(fail(page, rule.id, JSON.stringify(entry), 'a reference needs a `file`'));
          continue;
        }
        const pathProblem = filePathProblem(root, file);
        if (pathProblem) {
          problems.push(fail(page, rule.id, file, pathProblem));
          continue;
        }
        const abs = path.join(root, file);
        if (!existsSync(abs)) {
          problems.push(fail(page, rule.id, file, `no such file: ${file}`));
          continue;
        }
        for (const said of resolveEntry(readFileSync(abs, 'utf8'), entry)) {
          problems.push(fail(page, rule.id, file, said));
        }
      }
    }

    assert.deepStrictEqual(
      problems,
      [],
      `guideline references no longer match the code they cite:\n  ${problems.join('\n  ')}`,
    );
  });

  test(`guideline rules are well formed: stories/guidelines/${page}`, () => {
    const problems = mod.RULES.flatMap((rule) => [
      ...shapeProblems(page, rule),
      ...unmetProblems(page, rule),
    ]);
    assert.deepStrictEqual(
      problems,
      [],
      `a rule declares an \`unmet\` the page cannot render:\n  ${problems.join('\n  ')}`,
    );
  });
}

test('only The page declares code-free references', () => {
  assert.deepEqual(codeFree, ['_the-page.js']);
});

test('The page story renders no code references', () => {
  assert.deepEqual(codeFreeProblems(thePage), []);
});

test('a code-free page rejects citations moved into visible text', () => {
  const mod = { TITLE: 'Example', RULES: [{ id: 'r', imperative: 'Keep it clear.', why: 'Help readers.' }] };
  assert.deepEqual(codeFreeProblems(mod), []);
  for (const extra of [
    { kit: [{ ref: ['fixture/card.css', 7].join(':') }] },
    { imperative: 'Copy fixture/shell.js:182.' },
    { why: 'Use .ui-card.' },
    { why: 'Read refs.test.js.' },
    { why: 'Use appShell().' },
    { why: 'Use sidebarNav().' },
    { why: 'Use breadcrumbs().' },
    { imperative: 'Use card().' },
    { why: 'Use ui-app__sub.' },
    { why: 'Read the the-page gate.' },
    { doCaption: 'Use appShell().', dontCaption: 'Avoid extra content.' },
    { why: 'Read docs/foundations.md.' },
    { doCaption: 'Use --space-2.', dontCaption: 'Avoid custom spacing.' },
  ]) {
    assert.ok(codeFreeProblems({ ...mod, RULES: [{ ...mod.RULES[0], ...extra }] }).length,
      `accepted code references: ${JSON.stringify(extra)}`);
  }
});

// The checker above only ever sees rules that are already well formed, so the
// shape rules for `unmet` are exercised here against ones that are not.
test('a malformed `unmet` fails with a line a reader can act on', () => {
  const problems = (unmet) => unmetProblems('Page.js', { id: 'r', unmet });
  const only = (unmet) => {
    const found = problems(unmet);
    assert.equal(found.length, 1, `expected one problem, got ${found.length}: ${found.join(' | ')}`);
    return found[0];
  };

  assert.deepStrictEqual(unmetProblems('Page.js', { id: 'r' }), [], 'no `unmet` is not a problem');
  assert.deepStrictEqual(
    problems({ issue: 128, note: 'the kit has no such control yet' }), [],
    'a well-formed `unmet` is not a problem',
  );

  for (const bad of ['#128', 128, null, ['x'], true]) {
    assert.match(only(bad), /`unmet` must be an object/, `${JSON.stringify(bad)} should not be accepted`);
  }
  for (const issue of [0, -1, 1.5, '128', undefined]) {
    assert.match(only({ issue, note: 'n' }), /`issue` must be a positive integer/);
  }
  for (const note of ['', '   ', 42, undefined]) {
    assert.match(only({ issue: 128, note }), /`note` must be a non-empty string/);
  }

  assert.match(only({ issue: 128, note: '' }), /^Page\.js → rule "r" → unmet\n {5}/);
});

test('a rule missing what the page renders fails with a line a reader can act on', () => {
  const of = (rule) => shapeProblems('Page.js', { id: 'r', ...rule });

  assert.deepStrictEqual(of({ imperative: 'Do the thing' }), [],
    'an imperative is a whole rule');
  assert.deepStrictEqual(of({ imperative: 'Do the thing', except: 'here' }), [],
    'a boundary is allowed, not required');

  assert.match(of({ why: 'because' })[0], /`imperative` is the rule/);
  assert.match(of({ imperative: 'i', except: '  ' })[0],
    /`except` is present but empty — leave it out instead/);

  assert.match(of({ why: 'because' })[0], /^Page\.js → rule "r" → /);
});

// The resolver is pure and takes the cited file's text, so a line that moves up
// or down stays found while text that is removed still fails.
test('a reference still resolves after blank lines are inserted above it', () => {
  const entry = { file: 'fixture/button.css', pattern: '.ui-btn--sm' };
  assert.deepStrictEqual(resolveEntry('.ui-btn--sm { --btn-pad-y: 6px; }', entry), []);
  assert.deepStrictEqual(
    resolveEntry('\n\n.ui-btn--sm { --btn-pad-y: 6px; }', entry), [],
    'blank lines above the cited line do not move the reference',
  );
});

test('removing the cited text fails', () => {
  const entry = { file: 'fixture/button.css', pattern: '.ui-btn--sm' };
  assert.deepStrictEqual(resolveEntry('.ui-btn--sm { color: red; }', entry), []);
  const [gone] = resolveEntry('.ui-btn--lg { color: red; }', entry);
  assert.match(gone, /that text is nowhere in fixture\/button\.css/);
});

test('a duplicated pattern without an anchor fails', () => {
  const text = ['.a {', '  width: auto;', '}', '.b {', '  width: auto;', '}'].join('\n');
  const [dup] = resolveEntry(text, { file: 'fixture/a.css', pattern: 'width: auto;' });
  assert.match(dup, /"width: auto;" is on 2 lines of fixture\/a\.css; add an `after` anchor/);
});

test('a pattern outside the anchor block fails', () => {
  const text = ['.a {', '  color: red;', '}', '.b {', '  width: auto;', '}'].join('\n');
  const entry = { file: 'fixture/a.css', pattern: 'width: auto;', after: '.a {' };
  const [out] = resolveEntry(text, entry);
  assert.match(out, /outside the block that "\.a \{" opens in fixture\/a\.css/);
});

// A brace inside a comment or a string is not a block boundary, so it neither
// extends the block past its real end nor ends it early.
test('an opening brace in a comment does not extend the anchor block', () => {
  const text = [
    ':where(.ui-card--fit) .ui-table {',
    '  /* { */',
    '  max-width: 100%;',
    '}',
    '.ui-table td { width: auto; }',
  ].join('\n');
  const entry = { file: 'src/styles/table.css', pattern: 'width: auto;', after: ':where(.ui-card--fit) .ui-table {' };
  const [out] = resolveEntry(text, entry);
  assert.match(out, /outside the block/);
});

test('a closing brace in a comment does not end the anchor block early', () => {
  const text = [
    ':where(.ui-card--fit) .ui-table {',
    '  /* } */',
    '  width: auto;',
    '}',
  ].join('\n');
  const entry = { file: 'src/styles/table.css', pattern: 'width: auto;', after: ':where(.ui-card--fit) .ui-table {' };
  assert.deepStrictEqual(resolveEntry(text, entry), []);
});

test('a brace inside a string does not move the block end in a TSX file', () => {
  const text = [
    'export function Anchor() {',
    '  const text = "}";',
    '  const value = 1;',
    '}',
  ].join('\n');
  const entry = { file: 'fixture/anchor.tsx', pattern: 'const value = 1;', after: 'export function Anchor() {' };
  assert.deepStrictEqual(resolveEntry(text, entry), []);
});

test('an anchor on two lines fails', () => {
  const text = ['.a {', '  width: auto;', '}', '.a {', '  color: red;', '}'].join('\n');
  const entry = { file: 'fixture/a.css', pattern: 'width: auto;', after: '.a {' };
  const [dup] = resolveEntry(text, entry);
  assert.match(dup, /the anchor "\.a \{" is on 2 lines of fixture\/a\.css/);
});

test('a missing anchor fails', () => {
  const text = ['.a {', '  width: auto;', '}'].join('\n');
  const entry = { file: 'fixture/a.css', pattern: 'width: auto;', after: '.b {' };
  const [gone] = resolveEntry(text, entry);
  assert.match(gone, /the anchor "\.b \{" is nowhere in fixture\/a\.css/);
});

test('a pattern only above its anchor fails', () => {
  const text = ['  width: auto;', '.a {', '  color: red;', '}'].join('\n');
  const entry = { file: 'fixture/a.css', pattern: 'width: auto;', after: '.a {' };
  const [above] = resolveEntry(text, entry);
  assert.match(above, /nothing at or after "\.a \{" in fixture\/a\.css contains "width: auto;"/);
});

test('a leftover `ref` key fails', () => {
  const [old] = resolveEntry('x', { ref: 'fixture/a.css:1', pattern: 'x' });
  assert.match(old, /no longer carries `ref`/);
});

// A `file` that is absolute or escapes the repository is rejected before the
// cited file is read, so a reference cannot reach outside the repo.
test('a reference file must stay inside the repository', () => {
  assert.equal(filePathProblem(root, 'fixture/button.css'), undefined, 'a relative path stays inside');
  assert.match(filePathProblem(root, '../outside.css'), /resolves outside the repository/);
  assert.match(filePathProblem(root, '/outside.css'), /absolute/);
});

// A page whose references all resolve is only meaningful if there were some.
test('the guidelines pages cite at least one line of kit code', async () => {
  let refs = 0;
  for (const page of pages) {
    const mod = await import(path.join(here, page));
    for (const rule of mod.RULES || []) refs += (references[page]?.[rule.id] || []).length;
  }
  assert.ok(refs > 0, 'no guideline page cites any kit code — the resolver is checking nothing');
});

// The shipping documents and rendered prose must stay together as the catalogue grows.
import { parseGuideline, withSpecimens } from './_markdown.js';
const markdownDir = path.join(root, 'guidelines');
const sourceReference = /(?:\b(?:src|stories|react|docs)\/|\b[\w-]+\.(?:css|[cm]?js|tsx?|md)(?::\d+)?\b)/;
const plain = (text) => JSDOM.fragment(mono(text)).textContent;

test('every guideline has packaged Markdown and renders its rule text from it', async () => {
  const docs = readdirSync(markdownDir).filter(file => file.endsWith('.md') && file !== 'INDEX.md').sort();
  const content = pages.filter(file => file.startsWith('_') && !['_layout.js', '_markdown.js', '_overview.js'].includes(file));
  assert.equal(content.length, 35, 'update the collection count when adding a page');
  assert.deepEqual(docs, [...content.map(file => `${file.slice(1, -3)}.md`), 'overview.md'].sort());
  assert.ok(JSON.parse(readFileSync(path.join(root, 'package.json'))).files.includes('guidelines'));
  let count = 0;
  for (const file of content) {
    const mod = await import(path.join(here, file));
    const document = readFileSync(path.join(markdownDir, `${file.slice(1, -3)}.md`), 'utf8');
    assert.doesNotMatch(document, sourceReference, file);
    const parsed = parseGuideline(document);
    assert.equal(mod.TITLE, parsed.title);
    assert.equal(mod.BLURB, parsed.blurb);
    const fragment = JSDOM.fragment(renderRules(mod.TITLE, mod.RULES));
    const rendered = [...fragment.querySelectorAll('.gc-rule')];
    assert.equal(rendered.length, parsed.rules.length);
    parsed.rules.forEach((rule, index) => {
      for (const key of ['instruction', 'doCaption', 'dontCaption']) {
        assert.ok(rule[key]?.trim(), `${file}: ${rule.id} needs ${key}`);
      }
      assert.notEqual(rule.doCaption, rule.dontCaption, `${file}: examples must differ`);

      for (const key of ['id', 'imperative', 'instruction', 'why', 'except', 'doCaption', 'dontCaption', 'unmet']) {
        assert.deepEqual(mod.RULES[index][key], rule[key], `${file}: ${rule.id} ${key}`);
      }
      for (const key of ['imperative', 'instruction', 'why', 'except', 'doCaption', 'dontCaption']) {
        if (rule[key]) assert.ok(rendered[index].textContent.includes(plain(rule[key])), `${file}: missing ${rule.id} ${key}`);
      }
      count++;
    });
    assert.equal(fragment.querySelector('.gc-refs'), null);
  }
  // 150: Dense tables gained top-align (#806). Notifications added three rules (#798).
  // 152: Dense tables gained control-size (#822). Button labels gained one-shape (#823).
  // 151: Component choice lost one-category (#832).
  // 152: The page gained sidebar (#843).
  // 153: The page gained bar-end (#847). Labels and titles gained category-compact (#852).
  // 155: The page gained branded-background (#850).
  // 160: Session expired added five rules (#854).
  // 161: The page gained sign-in-note (#850).
  // 162: Dashboards and reports gained soft-lines-between-blocks (#850).
  // 163: Text length gained field-length (#850).
  // 164: Dashboards and reports gained bar-labels (#863).
  // 165: Colour and theming gained neutral-selection (#867).
  // 170: Three-column page added three rules and Wizard four (#871).
  // 172: Three-column page gained selected-parent and replace-children (#871).
  // 173: Three-column page gained column-header (#871).
  // 174: Drawers gained save-under-form (#887).
  // 177: Dropdown added group-labels (#886).
  // 178: Drawers gained status-after-title (#868).
  // 179: Dropdown added trigger-value (#899).
  // 180: Motion gained hover-at-once (#865).
  // 181: Motion gained every-change (#900).
  // 182: The page gained sidebar-column (#869).
  // 183: Dashboards and reports gained trend-in-head (#863).
  // 184: Dense tables added filter-chip-width (#915).
  // 188: Selection bar added three rules and Component choice selection-bar (#902).
  // 190: Toast added two rules (#907).
  // 193: Task list added task-board and task-head, and Notification email added task-mail (#866).
  // 192: Colour and theming lost both-themes, a contributor's step before a PR (#877).
  // 194: Dashboards and reports gained card-parts and chart-kind (#870).
  // 196: Pagination added load-more and infinite-list (#969).
  // 197: Button labels gained field-action (#979).
  // 198: Component choice gained choice-form (#979).
  // 201: Dropdown added panel-error, panel-head and unread-rows (#970).
  // 202: Dropdown added row-parts (#970).
  // 215: Cards added twelve rules and Spacing flat-gap (#987).
  // 214: the Success panel left the kit with Match confirmation scale (#1009).
  // 215: Destructive actions gained quiet-buttons (#1043).
  // 216: Labels and titles gained distinct-facts (#1044).
  // 226: Wizard gained row-step-name (#1234).
  // 229: Wizard gained step-description, step-line and actions-row (#1233).
  // 232: Microcopy added lean-words, label-names-action and dialog-body-acts (#1252).
  // 234: Drawers gained widest-for-a-table and one-scroll (#1272).
  // 237: Charts gained day-grid-no-legend (#1280).
  assert.equal(count, 237, 'update the rule count when adding or removing a rule');
});

test('Markdown changes reach the renderer, and mismatched specimen ids fail', () => {
  const source = '# Example\n\nA summary.\n\n## Keep <words> readable.\n\n<!-- rule: text -->\n\n**Why:** Use `--text`.\n';
  const render = source => renderRules('Example', withSpecimens(parseGuideline(source).rules, [{ id: 'text' }]));
  assert.ok(JSDOM.fragment(render(source)).textContent.includes('Keep <words> readable.'));
  assert.ok(JSDOM.fragment(render(source.replace('readable', 'clear'))).textContent.includes('Keep <words> clear.'));
  assert.throws(() => withSpecimens(parseGuideline(source).rules, [{ id: 'other' }]), /ids must match/);
  assert.throws(() => parseGuideline(source + '\n**Typo:** Missing field\n'), /Unsupported/);
  for (const bad of ['Read src/example.js:12.', 'See example.css.', 'Open ' + ['docs', 'example.md'].join('/') + '.']) assert.match(bad, sourceReference);
});

test('packaged guideline subpaths resolve and contain the shared document', () => {
  for (const file of readdirSync(markdownDir).filter(file => file.endsWith('.md'))) {
    const resolved = import.meta.resolve(`@apliteni/apliteni-ui/guidelines/${file}`);
    assert.equal(readFileSync(new URL(resolved), 'utf8'), readFileSync(path.join(markdownDir, file), 'utf8'));
  }
});

test('inline issue links render as links while code and HTML remain escaped', () => {
  const html = mono('[#329](https://github.com/apliteni/apliteni-ui/issues/329) <unsafe> `--text`');
  const doc = JSDOM.fragment(html);
  assert.equal(doc.querySelector('a').href, 'https://github.com/apliteni/apliteni-ui/issues/329');
  assert.equal(doc.querySelector('a').textContent, '#329');
  assert.equal(doc.querySelector('unsafe'), null);
  assert.equal(doc.querySelector('code').textContent, '--text');
  assert.equal(JSDOM.fragment(mono('[bad](javascript:alert(1))')).querySelector('a'), null);
  // A link closing a parenthesis keeps the bracket out of its address. #832
  const pair = JSDOM.fragment(mono('Owners ([#742](https://github.com/apliteni/apliteni-ui/issues/742), [#832](https://github.com/apliteni/apliteni-ui/issues/832)).'));
  assert.deepEqual([...pair.querySelectorAll('a')].map((a) => a.href), ['https://github.com/apliteni/apliteni-ui/issues/742', 'https://github.com/apliteni/apliteni-ui/issues/832']);
  assert.ok(pair.textContent.endsWith('#832).'));
});

// A long form was sent to a drawer here and to a page on the Drawers page. The two
// pages now say the same thing; this holds the sentence that says it.
test('interrupt guidance sends a short form to a modal or a drawer and a long one to a page', async () => {
  const { RULES } = await import('./_component-choice.js');
  const matches = RULES.filter((rule) => rule.id === 'interrupt');
  assert.equal(matches.length, 1);
  assert.equal(
    matches[0].except,
    'Use a content-sized modal or a drawer for a short form, and a page for a long one. '
      + 'A modal may hold an explanation that the reader opens from a button that names it.',
  );
});

// accessibility-coverage.json names a test file for each gate and cites more in its text.
// #724 deleted 30 of them and the list went on naming them. A cited file must exist.
// Each gate's file is checked by itself, whatever its folder, and a text citation in any folder.
// Limits: checks that each path exists, not that the file still does what the entry says.
const missingCited = (coverage) => {
  const { GATES } = JSON.parse(coverage);
  const cited = [...new Set([
    ...GATES.map((gate) => gate.file),
    ...(coverage.match(/(?:[\w-]+\/)+[\w.-]+\.test\.(?:js|tsx?)\b/g) || []),
  ])];
  return { gates: GATES.length, cited: cited.length, missing: cited.filter((file) => !existsSync(path.join(root, file))) };
};

test('every test file the accessibility coverage list cites exists', () => {
  const { gates, cited, missing } = missingCited(readFileSync(path.join(here, 'accessibility-coverage.json'), 'utf8'));
  assert.ok(gates > 50 && cited >= gates, `read ${gates} gates and ${cited} cited files`);
  assert.deepEqual(missing, [], 'the coverage list cites a test file that is gone');
  // A gate file and a text citation outside the usual folders must still be found missing.
  const fixture = JSON.stringify({ GATES: [{ file: 'site/missing.test.js', does: 'See docs/gone.test.ts.' }] });
  assert.deepEqual(missingCited(fixture).missing, ['site/missing.test.js', 'docs/gone.test.ts']);
});
