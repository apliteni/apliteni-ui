// The flow chart's model and geometry: sources on the left, uses on the right,
// and one band per flow whose width is the flow's amount. A band takes the
// colour of its source, and the use nodes are neutral. FlowChart.tsx owns the
// markup, the keyboard and the readout; this module owns the arithmetic.
// why: docs/components/tables-and-figures.md#chart

export type ChartFlow = { source: string; use: string; value: number };
export type ChartFlowOrder = 'value' | 'input';

type FlowTone = 'accent' | 'accent-soft' | 'info' | 'warn' | 'good' | 'bad' | 'neutral';

/** The room the flow chart's parts keep. */
const HEAD = 24;
const FOOT = 4;
const SLOT = 32;
const LABEL_GAP = 8;
const THIN = 12;
/** The least width the band column keeps, so the bands never run backwards. */
const MIN_BAND = 2;
/** The tones the source nodes take in order, the kit's own cycle. The seventh
 *  is neutral, the tone the joined node and the uses take. */
const SOURCE_TONES: FlowTone[] = ['accent', 'accent-soft', 'info', 'warn', 'good', 'bad', 'neutral'];
/** The joined node's model key. Its null character is a name no caller
 *  string can make, so a real node named like `otherLabel` never joins the
 *  combined one. The key never reaches the DOM. */
const OTHER = '\u0000other';
/** The joined node's printable id suffix. The id is `source-other` or
 *  `use-other`; the dash means no `source:Name` id can equal it. */
const OTHER_ID = 'other';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const px = (n: number) => Math.round(n * 10) / 10;

export type FlowNode = {
  side: 'source' | 'use';
  id: string;
  key: string;
  name: string;
  tone: FlowTone;
  value: number;
  flows: FlowEdge[];
};

export type FlowEdge = {
  kind: 'flow';
  id: string;
  name: string;
  tone: FlowTone;
  value: number;
  source: FlowNode;
  use: FlowNode;
};

export type FlowRow = { source: string; use: string; value: number; share: number };

export type FlowModel = {
  total: number;
  sources: FlowNode[];
  uses: FlowNode[];
  bands: FlowEdge[];
  rows: FlowRow[];
};

/** The lists the keyboard steps through, in the order the nodes are drawn. */
export type FlowLists = { source: FlowNode[]; flow: FlowEdge[]; use: FlowNode[] };

/** A place on a list the keys are standing on. */
export type Cursor = { list: 'source' | 'flow' | 'use'; index: number };

/**
 * The nodes and the bands of a flow chart. Sources and uses keep the largest
 * `maxNodes - 1` nodes and join the rest into one `otherLabel` node. `order`
 * names the order the kept nodes are drawn in; the joined node is always last.
 */
export function buildFlowModel(
  flows: readonly ChartFlow[], order: ChartFlowOrder, maxNodes: number, otherLabel: string,
): FlowModel {
  const total = flows.reduce((sum, flow) => sum + flow.value, 0);
  const sideOf = (pick: 'source' | 'use') => {
    const totals = new Map<string, number>();
    for (const flow of flows) {
      const name = flow[pick];
      totals.set(name, (totals.get(name) ?? 0) + flow.value);
    }
    const given = [...totals.keys()];
    const ranked = [...given].sort((a, b) => totals.get(b)! - totals.get(a)!);
    const max = clamp(Math.round(maxNodes), 3, 7);
    const joins = max < ranked.length;
    const kept = new Set(joins ? ranked.slice(0, max - 1) : ranked);
    const keys = (order === 'input' ? given : ranked).filter((n) => kept.has(n));
    return { kept, keys: joins ? [...keys, OTHER] : keys };
  };
  const from = sideOf('source');
  const to = sideOf('use');
  const aggregate = new Map<string, number>();
  const rows: FlowRow[] = flows.map((flow) => {
    const source = from.kept.has(flow.source) ? flow.source : OTHER;
    const use = to.kept.has(flow.use) ? flow.use : OTHER;
    const key = `${source}|${use}`;
    aggregate.set(key, (aggregate.get(key) ?? 0) + flow.value);
    return { source: flow.source, use: flow.use, value: flow.value, share: total > 0 ? flow.value / total : 0 };
  });
  const node = (side: 'source' | 'use', key: string, tone: FlowTone): FlowNode => ({
    side, id: key === OTHER ? `${side}-${OTHER_ID}` : `${side}:${key}`, key,
    name: key === OTHER ? otherLabel : key, tone, value: 0, flows: [],
  });
  const sources = from.keys.map((key, i) => node('source', key, key === OTHER ? 'neutral' : SOURCE_TONES[i]));
  const uses = to.keys.map((key) => node('use', key, 'neutral'));
  const bands: FlowEdge[] = [];
  for (const source of sources) {
    for (const use of uses) {
      const value = aggregate.get(`${source.key}|${use.key}`);
      if (value === undefined) continue;
      const band: FlowEdge = {
        kind: 'flow', id: `flow-${bands.length}`, name: `${source.name} to ${use.name}`,
        tone: source.tone, value, source, use,
      };
      bands.push(band);
      source.flows.push(band);
      use.flows.push(band);
      source.value += value;
      use.value += value;
    }
  }
  return { total, sources, uses, bands, rows };
}

export type FlowMeasure = (text: string, weight: 'regular' | 'semibold') => number;

export type PlacedNode = FlowNode & {
  slotTop: number; slot: number; h: number; y: number;
  x: number; textX: number; labelY: number; amountY: number;
  hitX: number; hitW: number;
  /** The name as drawn, shortened with an ellipsis when the gutter is capped. */
  label: string;
};

export type PlacedBand = FlowEdge & {
  h: number; y0: number; y1: number; path: string; spine: string; thin: boolean;
  anchor: { x: number; y: number; w: number; h: number };
};

export type FlowLayout = {
  width: number; height: number;
  nodes: PlacedNode[]; bands: PlacedBand[];
  x0: number; x1: number; bend: number;
  nodeW: number; gap: number;
};

const stackHeight = (nodes: FlowNode[], scale: number, gap: number) => {
  let h = gap * (nodes.length - 1);
  for (const node of nodes) h += Math.max(node.value * scale, SLOT);
  return h;
};

const fitScale = (model: FlowModel, room: number, gap: number) => {
  if (model.total <= 0) return 0;
  let low = 0;
  let high = room / model.total;
  for (let i = 0; i < 40; i += 1) {
    const mid = (low + high) / 2;
    if (Math.max(stackHeight(model.sources, mid, gap), stackHeight(model.uses, mid, gap)) <= room) low = mid;
    else high = mid;
  }
  return low;
};

/** A label shortened to fit `max` px, with an ellipsis. The readout and the
 *  text alternative keep the full name. */
const fitLabel = (text: string, max: number, measure: FlowMeasure) => {
  if (measure(text, 'regular') <= max) return text;
  if (max <= 0) return '';
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(text.slice(0, mid) + '…', 'regular') <= max) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? text.slice(0, lo) + '…' : '…';
};

/**
 * The boxes the flow chart draws in. `nodeWidth` and `nodeGap` are clamped so
 * that no node label meets its neighbour and the bands keep some width.
 */
export function flowLayout(
  model: FlowModel, plotWidth: number, plotHeight: number,
  nodeWidth: number, nodeGap: number,
  measure: FlowMeasure, format: (n: number) => string,
): FlowLayout {
  const room = plotHeight - HEAD - FOOT;
  const count = Math.max(model.sources.length, model.uses.length);
  const maxGap = count > 1 ? Math.max(0, Math.floor((room - count * SLOT) / (count - 1))) : 0;
  const gap = clamp(nodeGap, 0, maxGap);
  const scale = fitScale(model, room, gap);
  const placed = new Map<FlowNode, PlacedNode>();
  for (const nodes of [model.sources, model.uses]) {
    let top = HEAD + (room - stackHeight(nodes, scale, gap)) / 2;
    for (const n of nodes) {
      const slot = Math.max(n.value * scale, SLOT);
      const h = Math.max(n.value * scale, 1);
      placed.set(n, { ...n, slotTop: top, slot, h, y: top + (slot - h) / 2,
        x: 0, textX: 0, labelY: 0, amountY: 0, hitX: 0, hitW: 0 });
      top += slot + gap;
    }
  }
  const gutter = (nodes: FlowNode[]) => {
    let widest = 0;
    for (const n of nodes) widest = Math.max(widest, measure(n.name, 'regular'), measure(format(n.value), 'semibold'));
    return widest + LABEL_GAP;
  };
  const rawLeft = gutter(model.sources);
  const rawRight = gutter(model.uses);
  const nodeW = Math.max(2, Math.min(nodeWidth, Math.max(2, Math.floor((plotWidth - rawLeft - rawRight) / 2))));
  // A long name can make the two gutters wider than the plot. Cap each so the
  // bands keep MIN_BAND px, and shorten the labels that no longer fit.
  const cap = Math.max(0, (plotWidth - 2 * nodeW - MIN_BAND) / 2);
  const left = Math.min(rawLeft, cap);
  const right = Math.min(rawRight, cap);
  const x0 = left + nodeW;
  const x1 = plotWidth - right - nodeW;
  const bend = (x0 + x1) / 2;
  const nodes: PlacedNode[] = [...model.sources, ...model.uses].map((n) => {
    const p = placed.get(n)!;
    const isSource = n.side === 'source';
    return { ...p,
      label: fitLabel(n.name, (isSource ? left : right) - LABEL_GAP, measure),
      x: isSource ? left : x1,
      textX: isSource ? 0 : x1 + nodeW + LABEL_GAP,
      labelY: p.slotTop + p.slot / 2 - 4,
      amountY: p.slotTop + p.slot / 2 + 12,
      hitX: isSource ? 0 : x1,
      hitW: isSource ? left + nodeW : plotWidth - x1 };
  });
  const startY = new Map<FlowEdge, number>();
  const endY = new Map<FlowEdge, number>();
  for (const source of model.sources) {
    let y = placed.get(source)!.y;
    for (const band of source.flows) { startY.set(band, y); y += band.value * scale; }
  }
  for (const use of model.uses) {
    let y = placed.get(use)!.y;
    for (const band of use.flows) { endY.set(band, y); y += band.value * scale; }
  }
  const bands: PlacedBand[] = model.bands.map((band) => {
    const h = band.value * scale;
    const a = startY.get(band)!;
    const b = endY.get(band)!;
    const path = `M${px(x0)} ${px(a)}C${px(bend)} ${px(a)} ${px(bend)} ${px(b)} ${px(x1)} ${px(b)}`
      + `L${px(x1)} ${px(b + h)}C${px(bend)} ${px(b + h)} ${px(bend)} ${px(a + h)} ${px(x0)} ${px(a + h)}Z`;
    const spine = `M${px(x0)} ${px(a + h / 2)}C${px(bend)} ${px(a + h / 2)} ${px(bend)} ${px(b + h / 2)} ${px(x1)} ${px(b + h / 2)}`;
    return { ...band, h, y0: a, y1: b, path, spine, thin: h < THIN,
      anchor: { x: bend, y: (a + b) / 2, w: 1, h: Math.max(h, 1) } };
  });
  return { width: plotWidth, height: plotHeight, nodes, bands, x0, x1, bend, nodeW, gap };
}

export const isNode = (mark: FlowNode | FlowEdge): mark is FlowNode => 'side' in mark;

/** The list a mark belongs to. */
export const listOf = (mark: FlowNode | FlowEdge): 'source' | 'flow' | 'use' =>
  isNode(mark) ? mark.side : 'flow';

/** The readout's words for a mark: its share of the whole it names. */
export function readout(mark: FlowNode | FlowEdge, model: FlowModel, format: (n: number) => string) {
  const share = model.total > 0 ? `${(mark.value / model.total * 100).toFixed(1)}%` : '0.0%';
  const basis = isNode(mark) ? (mark.side === 'source' ? 'money in' : 'money out') : format(model.total);
  return { share, basis };
}

/** The status line a key step announces. */
export function flowAnnounce(mark: FlowNode | FlowEdge, model: FlowModel, format: (n: number) => string) {
  const { share, basis } = readout(mark, model, format);
  return `${mark.name}, ${format(mark.value)}, ${share} of ${basis}`;
}

/** The next mark an arrow key steps to, from the cursor's list and place. */
export function nextMark(
  cursor: Cursor, key: string, lists: FlowLists,
): FlowNode | FlowEdge | null {
  const list = lists[cursor.list];
  const mark = list[cursor.index];
  if (!mark) return null;
  if (key === 'ArrowDown') return list[Math.min(cursor.index + 1, list.length - 1)] ?? null;
  if (key === 'ArrowUp') return list[Math.max(cursor.index - 1, 0)] ?? null;
  if (key === 'Home') return list[0] ?? null;
  if (key === 'End') return list[list.length - 1] ?? null;
  if (key === 'ArrowRight') return isNode(mark) ? mark.side === 'source' ? mark.flows[0] ?? mark : mark : mark.use;
  if (key === 'ArrowLeft') return isNode(mark) ? mark.side === 'use' ? mark.flows[0] ?? mark : mark : mark.source;
  return null;
}
