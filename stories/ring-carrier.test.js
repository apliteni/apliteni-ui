// Rule: the kit's focus ring is ONE declaration, a real outline, and every control
// that takes it takes its offset too.
//
// #578 made `--ring` an outline rather than a three-layer box-shadow, and took the
// halo off. What that retired is the reason this gate used to be 140 lines of surface
// discovery: a box-shadow ring had to PAINT its own 1px gap, in a colour it could only
// get from whatever surface the control stood on, so every painted container in the kit
// re-pointed `--ring-gap` and recomposed `--ring`, and the gate's job was to find a
// container that had forgotten. An outline leaves its offset UNPAINTED. The gap is the
// surface itself, whatever it is, so there is nothing to hand down and nothing to
// forget — and the guarantee worth holding instead is that the ring really is declared
// once and really is read whole.
//
// Three things are checked, and none of them is visible in a rule that uses the token:
//
//  - **One declaration.** `--ring` and `--ring-offset` are declared at `:root` and
//    nowhere else. A second declaration is how the old shape drifted: #218 found the
//    ring written out eight times and measured the two that were least wrong.
//  - **The offset.** `outline-offset` is what puts the band 2px OUTSIDE the border box.
//    A rule that takes the outline and leaves the offset draws the band flush against
//    the control, closing the gap the ring is read across. Same bug as the one #557
//    found on the inward band, same shape of check.
//  - **No surface token behind it.** A var() inside a custom property is substituted
//    where that property is DECLARED, so a `--ring` that read a token a surface
//    re-points would freeze at `:root` and need the per-surface list back.
//
// And two tripwires: `--ring-gap` must not come back (it is nothing's input now), and
// no consumer keeps the transparent 2px outline that stood in for the ring under
// forced colors — the band is a real outline, which is what the system repaints.
//
// Coverage limits:
// - This reads src/**.css and react/src/**.css as text, with comments blanked. It
//   measures no pixels: that the band lands 2px out and 1px wide in a browser is
//   stories/scroll-ring.test.js's business for the inward band and the contrast ledger's
//   for this one.
// - It asks whether a rule that writes the ring writes it whole. Whether the rule WINS
//   over the always-on rules on the same element is react/src/focus-ring.test.tsx, and
//   whether every keyboard stop has a rule at all is that gate too.
// - A consumer outside these two trees — an example page, a story's own <style>, and the
//   whole of site/ — is not read. Those compose the kit's classes. site/ matters here
//   because it has rules of its own that compete with the band: its selected accent
//   controls mark themselves with an accent box-shadow, which an outline does not
//   replace, so each stands aside under the band (#590 review). What reads site/ is
//   react/src/focus-ring.test.tsx, which resolves the cascade on the built page.
//
// why: docs/foundations.md#the-focus-ring
// Weaken the rule and confirm that its test fails.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { customPropertiesIn } from '../scripts/lib/box-shadow.js';
import { inlineLocals } from './lib/contrast.js';
import { splitSelectorList } from '../scripts/lib/selector-list.js';

const files = ['src', 'react/src'].flatMap((base) => readdirSync(base, { recursive: true })
  .filter((file) => String(file).endsWith('.css')).map((file) => `${base}/${file}`));
const sheets = files.map((file) => {
  const raw = readFileSync(file, 'utf8');
  return { file, raw, css: raw.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' ')) };
});
// The forced-colours block repaints a filled selected item's ring in CanvasText on purpose:
// the system pair fills it, so the accent band would meet its own ground. A ring that stands on
// the system Highlight takes HighlightText, its pair: the chosen menu row's Archive (#970)
// and a focused chosen row (#1018).
// Those declarations are counted apart below, and only in those two shapes.
const FORCED = /@media \(forced-colors: active\)\s*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g;
const declarations = sheets.flatMap(({ file, css }) => customPropertiesIn(css.replace(FORCED, (m) => m.replace(/[^\n]/g, ' '))).map((d) => ({ file, ...d })));
const forcedRings = sheets.flatMap(({ file, css }) => [...css.matchAll(FORCED)]
  .flatMap(([block]) => customPropertiesIn(block).map((d) => ({ file, ...d }))).filter((d) => d.name === '--ring'));
const references = (value) => [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]);
/** Whether a value resolves, through the kit's own custom properties, to a surface colour. */
const surface = (value, seen = new Set()) => references(value).some((name) => {
  if (/^--(?:bg(?:-elevated)?|surface(?:-[23])?|glow-[\w-]+|signal-solid-[\w-]+)$/.test(name)) return true;
  if (seen.has(name)) return false;
  return declarations.filter((d) => d.name === name).some((d) => surface(d.value, new Set([...seen, name])));
});
const rules = sheets.flatMap(({ file, css, raw }) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, selector]) => !selector.trim().startsWith('@'))
  .map((m) => ({ file, selector: m[1].trim(), body: m[2], raw: raw.slice(m.index, m.index + m[0].length) })));

/** Rules that draw the outward band, and rules that draw the inward one. */
const consumers = rules.filter(({ body }) => /(?:^|;)\s*outline\s*:[^;]*var\(--ring\)/.test(body));
const scrollRules = rules.filter(({ body }) => /(?:^|;)\s*outline\s*:[^;]*var\(--ring-scroll\)/.test(body));

/**
 * The problem lines a set of rules produces: one per rule that takes a band and
 * leaves the offset that places it. Injectable so the mutations below run the gate
 * itself rather than a paraphrase of it.
 */
const offsetProblems = (subjects, token) => subjects
  .filter((rule) => !flush(rule) && !new RegExp(`(?:^|;)\\s*outline-offset\\s*:[^;]*var\\(${token}-offset\\)`).test(rule.body))
  .map((rule) => `${rule.file}: ${rule.selector} takes ${token} without ${token}-offset, so its band draws on the border box`);
/**
 * The one exception, a closed list: a field keeps its edge under focus and lays the band on it,
 * with `outline-offset: var(--ring-field-offset)`. Each entry must still draw it there, so a field
 * that takes the gap back is named, and a rule outside the list that writes another offset is named above.
 */
const FLUSH = [
  ['src/styles/input.css', '.ui-input:focus-visible'],
  ['src/styles/dropdown.css', '.ui-dropdown__search-input:focus-visible'],
  ['src/styles/dropdown.css', '.ui-dropdown__trigger:focus-visible'],
  ['src/styles/filter-bar.css', '.ui-filter-bar__chip:has('],
  // A notification row's link has its own padding box, so the band sits flush on
  // that box, as the base link rule does not on a bare text link (#1103).
  ['src/styles/notification-panel.css', '.ui-notes__link:focus-visible', '0'],
];
function flush(rule) { return FLUSH.some(([file, part]) => rule.file === file && rule.selector.includes(part)); }
const flushProblems = (subjects) => FLUSH.flatMap(([file, part, offset = 'var\\(--ring-field-offset\\)']) => {
  const found = subjects.filter((rule) => rule.file === file && rule.selector.includes(part));
  if (found.length !== 1) return [`${file}: ${found.length} ring rules name ${part}, not one`];
  return new RegExp(`(?:^|;)\\s*outline-offset\\s*:\\s*${offset}\\s*(?:;|$)`).test(found[0].body) ? []
    : [`${file}: ${found[0].selector} draws its band off the field's edge`];
});

test('every control that takes the ring takes the offset that places it', () => {
  // 47 since #482 and #510. The count moved when #531 changed seven surfaces to the
  // inward band, #587 moved cell links to base.css, and #489 added two menu regions.
  // 49 -> 50: #500 gives a stacked table-card link the outset band again after it stops
  // filling the table cell. The narrow table cell keeps the inward band instead.
  // 50 -> 51: #513 gives an unmarked pinned identity cell the outset band again in a
  // stacked card after the phone rule moves its direct link's focus ring to the cell.
  // 51 -> 52: the React Feedback pill takes the same outward ring as other controls.
  // 52 -> 53: the collapsed toast stack takes the kit ring for keyboard entry.
  // 53 -> 52: #649 moves the dropdown row to the inward band.
  // 52 -> 49: #736 removes the breadcrumb link, and the stacked table card and its two
  // outset rules.
  // 49 -> 47: #789 moves the two nav row rules to the inward band.
  // 47 -> 45: #824 removes the account row's and the version row's own outset rings;
  // both rows now take the dropdown row's inward band.
  // 45 -> 46: #845 adds the ThemeChoice picture, which shows its radio's focus.
  // 46 -> 47: #871 adds the three-column page's column title, the focus target after a move.
  // 47 -> 48: #868 adds a drawer title cut by its ellipsis, a Tab stop with a readout.
  // 48 -> 49: #903 adds the split layout's preview title, the focus target after Try again.
  // 49 -> 50: #903 adds the resize line of a three-column page and a split layout.
  // 50 -> 51: #866 adds a movable card, one Tab stop that the keyboard moves by its menu.
  // 51 -> 52: #866 adds the query chip's remove mark, which kept its ring when #885 took
  // the filter chip's mark away.
  // 52 -> 53: #877 gives the filter chip the field's flush band for its trigger.
  // 53 -> 54: #969 rings the LoadMore end line, the focus target after the last page.
  // 54 -> 55: #979 adds the field action, a glyph at the end of a field.
  // 55 -> 56: #979 rings a choice block, not its mark.
  // 56 -> 51: #1009 removes the feedback widget's four rings and the accent swatch.
  // #987 added the photo upload control's ring, then removed the control before the release.
  // 51 -> 52: #1103 rings a notification row's link, a boxed link that keeps the flush band.
  // 54 -> 55: #1233 rings the wizard row step's mark plate, not the full column.
  assert.equal(consumers.length, 54, 'ring consumer discovery changed');
  assert.deepEqual(flushProblems(consumers), []);
  assert.ok(consumers.filter((r) => r.file.startsWith('react/')).length >= 3,
    'the walk stopped reading react/src: the sort header, the row-selection checkbox, '
    + 'the file drop and the picker cell all take the ring there');
  assert.deepEqual(offsetProblems(consumers, '--ring'), []);
});

test('the offset gate rejects a control that takes the band and leaves the offset', () => {
  const right = { file: 'fixture', selector: '.fx:focus-visible', body: 'outline: var(--ring); outline-offset: var(--ring-offset);' };
  assert.deepEqual(offsetProblems([right], '--ring'), []);
  const wrong = { file: 'fixture', selector: '.fx:focus-visible', body: 'outline: var(--ring);' };
  assert.deepEqual(offsetProblems([wrong], '--ring'),
    ['fixture: .fx:focus-visible takes --ring without --ring-offset, so its band draws on the border box']);
  // And on the tree rather than a fixture: drop the offset from the shared rule in
  // base.css and the gate has to name it.
  const real = consumers.find((r) => r.file === 'src/styles/base.css');
  assert.ok(real, 'base.css no longer claims the ring for the kit\'s controls; move this check');
  assert.deepEqual(offsetProblems([{ ...real, body: real.body.replace(/outline-offset\s*:[^;]*;/, '') }], '--ring'),
    [`src/styles/base.css: ${real.selector} takes --ring without --ring-offset, so its band draws on the border box`]);
  // A flush band outside the field list is still a band on the border box.
  assert.deepEqual(offsetProblems([{ ...real, body: real.body.replace(/outline-offset\s*:[^;]*;/, 'outline-offset: 0;') }], '--ring'),
    [`src/styles/base.css: ${real.selector} takes --ring without --ring-offset, so its band draws on the border box`]);
  // A field that takes the gap back is named, and so is a field rule that is gone.
  const field = consumers.find((r) => r.file === 'src/styles/input.css');
  assert.deepEqual(flushProblems(consumers.map((r) => (r === field ? { ...r, body: r.body.replace('outline-offset: var(--ring-field-offset)', 'outline-offset: var(--ring-offset)') } : r))),
    [`src/styles/input.css: ${field.selector} draws its band off the field's edge`]);
  assert.deepEqual(flushProblems(consumers.filter((r) => r !== field)), ['src/styles/input.css: 0 ring rules name .ui-input:focus-visible, not one']);
});

test('every scroll region that takes the inward band takes its offset too', () => {
  // Thirteen surfaces take the inward band: the tab row, six table surfaces, and six
  // overlay or picker surfaces.
  // 10 -> 11: #513 puts the band on a pinned identity sub-line holding a focused link.
  // Below 720px the cell clips, so a ring on the link has no surface to draw its right
  // side on, while the sub-line's own inline edges are the cell's. Three of the thirteen are not
  // scroll regions, so this test's name is now narrower than the list it walks: what the
  // thirteen share is that their own edges are a surface's, which is what state-set.md's
  // Except and the --ring-scroll paragraph in foundations both say.
  // 11 -> 12: #513 puts the band on the unmarked pinned identity cell when its direct
  // bare link has focus. The link can be longer than the clipped cell.
  // 12 -> 13: #429 puts the inward band on a contained tab row, so keyboard focus
  // on an all-disabled row keeps the band inside the clipped scroll surface.
  // 13 -> 14: #649 draws the focused dropdown row with the inward band, so a scrolled
  // row's ring is never clipped by the list.
  // 14 -> 15: #661 rings the CommandPalette search row inward, because the panel clips
  // an outward band.
  // 15 -> 16: #736 rings the AccountWindow rail inward, because the rail scrolls and clips
  // an outward band.
  // 16 -> 18: #789 rings the nav row inward, at rest and current, because the rows stand
  // 2px apart and an outward band crossed into the next row.
  // 18 -> 19: #871 rings the three-column page's columns inward, because each scrolls alone.
  // 19 -> 20: #907 rings a toast stack inward while it is taller than the view and scrolls.
  // 20 -> 21: #903 rings the split layout's two panes inward, because each scrolls alone.
  // 21 -> 22: #866 rings the card board inward, because its columns scroll sideways in it.
  // 22 -> 23: #970 rings a menu panel's hung ghost buttons inward, because the panel edge
  // 1px away would cut an outward band.
  // 23 -> 25: #970 rings a row with parts on its band when its title has the focus, and its hung
  // Archive inward, for the same panel edge.
  // 25 -> 26: #1103 rings a notification row's Archive inward, for the same panel edge.
  // 26 -> 27: #1149 rings a rich-text table's scroll box inward, because it starts on the text edge.
  assert.equal(scrollRules.length, 29,
    'scroll-ring consumer discovery changed; name the scroll region that was added or removed');
  assert.equal(scrollRules.filter((r) => r.file.startsWith('react/')).length, 6,
    'React\'s modal body, the picker\'s shortcut row, the account rail, the three-column page\'s columns, '
    + 'the scrolling toast stack and the split layout\'s panes are not all among them, so the walk '
    + 'stopped reading react/src');
  assert.deepEqual(offsetProblems(scrollRules, '--ring-scroll'), []);
});

test('the offset gate rejects a scroll region that takes the band and leaves the offset', () => {
  const real = scrollRules.find((r) => r.file === 'src/styles/drawer.css');
  assert.ok(real, 'the drawer body no longer takes the scroll ring; move this check');
  assert.deepEqual(offsetProblems([{ ...real, body: real.body.replace(/outline-offset\s*:[^;]*;/, '') }], '--ring-scroll'),
    ['src/styles/drawer.css: .ui-drawer__body:focus-visible takes --ring-scroll without --ring-scroll-offset, so its band draws on the border box']);
});

test('the ring is declared once, and the two bands differ only in where they land', () => {
  const names = ['--ring', '--ring-offset', '--ring-scroll', '--ring-scroll-offset'];
  // A box that takes the other theme's palette computes the ring again, because a :root
  // value reaches it already substituted with the root's accent. It may only restate the
  // root's own value. #736: the document sheet is light paper in both themes. #902: a
  // selection bar control stands on the inverse ground.
  const RECOMPUTED = ['.ui-card__page', '.ui-selection-bar__control'];
  const value = (name) => declarations.find((d) => d.name === name && d.selector.startsWith(':root')).value.trim();
  for (const name of names) {
    const at = declarations.filter((d) => d.name === name);
    const again = at.filter((d) => RECOMPUTED.includes(d.selector));
    assert.equal(at.length - again.length, 1, `${name} is declared ${at.length} times; the ring reads no surface token, so one is enough`);
    for (const d of at) assert.equal(d.file, 'src/tokens/tokens.css', `${name} is declared outside the token sheet`);
    for (const d of again) {
      assert.equal(d.value.trim(), value(name), `${d.selector} recomposes ${name} into another band, not the root's`);
    }
  }
  assert.ok(forcedRings.length > 0, 'no forced-colours ring was found; the filled selected item lost its ring recomposition');
  for (const d of forcedRings) {
    assert.match(d.value.trim(), /^var\(--ring-width\) solid (?:CanvasText|HighlightText)$/,
      `${d.file}: a forced-colours --ring other than the width in CanvasText or HighlightText is drift`);
  }
  // The band is the accent. A box on the other theme's ground takes the ink of that ground.
  const inkOf = { ':root': 'var(--accent)', '.ui-card__page': 'var(--text)', '.ui-selection-bar__control': 'var(--inverse-text)' };
  for (const d of declarations.filter((x) => x.name === '--ring-color')) {
    const scope = d.selector.startsWith(':root') ? ':root' : d.selector;
    assert.equal(d.value.trim(), inkOf[scope], `${d.selector} draws the band in ${d.value.trim()}, not in the ink of its ground`);
  }
  assert.equal(value('--ring'), 'var(--ring-width) solid var(--ring-color)',
    'the band is no longer --ring-width of solid --ring-color — tune it at the widths, not here');
  assert.equal(value('--ring-offset'), 'var(--ring-gap-width)',
    'the band no longer leaves --ring-gap-width of the surface between it and the control');
  assert.equal(value('--ring-scroll'), 'var(--ring)',
    'the inward band is no longer the same band as the outward one');
  assert.equal(value('--ring-scroll-offset'), 'calc(-1 * var(--ring-width))',
    'the inward band no longer lies flush inside the edge of its box');
  // The reason the four need no per-surface recomposition, held as a check rather than
  // as a sentence: none of them reads a token a surface re-points.
  for (const name of names) {
    for (const ref of references(value(name))) {
      assert.ok(!surface(`var(${ref})`),
        `${name} reads ${ref}, which resolves to a surface colour — recompose it per surface or stop reading it`);
    }
  }
});

test('nothing reads or re-points --ring-gap, the colour an outline does not paint', () => {
  const back = declarations.filter((d) => d.name === '--ring-gap')
    .map((d) => `${d.file} declares --ring-gap`);
  const read = rules.filter(({ body }) => body.includes('var(--ring-gap)'))
    .map((r) => `${r.file}: ${r.selector} reads var(--ring-gap)`);
  assert.deepEqual([...back, ...read], [],
    '--ring-gap was retired with the painted gap in #578: an outline leaves its offset '
    + 'unpainted, so the gap between a control and its band is the surface already there');
  // And the width it was named after is still the input both offsets read.
  assert.ok(declarations.some((d) => d.name === '--ring-gap-width'),
    '--ring-gap-width is the width of the unpainted gap and both offsets are built from it');
});

test('no consumer keeps the transparent outline that stood in for a box-shadow ring', () => {
  const standIns = rules
    .filter(({ body }) => /(?:^|;)\s*outline\s*:\s*2px solid transparent\s*;/.test(body))
    .map((r) => `${r.file}: ${r.selector}`);
  assert.deepEqual(standIns, [],
    'a transparent 2px outline was what forced colors repainted while the ring was a '
    + 'box-shadow. The band is a real outline now, so the stand-in is a second indicator '
    + 'waiting to be drawn');
});

test('form focus rules use focus-visible and invalid fields cannot replace the band with a wash', () => {
  const form = sheets.find((s) => s.file === 'src/styles/input.css').css;
  assert.doesNotMatch(form, /:focus(?!-visible)/);
  assert.doesNotMatch(form, /\.is-invalid[^{}]*\{[^}]*box-shadow/);
});

// ---- one band, and no accent edge beside it (#578 round r34) ----------------
//
// Artur, on the round's light captures: "Do not use glowing on outline on light theme."
// What read as a glow was not a halo — #578 had already taken that off — but a SECOND
// accent band: five controls recoloured their own 1px border to `--accent` in the same
// rule that drew the ring, so a focused field painted 2px of accent, 1px of unpainted
// offset, and 1px of accent again. On the light ground those three read as one soft
// edge. The band is the only accent the kit draws on a focused control now.
//
// Limits: this reads declarations, not pixels. A rule that paints an accent edge from
// a token this does not recognise as the accent family, or from a pseudo-element, is
// not seen; the browser captures on the pull request are what close that.

/** Whether a declared value resolves to the accent, through the kit's own properties. */
const accent = (value, seen = new Set()) => references(value).some((name) => {
  if (/^--(?:accent|accent-strong|ring-color)$/.test(name)) return true;
  if (seen.has(name)) return false;
  return declarations.filter((d) => d.name === name).some((d) => accent(d.value, new Set([...seen, name])));
});
/** The edge properties a second band can arrive on, beside the `outline` the band takes. */
const EDGE = /(?:^|;)\s*(border(?:-(?:top|right|bottom|left))?(?:-color)?|box-shadow|outline-color)\s*:\s*([^;]+)/g;
const fillOf = (body) => /(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/.exec(body)?.[1].trim();
// A rule's own properties are put in place first, so a field's ink set through its own edge
// property reads as the edge that rule settles on.
const secondBands = (subjects) => subjects.flatMap((rule) => [...inlineLocals(rule.body).matchAll(EDGE)]
  .filter(([, , value]) => accent(value))
  // A border in the FILL's own colour is the fill reaching the border box, not an edge
  // beside the band — the primary button's hover and the picker's chosen day both
  // paint that pair, and neither draws a line a reader can see.
  .filter(([, , value]) => value.trim() !== fillOf(rule.body))
  .map(([, prop]) => `${rule.file}: ${rule.selector} paints ${prop} in the accent beside the band`));

test('a focus rule draws the band and no second accent edge', () => {
  // Every consumer of either band is read, so this cannot go quiet by losing its
  // subjects: the counts are the ones the two offset gates pin, and they move together.
  // 53 -> 52: #649 moves the dropdown row to the inward band.
  // 52 -> 49: #736 removes the breadcrumb link, and the stacked table card and its two
  // outset rules.
  // 49 -> 47: #789 moves the nav row to the inward band, so the inward rules are read
  // here too and the row keeps this check.
  // 47 -> 45: #824 removes the account row's and the version row's own outset rings.
  // 45 -> 46: #845 adds the ThemeChoice picture.
  // 46 -> 47: #871 adds the three-column page's column title.
  // 47 -> 48: #868 adds a drawer title cut by its ellipsis.
  // 48 -> 49: #903 adds the split layout's preview title.
  // 49 -> 50: #903 adds the resize line.
  // 50 -> 51: #866 adds a movable card.
  // 51 -> 52: #866 adds the query chip's remove mark.
  // 52 -> 53: #877 adds the filter chip.
  // 53 -> 54: #969 adds the LoadMore end line.
  // 54 -> 55: #979 adds the field action.
  // 55 -> 56: #979 rings a choice block, not its mark.
  // 56 -> 51: #1009 removes the feedback widget's four rings and the accent swatch.
  // #987 added the photo upload control's ring, then removed the control before the release.
  // 51 -> 52: #1103 rings a notification row's link.
  // 54 -> 55: #1233 rings the wizard row step's mark plate.
  assert.equal(consumers.length, 54, 'ring consumer discovery changed');
  // 18 -> 19: #871 adds the three-column page's columns.
  // 19 -> 20: #907 adds the scrolling toast stack.
  // 20 -> 21: #903 adds the split layout's panes.
  // 21 -> 22: #866 adds the card board.
  // 22 -> 23: #970 adds a menu panel's hung ghost buttons.
  // 23 -> 25: #970 adds a row with parts and its hung Archive.
  // 25 -> 26: #1103 adds a notification row's hung Archive.
  // 26 -> 27: #1149 adds a rich-text table's scroll box.
  assert.equal(scrollRules.length, 29, 'scroll-ring consumer discovery changed');
  assert.deepEqual(secondBands([...consumers, ...scrollRules]), []);
});

test('the second-band gate rejects each way of drawing one', () => {
  const ring = 'outline: var(--ring); outline-offset: var(--ring-offset);';
  assert.deepEqual(secondBands([{ file: 'fixture', selector: '.fx:focus-visible', body: ring }]), []);
  // The shape the five shipped, and the same thing said three other ways.
  for (const [prop, decl] of [
    ['border-color', 'border-color: var(--accent);'],
    ['border', 'border: 1px solid var(--accent-strong);'],
    ['box-shadow', 'box-shadow: inset 0 0 0 1px var(--ring-color);'],
    ['border-bottom-color', 'border-bottom-color: var(--accent);'],
  ]) {
    assert.deepEqual(
      secondBands([{ file: 'fixture', selector: '.fx:focus-visible', body: `${decl} ${ring}` }]),
      [`fixture: .fx:focus-visible paints ${prop} in the accent beside the band`],
      `a focus rule writing ${decl} has to be named`,
    );
  }
  // A neutral edge beside the band is not a second band and must not be named.
  assert.deepEqual(secondBands([{
    file: 'fixture', selector: '.fx:focus-visible', body: `border-color: var(--field-edge); ${ring}`,
  }]), []);
  // And on the tree rather than a fixture: give a real consumer the accent border back.
  const real = consumers.find((r) => r.file === 'src/styles/input.css');
  assert.ok(real, 'input.css no longer takes the ring; move this check');
  assert.deepEqual(secondBands([{ ...real, body: `border-color: var(--accent); ${real.body}` }]),
    [`src/styles/input.css: ${real.selector} paints border-color in the accent beside the band`]);
  // An accent ink set through the field's own edge property is the same second band.
  const edged = consumers.find((r) => r.file === 'src/styles/dropdown.css' && /trigger:focus-visible/.test(r.selector));
  assert.ok(edged, 'the dropdown trigger no longer takes the ring; move this check');
  assert.deepEqual(secondBands([{ ...edged, body: `--ui-dropdown-field-edge: var(--accent); border-color: var(--ui-dropdown-field-edge); ${edged.body}` }]),
    [`src/styles/dropdown.css: ${edged.selector} paints border-color in the accent beside the band`]);
});

// An always-on accent edge is the same second band, drawn by the pointer instead of by
// the focus rule: a control hovered AND focused would paint both. The kit settles that
// one way — the band wins, one indicator — so every hover rule that paints an accent
// edge stands aside with `:not(:focus-visible)`.
const hoverEdges = rules.filter((rule) => /:hover/.test(rule.selector) && secondBands([rule]).length);
// A chip answers its trigger's pointer through :has(), where the contrast walk cannot host a
// :not(). It stands aside in a later rule of its sheet: the same selector at :focus-visible,
// with no accent edge. #915
const listOf = (selector) => splitSelectorList(selector).map((s) => s.trim());
const resetUnderBand = (rule, all = rules) => listOf(rule.selector).filter((s) => /:hover/.test(s)).every((s) => all
  .some((later, i) => i > all.indexOf(rule) && later.file === rule.file
    && listOf(later.selector).includes(s.replace(':hover', ':focus-visible')) && !secondBands([later]).length));

test('a hover rule that paints an accent edge stands aside under the band', () => {
  // The chip and the Filter control left this list in #1079: they take a field's hover edge.
  assert.ok(hoverEdges.length >= 5,
    `${hoverEdges.length} hover rules paint an accent edge; the kit has at least five `
    + '(the secondary button, the check box, the social mark, the version button and the avatar)');
  const standing = hoverEdges
    .filter((rule) => !/:not\(\s*:focus-visible\s*\)/.test(rule.selector) && !resetUnderBand(rule))
    .map((rule) => `${rule.file}: ${rule.selector}`);
  // ONE exception, and it is not a hover mark: the picker paints an accent border on
  // today's cell AT REST, and these two rules only keep it there while the pointer is
  // on it, so standing them aside would change nothing. Whether a CURRENT day should
  // carry a hollow accent ring at all is the open question on #578 round r34 — it is
  // the calendar's hollow-for-here, filled-for-chosen pair, and replacing it needs a
  // mark that does not collide with the range tint or the row hover. Artur's call.
  assert.deepEqual(standing, [
    'react/src/DatePicker.css: .ui-datepicker__opt.is-disabled.is-today,\n.ui-datepicker__opt.is-disabled.is-today:hover',
  ]);
});

test('the hover gate rejects an accent edge left standing under the band', () => {
  // The button's hover edge. The dropdown trigger answered with the quiet fill from #979.
  const real = hoverEdges.find((r) => r.file === 'src/styles/button.css' && /:not\(\s*:focus-visible\s*\)/.test(r.selector));
  assert.ok(real, 'the button no longer lights its edge on hover; move this check');
  assert.match(real.selector, /:not\(\s*:focus-visible\s*\)/, 'the real rule stands aside');
  assert.equal(/:not\(\s*:focus-visible\s*\)/.test(real.selector.replaceAll(':not(:focus-visible)', '')), false,
    'stripping the guard from the real rule leaves a selector this gate would name');
  // The chip's reset under the band, taken away from a chip given back the accent, leaves the
  // accent edge standing. The kit's chip takes a field's hover edge since #1079.
  const live = rules.find((r) => r.file === 'src/styles/filter-bar.css' && /__chip:has/.test(r.selector) && /:hover/.test(r.selector));
  assert.ok(live, 'the filter chip has no pointer rule; move this check');
  const chip = { ...live, body: live.body.replace(/var\(--field-edge-hover\)/, 'var(--accent)') };
  const all = rules.map((r) => (r === live ? chip : r));
  assert.ok(secondBands([chip]).length && resetUnderBand(chip, all), 'the filter chip no longer stands aside in a later rule; move this check');
  const reset = all.find((r) => r.file === chip.file && /__chip:has\([^)]*:focus-visible\)/.test(r.selector));
  assert.ok(reset, 'the chip has no reset rule to remove');
  assert.equal(resetUnderBand(chip, all.filter((r) => r !== reset)), false, 'removing the chip\'s reset is not caught');
});
