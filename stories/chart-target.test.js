/* Rule: every point of a React chart's line answers a tap over its whole
 * declared box, and the chart's own edge clips none of it.
 *
 * The source half runs in CI. It holds the arithmetic: the component asks the
 * kit for a point's target and keeps no copy of it, the box is grown to hold
 * the target, and the chart's own height outranks the one the stat band sizes
 * a trend with. The browser measurement is reported by hand in the pull
 * request.
 *
 * why: docs/components/tables-and-figures.md#chart
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { splitSelectorList } from '../scripts/lib/selector-list.js';
import { TAP_MIN, TARGET_MIN } from './guidelines/_accessibility-floor.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
const decomment = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

const COMPONENT = 'react/src/Chart.tsx';
const SHEET = 'src/styles/chart.css';
const STAT = 'src/styles/stat.css';
const STORIES = 'react/src/Chart.stories.tsx';

const component = read(COMPONENT);
const sheet = decomment(read(SHEET));
const statSheet = decomment(read(STAT));

/* -- the subjects, discovered rather than listed ---------------------------- */

/** Every story in the chart's file, with whether it draws a line. */
const storySubjects = () => {
  const src = read(STORIES);
  return [...src.matchAll(/^export const (\w+): StoryObj = \{([\s\S]*?)\n\};/gm)].map((m) => ({
    name: m[1],
    id: `react-chart--${m[1].replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`,
    spark: /variant="spark"/.test(m[2]),
    line: /shape: 'line'/.test(m[2]) || /\bseries\}/.test(m[2]) || /\{\.\.\.series/.test(m[2]),
  }));
};

test('the chart has stories that draw a line, and at least one at text size', () => {
  const stories = storySubjects();
  assert.ok(
    stories.length >= 5,
    `${stories.length} chart stories found in ${STORIES}. The sweep is the coverage, and a `
    + 'discovery that collapsed to a handful would pass while measuring almost nothing.',
  );
  const lines = stories.filter((s) => s.line);
  assert.ok(
    lines.length >= 4,
    `${lines.length} of them draw a line. A point target with no story that draws a point is `
    + 'not measured by anything below.',
  );
  const sparks = stories.filter((s) => s.spark);
  assert.ok(
    sparks.length >= 1,
    'No story draws a sparkline. The sparkline is the one variant whose drawing is shorter '
    + `than the ${TAP_MIN}px floor, so it is the subject this gate exists for.`,
  );
});

/* -- the source half: one copy of the arithmetic ---------------------------- */

test('the component asks the kit for a point\u2019s target and keeps no copy of it', () => {
  assert.match(
    component, /\bpointTarget\(/,
    `${COMPONENT} does not call pointTarget. The placement is shared arithmetic (src/logic/`
    + 'chart.js); a second copy in the component is a second thing to get wrong, and only one '
    + 'of them would be the one src/logic/chart.test.js measures.',
  );
  // The shape the component used before: centre the floor on the point and cap
  // it at the drawing's own height. Every attribute still read 28 wide.
  const inlined = /hit\s*=\s*\{\s*\n?\s*w:\s*Math\.max\(/.test(component)
    || /Math\.min\(floor,\s*plotHeight/.test(component);
  assert.equal(
    inlined, false,
    `${COMPONENT} computes a point's target inline again. Whatever it computes, the component `
    + 'is not the file whose arithmetic has a test.',
  );
});

/* -- the source half: the box is grown to hold the target ------------------- */

/** The one expression the component may size its box with. */
const BOX = /const boxHeight = Math\.max\(plotHeight, floor\);/;

test('the box the chart draws in is the larger of its drawing and the floor', () => {
  assert.match(
    component, BOX,
    `${COMPONENT} no longer derives its box from the pointer floor. A 32px sparkline cannot `
    + `hold a ${TAP_MIN}px target, and the part that falls outside the box is clipped by the `
    + 'chart\u2019s own edge — which is exactly what #543\u2019s review measured.',
  );
  // The svg's own two attributes and the target's box all have to come from
  // that one number, or they drift and the attributes stop describing the box.
  for (const [what, re] of [
    ['height', /height=\{px\(boxHeight\)\}/],
    ['viewBox', /viewBox=\{`0 \$\{px\(boxTop\)\} \$\{px\(plotWidth\)\} \$\{px\(boxHeight\)\}`\}/],
    ['the target\u2019s box', /bottom: boxTop \+ boxHeight/],
    ['the custom property the sheet reads', /'--ui-chart-box': `\$\{px\(boxHeight\)\}px`/],
  ]) {
    assert.match(
      component, re,
      `${COMPONENT} does not write the box into ${what}. The svg's attributes, the custom `
      + 'property and the rectangle a pointer is tested against have to be the same number.',
    );
  }
});

test('this gate rejects a component that sizes the svg from its drawing again', () => {
  // The likeliest regression: put plotHeight back on the svg and leave the rest.
  const mutated = component.replace('height={px(boxHeight)}', 'height={plotHeight}');
  assert.notEqual(mutated, component, 'the mutation changed nothing, so it proves nothing');
  assert.equal(
    /height=\{px\(boxHeight\)\}/.test(mutated), false,
    'The same reading that passes above has to come back failing once the svg is sized from '
    + 'the drawing, or it is not holding the two ends together.',
  );
});

/* -- the source half: the cascade that decides the sparkline's height ------- */

/** Specificity of one compound selector, as [ids, classes, types]. */
const specificity = (selector) => {
  const one = selector.trim();
  const ids = (one.match(/#[\w-]+/g) || []).length;
  const classes = (one.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)(?!is\()[\w-]+/g) || []).length;
  const types = (one.replace(/[.#:[][^\s>+~]*/g, ' ').match(/\b[a-zA-Z][\w-]*\b/g) || []).length;
  return [ids, classes, types];
};
const beats = (a, b) => {
  const [x, y] = [specificity(a), specificity(b)];
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};
/** Every selector in `css` whose body sets `height` on an svg in a stat trend. */
const trendHeightRules = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((m) => /(^|[;\s])height\s*:/.test(m[2]))
  .flatMap((m) => splitSelectorList(m[1]))
  .filter((s) => /\.ui-stat__trend\b/.test(s) && /\bsvg\b/.test(s));

const SPARK_RULE = '.ui-chart--spark .ui-chart__svg';

test('the chart\u2019s own height outranks the one the stat band sizes a trend with', () => {
  const mine = [...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1].includes('.ui-chart__svg') && /height\s*:\s*var\(--ui-chart-box\)/.test(m[2]))
    .flatMap((m) => splitSelectorList(m[1]));
  assert.ok(
    mine.includes(SPARK_RULE),
    `${SHEET} does not size ${SPARK_RULE} from --ui-chart-box. Without it the svg's height `
    + `attribute is what decides, and ${STAT} overrides that for a trend slot — the box would `
    + 'go back to 32 and clip the target again.',
  );
  const rivals = trendHeightRules(statSheet);
  assert.ok(
    rivals.length >= 1,
    `${STAT} no longer sizes a trend's svg, so this gate has no rival to outrank and the `
    + 'reading below would pass over anything. Point it at the rule that is there.',
  );
  const lost = rivals.filter((r) => !beats(SPARK_RULE, r));
  assert.deepEqual(
    lost, [],
    `${SPARK_RULE} does not outrank ${lost.join(', ')} in ${STAT}, so a sparkline in a stat `
    + 'tile is sized by the band and not by the component that knows the floor. Cascade order '
    + 'cannot be relied on here: the two sheets are bundled together.',
  );
});

test('this gate rejects a chart rule scoped too weakly to win', () => {
  // One class is (0,1,0) and the stat band's rule is (0,1,1), so the obvious
  // spelling loses and loses silently — the height just goes back to 32.
  assert.equal(
    beats('.ui-chart__svg', '.ui-stat__trend svg'), false,
    'The comparison has to come back false for the weaker spelling, or it is not reading '
    + 'specificity at all and the check above means nothing.',
  );
  assert.equal(
    beats(SPARK_RULE, '.ui-stat__trend svg'), true,
    'and true for the one the sheet writes',
  );
});

