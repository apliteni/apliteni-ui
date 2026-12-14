/* Rule: the kit's CSS never names a font family. It names a ROLE — display, text
 * or mono — and one sheet says which family each role is.
 *
 * The rule exists because the roles are new (#253) and the kit spent its whole
 * life with one family, so `Poppins` is written in a lot of muscle memory. A
 * literal here is invisible: it renders correctly today and stops following the
 * token the day the token moves, which is exactly how the kit ended up with one
 * face doing two jobs.
 *
 * Which role an element takes is decided by the ELEMENT, and that half is asked
 * of a rendered document rather than of the stylesheet: a component rule that
 * out-ranks base.css's heading rule reads fine in the file and is wrong on the
 * page. Both halves carry the mutation that kills their case — the rule under
 * test is taken back out and the assertion has to fail.
 *
 * why: docs/foundations.md#typefaces */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { markup } from '../../stories/lib/react-markup.js';
import { JSDOM, VirtualConsole } from 'jsdom';
import { blankStrings, kitSheetNames, kitStyleHtml } from '../../scripts/lib/icon-cascade.js';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHEETS = kitSheetNames(src);

assert.ok(
  SHEETS.length >= 20,
  `parsed ${SHEETS.length} @imports out of src/index.css — the parser is broken, not the kit.`,
);

/** Blank comments, keeping newlines, so a reported line number is the real one. */
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

/* jsdom 31 resolves var() in computed styles, so a face reads as the family the
 * token names rather than the token itself. Compare against the token's own
 * value with quotes stripped, which is how jsdom serialises a family list. */
const tokenValue = (name) => {
  const tokens = readFileSync(path.join(src, 'tokens/tokens.css'), 'utf8');
  const m = new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(tokens);
  assert.ok(m, `${name} is not defined in src/tokens/tokens.css`);
  return m[1].trim();
};
const unquote = (v) => String(v).replace(/["']/g, '');

/* The three roles, and nothing else. `inherit` is allowed because it names no
 * family at all — react/src/DataTable.css uses it to hand a control the box it
 * sits in, which is the opposite of the defect this gate is about. */
const ROLES = ['var(--font-display)', 'var(--font-sans)', 'var(--font-mono)'];
const NAMES_NO_FAMILY = new Set(['inherit', 'initial', 'unset', 'revert']);

/**
 * Every declaration in the kit's sheets that decides a family: `font-family`, and
 * the `font` shorthand, whose family is its tail. Custom-property definitions are
 * not subjects — they are where a family is allowed to be written, and the sweep
 * would otherwise report the one sheet doing its job.
 *
 * Read off text with strings blanked, so the `style='…'` inside input.css's data
 * URI cannot present itself as a declaration. Blanking preserves every offset, so
 * the raw text is sliced back at the same index for `context` — the declaration
 * plus everything since the previous one, which is where the exception below is
 * written. A note has to sit on its own declaration, not on the one before it.
 */
const familyDecls = () => {
  const found = [];
  for (const rel of SHEETS) {
    const raw = readFileSync(path.join(src, rel), 'utf8');
    const lines = raw.split('\n');
    const text = blankStrings(decomment(raw));
    for (const m of text.matchAll(/(?<![\w-])(font-family|font)\s*:([^;}]*)/g)) {
      const before = text.slice(0, m.index);
      if (/--[\w-]*$/.test(before)) continue; // `--font-display: …` — a definition
      const line = before.split('\n').length;
      const opens = Math.max(before.lastIndexOf(';'), before.lastIndexOf('{'), before.lastIndexOf('}'));
      found.push({
        where: `${rel}:${line}`,
        sheet: rel,
        property: m[1],
        value: m[2].trim().replace(/\s+/g, ' '),
        context: raw.slice(opens + 1, m.index + m[0].length),
      });
    }
  }
  return found;
};

// Update the family declaration count with a reason for each change. 54 to 52: the monospace
// face left `.ui-table__code` and `.ui-identity__symbol`. 52 to 53: a drawer's lead figure,
// `.ui-drawer__figure-value`, takes the display face as a readout (#811). 53 to 54: the split
// sign-in's slogan takes the display face as a brand voice on the branded half (#850). 54 to 55:
// a form dropdown's hidden `ui-dropdown__fit` labels state the text role, so the width they
// measure matches the trigger wherever the field sits (#874). 55 to 54: the fit labels moved
// inside the trigger and inherit its face, so the role they used to state is now inherited (#874).
// 54 to 53: a filter chip has no remove mark, so its `font: inherit` is gone (#885).
// 53 to 54: the quiet group title of a flat card and a card section names the text face (#987).
// 54 to 55: an open card row is a button or a link, so its `font: inherit` takes the row's face (#987).
// 55 to 50: the feedback widget's five family rules left the kit with it (#1009).
// 50 to 49: the account menu's rows became `.ui-dropdown__item`s, so they inherit the
// menu row's face instead of naming their own (#810).
// 49 to 47: a card title, a group title and a drawer group title take the display face from
// their heading element, so they name no family, and a board card's title names the text face (#1149).
// 47 to 46: the drawer title takes the display face from its h2 (#1149).
const EXPECTED_SUBJECTS = 46;

test('every family in the kit is a role, never a family name', () => {
  const decls = familyDecls();

  assert.equal(
    decls.length, EXPECTED_SUBJECTS,
    `swept ${decls.length} family declarations, expected ${EXPECTED_SUBJECTS}. A count that moved `
    + 'on its own means a rule appeared or vanished without this number following it — update the '
    + 'number in the same commit and say which rule moved.',
  );

  for (const d of decls) {
    const ok = d.property === 'font-family'
      ? ROLES.includes(d.value) || NAMES_NO_FAMILY.has(d.value)
      : NAMES_NO_FAMILY.has(d.value) || ROLES.some((r) => d.value.endsWith(r));
    assert.ok(
      ok,
      `${d.where} names a family instead of a role: \`${d.property}: ${d.value}\`. Write one of `
      + `${ROLES.join(', ')} — src/tokens/tokens.css is the only file that says which family a `
      + 'role is, so a literal here goes on rendering correctly right up until the token moves.',
    );
  }
});

/* The exception, written where the exception is, in a shape this gate parses —
 * never a list of selectors in a test file. Two closed kinds:
 *
 *   brand    a wordmark is a mark and not text, so it keeps the display face at
 *            whatever size it is set at (.topbar .brand is 13px)
 *   readout  a number large enough to be read as a figure rather than as prose
 *
 * A heading needs no note: base.css gives every h1-h6 the display face, and the
 * test below proves it does. A third kind needs arguing for in the
 * specification rather than typed at a use site. */
const KINDS = ['brand', 'readout'];

test('a display face outside the heading rule says which exception it is', () => {
  const display = familyDecls().filter((d) => d.value.includes('var(--font-display)'));

  assert.ok(
    display.length > 0,
    'no rule in the kit sets the display face at all. base.css sets it on headings; if that rule '
    + 'went, the kit has one face again and this gate is checking nothing.',
  );

  for (const d of display) {
    if (d.sheet === 'styles/base.css') continue; // the heading rule — the general case
    const note = /\/\*\s*display:\s*(\w+)\s*(?:—|--)\s*(\S[^*]*)/.exec(d.context);
    assert.ok(
      note,
      `${d.where} sets the display face outside base.css's heading rule and does not say why. `
      + `Write the reason on the declaration as \`/* display: ${KINDS.join('|')} — why *​/\`, so it `
      + 'is read by whoever is about to change it rather than by whoever opens this test.',
    );
    assert.ok(
      KINDS.includes(note[1]),
      `${d.where} claims the display face as "${note[1]}", which is not one of ${KINDS.join(', ')}. `
      + 'The kinds are closed on purpose — a third one is a change to '
      + 'docs/foundations.md#typefaces, not a word typed at a use site.',
    );
    assert.ok(
      note[2].trim().length >= 20,
      `${d.where} names its kind but gives no reason after it. The reason is the whole point of `
      + 'the note: "brand" is a category, and what the next reader needs is why THIS one is a mark.',
    );
  }
});

test('the two text roles are two different families, falling back the same way', () => {
  const tokens = readFileSync(path.join(src, 'tokens/tokens.css'), 'utf8');
  const stackOf = (token) => {
    const m = new RegExp(`${token}\\s*:\\s*([^;]+);`).exec(tokens);
    assert.ok(m, `${token} is not defined in src/tokens/tokens.css`);
    return m[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, ''));
  };

  const display = stackOf('--font-display');
  const sans = stackOf('--font-sans');

  assert.notEqual(
    display[0], sans[0],
    'the display role and the text role name the same family, which is the state #253 was opened '
    + 'about: one face doing a heading\'s job and a table cell\'s job at once.',
  );
  assert.deepEqual(
    display.slice(1), sans.slice(1),
    'the two roles fall back to different system stacks. A consumer who loads neither webfont, or '
    + 'whose network drops one, then gets a page set in two unrelated system faces — a worse '
    + 'result than the single family the kit shipped before.',
  );
});

/* -- The half a stylesheet cannot answer ------------------------------------ */

const mount = (sheets) => {
  const styles = sheets.map(([rel, css]) => `<style data-sheet="${rel}">${css}</style>`).join('\n');
  const dom = new JSDOM(
    `<!doctype html><html><head>${styles}</head>`
    + '<body><h1></h1><h2></h2><h3></h3><h4></h4><h5></h5><h6></h6>'
    + '<p id="text">plain <b id="b">bold</b> <strong id="strong">strong</strong></p></body></html>',
  );
  assert.equal(
    dom.window.document.styleSheets.length, sheets.length,
    'jsdom dropped a stylesheet — every rule in it would silently leave coverage.',
  );
  return dom.window;
};

const kit = () => SHEETS.map((rel) => [rel, readFileSync(path.join(src, rel), 'utf8')]);

/** The same sheets with one rule cut out of one of them, for the mutation. */
const without = (needle) => {
  let cut = 0;
  const sheets = kit().map(([rel, css]) => {
    if (!css.includes(needle)) return [rel, css];
    cut += 1;
    return [rel, css.replace(needle, '')];
  });
  assert.equal(cut, 1, `the mutation found ${cut} copies of the rule it removes, expected 1`);
  return sheets;
};

const HEADING_RULE = 'h1, h2, h3, h4, h5, h6 {\n  font-family: var(--font-display);\n}';
const STRONG_RULE = 'b,\nstrong {\n  font-weight: var(--weight-semibold);\n}';

test('a heading is the display face and everything else is the text face', () => {
  const { document, getComputedStyle } = mount(kit());
  const family = (sel) => getComputedStyle(document.querySelector(sel)).fontFamily;

  assert.equal(
    unquote(family('body')), unquote(tokenValue('--font-sans')),
    'the document default is not the text face. Everything that is not a heading inherits from '
    + 'here — tables, fields, chat — which is most of what the kit renders.',
  );
  for (const h of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
    assert.equal(
      unquote(family(h)), unquote(tokenValue('--font-display')),
      `${h} does not resolve to the display face. Either base.css's heading rule went, or a rule `
      + 'loaded after it out-ranks it — which reads fine in the file and is wrong on the page.',
    );
  }

  const cut = mount(without(HEADING_RULE));
  assert.equal(
    unquote(cut.getComputedStyle(cut.document.querySelector('h2')).fontFamily),
    unquote(tokenValue('--font-sans')),
    'with base.css\'s heading rule removed a heading STILL resolves to the display face, so the '
    + 'assertion above is being satisfied by something else and would pass with the rule gone.',
  );
});

test('b and strong are the semibold step, not the browser\'s bold', () => {
  const { document, getComputedStyle } = mount(kit());
  const tokens = readFileSync(path.join(src, 'tokens/tokens.css'), 'utf8');
  const semibold = /--weight-semibold:\s*(\d+)/.exec(tokens);
  assert.ok(semibold, '--weight-semibold is not defined in src/tokens/tokens.css');

  for (const id of ['b', 'strong']) {
    assert.equal(
      getComputedStyle(document.getElementById(id)).fontWeight, semibold[1],
      `<${id}> does not take the kit's emphasis weight. The browser default is 700, and at the `
      + '13px a table row and a chat bubble are set at, 700 reads as a filled-in shape rather '
      + 'than as emphasis (#253).',
    );
  }
  assert.ok(
    Number(semibold[1]) < 700,
    `--weight-semibold is ${semibold[1]}, which is the bold step this rule exists to step down `
    + 'from. The token moved and the rule became a no-op that still reads as a fix.',
  );

  const cut = mount(without(STRONG_RULE));
  // jsdom 31 resolves the token, so the browser default 700 reads as a number; the loss of the
  // rule is what is checked, not the UA fallback.
  for (const id of ['b', 'strong']) {
    assert.notEqual(
      cut.getComputedStyle(cut.document.getElementById(id)).fontWeight, semibold[1],
      `with the rule removed <${id}> still takes the semibold token, so the assertion above `
      + 'does not prove that the rule supplies the emphasis weight.',
    );
  }
});

/* -- A panel that leaves its container takes its role with it ---------------
 *
 * #257 gave dropdown() a `portal: true` that mounts the panel on <body>, clear
 * of an ancestor that clips it or opens a stacking context. Inheritance goes
 * with it: what the panel is set in stops being decided by the trigger it came
 * out of and starts being decided by <body>.
 *
 * Measured on this branch before the fix — the same dropdown inside a subtree
 * set in the display face resolved to var(--font-display) in place and
 * var(--font-sans) once the vanilla wiring moved it onto <body>. Both placements rendered, both
 * looked deliberate, and `portal` is a positioning flag that has no business
 * changing a typeface. So the panel states its role and the two agree.
 *
 * The mutation is the placement itself rather than a rule cut out of a sheet:
 * the same document is read twice, once with the panel where the React Dropdown
 * renders it and once after a move onto <body>, and the assertion is that they are the same answer.
 * A panel that inherited would give two.
 *
 * why: docs/foundations.md#typefaces */
test('a dropdown panel keeps its role wherever it is mounted', async () => {
  const quiet = new VirtualConsole();
  quiet.on('jsdomError', () => {});
  const panel = await markup(({ h, kit }) => h(kit.Dropdown, {
    label: 'env:', value: 'p', items: [{ label: 'Production', description: 'the description inherits', value: 'p' }],
  }));
  const dom = new JSDOM(
    `<!doctype html><html><head>${kitStyleHtml(src, SHEETS)}</head>`
    /* A host in the DISPLAY face, so an inherited answer and a stated one differ.
       Nothing in the kit puts a dropdown inside one — that is the point: the
       probe has to disagree with <body> for the move to be visible at all. */
    + `<body><main id="host" style="font-family: var(--font-display)">${panel}</main></body></html>`,
    { pretendToBeVisual: true, virtualConsole: quiet },
  );
  const { document, getComputedStyle } = dom.window;

  /* The description, not the label: .ui-dropdown__label states its own family,
     so it would answer the same wherever it was mounted and prove nothing. */
  const face = () => getComputedStyle(document.querySelector('.ui-dropdown__desc')).fontFamily;
  const inPlace = face();
  document.body.append(document.querySelector('.ui-dropdown__panel'));
  assert.equal(document.querySelector('.ui-dropdown__panel').parentElement, document.body,
    'the panel did not move, so this test measured the same placement twice');
  const moved = face();

  assert.equal(
    unquote(inPlace), unquote(tokenValue('--font-sans')),
    `a dropdown panel inside a display-face subtree is set in ${inPlace}. A list of item rows is `
    + 'text — it takes the text face wherever it is, which is what stating the role on the panel '
    + 'buys over inheriting one.',
  );
  assert.equal(
    moved, inPlace,
    `the same panel is set in ${inPlace} in place and ${moved} once moved onto <body>. Where a `
    + 'panel is mounted must not change what it is set in. State the role on .ui-dropdown__panel '
    + 'rather than letting it inherit one from wherever it landed.',
  );
});
