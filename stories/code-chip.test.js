/* Rule: an inline code chip keeps a step on every painted ground the kit draws, in both
 * themes, without an edge of its own.
 *
 * `.ui-code` is text on a chip, so #455 leaves it two grounds and no grey — the page and
 * the card — and it cannot read the one it is standing on. Each painted container hands it
 * the surface it is not using, through `--code-bg`. This gate walks the hand-off the other
 * way: it discovers every ground from the sheets, resolves the chip's surface for that
 * ground in both themes and in every context a ground token is re-pointed in, and measures
 * the step between the two.
 *
 * TWO KINDS OF GROUND, because the second one was got wrong once (#540 review, finding 1).
 * An OPAQUE ground is a rung: a rule that paints and says so with its own `--ring-gap`. A
 * WASH is a layer the kit paints OVER a rung, and it paints BEHIND the chip — so it moves
 * the ground and leaves the chip where it was. The first version of this gate excluded
 * washes on the argument that one "shifts both the chip and the ground together", which is
 * false, and five light contexts shipped at 1.016-1.056 behind it. A wash is now measured
 * as itself composited over every opaque ground the kit draws.
 *
 * LIMITS, so this is not read as more than it is:
 *  - It reads the SHEETS and composites them, rather than driving a browser: `npm test`
 *    ships no browser. Source-over in sRGB is what Chrome does, and it is checked against
 *    rendered pixels rather than asserted — the producer is scripts/evidence/code-chip.mjs,
 *    which samples its fixtures in a browser. This source gate does not establish
 *    agreement with pixels for every discovered composition. The chip's ink belongs to the
 *    React contrast walk; the code block's inks are measured at the end of this file.
 *  - The callout wash subjects take CALLER markup: `callout()` and the success
 *    panel hand their body straight through, so a chip inside one is ordinary product
 *    markup. The composer's own `__done` and `__err` panels are washes too and are not
 *    measured, because their copy is the component's, not a caller's.
 *    Badge and pill fills also take caller markup in React. All thirteen fills are
 *    measured as layers, including the fills that become opaque in light.
 *  - A wash is measured over every opaque ground, which over-approximates: the kit does not
 *    draw a callout inside a zebra row. It cannot under-approximate, which is the direction
 *    that matters.
 *  - One selector, one ground: where the sheets paint the same selector twice the last
 *    declaration is measured, because that is the paint a reader sees. A ground that wins
 *    only under a selector the sheets never write is not measured at all.
 *  - One accent. `data-accent` is stamped on `:root`, and the tokens resolver here reads
 *    the default. The #540 review rendered the other three: the tinted accent card measures
 *    1.079 / 1.078 / 1.073 in light and 1.130-1.155 in dark, and no accent takes any chip
 *    below the ledger's floor — a gap in coverage rather than a known failure.
 *  - The step is a WCAG ratio between two flat colours. It says the chip is not the paint
 *    of its ground; it does not say a reader finds the result beautiful.
 *  - color-mix() is evaluated for the two shapes the kit writes, `in srgb, A p%, B` with B
 *    opaque or `transparent`; an unevaluable ground fails this gate rather than being
 *    skipped.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { customPropertiesIn, namesRead } from '../scripts/lib/box-shadow.js';
import { colourOf, composite, parseColour, ratio, substitute, tokensFor } from './lib/contrast.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));

const THEMES = ['dark', 'light'];

/* The card's own step over the page: 1.110 in light, where the ladder is tightest. A chip
 * is asked for the step the kit already ships and no more — #448 chose that value for the
 * card deliberately, and a chip that beats it is louder than the card it sits on. */
const STEP = 1.1;

const files = ['src', 'react/src'].flatMap((base) => readdirSync(path.join(root, base), { recursive: true })
  .filter((file) => String(file).endsWith('.css')).map((file) => `${base}/${file}`));

/** Split a selector list at top-level commas, so `:not(a, b)` stays one selector. #521 */
const selectorsOf = (list) => {
  const out = [];
  let depth = 0;
  let current = '';
  for (const char of list) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) { out.push(current.trim()); current = ''; continue; }
    current += char;
  }
  out.push(current.trim());
  return out.filter(Boolean);
};

const rulesIn = (file) => {
  const raw = read(file);
  return [...decomment(raw).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selector]) => !selector.trim().startsWith('@'))
    .map((match) => ({
      file, selector: match[1].trim(), body: match[2],
      raw: raw.slice(match.index, match.index + match[0].length),
    }));
};

const paintOf = (body) => /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/.exec(body)?.[1].trim();
/** A rule that paints something a chip never stands in says so, with its reason. */
const HANDS_NOTHING_ON = /\/\* code-bg: inherit — .+\. \*\//;



const sheets = files.flatMap(rulesIn);
/** A rule that lists a :root selector is the ladder, whatever else it lists: a document sheet
 * shares the light block, and a chip on it reads the light theme, which is measured. #736 */
const isRoot = (rule) => selectorsOf(rule.selector).some((selector) => selector.startsWith(':root'));
const own = (rule) => new Map(customPropertiesIn(`${rule.selector}{${rule.body}}`).map((d) => [d.name, d.value]));

/* Whether a value is one of the kit's READING SURFACES, followed through its own aliases:
 * a drawer paints --drawer-surface, which is --bg-elevated. A paint that is not one of
 * these is not a ground a chip stands on — a primary button's fill, a status dot, an
 * accent strip — and needs no note to be left out.
 *
 * This test used to live in the ring gate, which read the same sheets for the same reason:
 * a box-shadow focus ring painted its own gap, so a painted surface had to hand its colour
 * down. #578 made the band an outline and retired that hand-off; the chip's is the one
 * left, so the test moved here with it. */
const allDeclarations = sheets.flatMap((rule) => [...own(rule)].map(([name, value]) => ({ name, value })));
const referencesIn = (value) => [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
const isSurface = (value, seen = new Set()) => referencesIn(value).some((name) => {
  if (/^--(?:bg(?:-elevated)?|surface(?:-[23])?|glow-[\w-]+|signal-solid-[\w-]+)$/.test(name)) return true;
  if (seen.has(name)) return false;
  return allDeclarations.filter((d) => d.name === name)
    .some((d) => isSurface(d.value, new Set([...seen, name])));
});

/* The painted grounds: a rule that paints a box a chip can be written inside, read off the
 * `background` it actually paints. A rule that paints something else — a control's own
 * fill, a decorative tile, a translucent wash, a page the root already covers — says so
 * with a `code-bg: inherit` note and the reason, and is not a ground.
 *
 * Until #578 the note had a declaration beside it: a box-shadow focus ring painted its own
 * 1px gap, so every painted container restated its colour in `--ring-gap` and this walk
 * read that restatement. An outline leaves the gap unpainted, so the restatement is gone
 * and the paint itself is what gets read — one statement fewer to drift from.
 *
 * The PAGE is named rather than discovered: `body` is the rule that paints it and carries
 * the note, because every root override reaches it. Its colour is asserted against that
 * rule below, so this entry cannot drift from the sheet either. */
const PAGE = { file: 'src/styles/base.css', selector: ':root', paint: 'var(--bg)' };
const painted = sheets.flatMap((rule) => {
  const paint = paintOf(rule.body);
  if (!paint || HANDS_NOTHING_ON.test(rule.raw)) return [];
  // The chip is not a ground a chip stands on: it READS the hand-off and never declares one.
  if (rule.selector === '.ui-code') return [];
  // Badge and pill fills are layers in dark and may be opaque in light.
  // Measure both forms over every ground in the layer walk below.
  if (/^\.ui-(?:badge|pill)(?:--[\w-]+)?$/.test(rule.selector)) return [];
  // Only a reading surface is a rung. A translucent one is a wash, measured over every
  // rung below rather than as one.
  if (!isSurface(paint) && !paint.startsWith('color-mix(')) return [];
  const flat = colourOf(paint, tokensFor('light'));
  if (!flat || flat[3] < 1) return [];
  return selectorsOf(rule.selector)
    .filter((selector) => !selector.startsWith(':root'))
    .map((selector) => ({ file: rule.file, selector, paint }));
});
/* And a variant that paints through an alias its BASE declares: `.ui-footer--app` writes
 * no background of its own, it re-points --footer-surface, which `.ui-footer` paints. The
 * base is transparent and says so with the note; the variant is an opaque ground. */
const paintedAliases = new Set(sheets
  .filter((rule) => HANDS_NOTHING_ON.test(rule.raw))
  .map((rule) => paintOf(rule.body))
  .filter((paint) => paint && /^var\(\s*--[\w-]+\s*\)$/.test(paint))
  .map((paint) => /^var\(\s*(--[\w-]+)/.exec(paint)[1])
  // A code block paints the chip's hand-off (#800). A rule that declares --code-bg hands a
  // chip a surface and paints nothing, so it is not a variant of the block. A floating panel
  // that declares --selected-fill hands its current row a fill and paints nothing itself (#877).
  .filter((name) => name !== '--code-bg' && name !== '--selected-fill'));
const aliased = sheets.flatMap((rule) => {
  if (isRoot(rule) || paintOf(rule.body)) return [];
  return [...own(rule)]
    .filter(([name, value]) => paintedAliases.has(name) && isSurface(value))
    .flatMap(([, value]) => selectorsOf(rule.selector)
      .map((selector) => ({ file: rule.file, selector, paint: value })));
});

/* Last paint wins: a selector the sheets paint twice stands on the second one. */
const grounds = [PAGE, ...new Map([...painted, ...aliased].map((g) => [g.selector, g])).values()];

/* Every rule that hands a chip a surface, in document order. tokens.css owns all of them:
 * which surface is free is a property of the ladder, not of a component sheet. */
const handOffs = rulesIn('src/tokens/tokens.css').flatMap((rule) => {
  const pick = own(rule).get('--code-bg');
  return pick ? selectorsOf(rule.selector).map((selector) => ({ selector, pick })) : [];
});
const pickFor = (selector) => handOffs.filter((hand) => hand.selector === selector).at(-1)?.pick;

/* A container may RE-POINT a token a ground or a hand-off is written in — a table takes
 * its card's surface — and that is a second context the pair has to hold in. The contexts
 * are discovered from the sheets, so a new one has to be answered here rather than ignored.
 *
 * Only a LADDER token counts, meaning one the page declares itself. A component that
 * declares its own surface alias (--drawer-surface, --cmdk-surface, --footer-surface) is
 * not re-pointing a ground: that declaration is the only one the token has, it is already
 * in the page's own resolution, and reading it as an overlay would hand one component's
 * surface to a sibling that never sees it. */
const ladder = new Set(rulesIn('src/tokens/tokens.css')
  .filter(isRoot)
  .flatMap((rule) => [...own(rule).keys()]));
const written = new Set(grounds.flatMap(({ paint, selector }) => [paint, pickFor(selector) ?? '']
  .flatMap((value) => [...namesRead(value, tokensFor('dark'))])).filter((name) => ladder.has(name)));
const inkWritten = new Set(rulesIn('src/styles/code.css')
  .flatMap((rule) => [...rule.body.matchAll(/(?:^|;)\s*color\s*:\s*([^;]+)/g)]
    .flatMap(([, value]) => [...namesRead(value.trim(), tokensFor('dark'))]))
  .filter((name) => ladder.has(name)));
const contexts = [{ where: 'the page', selector: ':root', overrides: new Map() },
  ...sheets.filter((rule) => !isRoot(rule))
    .map((rule) => ({ rule, overrides: new Map([...own(rule)].filter(([name]) => written.has(name))) }))
    .filter(({ overrides }) => overrides.size)
    .map(({ rule, overrides }) => ({ where: `inside ${rule.selector}`, selector: rule.selector, overrides }))];
const inkScopes = sheets.filter((rule) => !isRoot(rule) && [...own(rule).keys()].some((name) => inkWritten.has(name)));
const blockInksIn = (selector) => new Map(inkScopes
  .filter((rule) => selectorsOf(rule.selector).includes(`${selector} .ui-snippet`))
  .flatMap((rule) => [...own(rule)].filter(([name]) => inkWritten.has(name))));

const varsFor = (theme, overrides) => new Map([...tokensFor(theme), ...overrides]);

/* The washes a chip can be written inside, discovered from the sheet that draws them: a rule
 * in callout.css whose paint is translucent and whose selector is a block, not an element of
 * one and not a state. That is callout()'s four tones, which the kit hands a caller's own
 * markup. A fifth tone joins this list by being written, and then has to
 * say which surface it hands a chip or fail below. */
const calloutWashes = rulesIn('src/styles/callout.css')
  .filter((rule) => !/__|:/.test(rule.selector))
  .map((rule) => ({ selector: rule.selector, paint: /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/.exec(rule.body)?.[1].trim() }))
  .filter(({ paint }) => paint && (colourOf(paint, tokensFor('light'))?.[3] ?? 1) < 1);

const statusLayers = rulesIn('src/styles/badge.css')
  .filter((rule) => /^\.ui-(?:badge|pill)(?:--[\w-]+)?$/.test(rule.selector))
  .map((rule) => ({ selector: rule.selector, paint: paintOf(rule.body), raw: rule.raw }))
  // The forced-colours edge of a badge paints no fill, so it is no layer. #1044
  .filter(({ paint }) => paint);
const washes = [...calloutWashes, ...statusLayers];

/* Every pair the kit can draw: the chip on each opaque rung, and the chip under each wash
 * composited over each rung. A wash paints behind the chip, so its row reads the WASH's
 * hand-off against the wash over that rung — the chip itself never moves. */
const steps = () => THEMES.flatMap((theme) => contexts.flatMap(({ where, overrides }) => {
  const vars = varsFor(theme, overrides);
  const rung = ({ selector, paint }) => ({
    theme,
    where,
    selector,
    step: ratio(colourOf(paint, vars), colourOf(pickFor(selector), vars)),
  });
  const under = (wash, ground) => ({
    theme,
    where,
    selector: `${wash.selector} over ${ground.selector}`,
    step: ratio(composite(colourOf(wash.paint, vars), colourOf(ground.paint, vars)),
      colourOf(pickFor(wash.selector), vars)),
  });
  return [
    ...grounds.map(rung),
    ...washes.flatMap((wash) => grounds.map((ground) => under(wash, ground))),
  ];
}));

/* One entry per CAUSE, written by hand. The mandatory `why` is the point of the ledger: an
 * entry says a person read the pair and accepted it. Do not build a regenerator. */
const LEDGER = [{
  id: 'A',
  selectors: ['.ui-card--accent', '.ui-card--live'],
  themes: ['light'],
  worst: 1.075,
  why: 'A tinted card in LIGHT sits between the two reading surfaces, so neither is a '
    + 'full step away from it. Light mixes its tint down from white (--card-tint 5%), which '
    + 'lands the accent card at #f8f5fc and the live card at '
    + '#f4f9f4. #850 hands a chip inside one the page\'s chip, the quiet fill --surface-3, and '
    + 'the step lands at 1.053-1.070, under the 1.1 floor. Dark keeps its 9% tint and clears '
    + 'the step. Not closed here because every way to close it is a rule this kit has already '
    + 'decided against: a grey chip (#455), an edge (#490) or a stronger tint. A tinted card '
    + 'carries a short status line, not reference prose with identifiers in it.',
}, {
  id: 'B',
  washLight: true,
  // 3315 -> 3225: the strong chosen pill left the grounds (#979), and with it its 18 washes in
  // 5 contexts. No reading moved.
  // 3225 -> 3884: the flat row table card of #1009 is the sixth context, a page ground in light, at
  // 677, less the 18 washes of the strong chosen pill that left in #979.
  // 3884 -> 3776: #1009 removes the feedback composer ground, 90 pairs in the five contexts of
  // main and 18 more in the flat row table card.
  // 3776 -> 3579: #1009 removes the success panel, and its wash leaves the grounds, 197 pairs.
  // 3579 -> 4168: #1065 writes --selected-fill into the selected rows, and --selected-fill
  // becomes a ground token, so the floating panels that re-point it add a seventh context;
  // every wash-over-ground pair in light is re-measured there.
  // 5534 -> 5677: #1272 adds the head that sticks in the drawer body, 143 pairs. They are the pairs of
  // .ui-table--sticky thead th, reading for reading, because both heads stand on the table ground.
  count: 5677,
  worst: 1.0982364,
  why: 'The white page (#850) lifts every translucent wash and status fill toward white in '
    + 'LIGHT, and the kit\'s rule against a grey chip (#455) leaves no reading surface that '
    + 'steps 1.1 off a wash. A chip inside a badge, pill or callout is handed '
    + '--wash-code-bg, the quiet fill --surface-3, and its surface measures 1.015-1.098 off '
    + 'the fill composited over white. The identifier stays readable because the chip\'s ink is '
    + '--text on the grey chip, which clears AA by a wide margin: this gate measures the '
    + 'pill\'s surface step, not its text. The cause is one — the white page — so one entry '
    + 'accepts every wash-over-ground pair in light. Dark keeps the two reading surfaces and '
    + 'clears the step. Not closed here because the only cures are a grey chip (#455) or a '
    + 'stronger wash, both rules the kit has already decided against.',
}, {
  id: 'C',
  selectors: [
    '.ui-table tbody tr:has(> .ui-table__selection :checked):not(.is-current) > :is(td, th)',
    '.ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense) tbody tr:has(> .ui-table__selection :checked):not(.is-current):hover > :is(td, th)',
  ],
  themes: ['dark'],
  where: (where) => where.startsWith('inside .ui-card'),
  count: 6,
  worst: 1.0898,
  why: 'A checked table row in DARK mixes 6% of the accent into its table ground (#1208, variant A '
    + 'of round rev_9cee2099ff24). On a card the tint lifts the row toward --surface, so the chip that '
    + 'a selected row hands over, --surface, steps 1.090 off it. On the stage of a document viewer the '
    + 'ground is --surface-2 and the chip steps 1.026 off it. The page clears the step, and light clears '
    + 'it in every context. The chip ink still reads, because this gate measures the surface step and not '
    + 'the text. Not closed here because the other chips step less in some other context, and a '
    + 'stronger tint is variant B, which the owner did not choose.',
}];

const matches = (entry, finding) => {
  if (entry.washLight) return finding.theme === 'light' && finding.selector.includes(' over ');
  if (!entry.themes.includes(finding.theme) || !entry.selectors.includes(finding.selector)) return false;
  return entry.where ? entry.where(finding.where) : true;
};
const accepts = (finding) => LEDGER.some((entry) => matches(entry, finding));

test('the ground discovery refuses a painted container that hands a chip nothing', () => {
  // The mutation the discovery is for: a new painted container, with no note and no
  // hand-off. The old reading leaned on a `--ring-gap` restatement of the same colour,
  // which #578 retired; this one reads the paint itself, so a container cannot be a
  // ground in one reading and absent from the other.
  const fixture = {
    file: 'fixture', selector: '.fx-panel',
    body: 'background: var(--bg-elevated); border-radius: 8px;',
    raw: '.fx-panel { background: var(--bg-elevated); border-radius: 8px; }',
  };
  assert.ok(isSurface(paintOf(fixture.body)), 'the fixture must paint a reading surface');
  assert.ok(!HANDS_NOTHING_ON.test(fixture.raw), 'the fixture must carry no note');
  assert.equal(pickFor(fixture.selector), undefined, 'and hand a chip nothing');
  // Noted instead, it is not a ground at all — which is the way out a control's own fill takes.
  const noted = { ...fixture, raw: `${fixture.raw.slice(0, -1)}/* code-bg: inherit — a fixture. */ }` };
  assert.ok(HANDS_NOTHING_ON.test(noted.raw), 'the note is what takes a paint out of the discovery');
});

test('the chip gate discovers every ground, wash, context and theme', () => {
  // 43 -> 42: #979 paints a chosen tile with the selected fill, which hands a chip its containing
  // surface, so the strong chosen pill is no ground of its own any more.
  // 42 -> 41: #1009 removes the feedback composer.
  assert.equal(grounds.length, 44, 'painted-ground discovery changed; #1272 adds the head that sticks in the drawer body, on the table ground; #1208 paints a checked row with the accent tint in every table variant; #979 paints a current table row with the selected fill in every table variant; #1009 removes the feedback composer; the code block reads the hand-off and is no ground of its own (#800); the row table of #770 adds its hover and two selected fills; the branch-added .ui-card__page hands an inline code chip var(--bg) in the design-variable sheet; a drawer group adds its dark and light row hover (#811); #850 adds the split auth shell and its plain pane as page-ground containers; and #850\'s review restores the dark card, accent and live paints, and #850\'s .ui-float-bar joins the floating surfaces on the elevated step. A new painted container must say which surface it hands an inline code chip, or carry the note saying it hands nothing on');
  // The page entry is named, not discovered, so it is held against the rule that paints it.
  const bodyRule = rulesIn('src/styles/base.css').find((rule) => rule.selector === 'body');
  assert.equal(paintOf(bodyRule.body), PAGE.paint, 'the page no longer paints var(--bg); re-read PAGE');
  assert.match(bodyRule.raw, HANDS_NOTHING_ON, 'the page\'s own rule must carry the note, or it is discovered twice');
  assert.equal(statusLayers.length, 13, 'every badge and pill fill is measured, including the two base fills');
  for (const layer of statusLayers) {
    assert.ok(!HANDS_NOTHING_ON.test(layer.raw),
    `${layer.selector} accepts React children and cannot claim to exclude code`);
  }
  assert.equal(calloutWashes.length, 4, 'every callout wash is discovered');
  for (const { selector, paint } of calloutWashes) {
    assert.ok(colourOf(paint, tokensFor('light'))[3] < 1, `${selector} must remain a translucent wash`);
  }
  assert.equal(washes.length, 17, 'wash discovery changed; a wash that takes caller markup must say which surface it hands an inline code chip');
  for (const { selector, paint } of washes) {
    assert.ok(pickFor(selector), `${selector} is a wash a caller can write a chip inside and never hands it a surface`);
    assert.ok(colourOf(paint, tokensFor('light')), `${selector} has no readable fill`);
  }
  // 5: a drawer group re-points --table-bg and --table-code-bg to the drawer's ground (#811).
  // 6: a flat card that frames a row table is the page, so it re-points the card's grounds and
  // chips to the page's (#1009).
  // 7: #1065 writes --selected-fill into the selected rows, so the floating panels that
  // re-point it hand the rows a second fill and become a context of their own.
  assert.equal(contexts.length, 9, 'a container re-points a ground variable; say what a chip inside it takes. #1228 adds the eighth and ninth: a Confirm body and a Modal body re-point --table-bg and --table-code-bg to the dialog\'s ground');
  assert.ok(grounds.some(({ selector }) => selector === ':root'), 'the page is a painted ground and is measured with the rest');
  for (const { file, selector } of grounds) {
    assert.ok(pickFor(selector), `${file}: ${selector} paints a ground and never hands an inline code chip a surface`);
  }
  for (const theme of THEMES) {
    for (const { where, overrides } of contexts) {
      const vars = varsFor(theme, overrides);
      for (const { file, selector, paint } of grounds) {
        assert.ok(colourOf(paint, vars), `${file}: ${selector} ground is unreadable in ${theme}, ${where}`);
        // A translucent paint is a wash, measured over every rung below rather than as one.
        assert.equal(colourOf(paint, vars)[3], 1,
          `${file}: ${selector} is read as an opaque ground and paints translucently in ${theme}, ${where}`);
        assert.ok(colourOf(pickFor(selector), vars), `${file}: ${selector} chip surface is unreadable in ${theme}, ${where}`);
      }
    }
  }
  assert.equal(steps().length, grounds.length * (1 + washes.length) * contexts.length * THEMES.length,
    'every ground, and every wash over every ground, is measured in every context and theme');
});

test('an inline code chip keeps a step on every ground the kit draws, in both themes', (t) => {
  const silent = grounds.filter((ground) => pickFor(ground.selector) === undefined).map(({ file, selector }) => `${file} ${selector}`);
  assert.deepEqual(silent, [], 'a painted ground hands a chip no surface: give it --code-bg in tokens.css, or note `code-bg: inherit — <reason>.` on its rule');
  const status = steps().filter((row) => /^\.ui-(?:badge|pill)/.test(row.selector));
  assert.equal(status.length, 13 * grounds.length * contexts.length * THEMES.length);
  for (const theme of THEMES) {
    const rows = status.filter((row) => row.theme === theme);
    t.diagnostic(`${theme}: ${rows.length} status pairs; minimum ${Math.min(...rows.map((row) => row.step)).toFixed(6)}:1`);
  }
  const findings = steps().filter(({ step }) => step < STEP);
  const unexplained = findings.filter((finding) => !accepts(finding));
  assert.deepEqual(unexplained, [], `a chip disappears on a ground nobody accepted: ${JSON.stringify(unexplained)}`);
  for (const entry of LEDGER) {
    const rows = findings.filter((finding) => matches(entry, finding));
    const expected = entry.count ?? entry.themes.length * entry.selectors.length * contexts.length;
    assert.equal(rows.length, expected,
      `ledger ${entry.id} no longer describes what the sheets do; re-read the pairs before changing the count`);
    assert.ok(Math.max(...rows.map(({ step }) => step)) <= entry.worst,
      `ledger ${entry.id} is worse than it says (${rows.map(({ step }) => step.toFixed(3)).join(', ')} against ${entry.worst})`);
    assert.ok(entry.why.length > 200, `ledger ${entry.id} needs a reason a reader can act on`);
  }
  assert.equal(findings.length, LEDGER.reduce((n, e) => n + (e.count ?? e.themes.length * e.selectors.length * contexts.length), 0),
    'an accepted ground stopped failing; take it out of the ledger');
});

test('the chip paints the surface it is handed, and claims no edge of its own', () => {
  const rule = rulesIn('src/styles/code.css').find((r) => r.selector === '.ui-code');
  assert.match(rule.body, /background:\s*var\(--code-bg\)\s*;/, 'the chip must paint the surface its container hands over');
  assert.doesNotMatch(rule.body, /(?:^|;)\s*(?:border|box-shadow|outline)\s*:/, 'the chip reads by its surface and its typeface, never by an edge. #490');
  // What must not happen is the chip DECLARING the hand-off — that would hand the page to
  // itself and paint the page everywhere. Reading it is the opposite, and is what lets the
  // gap match the paint: a focusable inside a chip is ordinary markup wherever the kit turns
  // backticks into chips, and before #540's review it drew a band of the other surface.
  assert.doesNotMatch(rule.body, /--code-bg\s*:/, 'the chip must read the hand-off, never declare it');
  // And it composes no ring of its own. It used to, because a box-shadow band painted a
  // 1px gap and the chip's gap had to be the surface the chip paints. An outline paints no
  // gap, so a focusable inside a chip needs nothing from it. #578
  assert.doesNotMatch(rule.body, /--ring[\w-]*\s*:/, 'the chip composes no ring; the band leaves its offset unpainted');
  const recipe = rulesIn('src/tokens/tokens.css').find((r) => own(r).get('--code-bg') === 'var(--code-chip-surface)');
  assert.ok(!selectorsOf(recipe.selector).includes('.ui-code'),
    'the chip cannot be in the hand-off list: it would hand the page to itself and paint the page everywhere');
});

/* A code block reads the same hand-off (#800): it paints the surface its container is not
 * on. Its scroll shade is a gradient, which the React contrast walk cannot sample, so this
 * measures the block's inks here instead, on every surface the hand-off can give and under
 * the shade's peak. Each ink is the WINNING `color` for its theme and token class: theme
 * prefix, specificity, then source order, as the cascade picks it. Every colour rule in the
 * sheet is a code ink, the header or the chip. Any other shape fails the gate, so no ink escapes it.
 * LIMITS: flat colours from the sheets, the default accent, the shade at its darkest point
 * only. It reads code.css alone, so a rule in another sheet is not seen. The reveal block
 * paints its own ground and is not measured. */
const codeRules = rulesIn('src/styles/code.css');
const INK_SELECTOR = /^(?:(?::where\(:root\[data-theme="(?<zero>dark|light)"\]\)|:root\[data-theme="(?<theme>dark|light)"\]) )?\.ui-snippet(?<scope>:not\(\.ui-snippet--reveal\)|--reveal)? pre(?: (?:\.(?<leaf>[\w-]+)|:is\((?<list>\.[\w-]+(?:, ?\.[\w-]+)*)\)))?$/;
/** The last `color` a body declares, or nothing. */
const colourIn = (body) => [...body.matchAll(/(?:^|;)\s*color\s*:\s*([^;]+)/g)].at(-1)?.[1].trim();
const THEME_PREFIX = '(?:(?::where\\(:root\\[data-theme="(?:dark|light)"\\]\\)|:root\\[data-theme="(?:dark|light)"\\]) )?';
/** The bar, its label or the copy button as the subject. The code is the bar's sibling, so these never reach it. */
const HEADER_SELECTOR = new RegExp(`^${THEME_PREFIX}(?:\\.ui-snippet(?::not\\(\\.ui-snippet--reveal\\)|--reveal)? )?`
  + '\\.ui-snippet__(?:bar(?: > span)?|copy(?::hover|:focus-visible)?)$');
/** The inline chip, which sits in prose and never in a block. */
const CHIP_SELECTOR = /^\.ui-code$/;
/** A selector that can reach the block's code: every colour selector in the sheet that is not the header or the chip. */
const reachesCode = (selector) => !HEADER_SELECTOR.test(selector) && !CHIP_SELECTOR.test(selector);
/** Each theme's winning ink for the block text and each token class, read from these rules. */
const inksFrom = (rules) => {
  const claims = [];
  rules.forEach((rule, order) => {
    const colour = colourIn(rule.body);
    if (!colour) return;
    for (const selector of selectorsOf(rule.selector).filter(reachesCode)) {
      const match = INK_SELECTOR.exec(selector);
      if (!match) throw new Error(`${rule.file}: "${selector}" colours the code block in a shape the ink gate cannot read; write it in a known shape or teach the gate`);
      if (/!important/.test(colour)) throw new Error(`${rule.file}: "${selector}" colours the code block with !important, which the ink gate cannot rank`);
      const { zero, theme, scope, leaf, list } = match.groups;
      if (scope === '--reveal') continue;
      // Specificity as a number: classes, attributes and pseudo-classes count ten, a type one.
      // `:where()` counts nothing; `:root[data-theme]` counts two; `:is()` counts its one class.
      const weight = (theme ? 20 : 0) + 10 + (scope ? 10 : 0) + 1 + (leaf || list ? 10 : 0);
      for (const target of leaf ? [`.${leaf}`] : list ? selectorsOf(list) : ['text']) {
        claims.push({ themes: theme || zero ? [theme || zero] : THEMES, target, weight, order, colour });
      }
    }
  });
  return new Map(THEMES.map((theme) => {
    const winner = (target) => claims.filter((claim) => claim.themes.includes(theme) && claim.target === target)
      .sort((a, b) => a.weight - b.weight || a.order - b.order).at(-1)?.colour;
    const targets = [...new Set(claims.map(({ target }) => target))];
    // A token class with no rule of its own inherits the block's text ink.
    return [theme, new Map(targets.map((target) => [target, winner(target) ?? winner('text')]))];
  }));
};
const edgeOf = (theme) => codeRules.filter((rule) => (theme === 'light'
  ? rule.selector === ':root[data-theme="light"] .ui-snippet pre' : rule.selector === '.ui-snippet pre'))
  .map((rule) => own(rule).get('--ui-snippet-edge')).find(Boolean);
const blockGrounds = [...new Set(handOffs.filter(({ selector }) => !selector.includes('--reveal'))
  .map(({ pick }) => pick))];

/* Accepted failures, written by hand. Cause: the light edge shade is 13% --shadow-ink, the
 * tab row's own value, and at its darkest point it sits under the outer 1-2 px of text.
 * Keywords, flags and URLs then fall below 4.5:1. The owner kept the approved 13% and
 * recorded the gap on #800. LIMIT: these are the shade's peak, so text further in sees less
 * shade and a higher ratio. Every flat pair clears AA. #850 makes the light page white and
 * gives the code block the quiet fill --surface-3, so the shaded pairs now measure 4.05-4.25
 * instead of the grey page's 4.15-4.36; the same cause, the same 13% shade, re-measured on
 * the new ground.
 * A flat card that frames a row table (#1009) is the page, so in light it takes the page's
 * twelve pairs, at the same values and for the same cause. */
const AMENU_WHERE = 'inside .amenu,\n.ui-app__drawer,\n.ui-cmdk__panel,\n.ui-dropdown__panel,\n.ui-drawer__panel,\n.ui-react-app__menu,\n.rx-modal,\n.vsw__menu';

const ACCEPTED = [
  'light the page var(--code-chip-page) shaded .k 4.05',
  'light the page var(--code-chip-page) shaded .f 4.25',
  'light the page var(--code-chip-page) shaded .u 4.25',
  'light the page var(--code-chip-surface) shaded .k 4.05',
  'light the page var(--code-chip-surface) shaded .f 4.25',
  'light the page var(--code-chip-surface) shaded .u 4.25',
  'light the page var(--table-code-bg) shaded .k 4.05',
  'light the page var(--table-code-bg) shaded .f 4.25',
  'light the page var(--table-code-bg) shaded .u 4.25',
  'light the page var(--wash-code-bg) shaded .k 4.05',
  'light the page var(--wash-code-bg) shaded .f 4.25',
  'light the page var(--wash-code-bg) shaded .u 4.25',
  'light inside .ui-card__viewer > .ui-table-scroll var(--code-chip-page) shaded .k 4.05',
  'light inside .ui-card__viewer > .ui-table-scroll var(--code-chip-page) shaded .f 4.25',
  'light inside .ui-card__viewer > .ui-table-scroll var(--code-chip-page) shaded .u 4.25',
  'light inside .ui-card__viewer > .ui-table-scroll var(--code-chip-surface) shaded .k 4.05',
  'light inside .ui-card__viewer > .ui-table-scroll var(--code-chip-surface) shaded .f 4.25',
  'light inside .ui-card__viewer > .ui-table-scroll var(--code-chip-surface) shaded .u 4.25',
  'light inside .ui-card__viewer > .ui-table-scroll var(--wash-code-bg) shaded .k 4.05',
  'light inside .ui-card__viewer > .ui-table-scroll var(--wash-code-bg) shaded .f 4.25',
  'light inside .ui-card__viewer > .ui-table-scroll var(--wash-code-bg) shaded .u 4.25',
  'light inside .ui-card__page var(--code-chip-page) shaded .k 4.05',
  'light inside .ui-card__page var(--code-chip-page) shaded .f 4.25',
  'light inside .ui-card__page var(--code-chip-page) shaded .u 4.25',
  'light inside .ui-card__page var(--code-chip-surface) shaded .k 4.05',
  'light inside .ui-card__page var(--code-chip-surface) shaded .f 4.25',
  'light inside .ui-card__page var(--code-chip-surface) shaded .u 4.25',
  'light inside .ui-card__page var(--table-code-bg) shaded .k 4.05',
  'light inside .ui-card__page var(--table-code-bg) shaded .f 4.25',
  'light inside .ui-card__page var(--table-code-bg) shaded .u 4.25',
  'light inside .ui-card__page var(--wash-code-bg) shaded .k 4.05',
  'light inside .ui-card__page var(--wash-code-bg) shaded .f 4.25',
  'light inside .ui-card__page var(--wash-code-bg) shaded .u 4.25',
  'light inside .ui-card var(--code-chip-page) shaded .k 4.05',
  'light inside .ui-card var(--code-chip-page) shaded .f 4.25',
  'light inside .ui-card var(--code-chip-page) shaded .u 4.25',
  'light inside .ui-card var(--code-chip-surface) shaded .k 4.05',
  'light inside .ui-card var(--code-chip-surface) shaded .f 4.25',
  'light inside .ui-card var(--code-chip-surface) shaded .u 4.25',
  'light inside .ui-card var(--table-code-bg) shaded .k 4.05',
  'light inside .ui-card var(--table-code-bg) shaded .f 4.25',
  'light inside .ui-card var(--table-code-bg) shaded .u 4.25',
  'light inside .ui-card var(--wash-code-bg) shaded .k 4.05',
  'light inside .ui-card var(--wash-code-bg) shaded .f 4.25',
  'light inside .ui-card var(--wash-code-bg) shaded .u 4.25',
  'light inside .ui-drawer .ui-drawer__section var(--code-chip-page) shaded .k 4.05',
  'light inside .ui-drawer .ui-drawer__section var(--code-chip-page) shaded .f 4.25',
  'light inside .ui-drawer .ui-drawer__section var(--code-chip-page) shaded .u 4.25',
  'light inside .ui-drawer .ui-drawer__section var(--code-chip-surface) shaded .k 4.05',
  'light inside .ui-drawer .ui-drawer__section var(--code-chip-surface) shaded .f 4.25',
  'light inside .ui-drawer .ui-drawer__section var(--code-chip-surface) shaded .u 4.25',
  'light inside .ui-drawer .ui-drawer__section var(--table-code-bg) shaded .k 4.05',
  'light inside .ui-drawer .ui-drawer__section var(--table-code-bg) shaded .f 4.25',
  'light inside .ui-drawer .ui-drawer__section var(--table-code-bg) shaded .u 4.25',
  'light inside .ui-drawer .ui-drawer__section var(--wash-code-bg) shaded .k 4.05',
  'light inside .ui-drawer .ui-drawer__section var(--wash-code-bg) shaded .f 4.25',
  'light inside .ui-drawer .ui-drawer__section var(--wash-code-bg) shaded .u 4.25',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--code-chip-page) shaded .k 4.05',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--code-chip-page) shaded .f 4.25',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--code-chip-page) shaded .u 4.25',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--code-chip-surface) shaded .k 4.05',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--code-chip-surface) shaded .f 4.25',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--code-chip-surface) shaded .u 4.25',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--table-code-bg) shaded .k 4.05',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--table-code-bg) shaded .f 4.25',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--table-code-bg) shaded .u 4.25',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--wash-code-bg) shaded .k 4.05',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--wash-code-bg) shaded .f 4.25',
  'light inside .ui-card.ui-card--flat:not(.ui-card--accent):not(.ui-card--live):has(> .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense), > :where(.ui-busy) > :where(.ui-busy__body) > .ui-table-scroll > .ui-table.ui-table--hover:not(.ui-table--zebra):not(.ui-table--dense)) var(--wash-code-bg) shaded .u 4.25',
  `light ${AMENU_WHERE} var(--code-chip-page) shaded .k 4.05`,
  `light ${AMENU_WHERE} var(--code-chip-page) shaded .f 4.25`,
  `light ${AMENU_WHERE} var(--code-chip-page) shaded .u 4.25`,
  `light ${AMENU_WHERE} var(--code-chip-surface) shaded .k 4.05`,
  `light ${AMENU_WHERE} var(--code-chip-surface) shaded .f 4.25`,
  `light ${AMENU_WHERE} var(--code-chip-surface) shaded .u 4.25`,
  `light ${AMENU_WHERE} var(--table-code-bg) shaded .k 4.05`,
  `light ${AMENU_WHERE} var(--table-code-bg) shaded .f 4.25`,
  `light ${AMENU_WHERE} var(--table-code-bg) shaded .u 4.25`,
  `light ${AMENU_WHERE} var(--wash-code-bg) shaded .k 4.05`,
  `light ${AMENU_WHERE} var(--wash-code-bg) shaded .f 4.25`,
  `light ${AMENU_WHERE} var(--wash-code-bg) shaded .u 4.25`,
];

/** Every ink below 4.5:1, flat and under the shade's peak, for these code.css rules. */
const lowInks = (rules) => {
  const inks = inksFrom(rules);
  const low = [];
  for (const theme of THEMES) {
    const edge = edgeOf(theme);
    assert.ok(edge, `the block's shade colour is unreadable in ${theme}`);
    for (const { where, selector, overrides } of contexts) {
      const vars = varsFor(theme, new Map([...overrides, ...blockInksIn(selector)]));
      for (const pick of blockGrounds) {
        const flat = colourOf(pick, vars);
        assert.ok(flat, `${pick} is unreadable in ${theme}, ${where}`);
        for (const [under, ground] of [['flat', flat], ['shaded', composite(colourOf(edge, vars), flat)]]) {
          for (const [leaf, ink] of inks.get(theme)) {
            const value = ratio(composite(colourOf(ink, vars), ground), ground);
            if (value < 4.5) low.push(`${theme} ${where} ${pick} ${under} ${leaf} ${value.toFixed(2)}`);
          }
        }
      }
    }
  }
  return low;
};

test('a code block\'s inks clear AA on every surface it is handed, except the recorded shade peaks', () => {
  const inks = inksFrom(codeRules);
  for (const theme of THEMES) {
    assert.deepEqual([...inks.get(theme).keys()].sort(), ['.c', '.f', '.k', '.s', '.u', 'text'],
      `code ink discovery changed in ${theme}; measure the new token class here`);
  }
  // The chip inks win over the older --green and --cyan rules on the plain block.
  assert.equal(inks.get('light').get('.s'), 'var(--chip-success-ink)');
  assert.equal(inks.get('light').get('.f'), 'var(--chip-info-ink)');
  assert.equal(blockGrounds.length, 5, 'a hand-off gives a code block a new surface; it is measured below');
  assert.deepEqual(lowInks(codeRules), ACCEPTED, 'a code ink misses 4.5:1, or an accepted failure moved or cleared');
});

test('a dialog body re-points the code inks on its code block alone, so a badge, an icon and a gradient keep their ink', () => {
  for (const rule of inkScopes) {
    for (const selector of selectorsOf(rule.selector)) {
      assert.ok(contexts.some((context) => selector === `${context.selector} .ui-snippet`),
        `${rule.file}: ${selector} re-points a code ink outside a code block of a measured context`);
    }
  }
  const consumers = [['src/styles/badge.css', '.ui-badge--info', 'color'],
    ['src/styles/callout.css', '.ui-callout--info .ui-callout__icon', 'color'],
    ['react/src/ProposedValue.css', '.ui-proposed__text', 'background-image']];
  for (const body of ['.ui-confirm__body', '.rx-modal__body']) {
    assert.deepEqual([...blockInksIn(body).keys()].sort(), ['--chip-info-ink', '--purple-mid'], `${body} hands its code block no AA inks`);
    const declared = new Map(sheets.filter((rule) => selectorsOf(rule.selector).includes(body)).flatMap((rule) => [...own(rule)]));
    for (const [file, selector, property] of consumers) {
      const value = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`)
        .exec(rulesIn(file).find((rule) => rule.selector === selector)?.body ?? '')?.[1].trim();
      assert.ok(value && referencesIn(value).length, `${file}: ${selector} reads no ink from ${property}`);
      for (const theme of THEMES) {
        for (const name of referencesIn(value)) {
          const outside = colourOf(`var(${name})`, tokensFor(theme));
          assert.ok(outside, `${name} is unreadable in ${theme}`);
          assert.deepEqual(colourOf(`var(${name})`, varsFor(theme, declared)), outside,
            `${theme}: ${selector} takes another ${name} inside ${body} than outside it`);
        }
      }
    }
  }
});

test('the code ink gate takes the winning ink per theme and refuses a shape it cannot read', () => {
  const rule = (selector, body) => ({ file: 'mutation', selector, body, raw: `${selector} { ${body} }` });
  // The review's mutation: a light-only rule that out-ranks the plain one. A reader that
  // skipped it, or took the first rule, stayed green.
  const themed = lowInks([...codeRules,
    rule(':root[data-theme="light"] .ui-snippet:not(.ui-snippet--reveal) pre .s', 'color: var(--bg);')]);
  assert.ok(themed.some((row) => /^light .* \.s 1\.00$/.test(row)), 'a light-only ink rule is not measured');
  assert.ok(!themed.some((row) => /^dark .* \.s /.test(row)), 'a light-only ink rule leaked into dark');
  // A weaker rule later in the sheet loses to the stronger one, as the cascade has it.
  assert.deepEqual(lowInks([...codeRules, rule('.ui-snippet pre .s', 'color: var(--bg);')]), ACCEPTED,
    'a rule the cascade loses was measured as the winner');
  // A :where() theme rule weighs nothing, so it wins only by source order over an equal weight.
  const zero = inksFrom([...codeRules, rule(':where(:root[data-theme="dark"]) .ui-snippet pre .c', 'color: var(--bg);')]);
  assert.equal(zero.get('dark').get('.c'), 'var(--bg)');
  assert.equal(zero.get('light').get('.c'), 'var(--text)');
  for (const selector of ['.ui-snippet > pre .s', '.ui-snippet pre span.s', '.ui-snippet .k', 'pre .u',
    'html[data-theme="light"] .ui-snippet pre .k', '.ui-snippet:not(.ui-snippet--reveal) pre :is(.f, .u, span)',
    // The second review's mutation: the bar's name let a route to the code past the gate.
    ':root[data-theme="light"] .ui-snippet__bar + pre .s', '.ui-snippet__bar ~ pre .s', '.ui-snippet__bar + pre',
    '.ui-snippet .ui-snippet__bar + pre :is(.s)', '.ui-snippet__bar > span ~ pre', '.ui-snippet__bar ~ * .s', '.s']) {
    assert.throws(() => inksFrom([...codeRules, rule(selector, 'color: var(--bg);')]), /shape the ink gate cannot read/,
      `${selector} colours the code and the gate let it through`);
  }
  assert.throws(() => inksFrom([...codeRules, rule('.ui-snippet pre .s', 'color: var(--bg) !important;')]), /!important/);
  // The bar, its label and the copy button are not code, and the reveal block is not measured.
  assert.doesNotThrow(() => inksFrom([...codeRules, rule('.ui-snippet__bar > span', 'color: var(--bg);'),
    rule(':root[data-theme="light"] .ui-snippet__bar', 'color: var(--bg);'),
    rule('.ui-snippet:not(.ui-snippet--reveal) .ui-snippet__copy:focus-visible', 'color: var(--bg);'),
    rule('.ui-snippet--reveal pre .s', 'color: var(--bg);')]));
});
