/* Rule: below the phone step a coarse pointer gets 44x44 where the layout has
 * the room, nothing is drawn differently, and no control loses a tap it had.
 *
 * The source half runs in CI and reads src/styles/tap-zone.css. The browser
 * measurement is reported by hand in the pull request.
 *
 * Discover subjects from source and check the coverage count.
 * why: docs/foundations.md#a-tap-reaches-the-floor-below-the-phone-step
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TAP_MIN, TARGET_MIN, TAP_EXEMPT } from './guidelines/_accessibility-floor.js';
import { splitSelectorList } from '../scripts/lib/selector-list.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

const SHEET = 'src/styles/tap-zone.css';
const css = decomment(read(SHEET));

/* -- The source half -------------------------------------------------------- */

/* Every `--tap-*` this sheet reads, and what it resolves to. A clearance that
 * names a property nobody declares is not a smaller clearance: `var()` on an
 * undeclared custom property is invalid at computed-value time, so the whole
 * `height: min(…, calc(100% + var(--tap-clear-y)))` declaration is dropped and
 * the layer goes to `auto` — measured at 0 x 0 on the picker's page steps,
 * with every gate in this repository still green. */
const tapTokens = (sheet) => ({
  declared: new Set([...sheet.matchAll(/(--tap-[\w-]+)\s*:/g)].map((m) => m[1])),
  read: [...new Set([...sheet.matchAll(/var\(\s*(--tap-[\w-]+)/g)].map((m) => m[1]))],
});
/** The names a rule reads and the `:root` block never declares. */
const danglingIn = (sheet) => {
  const { declared, read } = tapTokens(sheet);
  return read.filter((name) => !declared.has(name)).sort();
};

test('every --tap-* a rule reads is a name this sheet declares', () => {
  const { declared, read } = tapTokens(css);
  assert.ok(
    read.length >= 4 && declared.size >= 4,
    `${SHEET} reads ${read.length} --tap-* names and declares ${declared.size}. A sweep that `
    + 'collapsed to a handful would pass over a dangling clearance and report the same green '
    + 'as one that checked them all.',
  );
  assert.deepEqual(
    danglingIn(css), [],
    `${SHEET} reads ${danglingIn(css).join(', ')} and declares no such property. A clearance `
    + 'whose name does not resolve does not fall back to a smaller zone — it takes the layer '
    + 'off the control entirely. Declare it in :root, or read the one that is there. Do not '
    + 'give the use site a fallback: that hides the break instead of catching it.',
  );
});

test('this gate rejects a clearance whose declaration was renamed', () => {
  // The likeliest way to break it: rename the :root end of a token and leave
  // the use sites, which every text assertion in this repository still passes.
  const renamed = css.replace(/(--tap-gap-bordered)(\s*:)/, '$1XX$2');
  assert.notEqual(
    renamed, css,
    `${SHEET} no longer declares --tap-gap-bordered, so this mutation changes nothing and `
    + 'proves nothing. Point it at a token the sheet does declare.',
  );
  assert.deepEqual(
    danglingIn(renamed), ['--tap-gap-bordered'],
    'The same reading that passes above has to come back with the dangling name once the '
    + 'declaration is renamed, or it is not holding the two ends together.',
  );
});

/* The arithmetic the clearance has to satisfy, rather than the number it
 * happens to be: a control drawn at the smallest mark with a 1px border
 * measures two less at its padding box, which is what the layer sizes
 * against, so the clearance has to carry it the rest of the way to the floor. */
test('the bordered clearance reaches the floor from a padding box', () => {
  const decl = /--tap-gap-bordered:\s*([^;]+);/.exec(css);
  assert.ok(
    decl,
    `${SHEET} declares no --tap-gap-bordered. The containers that raise a bordered control at `
    + `${TARGET_MIN} read it; without it their layers are dropped, not shrunk.`,
  );
  const resolved = Number(new Function(
    `return ${decl[1]
      .replace(/calc\(/g, '(')
      .replace(/var\(--tap-min\)/g, String(TAP_MIN))
      .replace(/var\(--tap-aa\)/g, String(TARGET_MIN))
      .replace(/px/g, '')}`,
  )());
  assert.ok(
    Number.isFinite(resolved),
    `${SHEET} writes --tap-gap-bordered as "${decl[1].trim()}", which this gate cannot resolve `
    + `from ${TAP_MIN} and ${TARGET_MIN} alone. Keep it an expression of the two floors.`,
  );
  // 100% on the layer is the padding box: the border box less its two borders.
  const paddingBox = TARGET_MIN - 2;
  assert.ok(
    paddingBox + resolved >= TAP_MIN,
    `${SHEET} resolves --tap-gap-bordered to ${resolved}px. A ${TARGET_MIN}px control with a `
    + `1px border measures ${paddingBox} at its padding box, so its layer stops at `
    + `${paddingBox + resolved} and never reaches ${TAP_MIN}.`,
  );
});

test('both floors are tokens, each written once', () => {
  const aa = css.match(/--tap-aa:\s*(\d+(?:\.\d+)?)px\s*;/);
  assert.ok(
    aa,
    `${SHEET} declares no --tap-aa. A zone is clamped by its container's clearance, so without `
    + 'a floor under the clamp the two layers this sheet RAISES can be taken below the target '
    + 'the kit already draws — measured at 22 on a checkbox, because `100%` on an absolutely '
    + 'positioned pseudo-element is the padding box and the box has a 1.5px border.',
  );
  assert.equal(
    Number(aa[1]), TARGET_MIN,
    `${SHEET} floors its layers at ${aa[1]}px and the Accessibility minimums page states `
    + `${TARGET_MIN} for WCAG 2.5.8. The lower floor is not this sheet's to move.`,
  );

  const declared = css.match(/--tap-min:\s*(\d+(?:\.\d+)?)px\s*;/);
  assert.ok(
    declared,
    `${SHEET} declares no --tap-min. The floor is the one number this sheet is about and `
    + 'it has to be nameable by a consumer who wants it somewhere else, so it is a custom '
    + 'property rather than a literal repeated at each use.',
  );
  assert.equal(
    Number(declared[1]), TAP_MIN,
    `${SHEET} declares --tap-min: ${declared[1]}px and the Accessibility minimums page states `
    + `${TAP_MIN}. Two numbers for one floor is the drift this gate exists to catch; move both `
    + 'or neither.',
  );

  // Every other px literal at the size of a target would be a second floor. A
  // media prelude is not one: a breakpoint is the one width a token cannot
  // express, and stories/breakpoints.test.js holds the list those come from.
  const strays = [...css
    .replace(/@media[^{]+\{/g, '')
    // The two token declarations themselves are where these numbers belong.
    .replace(/--tap-(?:min|aa):[^;]+;/g, '')
    .matchAll(/(\d+(?:\.\d+)?)px/g)]
    .map((m) => Number(m[1]))
    .filter((n) => n >= TARGET_MIN);
  assert.deepEqual(
    strays, [],
    `${SHEET} writes ${strays.join(', ')} as a bare px literal at target scale. A size that `
    + 'large in this sheet is a floor, and a third floor nobody named is how the other two '
    + 'stop being true. Use --tap-min or --tap-aa, or a spacing token for a clearance.',
  );
});

/* The one block with no width clause: the steps pager promises the floor on every touch
 * screen (docs/components/tables-and-figures.md#pagination). Each selector in it must name that pager, so no other
 * row grows a layer on a tablet. */
const TOUCH_ONLY = '.ui-pager--steps';
const queryProblems = (sheet) => [...sheet.matchAll(/@media\s*([^{]+)\{/g)].flatMap((m) => {
  const q = m[1].trim();
  if (!/\(pointer:\s*coarse\)/.test(q)) return [`"${q}" does not ask about the pointer`];
  if (/max-width:\s*560px/.test(q)) return [];
  const selectors = [...blockAt(sheet, m.index).matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((r) => splitSelectorList(r[1].trim()));
  if (!selectors.length) return [`"${q}" holds no rule`];
  return selectors.filter((sel) => !sel.startsWith(`${TOUCH_ONLY} `)).map((sel) => `"${q}" gives ${sel} a layer at every width`);
});

test('the query asks about the pointer as well as the width', () => {
  const queries = [...css.matchAll(/@media\s*([^{]+)\{/g)].map((m) => m[1].trim());
  assert.ok(queries.length > 0, `${SHEET} has no @media block, so the layer is live everywhere.`);
  assert.equal(queries.filter((q) => !/max-width:\s*560px/.test(q)).length, 1,
    `${SHEET} has one block with no width clause, for the steps pager.`);
  assert.deepEqual(
    queryProblems(css), [],
    `${SHEET} gates a layer on a query that a desktop window dragged narrow also matches, or on `
    + 'a tablet row the kit does not promise. A transparent layer is a hover surface too, so with '
    + 'a mouse the control lights up with the cursor 8px off it. A coarse pointer has no hover, '
    + 'so the clause that earns the layer is the clause that removes the side effect. The phone '
    + 'step is 560px — the list is in docs/foundations.md#breakpoints and '
    + 'stories/breakpoints.test.js holds it.',
  );
  // A tablet layer on another row is refused.
  const wider = css.replace('.ui-pager--steps .ui-pager__step::after', '.ui-pager--steps .ui-pager__step::after, .ui-tabs__tab::after');
  assert.notEqual(wider, css, 'the mutation did not apply');
  assert.deepEqual(queryProblems(wider), ['"(pointer: coarse)" gives .ui-tabs__tab::after a layer at every width']);
});

/** The selectors a `::after` layer is declared on, and the ones given a containing block. */
const listOf = (re) => {
  const m = css.match(re);
  if (!m) return [];
  return splitSelectorList(m[1]);
};
const carriers = listOf(/:where\(([^)]+)\)::after\s*\{/);
const positioned = listOf(/:where\(([^)]+)\)\s*\{\s*position:\s*relative;\s*\}/);

/** Every selector the kit's own stylesheets declare anything for. */
const kitCss = readdirSync(path.join(root, 'src/styles'))
  .filter((f) => f.endsWith('.css'))
  .map((f) => decomment(read(`src/styles/${f}`)))
  .join('\n');
const declares = (selector) => kitCss.includes(selector);

test('every family that carries a layer has something to hang it on', () => {
  assert.ok(
    carriers.length >= 8,
    `${SHEET} declares a layer on ${carriers.length} selectors. The sheet exists to reach a `
    + 'list of families; a list this short means the rule was read out of the wrong block and '
    + 'the gate below would pass over most of the kit.',
  );
  const RELATIVE = /position:\s*(relative|absolute|sticky|fixed)/;
  for (const sel of carriers) {
    if (positioned.includes(sel)) continue;
    // A `host > control` carrier measures against its host, which then has to be the box.
    const host = / ([.\w-]+) > [.\w-]+$/.exec(sel)?.[1];
    if (host && new RegExp(`\\${host} \\{[^}]*position:\\s*relative`).test(kitCss)) continue;
    // `.ui-check input` and friends are handled by their own rule; these are the
    // :where() carriers, each of which must already be a containing block.
    const block = kitCss.split(/(?=\n\S)/).filter((r) => r.trimStart().startsWith(`${sel} {`));
    assert.ok(
      block.some((r) => RELATIVE.test(r)),
      `${SHEET} hangs a layer on ${sel} without putting it in the containing-block list above, `
      + 'and no kit rule positions it either. An absolutely positioned layer then measures '
      + 'against whatever ancestor happens to be positioned — a card, a panel, the page — and '
      + 'lands somewhere else entirely. Add it to the :where(…) { position: relative } list, '
      + 'or take it off the carrier list.',
    );
  }
});

/**
 * Every rule in the sheet that declares a clearance or opens a gap, one entry
 * per SELECTOR — a group of nine written on nine lines is nine containers, and
 * a scan that only matched single selectors skipped every one of them. A compound
 * selector, such as `.ui-dropdown__item.has-parts`, is one container too.
 */
const containers = [...css.matchAll(/(?:^|\n)\s*((?:\.[\w-]+(?:\.[\w-]+)*(?:\s+\.?[\w-]+(?:\.[\w-]+)*)*)(?:\s*,\s*(?:\.[\w-]+(?:\.[\w-]+)*(?:\s+\.?[\w-]+(?:\.[\w-]+)*)*))*)\s*\{([^{}]*)\}/g)]
  .filter((m) => /--tap-clear|(?:^|[;\s])(?:(?:row-|column-)?gap|margin(?:-[\w-]+)?)\s*:/.test(m[2]))
  .flatMap((m) => splitSelectorList(m[1]).map((sel) => ({ selector: sel, body: m[2] })));

assert.ok(
  containers.length >= 14,
  `${SHEET} parsed ${containers.length} containers. The sheet opens or declares on more than `
  + 'that, so the scan has stopped seeing a shape it used to — a selector group written across '
  + 'several lines was invisible to the first version of this regex, and nine rules went '
  + 'unchecked.',
);

test('every clearance and every opened gap names a container the kit declares', () => {
  const clearances = containers.map((r) => r.selector);
  assert.ok(
    clearances.length >= 4,
    `${SHEET} declares ${clearances.length} container clearances. Each one is the gap a layout `
    + 'actually sets, and the sheet needs them wherever the kit packs controls closer than the '
    + 'default; finding almost none means the block was renamed and the clamp is no longer '
    + 'applied anywhere.',
  );
  for (const { selector, body } of containers) {
    assert.ok(
      declares(selector.split(/\s+/).pop()),
      `${SHEET} declares a clearance for ${selector}, which no stylesheet under src/styles/ `
      + 'mentions. A clearance on a selector nothing matches is a clamp that never runs, and '
      + 'the layer it was meant to hold back reaches a neighbour instead.',
    );
    // An opened gap has to outrank the component sheet that already set one.
    // Without `!important` it wins only while this sheet is read last, and the
    // React bundle ships it without the component sheets at all.
    const opened = body.match(/(^|[;\s])((?:row-|column-)?gap)\s*:([^;]*)/);
    if (opened) {
      assert.match(
        opened[3], /!important/,
        `${SHEET} opens ${opened[2]} on ${selector} without !important. The component sheet that `
        + 'already set a gap there wins whenever this one is not read last — and in the React '
        + 'bundle, which ships this sheet without the component sheets, the order is the '
        + "consumer's.",
      );
    }
  }
});

test('a container that opens a gap declares the clearance to match it', () => {
  for (const { selector, body } of containers) {
    const opened = body.match(/(?:^|[;\s])(?:row-|column-)?gap\s*:\s*var\(--tap-gap\)/);
    if (!opened) continue;
    assert.match(
      body, /--tap-clear-[xy]:\s*var\(--tap-gap\)/,
      `${SHEET} opens ${selector} to --tap-gap and does not tell the layers inside it. The gap `
      + 'is spent and the zone still stops where the old clearance put it, which is the spread '
      + 'without the reach it was for.',
    );
  }
});

/**
 * Every rule in the kit's own sheets that declares a pseudo-element, as
 * `.selector::which`. Read as text: the question is which sheet has already
 * SPOKEN FOR a pseudo-element, and a resolved cascade would not answer it.
 */
const kitPseudos = readdirSync(path.join(root, 'src/styles'))
  .filter((f) => f.endsWith('.css') && f !== path.basename(SHEET))
  .flatMap((f) => [...decomment(read(`src/styles/${f}`)).matchAll(/([^{}]+)\{/g)]
    .flatMap((m) => [...m[1].matchAll(/([.\w-]+)(::(?:before|after))/g)]
      .map((p) => ({ selector: p[1], pseudo: p[2], where: `src/styles/${f}` }))));

/**
 * The phone step, written the way every sheet and story writes it, so the scan
 * below and the sheet cannot disagree about which block is the phone one.
 */
const PHONE_STEP = '@media (max-width: 560px) and (pointer: coarse)';

/** Every .js file under stories/, so a specimen module counts as well as a story. */
const storyJs = readdirSync(path.join(root, 'stories'), { recursive: true })
  .map(String).filter((f) => f.endsWith('.js')).sort();

/** The text of one brace-balanced block, starting at the `{` after `from`. */
const blockAt = (text, from) => {
  const open = text.indexOf('{', from);
  if (open < 0) return '';
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return text.slice(open + 1, i);
  }
  return '';
};

/**
 * Containers a SPECIMEN declares the phone clearance on, as `{ selector, where }`.
 *
 * A story that packs the kit's controls closer than the kit's own rows has to
 * open its own room, and this sheet cannot do it for them: it may only name
 * classes the kit ships, which a specimen's own layout class is not. So the
 * specimen declares --tap-clear-x / --tap-clear-y at the phone step and the
 * browser half below holds it to the floor — the gap the review of #492 found,
 * where a green run said nothing about a new positive example whose switches
 * measured 44x26.
 *
 * Discovered, never listed, for the reason the story sweep is: a specimen that
 * opens its own room is measured the day it does.
 */
const storyContainers = storyJs.flatMap((rel) => {
  const text = decomment(read(`stories/${rel}`));
  const out = [];
  for (let at = text.indexOf(PHONE_STEP); at >= 0; at = text.indexOf(PHONE_STEP, at + 1)) {
    const body = blockAt(text, at + PHONE_STEP.length);
    for (const m of body.matchAll(/(?:^|[;{}\n])\s*([^{}@;]+?)\s*\{([^{}]*)\}/g)) {
      if (!/--tap-clear-[xy]\s*:/.test(m[2])) continue;
      for (const sel of splitSelectorList(m[1])) {
        out.push({ selector: sel, body: m[2], where: `stories/${rel}` });
      }
    }
  }
  return out;
});

test('a specimen that declares the phone clearance is found and names a token', () => {
  assert.ok(
    storyContainers.length >= 2,
    `The story sweep found ${storyContainers.length} specimen containers declaring `
    + '--tap-clear-x or --tap-clear-y at the phone step. The Drawers page declares two, so a '
    + 'count below that is a scan that stopped seeing the shape it reads — and the browser '
    + 'half below would then hold nothing to the floor while still reporting green.',
  );
  for (const { selector, body, where } of storyContainers) {
    assert.match(
      body, /var\(--tap-(min|gap|aa)\)/,
      `${where} declares a clearance on ${selector} in hand-written pixels. The floor and the `
      + "gap are tokens the kit owns; a specimen that copies their numbers keeps its own copy "
      + 'of them, and the two drift the first time one moves.',
    );
  }
});

/** The containers this sheet opens a gap on, as selectors. */
const opened = containers
  .filter((r) => /(?:^|[;\s])(?:row-|column-)?gap\s*:\s*var\(--tap-gap\)/.test(r.body))
  .flatMap((r) => splitSelectorList(r.selector));

/* The kit rows whose reader page promises the full floor, and the widths it is promised at. The
 * rest of the kit's rows may stop in the high thirties, and the guideline page says so. Each
 * entry is a container this sheet declares, so a renamed row fails here first. `part` is the class
 * of the control it promises: the account's open menu stands in it too, and its rows are menu rows. */
const FLOOR_ROWS = [
  { within: '.ui-pager--steps .ui-pager__steps', part: 'ui-pager__step', widths: [390, 820], why: 'docs/components/tables-and-figures.md#pagination' },
  { within: '.topbar__in .acct', part: 'avatar', widths: [390], why: 'docs/foundations.md#a-tap-reaches-the-floor-below-the-phone-step' },
  { within: '.topbar__in', part: 'toggle', widths: [390], why: 'docs/foundations.md#a-tap-reaches-the-floor-below-the-phone-step' },
  { within: '.ui-dropdown__head-actions', part: 'ui-btn', widths: [390], why: 'docs/components/actions.md#dropdown' },
  { within: '.ui-dropdown__item.has-parts', part: 'ui-btn', widths: [390], why: 'docs/components/actions.md#dropdown' },
];

test('each kit row that promises the floor is a container this sheet declares', () => {
  const declared = containers.map((c) => c.selector.trim());
  assert.deepEqual(FLOOR_ROWS.map((r) => r.within).filter((sel) => !declared.includes(sel)), [],
    `${SHEET} no longer declares a clearance on a row that the reader pages promise reaches the floor.`);
});

test('a container that opens an axis declares the clearance for THAT axis', () => {
  // Per axis, because `gap` is a shorthand and opens both. `.ui-toast` opened
  // both and declared only the vertical half: the horizontal 8px it spent came
  // straight out of the message column, 202px to 178px, and bought no reach
  // because nothing inside could use it.
  for (const { selector, body } of containers) {
    const opens = { x: false, y: false };
    for (const m of body.matchAll(
      /(?:^|[;\s])(row-gap|column-gap|gap|margin-inline-start|margin-inline-end|margin-left|margin-right|margin-block|margin-top|margin-bottom|margin)\s*:\s*var\(--tap-gap\)/g)) {
      if (/^(column-gap|gap|margin-inline|margin-left|margin-right|margin$)/.test(m[1])) opens.x = true;
      if (/^(row-gap|gap|margin-block|margin-top|margin-bottom|margin$)/.test(m[1])) opens.y = true;
    }
    for (const axis of ['x', 'y']) {
      if (!opens[axis]) continue;
      assert.match(
        body, new RegExp(`--tap-clear-${axis}:` + String.raw`\s*var\(--tap-gap\)`),
        `${SHEET} opens ${selector} on the ${axis === 'x' ? 'horizontal' : 'vertical'} axis and `
        + `declares no --tap-clear-${axis} to go with it. The space is spent and no zone inside `
        + 'may use it, so the row is wider or shorter for nothing — which on a full row means '
        + 'its content is narrower instead. Open the other axis only, or declare this one.',
      );
    }
  }
});

test('this gate rejects an axis opened without its clearance', () => {
  // The mutation for the rule above, run against the checker: `.ui-toast` the
  // way this head shipped it.
  const body = 'row-gap: var(--tap-gap) !important; --tap-clear-y: var(--tap-gap);'
    .replace('row-gap', 'gap');
  const opensX = [...body.matchAll(/(?:^|[;\s])(row-gap|column-gap|gap)\s*:\s*var\(--tap-gap\)/g)]
    .some((m) => m[1] !== 'row-gap');
  assert.ok(
    opensX && !/--tap-clear-x:\s*var\(--tap-gap\)/.test(body),
    'The shorthand `gap` did not read as opening the horizontal axis, so the check above would '
    + 'pass over a row that spends space nothing can use.',
  );
});

test('a carrier is never given a pseudo-element another sheet already owns', () => {
  // The defect this is written for shipped: `.ui-nav__tab::after` is the active
  // underline nav.css draws, and listing that family here moved the indicator
  // from under the label into the middle of it, where it read as a
  // strikethrough. The sheet's own comments show the question was asked by hand
  // for two families out of thirteen; nothing held the other eleven.
  const taken = [];
  for (const sel of carriers) {
    const leaf = sel.split(/\s+/).pop();
    for (const p of kitPseudos) {
      if (p.selector === leaf && p.pseudo === '::after') taken.push(`${sel}::after (${p.where})`);
    }
  }
  assert.deepEqual(
    taken, [],
    `${SHEET} hangs its zone on a pseudo-element another kit sheet already draws with: `
    + `${taken.join(', ')}. The zone's own declarations land on that drawing instead of on a `
    + 'box of their own — a `top` and a `width` on an indicator that had `bottom` and `right`, '
    + 'which over-constrains it and moves it. Use the other pseudo-element if it is free, or '
    + 'take the family off the carrier list.',
  );
});

test('the two families that reuse an existing layer really have one', () => {
  // The inverse, and it is the reason the rule above can be absolute. These two
  // do not get a ::after; they grow a ::before that input.css and callout.css
  // already draw as a hit layer. If either stopped drawing one, this sheet
  // would be inventing a box rather than raising one.
  const reused = [...css.matchAll(/^\s*([.\w-]+(?:\s+[.\w-]+)*)::before\s*[,{]/gm)].map((m) => m[1]);
  assert.ok(
    reused.length >= 2,
    `${SHEET} no longer raises an existing ::before on any family. The checkbox and the toast `
    + 'close are the two the kit floored by hand in #219, and this sheet is supposed to carry '
    + 'them to the same floor as the rest.',
  );
  for (const sel of reused) {
    const leaf = sel.split(/\s+/).pop();
    assert.ok(
      kitPseudos.some((p) => p.selector === leaf && p.pseudo === '::before'),
      `${SHEET} sizes ${sel}::before, and no other kit sheet draws one there. This rule is meant `
      + 'to RAISE the hit layer #219 added, not to invent one — an invented box is the same '
      + 'defect as overwriting a drawn one, in the other direction.',
    );
  }
});

test('this gate rejects the nav tab going back on the carrier list', () => {
  // The mutation for the rule two tests up, run against the checker.
  const mutated = [...carriers, '.ui-nav__tab'];
  const taken = mutated.filter((sel) => kitPseudos
    .some((p) => p.selector === sel.split(/\s+/).pop() && p.pseudo === '::after'));
  assert.deepEqual(
    taken, ['.ui-nav__tab'],
    'Putting .ui-nav__tab back on the carrier list did not trip the check above, so the check '
    + 'would pass over the defect it exists for.',
  );
});

test('the exempt ledger is real, and nothing on it also carries a layer', () => {
  assert.ok(TAP_EXEMPT.length > 0, 'TAP_EXEMPT is empty, so the page claims the floor is universal.');
  for (const entry of TAP_EXEMPT) {
    const leaf = entry.selector.split(/\s+/).pop();
    assert.ok(
      declares(leaf),
      `TAP_EXEMPT names ${entry.selector}, which no stylesheet under src/styles/ declares. An `
      + 'entry for a control the kit no longer ships reads as a known gap that nobody can close.',
    );
    assert.ok(
      entry.why && entry.why.length > 60,
      `TAP_EXEMPT entry for ${entry.selector} gives no reason worth reading. An entry without `
      + 'the cause is a control quietly left under the floor.',
    );
    assert.ok(
      !carriers.includes(entry.selector),
      `TAP_EXEMPT names ${entry.selector} and ${SHEET} also gives it a layer. One of the two is `
      + 'out of date, and whichever it is, the page is telling a reader the opposite of the kit.',
    );
  }
});

test('the guideline page carries both rules, and its specimen redraws the real expression', () => {
  const page = read('guidelines/accessibility-floor.md');
  for (const id of ['tap-zone', 'tap-spacing']) {
    assert.match(
      page, new RegExp(`<!-- rule: ${id} -->`),
      `guidelines/accessibility-floor.md has no "${id}" rule. The sheet is the mechanism and the `
      + 'page is where a reader is told the spacing it needs; one without the other is a device '
      + 'nobody can apply.',
    );
  }
  // The specimen cannot reveal the real layer — it is gated on a coarse pointer
  // and a phone width — so it redraws it. Both expressions are read here so the
  // drawing cannot drift from the thing it draws.
  const sizeOf = (text) => {
    const w = text.match(/width:\s*(min\(max\(100%,\s*var\(--tap-min\)\),\s*calc\(100% \+ var\(--tap-clear-x\)\)\))/);
    const h = text.match(/height:\s*(min\(max\(100%,\s*var\(--tap-min\)\),\s*calc\(100% \+ var\(--tap-clear-y\)\)\))/);
    return [w && w[1], h && h[1]];
  };
  const sheet = sizeOf(css);
  const specimen = sizeOf(decomment(read('stories/guidelines/_accessibility-floor.js')));
  assert.deepEqual(
    specimen, sheet,
    'The Do specimen on the Accessibility minimums page draws a layer that is no longer the one '
    + `${SHEET} declares. The page would then be showing a reader a rule the kit does not run.`,
  );
});

test('this gate rejects a sheet that drops the pointer clause', () => {
  // The mutation the source half exists to catch, run against the checker rather
  // than asserted about it. why: AGENTS.md, new gates prove their own rejection.
  const mutated = css.replace('and (pointer: coarse)', '');
  const queries = [...mutated.matchAll(/@media\s*([^{]+)\{/g)].map((m) => m[1].trim());
  assert.ok(
    queries.some((q) => !/\(pointer:\s*coarse\)/.test(q)),
    'Removing the pointer clause left every query still matching it, so the check above would '
    + 'pass over a sheet that hovers controls under a mouse.',
  );
});

test('this gate rejects a toolbar margin that closes one theme', () => {
  // The mutation: a single --space-10 figure both themes used to take. In dark
  // the stack's own gap is --space-5, so that figure closed the 20px gap to
  // zero and laid the card over the bar's last row. The margin must read the
  // themed --ui-block-gap, never one figure.
  const collapsed = css.replace(
    /margin-bottom:\s*calc\(var\(--tap-gap\)\s*-\s*var\(--ui-block-gap,\s*0px\)\)/,
    'margin-bottom: calc(var(--tap-gap) - var(--space-10))',
  );
  assert.notEqual(collapsed, css, 'The mutation did not apply, so it proves nothing.');
  assert.ok(
    !/margin-bottom:\s*calc\(var\(--tap-gap\)\s*-\s*var\(--ui-block-gap,\s*0px\)\)/.test(collapsed),
    'A single --space-10 figure still reads as the themed rule, so the check above would '
    + 'pass over a sheet that closes the dark gap to zero.',
  );
});

test('this gate rejects a sheet that drops the date-picker drawer growth', () => {
  // The mutation: the opened grid outgrows the md drawer (45vh), whose body
  // scrolls and clips the last week's tap layers at the scroll edge.
  const cut = css.replace(/\s*\.ui-drawer:has\(\.ui-datepicker__body\.is-sheet\)\s*\{\s*--drawer-h:\s*72vh;\s*\}/, '');
  assert.notEqual(cut, css, 'The mutation did not apply, so it proves nothing.');
  const rule = /\.ui-drawer:has\(\.ui-datepicker__body\.is-sheet\)\s*\{\s*--drawer-h:\s*72vh;/;
  assert.ok(
    !rule.test(cut),
    'Removing the 72vh sheet drawer left the rule the gate would still read, so the check above '
    + 'would pass over a sheet that clips the last week.',
  );
});

test('this gate rejects a cap read from the viewport instead of the content', () => {
  // The mutation: `full` is the viewport height, clamped to VIEW_CAP, so it
  // never exceeds the cap and `cut: full > VIEW_CAP` is always false. A story
  // taller than the cap is then measured only to the cap, and everything below
  // it is silently unmeasured instead of rejected below.
  const rig = read('stories/lib/tap-zone.js');
  const clamped = rig.replace(/\bcut:\s*content\s*>\s*VIEW_CAP\b/, 'cut: full > VIEW_CAP');
  assert.notEqual(clamped, rig, 'The mutation did not apply, so it proves nothing.');
  assert.ok(
    !/\bcut:\s*content\s*>\s*VIEW_CAP\b/.test(clamped),
    'The cap still reads the content height, so the oversized-story assertion below would pass '
    + 'over a story taller than the rig lays out.',
  );
});

test('the pass pairing allows only a target cut at a scroll edge to be in one run', async () => {
  // The mutation half of #1009's pairing: a target the sheet removes from the middle of a
  // story still fails, and only one already cut across at a scroll region's edge passes.
  const { pairPasses } = await import('./lib/tap-zone.js');
  // Limit: the targets are fabricated with their `cuts`. What the probe records in a
  // browser is measured only by the TAP_ZONES half.
  const t = (label, cuts = []) => ({ story: 's', tag: 'button', cls: 'ui-btn', text: '', label, cuts });
  const both = [t('Apply A'), t('Apply B')];
  const edge = pairPasses([...both, t('Apply C', ['scroll'])], both);
  assert.deepEqual([edge.lost.length, edge.edge.length, edge.A.length, edge.B.length], [0, 1, 2, 2],
    'A target cut at a scroll edge in one run only was not set aside, or its pair was kept.');
  const gone = pairPasses([...both, t('Apply C')], both);
  assert.deepEqual(gone.lost.map((x) => x.label), ['Apply C'], 'A target the sheet removed passed.');
  // Finding 1: an overflow hidden or clip ancestor does not scroll, so nothing reaches the rest.
  const hidden = pairPasses([...both, t('Apply C', ['clip'])], both);
  assert.deepEqual(hidden.lost.map((x) => x.label), ['Apply C'], 'A target cut by an ancestor that does not scroll passed.');
  const mixed = pairPasses([...both, t('Apply C', ['scroll', 'clip'])], both);
  assert.deepEqual(mixed.lost.map((x) => x.label), ['Apply C'], 'A target that a scroll and a clip both cut passed.');
  // Finding 2: a cut target only in the run with the sheet escapes every floor check.
  const added = pairPasses(both, [...both, t('Apply C', ['scroll'])]);
  assert.deepEqual([added.lost.map((x) => x.label), added.edge.length], [['Apply C'], 0],
    'A cut target only in the run with the sheet was set aside.');
  const order = pairPasses([t('Apply A', ['scroll']), t('Apply B')], [t('Apply B')]);
  assert.equal(order.A[0].label, order.B[0].label, 'The pairing compared two different targets.');
});

test('the shrink check reads an edge-stopped side as a lower bound', async () => {
  // The mutation half of the edge rule: the same 1px loss fails on a side another
  // control stops, and passes only where the viewport edge stops the pass with the sheet.
  const { shrinks } = await import('./lib/tap-zone.js');
  const t = (sides, edges) => ({ drawn: [40, 30], sides, edges });
  const free = [false, false, false, false];
  const atLeft = [true, false, false, false];
  const A = t([3, 2, 4, 4], free);
  assert.equal(shrinks(t([2, 2, 4, 4], atLeft), A, TAP_MIN), false,
    'A box that wrapped to the viewport edge lost reach only to the edge, and was failed for it.');
  assert.equal(shrinks(t([3, 1, 4, 4], atLeft), A, TAP_MIN), true,
    'A side another control stops lost a pixel beside an edge-stopped side, and passed.');
  assert.equal(shrinks(t([3, 2, 4, 3], atLeft), A, TAP_MIN), true,
    'An edge on one axis hid a loss on the other axis.');
  assert.equal(shrinks(t([2, 2, 4, 4], free), A, TAP_MIN), true,
    'A loss on a side another control stops passed.');
  // A 60px button at x=10 reaches 10px to the viewport edge. A control laid over
  // those 10px takes them, and the edge no longer stops that side.
  assert.equal(shrinks({ drawn: [60, 30], sides: [0, 11, 7, 7], edges: free },
    { drawn: [60, 30], sides: [10, 11, 7, 7], edges: atLeft }, TAP_MIN), true,
    'An edge in the pass without the sheet hid the reach a control took in the pass with it.');
});

test('the shrink check reads a side on a half pixel as one sample either way', async () => {
  // #979: an input whose top landed on y 13479.5 with the sheet gave the point above it to
  // its own positioned group, and read 45 against 46 with no pixel taken. The same cut
  // pixel is shared in the lost-pixel rule. Limit: one pixel on such an axis is not seen.
  const { shrinks } = await import('./lib/tap-zone.js');
  const free = [false, false, false, false];
  const t = (sides, offGrid) => ({ drawn: [40, 30], sides, edges: free, offGrid });
  const A = t([2, 2, 1, 1], free);
  const top = [false, false, true, false];
  assert.equal(shrinks(t([2, 2, 0, 1], top), A, TAP_MIN), false,
    'A top on a half pixel read one sample less and was failed for it.');
  assert.equal(shrinks(t([2, 2, 1, 1], free), t([2, 2, 2, 1], top), TAP_MIN), false,
    'A top on a half pixel in the pass without the sheet was not read as shared.');
  assert.equal(shrinks(t([2, 2, 0, 1], top), t([2, 2, 2, 1], free), TAP_MIN), true,
    'Two pixels lost on a half-pixel top passed: the slack is one sample.');
  assert.equal(shrinks(t([2, 2, 0, 1], [false, false, false, true]), A, TAP_MIN), true,
    'A half pixel on the bottom excused a loss on the top.');
  assert.equal(shrinks(t([2, 2, 0, 1], free), A, TAP_MIN), true,
    'A loss of one pixel on a whole-pixel top passed.');
  // A box at y 13479.5 with a whole-pixel height has both its top and its bottom off the grid.
  const both = [false, false, true, true];
  assert.equal(shrinks(t([2, 2, 0, 0], both), A, TAP_MIN), true,
    'A pixel lost on the top and one on the bottom passed: the axis takes one sample, not one a side.');
  assert.equal(shrinks(t([2, 2, 0, 1], both), A, TAP_MIN), false,
    'A box with both sides on a half pixel was failed for one sample.');
  assert.equal(shrinks(t([1, 1, 1, 1], [true, true, false, false]), A, TAP_MIN), true,
    'A pixel lost on the left and one on the right passed.');
});

/* A filter chip has no remove mark, so its trigger is the chip's one control and reads the
 * bar's clearance. A chip that zeroed it kept the trigger at its 30px box on a phone. Limit:
 * this reads the sheet's declarations only; the browser half below measures the reach. #885 */
const chipClearance = (sheet) => [...sheet.matchAll(/([^{}]*)\{([^{}]*)\}/g)]
  .filter((m) => /\.ui-filter-bar__chip\b/.test(m[1]) && /--tap-clear-[xy]\s*:/.test(m[2]))
  .map((m) => m[1].trim());

test('a filter chip does not shut the clearance its trigger reads', () => {
  assert.deepEqual(chipClearance(css), [], 'A chip sets its own clearance, so its trigger stays under 44.');
  const shut = css.replace(/\.ui-filter-bar \{/, '.ui-filter-bar__chip { --tap-clear-x: 0px; --tap-clear-y: 0px; }\n  .ui-filter-bar {');
  assert.notEqual(shut, css, 'The mutation did not apply, so it proves nothing.');
  assert.equal(chipClearance(shut).length, 1, 'The check passed a chip that shuts its clearance again.');
});

