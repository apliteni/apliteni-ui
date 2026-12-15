/* Rule: a control goes wordless only for an action on the closed list.
 *
 * `iconOnlyAllowed` in src/assets/icons.js names the actions that may drop their visible
 * text. This walks every control that goes wordless and checks the glyph it hands over
 * against that list. Two spellings are read, because the kit writes both: a call to
 * button({ iconOnly }) and a hand-written <button> that carries an aria-label and nothing
 * but a glyph. The shell controls allowed by #460 use neither — they compute their glyph
 * rather than naming one — so this walk still never sees them.
 *
 * The accessibility gate next door proves an icon-only button always has a NAME. It
 * cannot prove the button should have been wordless — a `gear` with a perfect aria-label
 * is still a reader meeting an unlabelled cog one at a time. That is this gate.
 *
 * Discover subjects from source and check the coverage count.
 * Weaken the rule and confirm that its test fails.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { iconOnlyAllowed, iconOnlyNames, iconOnlyPanelHead, iconOnlyPanelRow, iconNames } from '../../src/assets/icons.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');

const TREES = ['src', 'stories', 'site', 'react/src'];
const CODE = /\.(js|mjs|jsx|tsx)$/;
const SKIP = new Set(['node_modules', 'dist', 'public', 'storybook-static', '.git']);

const walk = (dir) => readdirSync(dir).flatMap((entry) => {
  if (SKIP.has(entry)) return [];
  const full = path.join(dir, entry);
  if (statSync(full).isDirectory()) return walk(full);
  return CODE.test(entry) ? [full] : [];
});

const sources = TREES
  .map((t) => path.join(root, t))
  .filter((d) => existsSync(d))
  .flatMap(walk)
  .sort();

// A call site is the word `iconOnly` plus the glyph named NEAREST to it. Both
// spellings the kit uses are read: the object form `icon: 'x'` that button()
// takes, and the JSX attribute `icon="x"` that <Button> takes.
//
// Nearest, not first: three icon-only buttons in a row sit inside one window,
// and taking the first match reported all three as the first one's glyph.
const WINDOW = 220;
const GLYPH = /\bicon\s*[:=]\s*['"]([A-Za-z][A-Za-z0-9]*)['"]/g;

// A test names a glyph to assert what the function does with it, not to decide
// what a reader should meet — src/components/button.test.js hands `trash` to an
// icon-only button precisely to prove a blank label still gets a name. That is
// the function under test, not a control the kit ships. Excluded as a category
// rather than by filename, and counted below so the exclusion stays visible.
const isTest = (f) => /\.test\.(js|mjs|jsx|tsx)$/.test(f);

// A guideline page draws the violation on purpose — that is what a don't
// specimen IS, and a gate that reads it makes the rule unillustratable. The
// convention those pages already use is the marker: the export that renders the
// wrong half is named `<rule>Dont`, and a React page's specimen list names it
// `dont: () =>`. Recognised as a naming convention, not as a list of files, and
// counted below so it cannot quietly swallow a real one.
const DONT = /\b(?:export\s+)?const\s+\w*Dont\s*=|\bdont:\s*\(\)\s*=>/g;
const dontSpans = (text) => [...text.matchAll(DONT)].map((m) => [m.index, m.index + 400]);
const insideDont = (spans, at) => spans.some(([a, b]) => at >= a && at <= b);

/* -- the name the control answers to ----------------------------------------
 * Membership alone is half a gate. #566's review rewrote the Button labels page's
 * wordless overflow button as Duplicate carrying `copy` and every test stayed
 * green, although the list allows `copy` for copying to the clipboard. So each
 * call site also hands over its accessible name, and `iconOnlyNames` says which
 * word that name may open with.
 *
 * A name is read from `label` or `aria-label`, whichever sits nearest — the same
 * nearest-wins rule the glyph uses, for the same reason. A name given as an
 * expression (`aria-label={copyLabel}`) is resolved through the default of the
 * identifier it names. A kit word (`aria-label={words.copyCode}`) is resolved through
 * its English text in react/src/KitWords.tsx, which is how both Snippet copy buttons
 * are read. A kit word that takes the label (`words.about(label)`) is read by the English
 * words before its first `${`. A quoted key (`'aria-label':`) is read too. A choice of two kit
 * words (`aria-label={saved ? words.bookmarked : words.addBookmark}`) is read as both names, and
 * each must pass. A name left unread is a problem, not a skip.
 */
const NAME = /\b(?:aria-)?label['"]?\s*[:=]\s*('[^']*'|"[^"]*"|\{[^}]*\}|`[^`]*`)/g;
const IDENT = /[A-Za-z_$][\w$]*/g;
const KIT_WORDS = readFileSync(path.join(root, 'react/src/KitWords.tsx'), 'utf8');
const kitWord = (raw, words) => {
  const key = /^\{\s*words\.(\w+)\s*\}$/.exec(raw)?.[1];
  if (key) return new RegExp(`^\\s*${key}: '([^']+)'`, 'm').exec(words)?.[1];
  const call = /^\{\s*words\.(\w+)\(/.exec(raw)?.[1];
  return call && new RegExp(`^\\s*${call}: \\([^)]*\\) => \`([A-Za-z][^\`$]*)\\$\\{`, 'm').exec(words)?.[1]?.trim();
};

/** The name a value spells, resolving an expression through its default. */
const readName = (raw, text, words = KIT_WORDS) => {
  if (raw === undefined) return {};
  const english = kitWord(raw, words);
  if (english) return { name: english, nameFrom: 'kit words' };
  const pair = /^\{\s*[^?{}]+\?\s*words\.(\w+)\s*:\s*words\.(\w+)\s*\}$/.exec(raw);
  const names = pair && [pair[1], pair[2]].map((key) => kitWord(`{words.${key}}`, words));
  if (names?.every(Boolean)) return { name: names[0], names, nameFrom: 'kit words' };
  if (/^['"][^'"]*['"]$/.test(raw) && !raw.includes('${')) {
    return { name: raw.slice(1, -1), nameFrom: 'literal' };
  }
  // A template that opens with words, such as `Apply ${label}`: those words open the name (#888).
  const opening = /^\{?`([^`$]*)\$\{/.exec(raw)?.[1];
  if (/[A-Za-z]{2,}/.test(opening ?? '')) return { name: opening.trim(), nameFrom: 'template' };
  for (const id of [...raw.matchAll(IDENT)].map((m) => m[0]).reverse()) {
    const found = new RegExp(`\\b${id}\\s*=\\s*['"]([^'"]+)['"]`).exec(text);
    if (found) return { name: found[1], nameFrom: 'default' };
  }
  return {};
};

/* The call the hit sits in, not a window around it. A window took the label of
 * the NEXT button in a row of three — closer, by a comma and a call name, than
 * the one belonging to this control. Walk back to the unmatched opener, then
 * forward to its close: `button({ … })`, `<Button … />`, either way. */
const callAt = (text, at) => {
  let depth = 0;
  let start = at;
  while (start > 0) {
    const ch = text[start - 1];
    if (ch === ')' || ch === '}' || ch === '>') depth += 1;
    else if (ch === '(' || ch === '{' || ch === '<') { if (depth === 0) break; depth -= 1; }
    start -= 1;
  }
  depth = 0;
  let end = at;
  while (end < text.length) {
    const ch = text[end];
    if (ch === '(' || ch === '{' || ch === '<') depth += 1;
    else if (ch === ')' || ch === '}' || ch === '>') { if (depth === 0) break; depth -= 1; }
    end += 1;
  }
  return { body: text.slice(start, end), from: start };
};

/** The `label`/`aria-label` nearest `at` within the call it belongs to. React's
 *  Button also takes its name from plain text children, which it mirrors into
 *  aria-label (react/src/primitives/Button.tsx), so `<Button iconOnly>Name</Button>`
 *  is read as that spelling of `label` when the tag names no label of its own. */
const nameNear = (text, at) => {
  const { body, from } = callAt(text, at);
  const near = [...body.matchAll(NAME)]
    .map((m) => ({ raw: m[1], distance: Math.abs(from + m.index - at) }))
    .sort((a, b) => a.distance - b.distance)[0]?.raw;
  if (near !== undefined || text[from - 1] !== '<' || !/^Button\b/.test(body)) return near;
  const children = /^>([^<{}]*)<\/Button>/.exec(text.slice(from + body.length));
  return children && children[1].trim() ? `'${children[1].trim()}'` : undefined;
};

const callSites = [];
let excluded = 0;
for (const file of sources) {
  const text = readFileSync(file, 'utf8');
  // The declaration and the docs of the flag are not call sites of it.
  if (file.endsWith(path.join('src', 'assets', 'icons.js'))) continue;
  for (const hit of text.matchAll(/\biconOnly\b/g)) {
    const from = Math.max(0, hit.index - WINDOW);
    const around = text.slice(from, hit.index + WINDOW);
    // A type declaration or a prop being destructured names no glyph — skip it
    // rather than guess, and let the count below notice if that swallows a real one.
    const named = [...around.matchAll(GLYPH)]
      .map((m) => ({ glyph: m[1], distance: Math.abs(from + m.index - hit.index) }))
      .sort((a, b) => a.distance - b.distance);
    if (!named.length) continue;
    if (isTest(file) || insideDont(dontSpans(text), hit.index)) { excluded += 1; continue; }
    const line = text.slice(0, hit.index).split('\n').length;
    callSites.push({
      file: path.relative(root, file), line, glyph: named[0].glyph, how: 'iconOnly',
      ...readName(nameNear(text, hit.index), text),
    });
  }
}

/* -- the second spelling ---------------------------------------------------
 * A hand-written control: a <button> whose attributes carry an aria-label and
 * whose contents are a glyph and no words. snippet() and React Snippet are
 * written this way — neither says `iconOnly`, so the walk above cannot see
 * either, and #474 added two wordless controls the gate was not reviewing.
 *
 * A literal counts as a glyph only if `iconNames` actually has it. Without that
 * check the walk reads `status === 'idle' ? 'copy' : 'check'` and reports the
 * glyph as `idle`.
 *
 * The RESTING glyph is the first one named: a control that swaps its glyph to
 * confirm is still the action it rests as, and `check` on a copy button is
 * feedback rather than a second action to put on the list. A control that named
 * its states in the other order would be reported by its confirmation and fail
 * here — loudly, which is the safe direction for a gate to be wrong in.
 */
const CONTROL = /<button\b([^>]*)>([\s\S]*?)<\/button>/g;
const GLYPH_LITERAL = /['"]([A-Za-z][A-Za-z0-9]*)['"]/g;
const ICON_CALL = /\bicon\s*\(\s*['"][A-Za-z][A-Za-z0-9]*['"]|<Icon\b[^>]*?\bname\s*=\s*(?:\{[^}]*\}|['"][^'"]*['"])/g;
const WORD = /[A-Za-z]{2,}/;
const GLYPHS = new Set(iconNames);

/** Glyph names, in source order, from the places a control names one. */
const glyphsIn = (inner) => [...inner.matchAll(ICON_CALL)]
  .flatMap((m) => [...m[0].matchAll(GLYPH_LITERAL)].map((g) => g[1]))
  .filter((name) => GLYPHS.has(name));

/** Whatever a reader would see as words once interpolations and tags are gone. */
const visibleWords = (inner) => inner
  .replace(/\$\{[\s\S]*?\}/g, '')
  .replace(/<[^>]*>/g, '')
  .replace(/\{[\s\S]*?\}/g, '')
  .trim();

let wordless = 0;
for (const file of sources) {
  const text = readFileSync(file, 'utf8');
  if (file.endsWith(path.join('src', 'assets', 'icons.js'))) continue;
  for (const control of text.matchAll(CONTROL)) {
    const [, attrs, inner] = control;
    if (!/aria-label/.test(attrs)) continue;
    if (WORD.test(visibleWords(inner))) continue;
    const glyphs = glyphsIn(inner);
    if (!glyphs.length) continue;
    const line = text.slice(0, control.index).split('\n').length;
    if (isTest(file) || insideDont(dontSpans(text), control.index)) { excluded += 1; continue; }
    if (callSites.some((c) => c.file === path.relative(root, file) && Math.abs(c.line - line) < 3)) continue;
    wordless += 1;
    callSites.push({
      file: path.relative(root, file), line, glyph: glyphs[0], how: 'wordless',
      ...readName(/\baria-label\s*=\s*("[^"]*"|'[^']*'|\{[^}]*\})/.exec(attrs)?.[1], text),
    });
  }
}

/* -- the third spelling ----------------------------------------------------
 * A field action, `<GlyphAction glyph=… name=… />`, draws a bare glyph and names itself
 * (#979). The walk reads every state the tag can draw: a literal, or a ternary of two
 * literals, as `!shown ? 'eye' : 'eyeOff'`. A ternary in `glyph` pairs with the same
 * ternary in `name`, branch by branch; a name with one literal names every state. Any other
 * expression is unreadable, and the gate fails on it rather than skip it.
 * A copy action shows the check for a moment after a copy, under the copy name, so that
 * check is judged by the copy action's names.
 * The tag must close itself, because an arrow function's `>` ends a tag that a regex reads.
 * The walk reads from every opening tag, so a tag with a closing tag, or one whose attributes
 * hold a `<`, is reported as unreadable, not skipped.
 */
const OPENING = /<GlyphAction\b/g;
const SELF_CLOSED = /<GlyphAction\b([^<]*?)\/>/y;
const AFTER = { check: 'copy' };
const literal = (raw) => /^\{?\s*(['"])([A-Za-z][A-Za-z0-9]*)\1\s*\}?$/.exec(raw)?.[2];
const ternary = (raw) => /^\{\s*([^?{}]+?)\s*\?\s*(['"])([A-Za-z][A-Za-z0-9]*)\2\s*:\s*(['"])([A-Za-z][A-Za-z0-9]*)\4\s*\}$/.exec(raw);

/** Every state of every field action in one source text, and the tags the walk could not read. */
export function fieldActionSites(text, file) {
  const sites = [];
  const unreadable = [];
  for (const opening of text.matchAll(OPENING)) {
    SELF_CLOSED.lastIndex = opening.index;
    const tag = SELF_CLOSED.exec(text);
    if (!tag) {
      unreadable.push(`${file}:${text.slice(0, opening.index).split('\n').length} — a field action that does not close itself`);
      continue;
    }
    const attr = (key) => new RegExp(`\\b${key}=(\\{[^}]*\\}|"[^"]*"|'[^']*')`).exec(tag[1])?.[1] ?? '';
    const line = text.slice(0, tag.index).split('\n').length;
    const glyphRaw = attr('glyph');
    const nameRaw = attr('name');
    const one = literal(glyphRaw);
    const two = ternary(glyphRaw);
    const glyphs = one ? [one] : two ? [two[3], two[5]] : [];
    const names = [...nameRaw.matchAll(/['"]([A-Za-z][^'"]*)['"]/g)].map((m) => m[1]);
    const nameCondition = /\(\s*([^?(),]+?)\s*\?/.exec(nameRaw)?.[1];
    const paired = glyphs.length === 1 ? names.length <= 1
      : glyphs.length === 2 && (names.length === 1 || (names.length === 2 && nameCondition === two[1]));
    if (!glyphs.length || !paired) {
      unreadable.push(`${file}:${line} — glyph ${glyphRaw || 'missing'} with name ${nameRaw || 'missing'}`);
      continue;
    }
    glyphs.forEach((glyph, i) => {
      const name = names.length === 2 ? names[i] : names[0];
      sites.push({
        file, line, glyph, how: 'field action', judgedAs: i > 0 && AFTER[glyph] === glyphs[0] ? glyphs[0] : glyph,
        ...(name ? { name, nameFrom: 'literal' } : {}),
      });
    });
  }
  return { sites, unreadable };
}

let fieldActions = 0;
const unreadableActions = [];
for (const file of sources) {
  const text = readFileSync(file, 'utf8');
  if (!/<GlyphAction\b/.test(text)) continue;
  if (isTest(file)) { excluded += 1; continue; }
  const { sites, unreadable } = fieldActionSites(text, path.relative(root, file));
  const kept = sites.filter((c) => !insideDont(dontSpans(text), text.split('\n').slice(0, c.line - 1).join('\n').length));
  fieldActions += kept.length;
  callSites.push(...kept);
  unreadableActions.push(...unreadable);
}

test('the walk reaches the call sites it is meant to review', () => {
  assert.ok(sources.length > 50, `only ${sources.length} source files swept — the walk lost a tree`);
  assert.ok(callSites.length > 0, 'no icon-only call site found at all — the walk reads nothing');
  assert.ok(excluded > 0,
    'no test fixture was excluded, so the exclusion is either dead or the walk is missing the tests');
  assert.ok(wordless > 0,
    'no hand-written wordless control found, so the second spelling is dead and a control '
    + 'written the way snippet() writes one would go unreviewed');
  assert.ok(callSites.some((c) => c.nameFrom === 'kit words'),
    'no name was resolved through the English kit words, so both Snippet copy buttons and the '
    + 'close and menu buttons dropped out of the name read');
});

test('a kit word that names a glyph for another job turns the gate red', () => {
  const site = (words) => ({ file: 'react/src/Modal.tsx', line: 1, glyph: 'x', how: 'icon-only', ...readName('{words.close}', '', words) });
  assert.deepEqual(listProblems([site(KIT_WORDS)]), []);
  const settings = KIT_WORDS.replace("close: 'Close'", "close: 'Settings'");
  assert.notEqual(settings, KIT_WORDS, 'the close word moved, so this mutation tests nothing');
  assert.equal(listProblems([site(settings)]).length, 1, 'a close button named Settings passed');
});

test('a kit word that takes the label is read by its opening words, and a wrong one is refused', () => {
  const site = (words) => ({ file: 'react/src/KeyValueList.tsx', line: 1, glyph: 'info', how: 'icon-only', ...readName('{words.about(row.label)}', '', words) });
  assert.equal(site(KIT_WORDS).name, 'About');
  assert.deepEqual(listProblems([site(KIT_WORDS)]), []);
  const edit = KIT_WORDS.replace('about: (label) => `About ', 'about: (label) => `Edit ');
  assert.notEqual(edit, KIT_WORDS, 'the about word moved, so this mutation tests nothing');
  assert.equal(listProblems([site(edit)]).length, 1, 'an info button named Edit passed');
});

test('a choice of two kit words is read as both names, and a wrong one on either side is refused', () => {
  const raw = '{saved ? words.bookmarked : words.addBookmark}';
  const site = (words) => ({ file: 'react/src/AppShell.bookmark.tsx', line: 1, glyph: 'bookmark', how: 'iconOnly', ...readName(raw, '', words) });
  assert.deepEqual(site(KIT_WORDS).names, ['Bookmarked. Remove bookmark', 'Add bookmark']);
  assert.deepEqual(listProblems([site(KIT_WORDS)]), []);
  for (const [from, to] of [["addBookmark: 'Add", "addBookmark: 'Save"], ["bookmarked: 'Bookmarked", "bookmarked: 'Saved"]]) {
    const wrong = KIT_WORDS.replace(from, to);
    assert.notEqual(wrong, KIT_WORDS, `${from} moved, so this mutation tests nothing`);
    assert.equal(listProblems([site(wrong)]).length, 1, `a bookmark button named after ${to} passed`);
  }
});

// #474 gave the kit two wordless controls written the second way. Naming them is
// what makes either dropping out of the walk visible: a regex that stops matching
// the kit's spelling otherwise just shrinks the set in silence, and the counts
// above would still pass on the controls that remain.
test('the second spelling reaches both Snippet copy buttons', () => {
  const found = callSites.filter((c) => c.how === 'wordless').map((c) => `${c.file} ${c.glyph}`);
  for (const control of ['react/src/Drawer.tsx x', 'react/src/Snippet.tsx copy']) {
    assert.ok(found.includes(control),
      `${control} is wordless and is not in the walk — found: ${found.join(', ') || 'nothing'}`);
  }
});

// The kit's four field actions in each state: show and hide a password, clear a field, clear a
// search, and copy with its copied check.
test('the third spelling reaches each field action in each state', () => {
  const found = callSites.filter((c) => c.how === 'field action').map((c) => `${c.file} ${c.glyph} ${c.name}`);
  for (const action of ['react/src/Field.tsx eye show', 'react/src/Field.tsx eyeOff hide', 'react/src/Field.tsx x clear',
    'react/src/SearchField.tsx x Clear search', 'react/src/FieldAction.tsx copy copy', 'react/src/FieldAction.tsx check copy']) {
    assert.ok(found.includes(action), `${action} is not in the walk — found: ${found.join(', ') || 'nothing'}`);
  }
  assert.equal(fieldActions, found.length);
  assert.deepEqual(unreadableActions, [], 'a field action whose glyph or name this gate cannot read');
});

// #979 review: a wrong hide glyph, a wrong name for either state, and an expression the walk
// cannot read must each turn the gate red.
test('a wrong state or an unreadable field action turns the gate red', () => {
  const field = readFileSync(path.join(root, 'react/src/Field.tsx'), 'utf8');
  const tag = "glyph={!shown ? 'eye' : 'eyeOff'} name={words.fieldAction(!shown ? 'show' : 'hide', label)}";
  assert.ok(field.includes(tag), 'the reveal tag moved, so the mutations below test nothing');
  const run = (text) => {
    const { sites, unreadable } = fieldActionSites(text, 'react/src/Field.tsx');
    return [...listProblems(sites), ...unreadable];
  };
  assert.deepEqual(run(field), []);
  assert.equal(run(field.replace(tag, tag.replace("'eyeOff'", "'gear'"))).length, 1, 'a gear hide glyph passed');
  assert.equal(run(field.replace(tag, tag.replace("'eye' :", "'gear' :"))).length, 1, 'a gear show glyph passed');
  assert.equal(run(field.replace(tag, tag.replace("'hide'", "'remove'"))).length, 1, 'a wrong hide name passed');
  assert.equal(run(field.replace(tag, tag.replace("{!shown ? 'eye' : 'eyeOff'}", '{glyphFor(shown)}'))).length, 1,
    'a glyph from a call passed unread');
  assert.equal(run(field.replace(tag, tag.replace('fieldAction(!shown', 'fieldAction(shown'))).length, 1,
    'a name ternary on another condition passed unpaired');
  const closing = field.replace('onClick={onToggle} />;', 'onClick={onToggle}></GlyphAction>;');
  assert.notEqual(closing, field, 'the reveal tag no longer closes itself the way this mutation reads');
  assert.deepEqual(run(closing).map((p) => p.split(' — ')[1]), ['a field action that does not close itself'],
    'a field action with a closing tag passed unread');
});

/** The problems a set of call sites has against the closed list. Exported shape
 *  so the mutations below run the gate itself rather than a paraphrase of it. */
const listProblems = (sites) => sites.flatMap((c) => {
  if (!Object.hasOwn(iconOnlyAllowed, c.glyph)) {
    return [`${c.file}:${c.line} — ${c.how} with “${c.glyph}”, which is not on the list`];
  }
  const judged = c.judgedAs ?? c.glyph;
  if (!c.name) {
    return [`${c.file}:${c.line} — wordless “${c.glyph}” whose name this gate could not read`];
  }
  return (c.names ?? [c.name]).flatMap((name) => {
    const opening = name.trim().toLowerCase().split(/[^a-z]+/).filter(Boolean)[0];
    return iconOnlyNames[judged].includes(opening) ? []
      : [`${c.file}:${c.line} — “${name}” carries “${c.glyph}”, which is allowed for ${iconOnlyAllowed[judged]}`];
  });
});

test('every icon-only control is one the closed list allows', () => {
  assert.deepEqual(listProblems(callSites), [],
    `icon-only is allowed for: ${Object.keys(iconOnlyAllowed).map((g) => `${g} (${iconOnlyAllowed[g]})`).join(', ')}`);
});

// The list is only worth having if a glyph off it would actually be caught. A
// window too narrow, a regex that stopped matching the kit's spelling, a tree
// dropped from TREES — each leaves the gate green against a violation. So the
// check is run once more against a list with the commonest allowance removed:
// the call sites that rely on it have to fail (the mutation rule).
test('removing an allowance turns the gate red — it is reading real call sites', () => {
  const weakened = Object.keys(iconOnlyAllowed).filter((g) => g !== 'x');
  const caught = callSites.filter((c) => !weakened.includes(c.glyph));
  assert.ok(caught.length > 0,
    'dropping “x” from the list caught nothing, so no call site using it was ever read');
});

// The other half of the rule has its own way of going quietly green: the glyph is
// on the list and the action beside it is not the one the list allows. #566's
// review found exactly that, so the rejection is proved against its case.
test('a listed glyph carried by an action the list does not allow turns the gate red', () => {
  const site = { file: 'fixture', line: 1, how: 'iconOnly', glyph: 'copy' };
  assert.deepEqual(listProblems([{ ...site, name: 'Duplicate' }]),
    ['fixture:1 — “Duplicate” carries “copy”, which is allowed for copy to clipboard']);
  assert.equal(listProblems([{ ...site, glyph: 'x', name: 'Cancel' }]).length, 1,
    'a close button renamed Cancel keeps a glyph whose action is close or dismiss');
  // The qualified name the kit actually ships still passes, so the check reads the
  // opening word and not the whole string.
  assert.deepEqual(listProblems([{ ...site, name: 'Copy project ID' }]), []);
  assert.equal(listProblems([{ ...site, name: undefined }]).length, 1,
    'a name the walk cannot read must be reported, not skipped');
});

// A template name is read by the words before its first interpolation (#888). The proposed
// value's check and dismiss mark are named this way, so the read must reach them and must
// refuse a wrong opening word written the same way.
test('a template name is read by its opening words, and a wrong one is refused', () => {
  const read = (raw) => ({ file: 'fixture', line: 1, glyph: 'check', how: 'wordless', ...readName(raw, '') });
  assert.equal(read('{`Apply ${label}`}').nameFrom, 'template');
  assert.deepEqual(listProblems([read('{`Apply ${label}`}')]), []);
  assert.equal(listProblems([read('{`Remove ${label}`}')]).length, 1);
  assert.equal(listProblems([read('{`${label}`}')]).length, 1, 'a name with no words before it stays unread');
  assert.ok(callSites.some((c) => c.nameFrom === 'template' && c.file === 'react/src/ProposedValue.tsx'),
    'the proposed value check and dismiss mark dropped out of the walk');
});

// #970 lets a menu panel head carry `checkCheck` and `gear` wordless, and nothing else. The head
// takes its glyph from a typed field, so it names none at a call site: React Dropdown's action
// type is the one place that offers them, and a call site that names one is refused.
const outsideHead = (sites) => sites.filter((c) => iconOnlyPanelHead.includes(c.glyph))
  .map((c) => `${c.file}:${c.line} — wordless “${c.glyph}” outside a menu panel head`);

test('a head-only glyph goes wordless in a menu panel head and nowhere else', () => {
  assert.deepEqual(outsideHead(callSites), []);
  assert.ok(iconOnlyPanelHead.every((g) => Object.hasOwn(iconOnlyAllowed, g) && GLYPHS.has(g)),
    'a head-only glyph must be a kit glyph on the closed list');
  const rows = readFileSync(path.join(root, 'react/src/dropdown-rows.tsx'), 'utf8');
  const offered = /export type DropdownHeadAction = \{[^}]*\bicon\?: ([^;]+);/.exec(rows)?.[1];
  assert.deepEqual(offered?.split('|').map((g) => g.trim().replace(/'/g, '')).sort(), [...iconOnlyPanelHead, 'plus'].sort(),
    'the head action type must offer the head-only glyphs and plus');
  assert.equal(outsideHead([{ file: 'fixture', line: 1, how: 'iconOnly', glyph: 'gear', name: 'Preferences' }]).length, 1,
    'a wordless gear outside the head must be refused');
});

// #970 round 4 lets a menu panel row with parts carry `archive` wordless, and nothing else does.
// React Dropdown's row draws it, and the notification panel's row is the same row with parts,
// so both files may draw it. Its other call sites stay refused.
const ROW_FILES = ['react/src/dropdown-rows.tsx', 'react/src/NotificationPanel.tsx'];
const outsideRow = (sites) => sites.filter((c) => iconOnlyPanelRow.includes(c.glyph) && !ROW_FILES.includes(c.file))
  .map((c) => `${c.file}:${c.line} — wordless “${c.glyph}” outside a menu panel row`);

test('a row-only glyph goes wordless in a menu panel row and nowhere else', () => {
  assert.deepEqual(outsideRow(callSites), []);
  assert.ok(callSites.some((c) => c.file === 'react/src/dropdown-rows.tsx' && c.glyph === 'archive' && c.name === 'Archive'),
    'the row\'s wordless Archive dropped out of the walk');
  assert.ok(iconOnlyPanelRow.every((g) => Object.hasOwn(iconOnlyAllowed, g) && GLYPHS.has(g)),
    'a row-only glyph must be a kit glyph on the closed list');
  assert.equal(outsideRow([{ file: 'fixture', line: 1, how: 'iconOnly', glyph: 'archive', name: 'Archive' }]).length, 1,
    'a wordless archive outside the row must be refused');
});
