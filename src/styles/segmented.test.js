// Source CSS contracts. Nothing here lays anything out: the rendered outcome —
// two rows at a phone width, one at 1280, no tab past the strip's edge — is
// measured in a browser by stories/segmented-wrap.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const css = readFileSync(new URL('./segmented.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
const valueOf = (selector, prop) => {
  const matches = rules.filter(rule => rule.selector === selector);
  assert.equal(matches.length, 1, `expected one rule for ${selector}`);
  return new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(matches[0].body)?.[1].trim();
};

test('pill strips wrap within their container', () => {
  assert.equal(valueOf('.ui-seg', 'flex-wrap'), 'wrap', 'long pill strips must wrap rather than widen the page');
});

// What the chosen tab says, read off the sheet. The rendered half — where the
// bar lands inside the tab, and that a reader can tell the rows apart — is
// stories/segmented-wrap.test.js's; this file holds the declarations that half
// depends on, so deleting one fails here without a browser.
// Top-level rules only: the forced-colours restatement below repeats these
// selectors, and reading the two as one would compare a rule against its own
// exception.
const topLevel = (text) => {
  let depth = 0, out = '', skipping = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '{') depth += 1;
    if (!skipping && ch === '{' && /@[a-z-]+[^{}]*$/i.test(out)) { skipping = depth; out = out.replace(/@[a-z-]+[^{}]*$/i, ''); }
    if (!skipping) out += ch;
    if (ch === '}') { depth -= 1; if (skipping && depth < skipping) skipping = 0; }
  }
  return out;
};
const baseCss = topLevel(css);
const ruleBody = (text, selector) => {
  const found = [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, sel]) => splitSelectorList(sel).includes(selector));
  assert.equal(found.length, 1, `expected one rule for ${selector}`);
  return found[0][2];
};
const decl = (body, prop) => new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(body)?.[1].trim();
const splitSelectors = splitSelectorList;
const specificity = (selector) => [
  [...selector.matchAll(/#[\w-]+/g)].length,
  [...selector.matchAll(/\.[\w-]+|\[[^\]]+\]|:[\w-]+(?:\([^)]*\))?/g)].length,
  [...selector.replace(/:[\w-]+(?:\([^)]*\))?/g, '').matchAll(/(^|[\s>+~])button\b/g)].length,
];
const compareSpec = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const buttonSelectorMatches = (selector, classes) => {
  if (!/(^|[\s>+~])button\b/.test(selector)) return false;
  const beforeButton = selector.replace(/\s*button\b.*$/, '');
  const selectorClasses = [...beforeButton.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
  return selectorClasses.every((name) => classes.includes(name));
};
const cascadeDecl = (text, classes, prop) => {
  let winner;
  [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].forEach(([, selectorList, body], order) => {
    for (const selector of splitSelectors(selectorList)) {
      if (!buttonSelectorMatches(selector, classes)) continue;
      const value = decl(body, prop);
      if (value === undefined) continue;
      const spec = specificity(selector);
      if (!winner || compareSpec(spec, winner.spec) > 0 || (compareSpec(spec, winner.spec) === 0 && order > winner.order)) {
        winner = { value, spec, order, selector };
      }
    }
  });
  return winner;
};
const moveSmButtonRuleLast = (text) => {
  const rule = /\.ui-seg--sm button\s*\{[^{}]*\}/.exec(text);
  assert.ok(rule, 'expected the compact pill rule to exist');
  return `${text.slice(0, rule.index)}${text.slice(rule.index + rule[0].length)}\n${rule[0]}`;
};
const pxOf = (value) => {
  if (value === 'var(--tap-min, 44px)') return 44;
  if (value === 'var(--space-6)') return 24;
  if (value === 'var(--space-3)') return 12;
  if (value === 'var(--space-1) var(--space-3)') return 4;
  throw new Error(`no px mapping for ${value}`);
};

// guidelines/layout-and-density.md, the spacing scale: the step is 12px and 13px
// is the kind of value the rule names. The tab's height comes from the tap floor
// token instead of a padding sum, which is also what makes it independent of the
// font — the off-scale padding it replaced drew 41 without the webfont.
test('the underline tab pads off the scale and draws the tap floor on both axes', () => {
  const tab = ruleBody(baseCss, '.ui-seg--underline button');
  const padding = decl(tab, 'padding');
  assert.match(
    padding, /^var\(--space-\d+\)(\s+var\(--space-\d+\))?$/,
    `the tab pads \`${padding}\`; every side has to be a step of the scale`,
  );
  assert.match(decl(tab, 'min-height'), /^var\(--tap-min(,\s*44px)?\)$/, 'the drawn height is the floor');
  // #834: a two-letter tab drew 42px wide.
  assert.match(decl(tab, 'min-width') ?? '', /^var\(--tap-min(,\s*44px)?\)$/, 'the drawn width is the floor');
});

test('the underline small tab keeps its floor when the compact pill rule is later', () => {
  // The reader page promises that size="sm" compacts only the type for the
  // underline appearance. This test moves the compact pill rule to the end in
  // memory, so the promise must be held by selector reach and not by sheet order.
  const moved = moveSmButtonRuleLast(baseCss);
  const classes = ['ui-seg', 'ui-seg--underline', 'ui-seg--sm'];
  const minHeight = cascadeDecl(moved, classes, 'min-height');
  const padding = cascadeDecl(moved, classes, 'padding');
  const fontSize = cascadeDecl(moved, classes, 'font-size');
  const drawn = pxOf(minHeight?.value);
  const tapLayer = Math.min(44, drawn + 4);

  assert.equal(
    drawn,
    44,
    `source-order mutation computed drawn height ${drawn}px and tap layer ${tapLayer}px `
    + `from ${minHeight?.selector}; the underline small tab must keep the 44px floor`,
  );
  assert.equal(padding?.value, 'var(--space-3)', `source-order mutation let ${padding?.selector} set padding`);
  assert.equal(fontSize?.value, 'var(--text-sm)', 'size="sm" still owns the compact type size');
});

test('the chosen tab is a weight step and one bar, and draws no box', () => {
  const tab = ruleBody(baseCss, '.ui-seg--underline button.is-active');
  const resting = ruleBody(baseCss, '.ui-seg--underline button');
  // Artur, #527 round r31: the plate and the upright rail together read as a
  // list-row grip, so a reader offered to drag the strip. Both are gone, and
  // neither may come back without this failing.
  assert.equal(decl(tab, 'background'), 'none', 'the chosen tab keeps the ground it stands on');
  // #832 gave a chosen pill an accent edge; the tab takes it off, so the bar stays the one mark.
  assert.equal(decl(tab, 'box-shadow'), 'none', 'the chosen tab draws no hairline of its own');
  assert.equal(decl(tab, 'border'), undefined);
  assert.equal(decl(tab, 'border-bottom'), undefined, 'the rail on the tab\'s own edge is what the inset bar replaced');
  // The pill rule above used to paint an accent outline on every chosen button, and
  // this rule cancelled it with `outline: 0` — a second accent mark on a tab that
  // already had one (#544). #578 round r34 took that outline off the pill rule, so
  // there is nothing to cancel and nothing here may write the property: an `outline`
  // on a chosen tab outranks the kit's focus rule and silences the band.
  assert.equal(decl(ruleBody(baseCss, '.ui-seg button.is-active'), 'outline'), undefined,
    'a chosen pill marks itself with its fill; an outline is what focus draws');
  assert.equal(decl(tab, 'outline'), undefined,
    'the chosen tab writes no outline, so the kit\'s focus rule reaches it');

  // The type step. Both halves are read, because one alone is not a step: a
  // resting tab at --semibold and a chosen tab at --semibold say the same thing.
  assert.equal(decl(resting, 'font-weight'), 'var(--weight-medium)', 'a reading label sits a weight below the chosen one');
  assert.equal(decl(tab, 'font-weight'), 'var(--weight-semibold)');
  assert.equal(decl(tab, 'color'), 'var(--strong)', 'the ink steps with the weight');
  // Nothing resting is drawn as unavailable: the kit's body rank, not its muted
  // one. guidelines/labels-and-titles.md
  assert.equal(decl(ruleBody(baseCss, '.ui-seg button'), 'color'), 'var(--text)');

  // Every tab reserves the bar; only the chosen one draws it.
  const slot = ruleBody(baseCss, '.ui-seg--underline button::before');
  const bar = ruleBody(baseCss, '.ui-seg--underline button.is-active::before');
  assert.equal(decl(slot, 'height'), '2px');
  assert.equal(decl(slot, 'background'), 'var(--strong)');
  assert.equal(decl(slot, 'opacity'), '0', 'a resting tab reserves the slot and draws nothing in it');
  assert.equal(decl(bar, 'opacity'), '1');
  // Inset on three sides, which is the whole of why the strip can wrap: a mark
  // on the tab's bottom edge is a mark on the line between two rows, and the
  // reader picks which row it belongs to.
  assert.equal(decl(slot, 'left'), 'var(--space-3)', 'the bar spans the label, not the tab');
  assert.equal(decl(slot, 'right'), 'var(--space-3)');
  assert.ok(/^[1-9]/.test(decl(slot, 'bottom') ?? ''), 'the bar stands clear of the tab\'s bottom edge');
  assert.equal(decl(slot, 'top'), undefined, 'the bar is under the label, not beside it');
  assert.equal(decl(slot, 'width'), undefined);
});

test('the mark grows in place, the way the kit\'s other underline tab does', () => {
  // The bar is reserved on every tab and revealed on the chosen one, which is
  // the only structure that can animate it: a mark that exists only while it is
  // chosen has nothing to transition from. nav.css reaches the same picture
  // declaration for declaration, so the two are read against each other — a
  // strip that snapped the mark between tabs would be the one place in the kit
  // that does. guidelines/motion.md
  const slot = ruleBody(baseCss, '.ui-seg--underline button::before');
  const navSlot = ruleBody(topLevel(readFileSync(new URL('./nav.css', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')), '.ui-nav--tabs.is-underline .ui-nav__tab::after');
  for (const prop of ['height', 'border-radius', 'opacity', 'transform', 'transition']) {
    assert.equal(decl(slot, prop), decl(navSlot, prop), `the bar's ${prop} is the kit's underline tab's`);
  }
  // The segmented bar is the neutral strong ink now, while the nav tab bar keeps its accent;
  // the two no longer share a colour, so it is asserted apart from the structure above.
  assert.equal(decl(slot, 'background'), 'var(--strong)', 'the segmented bar draws the strong ink');
  assert.equal(decl(navSlot, 'background'), 'var(--accent)', 'the nav tab bar still draws the accent');
  assert.equal(decl(ruleBody(baseCss, '.ui-seg--underline button.is-active::before'), 'transform'), 'scaleX(1)');
});

test('the chosen tab keeps the kit ring rather than falling back to the browser\'s', () => {
  // The band is the shared rule's, and it reaches a chosen tab because nothing on the
  // chosen-tab path writes `outline` any more. While `outline: 0` stood there it did:
  // it reaches (0,3,0) against the focus rule's (0,2,1), so the tab focused with
  // nothing under it, and the rule had to be restated at the same reach. Artur
  // rejected a native outline on #457.
  const ring = ruleBody(baseCss, '.ui-seg button:focus-visible');
  assert.equal(decl(ring, 'outline'), 'var(--ring)', 'the shared rule carries the band');
  assert.equal(decl(ring, 'outline-offset'), 'var(--ring-offset)', 'and the offset that places it');
  // Every always-on rule on the chosen-tab path, in both spellings the factory emits.
  // One of these writing `outline` outranks the shared rule and silences the band,
  // which is the defect this reading exists for.
  for (const selector of [
    '.ui-seg button.is-active', '.ui-seg button[aria-pressed="true"]',
    '.ui-seg button[aria-selected="true"]',
    '.ui-seg--underline button', '.ui-seg--underline button.is-active',
    '.ui-seg--underline button[aria-pressed="true"]',
  ]) {
    assert.equal(decl(ruleBody(baseCss, selector), 'outline'), undefined,
      `${selector} writes an outline, which outranks the kit's focus rule and silences the band`);
  }
});

test('the underline strip draws no rule under its tabs', () => {
  // Artur, on #545: the line under the strip reads as noise. The selection is
  // the chosen tab's own label now, so the rule marked nothing.
  const strip = ruleBody(baseCss, '.ui-seg--underline');
  assert.equal(decl(strip, 'border-bottom'), undefined, 'the strip declares no bottom rule');
  assert.equal(decl(strip, 'border'), undefined);
  assert.equal(decl(ruleBody(baseCss, '.ui-seg--underline button'), 'border-bottom'), undefined, 'no tab reserves a rail');
  // The rows close back to the track's own gap, because a contained highlight
  // belongs to no row but its own. stories/segmented-wrap.test.js measures it.
  assert.equal(decl(strip, 'row-gap'), 'var(--space-1)');
});

test('underline strips wrap and clip nothing', () => {
  // Both declarations are read, so dropping either one fails here rather than in
  // a screenshot. `overflow: visible` is the initial value, so this catches the
  // declaration going missing and NOT clipping reintroduced by a parent or a
  // later rule; stories/segmented-wrap.test.js measures the rendered outcome.
  assert.equal(valueOf('.ui-seg--underline', 'flex-wrap'), 'wrap', 'underline tabs must wrap rather than hide the ones past the fold');
  assert.equal(valueOf('.ui-seg--underline', 'overflow'), 'visible', 'a scroll box would clip the focus ring against the strip padding');
});

// #979: a tile. The chosen one takes the one selected style and drops its edge. The fill alone
// is under 3:1 on the page, so the label turns semibold too. It shows no check: the owner, r83.
test('the default tile marks the chosen option with the selected pair, no edge, the semibold label and no check', () => {
  for (const selector of ['.ui-seg button.is-active', '.ui-seg button[aria-checked="true"]',
    '.ui-seg button[aria-pressed="true"]', '.ui-seg button[aria-selected="true"]']) {
    const tile = ruleBody(baseCss, selector);
    assert.equal(decl(tile, 'color'), 'var(--selected-ink)', `${selector}: the ink is the selected ink`);
    assert.equal(decl(tile, 'background'), 'var(--selected-fill)', `${selector}: the fill is the selected fill`);
    assert.equal(decl(tile, 'border-color'), 'transparent', `${selector}: the chosen tile drops its edge`);
    assert.equal(decl(tile, 'font-weight'), 'var(--weight-semibold)', `${selector}: the chosen label is semibold`);
  }
  const tile = ruleBody(baseCss, '.ui-seg button');
  assert.equal(decl(tile, 'border'), '1px solid var(--control-edge)', 'a tile has the control edge');
  assert.equal(decl(tile, 'border-radius'), 'var(--radius-xs)', 'a tile has the small corner of a box');
  assert.equal(decl(tile, 'font-weight'), 'var(--weight-medium)', 'a tile that is not chosen keeps the medium weight');
  assert.equal(decl(tile, 'padding'), 'var(--space-2) var(--space-4)', 'a tile keeps no slot for a check');
  const check = [...baseCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, sel]) => /::(before|after)\s*$/.test(sel.trim()) && /\.ui-seg\b/.test(sel) && !sel.includes('underline'));
  assert.equal(check, undefined, 'a rule draws a mark on a chosen tile');
});

test('the accent pill takes the accent fill and edge only with the accent form', () => {
  const pill = ruleBody(baseCss, '.ui-seg--accent button.is-active');
  assert.equal(decl(pill, 'color'), 'var(--accent-contrast)', 'the accent ink is the accent contrast');
  assert.equal(decl(pill, 'background'), 'var(--accent-strong)', 'the accent fill is the accent strong');
  assert.equal(decl(pill, 'border-color'), 'var(--accent)', 'the accent tile carries its edge');
});

test('the accent block sits between the default pill and the underline and disabled restatements', () => {
  const at = (selector) => {
    const index = rules.findIndex((rule) => splitSelectors(rule.selector).includes(selector));
    assert.notEqual(index, -1, `expected a rule for ${selector}`);
    return index;
  };
  const defaultPill = at('.ui-seg button.is-active');
  const accentPill = at('.ui-seg--accent button.is-active');
  const underline = at('.ui-seg--underline button.is-active');
  const disabled = at('.ui-seg button.is-active:where(:disabled)');
  assert.ok(defaultPill < accentPill, 'the accent fill must follow the default pill so it wins the selected fill');
  assert.ok(accentPill < underline, 'the accent fill must precede the underline no-fill so a tab keeps its bar-only mark');
  assert.ok(accentPill < disabled, 'the accent fill must precede the disabled surface so a disabled choice stays quiet');
});

test('the underline bar is the strong ink by default, and the accent only with the accent form', () => {
  const bar = ruleBody(baseCss, '.ui-seg--underline button::before');
  assert.equal(decl(bar, 'background'), 'var(--strong)', 'the default bar draws the strong ink');
  assert.equal(decl(ruleBody(baseCss, '.ui-seg--accent.ui-seg--underline button::before'), 'background'), 'var(--accent)', 'the accent bar draws the accent');
});

test('the wordless option is a 32px tile: the 20px icon, 5px inside and the 1px edge, kept on phones', () => {
  // The owner chose the 32px size (d54). The track is gone (#979), so the tile carries the
  // whole 32px itself, and below the phone step its 44px tap zone reaches past it.
  const button = ruleBody(baseCss, '.ui-seg button.ui-seg--icon');
  assert.equal(decl(button, 'padding'), '5px', 'the wordless tile pads 5px inside the 20px icon');
  assert.equal(20 + 2 * 5 + 2 * 1, 32, 'the 20px icon, the padding and the edge make 32px');
  const icon = ruleBody(baseCss, '.ui-seg button.ui-seg--icon svg');
  assert.equal(decl(icon, 'width'), '20px');
  assert.equal(decl(icon, 'height'), '20px');
  // The phone tightening is for month labels; it must skip the wordless button,
  // or the 5px padding loses there and the tile grows.
  const phone = /@media \(max-width:\s*560px\)\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(
    phone,
    /\.ui-seg:not\(\.ui-seg--sm\):not\(\.ui-seg--underline\) button:not\(\.ui-seg--icon\)\s*\{/,
    'the phone tightening must exclude the wordless button with :not(.ui-seg--icon)',
  );
});
