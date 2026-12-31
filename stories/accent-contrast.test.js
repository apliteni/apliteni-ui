/* Rule: --accent clears WCAG AA as text on every ground the kit paints under it, in all eight
 * theme × accent cells — or a person names the cell and says why.
 *
 * The accents, their token family and the grounds are all DISCOVERED from the two semantic token
 * files, and the size of each derivation is asserted, so one that stopped matching fails instead
 * of passing by measuring nothing. What a person writes by hand is the SURFACE_NAME pattern, a
 * reason for every candidate it finds that this gate does not measure (EXEMPT_GROUNDS), and one
 * for every pair allowed under the floor (EXEMPT).
 *
 * A TOKEN contract, not a render: milliseconds against the seconds a cell that contrast.test.js
 * costs, which is why this file affords all eight cells and that one runs two. The two are
 * complements; neither reaches a ground a component mixes for itself.
 *
 * why: docs/foundations.md#colour-and-contrast
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  AA_TEXT, STYLE_FILES, colourOf, composite, parseColour, ratio, substitute, tokensFor,
} from './lib/contrast.js';
import { ACCENT as PANELS, accentVars } from './foundations/sub-themes.js';
import { splitSelectorList } from '../scripts/lib/selector-list.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const THEMES = ['dark', 'light'];

const TOKENS_CSS = readFileSync(path.join(root, 'src/tokens/tokens.css'), 'utf8');

/** Every custom property a token file declares in a :root block, comments
 *  stripped first — several of them quote token names, and a quoted name is not
 *  a declaration. */
const declaredIn = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, selector]) => splitSelectorList(selector).some((s) => s.startsWith(':root')))
  .flatMap(([, , body]) => [...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));

/**
 * A ground is a surface the kit paints BEHIND other things, and the kit's token
 * names say which those are: --bg…, --surface…, or a name ending in -bg. The
 * candidates are swept out of the two semantic token files by that pattern, so
 * a surface added tomorrow is a candidate the day it is declared and cannot be
 * left out by the same oversight that lost --surface-3.
 *
 * A PATTERN AND NOT A PREDICATE, on purpose. Deriving grounds from "every
 * opaque token" or "every token used as a background" sweeps in --control-knob,
 * the chip fills and the brand ramp — none of which the accent is ever read on
 * — and would bury the real grounds under a page of exemptions. Naming is the
 * kit's own signal for what a surface is, and it is the narrowest honest one.
 *
 * brand.generated.css is not swept: nothing paints text on a synced primitive.
 */
const SURFACE_NAME = /^--(bg|surface)(-|$)|-bg$/;

/** Accent names as accents.css declares them. The default accent lives in
 *  tokens.css and carries no data-accent attribute, so it is named here. */
const ACCENTS_CSS = readFileSync(path.join(root, 'src/tokens/accents.css'), 'utf8');

const CANDIDATE_GROUNDS = [...new Set([...declaredIn(TOKENS_CSS), ...declaredIn(ACCENTS_CSS)])]
  .filter((name) => SURFACE_NAME.test(name));

/**
 * A candidate the accent is NEVER read on, and the reason a person gave.
 *
 * This is the other half of discovery: the sweep decides what the candidates
 * are, and a person decides, in writing, which of them this gate does not
 * measure. Nothing here can be checked by measurement — the claim is about what
 * the kit PAINTS, not about a ratio — which is exactly why it has to be a
 * sentence somebody wrote and not a filter somebody tuned.
 */
const EXEMPT_GROUNDS = [
  {
    ground: '--seg-active-bg',
    why: 'The active pill of a segmented control, and the one candidate surface no accent ink is '
      + 'painted on: the active pill sets `color: var(--strong)` (src/styles/segmented.css), which '
      + 'is #ffffff in dark and near-black in light, and nothing else in the kit paints on this '
      + 'token at all. Measured anyway it would fail — --accent reads 4.23:1 on it in dark Nebula '
      + '— so this entry is a live one, not a formality: it records a LATENT risk, that the day a '
      + 'component puts accent ink on an active segment the pair is already under the floor. It is '
      + 'excused because the kit does not paint it, and it must stop being excused the moment the '
      + 'kit does. No measurement can notice that happening; a person reading this has to.',
  },
  {
    ground: '--inverse-bg',
    why: 'The selection bar\'s ground, which is the OTHER theme\'s page (#902). The page\'s --accent is '
      + 'never painted on it: every ink on the bar is an --inverse-* token, and its focus band takes '
      + '--inverse-accent, the accent family\'s value in the other theme. Measured anyway the page '
      + 'accent would fail, since dark Nebula #b479ff on a white bar is 2.9:1. The pairs the bar does '
      + 'paint are measured below, in all eight cells, by the inverse surface tests.',
  },
];

const NOT_MEASURED = new Set(EXEMPT_GROUNDS.map((e) => e.ground));
const GROUNDS = CANDIDATE_GROUNDS.filter((g) => !NOT_MEASURED.has(g));

/** The grounds the accent WASH is measured over: the BASE surfaces only, derived by subtraction
 *  so a sixth surface joins both lists at once. Leaving the raised ones out is a claim about the
 *  kit rather than a gap here — the accent wash is painted on a base surface, never a raised one.
 *  src/styles/nav.css:157 `.ui-nav__item.is-active .ui-nav__badge.is-accent` once did;
 *  #295 moved its wash because the ladder made --bg-elevated the floating
 *  step, so a wash over it sits far closer to the ink than a wash over the page did, and every dark
 *  cell but Emerald went under the bar. Nothing holds the claim mechanically: a token gate cannot
 *  see a component that stacks the wash again, and no story renders the pair either. */
const RAISED = new Set(['--surface-3', '--bg-elevated']);
const WASHED_GROUNDS = GROUNDS.filter((g) => !RAISED.has(g));

const DECLARED = [...new Set([...ACCENTS_CSS.matchAll(/\[data-accent="([\w-]+)"\]/g)].map((m) => m[1]))];
const ACCENTS = ['default', ...DECLARED];
const CELLS = THEMES.flatMap((theme) => ACCENTS.map((accent) => ({ theme, accent })));
const NON_TEXT_RING = 3;

/**
 * A cell that is allowed to sit under the floor, and the reason a person gave.
 * `ground` and `washed` name the exact pair — an exemption is never a whole cell,
 * because a cell that failed somewhere else would then pass on this reason.
 *
 * EMPTY IS THE CORRECT STATE, NOT DEAD CODE. Nothing has had to be excused yet,
 * and an empty list makes this gate strictly harsher than a populated one: every
 * pair is judged on its measurement alone. The mechanism stays because the next
 * failing pair needs somewhere to be argued in the open rather than quietly
 * softened — and because the stale-entry test below is what stops an entry from
 * outliving the failure it was written for.
 */
const EXEMPT = [];

const keyOf = ({ theme, accent, ground, washed }) =>
  `${theme}/${accent} ${washed ? `--glow-purple over ${ground}` : ground}`;
const EXEMPTED = new Set(EXEMPT.map(keyOf));

/**
 * The two ways to composite a wash over a ground, because neither of them is what the browser
 * paints and they disagree. `rounded` rounds each layer to 8 bits — the wash is painted before
 * the ink is painted over it, so the rounding happens twice — which is closer to a framebuffer
 * than full precision without being it: read back out of a headless Chromium screenshot,
 * rgba(180,121,255,0.12) over #221f2e paints rgb(51,42,71), where rounding predicts rgb(52,42,71)
 * and full precision gives (51.52,41.80,71.08). The three readings of that pair agree to a
 * hundredth, and no model is the truth to three decimals.
 *
 * Which model is harsher flips from pair to pair, so a pair is judged on the WORSE of the two and
 * a value is only chosen when it clears in both. That rule refused light Ocean's wash at 0.06;
 * #157 deepened that cell's --accent instead, which is what a thinner wash stood in for.
 */
const MODELS = {
  rounded: (fg, bg) => composite(fg, bg).map(Math.round),
  exact: (fg, bg) => composite(fg, bg),
};

/** Every pair a cell is judged on: the accent on each of the five flat grounds,
 *  and on the accent wash over the four base ones, at the worse of the two
 *  composite models. */
function pairsOf({ theme, accent }) {
  const vars = tokensFor(theme, accent);
  const colour = (name) => parseColour(substitute(`var(${name})`, vars));
  const ink = colour('--accent');
  const glow = colour('--glow-purple');
  return GROUNDS.flatMap((ground) => {
    const flat = colour(ground);
    const pairs = [{ theme, accent, ground, washed: false, ratio: ratio(ink, flat), byModel: null }];
    if (!WASHED_GROUNDS.includes(ground)) return pairs;
    const byModel = Object.fromEntries(Object.entries(MODELS).map(([name, paint]) => {
      const washed = paint(glow, flat);
      return [name, ratio(paint(ink, washed), washed)];
    }));
    return [...pairs, {
      theme, accent, ground, washed: true, byModel,
      ratio: Math.min(...Object.values(byModel)),
    }];
  });
}

const show = (p) => `${keyOf(p)} — ${p.ratio.toFixed(2)}:1`
  + (p.byModel ? ` (${Object.entries(p.byModel).map(([m, r]) => `${m} ${r.toFixed(3)}`).join(', ')})` : '');

for (const cell of CELLS) {
  test(`--accent clears WCAG AA on every ground it is read on — ${cell.theme} ${cell.accent}`, () => {
    const failures = pairsOf(cell)
      .filter((p) => p.ratio < AA_TEXT && !EXEMPTED.has(keyOf(p)))
      .map(show);
    assert.deepEqual(
      failures,
      [],
      `\n${failures.join('\n')}\n\nagainst the ${AA_TEXT}:1 AA bar. The accent is read as text on all `
      + 'four surfaces and on its own wash over each of them. Move --accent, or drop --glow-purple\'s '
      + 'alpha so the wash stops lifting the ground toward the ink — and if neither is right for this '
      + 'cell, add it to EXEMPT with a reason a person wrote.',
    );
  });
}

const ringPairs = ({ theme, accent }) => {
  const vars = tokensFor(theme, accent);
  const colour = (name) => parseColour(substitute(`var(${name})`, vars));
  const ring = colour('--ring-color');
  const tint = Number.parseFloat(vars.get('--row-selected-tint')) / 100;
  const ink = colour('--accent');
  return [
    ...GROUNDS.map((ground) => ({ on: ground, ratio: ratio(ring, colour(ground)) })),
    { on: '--field-edge', ratio: ratio(ring, colour('--field-edge')) },
    ...GROUNDS.map((ground) => ({
      on: `a checked row over ${ground}`,
      ratio: Math.min(...Object.values(MODELS).map((paint) => ratio(ring, paint([...ink.slice(0, 3), tint], colour(ground))))),
    })),
  ];
};

for (const cell of CELLS) {
  test(`the focus ring is the accent and clears 3:1 on each ground, the field edge and a checked row — ${cell.theme} ${cell.accent}`, () => {
    const vars = tokensFor(cell.theme, cell.accent);
    assert.equal(String(parseColour(substitute('var(--ring-color)', vars))), String(parseColour(substitute('var(--accent)', vars))),
      'the ring does not take the accent');
    assert.equal(ringPairs(cell).length, 2 * GROUNDS.length + 1, 'a ground, the field edge or a checked row is not measured');
    const short = ringPairs(cell).filter((p) => !(p.ratio >= NON_TEXT_RING)).map((p) => `${p.on} ${p.ratio.toFixed(2)}:1`);
    assert.deepEqual(short, [], 'the focus ring is under 3:1 where it lands');
  });
}


// ---- the inverse surface: the other theme's ground and inks, for one bar (#902) ----

/* The inverse tokens are the other theme's own values, so the bar is that theme's page and
 * not a third palette. Each pair the bar paints is then measured in all eight cells: text at
 * AA, and an edge or the focus band at 3:1. The limit: a token contract, so a bar rule that
 * paints some other token is caught only by the React contrast walk, which uses the default
 * accent. why: docs/foundations.md#the-inverse-surface */
const INVERSE_MIRROR = {
  '--inverse-bg': '--bg', '--inverse-text': '--text', '--inverse-strong': '--strong',
  '--inverse-muted': '--muted', '--inverse-edge': '--muted', '--inverse-hover': '--surface-3',
  '--inverse-accent': '--accent',
};
const INVERSE_TEXT = ['--inverse-text', '--inverse-strong', '--inverse-muted'];
const INVERSE_MARKS = ['--inverse-edge', '--inverse-accent'];
const NON_TEXT = 3;
const other = (theme) => (theme === 'dark' ? 'light' : 'dark');

for (const cell of CELLS) {
  test(`the inverse surface is the other theme, and its pairs clear their floors — ${cell.theme} ${cell.accent}`, () => {
    const here = tokensFor(cell.theme, cell.accent);
    const there = tokensFor(other(cell.theme), cell.accent);
    const colour = (vars, name) => parseColour(substitute(`var(${name})`, vars));
    const drift = Object.entries(INVERSE_MIRROR)
      .filter(([inverse, source]) => String(colour(here, inverse)) !== String(colour(there, source)))
      .map(([inverse, source]) => `${inverse} is not ${other(cell.theme)} ${source}`);
    assert.deepEqual(drift, [], 'an inverse token drifted from the other theme\'s value');
    const short = [];
    for (const ground of ['--inverse-bg', '--inverse-hover']) {
      for (const ink of INVERSE_TEXT) {
        const r = ratio(colour(here, ink), colour(here, ground));
        if (!(r >= AA_TEXT)) short.push(`${ink} on ${ground} ${r.toFixed(2)}:1`);
      }
    }
    for (const mark of INVERSE_MARKS) {
      const r = ratio(colour(here, mark), colour(here, '--inverse-bg'));
      if (!(r >= NON_TEXT)) short.push(`${mark} on --inverse-bg ${r.toFixed(2)}:1`);
    }
    assert.deepEqual(short, [], 'a pair on the inverse surface is under its floor');
  });
}

test('the inverse tests measure every inverse token the files declare', () => {
  const declared = [...new Set([...declaredIn(TOKENS_CSS), ...declaredIn(ACCENTS_CSS)])]
    .filter((name) => name.startsWith('--inverse-'));
  // The frame is the edge token or nothing, so it is no pair of its own.
  const covered = new Set([...Object.keys(INVERSE_MIRROR), '--inverse-frame']);
  assert.deepEqual(declared.filter((name) => !covered.has(name)), [], 'an inverse token is not measured');
  assert.equal(declared.length, 8, 'the inverse family changed size; decide how each new token is measured');
});

const HEAT_SHARES = { '--heat-1': '16%', '--heat-2': '30%', '--heat-3': '46%' };
const bare = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const PALETTE_BLOCKS = [...bare(TOKENS_CSS).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, , body]) => /--chart-accent-soft\s*:/.test(body));
const SHEETS = ['src/tokens/tokens.css', ...STYLE_FILES].map((file) => bare(readFileSync(path.join(root, file), 'utf8')));
const TABLE_GROUNDS = [...new Set(SHEETS.flatMap((css) => [...css.matchAll(/--table-bg:\s*var\((--[\w-]+)\)/g)].map((m) => m[1])))];
const ROW_HOVER_RULES = SHEETS.flatMap((css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)])
  .filter(([, selector]) => splitSelectorList(selector).some((part) => /\.ui-table.*\btr\b.*:hover.*> :is\(td, th\)$/s.test(part.trim())))
  .map(([, , body]) => body);
const ROW_HOVER_FILLS = [...new Set(ROW_HOVER_RULES
  .flatMap((body) => [...body.matchAll(/background(?:-color)?:\s*var\((--[\w-]+)\)/g)].map((m) => m[1])))];
const HEAT_GROUNDS = [...new Set([...TABLE_GROUNDS, ...ROW_HOVER_FILLS])];

const heatPairs = (theme, vars = tokensFor(theme)) => Object.keys(HEAT_SHARES).flatMap((step) => HEAT_GROUNDS.map((ground) => {
  const [ink, tint, flat] = ['--text', step, ground].map((name) => colourOf(`var(${name})`, vars));
  return { on: `${theme} ${step} over ${ground}`, ratio: Math.min(...Object.values(MODELS).map((paint) => ratio(ink, paint(tint, flat)))) };
}));
const heatShort = (pairs) => pairs.filter((p) => !(p.ratio >= AA_TEXT)).map((p) => `${p.on} ${p.ratio.toFixed(2)}:1`);

test('each palette block mixes the three month tints from its own teal, at the shares the owner chose', () => {
  assert.equal(PALETTE_BLOCKS.length, 2, 'the dark and the light palette block were not both found');
  for (const [, selector, body] of PALETTE_BLOCKS) {
    const steps = Object.fromEntries([...body.matchAll(/(--heat-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]));
    assert.deepEqual(steps, Object.fromEntries(Object.entries(HEAT_SHARES)
      .map(([name, share]) => [name, `color-mix(in srgb, var(--chart-accent-soft) ${share}, transparent)`])), selector.trim());
  }
});

for (const theme of THEMES) {
  test(`--text clears WCAG AA on each month tint, on each table ground and row hover fill — ${theme}`, () => {
    assert.deepEqual([...TABLE_GROUNDS].sort(), ['--bg', '--confirm-surface', '--drawer-surface', '--surface', '--surface-2'],
      'the table grounds changed: check that the month tints are measured on each one');
    assert.deepEqual([...ROW_HOVER_FILLS].sort(), ['--selected-fill', '--surface', '--surface-2', '--surface-3'],
      'the row hover fills changed: check that the month tints are measured on each one');
    const pairs = heatPairs(theme);
    assert.equal(pairs.length, 21, 'three steps on seven grounds were not all measured');
    assert.deepEqual(heatShort(pairs), [], 'an amount on a month tint is under the floor');
    const asInk = new Map([...tokensFor(theme), ...Object.keys(HEAT_SHARES).map((step) => [step, 'var(--text)'])]);
    assert.equal(heatShort(heatPairs(theme, asInk)).length, pairs.length, 'a tint in the ink of the amount was not refused');
  });
}

test('no row hover rule takes the box shadow that paints a month tint', () => {
  assert.deepEqual(ROW_HOVER_RULES.filter((body) => /box-shadow/.test(body)), []);
});

test('a month tint at the full teal is refused in dark', () => {
  const full = new Map([...tokensFor('dark'), ['--heat-3', 'var(--chart-accent-soft)']]);
  assert.equal(heatShort(heatPairs('dark', full)).length, HEAT_GROUNDS.length);
});

// ---- anti-vacuity: a derivation that matches nothing passes everything ----

test('every exemption still names something real, and says why in a sentence', () => {
  const measured = new Map(
    CELLS.flatMap(pairsOf).map((p) => [keyOf(p), p.ratio]),
  );
  const stale = EXEMPT.map(keyOf).filter((k) => !(measured.get(k) < AA_TEXT));
  assert.deepEqual(
    stale,
    [],
    `\n${stale.join('\n')}\n\nEXEMPT names a pair that no longer fails — either it was fixed and the `
    + 'entry should go, or a token moved and the entry now excuses a pair nobody looked at. An '
    + 'exemption that stops matching is a hole in the gate, so it fails here rather than passing quietly.',
  );

  // The same rot, one level up: an excused GROUND that the sweep no longer
  // finds is excusing nothing, and the surface it was written for is either
  // renamed and now silently measured, or gone and the entry is a fossil.
  const orphaned = EXEMPT_GROUNDS.map((e) => e.ground).filter((g) => !CANDIDATE_GROUNDS.includes(g));
  assert.deepEqual(
    orphaned,
    [],
    `\n${orphaned.join('\n')}\n\nEXEMPT_GROUNDS excuses a property the token-file sweep does not `
    + 'find. Either it was renamed — in which case the reason written on it now applies to a name '
    + 'nobody excused — or it left the token files and the entry should go with it.',
  );

  for (const e of EXEMPT) {
    assert.ok(e.why && e.why.length > 120, `the ${keyOf(e)} exemption has no real reason written on it`);
  }
  for (const e of EXEMPT_GROUNDS) {
    assert.ok(
      e.why && e.why.length > 120,
      `the ${e.ground} ground exemption has no real reason written on it. A ground is dropped from `
      + 'this gate only on an argument about what the kit paints, and the argument has to be here.',
    );
  }
});

test('the accent gate actually measures something', () => {
  assert.ok(
    DECLARED.length >= 3,
    `only ${DECLARED.length} accent(s) were derived from src/tokens/accents.css. A renamed attribute `
    + 'would make every assertion above pass by matching nothing, which is the failure this guards.',
  );
  // Not asserted here: `CELLS.length === THEMES.length * ACCENTS.length`. CELLS
  // is built as exactly that product one screen up, so the equality restates its
  // own definition and cannot fail — the same shape as the mirror check's old
  // comparison count, which went one commit earlier. An assertion whose two
  // sides are the same expression is not a guard, and leaving one in a file
  // about vacuity teaches the wrong lesson. What makes the matrix real is that
  // the accents are derived and their count is pinned, below.
  assert.equal(
    [...ACCENTS_CSS.matchAll(/--accent\s*:/g)].length,
    DECLARED.length * THEMES.length,
    'accents.css declares a different number of --accent values than the cells derived from it',
  );

  // The candidate sweep, pinned exactly rather than as a floor — this one
  // number does both jobs. Below it, a broken SURFACE_NAME or a renamed :root
  // block empties the sweep and every ground assertion would pass by measuring
  // nothing. Above it, a surface has joined the token files, and the point of
  // discovering candidates is that a person then decides which kind it is
  // instead of it landing in nobody's list. Bumping this number IS that
  // decision, so it is deliberately not automatic.
  // 8 since #451 added --field-bg: a field's ground, which is an ALIAS — --surface-2 in
  // dark, --bg in light, both of them already on this list. It is left measured rather
  // than excused because the accent IS read on a field: the caret takes --accent on
  // exactly this ground (the focus ring does too), and an alias that is re-pointed one theme at a
  // time is the kind that should be measured rather than trusted to its target.
  // 11 since #537 added --code-bg, the surface an inline code chip paints, and the two
  // pairs that re-point it: --table-code-bg for a table and --wash-code-bg for a
  // translucent wash. All three are aliases of grounds already on this list, and all three
  // are re-pointed per container and per theme — the --field-bg case exactly — so they are
  // measured for the same reason rather than excused. The accent is read on a chip: a
  // `code` run inside a link takes --accent, and the focus ring's gap is the chip's own
  // paint.
  // 12 since #902 added --inverse-bg, the selection bar's ground. It is excused above, because
  // the page accent is never read on it, and its own pairs are measured by the inverse tests.
  assert.equal(
    CANDIDATE_GROUNDS.length, 12,
    `the token-file sweep found ${CANDIDATE_GROUNDS.length} candidate ground(s) `
    + `(${CANDIDATE_GROUNDS.join(', ')}), not 12. If a surface was added, decide whether the accent `
    + 'is ever read on it: leave it measured, or write it into EXEMPT_GROUNDS with a reason. Then '
    + 'move this number. If a surface left, move it too. If it went to zero, SURFACE_NAME or the '
    + ':root sweep is broken and this gate was about to measure nothing.',
  );
  assert.ok(GROUNDS.length > 0, 'every candidate ground has been excused, so nothing is measured');

  const inks = new Set();
  for (const cell of CELLS) {
    const vars = tokensFor(cell.theme, cell.accent);
    const colour = (name) => parseColour(substitute(`var(${name})`, vars));
    const glow = colour('--glow-purple');
    assert.ok(glow && glow[3] > 0 && glow[3] < 1, `--glow-purple (${cell.theme} ${cell.accent}) is not a wash`);

    // The INK has to be opaque too, and this is the assertion that was missing.
    // ratio() reads the rgb it is handed and ignores alpha, so a translucent
    // --accent would be measured as the colour it is not: every flat pair would
    // report the ratio of a solid ink the browser never paints, and report it
    // as a pass. The washed pairs would catch it — they composite the ink — but
    // silently, by failing for a reason nobody would connect to the alpha.
    const ink = colour('--accent');
    assert.ok(ink, `--accent (${cell.theme} ${cell.accent}) resolved to no colour`);
    assert.equal(
      ink[3], 1,
      `--accent (${cell.theme} ${cell.accent}) is not opaque. Every flat pair in this file is `
      + 'measured as though it were, so a translucent accent is judged as a colour the kit does '
      + 'not paint. A wash belongs in --glow-purple; --accent is ink.',
    );

    for (const ground of GROUNDS) {
      const flat = colour(ground);
      assert.ok(flat, `${ground} (${cell.theme} ${cell.accent}) resolved to no colour`);
      assert.equal(flat[3], 1, `${ground} (${cell.theme} ${cell.accent}) is not opaque, so it cannot be a ground`);
    }
    const pairs = pairsOf(cell);
    assert.equal(
      pairs.length, GROUNDS.length + WASHED_GROUNDS.length,
      `${cell.theme} ${cell.accent} produced the wrong pair count`,
    );
    assert.deepEqual(
      pairs.filter((p) => p.washed).map((p) => p.ground), WASHED_GROUNDS,
      `${cell.theme} ${cell.accent} is judged on the wash over a different set of grounds than `
      + 'WASHED_GROUNDS names. The exclusion of --surface-3 is a rule about where the kit paints '
      + 'the wash, stated in this file\'s header and argued in the ADR it points at — it must not '
      + 'become an accident of the loop.',
    );
    for (const p of pairs) assert.ok(Number.isFinite(p.ratio) && p.ratio > 1, `${keyOf(p)} produced no real ratio`);
    inks.add(String(colour('--accent')));
  }

  // Six of the eight cells override the default; if they resolved alike, this
  // gate would be measuring tokens.css eight times over.
  assert.ok(inks.size >= 6, `the eight cells resolved only ${inks.size} distinct --accent value(s)`);

  // The two composite models have to actually be two. Held the same function
  // twice, every "clears in both" above would be one claim wearing two names,
  // and the min over them would be a min over nothing.
  assert.equal(Object.keys(MODELS).length, 2, 'a washed pair is judged on two composite models');
  const spreads = CELLS.flatMap(pairsOf).filter((p) => p.byModel)
    .map((p) => Math.max(...Object.values(p.byModel)) - Math.min(...Object.values(p.byModel)));
  const widest = Math.max(...spreads);
  assert.ok(
    widest > 0,
    'the two composite models agreed exactly on all 32 washed pairs, which no two different '
    + 'models do — MODELS is holding one model twice',
  );
  assert.ok(
    widest < 0.05,
    `the composite models now disagree by ${widest.toFixed(3)} on some pair. The comment on MODELS `
    + 'says a few hundredths and reads their agreement as the reason neither has to be the browser; '
    + 'a wider gap means that argument needs re-making, not re-pinning.',
  );
});

// ---- the accent surface this gate would otherwise not see ------------------

/**
 * The accent family: every custom property a [data-accent] block declares.
 *
 * Derived from accents.css rather than listed, so a token that joins the family
 * is demanded of the story the day it is declared, and a token that leaves it
 * stops being demanded without an edit here. Comments are stripped first —
 * several of them quote token names, and a quoted name is not a declaration.
 */
const FAMILY = [...new Set(
  [...ACCENTS_CSS.replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/\[data-accent="[\w-]+"\][^{]*\{([^}]*)\}/g)]
    .flatMap(([, body]) => [...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])),
)];

/** The accent a panel of the sub-theme story stands for. Nebula is that page's
 *  name for the default accent; every other panel is named for the attribute
 *  value itself. The mapping is asserted to cover the matrix exactly, so a
 *  rename on either side fails rather than quietly measuring seven cells. */
const accentOf = (panel) => (panel.toLowerCase() === 'nebula' ? 'default' : panel.toLowerCase());

/** A CSS value reduced to what it paints: colours become numbers, so `#fff` and
 *  `rgb(255,255,255)` and `#FFFFFF` are one value, and whitespace decides
 *  nothing. Anything that is not a colour survives as text, which is what makes
 *  `0 0 0 3px …` in --ring comparable at all. */
const canonical = (value) => String(value)
  .replace(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi, (c) => {
    const p = parseColour(c);
    return p ? `rgba(${p.slice(0, 3).map(Math.round).join(',')},${Number(p[3]).toFixed(3)})` : c;
  })
  .replace(/\s+/g, ' ')
  .trim();

/** What accentVars() actually writes onto a panel, as declared. Both sides of
 *  the comparison are derived: this one from the story's own renderer, the other
 *  from the token files — neither is restated here. */
const declarationsOf = (css) => new Map(css.split(';').map((d) => {
  const i = d.indexOf(':');
  return [d.slice(0, i).trim(), d.slice(i + 1).trim()];
}));

test('the sub-theme story paints the accent tokens it claims to mirror', () => {
  assert.ok(
    FAMILY.length >= 8,
    `only ${FAMILY.length} accent-family propert(ies) were derived from src/tokens/accents.css. `
    + 'A renamed attribute would empty this list and let the story claim anything.',
  );
  assert.deepEqual(
    Object.keys(PANELS).map(accentOf).sort(), [...ACCENTS].sort(),
    'the sub-theme story\'s panels are not the accents accents.css declares. Either an accent was '
    + 'added or renamed and the story never followed, or a panel was renamed and now stands for no '
    + 'accent — in which case its literals would be compared against nothing.',
  );

  const drift = [];
  for (const [panel, byTheme] of Object.entries(PANELS)) {
    for (const theme of THEMES) {
      const vars = tokensFor(theme, accentOf(panel));
      const declared = declarationsOf(accentVars(byTheme[theme]));
      // This is also what makes the walk below exhaustive: the key set is
      // pinned to FAMILY per panel, so every panel contributes every property.
      // A separate count of the comparisons would only restate that.
      assert.deepEqual(
        [...declared.keys()].sort(), [...FAMILY].sort(),
        `the ${theme} ${panel} panel does not paint the accent family accents.css declares. A `
        + 'property the panel leaves out is one the preview inherits from the toolbar theme instead '
        + 'of showing; one it invents belongs to no token.',
      );
      for (const [property, painted] of declared) {
        const token = vars.get(property);
        const shipped = token == null ? null : canonical(substitute(token, vars));
        if (shipped !== canonical(painted)) {
          drift.push(`${theme} ${panel} ${property}: the story paints ${painted}, the kit ships `
            + `${token == null ? 'nothing' : substitute(token, vars)}`);
        }
      }
    }
  }
  assert.deepEqual(
    drift,
    [],
    `\n${drift.join('\n')}\n\nstories/foundations/sub-themes.js hand-copies the accent `
    + 'family so each preview panel is self-contained, and a hand-copied value goes stale the next '
    + 'time a token moves. The page\'s whole subject is what each accent\'s tokens are, so a stale '
    + 'literal is the page stating something the kit does not ship. Fix the table, not this test.',
  );
});
