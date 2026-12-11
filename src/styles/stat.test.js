// What stat.css guarantees. jsdom lays nothing out and resolves no @container,
// so the layout guarantees are held by their structure and the fold widths by
// the reader page's table they were measured for; the cascade between the
// sheet's own rules is resolved in jsdom.
//
// Two reader pages are read, because the two tables live where their readers
// are: the type ranks are a foundation and the band's folds are the band's own.
// why: docs/components/tables-and-figures.md#stat-bands
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { markup } from '../../stories/lib/react-markup.js';
import { substitute, tokensFor } from '../../stories/lib/contrast.js';

/** The React band's markup, as a page gets it from a server. */
const statBand = (opts) => markup(({ h, kit }) => h(kit.StatBand, opts));
import { splitSelectorList } from '../../scripts/lib/selector-list.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const RAW = readFileSync(path.join(here, 'stat.css'), 'utf8');
const CSS = decomment(RAW);
const FOUNDATIONS = readFileSync(path.join(here, '../../docs/foundations.md'), 'utf8');
const COMPONENTS_DOC = readFileSync(path.join(here, '../../docs/components/tables-and-figures.md'), 'utf8');
const TOKENS = readFileSync(path.join(here, '../tokens/tokens.css'), 'utf8');

const rules = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((m) => !m[1].trim().startsWith('@'))
  .map((m) => ({ selector: m[1].trim().replace(/\s+/g, ' '), body: m[2] }));
const valueOf = (body, prop) => (new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(body) || [])[1]?.trim() ?? null;
const ruleFor = (selector) => rules.find((r) => r.selector === selector);
const TOUCH = '(max-width: 560px) and (pointer: coarse)';
const TARGET = '.ui-stat__delta .ui-tip-host > .ui-focusable';
const touchRules = [...(/@media \(max-width: 560px\) and \(pointer: coarse\) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/.exec(CSS)?.[1] ?? '')
  .matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim().replace(/\s+/g, ' '), body: m[2] }));

test('the sheet is being read', () => {
  assert.ok(rules.length >= 20, `parsed ${rules.length} rules out of stat.css`);
});

test('a figure never breaks across lines, and its digits sit on one grid', () => {
  const value = ruleFor('.ui-stat__value');
  assert.ok(value, '.ui-stat__value has no rule of its own');
  assert.equal(valueOf(value.body, 'white-space'), 'nowrap', 'a figure can break, and `€` can land on a line of its own');
  assert.equal(valueOf(value.body, 'font-variant-numeric'), 'tabular-nums');
  assert.equal(valueOf(ruleFor('.ui-stat__change').body, 'white-space'), 'nowrap', 'a change like −61.8% can break at its sign');
});

// A rule on the figure's <dd>s outranked the value's, change's and trend's own
// margins once, and every screenshot showed a value flush under its label.
test('each part of a figure keeps the spacing its own rule gives it', async () => {
  const sheet = substitute(RAW, tokensFor('dark', 'default'));
  const doc = new JSDOM(`<!doctype html><html><head><style>${sheet}</style></head><body>${await statBand({
    stats: [
      { label: 'Income', value: '€ 1', delta: { value: '+1%' }, trend: '<svg width="1" height="1"></svg>' },
      { label: 'Gross margin', value: '36.1%', caption: 'of income' },
    ],
  })}</body></html>`).window;
  const margin = (sel) => doc.getComputedStyle(doc.document.querySelector(sel)).marginTop;
  for (const [sel, prop] of [['.ui-stat__value', 'margin-top'], ['dd.ui-stat__caption', 'margin-top'], ['.ui-stat__delta', 'margin-top'], ['.ui-stat__trend', 'margin-top']]) {
    assert.equal(margin(sel), substitute(valueOf(ruleFor(sel).body, prop), tokensFor('dark', 'default')), `${sel} lost its ${prop} to another rule in the sheet`);
  }
});

// The markup order — caption, then figures — is held in react/src/primitives/StatBand.test.tsx.
// This is the other half of it: a leading caption's air belongs under it, or the
// gap it used to open between itself and the figures moves outside the band.
test('the caption carries its space below it, because it leads the row', () => {
  const margin = valueOf(ruleFor('.ui-stats__basis').body, 'margin');
  assert.ok(margin, '.ui-stats__basis sets no margin');
  const sides = margin.split(/\s+(?![^(]*\))/);
  assert.equal(sides.length, 3, `margin: ${margin} — expected three sides, top x bottom`);
  assert.match(sides[0], /^0(px)?$/, `the caption keeps ${sides[0]} above it, and it leads the row`);
  assert.match(sides[2], /^var\(--space-\d+\)$/, `the caption's space below it is ${sides[2]}, not a spacing step`);
});

/** A rank's size and weight, read off the rank table in docs/foundations.md. */
const rankOf = (name) => {
  const m = new RegExp(`^\\|\\s*\`${name}\`\\s*\\|\\s*\`(--[\\w-]+)\`\\s*\\|\\s*\`(--[\\w-]+)\`\\s*\\|`, 'm').exec(FOUNDATIONS);
  assert.ok(m, `docs/foundations.md has no rank row for ${name}`);
  return { size: m[1], weight: m[2] };
};

// A figure's caption is a sentence under a number, so it takes the caption rank
// and not the label's: both are 13px and only the weight separates them, and at
// medium the caption would read as the bolder of the two lines under the value.
// Body ink and no fill, because it is words and not a mark.
test("a figure's caption is body ink at the caption rank, on no fill", () => {
  const rule = ruleFor('.ui-stat__caption');
  assert.ok(rule, '.ui-stat__caption has no rule of its own');
  const caption = rankOf('caption');
  assert.equal(valueOf(rule.body, 'font-size'), `var(${caption.size})`);
  assert.equal(valueOf(rule.body, 'font-weight'), `var(${caption.weight})`,
    `the caption is not the rank's weight — at the label's it reads as the bolder line under the value`);
  assert.equal(valueOf(rule.body, 'color'), 'var(--text)', 'the caption is not body ink');
  for (const prop of ['background', 'background-color', 'border', 'padding']) {
    assert.equal(valueOf(rule.body, prop), null, `the caption sets ${prop}; it is a sentence, not a mark`);
  }
});

/* A caption alone and a change are the one row a figure draws under its value,
 * so the two have to be the same box or a band whose figures differ drops half
 * its changes a line lower — measured at 26.2px before this rule, in #512's
 * review. jsdom lays nothing out, so what is held here is the cascade behind
 * that box: the step down to the row and the two things that set its line box.
 * It does not measure the rendered tops, which is why the band is also drawn
 * mixed in the showcase. */
test('a caption alone and a change take the same row box, so a mixed band keeps one line', async () => {
  const doc = new JSDOM(`<!doctype html><html><head><style>${RAW}</style></head><body>${await statBand({
    basis: 'Against last year',
    id: 'mixed',
    stats: [
      { label: 'Gross margin', value: '36.1%', caption: 'of income' },
      { label: 'Income', value: '€ 1', delta: { value: '+47.1%' } },
    ],
  })}</body></html>`).window;
  const [cap, delta] = ['.ui-stat__caption', '.ui-stat__delta'].map((sel) => doc.getComputedStyle(doc.document.querySelector(sel)));
  for (const prop of ['marginTop', 'fontSize', 'lineHeight']) {
    assert.equal(cap[prop], delta[prop],
      `the caption's ${prop} is ${cap[prop]} and the change's is ${delta[prop]}, so one sits lower than the other`);
  }
  assert.ok(cap.marginTop && cap.fontSize && cap.lineHeight, 'the cascade resolved nothing, so this compared two blanks');
});

/* The one-row guarantee in react/src/primitives/StatBand.test.tsx is a markup guarantee: it
 * counts <dd>s, and a row that wrapped would still be one. This is the other
 * half — the row is one LINE. A change that wrapped put its arrow at the end of
 * one line and its number at the start of the next, and a caption long enough to
 * wrap dropped its own change 20.1px below the changes beside it, measured in
 * #512's re-review at 32 characters in a 296px tile.
 *
 * jsdom lays nothing out, so what is held here is the cascade that makes the
 * line unbreakable: the row does not wrap, the arrow and the number cannot give
 * way, and the words can. It does not measure a rendered width — the showcase
 * draws a caption past the tile's width for that. */
test('a change is one line: the arrow keeps its number, and the words clip instead', async () => {
  const doc = new JSDOM(`<!doctype html><html><head><style>${RAW}</style></head><body>${await statBand({
    stats: [{ label: 'Operating margin', value: '12.4%', caption: 'of income before tax and refunds', delta: { value: '+1.2 pts', basis: 'against the 40% target' } }],
  })}</body></html>`).window;
  const style = (sel) => doc.getComputedStyle(doc.document.querySelector(sel));
  assert.equal(style('.ui-stat__delta').flexWrap, 'nowrap', 'the change can wrap, so its arrow can land on a line without its number');
  for (const sel of ['.ui-stat__delta svg', '.ui-stat__change']) {
    // `flex: none` resolves to its longhands; the middle one is what matters.
    assert.equal(style(sel).flexShrink, '0', `${sel} can give way, and then the number it belongs to moves`);
  }
  for (const sel of ['.ui-stat__delta .ui-stat__caption', '.ui-stat__basis']) {
    const got = style(sel);
    assert.equal(got.minWidth, '0px', `${sel} cannot shrink, so a long one widens the row instead of clipping`);
    assert.equal(got.overflow, 'hidden', `${sel} spills out of the figure`);
    assert.equal(got.textOverflow, 'ellipsis', `${sel} is cut with no mark that it was cut`);
    assert.equal(got.whiteSpace, 'nowrap', `${sel} takes a second line of its own`);
  }
  // Clipping is CSS, so the whole string a caller passed is still in the markup
  // for a screen reader and for a copy. This is what makes clipping acceptable.
  assert.equal(doc.document.querySelector('.ui-stat__caption').textContent, 'of income before tax and refunds');
  // And clipping has to be what happens. A figure is never narrower than its own
  // content, so a line free to size itself widens the figure and takes the room
  // from the figures beside it rather than giving way. Measured in Chrome before
  // these three: a 39-character caption made its tile 363px beside 263px
  // neighbours; after them every tile is 288px and the caption clips.
  for (const sel of ['.ui-stat__delta .ui-stat__caption', '.ui-stat__basis']) {
    const got = style(sel);
    assert.equal(got.width, '0px', `${sel} starts from its own text, so its text sets the figure's width`);
    assert.equal(got.maxWidth, 'max-content', `${sel} grows past its own text and pushes the change away`);
    assert.equal(got.flexGrow, '1', `${sel} never reaches its own text, because nothing grows it`);
  }
  // The lone caption is a block, not a flex item, so it is bounded the other way.
  const alone = new JSDOM(`<!doctype html><html><head><style>${RAW}</style></head><body>${await statBand({
    stats: [{ label: 'Gross margin', value: '36.1%', caption: 'March revenue in EUR, excluding refunds' }],
  })}</body></html>`).window;
  assert.equal(alone.getComputedStyle(alone.document.querySelector('dd.ui-stat__caption')).contain, 'inline-size',
    'a caption alone sizes its figure by its text instead of being sized by it');
});

/* One row holds words and nothing else: a caption with no change beside it. It
 * has no arrow and no number to keep together, which is the only reason the clip
 * exists, so it is not clipped — a second line costs nobody anything and losing
 * words costs the reader the whole point of them. The clip reached it once, and
 * 43% of a caption went.
 *
 * Measured on the elements themselves rather than on the row around them: a test
 * that read the row's `flex-wrap` passed while the caption inside it could not
 * break. jsdom lays nothing out, so what this holds is which rules reach which
 * element; the showcase draws a caption past the width in both rows for the rest. */
test('a caption standing alone keeps every word, and the change row clips', async () => {
  const win = async (stats) => new JSDOM(`<!doctype html><html><head><style>${RAW}</style></head><body>${await statBand({ stats })}</body></html>`).window;
  const LONG = 'March revenue in EUR, excluding refunds';
  const alone = await win([{ label: 'Gross margin', value: '36.1%', caption: LONG }]);
  const clipped = await win([{ label: 'Net margin', value: '8.0%', caption: LONG, delta: { value: '+0.4 pts' } }]);
  const styleOf = (w, sel) => w.getComputedStyle(w.document.querySelector(sel));

  const standing = styleOf(alone, 'dd.ui-stat__caption');
  assert.notEqual(standing.whiteSpace, 'nowrap', 'a caption alone cannot break, so a long one is cut rather than wrapped');
  assert.notEqual(standing.overflow, 'hidden', 'a caption alone is clipped, and it has no arrow to keep beside a number');

  // The control: the same string in the row that does hold a change still clips,
  // so the scoping above did not simply switch the clip off.
  const inRow = styleOf(clipped, '.ui-stat__delta .ui-stat__caption');
  assert.equal(inRow.whiteSpace, 'nowrap', 'the caption beside a change may break, and then the change drops below its neighbours');
  assert.equal(inRow.overflow, 'hidden', 'the caption beside a change is not clipped');
});

/* The band's caption governs every figure and a figure's caption governs one,
 * so the wider statement is never set smaller. Both sit on the caption rank;
 * this reads the px behind the tokens so a later edit to either one fails. */
test("the band's caption is never set under a caption inside one figure", () => {
  const size = (rule) => {
    const token = /var\((--[\w-]+)\)/.exec(valueOf(rule.body, 'font-size') ?? '');
    assert.ok(token, `${rule.selector} does not set its font-size from a token`);
    const px = new RegExp(`${token[1]}\\s*:\\s*(?:([\\d.]+)px|([\\d.]+)rem)`).exec(TOKENS);
    assert.ok(px, `${token[1]} is not a px or rem value in src/tokens/tokens.css`);
    return px[1] ? Number(px[1]) : Number(px[2]) * 16;
  };
  const band = size(ruleFor('.ui-stats__basis'));
  const figure = size(ruleFor('.ui-stat__caption'));
  assert.ok(band >= figure,
    `the band's caption is ${band}px and a figure's is ${figure}px, so the eye lands on one figure's words first`);
});

// The two tests above hold which parts a tone paints. This holds that the
// caption is not one of them: it reports no change, so there is no news to colour.
test('no tone reaches a figure\'s caption', async () => {
  const painted = rules.filter((r) => r.selector.includes('.ui-stat__caption') && /color/.test(r.body));
  assert.deepEqual(painted.map((r) => r.selector), ['.ui-stat__caption'],
    'a second rule colours the caption, and the only colour it takes is body ink');
  // Leading a change, the caption sits inside the element a tone paints, so the
  // rule above is not enough on its own: this is the cascade resolved.
  const sheet = substitute(RAW, tokensFor('dark', 'default'));
  const doc = new JSDOM(`<!doctype html><html><head><style>${sheet}</style></head><body>${await statBand({
    variant: 'band',
    stats: [{ label: 'Operating margin', value: '12.4%', caption: 'of income', delta: { value: '+1.2 pts', tone: 'good' } }],
  })}</body></html>`).window;
  const colour = (sel) => doc.getComputedStyle(doc.document.querySelector(sel)).color;
  assert.equal(colour('.ui-stat__caption'), 'rgb(233, 231, 240)', 'the figure\'s tone painted the caption beside the change');
  assert.equal(colour('.ui-stat__delta'), 'rgb(152, 255, 143)', 'the tone stopped reaching the change, so this compared nothing');
});

test('a figure is never narrower than its value, so a band wraps rather than overlaps', () => {
  assert.equal(valueOf(ruleFor('.ui-stats__list').body, 'flex-wrap'), 'wrap', 'a band that cannot wrap has to overflow');
  assert.equal(valueOf(ruleFor('.ui-stat').body, 'min-width'), 'min-content',
    'a figure may shrink below its own value, and the nowrap value then runs into the next one');
  const zeroed = rules.filter((r) => /\.ui-stat\b(?!_)/.test(r.selector) && /^0(px)?$/.test(valueOf(r.body, 'min-width') ?? ''));
  assert.deepEqual(zeroed.map((r) => r.selector), [], 'a later rule lets a figure shrink to nothing');
});

// Space and the value divide the figures, so the open form draws no rule over a figure in
// either theme (#849), and no line between figures (#928).
// Limits: reads this sheet only, so a line that another sheet draws is not seen.
test('the open form draws no rule over a figure', () => {
  const lines = rules.filter((r) => /\.ui-stat\b(?!_)|\.ui-stats__list/.test(r.selector)
    && !/\.ui-stats--tiles/.test(r.selector)
    && /(?:^|;)\s*(?:border(?:-top|-block|-block-start|-inline|-inline-start|-left)?|box-shadow|outline)\s*:(?!\s*(?:0|none)\s*(?:;|$))/.test(r.body));
  assert.deepEqual(lines.map((r) => r.selector), [], 'a figure carries a line that space and the value already give');
});

// The open figure has no padding over its label, so a page's control row keeps 24px to it, as
// a recorded exception to the 8px inner gap (#849), in the page body and in a card stack. At rest the gap is layout.css's. On a
// touch phone tap-zone.css is read with its media query open, as jsdom evaluates none.
// Limits: jsdom lays nothing out, so this adds the parent's gap and the two margins.
test('a toolbar keeps 24px to an open band, 20px to a block on a touch phone, one group gap below a band, and the inner gap under content in a card, in both themes', () => {
  const sheet = (name) => decomment(readFileSync(path.join(here, name), 'utf8'));
  const layout = sheet('card.css') + sheet('layout.css');
  const tap = sheet('tap-zone.css').replace(/@media[^{]*\{([\s\S]*)\}\s*$/, '$1');
  const px = (value) => (value || '0').replace(/calc|[()]|px/g, '').trim().split(/\s+/)
    .reduce((sum, part, i, all) => (/^[+-]$/.test(part) ? sum : sum + (all[i - 1] === '-' ? -1 : 1) * Number(part)), 0);
  const gapTo = (css, theme, parent, next) => {
    const win = new JSDOM(`<!doctype html><html data-theme="${theme}"><head><style>${substitute(css, tokensFor(theme, 'default'))}</style></head><body>
      <div class="${parent}"><div class="ui-toolbar"></div>${next}</div></body></html>`).window;
    const style = (sel) => win.getComputedStyle(win.document.querySelector(sel));
    return px(style(`.${parent}`).gap) + px(style('.ui-toolbar').marginBottom) + px(style('.ui-toolbar + *').marginTop);
  };
  const OPEN = '<div class="ui-stats ui-stats--open"></div>';
  const before = layout.replace(/^.*:has\(\+ \.ui-stats--open\).*$/gm, '');
  assert.notEqual(before, layout, 'the mutation did not land: layout.css has no rule for an open band');
  for (const parent of ['ui-app__body', 'ui-card-stack']) {
    for (const theme of ['dark', 'light']) {
      const where = `${parent}, ${theme}`;
      assert.equal(gapTo(layout, theme, parent, OPEN), 24, `${where}, at rest`);
      assert.equal(gapTo(layout + tap, theme, parent, OPEN), 24, `${where}, on a touch phone`);
      assert.equal(gapTo(layout, theme, parent, '<div class="ui-card"></div>'), 8, `${where}: the inner gap moved, or this measures nothing`);
      // A toolbar over a block opens to --tap-gap, 20px, in both themes. The margin once took
      // the light gap back in the dark theme too, so the toolbar met the next block with 0px.
      assert.equal(gapTo(layout + tap, theme, parent, '<div class="ui-card"></div>'), 20, `${where}: a toolbar over a block on a touch phone`);
      assert.equal(gapTo(before, theme, parent, OPEN), 8, `${where}: the gap without the rule`);
    }
  }
  // Below a band on a page, the next block stands one group gap, 32px, below the figures:
  // the controls for its table and any other block alike, so the page has no third distance
  // (#865, #953). Read at rest and on a touch phone, where tap-zone.css widens the toolbar's
  // own bottom margin only.
  const below = (css, theme, next) => {
    const win = new JSDOM(`<!doctype html><html data-theme="${theme}"><head><style>${substitute(css, tokensFor(theme, 'default'))}</style></head><body>
      <div class="ui-app__body"><div class="ui-stats ui-stats--band"></div>${next}</div></body></html>`).window;
    const style = (sel) => win.getComputedStyle(win.document.querySelector(sel));
    return { gap: px(style('.ui-app__body').gap), margin: px(style('.ui-stats + *').marginTop) };
  };
  const total = (css, theme, next) => { const { gap, margin } = below(css, theme, next); return gap + margin; };
  // The sum the kit drew before #953: the body's gap on top of the group gap.
  const summed = layout.replace(/(\.ui-stats \+ \* \{ margin-top: )calc\(var\(--space-8\) - var\(--ui-block-gap\)\)/, '$1var(--space-8)');
  assert.notEqual(summed, layout, 'the mutation did not land: layout.css has no rule for a block below a band');
  for (const theme of ['dark', 'light']) {
    for (const css of [layout, layout + tap]) {
      for (const next of ['<div class="ui-toolbar"></div>', '<div class="ui-card"></div>', '<div></div>']) {
        assert.equal(total(css, theme, next), 32, `${theme}: ${next} below a band`);
      }
    }
    assert.notEqual(total(summed, theme, '<div class="ui-card"></div>'), 32, `${theme}: the gap without the rule`);
  }
  // In a card, a control row under content keeps the inner gap to it, and a title keeps its
  // own 8px or more above the row, as the margins collapse (#1027). base.css takes the browser's
  // margins off. Read at rest and on a touch phone. Limits: jsdom collapses no margin, so this reads the larger of the two margins.
  const inCard = (css, theme, first) => {
    const win = new JSDOM(`<!doctype html><html data-theme="${theme}"><head><style>${substitute(sheet('base.css') + css, tokensFor(theme, 'default'))}</style></head><body>
      <div class="ui-card">${first}<div class="ui-toolbar"></div></div></body></html>`).window;
    const style = (el) => win.getComputedStyle(el);
    const row = win.document.querySelector('.ui-toolbar');
    return Math.max(px(style(row.previousElementSibling).marginBottom), px(style(row).marginTop));
  };
  const unruled = layout.replace(/^\.ui-card > \* \+ \.ui-toolbar .*$/m, '');
  assert.notEqual(unruled, layout, 'the mutation did not land: layout.css has no rule for a control row under content in a card');
  for (const theme of ['dark', 'light']) {
    for (const css of [layout, layout + tap]) {
      assert.equal(inCard(css, theme, '<p></p>'), 8, `${theme}: a control row under text in a card`);
      assert.equal(inCard(css, theme, '<h3 class="ui-card__title"></h3>'), 8, `${theme}: a control row under a card title`);
      assert.equal(inCard(css, theme, '<div class="ui-card__head"></div>'), 24, `${theme}: a control row under a card's title row`);
    }
    assert.equal(inCard(unruled, theme, '<p></p>'), 0, `${theme}: the gap without the rule`);
  }
});

// A change with a tooltip holds its arrow in the focus target, so the ring goes round the arrow
// and never touches it (#849). At rest the pair keeps the row's own gap, and on focus the ring's
// block padding from tooltip.css is lent back, so no line moves.
// Limits: reads declarations; the browser screenshots in the PR show the drawn ring, and
// stories/tap-zone.test.js measures the touch target.
test('the arrow sits in a change\'s focus target, with the row\'s gap and no moved line', () => {
  const target = ruleFor('.ui-stat__delta .ui-tip-host > .ui-focusable')?.body ?? '';
  assert.equal(valueOf(target, 'display'), 'inline-flex', 'the arrow and the change do not sit in one row');
  assert.equal(valueOf(target, 'gap'), valueOf(ruleFor('.ui-stat__delta').body, 'gap').split(/\s+/)[1], 'the arrow moved off the row\'s gap');
  const ring = decomment(readFileSync(path.join(here, 'tooltip.css'), 'utf8'));
  const padding = /\.ui-tip-host > \.ui-focusable:focus-visible \{[^}]*padding:\s*([^;]+)/.exec(ring)?.[1].trim();
  const lent = valueOf(ruleFor('.ui-stat__delta .ui-tip-host > .ui-focusable:focus-visible')?.body ?? '', 'margin-block');
  assert.equal(lent, `calc(-1 * ${padding})`, 'focus grows the row');
  // On a touch phone the target is 44 both ways in the row, and its ring lends nothing,
  // so focus moves no line there either.
  const touch = (sel) => touchRules.find((r) => r.selector === sel)?.body ?? '';
  for (const prop of ['min-inline-size', 'min-block-size']) assert.equal(valueOf(touch(TARGET), prop), 'var(--tap-min, 44px)', `a change on a touch phone has no ${prop} of 44`);
  for (const prop of ['padding', 'margin']) assert.equal(valueOf(touch(`${TARGET}:focus-visible`), prop), '0', `focus on a touch phone changes the ${prop}`);
});

// The one layout media query is the touch phone's tap floor, and it sizes the change alone.
test('the band lays out from its own width, never the window\'s', () => {
  assert.equal(valueOf(ruleFor('.ui-stats').body, 'container-type'), 'inline-size');
  const queries = [...CSS.matchAll(/@media([^{]*)\{/g)].map((m) => m[1].trim()).filter((q) => q !== '(forced-colors: active)');
  assert.deepEqual(queries, [TOUCH], 'a fold keyed to the viewport: a band beside a rail is narrower than the window');
  assert.deepEqual(touchRules.map((r) => r.selector), [TARGET, `${TARGET}:focus-visible`], 'the touch query holds more than the change\'s target');
});

// Each selector in a list on its own: `.ui-stat__delta, .ui-stat--good .ui-stat__delta`
// carries the tone class and still paints every change.
test('colour on a change comes from its tone, never from its direction', () => {
  const painted = rules.filter((r) => /chip-(success|danger)-ink/.test(r.body));
  assert.ok(painted.length >= 4, `found ${painted.length} toned rules`);
  for (const r of painted) {
    for (const one of splitSelectorList(r.selector)) {
      assert.match(one, /^\.ui-stat--(good|bad) /, `${one} paints a change without asking its tone`);
    }
  }
  assert.doesNotMatch(CSS, /--(up|down|increase|decrease|rise|fall)\b/, 'a class keyed to direction');
});

// The rule above holds that only a tone paints. This holds which ink each tone
// takes, so good and bad cannot be swapped and still pass, and a tone nobody
// declared has no rule to paint it at all.
test('good news takes the success ink, bad news the danger ink, and nothing else is painted', () => {
  for (const part of ['delta', 'trend']) {
    for (const [tone, ink] of [['good', 'success'], ['bad', 'danger']]) {
      const rule = ruleFor(`.ui-stat--${tone} .ui-stat__${part}`);
      assert.ok(rule, `.ui-stat--${tone} .ui-stat__${part} has no rule, so ${tone} news is not painted`);
      assert.equal(valueOf(rule.body, 'color'), `var(--chip-${ink}-ink)`,
        `${tone} news is not painted with the ${ink} ink`);
    }
  }
  const tones = new Set(rules.flatMap((r) => [...r.selector.matchAll(/\.ui-stat--([a-z]+)\b/g)].map((m) => m[1])));
  assert.deepEqual([...tones].sort(), ['bad', 'good'],
    'the sheet paints a tone the component never sets, or stopped setting one it paints');
});

// The fold widths were measured in a browser over every layout at 2, 3 and 4
// figures, and docs/components.md carries the table. Each fold is read whole —
// its range, which figures it matches and the basis it sets — so a width, a
// basis or an overlap between two ranges moved in one place fails here.
/* Every `@container` block in the sheet, split by what it actually does: a FOLD
 * changes how many figures sit on a row (`flex-basis`), a STEP changes the rank
 * the figure is set in (`font-size`). Both are read from the same sweep, so a
 * new block of either kind has to be accounted for below rather than slipping
 * past a count that only knew about folds. */
const CONTAINER_BLOCKS = [...CSS.matchAll(/@container\s*\(([^)]*)\)\s*\{\s*([\s\S]*?)\n\}/g)]
  .flatMap(([, cond, inner]) => [...inner.matchAll(/([^{}]+)\{([^}]*)\}/g)]
    .map(([, sel, body]) => ({ cond, sel: sel.trim().replace(/\s+/g, ' '), body })));
// A band of up to three figures keeps one row in place of the folds (#865). Its
// blocks are read by their own test below, so the two tests here see the folds alone.
const COMPACT = ':not(:has(> .ui-stat:nth-child(4)))';
const LAYOUT_BLOCKS = CONTAINER_BLOCKS.filter((b) => !b.sel.includes(COMPACT));

test('a meter fills with a gradient from its chart tone\'s fade to the tone, in both themes', async () => {
  const fill = valueOf(ruleFor('.ui-meter__fill').body, 'background');
  assert.equal(fill, 'linear-gradient(to right, var(--ui-meter-fade), var(--ui-meter-tone))');
  assert.equal(valueOf(ruleFor('.ui-meter__fill').body, 'transition'), 'inline-size var(--dur-med) var(--ease-out)', 'a new value jumps the fill to its length');
  for (const [cls, tone] of [['.ui-meter', 'accent'], ['.ui-meter--warn', 'warn'], ['.ui-meter--bad', 'bad']]) {
    const body = ruleFor(cls)?.body ?? '';
    assert.equal(valueOf(body, '--ui-meter-tone'), `var(--chart-${tone})`, `${cls} lost its tone`);
    assert.equal(valueOf(body, '--ui-meter-fade'), `var(--chart-${tone}-fade)`, `${cls} lost its fade`);
  }
  for (const theme of ['dark', 'light']) {
    const theirs = tokensFor(theme, 'default');
    const doc = new JSDOM(`<!doctype html><html><head><style>${substitute(RAW, theirs)}</style></head><body>${await statBand({
      stats: [{ label: 'Seats', value: '27', meter: { value: 27, limit: 25, tone: 'bad' } }],
    })}</body></html>`).window;
    const style = doc.getComputedStyle(doc.document.querySelector('.ui-meter'));
    assert.equal(style.getPropertyValue('--ui-meter-tone').trim(), theirs.get('--chart-bad'), `${theme}: the bad meter does not end on the bad tone`);
    assert.equal(style.getPropertyValue('--ui-meter-fade').trim(), theirs.get('--chart-bad-fade'), `${theme}: the bad meter does not start on the bad fade`);
  }
});

test('a meter claims a length only above 35rem, so it moves no fold', () => {
  const claims = CONTAINER_BLOCKS.filter((b) => b.sel === '.ui-meter' && valueOf(b.body, 'min-inline-size'));
  assert.deepEqual(claims.map((b) => b.cond), ['35rem < width'], 'the meter claims its length at a width where the band folds');
  assert.equal(valueOf(ruleFor('.ui-meter').body, 'min-inline-size'), null, 'the meter claims a length at every width');
});

// Why: jsdom lays nothing out, so the test sums the declared gap and inset and measures no layout.
test('where a band of three closes up its columns, its bars stay 16px apart', () => {
  const sizes = tokensFor('light', 'default');
  const px = (v) => (v ? parseFloat(sizes.get(/var\((--[\w-]+)\)/.exec(v)[1])) : 0);
  const compact = CONTAINER_BLOCKS.filter((b) => b.sel.includes(COMPACT) && valueOf(b.body, 'column-gap'));
  assert.equal(compact.length, 3, 'the band of three closes its columns in another number of ranges');
  for (const { cond, body } of compact) {
    const meter = CONTAINER_BLOCKS.find((b) => b.cond === cond && b.sel === `.ui-stats--band .ui-stats__list${COMPACT} .ui-meter`);
    const apart = px(valueOf(body, 'column-gap')) + px(meter && valueOf(meter.body, 'margin-inline-end'));
    assert.ok(apart >= 16, `${cond}: bars ${apart}px apart read as one bar`);
  }
});

test('the folds are the ones the specification records, and their ranges do not overlap', () => {
  const folds = LAYOUT_BLOCKS.filter((b) => valueOf(b.body, 'flex-basis')).map(({ cond, sel, body }) => {
    const upper = /width\s*<=\s*(\d+)rem/.exec(cond);
    const lower = /(\d+)rem\s*<\s*width/.exec(cond);
    assert.ok(upper, `a fold without an upper width: ${cond}`);
    const plain = sel.replace(':not(.ui-stats--open)', '');
    return {
      layout: plain.includes('.ui-stats--open') ? 'open' : plain.includes('.ui-stats--tiles') ? 'tiles' : 'band',
      kind: sel.includes(':nth-child(4):last-child') ? 'pairs' : sel.includes('nth-child(odd)') ? 'odd' : 'column',
      upper: Number(upper[1]),
      lower: lower ? Number(lower[1]) : 0,
      basis: valueOf(body, 'flex-basis'),
      excludesOpen: sel.includes(':not(.ui-stats--open)'),
    };
  });
  assert.equal(folds.length, 8, `found ${folds.length} folds`);
  const row = (name) => {
    const m = new RegExp(`^\\|\\s*${name}\\s*\\|\\s*(\\d+)rem\\s*\\|\\s*(\\d+)rem\\s*\\|\\s*(\\d+)rem\\s*\\|`, 'm').exec(COMPONENTS_DOC);
    assert.ok(m, `docs/components.md has no fold row for ${name}`);
    return { pairs: Number(m[1]), odd: Number(m[2]), column: Number(m[3]) };
  };
  // Tiles share the band's one-column fold and set their own pairs and odd folds (#928).
  const shared = folds.find((f) => f.layout === 'band' && f.kind === 'column');
  for (const [layout, name] of [['band', 'Band'], ['tiles', 'Tiles'], ['open', 'Open']]) {
    const mine = { column: shared, ...Object.fromEntries(folds.filter((f) => f.layout === layout).map((f) => [f.kind, f])) };
    const spec = row(name);
    for (const kind of ['pairs', 'odd', 'column']) {
      assert.equal(mine[kind]?.upper, spec[kind], `${layout} ${kind} folds at ${mine[kind]?.upper}rem, docs/components.md says ${spec[kind]}rem`);
    }
    // Two per row: more than a third, and room for the gap beside a half.
    const pct = Number.parseFloat(mine.pairs.basis);
    assert.ok(pct > 100 / 3 && pct < 50, `the pairs fold sets flex-basis ${mine.pairs.basis}, which is not two per row`);
    assert.equal(mine.odd.basis, '100%');
    assert.equal(mine.column.basis, '100%');
    // The pairs rule outranks the one-column rule, so it must stop where that one starts.
    assert.equal(mine.pairs.lower, mine.column.upper, `${layout}: two per row still applies below the one-column fold`);
  }
  assert.ok(folds.find((f) => f.layout === 'band' && f.kind === 'pairs').excludesOpen,
    'the band\'s pairs fold reaches the open layout, whose figures are wider');
});

/* The other thing a container width does, added for #505. Stacking runs out
 * before a phone does: one figure to a row, a value can still be wider than the
 * box holding it, and it may neither wrap nor truncate. Below the width where
 * its own figure stops fitting, the value takes the rank under it.
 *
 * Read the same way the folds are — from the sheet, against the table in the
 * specification — because the width is the whole guarantee and a number moved in
 * one place and not the other is the failure this catches.
 *
 * WHAT THIS DOES NOT REACH: whether the stepped rank actually fits. jsdom
 * resolves no @container and lays nothing out; the widths come from a browser
 * sweep of every band in the kit's own stories, recorded in the specification. */
test('the figure steps down at the width the specification records, one rank per layout', () => {
  const steps = LAYOUT_BLOCKS.filter((b) => valueOf(b.body, 'font-size'));
  assert.equal(steps.length, 2, `found ${steps.length} type steps, not one per layout`);

  const stepFor = (layout) => {
    const open = layout === 'open';
    // `:not(.ui-stats--open)` carries the open class as a substring, so the band's
    // own step answers a bare `includes` for the open one. Strip the guard first.
    const block = steps.find((b) => open
      ? b.sel.replace(':not(.ui-stats--open)', '').includes('.ui-stats--open')
      : b.sel.includes(':not(.ui-stats--open)'));
    assert.ok(block, `no step scoped to the ${layout} layout`);
    const upper = /width\s*<=\s*(\d+)rem/.exec(block.cond);
    assert.ok(upper, `the ${layout} step has no upper width: ${block.cond}`);
    return { upper: Number(upper[1]), size: valueOf(block.body, 'font-size'), sel: block.sel };
  };

  // The fourth column of the same table the folds are read from.
  const recorded = (name) => {
    const m = new RegExp(`^\\|\\s*${name}\\s*\\|\\s*\\d+rem\\s*\\|\\s*\\d+rem\\s*\\|\\s*\\d+rem\\s*\\|\\s*(\\d+)rem\\s*\\|`, 'm').exec(COMPONENTS_DOC);
    assert.ok(m, `the specification records no step width for ${name}`);
    return Number(m[1]);
  };

  // The rank each layout rests in, so the step is read as "the one below" rather
  // than as a literal this test would have to be told twice.
  const RANKS = ['--text-xs', '--text-sm', '--text-base', '--text-lg', '--text-xl', '--text-2xl', '--text-3xl'];
  const below = (token) => `var(${RANKS[RANKS.indexOf(token) - 1]})`;
  const resting = {
    band: valueOf(ruleFor('.ui-stat__value').body, 'font-size'),
    open: valueOf(ruleFor('.ui-stats--open .ui-stats__list > .ui-stat:first-child .ui-stat__value').body, 'font-size'),
  };

  // Tiles take the band's step.
  assert.equal(recorded('Tiles'), recorded('Band'), 'the specification gives tiles a step that the sheet does not set');
  for (const [layout, name] of [['band', 'Band'], ['open', 'Open']]) {
    const step = stepFor(layout);
    assert.equal(step.upper, recorded(name),
      `the ${layout} figure steps at ${step.upper}rem, the specification says ${recorded(name)}rem`);
    const rest = /var\((--text-[a-z0-9]+)\)/.exec(resting[layout]);
    assert.ok(rest, `the ${layout} layout's resting size is not a rank token: ${resting[layout]}`);
    assert.equal(step.size, below(rest[1]),
      `the ${layout} step sets ${step.size}; one rank under ${resting[layout]} is ${below(rest[1])}`);
  }

  // A tile pads its figure and an open band does not, so the two stop fitting at
  // different widths. Equal widths would mean one of them was never measured.
  assert.notEqual(stepFor('band').upper, stepFor('open').upper,
    'both layouts step at the same width, which no measurement produced');
});

/* M8: the open band's display size stays on the leading figure. The first result
 * takes the display size and line; every figure after it keeps the standard
 * figure, so one band does not set a whole row at display size. */
test('only the open band\'s leading figure takes the display role', async () => {
  const tokens = tokensFor('dark', 'default');
  const px = (token) => {
    const value = substitute(`var(${token})`, tokens);
    const rem = /^([\d.]+)rem$/.exec(value);
    return rem ? `${Number(rem[1]) * 16}px` : value;
  };
  const doc = new JSDOM(`<!doctype html><html><head><style>${substitute(RAW, tokens)}</style></head><body>${await statBand({
    variant: 'open',
    stats: [
      { label: 'Income', value: '€ 6,459,401' },
      { label: 'Cost', value: '€ 4,127,880' },
    ],
  })}</body></html>`).window;
  const values = [...doc.document.querySelectorAll('.ui-stat__value')];
  const style = (el) => doc.getComputedStyle(el);
  assert.equal(style(values[0]).fontSize, px('--text-3xl'), 'the leading figure is not the display size');
  assert.equal(style(values[0]).lineHeight, px('--line-display'), 'the leading figure does not keep the display line');
  assert.equal(style(values[1]).fontSize, px('--text-2xl'), 'a figure after the leading one takes the display size too');
  assert.equal(style(values[1]).lineHeight, px('--line-page'), 'a figure after the leading one leaves the standard line');
});

/* A band of up to three figures keeps one row above 19rem, and its value steps
 * down one rank at a time in place of the folds (#865). The sheet is resolved in
 * jsdom at a set of band widths: each @container block whose range holds the width
 * is opened, the others are dropped, and the cascade then answers. Each range is
 * read 1px above its lower edge and at its upper edge, so a boundary moved by 1px
 * fails, and each result is checked against the table in the specification.
 * 19.25rem is the 308px list of the dark card at a 390px window.
 *
 * WHAT THIS DOES NOT REACH: whether three figures fit in that row. jsdom lays
 * nothing out. */
test('a band of up to three figures keeps one row above 19rem, as the specification records', async () => {
  const table = /^A `band` of up to three figures[\s\S]*?\n\n((?:\|.*\n)+)/m.exec(COMPONENTS_DOC);
  assert.ok(table, 'docs/components.md has no table for the compact band');
  const rows = table[1].split('\n').slice(2).filter(Boolean).map((line) => line.split('|').slice(1, -1).map((c) => c.trim()));
  const ranges = rows.map(([width, value, gap]) => {
    const above = /Above (\d+)rem/.exec(width);
    const to = /to (\d+)rem|(\d+)rem or below/.exec(width);
    return { lower: above ? Number(above[1]) : 0, upper: to ? Number(to[1] ?? to[2]) : Infinity, value, gap };
  });
  assert.equal(ranges.length, 6, `found ${ranges.length} rows in the compact table`);
  const sheetAt = (rem, css = RAW) => substitute(decomment(css).replace(/@container\s*\(([^)]*)\)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, (all, cond, inner) => {
    const lower = /(\d+(?:\.\d+)?)rem\s*<\s*width/.exec(cond);
    const upper = /width\s*<=\s*(\d+(?:\.\d+)?)rem/.exec(cond);
    return (!lower || rem > Number(lower[1])) && (!upper || rem <= Number(upper[1])) ? inner : '';
  }), tokensFor('dark', 'default'));
  const figure = (label) => ({ label, value: '€ 2,315,750' });
  const band = (variant, count) => statBand({ variant, stats: ['Income', 'Spend', 'Net', 'Held'].slice(0, count).map(figure) });
  const read = async (rem, variant, count, css) => {
    const win = new JSDOM(`<!doctype html><html><head><style>${sheetAt(rem, css)}</style></head><body>${await band(variant, count)}</body></html>`).window;
    const style = (sel) => win.getComputedStyle(win.document.querySelector(sel));
    return { basis: style('.ui-stat').flexBasis, grow: style('.ui-stat').flexGrow, size: style('.ui-stat__value').fontSize, gap: style('.ui-stats__list').columnGap };
  };
  const inRow = (got) => got.basis !== '100%';
  for (const { lower, upper, value, gap } of ranges) {
    for (const rem of [lower + 1 / 16, ...(lower === 19 ? [19.25] : []), upper === Infinity ? lower + 20 : upper]) {
      for (const count of [2, 3]) {
        const got = await read(rem, 'band', count);
        if (upper <= 19) {
          assert.equal(got.basis, '100%', `a band of ${count} at ${rem}rem keeps a row the specification stacks`);
          continue;
        }
        assert.ok(inRow(got), `a band of ${count} at ${rem}rem stacks, the specification keeps one row`);
        assert.equal(got.size, value, `a band of ${count} at ${rem}rem sets its value at ${got.size}, the specification says ${value}`);
        assert.equal(got.gap, gap, `a band of ${count} at ${rem}rem keeps ${got.gap} between figures, the specification says ${gap}`);
      }
    }
  }
  // Above 35rem a figure keeps its content width in every variant, and at 35rem it fills its column (#928).
  for (const variant of ['band', 'tiles', 'open']) {
    for (const count of [2, 3, 4]) {
      assert.equal((await read(35, variant, count)).grow, '1', `${variant} of ${count} at 35rem keeps no equal columns`);
      const wide = await read(80, variant, count);
      assert.equal(wide.grow, '0', `${variant} of ${count} at 80rem spreads its figures across the band`);
      assert.equal(wide.gap, '40px', `${variant} of ${count} at 80rem keeps ${wide.gap} between figures`);
    }
  }
  // Four figures in a band, and three as tiles or open, keep the folds above.
  assert.equal((await read(25, 'band', 4)).basis, '100%', 'a band of four figures lost its fold');
  assert.equal((await read(35, 'tiles', 3)).basis, '100%', 'tiles of three figures lost their fold');
  assert.equal((await read(45, 'open', 3)).basis, '100%', 'an open band of three figures lost its fold');
  // The compact blocks weigh the same as the folds, so they work only after them.
  const moved = RAW.slice(RAW.indexOf('/* A band of up to three figures'));
  assert.notEqual(moved, RAW, 'the mutation did not land: stat.css has no compact band');
  const first = moved + RAW.slice(0, RAW.indexOf('/* A band of up to three figures'));
  assert.equal((await read(25, 'band', 3, first)).basis, '100%', 'before the folds the compact band would still win: this measures no order');
  assert.ok(inRow(await read(25, 'band', 3)), 'the compact band no longer follows the folds');
  // The guideline pair for Check a narrow stat band differs at each width: the Do follows
  // the rule, and the Don't breaks it. At a 390px window the panel's band is about 13rem.
  const { SPEC_CSS } = await import('../../stories/guidelines/_density-and-accents.js');
  const specimen = SPEC_CSS.replace(/<\/?style>/g, '');
  const rowIn = async (rem, mod) => {
    const win = new JSDOM(`<!doctype html><html><head><style>${sheetAt(rem, RAW + specimen)}</style></head><body>
      <div class="gda-stage gda-band ${mod}">${await band('band', 3)}</div></body></html>`).window;
    const style = (sel) => win.getComputedStyle(win.document.querySelector(sel));
    const list = style('.ui-stats__list');
    return list.flexDirection !== 'column' && (list.flexWrap === 'nowrap' || style('.ui-stat').flexBasis !== '100%');
  };
  for (const rem of [13, 19, 19 + 1 / 16, 25]) {
    assert.equal(await rowIn(rem, ''), rem > 19, `the Do at ${rem}rem does not follow the rule`);
    assert.equal(await rowIn(rem, 'gda-inverted'), rem <= 19, `the Don't at ${rem}rem looks the same as the Do`);
  }
});
