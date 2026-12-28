/* Rule: a surface casts a shadow only to say it is HIGHER, and the only shadows it
 * may cast are the three rungs of the ladder — `--elev-rest` under a card,
 * `--elev-rail` sideways off the rail, `--elev-drop` under a floating surface.
 * Dark climbs only the last and holds the other two at the transparent shadow, so
 * dark still casts nothing below the floating step. Light climbs all three, each
 * faint and short, and draws one line at each level. A line that divides two regions
 * of ONE surface — a card's rows, a table's rules, the rail's head band, the topbar —
 * is not a level and stays a line in both themes.
 * Decided on #490 round t3, and the light line on #730. The ledger of what this does
 * not reach is below the imports.
 *
 * Subjects are discovered: every `box-shadow` in every sheet `src/index.css`
 * imports. Each is read per theme with the token files substituted in, because
 * the property name decides nothing — a ring, a glow and a drop are all written
 * `box-shadow`, and only a layer's geometry says which it is.
 *
 * why: docs/foundations.md#elevation
 * Check every shadow layer, including resolved custom properties.
 * Discover subjects from source and check the coverage count.
 */
import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STYLE_FILES, TOKEN_FILES, tokensFor, declarationsFor, winnersOf, substitute, parseColour, colourOf, composite, ratio } from './lib/contrast.js';
import { boxShadowsIn, customPropertiesIn, layersOf, isCast, geometryOf, inkOf, resolutionsOf, dropOffences, dropShapeOffence, reachesTrailingSide, TREATMENT_DROP, LADDER, LADDER_LAYERS, FLAT } from '../scripts/lib/box-shadow.js';
import { splitSelectorList } from '../scripts/lib/selector-list.js';

const root = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const read = (p) => readFileSync(root(p), 'utf8');
const THEMES = ['dark', 'light'];

/* The floating treatment, as a surface writes it. Two layers and not one token,
 * because a var() inside a custom property is substituted on the element that
 * DECLARES it: an --elev-edge read inside a :root token resolves at :root, and
 * every component that re-points it writes a dead declaration. #314 found five.
 * why: docs/foundations.md#elevation */
const TREATMENT_LINE = 'inset 0 0 0 1px var(--elev-edge, var(--float-edge-inner))';
/* TREATMENT_DROP — `var(--elev-drop)` — comes from the reader, which also holds
 * the two rules that read the layer rather than counting its spelling. */
/* State what this test cannot measure.
 *
 * WHAT THIS GATE DOES NOT REACH:
 *  - `filter: drop-shadow()`. Two ship, both zero-offset glows of a signal
 *    colour; one with an offset would pass here unread.
 *  - A shadow arriving from markup — an inline `style=`, or a consumer's sheet.
 *  - Whether a surface that SHOULD float took the treatment. The rule is
 *    one-directional; a panel that quietly loses it is caught by the count — but
 *    a SWAP is not: a card gaining the treatment while a panel loses it leaves
 *    both counts where they are, and only the cast test catches the card.
 *  - A cast that appears only when two custom properties take non-winning values
 *    at the same time. Each name is tried against every value the kit gives it,
 *    one name at a time, against the cascade's winner for the rest.
 *  - A --elev-drop re-pointed on a component's OWN element — not at :root — to
 *    the token's exact geometry with a heavier alpha. The drop's ink is floored
 *    against what the review page measured, and the floor is read off the
 *    palette's token; nothing caps the alpha a re-pointing could spend.
 *  - The rendered result. The contrast ratios here — the two lines, the drop, and
 *    --muted at AA on a raised surface — are arithmetic over flat colours, and a
 *    blurred penumbra is not one, so the drop is scored at its CORE.
 *  - The React workspace, gated over this same reader in
 *    react/src/elevation.test.ts.
 *  - Whether a rung is RENDERED as wide as its token claims. Every ratio here is
 *    arithmetic over flat colours; a blurred penumbra is not one, so each rung is
 *    scored at its CORE and the rendered width is evidence, not a gate.
 *  - Which surfaces are levels. The gate holds the shape of the three rungs and
 *    the count of the declarations that read them; it cannot say that a divider
 *    inside a card should have stayed a line.
 */


/** Every box-shadow the kit's own stylesheets declare, with its file. */
const sweep = STYLE_FILES.flatMap((file) =>
  boxShadowsIn(read(file)).map((d) => ({ ...d, file })));

// Asserted so coverage cannot shrink to zero and stay green. Moving it means
// reviewing each added or removed declaration. 49 -> 50: the focus ring a link
// inside a table now takes, which was the browser's own outline before #510.
test('the sweep sees every box-shadow the kit ships', () => {
  // 50 before #482: 46, plus the three `box-shadow: none` rules #429 PR 3.9 wrote
  // to drop the hairline from a collapsed rail's active row — no layers, nothing
  // floats — plus the table-cell link's ring from #510. #482 gave the shared ring
  // to the eighteen kit controls that had no focus rule at all. Seventeen write
  // `box-shadow: var(--ring)` — the last of them `.vopt`, the version switcher's
  // rows, which #487's re-review found still taking the browser's outline; the
  // dropdown panel composes the ring with the floating treatment it already
  // carries, so taking focus does not drop its edge and its drop. All eighteen
  // are the composed indicator, not a cast shadow. 68 -> 73: the two rungs #490
  // adds, under a card and sideways off the rail, where both drew a hairline and
  // cast nothing before, plus the three surfaces it puts on the floating step —
  // the auth card, the success panel and the feedback composer. The eleven
  // floating declarations it rewrites to read --float-edge-inner instead of
  // --border are rewritten in place and move no count. 73 -> 75: the ring a
// Snippet's card now draws for its focused code region, and the `box-shadow:
// none` that takes it off the `<pre>` it used to paint square. 75 -> 74: #531 gave the
// kit's seven scroll regions one indicator between them, and it is an OUTLINE rather
// than a shadow — an inset shadow is painted under a box's own children, so a table
// scrolled sideways under one erases the band. Six of the seven never had a shadow
// rule; the scrolling table wrapper did, and that is the one this number lost.
// The focus ring uses an outline. The rail uses a selection fill without a shadow.
// These changes leave 21 shadow declarations for elevation and decoration. #587 moved the
// `a` element onto the shared ring rule and removed table.css's own copy, but both already
// wrote an outline rather than a box-shadow after #578, so this sweep is unaffected.
// 21 -> 22: the pinned column's scroll shade, #736.
// 22 -> 23: #736's viewer sheet rests on its stage with the card's own rung.
// 23 -> 22: the pinned column drops its scroll shade, #770.
// 22 -> 23: a selected Segmented pill's flat 1px accent edge, no drop, #832.
// 23 -> 25: that edge taken off a disabled pill and an underline tab, #832.
// 25 -> 26: #850 gives the light Segmented track its inset --control-edge. The light
// card drops its own --elev-rest read to `none` (it is a grouping of space now); #850's
// review restored the dark card's cast, so the rung count below moves 2 -> 1 -> 2.
// 26 -> 27: the dark card's cast is back, and the light card's `none` sits beside it.
// 27 -> 28: #850's .ui-float-bar paints the floating treatment (line and drop).
// 28 -> 29: a neutral Segmented pill's chosen fill drops the accent edge, #867. The accent
// edge now lives on the opt-in accent form, so the count is unchanged.
// 29 -> 31: #866's movable card rests on --elev-rest in both themes, and its held form,
// the empty source slot, drops it to `none`.
// 31 -> 27: #979 draws a tile's edge as its border, so the strip's light track edge, the
// accent tile's inset edge and the two `box-shadow: none` that took the edge off went.
// 27 -> 29: #987's soft card drops the cast to `none`, and its raised card rests on --elev-rest.
// 29 -> 25: #1009 removes the feedback widget's three and the accent swatch's band.
// 25 -> 26: a hovered link card casts --elev-hover at once, and no longer lifts, #1063.
// 29 -> 30: #1242's off switch track on a dark surface takes a 1px inset muted edge.
  assert.equal(sweep.length, 30,
    `the kit's stylesheets declare ${sweep.length} box-shadow rules, not the pinned 30. `
    + 'Adding or removing one is fine — move the number, and check the new declaration '
    + 'against docs/foundations.md#elevation.');
  assert.ok(new Set(sweep.map((d) => d.file)).size >= 8,
    'the sweep collapsed onto a handful of files — STYLE_FILES is probably not resolving');
});

/* The cascade this workspace judges a layer against: every value the kit gives
 * every name, so a cast written behind a redeclared custom property cannot walk
 * past the sweep. The resolver itself lives beside the reader in
 * scripts/lib/box-shadow.js, where react/src/elevation.test.ts reads it too.
 * Check every shadow layer, including resolved custom properties. */
const cascadeFor = (theme) =>
  ({ vars: tokensFor(theme), decls: declarationsFor(theme), substitute });

/* A raw layer is substituted on its own, so provenance survives: a layer that
 * resolves to a cast shadow has to be `var(--elev-drop)`, not merely contain ink
 * that looks like it. */
/** Every cast in `sweep`, bucketed by the rung it reads — and everything that
 *  casts without reading one. Shared by the rule and by the mutation below, so
 *  the proof of rejection runs the same walk the rule does. */
/** The one cast that shows a state and not a level: a hovered link card (#1063). It is not a
 *  rung, so it is counted on its own and its values are read in src/styles/press.test.js. */
const HOVER_LAYER = 'var(--elev-hover)';
const castWalk = (sweeps) => {
  const offences = [];
  const rungs = new Map(LADDER_LAYERS.map((layer) => [layer, 0]));
  rungs.set(HOVER_LAYER, 0);
  for (const theme of THEMES) {
    const cascade = cascadeFor(theme);
    for (const d of sweeps) {
      for (const raw of layersOf(d.value)) {
        if (rungs.has(raw)) { rungs.set(raw, rungs.get(raw) + 1); continue; }
        // No exception for the focus band: it is an `outline` since #578, so a layer
        // of a box-shadow list that glows is a cast shadow and nothing else.
        const casts = resolutionsOf(raw, cascade).some((v) => layersOf(v).some(isCast));
        if (!casts) continue;
        offences.push(`${d.file}:${d.line} (${theme})  ${d.selector} { box-shadow: … ${raw} … }`);
      }
    }
  }
  return { offences, rungs };
};

test('the only cast shadow under src/ is a rung of the ladder', () => {
  const { offences, rungs } = castWalk(sweep);
  assert.deepStrictEqual(offences, [],
    'a cast shadow that is not a rung of the ladder. A surface casts only to say it is '
    + 'higher, and only --elev-rest, --elev-rail and --elev-drop say it, bar the hover of a link card:\n  '
    + offences.join('\n  '));
  // Both themes are walked, so each declaration is counted twice. The drop is read by
  // the 13 floating surfaces, and by nothing else: until #578 four of them restated it
  // in their own focus rule, because the band was a layer of the same box-shadow list
  // and writing the band alone dropped the panel's edge and its drop for as long as it
  // held focus. The band is an outline now, so a focused panel keeps the rung it rests
  // on without saying so twice — which is also why #531's scroll regions never needed
  // such a rule from the surfaces around them.
  const got = Object.fromEntries([...rungs].map(([layer, n]) => [layer, n / THEMES.length]));
  assert.deepStrictEqual(got, {
    'var(--elev-rest)': 5,   // .ui-card (dark), .ui-card__page, .ui-card--movable (#866), .ui-card--raised (#987) and .ui-callout--banner
    'var(--elev-rail)': 1,   // .ui-app__rail
    'var(--elev-drop)': 14,  // the floating surfaces, each saying it once
    'var(--elev-hover)': 1,  // .ui-card--interactive:hover, a state and not a level (#1063)
  }, 'the ladder\'s declarations moved. If a surface dropped its rung, put it back; if one '
    + 'was added, move the number and check it against docs/foundations.md#elevation.');
});

/* Proof of rejection, on the same walk: a card that lifts itself with a cast of
 * its own rather than reading a rung is the thing this rule is against, and the
 * pair is what proves the walk sees it — the mutation is refused, and the same
 * sweep without it is clean. */
test('a cast that is not a rung is refused', () => {
  const planted = { file: 'src/styles/planted.css', line: 1, selector: '.ui-card',
    value: '0 18px 40px -8px rgba(0,0,0,0.45)' };
  const caught = castWalk([...sweep, planted]).offences;
  assert.deepStrictEqual(caught, THEMES.map((theme) =>
    `${planted.file}:${planted.line} (${theme})  ${planted.selector} { box-shadow: … ${planted.value} … }`));
  assert.deepStrictEqual(castWalk(sweep).offences, [],
    'the same sweep without the mutation is clean — without this half the case proves nothing');
});


test('nothing under src/ reads a deprecated --shadow-* token', () => {
  const dead = ['--shadow-sm', '--shadow-md', '--shadow-lg', '--shadow-seg', '--shadow-card'];
  const offences = [];
  for (const file of ['src/index.css', ...STYLE_FILES]) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const name of dead) {
      if (css.includes(`var(${name}`)) offences.push(`${file} reads var(${name})`);
    }
  }
  assert.deepStrictEqual(offences, [],
    'the five deprecated shadow tokens are published for consumers and resolve to the '
    + 'transparent shadow in both themes. A kit rule reading one paints nothing and says '
    + 'it meant to cast:\n  ' + offences.join('\n  '));
  for (const theme of THEMES) {
    const vars = tokensFor(theme);
    for (const name of dead) assert.equal(vars.get(name), '0 0 #0000', `${name} in ${theme}`);
  }
});

/* Every rung, in both themes: broad faint drops on one axis and nothing else, or
 * the transparent shadow for a rung this theme does not climb. Discovered from
 * LADDER rather than listed here, so a rung added to the reader is measured by
 * this case the moment it exists. */
test('every rung of the ladder is broad faint drops and nothing else', () => {
  let measured = 0;
  for (const theme of THEMES) {
    for (const { name, axis } of LADDER) {
      const raw = tokensFor(theme).get(name);
      assert.ok(raw, `${name} is missing in ${theme}`);
      // The same sentence a re-pointed rung is held to, so the palette's own value
      // and a component's cannot be judged by two different readings of "faint".
      assert.equal(dropShapeOffence(raw, axis), '', `${theme} ${name}: ${dropShapeOffence(raw, axis)}`);
      measured += 1;
    }
  }
  assert.equal(measured, THEMES.length * LADDER.length,
    'a rung went unmeasured — every rung is read in every theme');
});

/* The rule this issue is actually about, and the one a future palette edit is most
 * likely to break: a level is expressed by a line OR by a drop, and never by
 * neither. #284 took the card's shadow off and left the line; #295 took the line
 * off everything else and left the step; a theme that loses both at once is the
 * flat card both of those were complaining about. Each level is read through the
 * token the sheets actually paint, so a theme is judged on what it draws rather
 * than on a neutral it no longer uses. */
const LEVELS = [
  /* `trailing` — does this level EXPOSE the side its rung falls away from? A card and a
   * floating surface stand free and show all four; the rail is flush to the screen edge
   * and full height, so its left, top and bottom are off the screen and its right edge is
   * the only one a reader can see. That is why it casts on one axis. */
  { level: 'a card', edges: ['--card-edge'], rung: '--elev-rest', axis: 'y', trailing: true },
  { level: 'the rail', edges: ['--rail-edge'], rung: '--elev-rail', axis: 'x', trailing: false },
  { level: 'a floating surface', edges: ['--float-edge', '--float-edge-inner'], rung: '--elev-drop', axis: 'y', trailing: true },
];
const INVISIBLE = new Set(['transparent', 'rgba(0, 0, 0, 0)', 'rgba(0,0,0,0)', '#0000']);

test('every level draws a line or casts a drop, in both themes', () => {
  let measured = 0;
  for (const theme of THEMES) {
    const vars = tokensFor(theme);
    for (const { level, edges, rung } of LEVELS) {
      const lines = edges.map((name) => substitute(`var(${name})`, vars).trim());
      const drawn = lines.some((value) => !INVISIBLE.has(value));
      const cast = (vars.get(rung) ?? '').trim() !== FLAT;
      assert.ok(drawn || cast,
        `${theme}: ${level} draws no line (${edges.join(', ')} are all invisible) and casts no `
        + `drop (${rung} is the transparent shadow). That surface has nothing left to say it is `
        + 'a level — it is the flat card #284 and #295 were opened about.');
      measured += 1;
    }
  }
  assert.equal(measured, THEMES.length * LEVELS.length, 'a level went unmeasured');
});

/* #490 review, finding 1. A drop falls one way, so the side it falls AWAY from is the
 * one it can miss — and the first pass of this issue missed it: --elev-rest was
 * `0 10px 22px -14px`, whose trailing reach is 11 - 24 = -13, clipped thirteen pixels
 * inside the card. The top edge had nothing at all, while Artur's reference marks its
 * card on all four sides. A level that still draws a line can afford a directional rung,
 * because the line marks every side; a level carried by the rung alone cannot. */
test('a level carried by its rung alone marks every side it exposes', () => {
  let measured = 0;
  for (const theme of THEMES) {
    const vars = tokensFor(theme);
    for (const { level, edges, rung, axis, trailing } of LEVELS) {
      const lines = edges.map((name) => substitute(`var(${name})`, vars).trim());
      if (lines.some((value) => !INVISIBLE.has(value))) continue; // a line marks every side
      if (!trailing) continue;                                    // no such side to mark
      measured += 1;
      assert.ok(reachesTrailingSide(vars.get(rung) ?? '', axis),
        `${theme}: ${level} draws no line, and ${rung} never clears its own footprint on the `
        + `side it falls away from — blur/2 - (|spread| + offset) is negative in every layer. `
        + 'That edge gets nothing. Widen the blur, or bring the offset and the spread down.');
    }
  }
  assert.equal(measured, 0,
    `${measured} levels are carried by a rung alone, not the 0 the kit has: since #730 every `
    + 'level draws a line in both themes. If a theme dropped a line, this case has to be re-read.');
});

test('a rung clipped inside its own surface is refused', () => {
  // The value #490's first pass shipped, and the value #490 shipped after its review.
  assert.equal(reachesTrailingSide('0 10px 22px -14px color-mix(in srgb, #1e1e32 16%, transparent), '
    + '0 1px 3px -1px color-mix(in srgb, #1e1e32 7%, transparent)', 'y'), false,
    'the mutation does not reproduce the bare top edge the case above is against');
  assert.equal(reachesTrailingSide('0 2px 26px -3px color-mix(in srgb, #1e1e32 9%, transparent), '
    + '0 1px 3px -1px color-mix(in srgb, #1e1e32 7%, transparent)', 'y'), true,
    'a rung that clears its top edge is refused — the pair above has no positive half');
});

test('a level that loses both its line and its drop is refused', () => {
  const vars = new Map(tokensFor('light'));
  vars.set('--card-edge', 'transparent');
  vars.set('--elev-rest', FLAT);
  const lines = ['--card-edge'].map((name) => substitute(`var(${name})`, vars).trim());
  assert.ok(lines.every((value) => INVISIBLE.has(value)) && vars.get('--elev-rest').trim() === FLAT,
    'the mutation did not produce the state the case above refuses');
  // And the unmutated palette is not in that state, or the case proves nothing.
  const real = tokensFor('light');
  assert.notEqual(real.get('--elev-rest').trim(), FLAT,
    'light\'s card rung is the transparent shadow — the pair above has no positive half');
});

/* #314 round 3. `var(--elev-drop)` is the one layer the sweep above counts by
 * its spelling and never reads, because resolving it through isCast() would
 * report the kit's own shadow on all thirteen floating surfaces. The spelling is
 * not the value: the round-3 review wrote `:root { --elev-drop: 0 40px 80px
 * rgba(0,0,0,0.9) }` into src/styles/callout.css and both gates stayed green on
 * a tight dark cast. The layer is resolved here instead, against where the token
 * may be declared and what shape every value it reaches has to keep —
 * scripts/lib/box-shadow.js holds both, so the React gate reads the same two. */
test('the drop layer is read rather than counted', () => {
  const offences = THEMES.flatMap((theme) =>
    dropOffences(cascadeFor(theme), TOKEN_FILES).map((o) => `(${theme})  ${o}`));
  assert.deepStrictEqual(offences, [],
    'the drops are the kit\'s one shadow and the palette is where they are written. A sheet '
    + 'that re-points --elev-drop at :root changes what every floating surface casts, and a '
    + 'value that is not two broad faint drops is the cast this whole rule is against:\n  '
    + offences.join('\n  '));
});

/* The review's plant, pinned as a pair: the same sheet with and without it. The
 * cascade is built here rather than on disk so the case names the shape it
 * refuses — react/src/elevation.test.ts pins the other half from its workspace. */
test('#314 sees a sheet outside the palette re-point the drop at :root', () => {
  const withSheet = (css) => {
    const decls = new Map([...declarationsFor('dark')].map(([name, e]) => [name, [...e]]));
    for (const d of customPropertiesIn(css)) {
      if (!decls.has(d.name)) decls.set(d.name, []);
      decls.get(d.name).push({ file: 'src/styles/planted.css', selector: d.selector, root: false, value: d.value });
    }
    return { vars: winnersOf(decls), decls, substitute };
  };
  const planted = ':root { --elev-drop: 0 40px 80px rgba(0,0,0,0.9); }\n';

  // What the plant ADDS, so the case reads the same whether or not the tree it
  // borrows its cascade from is clean.
  const base = dropOffences(withSheet(''), TOKEN_FILES);
  const caught = dropOffences(withSheet(planted), TOKEN_FILES).filter((o) => !base.includes(o));
  assert.equal(caught.length, 2, `the plant was caught ${caught.length} times, expected 2:\n  `
    + caught.join('\n  '));
  // Where it is written, and what it resolves to. Both, because either alone
  // clears half the shape: a :root re-pointing that keeps the shape still moves
  // the kit's shadow, and a component's own re-pointing is not at :root at all.
  assert.match(caught[0], /^src\/styles\/planted\.css {2}:root \{ --elev-drop: 0 40px 80px rgba\(0,0,0,0\.9\) \}/);
  assert.match(caught[1], /^var\(--elev-drop\) resolves to "0 40px 80px rgba\(0,0,0,0\.9\)" — 1 layer/);
  assert.deepStrictEqual(base, [],
    'the same sheet without the plant is clean — without this half the case proves nothing');
});

/* #314 finding 1. A var() written inside a custom property is substituted at
 * computed-value time on the element that DECLARES it, so a hook read inside a
 * :root token is resolved once, at :root, and the already-literal string
 * inherits down. Every component that re-points that hook is writing a
 * declaration the browser ignores. The drawer's `--elev-edge: transparent` and
 * the three toasts' tints were all dead this way, and the drawer drew a 1px ring
 * across the top and bottom of a full-height panel — the exact thing its own
 * comment says it prevents.
 *
 * The rule is general and needs no list: a name a component sheet declares may
 * not be READ inside a :root token. */
test('a hook a component re-points is read at the call site, not inside a root token', () => {
  // Over the same reader as the sweep, so a name and the line it is written on
  // are found one way. #314 round 2 found this loop counting its own line from
  // the character after the previous semicolon, ten lines out past a comment.
  const declared = (files, keep) => new Set(files.flatMap((file) =>
    customPropertiesIn(read(file)).filter((d) => keep(d.selector)).map((d) => d.name)));
  // A hook: a name the palette never gives a value, so a read of it ALWAYS takes
  // the fallback unless the element itself sets it. --elev-edge is one.
  const palette = declared(TOKEN_FILES, () => true);
  const hooks = new Set([...declared(STYLE_FILES, (sel) => !sel.startsWith('@'))]
    .filter((name) => !palette.has(name)));

  const offences = [];
  for (const file of TOKEN_FILES) {
    for (const d of customPropertiesIn(read(file))) {
      if (!d.selector.startsWith(':root')) continue;
      for (const [, hook] of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
        if (!hooks.has(hook)) continue;
        offences.push(`${file}:${d.line}  ${d.name} reads var(${hook}), and ${hook} is a hook src/styles/ re-points`);
      }
    }
  }
  assert.deepStrictEqual(offences, [],
    'a :root token reads a hook a component re-points. CSS substitutes a var() inside a '
    + 'custom property on the element that DECLARES it, so this resolves at :root — always '
    + 'to the fallback — and every component override below it is dead. Compose the layer at '
    + 'the call site instead:\n  ' + offences.join('\n  '));
});

/* The other half of #314 finding 1: an override nothing reads. --elev-edge is
 * only worth writing on an element that also writes the inner line, so a
 * re-pointing has to reach a box-shadow declaration that can match the same
 * element. The drawer's `--elev-edge: transparent` failed this — it writes no
 * ring at all — and so would a toast modifier whose block stopped reading it. */

/** The classes an element matching this selector branch certainly carries: those
 *  in the last compound, plus the block each BEM modifier implies — this kit
 *  never writes `.ui-toast--soft` on something that is not also `.ui-toast`. */
const classesOf = (branch) => {
  const compound = branch.trim().split(/\s*[>+~]\s*|\s+/).filter(Boolean).at(-1) ?? '';
  const set = new Set();
  for (const [, name] of compound.replace(/:[\w-]+(\([^()]*\))?/g, '').matchAll(/\.([\w-]+)/g)) {
    set.add(name);
    const at = name.indexOf('--');
    if (at > 0) set.add(name.slice(0, at));
  }
  return set;
};
const subset = (a, b) => [...a].every((c) => b.has(c));
const canShareAnElement = (one, other) => splitSelectorList(one).some((a) => splitSelectorList(other).some((b) => {
  const [x, y] = [classesOf(a), classesOf(b)];
  return x.size > 0 && y.size > 0 && (subset(x, y) || subset(y, x));
}));

test('every re-pointing of the edge reaches a declaration that reads it', () => {
  const readers = sweep.filter((d) => d.value.includes('var(--elev-edge'));
  assert.ok(readers.length > 0, 'no box-shadow reads --elev-edge — the hook has no call site left');
  const offences = [];
  for (const entry of declarationsFor('dark').get('--elev-edge') ?? []) {
    if (entry.root) continue;
    if (readers.some((d) => canShareAnElement(entry.selector, d.selector))) continue;
    offences.push(`${entry.file}  ${entry.selector} { --elev-edge: ${entry.value} }`);
  }
  assert.deepStrictEqual(offences, [],
    '--elev-edge re-pointed on an element that writes no inner line, so nothing reads it. '
    + 'Either the surface should write the treatment, or the override is left over:\n  '
    + offences.join('\n  '));
});

/* The treatment is a pair, and the pair has an order: the inner line first, the
 * drops last, with the focus ring in front of both when there is one. Checked on
 * the declaration rather than on a token, because the declaration is now where
 * the composition happens. */
test('the inner line is written in front of the drops, at every call site', () => {
  for (const theme of THEMES) {
    const vars = tokensFor(theme);
    for (const d of sweep) {
      const layers = layersOf(d.value);
      const at = layers.indexOf(TREATMENT_DROP);
      if (at < 0) continue;
      const where = `${d.file}:${d.line} (${theme})  ${d.selector}`;
      assert.equal(at, layers.length - 1, `${where}: the drops are not the last layer — `
        + 'a layer behind them is painted behind the surface and under the drop');
      const lines = layers.slice(0, at).filter((l) => l !== 'var(--ring)');
      assert.ok(lines.length >= 1, `${where}: the drops with no inner line in front of them — `
        + 'the two-step edge is half the treatment');
      for (const one of lines.flatMap((l) => layersOf(substitute(l, vars)))) {
        assert.ok(/(^|\s)inset(\s|$)/.test(one),
          `${where}: "${one}" sits in front of the drops and is not inset`);
        const { x, y, blur, spread } = geometryOf(one);
        assert.ok(blur === 0 && Math.abs(spread) <= 1 && Math.abs(x) <= 1 && Math.abs(y) <= 1,
          `${where}: "${one}" is not a hairline — the inner half of the two-step edge is one pixel`);
      }
      // A ring drawn over the treatment would replace it; composed, it comes first.
      if (d.value.includes('var(--ring)')) assert.equal(layers[0], 'var(--ring)',
        `${where}: the focus ring is composed with the treatment, and it goes in front`);
    }
  }
});

/* The neutral call site is written the same way everywhere, so a surface that
 * wants its own inner line has one thing to re-point and the rest have none. */
test('a neutral floating surface writes the same inner line as the rest', () => {
  const writing = sweep.filter((d) => d.value.includes(TREATMENT_DROP));
  const odd = writing.filter((d) => !layersOf(d.value).includes(TREATMENT_LINE)
    && !d.value.includes('var(--drawer-line)'));
  assert.deepStrictEqual(odd.map((d) => `${d.file}:${d.line}  ${d.selector}`), [],
    `every floating surface but the drawer writes \`${TREATMENT_LINE}\`. The drawer is the one `
    + 'flush to a screen edge, so it draws its line in one direction instead of four.');
});

/* #490 review, finding 2. Three surfaces painted `background: var(--bg-elevated)` and
 * took the plain hairline instead of the floating treatment — .ui-auth__card, .ui-sx and
 * .ui-fbcomposer. While every light level was a weak hairline that was merely
 * inconsistent; once the rest of the ladder started casting, those three were the only
 * flat white rectangles left, and in light their `--border` on `--bg-elevated` measures
 * 1.047 — a line nobody can see.
 *
 * Nothing caught them: the cast walk counts declarations that DO read a rung, and the
 * LEVELS table reads tokens rather than components. So the subject is discovered from the
 * other end — the surface a sheet paints — and every rule that puts something on the
 * floating step has to carry the treatment that goes with it.
 *
 * WHAT THIS DOES NOT REACH: a step and a rung written in two rules on one element;
 * a surface reaching the step through a local alias (--confirm-surface, --cmdk-surface,
 * --ui-tip-bg, --drawer-surface — all four carry the rung, and the cast walk above would
 * catch one dropping it, but a NEW aliased surface with no rung would pass); and the
 * React workspace, swept by react/src/elevation.test.ts. */
const bodyShadow = (body) => ((/(^|;)\s*box-shadow\s*:([^;]*)/.exec(body) ?? [])[2] ?? '');
const ELEVATED = STYLE_FILES.flatMap((file) =>
  [...read(file).matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((m) => {
    const body = m[2].replace(/\/\*[\s\S]*?\*\//g, '');
    if (!/(^|;)\s*background\s*:[^;]*var\(\s*--bg-elevated\s*\)/.test(body)) return [];
    return [{ file, selector: m[1].trim().replace(/\s+/g, ' '), body }];
  }));

test('every surface painted on the floating step carries the floating treatment', () => {
  // 7 -> 6: #1009 removes the feedback composer.
  assert.equal(ELEVATED.length, 7,
    `${ELEVATED.length} rules paint background: var(--bg-elevated), not the pinned 7. `
    + 'A surface added to or removed from the floating step is fine — move the number, and '
    + 'check the new rule against docs/foundations.md#elevation.');
  const offences = ELEVATED
    .filter(({ body }) => !layersOf(bodyShadow(body)).includes(TREATMENT_DROP))
    .map((d) => `${d.file}  ${d.selector}`);
  assert.deepStrictEqual(offences, [],
    'a surface on the floating step that does not cast the floating rung. --bg-elevated is '
    + 'the step a surface takes BECAUSE it floats, and in light a white panel on a white card '
    + 'needs its line and its drop to say so:\n  '
    + offences.join('\n  '));
});

test('a surface put on the floating step without the rung is refused', () => {
  const planted = '.ui-planted { background: var(--bg-elevated); border: 1px solid var(--border); }';
  const found = [...planted.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => /(^|;)\s*background\s*:[^;]*var\(\s*--bg-elevated\s*\)/.test(m[2]));
  assert.equal(found.length, 1, 'the mutation is not seen by the sweep above');
  assert.ok(!layersOf(bodyShadow(found[0][2])).includes(TREATMENT_DROP),
    'the mutation carries the rung, so it proves nothing');
  // The positive half: the kit's own seven are all clean.
  assert.deepStrictEqual(
    ELEVATED.filter(({ body }) => !layersOf(bodyShadow(body)).includes(TREATMENT_DROP)), [],
    'the kit\'s own elevated surfaces do not all carry the rung');
});

/* dark's two numbers are the "a + b" row that #295's survey measured, which is
 * what the decision on #309 was taken against. light's are what the level
 * line and the drop of the pictures approved on #730 measure: one line, no inner line,
 * and a faint drop. The gate holds the floor, not the value: a treatment that measures
 * better is fine. */
const FLOOR = {
  dark: { edge: 1.64, inner: 1.30, drop: 1.20 },
  light: { edge: 1.37, inner: null, drop: 1.38 },
};

test('the floating treatment reads at least what the review page measured', () => {
  let twoLines = 0;
  let oneLine = 0;
  for (const theme of THEMES) {
    const vars = tokensFor(theme);
    const v = (name) => parseColour(substitute(`var(${name})`, vars));
    const card = v('--surface');
    const panel = v('--bg-elevated');

    /* Scored on the tokens the floating call sites actually paint, not on a neutral
     * the theme may have stopped reading. Every theme draws the outer line; the inner
     * line is dark's alone. */
    const outer = substitute('var(--float-edge)', vars).trim();
    const innerLine = substitute('var(--float-edge-inner)', vars).trim();
    assert.ok(!INVISIBLE.has(outer), `${theme}: the floating surface draws no outer line`);
    const edge = ratio(colourOf(outer, vars), card);
    assert.ok(edge >= FLOOR[theme].edge - 0.005,
      `${theme}: the outer line reads ${edge.toFixed(2)} on the card, under the ${FLOOR[theme].edge} `
      + 'the review measured');
    const drawsInner = !INVISIBLE.has(innerLine);
    assert.equal(drawsInner, FLOOR[theme].inner !== null,
      `${theme}: the inner line is ${drawsInner ? 'drawn' : 'invisible'} and the floor table says `
      + 'otherwise. Moving a theme between the two is the decision this gate exists to notice.');
    if (drawsInner) {
      twoLines += 1;
      const inner = ratio(colourOf(outer, vars), colourOf(innerLine, vars));
      assert.ok(inner >= FLOOR[theme].inner - 0.005,
        `${theme}: the two lines read ${inner.toFixed(2)} against each other, under ${FLOOR[theme].inner} — `
        + 'a two-step edge whose steps agree is one line drawn twice');
    } else {
      oneLine += 1;
    }

    // The drop's core: the first drop's ink, composited over the card at its own
    // alpha. The kit writes an alpha as a color-mix against `transparent`, which is
    // the one shape read here — a drop written any other way is refused rather than
    // guessed at, because a mis-read alpha would report a number nobody painted.
    const [far] = layersOf(vars.get('--elev-drop'));
    const mix = /^color-mix\(\s*in srgb\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*transparent\s*\)$/
      .exec(substitute(inkOf(far), vars));
    assert.ok(mix, `${theme}: the drop's ink is not color-mix(in srgb, <token> N%, transparent) — `
      + `it reads "${inkOf(far)}", and this gate will not guess at an alpha`);
    const ink = parseColour(mix[1]);
    assert.ok(ink, `${theme}: the drop's ink did not parse out of "${mix[1]}"`);
    const core = composite([ink[0], ink[1], ink[2], Number(mix[2]) / 100], card);
    const got = ratio(core, card);
    assert.ok(got >= FLOOR[theme].drop - 0.005,
      `${theme}: the drop core reads ${got.toFixed(2)} on the card, under the ${FLOOR[theme].drop} `
      + 'the review page measured. A drop that faint is the flat panel the issue was opened about');

    // The ladder is capped by ink: --muted is the faintest text a panel carries.
    for (const [name, bg] of [['--bg-elevated', panel], ['--surface-3', v('--surface-3')]]) {
      const m = ratio(v('--muted'), bg);
      assert.ok(m >= 4.5, `${theme}: --muted reads ${m.toFixed(2)} on ${name} — under AA`);
    }
  }
  // Both halves of the rule are exercised, so neither branch can rot unread.
  assert.equal(twoLines, 1, 'exactly one theme draws the two-step edge — dark');
  assert.equal(oneLine, 1, 'exactly one theme draws one line — light');
});
