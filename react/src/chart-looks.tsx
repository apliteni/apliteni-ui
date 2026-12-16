// The four chart variants that draw a whole instead of a measure against zero:
// a line, an area, a stack and a ring, and the months chart's rows look, which
// draws its signed bars across. Chart.tsx owns the keyboard, the readout,
// the live region and the table; this file owns each look's geometry and the
// SVG it draws.
// why: docs/components/tables-and-figures.md#chart
import type { CSSProperties, ReactNode } from 'react';
import type { ChartTone, Mark, MarkRow } from './Chart';

export type ChartLineLook = 'thin' | 'points' | 'labels' | 'inline';
export type ChartAreaLook = 'flat' | 'stacked' | 'share' | 'curves';
export type ChartStackedLook = 'columns' | 'share' | 'rows';
export type ChartDonutLook = 'thin' | 'table' | 'labels';
export type ChartMonthsLook = 'columns' | 'rows';

export type ChartSlice = { id: string; name: string; value: number; tone?: ChartTone };

export const LOOK_DEFAULT = {
  line: 'thin', area: 'stacked', stacked: 'columns', donut: 'table',
} as const satisfies Record<string, string>;

/** The tones a series or a slice takes in order when the caller names none. */
export const TONE_CYCLE: ChartTone[] = ['accent', 'accent-soft', 'info', 'warn', 'good', 'bad', 'neutral'];

/** One series or one slice, with where it starts and ends in scale units. A
 *  slice's two ends are shares of the whole ring. */
export type Layer = {
  id: string; name: string; tone: ChartTone;
  /** The caller's values. A missing one is NaN. */
  values: number[];
  from: number[]; to: number[];
};

export type Look = {
  variant: 'line' | 'area' | 'stacked' | 'donut' | 'months';
  look: string;
  /** `named` is the months rows look: each row's full name over its signed bar. */
  layout: 'columns' | 'rows' | 'ring' | 'named';
  /** Each layer sits on the one before it, and a column reads as its total. */
  stacked: boolean;
  /** Each column is drawn as shares of its total. */
  share: boolean;
  layers: Layer[];
  totals: number[];
  /** The donut's centre caption. */
  totalLabel: string;
  /** Each column's comparison with the one before it, where the readout has one. */
  details?: string[];
};

export type LookGeometry = {
  look: Look;
  /** Prefixes the ids this drawing defines, so two charts on a page never share one. */
  uid: string;
  labels: { label: string; short: string; estimated: boolean; projected: boolean }[];
  plotWidth: number; plotHeight: number; colWidth: number;
  pad: number; target: number; floor: number;
  y: (value: number) => number;
  centre: (column: number) => number;
  scale: { min: number; max: number; ticks: number[] };
  format: (value: number) => string;
  formatAxis: (value: number) => string;
  /** A word's drawn width in the chart's text, which the named rows wrap by. */
  textWidth: (text: string) => number;
};

export const pct = (share: number) => `${Math.round(share * 100)}%`;
const px = (n: number) => Math.round(n * 10) / 10;
const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');
const tone = (t: ChartTone) => `ui-chart__tone--${t}`;
export const seamOf = (...cols: ({ estimated: boolean; projected: boolean } | undefined)[]) =>
  cx(cols.some((c) => c?.estimated) && 'is-estimated', cols.some((c) => c?.projected) && 'is-projected');

/** A point marker of radius `r`: a ring of its tone around the ground, on a
 *  casing of the ground as wide as the old filled point, so the ring touches
 *  only the ground and not the line or the fills under it. why: #863 */
export const point = (key: string, t: ChartTone, x: number, y: number, r: number, active = false) => (
  <g key={key}>
    <circle className="ui-chart__dot-casing" cx={px(x)} cy={px(y)} r={px(r)} />
    <circle className={cx('ui-chart__dot', tone(t), active && 'is-active')} cx={px(x)} cy={px(y)} r={px(r - 1)} />
  </g>
);
const MISSING = '—';

/* The rows look. A row is as tall as the pointer's floor, so a phone gets 44px
   to tap and a desktop the picture's density. The bar inside it keeps 12px. */
const ROW_BAR = 12;
const ROW_LEFT = 36;
const ROW_RIGHT = 64;
const ROW_FOOT = 24;
/* The named rows (#906): a 16px line for each line of the name, the bar 8px
   under the last one, and 4px under the bar, so a one-line row is 44px. The
   scale keeps 8px at its right end for the caption there. */
const NAMED = { line: 16, baseline: 14, bar: 16, below: 8, after: 4, right: 8 };
/* The ring looks: the box, the ring's width, and for the labels look the widest
   box and the room a label needs beside the ring. */
const RING = {
  thin: { size: 216, thick: 12 },
  table: { size: 200, thick: 44 },
  labels: { size: 264, thick: 24, width: 470, radius: 104, room: 90 },
};
/** A line's end label: the baseline 10px over its point, the 12px type's 10px
    ascent, the baseline under the point when there is no room over it, and a 4px
    gap between the label and the line. */
const END_LABEL = { rise: 10, ascent: 10, drop: 20, gap: 4 };
/** The bar width of the columns looks: slim for an amount, wide for a share. */
const STACK_BAR = { columns: 12, share: 20 };
/** Look A's bar corner: --radius-xs (6px), or a quarter of the bar, whichever is
 *  smaller. `barPath` in Chart.tsx draws the months and bridge bars with the
 *  same number; the stacked segments share it so one look has one corner. */
const BAR_CORNER = 6;
const barCorner = (w: number) => Math.min(BAR_CORNER, w / 4);

/** An annulus slice from angle `a0` to `a1`, clockwise from twelve o'clock. */
function arc(x: number, y: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => `${px(x + r * Math.cos(a))} ${px(y + r * Math.sin(a))}`;
  // An arc whose ends meet draws nothing, so a whole ring is two halves.
  if (a1 - a0 >= Math.PI * 2 - 1e-9) {
    const h = a0 + Math.PI;
    const circle = (r: number, sweep: number) =>
      `M${p(r, a0)} A${px(r)} ${px(r)} 0 0 ${sweep} ${p(r, h)} A${px(r)} ${px(r)} 0 0 ${sweep} ${p(r, a0)} Z`;
    return r0 > 0 ? `${circle(r1, 1)} ${circle(r0, 0)}` : circle(r1, 1);
  }
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)} A${px(r1)} ${px(r1)} 0 ${large} 1 ${p(r1, a1)}`
    + ` L${p(r0, a1)} A${px(r0)} ${px(r0)} 0 ${large} 0 ${p(r0, a0)} Z`;
}
const angle = (share: number) => -Math.PI / 2 + share * Math.PI * 2;

/** A segment whose top is round and whose foot is square, for a stack's top. */
function topRounded(x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, h, w / 2);
  return `M${px(x)} ${px(y + h)}V${px(y + k)}A${px(k)} ${px(k)} 0 0 1 ${px(x + k)} ${px(y)}`
    + `H${px(x + w - k)}A${px(k)} ${px(k)} 0 0 1 ${px(x + w)} ${px(y + k)}V${px(y + h)}Z`;
}
/** The same for a horizontal stack, round on the right. */
function rightRounded(x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w, h / 2);
  return `M${px(x)} ${px(y)}H${px(x + w - k)}A${px(k)} ${px(k)} 0 0 1 ${px(x + w)} ${px(y + k)}`
    + `V${px(y + h - k)}A${px(k)} ${px(k)} 0 0 1 ${px(x + w - k)} ${px(y + h)}H${px(x)}Z`;
}
const square = (x: number, y: number, w: number, h: number) =>
  `M${px(x)} ${px(y)}h${px(w)}v${px(h)}h${px(-w)}Z`;

/** The area looks that draw each series from zero, over the one before it. */
export const overlaps = (look: string) => look === 'flat' || look === 'curves';

/** A series' key shape: a line for a line, a square for a fill. */
export const keyShape = (look: Look): 'line' | 'fill' =>
  (look.variant === 'line' || (look.variant === 'area' && overlaps(look.look)) ? 'line' : 'fill');

/** The tangent at each point of a monotone cubic, as d3's curveMonotoneX. A
 *  tangent is 0 where the values turn and at most twice the slope beside it, so
 *  each segment's control points stay between its two values and the curve never
 *  passes either of them. */
function monotone(xs: number[], ys: number[]) {
  const s = xs.slice(1).map((x, k) => (ys[k + 1] - ys[k]) / (x - xs[k]));
  if (s.length < 2) return ys.map(() => s[0] ?? 0);
  const t = ys.map((_, i) => {
    if (i === 0 || i === ys.length - 1) return 0;
    const [s0, s1] = [s[i - 1], s[i]];
    const [h0, h1] = [xs[i] - xs[i - 1], xs[i + 1] - xs[i]];
    const p = (s0 * h1 + s1 * h0) / (h0 + h1);
    return (Math.sign(s0) + Math.sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), Math.abs(p) / 2);
  });
  t[0] = (3 * s[0] - t[1]) / 2;
  t[t.length - 1] = (3 * s[s.length - 1] - t[t.length - 2]) / 2;
  return t;
}

/** What one column's readout lists, top of the stack first. */
function columnRows(g: LookGeometry, i: number): MarkRow[] {
  const { look, format } = g;
  const shape = keyShape(look);
  const rows = look.layers.map((layer) => ({
    name: layer.name, tone: layer.tone, shape,
    text: look.share ? pct(layer.to[i] - layer.from[i])
      : Number.isFinite(layer.values[i]) ? format(layer.values[i]) : MISSING,
  }));
  return look.stacked ? rows.reverse() : rows;
}

/** A name broken at its spaces into lines no wider than `width`. A word wider
 *  than the line is broken between its letters, so no name is cut. */
function wrapName(text: string, width: number, measure: (text: string) => number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= width) { line = next; continue; }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (line && measure(line + char) > width) { lines.push(line); line = ''; }
      line += char;
    }
  }
  if (line || !lines.length) lines.push(line);
  return lines;
}

/** Each named row's lines, its top and its height, and the bar's top in it. */
function namedRows(g: LookGeometry) {
  let at = 0;
  return g.labels.map((label) => {
    const lines = wrapName(label.label, g.plotWidth, g.textWidth);
    const bar = (lines.length - 1) * NAMED.line + NAMED.baseline + NAMED.below + 2;
    const h = Math.max(bar + NAMED.bar + NAMED.after, g.floor);
    const row = { lines, top: at, h, bar: at + bar };
    at += h;
    return row;
  });
}

function namedOf(g: LookGeometry) {
  const rows = namedRows(g);
  const bottom = rows.length ? rows[rows.length - 1].top + rows[rows.length - 1].h : 0;
  const span = g.scale.max - g.scale.min || 1;
  const x = (v: number) => (g.plotWidth - NAMED.right) * ((v - g.scale.min) / span);
  return { rows, bottom, x, w: g.plotWidth, h: bottom + ROW_FOOT };
}

/** The size of the box a look draws in, when it is not the plot's own. */
export function lookBox(g: LookGeometry) {
  const { look, plotWidth, floor, target } = g;
  if (look.layout === 'named') {
    const named = namedOf(g);
    return { w: named.w, h: named.h, row: 0 };
  }
  if (look.layout === 'rows') {
    const row = Math.max(target, floor);
    return { w: plotWidth, h: row * g.labels.length + ROW_FOOT, row };
  }
  if (look.layout === 'ring') {
    const ring = RING[look.look as ChartDonutLook];
    if (!('width' in ring)) return { w: ring.size, h: ring.size, row: 0 };
    // A narrow plot shrinks the labels ring, and the box keeps only its label room above and below.
    const w = Math.min(plotWidth, ring.width);
    return { w, h: ring.size - 2 * (ring.radius - labelsRadius(w)), row: 0 };
  }
  return null;
}

const labelsRadius = (w: number) =>
  Math.max(RING.labels.thick * 2, Math.min(RING.labels.radius, w / 2 - RING.labels.room));

function ringOf(g: LookGeometry) {
  const look = g.look.look as ChartDonutLook;
  const box = lookBox(g)!;
  const spec = RING[look];
  const r = 'radius' in spec ? labelsRadius(box.w) : spec.size / 2 - g.pad;
  return { x: box.w / 2, y: box.h / 2, r, thick: spec.thick };
}

function rowsOf(g: LookGeometry) {
  const box = lookBox(g)!;
  const span = g.scale.max - g.scale.min || 1;
  const x = (v: number) => ROW_LEFT + (box.w - ROW_LEFT - ROW_RIGHT) * ((v - g.scale.min) / span);
  return { ...box, x, top: (i: number) => i * box.row + (box.row - ROW_BAR) / 2 };
}

/** One mark per column, row or slice: what a pointer lands on, what the keyboard
 *  steps to, and what the readout says. */
export function lookMarks(g: LookGeometry): Mark[] {
  const { look, format, colWidth, plotHeight, pad, floor } = g;
  const base = { lane: 0, lanes: 1, band: 'full' as const, foot: null, detail: '' };

  if (look.layout === 'ring') {
    const ring = ringOf(g);
    const total = look.totals[0];
    return look.layers.map((slice, i) => {
      const mid = angle((slice.from[0] + slice.to[0]) / 2);
      // The ring is the target, grown inward to the floor, so a thin ring still
      // answers a pointer that lands just inside it.
      const reach = Math.max(ring.thick, floor);
      return {
        ...base, id: slice.id, column: i, name: slice.name, tone: slice.tone, kind: 'slice',
        value: slice.values[0],
        detail: total > 0 ? `${pct(slice.to[0] - slice.from[0])} of ${format(total)}` : '',
        x: ring.x + ring.r * Math.cos(mid) - 2, y: ring.y + ring.r * Math.sin(mid), w: 4, h: 0,
        hitPath: slice.to[0] > slice.from[0]
          ? arc(ring.x, ring.y, Math.max(0, ring.r - reach), ring.r, angle(slice.from[0]), angle(slice.to[0]))
          : undefined,
        estimated: false,
      };
    });
  }

  const name = look.layers[0]?.name ?? '';
  if (look.layout === 'named') {
    const named = namedOf(g);
    const layer = look.layers[0];
    // A period with no value has no bar and no mark, as a months column has none.
    return named.rows.flatMap((row, i) => {
      if (!layer || !Number.isFinite(layer.to[i])) return [];
      const end = named.x(layer.to[i]);
      return [{
        ...base, id: `${layer.id}-${i}`, column: i, name, tone: layer.tone, kind: 'column' as const,
        value: layer.values[i], detail: look.details?.[i] ?? '',
        x: end - 2, y: row.bar, w: 4, h: NAMED.bar,
        hit: { x: 0, y: row.top, w: named.w, h: row.h },
        estimated: g.labels[i].estimated,
      }];
    });
  }
  if (look.layout === 'rows') {
    const rows = rowsOf(g);
    return g.labels.map((label, i) => {
      const end = rows.x(look.totals[i]);
      return {
        ...base, id: `row-${i}`, column: i, name, tone: look.layers[0]?.tone ?? 'neutral', kind: 'column',
        value: look.totals[i], rows: columnRows(g, i), total: format(look.totals[i]),
        x: end - 2, y: rows.top(i), w: 4, h: ROW_BAR,
        hit: { x: 0, y: i * rows.row, w: rows.w, h: rows.row },
        estimated: label.estimated,
      };
    });
  }

  const lift = (look.variant === 'line' && look.look === 'points') || look.look === 'curves' ? 6
    : look.variant === 'stacked' ? 2 : 4;
  return g.labels.map((label, i) => {
    const tops = look.layers.map((l) => l.to[i]).filter(Number.isFinite);
    const top = tops.length ? Math.max(...tops) : g.scale.min;
    const first = look.layers.map((l) => l.values[i]).find(Number.isFinite) ?? Number.NaN;
    return {
      ...base, id: `column-${i}`, column: i, name, tone: look.layers[0]?.tone ?? 'neutral', kind: 'column',
      value: look.stacked ? look.totals[i] : first,
      rows: look.look === 'inline' && look.layers.length === 1 ? undefined : columnRows(g, i),
      total: look.stacked ? format(look.totals[i]) : undefined,
      x: g.centre(i) - 2, w: 4, ...look.look === 'inline' ? { y: 0, h: plotHeight } : { y: g.y(top) - lift, h: 0 },
      hit: { x: i * colWidth, y: pad, w: colWidth, h: Math.max(plotHeight - pad * 2, g.target) },
      estimated: label.estimated,
    } satisfies Mark;
  }).filter((m) => m.rows || Number.isFinite(m.value));
}

/** The look's drawing, between the grid and the hit areas. `open` is the column
 *  under the pointer or the keyboard, and `pick` the selected one. */
export function lookDrawing(g: LookGeometry, open: number | null, pick: number | null): ReactNode {
  const { look } = g;
  if (look.layout === 'ring') return ringDrawing(g, open);
  if (look.layout === 'rows') return rowsDrawing(g, pick, open);
  if (look.layout === 'named') return namedDrawing(g, open, pick);
  return look.variant === 'stacked' ? columnsDrawing(g, open) : linesDrawing(g, open, look.look === 'inline' ? g.plotHeight : g.y(g.scale.min));
}

function linesDrawing(g: LookGeometry, open: number | null, floorY: number) {
  const { look, labels, y, centre, pad, plotHeight, format } = g;
  const n = labels.length;
  const area = look.variant === 'area';
  const finite = (layer: Layer, i: number) => Number.isFinite(look.stacked ? layer.to[i] : layer.values[i]);
  const at = (layer: Layer, i: number) => (look.stacked ? layer.to[i] : layer.values[i]);
  const curves = area && look.look === 'curves';
  /* A line fills the plot under it with its tone, which fades from 20% at the
     line's highest value to nothing at the plot's floor. why: #863 */
  const lineFill = look.variant === 'line';
  /* An area ramps from its fade at the layer's lowest top to its tone at the
     highest, in the plot's own units, so the strong colour sits where the values
     are high. A layer with one top value has no range and stays flat. A share
     look reaches the whole at every column, so it has no range either. A curves
     area is a wash instead: clear at zero, its tone at the layer's highest top. */
  const ramps = (area && !look.share) || lineFill ? look.layers.map((layer) => {
    const tops = layer.values.map((_, i) => at(layer, i)).filter(Number.isFinite);
    const bottom = lineFill ? floorY : y(curves ? 0 : Math.min(...tops));
    const hi = Math.max(...tops);
    return tops.length && bottom - y(hi) >= 1 ? { id: `${g.uid}-ramp-${layer.id}`, layer, bottom, hi } : null;
  }) : [];
  /* The curves look's runs of values with none missing, and the tangent at each
     value of a run. */
  const runs = (layer: Layer) => [...Array(n).keys()].reduce<number[][]>((out, i) => {
    if (!finite(layer, i)) return out;
    if (finite(layer, i - 1)) out[out.length - 1].push(i); else out.push([i]);
    return out;
  }, []);
  const tangents = curves ? look.layers.map((layer) => {
    const t = new Array<number>(n).fill(0);
    for (const run of runs(layer)) {
      monotone(run.map(centre), run.map((i) => y(at(layer, i)))).forEach((v, k) => { t[run[k]] = v; });
    }
    return t;
  }) : [];
  /** The cubic from value `i` to value `i + 1`, without its start. */
  const bend = (k: number, i: number) => {
    const layer = look.layers[k];
    const h = (centre(i + 1) - centre(i)) / 3;
    return `C${px(centre(i) + h)} ${px(y(at(layer, i)) + h * tangents[k][i])}`
      + ` ${px(centre(i + 1) - h)} ${px(y(at(layer, i + 1)) - h * tangents[k][i + 1])}`
      + ` ${px(centre(i + 1))} ${px(y(at(layer, i + 1)))}`;
  };
  const fills = lineFill ? look.layers.map((layer, k) => {
    const ramp = ramps[k];
    const d = ramp && runs(layer).filter((run) => run.length > 1).map((run) => {
      const [a, b] = [run[0], run[run.length - 1]];
      return `M${px(centre(a))} ${px(floorY)}${run.map((i) => `L${px(centre(i))} ${px(y(at(layer, i)))}`).join('')}`
        + `L${px(centre(b))} ${px(floorY)}Z`;
    }).join('');
    return d ? (
      <path key={`fill-${layer.id}`} className={cx('ui-chart__line-fill', tone(layer.tone))}
        style={{ '--ui-chart-paint': `url(#${ramp.id})` } as CSSProperties} d={d} />
    ) : null;
  }) : area && look.layers.map((layer, k) => {
    const up = layer.to.map((v, i) => `${i ? 'L' : 'M'}${px(centre(i))} ${px(y(Number.isFinite(v) ? v : layer.from[i]))}`);
    const down = layer.from.map((v, i) => `L${px(centre(i))} ${px(y(v))}`).reverse();
    const ramp = ramps[k];
    if (curves) {
      const d = runs(layer).filter((run) => run.length > 1).map((run) => {
        const [a, b] = [run[0], run[run.length - 1]];
        return `M${px(centre(a))} ${px(y(layer.from[a]))}L${px(centre(a))} ${px(y(at(layer, a)))}`
          + `${run.slice(0, -1).map((i) => bend(k, i)).join('')}L${px(centre(b))} ${px(y(layer.from[b]))}Z`;
      }).join('');
      return d && (
        <path key={`fill-${layer.id}`} className={cx('ui-chart__area', tone(layer.tone))}
          style={ramp ? { '--ui-chart-paint': `url(#${ramp.id})` } as CSSProperties : undefined} d={d} />
      );
    }
    return (
      <path key={`fill-${layer.id}`}
        className={cx(look.share ? 'ui-chart__segment' : 'ui-chart__area', tone(layer.tone))}
        style={ramp ? { '--ui-chart-paint': `url(#${ramp.id})` } as CSSProperties : undefined}
        d={`${up.join('')}${down.join('')}Z`} />
    );
  });
  const edges = curves ? look.layers.flatMap((layer, k) => layer.to.slice(1).map((_, i) => (
    finite(layer, i) && finite(layer, i + 1) ? (
      <path key={`edge-${layer.id}-${i}`}
        className={cx('ui-chart__line', tone(layer.tone), seamOf(labels[i], labels[i + 1]))}
        d={`M${px(centre(i))} ${px(y(at(layer, i)))}${bend(k, i)}`} />
    ) : null)))
    /* Over a fill, every casing before any stroke, as a line over bars has: the
       fills of two lines meet where the lines cross, and the casing gives each
       line the 3:1 of the ground and not of the fills under it. why: #863 */
    : !look.share && (['casing', 'stroke'] as const).filter((part) => part === 'stroke' || lineFill)
      .flatMap((part) => look.layers.flatMap((layer) => layer.to.slice(1).map((_, k) => (
    finite(layer, k) && finite(layer, k + 1) ? (
      <line key={`${part}-${layer.id}-${k}`}
        className={part === 'casing' ? 'ui-chart__line-casing' : cx('ui-chart__line', tone(layer.tone), seamOf(labels[k], labels[k + 1]))}
        x1={px(centre(k))} y1={px(y(at(layer, k)))} x2={px(centre(k + 1))} y2={px(y(at(layer, k + 1)))} />
    ) : null))));
  const points = (look.variant === 'line' && look.look === 'points') || curves;
  const dots = look.layers.flatMap((layer) => layer.to.map((_, i) => {
    if (!finite(layer, i)) return null;
    const lonely = !finite(layer, i - 1) && !finite(layer, i + 1);
    const shown = i === open || points || (lonely && !look.share);
    if (!shown || (look.share && i !== open)) return null;
    // The share look's dot marks only the top of the whole.
    if (look.share && layer !== look.layers[look.layers.length - 1]) return null;
    return point(`dot-${layer.id}-${i}`, layer.tone, centre(i), y(at(layer, i)), points && i === open ? 5.5 : 4, i === open);
  }));
  const ends = look.variant === 'line' && look.look === 'labels' && look.layers.map((layer) => {
    const last = [...Array(n).keys()].reverse().find((i) => finite(layer, i));
    if (last === undefined) return null;
    const at = y(layer.values[last]);
    const { rise, ascent, drop, gap } = END_LABEL;
    let x = centre(last) + 4;
    let base = at - rise;
    if (base - ascent < 0) {
      // No room above the point: keep the label inside the plot and off the line
      // that comes in from the previous point.
      const prev = finite(layer, last - 1) ? last - 1 : last;
      const fall = Math.max(0, y(layer.values[prev]) - at);
      if (fall >= ascent + gap) {
        // A steep line: beside the point, left of where the line is a full label lower.
        base = at + ascent;
        x = centre(last) - Math.max(8, (ascent + gap) * (centre(last) - centre(prev)) / fall);
      } else {
        // A flat line: under the lowest point of the incoming segment.
        base = at + Math.max(drop, fall + gap + ascent);
      }
    }
    return (
      <g key={`end-${layer.id}`}>
        {point('dot', layer.tone, centre(last), at, 4)}
        <text className="ui-chart__text ui-chart__text--strong" textAnchor="end"
          x={px(x)} y={px(base)}>{format(layer.values[last])}</text>
      </g>
    );
  });
  return (
    <>
      {ramps.some(Boolean) && (
        <defs>
          {ramps.map((ramp) => ramp && (
            <linearGradient key={ramp.id} id={ramp.id} className={tone(ramp.layer.tone)}
              gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={px(ramp.bottom)} y2={px(y(ramp.hi))}>
              <stop className={lineFill ? 'ui-chart__fill-floor' : curves ? 'ui-chart__wash-floor' : 'ui-chart__fade-base'} offset="0" />
              <stop className={lineFill ? 'ui-chart__fill-top' : curves ? 'ui-chart__wash-top' : 'ui-chart__fade-end'} offset="1" />
            </linearGradient>
          ))}
        </defs>
      )}
      {fills}
      {open !== null && (
        <line className="ui-chart__cross"
          x1={px(centre(open))} x2={px(centre(open))} y1={pad} y2={px(plotHeight - pad)} />
      )}
      {edges}
      {ends}
      {dots}
    </>
  );
}

function columnsDrawing(g: LookGeometry, open: number | null) {
  const { look, labels, y, centre, colWidth } = g;
  const w = Math.min(STACK_BAR[look.look as 'columns' | 'share'], Math.max(4, colWidth - 6));
  return labels.flatMap((label, i) => {
    const filled = look.layers.filter((l) => l.to[i] > l.from[i]);
    return filled.map((layer) => {
      const y0 = y(layer.from[i]);
      const y1 = y(layer.to[i]);
      const x = centre(i) - w / 2;
      const d = layer === filled[filled.length - 1] ? topRounded(x, y1, w, y0 - y1, barCorner(w)) : square(x, y1, w, y0 - y1);
      return (
        <path key={`seg-${layer.id}-${i}`}
          className={cx('ui-chart__segment', tone(layer.tone), label.estimated && 'is-estimated', i === open && 'is-active')} d={d} />
      );
    });
  });
}

function rowsDrawing(g: LookGeometry, pick: number | null, open: number | null) {
  const { look, labels, format, formatAxis, scale } = g;
  const rows = rowsOf(g);
  const bottom = rows.row * labels.length;
  return (
    <>
      {pick !== null && pick >= 0 && pick < labels.length && (
        <rect className="ui-chart__band" x="0" width={px(rows.w)} y={px(pick * rows.row)} height={px(rows.row)} />
      )}
      {scale.ticks.map((tick) => (
        <g key={`tick-${tick}`}>
          <line className={tick === 0 ? 'ui-chart__zero' : 'ui-chart__grid'}
            x1={px(rows.x(tick))} x2={px(rows.x(tick))} y1="0" y2={px(bottom)} />
          <text className="ui-chart__caption" textAnchor="middle" aria-hidden="true"
            x={px(rows.x(tick))} y={px(bottom + 16)}>{formatAxis(tick)}</text>
        </g>
      ))}
      {labels.map((label, i) => {
        const top = rows.top(i);
        const filled = look.layers.filter((l) => l.to[i] > l.from[i]);
        return (
          <g key={`row-${i}`}>
            <text className="ui-chart__caption" textAnchor="end" aria-hidden="true"
              x={ROW_LEFT - 8} y={px(top + ROW_BAR - 2)}>{label.short}</text>
            {filled.map((layer) => {
              const x0 = rows.x(layer.from[i]);
              const x1 = rows.x(layer.to[i]);
              const d = layer === filled[filled.length - 1]
                ? rightRounded(x0, top, x1 - x0, ROW_BAR, barCorner(ROW_BAR)) : square(x0, top, x1 - x0, ROW_BAR);
              return (
                <path key={`seg-${layer.id}`} d={d}
                  className={cx('ui-chart__segment', tone(layer.tone), label.estimated && 'is-estimated', i === open && 'is-active')} />
              );
            })}
            <text className="ui-chart__text" aria-hidden="true"
              x={px(rows.x(look.totals[i]) + 6)} y={px(top + ROW_BAR - 2)}>{format(look.totals[i])}</text>
          </g>
        );
      })}
    </>
  );
}

/** A bar across from `from`, its square foot, to `to`, its rounded end. */
function acrossBar(from: number, to: number, y: number, h: number, r: number) {
  if (to >= from) return rightRounded(from, y, to - from, h, r);
  const w = from - to;
  const k = Math.min(r, w, h / 2);
  return `M${px(from)} ${px(y)}H${px(to + k)}A${px(k)} ${px(k)} 0 0 0 ${px(to)} ${px(y + k)}`
    + `V${px(y + h - k)}A${px(k)} ${px(k)} 0 0 0 ${px(to + k)} ${px(y + h)}H${px(from)}Z`;
}

/** How far a bar stops short of the zero rule, as a months column does. */
const ZERO_GAP = 1.5;

/** The ground a scale caption keeps beside its neighbour: --space-2. */
const CAPTION_GAP = 8;

/** The scale ticks whose captions print. Zero prints first, then the two ends,
 *  then the ticks between, each only where its formatted caption keeps the gap
 *  to every caption already printed. A long currency figure leaves a tick out
 *  and never prints over its neighbour; the tick's rule still draws. */
function scaleCaptions(g: LookGeometry, x: (v: number) => number,
  edge: (tick: number) => 'start' | 'end' | 'middle') {
  const { ticks } = g.scale;
  const span = (tick: number) => {
    const w = g.textWidth(g.formatAxis(tick));
    const at = x(tick);
    const anchor = edge(tick);
    const start = anchor === 'start' ? at : anchor === 'end' ? at - w : at - w / 2;
    return { start, end: start + w };
  };
  const order = [...new Set([ticks.find((t) => t === 0), ticks[0], ticks[ticks.length - 1], ...ticks])]
    .filter((t): t is number => t !== undefined);
  const kept: { start: number; end: number }[] = [];
  const printed = new Set<number>();
  for (const tick of order) {
    const s = span(tick);
    if (kept.some((k) => s.start < k.end + CAPTION_GAP && k.start < s.end + CAPTION_GAP)) continue;
    kept.push(s);
    printed.add(tick);
  }
  return ticks.filter((t) => printed.has(t));
}

function namedDrawing(g: LookGeometry, open: number | null, pick: number | null) {
  const { look, scale, formatAxis } = g;
  const named = namedOf(g);
  const layer = look.layers[0];
  const zero = named.x(Math.min(Math.max(0, scale.min), scale.max));
  const edge = (tick: number) => (tick === scale.ticks[0] ? 'start'
    : tick === scale.ticks[scale.ticks.length - 1] ? 'end' : 'middle');
  const captions = scaleCaptions(g, named.x, edge);
  return (
    <>
      {named.rows.map((row, i) => (
        <g key={`row-${i}`}>
          {pick === i && (
            <rect className="ui-chart__band" x="0" width={px(named.w)} y={px(row.top)} height={px(row.h)} />
          )}
          {/* The rules stand beside the bar and leave the name above it clear. */}
          {scale.ticks.map((tick) => (
            <line key={`tick-${tick}`} className={tick === 0 ? 'ui-chart__zero' : 'ui-chart__grid'}
              x1={px(named.x(tick))} x2={px(named.x(tick))}
              y1={px(row.bar - 2)} y2={px(row.bar + NAMED.bar + 2)} />
          ))}
          <text className="ui-chart__caption" aria-hidden="true" x="0" y={px(row.top + NAMED.baseline)}>
            {row.lines.map((line, k) => (
              <tspan key={k} x="0" dy={k ? NAMED.line : 0}>{line}</tspan>
            ))}
          </text>
          {layer && Number.isFinite(layer.to[i]) && layer.to[i] !== 0 && (() => {
            const end = named.x(layer.to[i]);
            const room = Math.abs(end - zero) > ZERO_GAP + 1 ? ZERO_GAP : 0;
            const from = end >= zero ? zero + room : zero - room;
            return (
              <path d={acrossBar(from, end, row.bar, NAMED.bar, barCorner(NAMED.bar))}
                className={cx('ui-chart__bar', tone(layer.tone), g.labels[i].estimated && 'is-estimated',
                  g.labels[i].projected && 'is-projected', open === i && 'is-active')} />
            );
          })()}
        </g>
      ))}
      {captions.map((tick) => (
        <text key={`caption-${tick}`} className="ui-chart__caption" aria-hidden="true" textAnchor={edge(tick)}
          x={px(named.x(tick))} y={px(named.bottom + 16)}>{formatAxis(tick)}</text>
      ))}
    </>
  );
}

function ringDrawing(g: LookGeometry, open: number | null) {
  const { look, format } = g;
  const ring = ringOf(g);
  const total = look.totals[0];
  return (
    <>
      {[...look.layers.entries()].sort(([a], [b]) => +(a === open) - +(b === open)).map(([i, slice]) => slice.to[0] > slice.from[0] && (
        <path key={`slice-${slice.id}`} className={cx('ui-chart__segment', tone(slice.tone), i === open && 'is-active')}
          d={arc(ring.x, ring.y, ring.r - ring.thick, ring.r, angle(slice.from[0]), angle(slice.to[0]))} />
      ))}
      {look.look === 'thin' && (
        <g aria-hidden="true">
          <text className="ui-chart__total" textAnchor="middle" x={px(ring.x)} y={px(ring.y + 2)}>{format(total)}</text>
          <text className="ui-chart__caption" textAnchor="middle" x={px(ring.x)} y={px(ring.y + 22)}>{look.totalLabel}</text>
        </g>
      )}
      {look.look === 'labels' && look.layers.filter((s) => s.to[0] > s.from[0]).map((slice) => {
        const mid = angle((slice.from[0] + slice.to[0]) / 2);
        const x = ring.x + (ring.r + 14) * Math.cos(mid);
        const y = ring.y + (ring.r + 14) * Math.sin(mid);
        const anchor = Math.cos(mid) >= 0 ? 'start' : 'end';
        return (
          <g key={`label-${slice.id}`} aria-hidden="true">
            <text className="ui-chart__text ui-chart__text--strong" textAnchor={anchor} x={px(x)} y={px(y - 2)}>{slice.name}</text>
            <text className="ui-chart__text" textAnchor={anchor} x={px(x)} y={px(y + 13)}>
              {`${format(slice.values[0])}  ${pct(slice.to[0] - slice.from[0])}`}
            </text>
          </g>
        );
      })}
    </>
  );
}

/** The table look's list beside the ring: each slice's value and share, and the
 *  total. The data table under the chart carries the same numbers for a reader
 *  who cannot see it, so the list is hidden from them. */
export function Shares({ look, format, swatch }: {
  look: Look; format: (value: number) => string; swatch: ReactNode;
}) {
  const total = look.totals[0];
  return (
    <ul className="ui-chart__shares" aria-hidden="true">
      {look.layers.map((slice) => (
        <li key={slice.id} className={tone(slice.tone)}>
          {swatch}
          <span>{slice.name}</span>
          <span className="ui-chart__shares-value">{format(slice.values[0])}</span>
          <span className="ui-chart__shares-pct">{total > 0 ? pct(slice.to[0] - slice.from[0]) : MISSING}</span>
        </li>
      ))}
      <li className="ui-chart__shares-total">
        <span />
        <span>{look.totalLabel}</span>
        <span className="ui-chart__shares-value">{format(total)}</span>
        <span className="ui-chart__shares-pct">100%</span>
      </li>
    </ul>
  );
}
