/* Rule: a press shrinks the control to 98% and never moves its box, and a hovered link card casts
 * a deeper shadow at once and never lifts (#1063).
 *
 * Source half, in CI: the press scale token and its reduced-motion value, every `:active` rule that
 * sets a transform (it is the shrink or nothing, so a drop cannot come back), the hover rule of a
 * link card (a shadow in a hover-capable media block, no transform, no transition on the shadow),
 * the full values of --elev-hover in both themes, and the ink on every pressed fill in all eight
 * theme and accent cells. Limits: it reads declarations and resolved tokens. It lays nothing out.
 *
 * Browser half (PRESS=1 with UI_PLAYWRIGHT, optionally UI_CHROME): the computed shadow, scale and
 * box of a button, a field action and a link card in Chromium, in both themes, with a pointer,
 * with touch, under reduced motion and in forced colours. Playwright is not a dependency, so CI
 * skips it and the pull request carries the measurement.
 *
 * why: docs/foundations.md#motion
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { AA_TEXT, colourOf, ratio, tokensFor, substitute } from '../../stories/lib/contrast.js';
import { geometryOf, layersOf } from '../../scripts/lib/box-shadow.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const SHEETS = [
  ...readdirSync(path.join(ROOT, 'src/styles')).filter((f) => f.endsWith('.css')).map((f) => `src/styles/${f}`),
  ...readdirSync(path.join(ROOT, 'react/src')).filter((f) => f.endsWith('.css')).map((f) => `react/src/${f}`),
];
const TOKENS = read('src/tokens/tokens.css');

/** Every leaf rule of a sheet, a media block's too: the body of a rule holds no brace. */
const rulesOf = (css) => [...decomment(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, selector, body]) => ({ selector: selector.trim().replace(/\s+/g, ' '), body }));
const declared = (body, property) => [...body.matchAll(new RegExp(`(?:^|;|\\s)${property}\\s*:\\s*([^;}]+)`, 'g'))]
  .map((m) => m[1].trim());

/** The transform every `:active` rule of the kit sets, with the sheet that sets it. The motion
 *  library's opt-in `.m-press` effect keeps its own 97% and is not a control's press. */
function pressTransforms(sheets = SHEETS.filter((file) => !file.endsWith('/motion.css')).map((file) => ({ file, css: read(file) }))) {
  return sheets.flatMap(({ file, css }) => rulesOf(css)
    .filter(({ selector }) => /:active/.test(selector))
    .flatMap(({ selector, body }) => declared(body, 'transform').map((value) => ({ file, selector, value }))));
}

/** What the transforms of a press break. The shrink is the token, and `none` takes it off. */
const pressFaults = (found) => found
  .filter(({ value }) => value !== 'none' && value !== 'scale(var(--press-scale))')
  .map(({ file, selector, value }) => `${file}: ${selector} presses with ${value}, not the shrink`);

test('a press is the shrink or nothing, and the kit has four shrinks', () => {
  const found = pressTransforms();
  assert.deepEqual(pressFaults(found), []);
  const shrinks = found.filter(({ value }) => value !== 'none').map(({ selector }) => selector);
  assert.equal(shrinks.length, 4, `the shrinks moved: ${shrinks.join(' | ')}`);
  for (const subject of ['.ui-btn:active', '.ui-glyph-action:active:enabled', '.ui-theme-choice__option:active .ui-theme-choice__pic', '.ui-card--interactive:active']) {
    assert.ok(shrinks.includes(subject), `${subject} no longer shrinks`);
  }
});

test('the press check rejects a drop that comes back', () => {
  const sheets = SHEETS.filter((file) => !file.endsWith('/motion.css')).map((file) => ({ file, css: read(file) }));
  const button = sheets.find(({ file }) => file.endsWith('button.css'));
  const drop = { ...button, css: `${button.css}\n.ui-btn.ui-btn--soft:active { transform: translateY(1px); }` };
  assert.deepEqual(pressFaults(pressTransforms(sheets.map((s) => (s === button ? drop : s)))),
    ['src/styles/button.css: .ui-btn.ui-btn--soft:active presses with translateY(1px), not the shrink']);
  assert.deepEqual(pressFaults(pressTransforms(sheets)), [], 'without the mutation the sweep is clean');
});

test('the press scale is 98%, and reduced motion takes the shrink off and keeps the tone', () => {
  const normal = rulesOf(TOKENS.replace(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\n\}\n/, ''));
  assert.deepEqual(normal.flatMap(({ body }) => declared(body, '--press-scale')), ['0.98']);
  const reduced = TOKENS.match(/@media \(prefers-reduced-motion: reduce\) \{\s*:root \{ --press-scale: 1; \}\s*\}/);
  assert.ok(reduced, 'reduced motion no longer sets --press-scale to 1');
  assert.deepEqual(rulesOf(TOKENS).flatMap(({ body }) => declared(body, '--press-tone')), ['10%']);
});

// ---- the card ------------------------------------------------------------------------------

const CARD = decomment(read('src/styles/card.css'));
const cardRules = (css = CARD) => rulesOf(css).filter(({ selector }) => /\.ui-card--interactive/.test(selector));

/** What the hover of a link card does wrong. */
function hoverFaults(css = CARD) {
  const rules = cardRules(css);
  const out = [];
  const hovers = rules.filter(({ selector }) => /:hover/.test(selector));
  const shadowed = hovers.filter(({ body }) => declared(body, 'box-shadow').length);
  if (shadowed.length !== 1 || declared(shadowed[0].body, 'box-shadow')[0] !== 'var(--elev-hover)') {
    out.push('a hovered link card does not cast --elev-hover from one rule');
  }
  for (const { selector, body } of hovers) {
    if (declared(body, 'transform').length || declared(body, 'translate').length) out.push(`${selector} moves the card on hover`);
  }
  for (const { selector, body } of rules.filter(({ body: b }) => declared(b, 'transition').length)) {
    for (const value of declared(body, 'transition')) {
      if (/box-shadow|all/.test(value) || !/^transform var\(--dur-instant\) var\(--ease\)$/.test(value)) {
        out.push(`${selector} transitions ${value}: the shadow comes at once`);
      }
    }
  }
  if (!/@media \(hover: hover\) \{[^}]*\.ui-card--interactive:not\(\.ui-card--flat\):hover[^}]*--elev-hover/.test(css)) {
    out.push('the hover shadow is not limited to a screen that hovers');
  }
  return out;
}

test('a hovered link card casts at once, inside a hover-capable screen, and does not move', () => {
  assert.deepEqual(hoverFaults(), []);
  assert.ok(!/translateY\(-2px\)/.test(CARD), 'the 2px lift is back');
});

test('the hover check rejects a lift, a faded shadow and a shadow on touch', () => {
  assert.notEqual(hoverFaults(`${CARD}\n.ui-card--interactive:hover { transform: translateY(-2px); }`).length, 0);
  assert.notEqual(hoverFaults(CARD.replace('transition: transform var(--dur-instant) var(--ease);', 'transition: transform var(--dur-instant) var(--ease), box-shadow var(--dur-fast);')).length, 0);
  assert.notEqual(hoverFaults(CARD.replace('@media (hover: hover) {', '@media (min-width: 0px) {')).length, 0);
  assert.deepEqual(hoverFaults(), [], 'without the mutations the check is clean');
});

/** The geometry of each layer of --elev-hover in a theme, read from the resolved token. */
const hoverLayers = (theme) => layersOf(substitute('var(--elev-hover)', tokensFor(theme)))
  .map((layer) => ({ inset: /(^|\s)inset(\s|$)/.test(layer), ...geometryOf(layer), layer }));

test('--elev-hover is the measured pair in light, and the deeper cast with a top edge in dark', () => {
  const light = hoverLayers('light');
  assert.deepEqual(light.map(({ inset, x, y, blur, spread }) => [inset, x, y, blur, spread]),
    [[false, 0, 4, 6, -1], [false, 0, 2, 4, -2]]);
  const dark = hoverLayers('dark');
  assert.deepEqual(dark.map(({ inset, x, y, blur, spread }) => [inset, x, y, blur, spread]),
    [[false, 0, 10, 24, -8], [false, 0, 2, 6, -2], [true, 0, 1, 0, 0]]);
  // The top edge is what lets the hover read in dark, so it is a light ink and not a cast.
  assert.match(dark[2].layer, /color-mix\(in srgb, #ffffff 7%, transparent\)$/);
  assert.match(light[0].layer, /#1e1e32 10%/);
});

// ---- the tone ------------------------------------------------------------------------------

const ACCENTS = ['default', ...new Set([...read('src/tokens/accents.css').matchAll(/\[data-accent="([\w-]+)"\]/g)].map((m) => m[1]))];
const CELLS = ['dark', 'light'].flatMap((theme) => ACCENTS.map((accent) => ({ theme, accent })));
/** The hover brightness a primary button keeps while pressed: the filter scales each channel. */
const bright = (c, k) => c.slice(0, 3).map((v) => Math.min(255, v * k)).concat(1);

test('every pressed fill keeps its ink above the text floor, in all eight cells', () => {
  assert.equal(CELLS.length, 8, 'the cells moved');
  const faults = [];
  for (const { theme, accent } of CELLS) {
    const vars = tokensFor(theme, accent);
    const tone = Number.parseFloat(vars.get('--press-tone'));
    assert.equal(tone, 10);
    const fill = colourOf(`color-mix(in srgb, var(--accent-strong) ${100 - tone}%, var(--color-apliteni-primary-black))`, vars);
    const ink = colourOf('var(--accent-contrast)', vars);
    // The primary hover brightens by 1.1 and a press keeps the pointer, so the worse is judged.
    for (const [name, c] of [['pressed', fill], ['pressed under the hover brightness', bright(fill, 1.1)]]) {
      const r = ratio(ink, c);
      if (r < AA_TEXT) faults.push(`${theme}/${accent}: primary ${name} ${r.toFixed(2)}:1`);
    }
    const neutral = colourOf('var(--press-fill)', vars);
    const soft = colourOf(`color-mix(in srgb, var(--press-fill) ${100 - tone}%, var(--text))`, vars);
    for (const name of ['--text', '--strong']) {
      const r = ratio(colourOf(`var(${name})`, vars), soft);
      if (r < AA_TEXT) faults.push(`${theme}/${accent}: ${name} on the pressed soft fill ${r.toFixed(2)}:1`);
    }
    for (const name of ['--text', '--strong']) {
      const r = ratio(colourOf(`var(${name})`, vars), neutral);
      if (r < AA_TEXT) faults.push(`${theme}/${accent}: ${name} on the pressed neutral fill ${r.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(faults, []);
});

// ---- the browser ---------------------------------------------------------------------------

const { env } = process;
const SHEET = [...read('src/index.css').matchAll(/@import "\.\/([^"]+)"/g)].map((m) => read(`src/${m[1]}`)).join('\n');
const MARKUP = `<main style="display:flex;flex-direction:column;gap:24px;padding:32px;width:420px">
  <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center">
    <button class="ui-btn ui-btn--primary" id="primary">Save</button>
    <button class="ui-btn" id="plain">Cancel</button>
    <button class="ui-btn ui-btn--ghost" id="ghost">Skip</button>
    <button class="ui-btn ui-btn--soft" id="soft-btn">Later</button>
    <button class="ui-btn ui-btn--danger" id="danger">Delete</button>
    <div class="ui-dropdown open"><div class="ui-dropdown__panel" style="position:static;padding:4px"><button class="ui-btn ui-btn--ghost" id="panel-ghost">Close</button></div></div>
    <button class="ui-btn ui-btn--ghost ui-pager__step" id="pager-ghost" aria-label="Next"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="m9 6 6 6-6 6"/></svg></button>
    <button class="ui-glyph-action" id="glyph" aria-label="Clear"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
  </div>
  <a class="ui-card ui-card--soft ui-card--interactive" id="soft" href="#a"><h2 class="ui-card__title">Bank statement</h2><p class="ui-card__sub">October</p></a>
  <a class="ui-card ui-card--raised ui-card--interactive" id="raised" href="#b"><h2 class="ui-card__title">Payroll</h2><p class="ui-card__sub">November</p></a>
</main>`;

/** The buttons and field actions that take one tone step on a press. */
const TONED = ['#primary', '#plain', '#ghost', '#soft-btn', '#danger', '#panel-ghost', '#pager-ghost', '#glyph'];

async function measure(css, { theme, reduced = false, forced = false, touch = false }) {
  const pw = await import(env.UI_PLAYWRIGHT || 'playwright');
  const { chromium } = pw.chromium ? pw : pw.default;
  const browser = await chromium.launch({ executablePath: env.UI_CHROME || undefined });
  try {
    const context = await browser.newContext({
      viewport: { width: 520, height: 700 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: reduced ? 'reduce' : 'no-preference',
      forcedColors: forced ? 'active' : 'none',
    });
    const page = await context.newPage();
    await page.setContent(`<!doctype html><html lang="en" data-theme="${theme}"><head><style>${css}</style></head><body>${MARKUP}</body></html>`, { waitUntil: 'load' });
    const read = (sel) => page.evaluate((s) => {
      const el = document.querySelector(s);
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { top: r.top, left: r.left, width: r.width, height: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2,
        box: [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight], transform: cs.transform,
        shadow: cs.boxShadow, background: cs.backgroundColor, outline: `${cs.outlineStyle} ${cs.outlineWidth}` };
    }, sel);
    const expected = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.boxShadow = 'var(--elev-hover)';
      document.body.append(probe);
      return getComputedStyle(probe).boxShadow;
    });
    const out = { expected };
    for (const sel of [...TONED, '#soft', '#raised']) {
      const rest = await read(sel);
      const box = await page.locator(sel).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(250);
      const hover = await read(sel);
      await page.mouse.down();
      await page.waitForTimeout(250);
      const pressed = await read(sel);
      await page.mouse.up();
      await page.mouse.move(0, 0);
      out[sel] = { rest, hover, pressed };
    }
    await context.close();
    return out;
  } finally {
    await browser.close();
  }
}

/** The numbers a computed box-shadow holds: every length and channel, so a truncated value fails. */
const numbers = (shadow) => (shadow.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const layerCount = (shadow) => layersOf(shadow).length;
const scaleOf = (transform) => (transform === 'none' ? 1 : Number.parseFloat(/matrix\(([\d.]+)/.exec(transform)[1]));
/** The layout box is the offset box, which a transform does not change. */
const sameBox = (a, b) => a.box.every((v, i) => v === b.box[i]);
const sameCentre = (a, b) => Math.abs(a.cx - b.cx) < 0.5 && Math.abs(a.cy - b.cy) < 0.5;

/** What a measured page gets wrong, for one theme and input. One body, so the gate and its mutation run the same code. */
function browserFaults(m, { theme, reduced, forced, touch }) {
  const out = [];
  const at = (sel, what) => `${theme}${reduced ? ' reduced' : ''}${forced ? ' forced' : ''}${touch ? ' touch' : ''} ${sel} ${what}`;
  for (const sel of [...TONED, '#soft', '#raised']) {
    const { rest, hover, pressed } = m[sel];
    if (!sameBox(rest, hover) || !sameBox(rest, pressed)) out.push(at(sel, 'moved its layout box'));
    if (hover.transform !== 'none' || !sameCentre(rest, hover)) out.push(at(sel, `moves on hover (${hover.transform})`));
    if (!sameCentre(rest, pressed)) out.push(at(sel, 'shrinks about a point other than its centre'));
    const shrink = scaleOf(pressed.transform);
    if (reduced ? shrink !== 1 : Math.abs(shrink - 0.98) > 0.0005) out.push(at(sel, `pressed to scale ${shrink}`));
    if (forced) {
      if (!/^solid 2px/.test(pressed.outline)) out.push(at(sel, `shows no press outline (${pressed.outline})`));
      if (/^#(soft|raised)$/.test(sel) && !/^solid 2px/.test(hover.outline)) out.push(at(sel, `shows no hover outline (${hover.outline})`));
      continue;
    }
    if (TONED.includes(sel)) {
      // A pointer press is also a hover, so the step is judged against the hover fill, and a
      // primary button against its rest fill, because its hover only brightens it.
      const from = sel === '#primary' ? rest : hover;
      if (from.background === pressed.background) out.push(at(sel, 'takes no tone step on press'));
    } else if (touch) {
      if (hover.shadow !== rest.shadow) out.push(at(sel, 'shows a hover shadow on touch'));
    } else {
      const full = numbers(m.expected);
      if (hover.shadow !== m.expected || layerCount(hover.shadow) < 2 || numbers(hover.shadow).length !== full.length) {
        out.push(at(sel, `hover casts "${hover.shadow}", not "${m.expected}"`));
      }
      if (rest.shadow === hover.shadow) out.push(at(sel, 'casts nothing deeper on hover'));
    }
  }
  return out;
}

const INPUTS = [{ theme: 'light' }, { theme: 'dark' }, { theme: 'light', reduced: true }, { theme: 'dark', reduced: true },
  { theme: 'light', touch: true }, { theme: 'dark', touch: true }, { theme: 'light', forced: true }, { theme: 'dark', forced: true }];

test('measured in Chromium: the press, the card hover and their fallbacks', {
  skip: !env.PRESS && 'set PRESS=1 and UI_PLAYWRIGHT to run the Chrome layout gate',
}, async (t) => {
  let faults = [];
  for (const input of INPUTS) {
    const m = await measure(SHEET, input);
    if (!input.touch && !input.forced && !input.reduced) {
      t.diagnostic(`${input.theme} --elev-hover computes to: ${m.expected}`);
      t.diagnostic(`${input.theme} soft card hover: ${m['#soft'].hover.shadow}`);
      t.diagnostic(`${input.theme} primary pressed: ${m['#primary'].pressed.background}, transform ${m['#primary'].pressed.transform}`);
    }
    faults = faults.concat(browserFaults(m, input));
  }
  assert.deepEqual(faults, []);
  await t.test('the gate rejects a card that lifts on hover', async () => {
    const lifted = await measure(`${SHEET}\n.ui-card--interactive:hover { transform: translateY(-2px); }`, { theme: 'light' });
    assert.notEqual(browserFaults(lifted, { theme: 'light' }).length, 0);
  });
  await t.test('the gate rejects a button that drops on press', async () => {
    const dropped = await measure(`${SHEET}\n.ui-btn:active { transform: translateY(1px); }`, { theme: 'light' });
    assert.notEqual(browserFaults(dropped, { theme: 'light' }).length, 0);
  });
});
