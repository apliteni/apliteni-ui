/* Every muted/dim colour path needs a local, closed-class exception note.
 * This is a declaration gate, not an automatic judgement about what words mean.
 * It checks every colour sink, including containers whose ink a child inherits.
 *
 * Limits: annotations need semantic review; an arbitrary caller can put words
 * in an icon slot. Inline JS/JSX/HTML styles, other literal colours, opacity/filter, consumer
 * overrides and story examples are outside this CSS gate. Alias tracing is
 * conservative across scopes/themes: any possible muted path requires a note.
 *
 * why: docs/foundations.md#text-ink
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const files = ['src', 'react/src'].flatMap(dir => readdirSync(new URL(dir, root), { recursive: true })
  .filter(file => file.endsWith('.css')).map(file => `${dir}/${file}`));
const sheets = files.map(file => ({ file, css: readFileSync(new URL(file, root), 'utf8') }));
const classes = new Set(['glyph', 'state', 'placeholder', 'chrome']);
const blank = text => text.replace(/\/\*[\s\S]*?\*\//g, c => c.replace(/[^\n]/g, ' '));
const refs = value => [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map(m => m[1]);

const normalize = value => value.trim().toLowerCase().replace(/\s+/g, ' ');
// Conservatively review every mix and explicit alpha syntax, including opaque ones.
const fades = value => /\btransparent\b|color-mix\(|(?:rgba|hsla)\(|(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color)\([^;]*\/|#[0-9a-f]{8}\b|#[0-9a-f]{4}\b/i.test(value);

function inspect(sources) {
  const declarations = [];
  for (const { file, css } of sources) {
    const clean = blank(css);
    for (const rule of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const bodyStart = rule.index + rule[1].length + 1;
      for (const d of rule[2].matchAll(/(?:^|;)\s*([\w-]+)\s*:\s*([^;}]*)/g)) {
        const start = bodyStart + d.index;
        const raw = css.slice(start, start + d[0].length);
        const note = /\/\*\s*muted-ink:\s*(\w+)\s*—\s*([^*]+?)\s*\*\//.exec(raw);
        declarations.push({ clipped: /(?:-webkit-)?background-clip\s*:\s*text/.test(rule[2]), file, selector: rule[1].trim(), property: d[1], value: d[2], note, noteStart: note ? start + note.index : null,
          line: clean.slice(0, start).split('\n').length });
      }
    }
  }
  const tokenValues = new Set(declarations.filter(d => d.file === 'src/tokens/tokens.css'
    && ['--muted', '--dim'].includes(d.property)).map(d => normalize(d.value)));
  const tainted = new Set(['--muted', '--dim', ...declarations.filter(d =>
    d.property.startsWith('--disabled-ink')).map(d => d.property)]);
  const quiet = value => tokenValues.has(normalize(value)) || fades(value)
    || refs(value).some(r => tainted.has(r) || r.startsWith('--disabled-ink'));
  let changed;
  do {
    changed = false;
    for (const d of declarations) {
      if (d.property.startsWith('--') && !tainted.has(d.property) && quiet(d.value)) {
        tainted.add(d.property); changed = true;
      }
    }
  } while (changed);
  const subjects = declarations.filter(d => ['color', '-webkit-text-fill-color'].includes(d.property)
    && !(d.property === '-webkit-text-fill-color' && normalize(d.value) === 'transparent' && d.clipped)
    && quiet(d.value));
  const problems = subjects.filter(d => !d.note || !classes.has(d.note[1]) || !d.note[2].trim())
    .map(d => `${d.file}:${d.line} ${d.selector}: ${d.value} needs a muted-ink ${[...classes].join('/')} note with a reason`);
  return { subjects, problems };
}

const result = inspect(sheets);
test('every shipped muted/dim colour path states its exception', () => {
  assert.deepEqual(result.problems, []);
  // A shrinking subject set must be reviewed, including removal of an exception.
  assert(result.subjects.length > 0);
  assert(result.subjects.some(d => d.file.startsWith('react/src/')), 'React styles were not checked');
  assert(result.subjects.some(d => /--disabled-ink/.test(d.value)), 'token aliases were not followed');
});

test('new selectors, inherited containers, overrides and alias chains cannot hide quiet ink', () => {
  for (const css of [
    '.new { color: var(--muted); }',
    '.new { color: var(--disabled-ink-bare); }',
    '.new { color: color-mix(in srgb, var(--text) 70%, transparent); }',
    '.new { -webkit-text-fill-color: rgb(0 0 0 / .5); }',
    ':root { --faded: #1234; } .new { color: var(--faded); }',
    '.new { color: rgba(0,0,0,.5); }',
    '.new { color: #12345680; }',
    '.new { -webkit-text-fill-color: transparent; }',
    '.parent { color: var(--dim); } .parent span { font-size: 11px; }',
    '.new { color: var(--text); color: var(--muted); }',
    ':root { --a: var(--b); --b: var(--muted); } .new { color: var(--a); }',
    ':root { --a: var(--b); --b: var(--a, var(--dim)); } .new { color: var(--a); }',
    '.new { color: var(--host, var(--muted)); }',
    '@media (max-width: 500px) { .new { color: var(--dim); } }',
    '.new { /* muted-ink: decorative — not a closed class */ color: var(--dim); }',
    '.new { /* muted-ink: glyph — */ color: var(--muted); }',
    '.new { /* muted-ink: glyph — icon */ background: var(--muted); color: var(--muted); }',
  ]) assert(inspect([{ file: 'new.css', css }]).problems.length > 0, css);
});

test('each documented class works locally, and unrelated paint needs no exception', () => {
  for (const kind of classes) assert.deepEqual(inspect([{ file: 'new.css', css:
    `.new { /* muted-ink: ${kind} — a reviewed reason; with punctuation {} */ color: var(--dim); }`,
  }]).problems, []);
  assert.deepEqual(inspect([{ file: 'new.css', css:
    '.new { background: var(--muted); border: 1px solid var(--dim); color: var(--text); }',
  }]).subjects, []);
});

// One test per sheet, so no one test re-reads the whole kit once for every note.
for (const file of new Set(result.subjects.map(subject => subject.file))) {
  test(`removing any real exception note is detected in ${file}`, () => {
    for (const subject of result.subjects.filter(subject => subject.file === file)) {
      const modified = sheets.map(s => s.file === subject.file
        ? { ...s, css: s.css.slice(0, subject.noteStart) + s.css.slice(subject.noteStart + subject.note[0].length) } : s);
      assert(inspect(modified).problems.length > 0, `${subject.file}: ${subject.selector}`);
    }
  });
}

test('the chrome class stays on a drawing\'s own furniture', () => {
  // The fourth class was agreed for one shape: the scale and the key a chart
  // prints beside its marks, where every value it names is also given in full
  // in the readout and in the values table. The other uses are a supporting
  // card's title (#458) and a code block's bar title, which names the block
  // rather than its content (#850). A class with no bound is a second
  // default, so the declarations taking it are listed rather than counted.
  // The caption is the rows look's periods and steps and the ring's caption, and
  // the shares' percent is the donut's key: both are in the values table (#742).
  // A dropdown's group label names the rows under it, and its group keeps the
  // name as its accessible name (#886). A sidebar's section caption and a command
  // palette's group heading take the same look, and their lists keep the name (#886).
  // A wizard step's muted line under its name says what the step is for, and the
  // name itself is the step's accessible name (#1233).
  assert.deepEqual(result.subjects.filter(d => d.note?.[1] === 'chrome')
    .map(d => `${d.file} ${d.selector}`).sort(), [
    'react/src/Wizard.css .ui-wizard__sub',
    'src/styles/card.css .ui-card__title--muted',
    'src/styles/chart.css .ui-chart__axis',
    'src/styles/chart.css .ui-chart__caption',
    'src/styles/chart.css .ui-chart__legend',
    'src/styles/chart.css .ui-chart__period',
    'src/styles/chart.css .ui-chart__shares-pct',
    'src/styles/code.css .ui-snippet__bar > span',
    'src/styles/command-palette.css .ui-cmdk__group-head',
    'src/styles/dropdown.css .ui-dropdown__group',
    'src/styles/nav.css .ui-nav__cap',
  ]);
});

test('literal token equivalents seed aliases across both themes', () => {
  const tokens = { file: 'src/tokens/tokens.css', css: ':root { --muted: #a29db6; --dim: #c6c2d6; --same: #a29db6; --disabled-ink-bare: #a39eb7; }' };
  for (const value of ['var(--same)', '#A29DB6', 'var(--disabled-ink-bare)']) {
    assert(inspect([tokens, { file: 'new.css', css: `.new { color: ${value}; }` }]).problems.length);
  }
});

test('transparent fill for background-clipped text is outside the declaration gate', () => {
  assert.deepEqual(inspect([{ file: 'new.css', css:
    '.gradient { background-clip: text; -webkit-text-fill-color: transparent; }',
  }]).problems, []);
});
