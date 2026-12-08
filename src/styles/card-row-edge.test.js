/* Rule: a segmented choice stacked in a settings row puts its first tile's edge on the row's
 * text edge.
 *
 * On a phone a settings row stacks, so the choice drops under its label. Since #979 each
 * option is a tile with its own 1px edge, and the choice has no track. A box with an edge
 * stands on the column edge like a field, so the choice takes no hang. The #845 hang pulled a
 * borderless pill's first word back to the edge, and on a tile it would put the edge 16px
 * outside the column. When the tiles do not fit, they go to a second row.
 *
 * This gate reads the sheets that own the numbers: the tile's edge and the track's padding
 * from segmented.css, and the stacked row's rules from card.css.
 *
 * Limits: it reads declarations and computes no layout. The 390px offsets are measured in
 * Chromium and recorded on the pull request. An underline strip is left out: it has no edge.
 *
 * why: guidelines/spacing.md#start-text-on-the-surfaces-text-edge
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const PHONE = '@media (max-width: 560px)';

/** Rules as { selector, body, phone }, where phone says the rule sits in the phone block. */
const rulesOf = (css) => {
  const out = [];
  let depth = 0, at = 0, media = '';
  for (let i = 0; i < css.length; i += 1) {
    if (css[i] === '{') {
      const head = css.slice(at, i).trim();
      if (head.startsWith('@')) { media = head; depth += 1; at = i + 1; continue; }
      const end = css.indexOf('}', i);
      out.push({ selector: head, body: css.slice(i + 1, end), phone: depth > 0 && media === PHONE });
      i = end; at = end + 1;
    } else if (css[i] === '}') { depth -= 1; if (!depth) media = ''; at = i + 1; }
  }
  return out;
};
const prop = (body, name) => new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`).exec(body)?.[1].trim();

/** What keeps a stacked tile row on the column edge, as one finding per missing piece. */
export const checkEdge = (segCss, cardCss) => {
  const seg = rulesOf(segCss);
  const card = rulesOf(cardCss);
  const problems = [];
  const track = seg.find((r) => r.selector === '.ui-seg' && !r.phone);
  if (!track) return { problems: ['segmented.css: no .ui-seg rule'], rows: 0 };
  const pad = prop(track.body, 'padding');
  if (pad && !/^0(px)?$/.test(pad)) problems.push(`segmented.css: the choice has a ${pad} track padding, so the first edge leaves the column`);
  const tile = seg.find((r) => r.selector === '.ui-seg button' && !r.phone);
  if (!/^1px solid /.test(prop(tile?.body ?? '', 'border') ?? '')) problems.push('segmented.css: a tile draws no edge, so its first word is the row edge and it needs a hang');
  // A `:has(> .ui-seg)` rule styles the label beside the choice, not the choice.
  const rows = card.filter((r) => !r.selector.includes(':has(') && /\.ui-card__row\b[^{]*>\s*\.ui-seg\b/.test(r.selector));
  for (const r of rows) {
    const margin = prop(r.body, 'margin-inline-start') ?? prop(r.body, 'margin-left') ?? prop(r.body, 'margin');
    if (margin && /-/.test(margin)) problems.push(`card.css: ${r.selector} hangs the choice by ${margin}`);
    if (/padding(-inline)?\s*:/.test(r.body)) problems.push(`card.css: ${r.selector} changes a tile's padding, and the check stands in it`);
  }
  const wrap = rows.find((r) => r.phone && /^\.ui-card__row > \.ui-seg$/.test(r.selector));
  if (prop(wrap?.body ?? '', 'flex-wrap') !== 'wrap') problems.push('card.css: a stacked choice cannot go to a second row on a phone');
  return { problems, rows: rows.length };
};

const SEG = read('segmented.css');
const CARD = read('card.css');

test('a stacked choice puts its first tile edge on the row edge and wraps', () => {
  const { problems, rows } = checkEdge(SEG, CARD);
  // Coverage: the wide rule, its button rule and the phone wrap. A parser that finds none passes nothing.
  assert.equal(rows, 3, `found ${rows} card rules for a row's choice, not 3`);
  assert.deepEqual(problems, []);
});

test('the gate refuses a hang, a track, an edgeless tile and a row that cannot wrap', () => {
  const wrapLine = '.ui-card__row > .ui-seg { flex-wrap: wrap; }';
  assert.ok(CARD.includes(wrapLine), 'the fixture must hold the phone wrap to mutate');
  const cases = {
    'the #845 hang back': [SEG, CARD.replace(wrapLine, `${wrapLine}\n  .ui-card__row > .ui-seg:not(.ui-seg--underline) { margin-inline-start: calc(-1 * (var(--space-1) + var(--space-3))); }`)],
    'a track padding back': [SEG.replace('  gap: var(--space-2);\n}', '  gap: var(--space-2);\n  padding: var(--space-1);\n}'), CARD],
    'an edgeless tile': [SEG.replace('border: 1px solid var(--control-edge);', 'border: 0;'), CARD],
    'the tight padding back': [SEG, CARD.replace(wrapLine, `${wrapLine}\n  .ui-card__row--tight-choice > .ui-seg button { padding-inline: var(--space-1); }`)],
    'no phone wrap': [SEG, CARD.replace(wrapLine, '.ui-card__row > .ui-seg { flex-wrap: nowrap; }')],
  };
  for (const [name, [seg, card]] of Object.entries(cases)) {
    assert.notEqual(seg + card, SEG + CARD, `${name}: the mutation changed nothing`);
    assert.ok(checkEdge(seg, card).problems.length > 0, `${name}: the gate passed it`);
  }
});
