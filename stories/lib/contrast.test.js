/* Unit tests for the contrast resolver's mechanical half.
 *
 * Every expected value here was computed independently of the implementation —
 * by hand in Python against the WCAG 2.x relative-luminance formula — and then
 * pinned. If you change the implementation to make one of these pass, you have
 * broken the maths, not fixed the test.
 *
 * The gate that consumes this module is stories/contrast.test.js.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';
import {
  AA_LARGE,
  AA_TEXT,
  composite,
  desugar,
  effectiveBackground,
  expandAnchors,
  luminance,
  makeStyleCache,
  mergeWalks,
  parseColour,
  ratio,
  specialiseContextual,
  kitCssFor,
  stateTargets,
  stateBases,
  stateHost,
  STATES,
  storyFiles,
  substitute,
  tokensFor,
  walkCells,
} from './contrast.js';

const near = (actual, expected, what, tol = 0.005) => assert.ok(
  Math.abs(actual - expected) <= tol,
  `${what}: expected ${expected} ± ${tol}, got ${actual}`,
);

// ---- the ratio ------------------------------------------------------------

test('black on white is the maximum ratio the formula can produce', () => {
  near(ratio(parseColour('#000'), parseColour('#fff')), 21.00, '#000 on #fff');
});

test('the canonical AA boundary resolves to 4.54, not 4.5', () => {
  // #767676 on white is the greyscale value the WCAG reference implementation
  // uses as its worked example. A resolver that rounds or approximates lands
  // on 4.5 here and silently mis-judges every pair within a hair of the floor.
  near(ratio(parseColour('#767676'), parseColour('#ffffff')), 4.5422, '#767676 on #fff');
});

test('ratio is symmetric — the lighter colour is always the numerator', () => {
  const a = parseColour('#767676');
  const b = parseColour('#ffffff');
  assert.equal(ratio(a, b), ratio(b, a));
});

test("the dark theme's body text clears AA comfortably", () => {
  // --text #e9e7f0 on --bg #16151f. This exact pair is re-asserted inside the
  // gate as a self-check that the resolver reached the real token files.
  near(ratio(parseColour('#e9e7f0'), parseColour('#16151f')), 14.7725, '--text on --bg (dark)');
});

test("the light theme's body text clears AA comfortably", () => {
  near(ratio(parseColour('#1a1e27'), parseColour('#ffffff')), 16.6809, '--text on --bg (light)');
});

test('white on the dark --muted fill fails AA for normal text', () => {
  const r = ratio(parseColour('#ffffff'), parseColour('#948fa8'));
  near(r, 3.1095, '#ffffff on #948fa8');
  assert.ok(r < AA_TEXT, 'this pair is supposed to be a failure');
  assert.ok(r >= AA_LARGE, 'and it is supposed to clear the large-text floor');
});

test('luminance is monotonic in brightness', () => {
  assert.ok(luminance(parseColour('#000')) < luminance(parseColour('#767676')));
  assert.ok(luminance(parseColour('#767676')) < luminance(parseColour('#fff')));
});

// ---- compositing ----------------------------------------------------------

test('a translucent ink over a background composites to a real colour', () => {
  // --pink light (#b63361) painted on its own 10% tint over white. The tint is
  // the background; the arithmetic is source-over.
  const tint = composite([...parseColour('#b63361').slice(0, 3), 0.10], parseColour('#ffffff'));
  near(tint[0], 247.7, 'tint red');
  near(tint[1], 234.6, 'tint green');
  near(tint[2], 239.2, 'tint blue');
  assert.equal(tint[3], 1, 'compositing onto an opaque background yields an opaque colour');
  near(ratio(parseColour('#b63361'), tint), 4.97, '--pink light on its own 10% tint');
});

test('a fully opaque foreground composites to itself', () => {
  assert.deepEqual(composite(parseColour('#b63361'), parseColour('#ffffff')), [182, 51, 97, 1]);
});

test('a fully transparent foreground composites to the background', () => {
  assert.deepEqual(composite([255, 0, 0, 0], parseColour('#123456')), [18, 52, 86, 1]);
});

// ---- parsing --------------------------------------------------------------

test('parseColour reads the notations JSDOM and the kit actually produce', () => {
  assert.deepEqual(parseColour('#fff'), [255, 255, 255, 1], 'three-digit hex');
  assert.deepEqual(parseColour('#16151f'), [22, 21, 31, 1], 'six-digit hex');
  assert.deepEqual(parseColour('rgb(22, 21, 31)'), [22, 21, 31, 1], 'rgb()');
  assert.deepEqual(parseColour('rgba(22, 21, 31, 0.5)'), [22, 21, 31, 0.5], 'rgba()');
  assert.deepEqual(parseColour('transparent'), [0, 0, 0, 0], 'the transparent keyword');
});

test('parseColour reads the color(srgb …) form color-mix resolves to', () => {
  // JSDOM hands a resolved color-mix() back in this notation. A resolver that
  // cannot read it reports every tinted surface as unparseable.
  const c = parseColour('color(srgb 0.709804 0.45098 0.0392157 / 0.13)');
  assert.ok(c, 'color(srgb …) must parse');
  near(c[0], 181.0, 'srgb red channel scaled to 0-255');
  near(c[1], 115.0, 'srgb green channel scaled to 0-255');
  near(c[2], 10.0, 'srgb blue channel scaled to 0-255');
  near(c[3], 0.13, 'the alpha channel survives');
});

test('an unreadable value returns null rather than a silent zero', () => {
  // A resolver that returns black for what it cannot read fabricates a passing
  // ratio against a light background. Null forces the caller to decide.
  for (const bad of ['', 'chartreuse-ish', 'var(--nope)', 'url(x.png)', undefined, null]) {
    assert.equal(parseColour(bad), null, `${JSON.stringify(bad)} must not parse`);
  }
});

// ---- the cascade rewrites -------------------------------------------------

test('tokensFor picks the requested theme, not the first declaration it meets', () => {
  const dark = tokensFor('dark', 'default');
  const light = tokensFor('light', 'default');
  assert.equal(dark.get('--bg'), '#0e0d14', 'the dark page background');
  assert.equal(light.get('--bg'), '#ffffff', 'the light page background (#850: white, not grey)');
  assert.notEqual(dark.get('--pink'), light.get('--pink'), 'the two themes disagree about --pink');
});

test('tokensFor also harvests custom properties declared outside the token files', () => {
  // --btn-pad-y-md lives in src/styles/button.css. Miss such a property and a paint
  // that reads one resolves to nothing, which reads back as a fabricated 1.00:1.
  assert.ok(tokensFor('dark', 'default').has('--btn-pad-y-md'), 'component-scoped properties are harvested');
});

test('tokensFor lets the token files win over a component declaration', () => {
  const vars = tokensFor('light', 'default');
  assert.equal(vars.get('--bg'), '#ffffff', 'a component file cannot shadow a semantic token');
});

test('substitute resolves a chain of var() references', () => {
  const vars = new Map([['--a', 'var(--b)'], ['--b', '#abcdef']]);
  assert.equal(substitute('x{color:var(--a)}', vars), 'x{color:#abcdef}');
});

test('substitute honours a fallback for a property nobody declared', () => {
  assert.equal(substitute('x{color:var(--missing, #123456)}', new Map()), 'x{color:#123456}');
});

test('substitute keeps a fallback that holds brackets of its own whole', () => {
  // Every --ease* token is written this way; stopping at the first ")" breaks all five.
  assert.equal(
    substitute('x{transition:opacity 1s var(--missing, cubic-bezier(0.4, 0, 0.2, 1))}', new Map()),
    'x{transition:opacity 1s cubic-bezier(0.4, 0, 0.2, 1)}',
  );
});

test('an unbalanced var( is left as written, and the rest of the sheet is still substituted', () => {
  const vars = new Map([['--c', '#abcdef']]);
  assert.equal(substitute('.a{width:var(--w}.b{color:var(--c)}', vars), '.a{width:var(--w}.b{color:#abcdef}');
});

test('somevar( is another function, not a var(, and is left untouched', () => {
  const vars = new Map([['--c', '#abcdef']]);
  assert.equal(substitute('x{a:somevar(--c);b:var(--c)}', vars), 'x{a:somevar(--c);b:#abcdef}');
});

test('substitute terminates on a self-referencing property instead of spinning', () => {
  const vars = new Map([['--loop', 'var(--loop)']]);
  assert.equal(substitute('x{color:var(--loop)}', vars), 'x{color:var(--loop)}');
});

test('desugar turns state pseudo-classes into attribute selectors of equal weight', () => {
  assert.equal(desugar('.a:hover{color:red}'), '.a[data-ui-state~="hover"]{color:red}');
  assert.equal(desugar('.a:focus-visible{color:red}'), '.a[data-ui-state~="focus-visible"]{color:red}');
});

test('expandAnchors gives a bare `a` rule the :link/:visited forms JSDOM needs', () => {
  // JSDOM ranks its UA sheet's a:link above a same-specificity author `a` rule,
  // so an anchor with an href reads back as the UA blue. See the gate's header.
  assert.match(expandAnchors('a{color:#9b5dff}'), /a,:where\(a\):link,:where\(a\):visited\{/);
  // The forms weigh one class, so a later class rule on a link still wins, as in a browser.
  const ink = (css) => {
    const { window } = new JSDOM(`<style>${expandAnchors(css)}</style><a class="k" href="/x">x</a>`, { url: 'http://localhost/' });
    return window.getComputedStyle(window.document.querySelector('a')).color;
  };
  assert.equal(ink('a{color:rgb(1, 1, 1)}'), 'rgb(1, 1, 1)', 'the author rule beats the UA blue');
  assert.equal(ink('a{color:rgb(1, 1, 1)} .k{color:rgb(2, 2, 2)}'), 'rgb(2, 2, 2)', 'a later class beats the bare `a`');
  assert.equal(expandAnchors('.k a{color:red}'), '.k a{color:red}', 'a descendant `a` is already correct');
});

test('specialiseContextual keeps a per-variant custom property from flattening', () => {
  // --toast-accent is declared once per toast status. Flatten it first-wins and
  // every toast reports the first status's colour.
  const css = '.t--ok{--x:green}.t--bad{--x:red}.t__action{color:var(--x)}';
  const out = specialiseContextual(css);
  assert.match(out, /\.t--ok \.t__action[^{]*\{[^}]*green/, 'the ok variant gets its own copy');
  assert.match(out, /\.t--bad \.t__action[^{]*\{[^}]*red/, 'the bad variant gets its own copy');
  // #877: one floating panel re-declares a root token, so its rows take the panel's value. One
  // container that repeats the root value is not a variant and gets no copy.
  const panel = specialiseContextual(':root{--f:grey}.p{--f:black}.row{background:var(--f)}');
  assert.match(panel, /\.p \.row[^{]*\{[^}]*black/, 'the panel gets its own copy');
  const same = specialiseContextual(':root{--f:grey}.q{--f:grey}.row{background:var(--f)}');
  assert.doesNotMatch(same, /\.q \.row/, 'a container that repeats the root value gets no copy');
});

test('specialiseContextual never emits a bare :root into a selector list', () => {
  // Specialising a :root block would set an inherited colour on <html> and emit
  // both themes' literals with the wrong one last. tokensFor already picks the
  // right theme, so root blocks must be left alone.
  const css = ':root{--x:green}:root[data-theme="light"]{--x:red}.t{color:var(--x)}';
  const out = specialiseContextual(css);
  assert.equal(
    out.match(/:root/g).length, 2,
    `no :root rule may be specialised — the two in the input must be the only two, got: ${out}`,
  );
});

test('a specialised copy never out-ranks a later override of the same property', () => {
  // Later overrides must retain their precedence after specialisation.
  const css = '.t--ok{--x:green}.t--bad{--x:red}.t__a{color:var(--x)}.t--solid .t__a{color:white}';
  const out = specialiseContextual(css);
  const lastCopy = Math.max(out.lastIndexOf('.t--ok .t__a'), out.lastIndexOf('.t--bad .t__a'));
  const override = out.indexOf('.t--solid .t__a');
  assert.ok(lastCopy >= 0, 'the variants are still specialised');
  assert.ok(
    override > lastCopy,
    'the later override must stay after every specialised copy, or it loses the '
    + `cascade it wins in a browser. Got copies ending at ${lastCopy}, override at ${override}:\n${out}`,
  );
});

// ---- the style cache ------------------------------------------------------
//
// The cache exists for speed, and a cache that returns one element's colour for
// another — or one render's colour for the next — turns the gate into a
// confident liar. These tests are about that, not about the speed.

/** A window whose stylesheet is `css`, with `<div class="box" id="b">` inside. */
const boxWindow = (css) => new JSDOM(
  `<!doctype html><html lang="en"><head><style>${css}</style></head>`
  + '<body><div class="box" id="b">x</div></body></html>',
  { pretendToBeVisual: true },
).window;

test('the style cache asks the window once per element and then answers from memory', () => {
  const win = boxWindow('.box{background:rgb(10,20,30)}');
  const real = win.getComputedStyle.bind(win);
  let calls = 0;
  win.getComputedStyle = (node) => { calls += 1; return real(node); };

  const styles = makeStyleCache(win);
  const el = win.document.getElementById('b');
  const first = styles.of(el);
  for (let i = 0; i < 20; i++) styles.of(el);

  assert.equal(calls, 1, `21 lookups of one element must cost one getComputedStyle, cost ${calls}`);
  assert.equal(first.backgroundColor, 'rgb(10, 20, 30)', 'and the answer is still the real one');
  win.close();
});

test('a DOM write through the cache drops the memo, so a state is never read stale', () => {
  // The load-bearing test. The walk sets data-ui-state on an element, reads it,
  // and takes it off again; JSDOM re-resolves the cascade each time (its own
  // _styleCache is wiped by any attribute change on an attached element). A memo
  // that survived the write would report the at-rest colour for the hover pass
  // and the hover colour for whatever came next — silently, and in the direction
  // that invents passing pairs.
  const win = boxWindow(
    '.box{background:rgb(10,20,30)}.box[data-ui-state~="hover"]{background:rgb(200,100,50)}',
  );
  const styles = makeStyleCache(win);
  const el = win.document.getElementById('b');

  assert.equal(styles.of(el).backgroundColor, 'rgb(10, 20, 30)', 'at rest');
  styles.mutate(() => el.setAttribute('data-ui-state', 'hover'));
  assert.equal(styles.of(el).backgroundColor, 'rgb(200, 100, 50)', 'hovered, not the memoised at-rest colour');
  styles.mutate(() => el.removeAttribute('data-ui-state'));
  assert.equal(styles.of(el).backgroundColor, 'rgb(10, 20, 30)', 'back at rest, not the memoised hover colour');
  win.close();
});

test('the memo is dropped even when the DOM write throws', () => {
  const win = boxWindow('.box{background:rgb(10,20,30)}');
  const styles = makeStyleCache(win);
  const el = win.document.getElementById('b');
  styles.of(el);
  assert.throws(() => styles.mutate(() => { throw new Error('render blew up'); }), /render blew up/);
  // Nothing observable changed, so the assertion is about the memo being gone,
  // not about the colour: a write that half-succeeded must not leave a memo
  // describing the DOM as it was before it.
  const real = win.getComputedStyle.bind(win);
  let calls = 0;
  win.getComputedStyle = (node) => { calls += 1; return real(node); };
  styles.of(el);
  assert.equal(calls, 1, 'the memo survived a throwing write');
  win.close();
});

test('a DOM write that bypassed mutate is refused, not answered from the stale memo', () => {
  // The invariant `mutate` only had by convention until now. Three write sites
  // route through it and the test above proves the mechanism; nothing stopped a
  // fourth being added with a bare setAttribute, and a bare setAttribute leaves
  // a memo describing the document as it was one render ago. That is the worst
  // failure this file can have: the gate reports a colour nobody painted, and
  // reports it confidently. The cache watches the document instead of trusting
  // the caller, so the discipline is checked rather than remembered.
  const win = boxWindow(
    '.box{background:rgb(10,20,30)}.box[data-ui-state~="hover"]{background:rgb(200,100,50)}',
  );
  const styles = makeStyleCache(win);
  const el = win.document.getElementById('b');
  assert.equal(styles.of(el).backgroundColor, 'rgb(10, 20, 30)', 'at rest, memoised');

  el.setAttribute('data-ui-state', 'hover'); // the careless fourth write site

  assert.throws(
    () => styles.of(el),
    /bypassed .*mutate/,
    'the cache must refuse to answer after a write it did not see routed through mutate',
  );
  win.close();
});

test('the guard names any unrouted write, not just one on the element being read', () => {
  // The poison does not have to touch the element you go on to read: any write
  // invalidates JSDOM's own cascade cache for the WHOLE document, so every
  // memoised element is stale after any write anywhere.
  const win = boxWindow('.box{background:rgb(10,20,30)}');
  const styles = makeStyleCache(win);
  const el = win.document.getElementById('b');
  styles.of(el);
  win.document.body.appendChild(win.document.createElement('span'));
  assert.throws(() => styles.of(el), /bypassed .*mutate/);
  win.close();
});

test('the guard latches, so the one throw cannot be swallowed and walked past', () => {
  // Draining the record queue is what detects the write, and draining empties
  // it — so an unlatched guard would throw exactly once and then answer stale
  // colours forever after. One try/catch anywhere above would turn the whole
  // invariant into a single swallowed exception.
  const win = boxWindow('.box{background:rgb(10,20,30)}');
  const styles = makeStyleCache(win);
  const el = win.document.getElementById('b');
  styles.of(el);
  el.setAttribute('data-ui-state', 'hover');
  assert.throws(() => styles.of(el), /bypassed .*mutate/, 'the first read after the write');
  assert.throws(() => styles.of(el), /bypassed .*mutate/, 'and every read after that one');
  styles.mutate(() => el.removeAttribute('data-ui-state'));
  assert.throws(
    () => styles.of(el), /bypassed .*mutate/,
    'a later well-behaved write must not clear the record — the walk it poisoned is still the walk',
  );
  win.close();
});

test('a write routed through mutate leaves the cache willing to answer', () => {
  // The other half: the guard must not fire on the discipline it is enforcing,
  // or the walk cannot run at all.
  const win = boxWindow('.box{background:rgb(10,20,30)}');
  const styles = makeStyleCache(win);
  const el = win.document.getElementById('b');
  styles.of(el);
  styles.mutate(() => el.setAttribute('data-ui-state', 'hover'));
  assert.doesNotThrow(() => styles.of(el));
  styles.mutate(() => { win.document.body.innerHTML = '<div class="box" id="b">y</div>'; });
  assert.doesNotThrow(() => styles.of(win.document.getElementById('b')));
  win.close();
});

test('the cache captures a colour when it stores it, not when it is read back', () => {
  // JSDOM resolves color-mix() LAZILY, on the first read of the property, and
  // what it resolves to depends on what else has been looked up by then. Hold a
  // declaration, look at anything else, then read .color: back comes the raw
  // color-mix(), which parseColour cannot read — so the element is dropped from
  // the walk without a word. Caching the declaration OBJECT hit exactly this:
  // twelve solid-toast text pairs stopped being judged, silently, while every
  // reported finding stayed the same. The cache stores values, not declarations.
  const win = new JSDOM(
    '<!doctype html><html lang="en"><head><style>'
    + '.c{color:color-mix(in srgb, rgb(255,255,255) 90%, transparent)}'
    + '</style></head><body><div class="p"><div class="c" id="c">x</div></div></body></html>',
    { pretendToBeVisual: true },
  ).window;
  const styles = makeStyleCache(win);
  const cs = styles.of(win.document.getElementById('c'));
  // Whatever the walk does between storing a style and reading its colour.
  for (const n of win.document.querySelectorAll('*')) styles.of(n).display;

  assert.ok(
    parseColour(cs.color),
    `the walk's parser must be able to read ${JSON.stringify(cs.color)} — an unresolved `
    + 'color-mix() makes the element vanish from the gate instead of failing it',
  );
  assert.equal(cs.color, 'color(srgb 1 1 1 / 0.9)', 'and it is the resolved value, not some other one');
  win.close();
});

test('the cache refuses a property it does not hold, rather than answering undefined', () => {
  // A style the cache does not carry must not read back as undefined: the walk
  // would treat it as an unparseable colour or a missing opacity and skip the
  // element in silence, which is the failure this whole cache has to avoid.
  const win = boxWindow('.box{background:rgb(10,20,30)}');
  const cs = makeStyleCache(win).of(win.document.getElementById('b'));
  assert.equal(cs.backgroundColor, 'rgb(10, 20, 30)', 'a property it does hold');
  // Any property outside CAPTURED will do; this one is outside it because nothing in the
  // walk reads letter spacing. `borderTopColor` used to stand here and now IS captured. #518
  assert.throws(() => cs.letterSpacing, /style cache does not hold "letterSpacing"/);
  win.close();
});

test('a cache cannot answer for an element of another document', () => {
  // The guarantee that makes this safe across theme passes: entries are keyed on
  // the element object itself, and an element belongs to exactly one document.
  // Each walkStories call builds its own DOM and its own cache, so this case
  // should never arise — the test pins the property that makes it harmless if it
  // ever does.
  const a = boxWindow('.box{background:rgb(10,20,30)}');
  const b = boxWindow('.box{background:rgb(200,100,50)}');
  const elA = a.document.getElementById('b');
  const elB = b.document.getElementById('b');

  const styles = makeStyleCache(a);
  assert.equal(styles.of(elA).backgroundColor, 'rgb(10, 20, 30)', "document A's colour");
  assert.notEqual(
    styles.of(elB).backgroundColor, 'rgb(10, 20, 30)',
    "document B's element must not pick up document A's memoised colour",
  );

  // And two caches share no storage, so one theme pass cannot seed the next.
  const other = makeStyleCache(b);
  assert.equal(other.of(elB).backgroundColor, 'rgb(200, 100, 50)', 'a fresh cache resolves against its own document');
  a.close();
  b.close();
});

test('effectiveBackground composites a translucent chain identically with and without the cache', () => {
  // Two translucent layers over an opaque body. Caching the COMPOSITE per
  // element would be a different change from caching getComputedStyle per
  // element, and would have to argue that source-over stays associative down a
  // shared chain. This caches the lookup only, so the composite is still built
  // from scratch per element and the two answers must agree exactly.
  const win = new JSDOM(
    '<!doctype html><html lang="en"><head><style>'
    + 'body{background:rgb(255,255,255)}'
    + '.card{background:rgba(0,0,255,0.5)}'
    + '.inner{background:rgba(255,0,0,0.25)}'
    + '.t{background:transparent}'
    + '</style></head><body><div class="card"><div class="inner"><span class="t" id="t">x</span>'
    + '</div></div></body></html>',
    { pretendToBeVisual: true },
  ).window;
  const el = win.document.getElementById('t');
  const plain = effectiveBackground(el, win);

  // Hand-computed: blue at 0.5 over white is (127.5, 127.5, 255); red at 0.25
  // over that is (159.375, 95.625, 191.25). Pinned so agreement is not agreement
  // on a shared mistake.
  near(plain[0], 159.375, 'red channel');
  near(plain[1], 95.625, 'green channel');
  near(plain[2], 191.25, 'blue channel');

  const styles = makeStyleCache(win);
  const real = win.getComputedStyle.bind(win);
  let calls = 0;
  win.getComputedStyle = (node) => { calls += 1; return real(node); };

  assert.deepEqual(effectiveBackground(el, win, styles.of), plain, 'first cached walk');
  assert.deepEqual(effectiveBackground(el, win, styles.of), plain, 'second cached walk');
  // The chain is span → inner → card → body, and body is opaque so the walk
  // stops there: four nodes, four lookups for both walks together. Eight means
  // the walk is not going through the cache at all.
  assert.equal(calls, 4, `two walks of a four-node chain must cost four lookups, cost ${calls}`);
  win.close();
});

// Surface ring copies must not manufacture a more specific state rule.
test('identical contextual values do not outrank a later state', () => {
  const css = '.surface.a { --ink: red } .surface.b { --ink: red } .item { color: var(--ink) } .item.selected { color: blue }';
  const resolved = substitute(specialiseContextual(css), new Map([['--ink', 'red']]));
  const dom = new JSDOM(`<style>${resolved}</style><div class="surface a"><span class="item selected">Selected</span></div>`);
  assert.equal(dom.window.getComputedStyle(dom.window.document.querySelector('.item')).color, 'rgb(0, 0, 255)');
  dom.window.close();
});

// Variable recipes are substituted before style resolution; they cannot paint a pixel.
test('contextual token recipes do not manufacture selector cross-products', () => {
  const css = '.page{--gap:white}.card{--gap:black}.panel,.dialog{--ring:0 0 0 1px var(--gap)}.label{color:var(--gap)}';
  const out = specialiseContextual(css);
  assert.doesNotMatch(out, /\.page \.panel/);
  assert.match(out, /\.page \.label[^{}]*\{color:white\}/);
  assert.match(out, /\.card \.label[^{}]*\{color:black\}/);
});


test('overlapping state selectors measure once while preserving each element and state', () => {
  const dom = new JSDOM('<div class="a"><button class="a b">Read</button></div>');
  const root = dom.window.document.body;
  const targets = stateTargets(root, { hover: new Set(['.a', '.a.b', '.b']), 'focus-visible': new Set(['button', '.b']) });
  assert.equal(targets.length, 3);
  assert.equal(targets.filter(([el, state]) => el.tagName === 'BUTTON' && state === 'hover').length, 1);
  assert.equal(targets.filter(([el, state]) => el.tagName === 'BUTTON' && state === 'focus-visible').length, 1);
  assert.equal(targets.filter(([el]) => el.tagName === 'DIV').length, 1);
  dom.window.close();
});


test('decoration-only states do not repeat unchanged contrast readings', () => {
  const bases = stateBases(desugar('.link:hover { text-decoration: underline; } .link:focus-visible { outline:2px solid transparent; box-shadow:0 0 0 2px blue; }'));
  assert.equal(bases.hover.size, 0);
  assert.equal(bases['focus-visible'].size, 0);
});

test('colour, background, visibility, thresholds, custom and unknown declarations keep their states', () => {
  for (const declaration of ['color:red', 'background:white', 'background-image:none', 'opacity:.5', 'display:none', 'visibility:hidden', 'font:bold 12px serif', 'font-size:12px', 'font-weight:700', '--ink:red', 'all:initial', 'future-property:unknown']) {
    const bases = stateBases(desugar(`.parent:hover { outline:none; ${declaration}; }`));
    assert.ok(bases.hover.has('.parent'), declaration);
  }
  const descendant = stateBases(desugar('.parent:hover { outline:none } .parent:hover .child {color:red}'));
  assert.ok(descendant.hover.has('.parent'), 'a decorative parent still has a contrast-changing descendant rule');
});

/* ---- a state tag inside :is() or :where() (#521) -------------------------- */

/** The host stateBases would take for one state of one prelude. */
const hostFor = (prelude, state) => {
  const sel = desugar(prelude);
  const i = sel.indexOf(`[data-ui-state~="${state}"]`);
  assert.ok(i >= 0, `${prelude} desugars without a ${state} tag`);
  return stateHost(sel.slice(0, i));
};

test('a state inside :is() or :where() is hosted on the compound in front of it', () => {
  for (const [prelude, state, want] of [
    ['.ui-nav__item:is(:hover, :focus-visible) > .ui-nav__label', 'hover', '.ui-nav__item'],
    ['.ui-nav__item:is(:hover, :focus-visible) > .ui-nav__label', 'focus-visible', '.ui-nav__item'],
    ['.rail .item:where(:hover) .label', 'hover', '.rail .item'],
    ['.a:is(:where(:hover)) .b', 'hover', '.a'],
    ['.a:is(:hover) .b:is(:focus-visible)', 'focus-visible', '.a:is([data-ui-state~="hover"]) .b'],
    ['.plain:hover .child', 'hover', '.plain'],
  ]) {
    assert.equal(hostFor(prelude, state), want, `${prelude} [${state}]`);
  }
});

test('a state inside :not() or :has() yields no host rather than a wrong one', () => {
  for (const prelude of ['.a:not(:hover)', '.a:has(:hover)', '.a:not(:is(:hover))']) {
    assert.equal(hostFor(prelude, 'hover'), '', prelude);
  }
});

test('every state base the kit sheet yields is a selector a browser accepts', () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  const { document } = dom.window;
  const offences = [];
  let counted = 0;
  for (const theme of ['dark', 'light']) {
    const bases = stateBases(kitCssFor(theme).css);
    // DataTable's selection box takes the kit's checkbox hover paint, and the walk must
    // reach it as it reaches the kit's own box. The kit's box takes its hover from its
    // label, which the Row hover of #860 makes one target with the box.
    for (const host of ['.ui-check', '.ui-table__selection input[type="checkbox"]:enabled']) {
      assert.ok(bases.hover.has(host), `${theme}: no hover base for ${host}`);
    }
    for (const state of STATES) {
      for (const base of bases[state]) {
        counted += 1;
        try { document.querySelectorAll(base); } catch { offences.push(`${theme} ${state} :: ${base}`); }
      }
    }
  }
  assert.equal(counted, 748, 'state-base discovery changed: 374 bases per theme, including four link-button states, over two themes. A flat card that frames a row table re-points --table-bg to the page, so the selected and target row hovers in it added 4 per theme (#1009); The two light drawer rows (current, hover) added 1 per theme; the phone icon strip and its hover-name rules went in #592, which took 22 bases per theme with them; the stacked table target and neutral hover went with the stack layout in #736, and React Toast adds 2 bases per theme; #661 adds 7 per theme: the four field focus rules with a transparent border, the table scroll region focus, and the light hover rows of the dropdown and version menus; its round 1 adds the CommandPalette search row, whose divider goes transparent under the ring; #736 adds 1 per theme: a pinned target row under the pointer keeps its opaque pinned cell; the document viewer of #736 adds 6 per theme: that pinned cell reads --table-bg, so the walk now takes it on the card, the page and the viewer stage, each as the table itself and as its ancestor; #736 removes the breadcrumb link hover, 1 per theme; #773 adds 2 per theme: the row above a hovered row and the header over a hovered first row drop their line; #776 adds 2 per theme: a hold-to-confirm button does not move under :active, and a held danger button keeps its pink edge under the pointer; the row table of #770 adds 8 per theme: its hover row, and its selected row under the pointer, which reads --table-bg, so the walk takes it as itself, on the card, the page and the viewer stage; #814 adds 4 per theme: a focused text link and the words that open a readout take room, and a filled cell link and a later cell\'s link take the band\'s room before the name; #811 adds 6 per theme: the drawer group’s dark and light row hover, and the pinned row and the selected row under the pointer, which read the drawer group’s --table-bg, so the walk takes each as the table itself and as its ancestor; #835 adds 1 per theme: an invalid dropdown trigger keeps its pink edge under the pointer; #837 adds 2 per theme: a focused dropdown trigger and the filter bar\'s add control make their edge transparent under the ring; #850 adds 1 per theme: an outline button\'s hover paints its surface; #850 round 35 removes the table reference-link accent hover, 1 per theme; #849 adds 1 per theme: a focused stat change lends back the block room of its ring; #888 adds 1 per theme: the light hover fill of the toast action; the ghost dropdown trigger of #888 adds 4 per theme: its hover fill, and an off ghost trigger that draws no box under the pointer, as a disabled button and as aria-disabled, and under focus; #915 adds 11 per theme: the filter chip\'s edge under the pointer and its resting edge under the ring, both read through :has(), and the press of every menu trigger in the kit sheet, which keeps its hover answer: the dropdown trigger live, invalid and off, the filter chip, the add control live and off, the view switch, the avatar and the account block; with #888 and #915 together, a pressed ghost trigger adds 1 per theme: it keeps its hover fill; the #915 review adds 1 per theme: an aria-disabled ghost trigger pressed with the pointer off it draws no box, and the next #915 review adds 1 per theme for each native off trigger, plain and ghost, pressed with the pointer off it, which keeps its off edge; #888 d76 removes 5 per theme: a focused dropdown row paints no ground of its own, the dropdown and version rows take one quiet ground in both themes, so their two light hover rules went, and the filter bar\'s chosen row takes the kit row\'s hover and focus; #888 d86 adds 2 per theme: the chosen dropdown row and the chosen version row take one tint step more under the pointer; #866 adds 2 per theme: a movable card\'s edge under the pointer and while pressed; #877 adds 1 per theme: an identity link\'s hover paints its stronger ink; #953 adds 1 per theme: a pager glyph step\'s quiet hover fill; #877 removes 6 per theme: a focused field keeps its edge, so the input, textarea, select, dropdown search, dropdown trigger and add control paint nothing new under focus; the one selected style of #877 removes 2 and adds 1 per theme: the shell rail and the light drawer hover rules went, and the account menu\'s current page keeps its fill under the pointer; the #877 fix round adds 48 per theme: the reader now scopes a custom property that one container re-declares, so each of the six floating panels that hand their rows --selected-fill takes 8 hover bases of the rows that read it; #970 adds 2 per theme: an unread row takes one tint step more under the pointer, and a full-width row keeps its text in place under the forced-colours hover border; #970 adds 1 more per theme: a ghost button in a menu panel takes a menu row\'s hover ground and no accent edge; #970 round 4 removes 1 per theme: an unread row has no tint, so it takes no tint step under the pointer; #970 adds 1 per theme: a row with parts paints no hover ground while the pointer is off its title; #988 adds 1 per theme: the chart frame under keyboard focus rings its active bar, stacked part or slice; #979 adds 7 per theme: the soft button\'s hover, the busy soft and busy outline buttons under the pointer and pressed, the primary and ghost accent edge under the pointer, and the field action under the pointer and pressed, and removes the outline button\'s own hover; #987 adds 4 per theme: an open card row under the pointer and pressed, each with its own light band; #979 adds 38 per theme: an unchosen tile\'s hover, now on :enabled, and a block\'s hover on its .ui-check and its .ui-check-item form read --selected-fill, so each takes its own base and 12 more in the six floating panels, as a descendant and on the panel itself, and the old tile hover base went; #979 adds 2 per theme: a dropdown trigger takes the quiet grey fill under the pointer and while pressed; #1009 removes 7 per theme: the feedback widget\'s states and the accent swatch hover went with them; #1018 adds 1 per theme: the focused chosen dropdown row sets its forced-colours ring; #1063 adds 4 per theme: the pressed fill of a button, of a primary button and of a danger button, and the press of a link card, net of the lift and hover base it replaces; the #1063 design review adds 1 per theme: a soft button takes one tone step more when pressed; #1065 removes 1 per theme: a hovered row in a flat table card is square, so the rule that rounded its band ends under the pointer went, and adds 6 per theme: the forced-colours border of a hovered row reads the row floor, which each density of the row table re-declares, and adds 1 per theme: a focused card frame takes a right border that holds the end of its ring; #1061 removes 1 per theme: the flush row\'s forced-colours hover went when every row became a band; #1062 adds 4 per theme: a text link and a standalone link take the accent ink under the pointer and while pressed, and 2 more: a link on the success wash takes its own accent ink under the pointer and while pressed; #1079 removes 18 per theme: a hovered or pressed link keeps its ink, so the text link, the standalone link and the success-wash link take no colour of their own under the pointer or while pressed (6), and the chosen dropdown row paints no fill, so its hover rule, which read --selected-fill in each of the six floating panels as a descendant and on the panel itself, went (12); #1043 adds 4 per theme: a ghost-danger button\'s hover and focus ink, and its busy hover and busy press; #987 adds 1 per theme: a ghost-danger button\'s own press wash; #904 adds 1 per theme: the pager rows select takes the quiet grey fill under the pointer; #860 adds 13 per theme: the Row hover of a box in a list reads --selected-fill, so it takes its own base and 12 more in the six floating panels, as the block hover does, and the box hover moves from the box to its label; #860 adds 28 per theme: the modal and the drawer panel re-declare --selected-fill too, so each takes 14 hover bases of the rows that read it; #1103 adds 5 per theme: the notification row\'s hover, its floating fill in the panel, the row that returns its fill while a person link or a button is under the pointer, the person link\'s hover, and the person link\'s press; #1065 round 2 adds 6 per theme: the selected row hover reads --selected-fill, so the walk takes it in the eight floating panels that re-declare it, as the table itself and as its ancestor, 16 bases, less the five --table-bg contexts it read before, 10 bases; #810 removes 1 per theme: the account menu row\'s forced-colours hover padding went when the row became a .ui-dropdown__item; #1104 adds 3 per theme: a hovered row in a flat table card rounds its band ends again, and its end cells draw its rules round them (1), and the clip of its first cell keeps the round start while a pinned frame holds the ring, under the pointer and under the ring (2); #1106 adds 1 per theme: the empty box of a multiple row takes the strong edge under the pointer; #1150 adds 1 per theme: a focused link button takes side room inside its pill ring; the Tile of #979 adds 18 per theme: a tile under the pointer and pressed, and its hover reads --selected-fill, so it takes 16 more in the eight floating panels that re-declare it, as a descendant and on the panel itself; the RangeSlider of #979 adds 3 per theme: its input under the pointer, pressed and under keyboard focus; #1208 adds 11 per theme: a checked row under the pointer keeps its tint, which reads --table-bg, so the walk takes it as itself and in each of the ten contexts that re-declare --table-bg; #1228 adds 4 per theme: a Confirm body re-declares --table-bg, so the pinned target row and the checked row under the pointer, which read it, take it as the table itself and as its ancestor; #1235 removes 5 per theme: the notification row bases of #1103 went with the panel; #1238 adds 2 per theme: the active dropdown row wraps its label and description under keyboard focus and while pressed, which shows text that the one-line row cuts, so the walk takes the row in both states; #1273 removes those 2 per theme: a readout shows the full text, so the active row no longer wraps');
  assert.deepEqual(offences, [], `a state base no browser would accept:\n  ${offences.join('\n  ')}`);
  dom.window.close();
});

/** The functional pseudo-classes still open at the end of this text. */
const stillOpen = (prefix) => {
  const open = [];
  for (let i = 0; i < prefix.length; i += 1) {
    if (prefix[i] === '\\') { i += 1; continue; }
    if (prefix[i] === '(') open.push((/(:{1,2}[\w-]+)$/.exec(prefix.slice(0, i)) ?? [, '(anonymous)'])[1]);
    else if (prefix[i] === ')') open.pop();
  }
  return open;
};

test('a tag with no host is always inside :not(), never inside :has()', () => {
  const offences = [];
  let hostless = 0;
  for (const theme of ['dark', 'light']) {
    for (const [, selector] of kitCssFor(theme).css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (selector.trimStart().startsWith('@')) continue;
      for (const sel of splitSelectorList(selector)) {
        for (const state of STATES) {
          const i = sel.indexOf(`[data-ui-state~="${state}"]`);
          if (i < 0) continue;
          const prefix = sel.slice(0, i);
          if (stateHost(prefix)) continue;
          hostless += 1;
          const open = stillOpen(prefix);
          if (open.every((name) => name === ':not')) continue;
          offences.push(`${theme} ${state} inside ${open.join(' > ')} :: ${sel.replace(/\s+/g, ' ')}`);
        }
      }
    }
  }
  assert.ok(hostless > 0, 'no tag came back hostless, so this test is measuring nothing');
  assert.deepEqual(offences, [], `a state tag with no host that is not a :not():\n  ${offences.join('\n  ')}`);
});

test('merging shards adds the counts up, unions the catalogue and keeps every record', () => {
  // The merge is the only arithmetic sharding introduces. A count summed twice, a Set
  // overwritten instead of unioned, or a cache figure taken from the last shard would all
  // leave the gate green while it measured a fraction of the kit.
  const shard = (story, judged, ids, queries) => ({
    records: [{ story, ratio: 1 }],
    problems: [`${story} broke`],
    stats: { judged, stories: 1, storyIds: new Set(ids), uaBlue: [story] },
    cache: { queries, lookups: 1, routedWrites: 2 },
  });
  // The ids overlap on purpose: a union dedupes `both:One` and still keeps what only one
  // shard saw, which tells a union apart from the last shard's Set kept whole.
  const merged = mergeWalks([
    shard('a', 3, ['a:One', 'both:One'], 10),
    shard('b', 4, ['b:One', 'both:One'], 20),
  ]);

  assert.equal(merged.stats.judged, 7, 'numbers add');
  assert.equal(merged.stats.stories, 2);
  assert.deepEqual([...merged.stats.storyIds].sort(), ['a:One', 'b:One', 'both:One'],
    'the catalogue is a union');
  assert.deepEqual(merged.stats.uaBlue, ['a', 'b'], 'lists concatenate');
  assert.deepEqual(merged.cache, { queries: 30, lookups: 2, routedWrites: 4 }, 'cache figures add');
  assert.deepEqual(merged.records.map((r) => r.story), ['a', 'b'], 'no record is dropped');
  assert.deepEqual(merged.problems, ['a broke', 'b broke'], 'no problem is swallowed');
  assert.deepEqual(mergeWalks([]).stats.judged, undefined, 'nothing to merge is not a crash');
});

/* The end-to-end comparison: dealt out, the walk answers what one thread answers.
 *
 * Off by default because it costs about twenty seconds — a serial walk plus a shard's cold
 * start, where a shard pays five seconds to parse the kit's stylesheet into a JSDOM of its
 * own. Run it with CONTRAST_SHARD_PARITY=1 when the sharding itself changes.
 *
 * It is not the only thing watching: stories/contrast.test.js asserts each ledger bucket's
 * count and worst ratio exactly, and that the ledger totals what the walk found, on the
 * whole catalogue, every run. A shard that lost a story turns those red.
 *
 * Two cells over multi-file hands, because that is the shape stories/contrast.test.js runs:
 * each thread walks its hand for the dark cell and then for the light one, so the second cell
 * renders modules the first cell's window imported. One cell on one file per thread would not
 * reach that.
 *
 * Limits: three files, and record ORDER is left out of it. Shards finish in the order the
 * threads give them and nothing downstream reads order — groupFindings keys on the pair, not
 * the position. uaBlue is compared sorted for the same reason.
 */
test('the walk dealt out to threads returns what one thread returns', {
  skip: process.env.CONTRAST_SHARD_PARITY !== '1',
}, async () => {
  const files = storyFiles.filter((f) => /components\/(BadgeStatus|Button|Card)\.stories\.js$/.test(f));
  assert.equal(files.length, 3, `${files.length} files matched; the subset has moved`);
  const cells = [{ theme: 'dark', accent: 'default' }, { theme: 'light', accent: 'default' }];

  const serial = await walkCells({ cells, files, shards: 1 });
  const dealt = await walkCells({ cells, files, shards: 2 });

  const by = (r) => `${r.theme}|${r.story}|${r.state}|${r.path}|${r.fg}|${r.bg}|${r.ratio}|${r.unjudgeable}`;
  const counts = (w) => ({ ...w.stats, storyIds: [...w.stats.storyIds].sort(), uaBlue: [...w.stats.uaBlue].sort() });
  assert.deepEqual(dealt.records.map(by).sort(), serial.records.map(by).sort(), 'the same records');
  assert.deepEqual(dealt.problems.sort(), serial.problems.sort(), 'the same problems');
  assert.deepEqual(counts(dealt), counts(serial), 'the same counts');
  assert.deepEqual(dealt.cache, serial.cache, 'the same style-cache figures');
  assert.ok(serial.stats.judged > 0, 'a comparison of two empty walks proves nothing');
});

test('a shard that throws is reported by the story that broke, not as a dead thread', {
  skip: process.env.CONTRAST_SHARD_PARITY !== '1',
}, async () => {
  // The error path across the thread boundary. Without it, a shard's fault is a pending promise
  // or "worker exited with code 1", and the story that broke is nowhere in the message.
  await assert.rejects(
    () => walkCells({ cells: [{ theme: 'dark', accent: 'default' }], shards: 2,
      files: ['components/BadgeStatus.stories.js', 'components/NoSuchStory.stories.js'] }),
    (error) => /NoSuchStory/.test(error.message),
    'the rejection must name the file the shard could not import',
  );
});
