/* Rule: every point of a React chart's line answers a tap over its whole
 * declared box, and the chart's own edge clips none of it.
 *
 * Two halves. The SOURCE half runs in CI. The BROWSER half is the measurement —
 * only an engine answers a hit test, and #543 found a point declaring 28x32
 * whose usable area was 28x19.4, then a point owning only 21.6px at 320 —
 * and it is OFF unless CHART_TARGETS=1, because Playwright is deliberately not
 * a dependency here. `CHART_TARGET_MUTATION=thin|missing|adjacent` proves the
 * hit-test gate can fail and can keep passing for unrelated changes.
 * That is this gate's largest limit; the others are stated beside the tests
 * they belong to.
 *
 *   npm run build-storybook
 *   UI_PLAYWRIGHT=... CHART_TARGETS=1 node --test stories/chart-target.test.js
 *
 * why: docs/components/tables-and-figures.md#chart
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { env } from 'node:process';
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

/* -- the browser half ------------------------------------------------------- */

/* Limits of the half below: Chromium only, an emulated coarse pointer rather
 * than touch hardware, and the sparkline story alone — the arithmetic every
 * variant shares is src/logic/chart.test.js, and the markup the component
 * writes is react/src/Chart.test.tsx. The readout's wording is measured
 * nowhere here. */
const RUN = process.env.CHART_TARGETS === '1';
const TARGET_MUTATION = process.env.CHART_TARGET_MUTATION || '';
const BUILT = path.join(root, 'storybook-static');

test(
  `every point of a sparkline answers a tap over its whole box at 390, coarse`,
  { skip: !RUN && 'set CHART_TARGETS=1' },
  async (t) => {
    const pw = await (async () => {
      try { return await import(process.env.UI_PLAYWRIGHT || 'playwright'); } catch { return null; }
    })();
    assert.ok(
      pw,
      'CHART_TARGETS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one '
      + '— scripts/evidence/README.md has the recipe — or leave the variable unset. A browser '
      + 'gate that quietly skipped would report the same green as one that measured.',
    );
    assert.ok(
      existsSync(path.join(BUILT, 'iframe.html')),
      `${BUILT} holds no built Storybook. Run "npm run build-storybook" first; a `
      + 'measurement with nothing to measure is not a pass.',
    );

    const served = await new Promise((resolve, reject) => {
      const proc = spawn(process.execPath, [
        path.join(root, 'scripts/evidence/serve.mjs'), BUILT, path.join(BUILT, 'iframe.html'),
      ]);
      proc.stdout.once('data', (d) => resolve({ port: Number(String(d).trim()), proc }));
      proc.stderr.on('data', (d) => process.stderr.write(d));
      proc.once('error', reject);
    });
    // A launch that throws comes before the `try`, and the server would keep the run alive.
    const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME })
      .catch((e) => { served.proc.kill(); throw e; });
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      // What moves Chromium's (pointer: coarse) and (hover: none). Checked
      // below before anything here is believed: a rig that quietly ran as a
      // mouse would measure the desktop floor and call it green.
      hasTouch: true,
      reducedMotion: 'reduce',
    });

    try {
      const page = await ctx.newPage();
      const spark = storySubjects().find((s) => s.spark && s.name !== 'SparkInScrollingTable');
      await page.goto(
        `http://127.0.0.1:${served.port}/iframe.html?id=${spark.id}&globals=theme:light`,
        { waitUntil: 'load' },
      );
      await page.waitForFunction(
        () => document.getElementById('storybook-root')?.childElementCount > 0,
      );
      await page.waitForFunction(() => document.querySelectorAll('.ui-chart__hit').length > 0);
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));

      const media = await page.evaluate(() => ({
        coarse: matchMedia('(pointer: coarse)').matches,
        hover: matchMedia('(hover: hover)').matches,
        width: window.innerWidth,
      }));
      assert.deepEqual(
        media, { coarse: true, hover: false, width: 390 },
        'The rig did not report a coarse pointer at 390, so the phone floor never applied and '
        + 'everything below would have measured the desktop target and called it green.',
      );

      /* Every point in the story, measured by asking the page who owns the
       * pixel — not by reading the rect's attributes back, which is the check
       * that passed over this defect in the first place. The corners are taken
       * on pixel centres: a tap lands on a pixel, and an edge at 249.56 sampled
       * at 249.06 flaps between runs that differ nowhere else. Each probe sits
       * at least half a pixel inside its edge, so a point whose box shares an
       * edge with its neighbour never probes that shared edge itself: at x=327.5
       * the right edge of income-9 and spend-9 lands exactly on the next
       * point's left edge, and Chromium hands that pixel to the next point. */
      const points = await page.evaluate((floor) => {
        const inset = (lo, hi) => {
          const a = Math.ceil(lo) + 0.5;
          const b = Math.floor(hi) - 0.5;
          return [a, b];
        };
        return [...document.querySelectorAll('.ui-chart__hit')].map((hit) => {
          const group = hit.closest('[data-mark]');
          const id = group.getAttribute('data-mark');
          const b = hit.getBoundingClientRect();
          const [x0, x1] = inset(b.left, b.right);
          const [y0, y1] = inset(b.top, b.bottom);
          const asked = [[x0, y0], [x1, y0], [x0, y1], [x1, y1],
            [(x0 + x1) / 2, (y0 + y1) / 2]];
          const missed = asked.filter(([x, y]) => {
            const el = document.elementFromPoint(x, y);
            return el?.closest('[data-mark]')?.getAttribute('data-mark') !== id;
          });
          return {
            id,
            w: Math.round(b.width * 100) / 100,
            h: Math.round(b.height * 100) / 100,
            // How much of the declared box the page actually hands to this
            // mark, after every ancestor's clipping.
            missed: missed.length,
            floorMiss: [Math.max(0, floor - b.width), Math.max(0, floor - b.height)]
              .map((n) => Math.round(n * 100) / 100),
          };
        });
      }, TAP_MIN);

      assert.ok(
        points.length >= 11,
        `${points.length} points measured in ${spark.id}. The count is the coverage; a `
        + 'collapse here is a selector that stopped matching, not a chart that got smaller.',
      );

      await t.test('no declared pixel of a point belongs to something else', () => {
        const stolen = points.filter((p) => p.missed > 0);
        assert.deepEqual(
          stolen.map((p) => `${p.id}: ${p.missed} of 5 probes answered by another element`), [],
          'A point declares a box the page does not give it. This is the #543 failure: the '
          + 'rect reached past the chart\u2019s edge, the chart clipped it, and a tap inside '
          + 'the declared rectangle landed on the card behind the chart and opened nothing.',
        );
      });

      await t.test('every point reaches the phone floor down, and its column across', () => {
        // Down there is nothing to share a sparkline's column with, so the
        // whole floor is owed. Across, a 28px column is all a point may take —
        // widening it would make one point answer for its neighbours, which is
        // the one thing the floor must not do — so the claim is the AA floor
        // and the column, not 44.
        const shortDown = points.filter((p) => p.floorMiss[1] > 0.5);
        assert.deepEqual(
          shortDown.map((p) => `${p.id}: ${p.w}x${p.h}`), [],
          `A point is under ${TAP_MIN}px tall. The box the chart draws in is grown to hold the `
          + 'floor precisely so this cannot happen.',
        );
        const thin = points.filter((p) => p.w < TARGET_MIN - 0.5);
        assert.deepEqual(
          thin.map((p) => `${p.id}: ${p.w}px wide`), [],
          `A point is under the kit's ${TARGET_MIN}px floor across.`,
        );
        t.diagnostic(`${points.length} points, each ${points[0].w}x${points[0].h}`);
      });

      await t.test('a tap on either end point opens that point\u2019s readout', async () => {
        // The two the review found: a tap at (55, 212.77) inside the first
        // point's declared rectangle opened nothing at all.
        const ends = [points[0], points[points.length - 1]];
        for (const end of ends) {
          const box = await page.evaluate((id) => {
            const hit = document.querySelector(`[data-mark="${id}"] .ui-chart__hit`);
            const b = hit.getBoundingClientRect();
            return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
          }, end.id);
          await page.touchscreen.tap(box.x, box.y);
          // Asked of the chart that owns this point: the readout span is always
          // in the markup and carries `is-open` when it has something to say,
          // so an unscoped query would read the other sparkline's empty one.
          const said = await page.evaluate((id) => {
            const chart = document.querySelector(`[data-mark="${id}"]`).closest('.ui-chart');
            const tip = chart.querySelector('.ui-tip.is-open');
            return tip ? (tip.textContent || '').replace(/\s+/g, ' ').trim() : null;
          }, end.id);
          assert.ok(
            said,
            `A tap at the centre of ${end.id}'s own box opened no readout. That is the missed `
            + 'tap #543\u2019s review reproduced, at the other end of the fix.',
          );
          t.diagnostic(`${end.id} tapped at ${Math.round(box.x)},${Math.round(box.y)} → ${said}`);
          await page.touchscreen.tap(box.x, box.y);
        }
      });
    } finally {
      await ctx.close();
      await browser.close();
      served.proc.kill();
    }
  },
);

test(
  `every spark point owns the ${TARGET_MIN}px hit-tested target at 320 and 390, coarse`,
  { skip: !RUN && 'set CHART_TARGETS=1' },
  async (t) => {
    const pw = await (async () => {
      try { return await import(process.env.UI_PLAYWRIGHT || 'playwright'); } catch { return null; }
    })();
    assert.ok(
      pw,
      'CHART_TARGETS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one '
      + 'or leave the variable unset. A browser gate that quietly skipped would report the same '
      + 'green as one that measured.',
    );
    assert.ok(
      existsSync(path.join(BUILT, 'iframe.html')),
      `${BUILT} holds no built Storybook. Run "npm run build-storybook" first; a `
      + 'measurement with nothing to measure is not a pass.',
    );

    const served = await new Promise((resolve, reject) => {
      const proc = spawn(process.execPath, [
        path.join(root, 'scripts/evidence/serve.mjs'), BUILT, path.join(BUILT, 'iframe.html'),
      ]);
      proc.stdout.once('data', (d) => resolve({ port: Number(String(d).trim()), proc }));
      proc.stderr.on('data', (d) => process.stderr.write(d));
      proc.once('error', reject);
    });
    // A launch that throws comes before the `try`, and the server would keep the run alive.
    const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME })
      .catch((e) => { served.proc.kill(); throw e; });

    try {
      const spark = storySubjects().find((s) => s.spark);
      const failures = [];
      for (const width of [320, 390]) {
        for (const theme of ['light', 'dark']) {
          const ctx = await browser.newContext({
            viewport: { width, height: 844 },
            deviceScaleFactor: 1,
            hasTouch: true,
            reducedMotion: 'reduce',
          });
          try {
            const page = await ctx.newPage();
            await page.goto(
              `http://127.0.0.1:${served.port}/iframe.html?id=${spark.id}&globals=theme:${theme}`,
              { waitUntil: 'load' },
            );
            await page.waitForFunction(
              () => document.getElementById('storybook-root')?.childElementCount > 0,
            );
            await page.waitForFunction(() => document.querySelectorAll('.ui-chart__hit').length > 0);
            await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'));
            const media = await page.evaluate(() => ({
              coarse: matchMedia('(pointer: coarse)').matches,
              hover: matchMedia('(hover: hover)').matches,
              width: window.innerWidth,
              documentWidth: document.documentElement.scrollWidth,
            }));
            assert.deepEqual(
              { coarse: media.coarse, hover: media.hover, width: media.width },
              { coarse: true, hover: false, width },
              `The rig did not report a coarse pointer at ${width}, so the phone floor never `
              + 'applied and the result would be a desktop measurement.',
            );
            assert.ok(
              media.documentWidth <= width,
              `The sparkline story makes the ${width}px document ${media.documentWidth}px wide `
              + `in ${theme} mode. Keep the target floor inside the tile's scroll area.`,
            );

            const result = await page.evaluate((mutation) => {
              if (mutation === 'thin') {
                document.querySelectorAll('.ui-chart__hit')
                  .forEach((hit) => hit.setAttribute('style', 'pointer-events: none'));
              }
              if (mutation === 'missing') {
                document.querySelector('.ui-chart__hit')?.remove();
              }
              if (mutation === 'adjacent') {
                document.querySelector('.ui-chart__period')?.setAttribute('data-adjacent-proof', 'changed');
              }
              const STEP = 0.05;
              const round = (n) => Math.round(n * 100) / 100;
              const charts = [...document.querySelectorAll('.ui-chart')];
              const anchorCount = charts.reduce((count, chart) => count + chart.querySelectorAll('[data-anchor]').length, 0);
              const rows = charts.flatMap((chart, chartIndex) => {
                chart.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                return [...chart.querySelectorAll('.ui-chart__hit')].map((hit) => {
                const id = hit.closest('[data-mark]').getAttribute('data-mark');
                const box = hit.getBoundingClientRect();
                const y = box.top + box.height / 2;
                let owned = 0;
                let stolen = 0;
                for (let x = box.left + STEP / 2; x < box.right; x += STEP) {
                  const owner = document.elementFromPoint(x, y)
                    ?.closest('[data-mark]')?.getAttribute('data-mark') ?? null;
                  if (owner === id) owned += 1;
                  else stolen += 1;
                }
                return {
                  id: `${chartIndex}:${id}`,
                  declared: round(box.width),
                  owned: round(owned * STEP),
                  stolen,
                };
                });
              });
              const min = rows.reduce((best, row) => Math.min(best, row.owned), Infinity);
              return { anchorCount, min: round(min), rows };
            }, TARGET_MUTATION);
            if (result.rows.length !== result.anchorCount) {
              failures.push(`${width}/${theme}: ${result.rows.length} targets for `
                + `${result.anchorCount} anchors`);
            }
            const undersized = result.rows.filter((row) => row.owned < TARGET_MIN - 0.05);
            if (undersized.length) {
              failures.push(`${width}/${theme}: min owned ${result.min}px; `
                + undersized.map((row) => `${row.id} owned ${row.owned}px`).join(', '));
            }
            const stolen = result.rows.filter((row) => row.stolen > 0);
            if (stolen.length) {
              failures.push(`${width}/${theme}: min owned ${result.min}px; `
                + stolen.map((row) => `${row.id} lost ${row.stolen} samples`).join(', '));
            }
            t.diagnostic(`${width}/${theme}: minimum owned width ${result.min}px`);
          } finally {
            await ctx.close();
          }
        }
      }
      assert.deepEqual(
        failures,
        [],
        `A spark point must own ${TARGET_MIN}px by browser hit test. This is the 320px failure: `
        + 'the page, not the SVG attributes, decides which month a tap opens.',
      );
    } finally {
      await browser.close();
      served.proc.kill();
    }
  },
);

/* #953: a tap on a bar opens its readout on a tablet. Two taps failed before: a tap at a
 * bar's foot, which Chromium moved onto the drawn part outside the mark's hit area, and a
 * tap that a page scroll followed, which closed the readout at once. The scroll is one
 * 2px page move in the first frame after the tap, as a stopped fling or a smooth scroll
 * sends. Limits: Chromium with an emulated touch screen, not an iPad; the first bar of
 * each chart only, and no ring; the stories are the chart's own and the Dashboard.
 * `CHART_TARGET_MUTATION=painted` gives the drawn bars the pointer again, and must fail. */
const TABLET = [{ width: 820, height: 1180 }, { width: 1180, height: 820 }];
const DASHBOARD = 'apps-finance-dashboard--default';

test(
  'a tap on a bar opens its readout at 820 by 1180 and 1180 by 820, coarse',
  { skip: !RUN && 'set CHART_TARGETS=1' },
  async (t) => {
    const pw = await (async () => {
      try { return await import(process.env.UI_PLAYWRIGHT || 'playwright'); } catch { return null; }
    })();
    assert.ok(pw, 'CHART_TARGETS=1 was set and no Playwright could be resolved. Point UI_PLAYWRIGHT at one.');
    assert.ok(
      existsSync(path.join(BUILT, 'iframe.html')),
      `${BUILT} holds no built Storybook. Run "npm run build-storybook" first.`,
    );
    const index = JSON.parse(readFileSync(path.join(BUILT, 'index.json'), 'utf8'));
    assert.ok(index.entries[DASHBOARD], `${DASHBOARD} is not in the built Storybook.`);
    const ids = [...storySubjects().filter((s) => !s.spark).map((s) => s.id), DASHBOARD];

    const served = await new Promise((resolve, reject) => {
      const proc = spawn(process.execPath, [
        path.join(root, 'scripts/evidence/serve.mjs'), BUILT, path.join(BUILT, 'iframe.html'),
      ]);
      proc.stdout.once('data', (d) => resolve({ port: Number(String(d).trim()), proc }));
      proc.stderr.on('data', (d) => process.stderr.write(d));
      proc.once('error', reject);
    });
    const browser = await pw.chromium.launch({ executablePath: process.env.UI_CHROME })
      .catch((e) => { served.proc.kill(); throw e; });

    try {
      const failures = [];
      let measured = 0;
      for (const view of TABLET) {
        const ctx = await browser.newContext({ viewport: view, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
        const page = await ctx.newPage();
        for (const id of ids) {
          await page.goto(`http://127.0.0.1:${served.port}/iframe.html?id=${id}&globals=theme:light`, { waitUntil: 'load' });
          await page.waitForFunction(() => document.querySelectorAll('.ui-chart__hit').length > 0);
          // A chart can still move after its first hit area draws, so the box waits for the
          // story's render and the fonts. Without them, a stale box missed one chart a run.
          await page.waitForFunction((story) => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === 'finished'
            && window.__STORYBOOK_PREVIEW__.currentRender.id === story, id);
          await page.waitForFunction(() => document.fonts.status === 'loaded');
          const media = await page.evaluate(() => matchMedia('(pointer: coarse) and (hover: none)').matches);
          assert.ok(media, `The rig did not report a touch screen at ${view.width}.`);
          // The first chart that draws bars, and its first bar's hit area.
          const bar = await page.evaluate((mutation) => {
            if (mutation === 'painted') {
              // Lifted above the marks too: this Chromium no longer moves a foot tap onto a
              // drawn part that sits under the marks, so the drawn parts must lie on top.
              document.querySelectorAll('.ui-chart__svg > :not([data-mark])').forEach((el) => {
                el.setAttribute('style', 'pointer-events: auto');
                el.parentNode.append(el);
              });
            }
            // Room under the story, so the page can scroll.
            document.body.style.paddingBottom = '2000px';
            const chart = [...document.querySelectorAll('.ui-chart')]
              .find((c) => c.querySelector('.ui-chart__svg :is(.ui-chart__bar, .ui-chart__segment)'));
            // A ring slice's box centre is in the ring's hole, so a slice is not a subject.
            const hit = chart?.querySelector('[data-mark] rect.ui-chart__hit');
            if (!hit) return null;
            hit.scrollIntoView({ block: 'center', behavior: 'instant' });
            chart.setAttribute('data-tap', '');
            return hit.closest('[data-mark]').getAttribute('data-mark');
          }, TARGET_MUTATION);
          if (!bar) continue;
          measured += 1;
          const box = await page.locator(`[data-tap] [data-mark="${bar}"] .ui-chart__hit`).boundingBox();
          const open = () => page.evaluate(() => Boolean(document.querySelector('[data-tap] .ui-tip.is-open')));
          const close = async () => {
            await page.touchscreen.tap(2, 2);
            await page.waitForFunction(() => !document.querySelector('[data-tap] .ui-tip.is-open'));
          };
          const cases = [
            ['middle', box.y + box.height / 2, false],
            ['foot', box.y + box.height - 3, false],
            ['scroll', box.y + box.height / 2, true],
          ];
          for (const [name, y, scroll] of cases) {
            if (scroll) {
              await page.evaluate(() => document.addEventListener('touchend', () => {
                requestAnimationFrame(() => window.scrollBy(0, 2));
              }, { capture: true, once: true }));
            }
            await page.touchscreen.tap(box.x + box.width / 2, y);
            // Three frames: the scroll, its event and React's render.
            await page.evaluate(() => new Promise((done) => {
              requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)));
            }));
            if (!await open()) failures.push(`${view.width}x${view.height} ${id} ${bar}: ${name} tap opened no readout`);
            else await close();
            if (scroll) await page.evaluate(() => window.scrollBy(0, -2));
          }
        }
        await ctx.close();
      }
      assert.ok(measured >= 2 * 10, `${measured} bar charts measured. A discovery that found almost none measures nothing.`);
      t.diagnostic(`${measured} bar charts tapped at the middle, the foot and before a page scroll`);
      assert.deepEqual(failures, [], 'A tap on a bar must open its readout on a touch tablet.');
    } finally {
      await browser.close();
      served.proc.kill();
    }
  },
);

/* #993, the design review's Defect 2: the point a spark draws on its active value is a ring on
 * a casing of the ground, and the scroller's overflow-y cuts what reaches past the drawing.
 * Every value of every spark in every spark story is hovered at 1280 with a mouse and
 * tapped at 390 with touch, in light, and the casing's painted box, its radius and half its
 * stroke, must lie inside the scroller. It reads the geometry, not the pixels.
 * `CHART_TARGET_MUTATION=reach` moves the spark's points 3px down, where the old 2px inset drew
 * them, and must fail. */
test('the point on a spark’s active value lies inside the chart’s scroller', {
  skip: !RUN && 'set CHART_TARGETS=1',
}, async (t) => {
  const pw = await import(env.UI_PLAYWRIGHT || 'playwright');
  assert.ok(existsSync(path.join(BUILT, 'iframe.html')), `${BUILT} holds no built Storybook. Run "npm run build-storybook" first.`);
  const served = await new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [path.join(root, 'scripts/evidence/serve.mjs'), BUILT, path.join(BUILT, 'iframe.html')]);
    proc.stdout.once('data', (d) => resolve({ port: Number(String(d).trim()), proc }));
    proc.once('error', reject);
  });
  const browser = await pw.chromium.launch({ executablePath: env.UI_CHROME })
    .catch((e) => { served.proc.kill(); throw e; });
  try {
    const sparks = storySubjects().filter((s) => s.spark);
    assert.ok(sparks.length >= 2, `${sparks.length} spark stories found. The sweep is the coverage.`);
    const cut = [];
    let measured = 0;
    for (const [spark, width, touch] of sparks.flatMap((s) => [[s, 1280, false], [s, 390, true]])) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: touch, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${served.port}/iframe.html?id=${spark.id}&globals=theme:light`, { waitUntil: 'load' });
      await page.waitForFunction(() => document.querySelectorAll('.ui-chart__hit').length > 0);
      if (TARGET_MUTATION === 'reach') {
        await page.addStyleTag({ content: '.ui-chart--spark circle { transform: translateY(3px); }' });
      }
      const hits = page.locator('.ui-chart--spark .ui-chart__hit');
      for (let i = 0; i < await hits.count(); i += 1) {
        const hit = hits.nth(i);
        await hit.scrollIntoViewIfNeeded();
        await (touch ? hit.tap() : hit.hover());
        const over = await hit.evaluate((el) => {
          const chart = el.closest('.ui-chart');
          const casing = chart.querySelector('circle.ui-chart__dot-casing');
          if (!casing) return null;
          const scroll = chart.querySelector('.ui-chart__scroll').getBoundingClientRect();
          const b = casing.getBoundingClientRect();
          const reach = Number.parseFloat(getComputedStyle(casing).strokeWidth) / 2;
          return Math.max(0, scroll.top - (b.top - reach), b.bottom + reach - scroll.bottom);
        });
        if (over === null) cut.push(`${spark.id} ${width}px value ${i}: no point drawn`);
        else if (over > 0.01) cut.push(`${spark.id} ${width}px value ${i}: ${over.toFixed(2)}px cut`);
        measured += 1;
        if (touch) await hit.tap();
      }
      await ctx.close();
    }
    assert.ok(measured >= 2 * 11, `${measured} spark values measured. A discovery that found almost none measures nothing.`);
    t.diagnostic(`${measured} spark values in ${sparks.length} stories measured at 1280 and 390`);
    assert.deepEqual(cut, [], 'The scroller cuts the point on a spark’s active value.');
  } finally {
    await browser.close();
    served.proc.kill();
  }
});
