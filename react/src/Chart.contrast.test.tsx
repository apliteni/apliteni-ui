// Contrast gate for the chart's series colours. Each tone is three fixed
// tokens: the strong tone, which every bar, line, legend key and dot is painted
// in, the fade that fills an area, and the hover step that the active mark takes.
// The strong tone and the hover step hold the 3:1 floor; the fade does not and is
// not meant to.
// Tones are discovered from the stylesheet and their names from the component's
// own union, so a tone added to one and not the other fails before it can ship a
// colour nobody measured.
// why: #740, docs/components/tables-and-figures.md#chart
//
// Limits: the ratios are the stylesheet's values, not painted pixels, so
// antialiasing, the ramp between the two ends, host overrides and a consumer's
// own --ui-chart-ground are out; the browser captures on the PR carry the paint.
// Every painted part is measured at the strength it draws while another mark is
// active, read from the cascade of every chart kind, the active mark's hover step
// and the focus ring against both grounds. An area's and a line's fill are washes under their line, not
// series, and are measured as fills below. The zero
// rule, the isolated point's rim and the line's casing are not series and are not measured
// here. Nor is one series against another — two series are told apart by the side
// of zero they stand on and by the legend, never by hue alone.
// A line over the fills of a line look is measured against the fills at their
// top strength, one fill or two laid over each other, which is the strongest
// ground the ramp reaches. Three fills over one point are out. A point marker's
// ring is measured the same way, and an area's wash is read at the line fill's
// top strength.
// The same list, kept current, is stories/guidelines/accessibility-coverage.json.
import { describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Chart, type ChartTone } from './Chart';
import { KINDS, hover, painted, plot, strength } from './test/chart-fixtures';
import {
  // stories/lib/contrast.js is plain JS outside this workspace's tsconfig. It is
  // imported for its arithmetic, unit-tested in stories/lib/contrast.test.js.
  // @ts-expect-error -- untyped JS module, deliberately shared across the gates.
  AA_LARGE, colourOf, ratio, tokensFor,
} from '../../stories/lib/contrast.js';

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const CHART_CSS = read('../../src/styles/chart.css');
const ACCENTS_CSS = read('../../src/tokens/accents.css');
const CHART_TSX = read('./Chart.tsx');

type Rgba = [number, number, number, number];

/** Every tone the stylesheet declares, as `.ui-chart__tone--NAME { --ui-chart-tone: STRONG;
 *  --ui-chart-fade: FADE; --ui-chart-hover: HOVER; }`. */
const TONES = new Map<string, { strong: string; fade: string; hover: string }>(
  [...CHART_CSS.matchAll(
    /\.ui-chart__tone--([\w-]+)\s*\{\s*--ui-chart-tone:\s*([^;}]+);\s*--ui-chart-fade:\s*([^;}]+);\s*--ui-chart-hover:\s*([^;}]+)[;\s]*\}/g,
  )].map(([, name, strong, fade, hover]) => [name, { strong: strong.trim(), fade: fade.trim(), hover: hover.trim() }]),
);

/** The same names as the component's own union, which is what a caller may pass. */
const DECLARED = new Set(
  [...(/export type ChartTone\s*=([\s\S]*?);/.exec(CHART_TSX)?.[1] ?? '')
    .matchAll(/'([\w-]+)'/g)].map(([, name]) => name),
);

/** Accent names as accents.css declares them; the default accent carries none. */
const ACCENTS = ['default', ...new Set(
  [...ACCENTS_CSS.matchAll(/\[data-accent="([\w-]+)"\]/g)].map(([, name]) => name),
)];

const THEMES = ['light', 'dark'] as const;

/* The two grounds the kit draws a chart on. `--ui-chart-ground` defaults to the
 * card, which is where the showcase puts every chart; a chart laid straight on
 * the page gets the page instead, and a tone has to clear both. */
const GROUNDS = { card: '--surface', page: '--bg' } as const;

/** The resolved tone and its ground for one cell of the matrix. */
function measure(theme: string, accent: string, ground: keyof typeof GROUNDS, value: string) {
  const base: Map<string, string> = tokensFor(theme, accent);
  const groundValue = base.get(GROUNDS[ground]);
  // The ground is substituted the way the cascade substitutes it, so a tone
  // written as a mix towards --ui-chart-ground resolves against the real one.
  const vars = new Map([...base, ['--ui-chart-ground', groundValue!]]);
  const tone = colourOf(value, vars) as Rgba | null;
  const behind = colourOf(`var(${GROUNDS[ground]})`, vars) as Rgba | null;
  return { tone, behind, vars };
}

describe('the chart\'s tones', () => {
  it('declares the same tones in the stylesheet and in the type a caller writes against', () => {
    expect(TONES.size, 'tones were discovered from src/styles/chart.css. A renamed class or a '
      + 'reformatted declaration would empty this and pass every row below vacuously')
      .toBeGreaterThanOrEqual(7);
    expect([...TONES.keys()].sort(), 'the stylesheet draws a tone the ChartTone union does not '
      + 'offer, or the union offers one the stylesheet cannot paint')
      .toEqual([...DECLARED].sort());
    // Typed against the union so a tone added to both, but never measured here,
    // cannot slip past: the cast below is the only place the two meet.
    for (const name of TONES.keys()) expect(DECLARED.has(name as ChartTone)).toBe(true);
  });

  it('paints every tone the same under every accent the kit ships', () => {
    expect(ACCENTS.length, 'only the default accent was derived from src/tokens/accents.css. A '
      + 'renamed attribute would silently shrink the check').toBeGreaterThanOrEqual(4);
    for (const theme of THEMES) {
      for (const [name, { strong, fade, hover: step }] of TONES) {
        const at = (accent: string) => [strong, fade, step]
          .map((value) => measure(theme, accent, 'card', value).tone);
        for (const accent of ACCENTS) {
          expect(at(accent), `${name} in ${theme} moved with the ${accent} accent. A chart's `
            + 'palette is fixed, so a product accent never repaints a series').toEqual(at('default'));
        }
      }
    }
  });

  it('clears 3:1 for every strong end, on both grounds, in both themes', () => {
    const rows: { where: string; value: number }[] = [];
    for (const theme of THEMES) {
      for (const ground of Object.keys(GROUNDS) as (keyof typeof GROUNDS)[]) {
        for (const [name, { strong }] of TONES) {
          const { tone, behind } = measure(theme, 'default', ground, strong);
          const where = `${name} on the ${ground}, ${theme}`;
          expect(tone, `${where}: the tone does not resolve to a colour`).not.toBeNull();
          expect(behind, `${where}: the ground does not resolve to a colour`).not.toBeNull();
          expect(tone![3], `${where}: a mark is opaque, so a reader measures one colour`).toBe(1);
          rows.push({ where, value: ratio(tone, behind) });
        }
      }
    }

    expect(rows, 'every tone × ground × theme is measured')
      .toHaveLength(TONES.size * 2 * THEMES.length);
    const tightest = rows.reduce((a, b) => (b.value < a.value ? b : a));
    for (const row of rows) {
      expect(row.value, `${row.where} measures ${row.value.toFixed(2)}:1 against the ${AA_LARGE}:1 `
        + `graphic bar. The tightest row in the matrix is ${tightest.where} at `
        + `${tightest.value.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_LARGE);
    }
  });

  it('draws a projected bar\'s dashed edge in its strong tone at full strength, over the fade', () => {
    const rule = /\.ui-chart__bar\.is-projected\s*\{([^}]*)\}/.exec(CHART_CSS)?.[1];
    expect(rule, 'the projected bar rule was not found in src/styles/chart.css').toBeTruthy();
    expect(rule, 'the edge is the strong tone that the rows above measure on both grounds')
      .toMatch(/(^|[\s;])stroke:\s*var\(--ui-chart-tone\)/);
    expect(rule, 'the fill is the fade, which carries no value and stays under the floor').toMatch(/fill:\s*var\(--ui-chart-fade\)/);
    expect(rule, 'the edge draws at full strength').not.toMatch(/opacity/);
  });

  /* Rejection, twice: once for a colour under the bar, and once for a value the
   * gate cannot read. A gate that passes whatever it is handed measures nothing.
   * The fades are the colours under the floor: on the card, where the kit draws a
   * chart, each fails 3:1 by design, and the same measurement that passes the
   * strong tones rejects every one of them. On the page the dark neutral fade
   * measures 3.39:1, which harms nothing, so the page is not asserted here. */
  it('rejects every fade end on the card, where an area\'s base carries no value', () => {
    const rows = THEMES.flatMap((theme) => [...TONES].map(([name, { fade }]) => {
      const { tone, behind } = measure(theme, 'default', 'card', fade);
      expect(tone, `${name} fade, ${theme}: the fade does not resolve to a colour`).not.toBeNull();
      expect(tone![3], `${name} fade, ${theme}: the base is opaque too`).toBe(1);
      return { where: `${name} fade on the card, ${theme}`, value: ratio(tone, behind) as number };
    }));
    expect(rows).toHaveLength(TONES.size * THEMES.length);
    expect(rows.filter((row) => row.value >= AA_LARGE),
      'a fade clears 3:1 on the card, so it is a second strong colour and no longer a base')
      .toEqual([]);
  });

  /* A line look fills under each line, so a line crosses the fill of another
   * line, or two fills laid over each other. Where a casing of the ground lies
   * under every stroke, the line touches the ground and not the fills. Where it
   * does not, the line touches the fills. The rows measure what the rendered
   * chart puts beside the line. */
  const TOP = Number(/\.ui-chart__fill-top\s*\{[^}]*stop-opacity:\s*([\d.]+);/.exec(CHART_CSS)?.[1]);
  const over = (under: number[], paint: Rgba) => under.map((c, i) => paint[i] * TOP + c * (1 - TOP));
  const fillRows = (cased: boolean) => THEMES.flatMap((theme) => ACCENTS.flatMap((accent) =>
    (Object.keys(GROUNDS) as (keyof typeof GROUNDS)[]).flatMap((ground) => {
      const at = (name: string) => measure(theme, accent, ground, TONES.get(name)!.strong);
      const names = [...TONES.keys()];
      const behind = at(names[0]).behind!.slice(0, 3);
      const stacks = [...names.map((a) => [a]), ...names.flatMap((a) => names.map((b) => [a, b]))];
      return names.flatMap((line) => stacks.map((stack) => {
        const fills = stack.reduce((under, name) => over(under, at(name).tone!), behind);
        const beside = cased ? behind : fills;
        return {
          where: `${line} line over the ${stack.join(' and ')} fill on the ${ground}, ${theme}, ${accent} accent`,
          value: ratio(at(line).tone, [...beside, 1]) as number,
        };
      }));
    })));
  const lineChart = () => render(
    <Chart variant="line" look="thin" title="Income and spend" format={(v: number) => String(v)}
      periods={['Jan', 'Feb', 'Mar', 'Apr'].map((label) => ({ label }))}
      series={[{ id: 'income', name: 'Income', tone: 'info', values: [40, 10, 40, 10] },
        { id: 'spend', name: 'Spend', tone: 'accent', values: [10, 40, 10, 40] }]} />,
  );
  /** True when a wider casing of the ground lies under every stroke of the line look. */
  const casedLines = () => {
    const { container } = lineChart();
    const drawn = [...container.querySelectorAll('line.ui-chart__line-casing, line.ui-chart__line')];
    const at = (el: Element) => ['x1', 'y1', 'x2', 'y2'].map((n) => el.getAttribute(n)).join(' ');
    const strokes = drawn.filter((el) => el.classList.contains('ui-chart__line'));
    expect(strokes.length, 'the line look draws its strokes as segments').toBe(6);
    const width = (name: string) => Number(/stroke-width:\s*([\d.]+)/
      .exec(new RegExp(`\\.ui-chart__${name}\\s*\\{([^}]*)\\}`).exec(CHART_CSS)?.[1] ?? '')?.[1]);
    const ground = /\.ui-chart__line-casing\s*\{[^}]*stroke:\s*var\(--ui-chart-ground\)/.test(CHART_CSS);
    return ground && width('line-casing') > width('line') && strokes.every((stroke) => drawn
      .slice(0, drawn.indexOf(stroke))
      .some((el) => el.classList.contains('ui-chart__line-casing') && at(el) === at(stroke)));
  };

  it('clears 3:1 for every line against the fills it crosses, under every accent', () => {
    expect(TOP, 'the fill\'s top strength was not found in src/styles/chart.css').toBeGreaterThan(0);
    const rows = fillRows(casedLines());
    const n = TONES.size;
    expect(rows).toHaveLength(THEMES.length * ACCENTS.length * 2 * n * (n + n * n));
    expect(rows.filter((row) => row.value < AA_LARGE)
      .map((row) => `${row.where}: ${row.value.toFixed(2)}:1`)).toEqual([]);
  });

  /* #863, the owner's choice: a point marker is a ring of its tone around the
   * ground. The ring is the marker's only ink. Where a wider casing of the
   * ground lies under every ring, the ring touches the ground on each side, and
   * the line and the fills stop at the casing. Where it does not, the ring's
   * outer edge touches the fills, measured as the line rows are. */
  const fillOf = (name: string) => new RegExp(`\\.ui-chart__${name}\\s*\\{([^}]*)\\}`).exec(CHART_CSS)?.[1] ?? '';
  const casedPoints = (looks: [variant: 'line' | 'area', look: string][]) => looks.every(([variant, look]) => {
    const { container, unmount } = render(
      <Chart variant={variant} look={look as never} title="Income and spend" format={(v: number) => String(v)}
        periods={['Jan', 'Feb', 'Mar', 'Apr'].map((label) => ({ label }))}
        series={[{ id: 'income', name: 'Income', tone: 'info', values: [40, 10, 40, 10] },
          { id: 'spend', name: 'Spend', tone: 'accent', values: [10, 40, 10, 40] }]} />,
    );
    const drawn = [...container.querySelectorAll('circle.ui-chart__dot-casing, circle.ui-chart__dot')];
    const rings = drawn.filter((el) => el.classList.contains('ui-chart__dot'));
    expect(rings.length, `the ${variant} ${look} look draws a point on each value`).toBe(8);
    const at = (el: Element) => ['cx', 'cy'].map((n) => el.getAttribute(n)).join(' ');
    const r = (el: Element) => Number(el.getAttribute('r'));
    const width = (name: string) => Number(/stroke-width:\s*([\d.]+)/.exec(fillOf(name))?.[1]);
    const ground = /fill:\s*var\(--ui-chart-ground\)/;
    const hollow = ground.test(fillOf('dot')) && /stroke:\s*var\(--ui-chart-tone\)/.test(fillOf('dot'));
    const casing = ground.test(fillOf('dot-casing')) && /stroke:\s*var\(--ui-chart-ground\)/.test(fillOf('dot-casing'));
    const cased = hollow && casing && rings.every((ring) => drawn.slice(0, drawn.indexOf(ring)).some((el) =>
      el.classList.contains('ui-chart__dot-casing') && at(el) === at(ring)
      && r(el) + width('dot-casing') / 2 > r(ring) + width('dot') / 2));
    unmount();
    return cased;
  });
  const POINT_LOOKS: [variant: 'line' | 'area', look: string][] = [['line', 'points'], ['area', 'curves']];

  it('clears 3:1 for every point marker against the ground and the fills it stands on, under every accent', () => {
    const rows = fillRows(casedPoints(POINT_LOOKS));
    expect(rows.filter((row) => row.value < AA_LARGE)
      .map((row) => `${row.where.replace(' line ', ' point ')}: ${row.value.toFixed(2)}:1`)).toEqual([]);
  });

  it('rejects a line laid straight on the fills', () => {
    expect(fillRows(false).filter((row) => row.value < AA_LARGE).length,
      'every line clears 3:1 on bare fills, so this check rejects nothing').toBeGreaterThan(0);
  });

  it('rejects a tone whose value stops resolving instead of scoring it', () => {
    const { tone } = measure('light', 'default', 'card', 'var(--no-such-token)');
    expect(tone, 'an unresolvable tone is null, never a silent black that would '
      + 'fabricate a passing ratio against a light ground').toBeNull();
  });
});

/** The least contrast between a hover step and its tone. The weakest pair, dark neutral and dark
 *  accent-soft, measures 1.32:1. */
const HOVER_APART = 1.25;

describe('the parts while a mark is active', () => {
  /* While a mark is active, every other part keeps the strength the cascade gives
   * it. Each kind is rendered with the real sheet, each mark is made active in
   * turn, and the weakest strength of each tone's painted parts is kept. Each tone
   * at that strength is laid on each ground under every accent in both themes. */
  const shown = () => {
    const style = document.createElement('style');
    style.textContent = CHART_CSS;
    document.head.append(style);
    // The rows looks lay out against the plot's width, which JSDOM leaves at zero.
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
    const weakest = new Map<string, number>();
    for (const [, chart] of KINDS) {
      render(chart);
      for (const g of plot().querySelectorAll('[data-mark]')) {
        hover(g.getAttribute('data-mark')!);
        for (const el of painted()) {
          if (el.classList.contains('is-active') || /ui-chart__(area|line-fill)\b/.test(el.getAttribute('class')!)) continue;
          const name = /ui-chart__tone--([\w-]+)/.exec(el.getAttribute('class')!)![1];
          weakest.set(name, Math.min(weakest.get(name) ?? 1, strength(el)));
        }
      }
      cleanup();
    }
    width.mockRestore();
    style.remove();
    return weakest;
  };
  const dimRows = (weakest: Map<string, number>) => THEMES.flatMap((theme) => ACCENTS.flatMap((accent) =>
    (Object.keys(GROUNDS) as (keyof typeof GROUNDS)[]).flatMap((ground) => [...weakest].map(([name, at]) => {
      const { tone, behind } = measure(theme, accent, ground, TONES.get(name)!.strong);
      const seen = tone!.slice(0, 3).map((c, i) => c * at + behind![i] * (1 - at));
      return { where: `${name} at ${at} on the ${ground}, ${theme}, ${accent} accent`, value: ratio([...seen, 1], behind) as number };
    }))));

  it('clears 3:1 for every part at the strength it draws while another mark is active', () => {
    const weakest = shown();
    expect([...weakest.keys()].sort(), 'every tone is painted by some kind').toEqual([...TONES.keys()].sort());
    const rows = dimRows(weakest);
    expect(rows).toHaveLength(THEMES.length * ACCENTS.length * 2 * TONES.size);
    expect(rows.filter((row) => row.value < AA_LARGE)
      .map((row) => `${row.where}: ${row.value.toFixed(2)}:1`)).toEqual([]);
  });

  it('rejects a part dimmed to 40% while another mark is active', () => {
    expect(dimRows(new Map([...TONES.keys()].map((name) => [name, 0.4])))
      .filter((row) => row.value < AA_LARGE).length,
      'every tone clears 3:1 at 40%, so this check rejects nothing').toBeGreaterThan(0);
  });
});

describe('the active mark', () => {
  /* The active mark takes its tone's hover step, and under keyboard focus the
   * active bar, stacked part or slice takes a ring. Both are measured on both
   * grounds under every accent in both themes. */
  const RING = /:focus-visible[^{]*\.is-active[^{]*\{[^}]*stroke:\s*([^;}]+)/.exec(CHART_CSS)?.[1].trim();
  const SWAP = /\.is-active\s*\{[^}]*--ui-chart-tone:\s*var\(--ui-chart-hover\)/.test(CHART_CSS);
  /** The hover step of each tone on each ground, beside the tone it replaces. */
  const hoverRows = (tones: Map<string, { strong: string; hover: string }>) => THEMES.flatMap((theme) =>
    ACCENTS.flatMap((accent) => (Object.keys(GROUNDS) as (keyof typeof GROUNDS)[]).flatMap((ground) =>
      [...tones].map(([name, { strong, hover: step }]) => {
        const { tone, behind } = measure(theme, accent, ground, step);
        const rest = measure(theme, accent, ground, strong).tone;
        expect(tone, `${name} hover step, ${theme}: it does not resolve to a colour`).not.toBeNull();
        expect(tone![3], `${name} hover step, ${theme}: a mark is opaque`).toBe(1);
        return {
          where: `${name} hover step on the ${ground}, ${theme}, ${accent} accent`,
          value: ratio(tone, behind) as number, rest: ratio(rest, behind) as number, apart: ratio(tone, rest) as number,
        };
      }))));

  it('clears 3:1 for the active mark\'s hover step, stronger than its tone, on both grounds, under every accent', () => {
    expect(SWAP, 'the active mark does not take the hover step in src/styles/chart.css').toBe(true);
    const rows = hoverRows(TONES);
    expect(rows).toHaveLength(THEMES.length * ACCENTS.length * 2 * TONES.size);
    expect(rows.filter((row) => row.value < AA_LARGE)
      .map((row) => `${row.where}: ${row.value.toFixed(2)}:1`), 'a hover step under the graphic bar').toEqual([]);
    // Darker on the light card and lighter on the dark one: the step always reads as stronger.
    expect(rows.filter((row) => row.value <= row.rest)
      .map((row) => `${row.where}: ${row.value.toFixed(2)}:1, the tone ${row.rest.toFixed(2)}:1`),
      'a hover step that reads weaker than its tone').toEqual([]);
    expect(rows.filter((row) => row.apart < HOVER_APART)
      .map((row) => `${row.where}: ${row.apart.toFixed(2)}:1 against its tone`),
      `a hover step closer than ${HOVER_APART}:1 to its tone, which a reader does not see`).toEqual([]);
  });

  /* Rejection: the hover step of each tone set to its fade, which is weaker than the
   * tone in both themes, fails the same rows that pass the real steps. */
  it('rejects a hover step set to the fade', () => {
    const faded = new Map([...TONES].map(([name, { strong, fade }]) => [name, { strong, hover: fade }]));
    expect(hoverRows(faded).filter((row) => row.value < AA_LARGE || row.value <= row.rest).length,
      'every fade passes as a hover step, so this check rejects nothing').toBe(THEMES.length * ACCENTS.length * 2 * TONES.size);
  });

  it('clears 3:1 for the focus ring on both grounds, under every accent', () => {
    expect(RING, 'the focus ring of an active bar was not found in src/styles/chart.css').toBeTruthy();
    for (const theme of THEMES) {
      for (const accent of ACCENTS) {
        for (const ground of Object.keys(GROUNDS) as (keyof typeof GROUNDS)[]) {
          const { tone, behind } = measure(theme, accent, ground, RING!);
          expect(tone, `the ring does not resolve to a colour, ${theme}`).not.toBeNull();
          expect(ratio(tone, behind), `the ring on the ${ground}, ${theme}, ${accent} accent`)
            .toBeGreaterThanOrEqual(AA_LARGE);
        }
      }
    }
  });
});


it('uses the measured full tones for resting and active flow bands', () => {
  expect(CHART_CSS).toMatch(/\.ui-chart__flow\s*\{\s*fill:\s*var\(--ui-chart-tone\)/);
  expect(CHART_CSS).toMatch(/\.ui-chart__flow\.is-active\s*\{\s*fill:\s*var\(--ui-chart-hover\)/);
});
