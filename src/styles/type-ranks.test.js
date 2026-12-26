/* Rule: each rank in docs/foundations.md#labels-and-titles is held by the rules
 * that claim it with a `/* rank: label *​/` note, and the ranks keep their order.
 *
 * What it does not reach:
 * - a label or a caption written without a note. Nothing here decides from a
 *   selector what rank a rule is, so such a rule is outside the ranks.
 * - a later rule that re-sizes a noted one, like the page title's --text-xl step
 *   below 720px in layout.css. Overrides are not followed.
 * - a consumer's own scale. This reads the kit's tokens and nobody else's.
 *
 * why: docs/foundations.md#labels-and-titles
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { kitSheetNames, walk } from '../../scripts/lib/icon-cascade.js';
import { markup } from '../../stories/lib/react-markup.js';

const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(src, '..');
const SPEC = readFileSync(path.join(root, 'docs/foundations.md'), 'utf8');
const TOKENS = readFileSync(path.join(src, 'tokens/tokens.css'), 'utf8');

/* The subjects: the sheets the kit ships, in import order, and then every other
 * file this repo draws with. A guideline page writes its CSS in a template
 * literal, and a rank note there is the same claim a stylesheet makes — #310 put
 * the first one on a story. A gate's own file is skipped: the notes in the
 * mutations below are strings, not rules anybody renders.
 * Discover subjects from source and check the coverage count. */
const DRAWN_IN = ['stories', 'site', 'react/src', '.storybook'];
const READ = /\.(?:css|m?js|jsx|tsx?|html)$/;
const SHEETS = [
  ...kitSheetNames(src).map((rel) => ({ rel: `src/${rel}`, css: readFileSync(path.join(src, rel), 'utf8') })),
  ...DRAWN_IN.map((dir) => path.join(root, dir)).filter(existsSync).flatMap((dir) => walk(dir)
    .filter((f) => READ.test(f) && !/\.test\.[a-z]+$/.test(f))
    .map((f) => ({ rel: path.relative(root, f), css: readFileSync(f, 'utf8') }))),
];

/** The rank table under "## Labels and titles", top row first. */
const readRanks = (spec) => {
  const section = spec.split(/^## /m).find((s) => s.startsWith('Labels and titles'));
  assert.ok(section, 'docs/foundations.md has no "## Labels and titles" section to read the ranks from');
  return [...section.matchAll(/^\|\s*`([a-z-]+)`\s*\|\s*`(--[\w-]+)`\s*\|\s*`(--[\w-]+)`\s*\|\s*([^|]+?)\s*\|/gm)]
    .map(([, name, size, weight, leading]) => ({
      name, size, weight, leading: leading === 'inherited' ? null : leading.replace(/`/g, ''),
    }));
};

const asDecl = (v) => (v.startsWith('--') ? `var(${v})` : v);
const blankComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

/** Every rule carrying a rank note, with the declarations its block holds. A note
 *  is read in any case and with anything after the name, so a misspelt one is a
 *  finding rather than a rule that left the ranks. Braces are found with comments
 *  blanked, so a `{}` in a comment cannot end a block. */
const notedRules = (sheets) => sheets.flatMap(({ rel, css }) => {
  const text = blankComments(css);
  return [...css.matchAll(/\/\*\s*rank\s*:\s*([^*]*?)\s*\*\//gi)].map((m) => {
    const where = `${rel}:${css.slice(0, m.index).split('\n').length}`;
    const open = text.lastIndexOf('{', m.index);
    const end = text.indexOf('}', m.index);
    if (open < 0 || end < 0 || text.lastIndexOf('}', m.index) > open) return { where, rank: m[1], outside: true };
    const decls = {};
    for (const d of text.slice(open + 1, end).split(';')) {
      const at = d.indexOf(':');
      if (at > 0) decls[d.slice(0, at).trim().toLowerCase()] = d.slice(at + 1).trim().replace(/\s+/g, ' ');
    }
    const selector = text.slice(text.lastIndexOf('}', open) + 1, open).trim();
    return { where, rank: m[1], selector, decls };
  });
});

// A ranked rule tightens its letters or leaves them alone; spacing them out is
// what capitals needed, and the capitals are gone.
const NOT_SPACED = /^(?:0|normal|-[\d.]+[a-z]*|var\(--tracking-(?:tight|normal)\))$/;

const rankProblems = (ranks, rules) => {
  const byName = new Map(ranks.map((r) => [r.name, r]));
  const out = [];
  for (const r of rules) {
    if (r.outside) {
      out.push(`${r.where} carries a rank note outside any rule. Put it inside the block it describes.`);
      continue;
    }
    const rank = byName.get(r.rank);
    if (!rank) {
      out.push(`${r.where} \`${r.selector}\` claims rank "${r.rank}", which is not a row of the table in `
        + `docs/foundations.md#labels-and-titles (${[...byName.keys()].join(', ')}).`);
      continue;
    }
    if ('font' in r.decls) {
      out.push(`${r.where} \`${r.selector}\` writes the font shorthand, which can carry a size, weight and `
        + 'line-height this gate does not read. Write the longhands.');
    }
    if ('letter-spacing' in r.decls && !NOT_SPACED.test(r.decls['letter-spacing'])) {
      out.push(`${r.where} \`${r.selector}\` spaces its letters out (${r.decls['letter-spacing']}); that was `
        + 'for capitals, and a ranked rule sets none.');
    }
    const want = { 'font-size': asDecl(rank.size), 'font-weight': asDecl(rank.weight) };
    if (rank.leading) want['line-height'] = asDecl(rank.leading);
    for (const [prop, value] of Object.entries(want)) {
      if (r.decls[prop] !== value) {
        out.push(`${r.where} \`${r.selector}\` is rank ${rank.name}, whose ${prop} is ${value}; `
          + `the rule has ${r.decls[prop] ?? 'none'}.`);
      }
    }
    // `inherit` is the one line-height a rank that inherits one may write, and a
    // restated selector needs it: an earlier rule for the same element can have
    // pinned a number, and omitting the property does not take that back.
    if (!rank.leading && 'line-height' in r.decls && r.decls['line-height'] !== 'inherit') {
      out.push(`${r.where} \`${r.selector}\` is rank ${rank.name}, which inherits its line-height; `
        + `the rule sets ${r.decls['line-height']}. Write \`inherit\` or nothing.`);
    }
  }
  return out;
};

const px = (tokens, name) => {
  const m = new RegExp(`${name}\\s*:\\s*(?:([\\d.]+)px|([\\d.]+)rem)`).exec(tokens);
  assert.ok(m, `${name} is not a px or rem value in src/tokens/tokens.css`);
  return m[1] ? Number(m[1]) : Number(m[2]) * 16;
};

const weight = (tokens, name) => {
  const m = new RegExp(`${name}\\s*:\\s*(\\d+)`).exec(tokens);
  assert.ok(m, `${name} is not a number in src/tokens/tokens.css`);
  return Number(m[1]);
};

// A rank is under the one above it by size, or — where two share a size — by
// weight. `label` and `caption` are both 13px and only the weight separates them.
const orderProblems = (ranks, tokens) => ranks.slice(1).flatMap((r, i) => {
  const above = ranks[i];
  const [size, over] = [px(tokens, r.size), px(tokens, above.size)];
  if (size < over) return [];
  if (size > over) {
    return [`${r.name} (${r.size}, ${size}px) is not smaller than ${above.name} `
      + `(${above.size}, ${over}px) above it.`];
  }
  const [light, heavy] = [weight(tokens, r.weight), weight(tokens, above.weight)];
  return light < heavy ? [] : [
    `${r.name} shares ${above.name}'s ${size}px and is not lighter than it `
    + `(${r.weight}, ${light} against ${above.weight}, ${heavy}).`,
  ];
});

const RANKS = readRanks(SPEC);
const RULES = notedRules(SHEETS);

/* The real count. Was 14 at #268: body, page-title and card-title once each,
 * seven labels (eyebrow, table head, nav caption, menu group, footer column
 * title, code sample label, confirmation eyebrow) and four chips (badge, pill,
 * menu row badge, version badge). 15 at #310, which added the caption on
 * Guidelines / The page — the first note outside the kit's own sheets. 14 again
 * under #429, which dropped the confirmation's eyebrow: a confirmation carries
 * one title and at most one line, so .ui-sx__eyebrow and its note are gone and
 * six labels are left. 15 at #497, which put the stat band's own caption on the
 * caption rank so a figure's caption could not outrank it. 16 at #736, which
 * puts the account window's pane title on card-title. 17 at #850, which puts
 * the auth dialog's title on page-title. 18 at #871, which puts the three-column
 * page's title menu on card-title. 17 at #886, which takes the dropdown's group
 * label off label: it is bold in muted ink. 16 at #886, which takes the sidebar's
 * section caption off label for the same look. Move it in the commit that adds or
 * drops a note, and say which. 18 at #987, which puts the quiet group title of a
 * flat card, a card section and a drawer group on group-title. 17 in #987's
 * reading-surface pass, which folds group-title into card-title (the accepted
 * role map gives both 19/24/400) and takes the account window's pane title off
 * card-title: it is a dialog title at 600. 18 in #987's navigation-and-shell pass,
 * which puts the whole-page empty state's title on page-title (29/36/700) and moves
 * page-title from a 1.1 ratio to the line-page token. 17 in #987's figures pass, which
 * takes the stat band's own caption off the caption rank: it keeps the detail
 * line, which a rank that inherits its line cannot hold. 16 at #1061, which
 * drops the dropdown row's status chip: the word is plain text, not a chip.
 * 20 at #1149: the new section-title rank takes .ui-section-title, and a
 * rich-text h1, h2 and h3 take page-title, section-title and card-title. It
 * stays 20 when card and section titles step down to card-title below 720px,
 * because a drawer's group title, 15px semibold, left the ranks.
 * 22 at #1234, which puts the wizard's open-step title on section-title; its
 * 720px step-down to card-title is an override without a note. */
const EXPECTED_NOTES = 22;

test('the table has its seven ranks and every one is taken', () => {
  assert.deepEqual(RANKS.map((r) => r.name),
    ['page-title', 'section-title', 'card-title', 'body', 'label', 'caption', 'chip']);
  for (const r of RANKS) {
    assert.ok(RULES.some((n) => n.rank === r.name),
      `no rule claims rank ${r.name}. A rank nobody takes is a row the table has outgrown.`);
  }
  assert.equal(RULES.length, EXPECTED_NOTES,
    `found ${RULES.length} rank notes, expected ${EXPECTED_NOTES}: ${RULES.map((r) => r.where).join(', ')}`);
});

test('every rule that claims a rank sets that rank’s size, weight and line-height', () => {
  assert.deepEqual(rankProblems(RANKS, RULES), []);
});

test('each rank is under the one above it', () => {
  assert.deepEqual(orderProblems(RANKS, TOKENS), []);
});

test('a card title is a heading one level under the page title', async () => {
  const card = (props) => markup(({ h, kit }) => h(kit.Card, props));
  assert.match(await card({ title: 'Payouts' }), /^<div class="ui-card"><h2 class="ui-card__title">Payouts<\/h2>/);
  assert.match(await card({ title: 'Payouts', level: 3 }), /<h3 class="ui-card__title">Payouts<\/h3>/);
  assert.match(await card({ title: 'Payouts', level: 6 }), /<h6 class="ui-card__title">Payouts<\/h6>/);
  assert.match(await card({ title: 'Payouts', level: 7 }), /<h2 class="ui-card__title">/);
  assert.match(await card({ title: 'Payouts', level: 1 }), /<h2 class="ui-card__title">/,
    'level 1 is the page title’s, so a card falls back to h2 rather than competing with it');
  assert.doesNotMatch(await card({ children: '<p>x</p>' }), /<h\d/);
});

/* -- The phone step ----------------------------------------------------------
 * The kit sheets as a 390px window reads them: a max-width query of 390px or more
 * applies, and every other query does not. jsdom resolves no var(), so each size and
 * line token is written in as its value. It reads font-size and line-height only. */
const TOKEN_VALUES = Object.fromEntries([...TOKENS.matchAll(/(--(?:text|line)-[a-z0-9]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const atPhone = (css) => css
  .replace(/@media ([^{]+)\{/g, (m, q) => (/^\(max-width: (\d+)px\)\s*$/.test(q) && +q.match(/\d+/)[0] >= 390 ? '@media all {' : '@media not all {'))
  .replace(/var\((--(?:text|line)-[a-z0-9]+)\)/g, (m, n) => TOKEN_VALUES[n] ?? m);
const phoneSizes = (sheets, html, selectors) => {
  const styles = sheets.map(({ css }) => `<style>${atPhone(css)}</style>`).join('');
  const { window } = new JSDOM(`${styles}${html}`, { virtualConsole: new VirtualConsole() });
  return Object.fromEntries(selectors.map((s) => {
    const c = window.getComputedStyle(window.document.querySelector(s));
    return [s, `${c.fontSize}/${c.lineHeight}`];
  }));
};
const KIT = SHEETS.filter(({ rel }) => rel.startsWith('src/'));
const SHELL = '<main class="ui-app__main"><h1 id="page">Bookings</h1><div class="ui-prose"><h1>Release 4.2</h1><h2>What changed</h2></div></main>';

test('at 390px rich text in the app shell keeps its h1 one step above its h2', () => {
  assert.deepEqual(phoneSizes(KIT, SHELL, ['.ui-prose h1', '.ui-prose h2', '#page']),
    { '.ui-prose h1': '29px/36px', '.ui-prose h2': '23px/28px', '#page': '23px/28px' });
});

test('rich text fills the width of its box, with no character cap', () => {
  const { window } = new JSDOM(`${KIT.map(({ css }) => `<style>${css}</style>`).join('')}${SHELL}`,
    { virtualConsole: new VirtualConsole() });
  assert.equal(window.getComputedStyle(window.document.querySelector('.ui-prose')).maxWidth, 'none');
});

test('at 390px card and group titles stand one step under the page title', () => {
  const html = `${SHELL}<div class="ui-card"><h2 class="ui-card__title">Payouts</h2><section class="ui-card__section">`
    + '<h3 class="ui-card__section-title">Bank</h3></section></div><h2 class="ui-section-title">Rooms</h2>'
    + '<section class="ui-drawer__section"><h3 class="ui-drawer__section-title">Details</h3></section>';
  assert.deepEqual(phoneSizes(KIT, html, ['#page', '.ui-card__title', '.ui-card__section-title', '.ui-section-title', '.ui-drawer__section-title']),
    { '#page': '23px/28px', '.ui-card__title': '19px/24px', '.ui-card__section-title': '19px/24px',
      '.ui-section-title': '19px/24px', '.ui-drawer__section-title': '15px/20px' });
});

/* -- The mutations that kill each case ---------------------------------------- */

const mutate = (rel, from, to) => SHEETS.map((s) => {
  if (s.rel !== rel) return s;
  const css = s.css.replace(from, to);
  assert.notEqual(css, s.css, `the mutation of ${rel} did not land — the rule moved, so move the mutation`);
  return { ...s, css };
});

test('a table head moved back to the chip size is caught', () => {
  const got = rankProblems(RANKS, notedRules(mutate('src/styles/table.css',
    /(\/\* rank: label \*\/\s*font-size:\s*)var\(--text-sm\)/, '$1var(--text-xs)')));
  assert.equal(got.length, 1, got.join('\n'));
  assert.match(got[0], /table\.css:\d+ `\.ui-table th` is rank label, whose font-size is var\(--text-sm\)/);
});

test('a card title set at body leading is caught', () => {
  const got = rankProblems(RANKS, notedRules(mutate('src/styles/card.css',
    'line-height: var(--line-section);', 'line-height: var(--line-body);')));
  assert.equal(got.length, 1, got.join('\n'));
  assert.match(got[0], /card\.css:\d+ `\.ui-card__title` is rank section-title, whose line-height/);
});

test('a note naming a rank the table lacks is caught', () => {
  const got = rankProblems(RANKS, notedRules(mutate('src/styles/base.css', '/* rank: label */', '/* rank: footnote */')));
  assert.equal(got.length, 1, got.join('\n'));
  assert.match(got[0], /claims rank "footnote"/);
});

test('a font shorthand in a ranked rule is refused', () => {
  const got = rankProblems(RANKS, notedRules(mutate('src/styles/badge.css',
    'font-weight: var(--weight-semibold);\n', 'font-weight: var(--weight-semibold);\n  font: 700 10px/1 var(--font-sans);\n')));
  assert.ok(got.some((p) => /badge\.css:\d+ `\.ui-badge` writes the font shorthand/.test(p)), got.join('\n'));
});

test('the capitals’ letter-spacing put back on the badge is caught', () => {
  const got = rankProblems(RANKS, notedRules(mutate('src/styles/badge.css',
    'font-weight: var(--weight-semibold);\n', 'font-weight: var(--weight-semibold);\n  letter-spacing: 0.12em;\n')));
  assert.equal(got.length, 1, got.join('\n'));
  assert.match(got[0], /`\.ui-badge` spaces its letters out \(0\.12em\)/);
});

test('a misspelt note is a finding, not a rule that left the ranks', () => {
  const got = rankProblems(RANKS, notedRules(mutate('src/styles/base.css', '/* rank: label */', '/* Rank: label, see spec */')));
  assert.equal(got.length, 1, got.join('\n'));
  assert.match(got[0], /claims rank "label, see spec"/);
});

test('braces in a comment do not end the block early', () => {
  const got = rankProblems(RANKS, notedRules(mutate('src/styles/table.css',
    /(\/\* rank: label \*\/\n)(\s*font-size:\s*)var\(--text-sm\)/, '$1  /* like .y {} */\n$2var(--text-xs)')));
  assert.equal(got.length, 1, got.join('\n'));
  assert.match(got[0], /`\.ui-table th` is rank label, whose font-size is var\(--text-sm\); the rule has var\(--text-xs\)/);
});

test('a caption at the label’s weight has nothing left to hold it under the label', () => {
  const got = orderProblems(RANKS.map((r) => (r.name === 'caption' ? { ...r, weight: '--weight-medium' } : r)), TOKENS);
  assert.equal(got.length, 1, got.join('\n'));
  assert.match(got[0], /caption shares label's 13px and is not lighter than it/);
});

test('a number where a rank inherits its leading is caught, and `inherit` is not', () => {
  const pinned = rankProblems(RANKS, notedRules(mutate('stories/guidelines/_the-page.js',
    'line-height: inherit;', 'line-height: 1.55;')));
  assert.equal(pinned.length, 1, pinned.join('\n'));
  assert.match(pinned[0], /`\.gc-cell__cap` is rank caption, which inherits its line-height; the rule sets 1\.55/);
  assert.deepEqual(rankProblems(RANKS, RULES), [], 'the rule as written says `inherit`, which is allowed');
});

test('a card title token moved under the body size breaks the order', () => {
  const got = orderProblems(RANKS, TOKENS.replace(/--text-lg:\s*1\.1875rem/, '--text-lg: 0.875rem'));
  // card-title shares the token and stands right above body since #987.
  assert.ok(got.some((p) => /^body .* is not smaller than card-title/.test(p)), got.join('\n'));
});

/* -- The line lengths and the size steps ------------------------------------------
 * The table under "**Each text role has a line length.**" in docs/foundations.md
 * names each --line-* name, its rem value and its px at a 16px root. Each one is
 * declared in the kit sheet at that value, and on the 4px grid. The table under
 * "**The size steps are in `rem`.**" does the same for each --text-* step, which is
 * off that grid. #987
 * It does not reach a host that changes its root size, or a rule that reads a name. */
const readLines = (spec) => [...spec.matchAll(/^\|\s*`(--line-[a-z]+)`\s*\|\s*`([\d.]+)rem`\s*\|\s*(\d+)px\s*\|/gm)]
  .map(([, name, rem, px]) => ({ name, rem: Number(rem), px: Number(px) }));

const lineProblems = (lines, sheet) => {
  const declared = [...sheet.matchAll(/(--line-[a-z]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => ({ name, value: value.trim() }));
  const out = declared.filter((d) => !lines.some((l) => l.name === d.name))
    .map((d) => `${d.name} is declared in the kit sheet and not in the foundations table.`);
  for (const l of lines) {
    const d = declared.find((t) => t.name === l.name);
    if (!d) out.push(`${l.name} is in the foundations table and not declared in the kit sheet.`);
    else if (d.value !== `${l.rem}rem`) out.push(`${l.name} is ${d.value} in the kit sheet; the table says ${l.rem}rem.`);
    if (l.rem * 16 !== l.px) out.push(`${l.name}: ${l.rem}rem is not ${l.px}px at a 16px root.`);
    if (l.px % 4) out.push(`${l.name} is ${l.px}px, which is off the 4px grid.`);
  }
  return out;
};

const LINES = readLines(SPEC);
const KIT_SHEET = TOKENS;

const readSteps = (spec) => [...spec.matchAll(/^\|\s*`(--text-[a-z0-9]+)`\s*\|\s*`([^`]+)`\s*\|\s*(\d+)px/gm)]
  .map(([, name, value, px]) => ({ name, value, px: Number(px) }));

/** A step is a rem length or an alias of another step; the px is at a 16px root. */
const stepProblems = (steps, sheet) => {
  const declared = new Map([...sheet.matchAll(/(--text-[a-z0-9]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
  const pxOf = (value) => {
    const alias = /^var\((--text-[a-z0-9]+)\)$/.exec(value);
    if (alias) return declared.has(alias[1]) ? pxOf(declared.get(alias[1])) : NaN;
    const rem = /^([\d.]+)rem$/.exec(value);
    return rem ? Number(rem[1]) * 16 : NaN;
  };
  const out = [...declared.keys()].filter((name) => !steps.some((t) => t.name === name))
    .map((name) => `${name} is declared in the kit sheet and not in the foundations table.`);
  for (const t of steps) {
    const value = declared.get(t.name);
    if (value === undefined) out.push(`${t.name} is in the foundations table and not declared in the kit sheet.`);
    else if (value !== t.value) out.push(`${t.name} is ${value} in the kit sheet; the table says ${t.value}.`);
    else if (pxOf(value) !== t.px) out.push(`${t.name}: ${t.value} is not ${t.px}px at a 16px root.`);
  }
  return out;
};

const STEPS = readSteps(SPEC);

test('each line length and size step in the foundations tables is declared at its value', () => {
  assert.equal(LINES.length, 6, `found ${LINES.length} line lengths in the docs/foundations.md table, expected 6`);
  assert.deepEqual(lineProblems(LINES, KIT_SHEET), []);
  assert.equal(STEPS.length, 9, `found ${STEPS.length} size steps in the docs/foundations.md table, expected 9`);
  assert.deepEqual(stepProblems(STEPS, KIT_SHEET), []);
});

test('a line length off its documented value, off the grid or left out is caught', () => {
  const moved = lineProblems(LINES, KIT_SHEET.replace(/--line-body:\s*1\.5rem/, '--line-body: 1.4rem'));
  assert.deepEqual(moved, ['--line-body is 1.4rem in the kit sheet; the table says 1.5rem.']);
  const offGrid = lineProblems(LINES.map((l) => (l.name === '--line-detail' ? { ...l, rem: 1.125, px: 18 } : l)), KIT_SHEET);
  assert.ok(offGrid.includes('--line-detail is 18px, which is off the 4px grid.'), offGrid.join('\n'));
  const extra = lineProblems(LINES, `${KIT_SHEET}\n--line-huge: 5rem;`);
  assert.deepEqual(extra, ['--line-huge is declared in the kit sheet and not in the foundations table.']);
});

test('a size step off its documented value, off its px or left out is caught', () => {
  const moved = stepProblems(STEPS, KIT_SHEET.replace(/--text-base:\s*\.9375rem/, '--text-base: 14.5px'));
  // The alias reads the moved step, so it loses its px too.
  assert.deepEqual(moved, ['--text-base is 14.5px in the kit sheet; the table says .9375rem.',
    '--text-md: var(--text-base) is not 15px at a 16px root.']);
  const px = stepProblems(STEPS.map((t) => (t.name === '--text-md' ? { ...t, px: 16 } : t)), KIT_SHEET);
  assert.deepEqual(px, ['--text-md: var(--text-base) is not 16px at a 16px root.']);
  const gone = stepProblems(STEPS.filter((t) => t.name !== '--text-4xl'), KIT_SHEET);
  assert.deepEqual(gone, ['--text-4xl is declared in the kit sheet and not in the foundations table.']);
});
