// The flow chart's markup, keyboard and readout: sources on the left, uses on
// the right, and one band per flow. The model and the geometry are chart-flow's;
// the paint is the kit's tokens and src/styles/chart.css. Chart.tsx owns the
// other variants; this file owns the flow's hooks and its two surfaces.
// why: docs/components.md#chart
import {
  useCallback, useContext, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Segmented } from './Segmented';
import { CardTools } from './primitives/Card';
import { placeTip } from './tip';
import { ChartHead, type ChartRange, type ChartTrend } from './chart-head';
import { useTextWidth } from './chart-measure';
import { placeChartTip } from './chart-tip';
import {
  buildFlowModel, flowLayout, flowAnnounce, isNode, listOf, nextMark, readout,
  type ChartFlow, type ChartFlowOrder, type Cursor, type FlowEdge, type FlowLists,
  type FlowModel, type FlowNode,
} from './chart-flow';

export type { ChartFlow, ChartFlowOrder } from './chart-flow';

/** The plot's height when the caller names none. */
const HEIGHT = 400;
/** The width a flow chart draws at before its plot has been measured. */
const FALLBACK_WIDTH = 600;

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type FlowChartProps = {
  title: string;
  format: (value: number) => string;
  height?: number;
  table?: boolean;
  selectable?: boolean;
  selected?: string | null;
  onSelect?: (id: string) => void;
  className?: string;
  flows: readonly ChartFlow[];
  order?: ChartFlowOrder;
  maxNodes?: number;
  otherLabel?: string;
  nodeWidth?: number;
  nodeGap?: number;
  figure?: string;
  trend?: ChartTrend;
  ranges?: readonly ChartRange[];
  range?: string;
  onRangeChange?: (value: string) => void;
};

type FlowCtl = {
  setOpenId: (v: string | null) => void;
  setByKeys: (v: boolean) => void;
  setCursor: (v: Cursor) => void;
  setSaid: (v: string) => void;
  setOwnPick: (v: string | null) => void;
};

type FlowHandlers = {
  env: { model: FlowModel; lists: FlowLists; format: (n: number) => string };
  byId: Map<string, FlowNode | FlowEdge>;
  selectable?: boolean;
  selected?: string | null;
  onSelect?: (id: string) => void;
  pick: string | null;
  open: FlowNode | FlowEdge | undefined;
  openId: string | null;
  cursor: Cursor;
  dismissed: RefObject<string | null>;
  pointerFocus: RefObject<boolean>;
  ignoreMouseUntil: RefObject<number>;
  touchMoved: RefObject<boolean>;
  opening: RefObject<boolean>;
  ctl: FlowCtl;
};

const markAt = (target: EventTarget) =>
  (target as Element).closest?.('[data-mark]')?.getAttribute('data-mark') ?? null;

const markOf = (id: string | null, svgEl: SVGSVGElement | null) =>
  [...(svgEl?.querySelectorAll('[data-anchor]') ?? [])].find((el) => el.getAttribute('data-anchor') === id);

/** The marks that light while a pointer or the keys stand on one mark. */
function litMarks(open: FlowNode | FlowEdge | undefined, picked: FlowNode | FlowEdge | null) {
  const out = new Set<string>();
  for (const mark of [open, picked]) {
    if (!mark) continue;
    out.add(mark.id);
    if (isNode(mark)) for (const band of mark.flows) out.add(band.id);
  }
  return out;
}

function showMark(mark: FlowNode | FlowEdge | null, keys: boolean, h: FlowHandlers) {
  if (!mark) { h.ctl.setOpenId(null); h.ctl.setByKeys(false); return; }
  if (h.dismissed.current === mark.id) return;
  h.dismissed.current = null;
  h.ctl.setOpenId(mark.id);
  h.ctl.setByKeys(keys);
  h.ctl.setCursor({ list: listOf(mark), index: h.env.lists[listOf(mark)].indexOf(mark) });
  h.ctl.setSaid(keys ? flowAnnounce(mark, h.env.model, h.env.format) : '');
}

function pickFlow(mark: FlowNode | FlowEdge | undefined, h: FlowHandlers) {
  if (!h.selectable || !mark || !isNode(mark)) return;
  const next = h.pick === mark.id ? null : mark.id;
  if (h.selected === undefined) h.ctl.setOwnPick(next);
  h.onSelect?.(mark.id);
  h.ctl.setSaid(`${flowAnnounce(mark, h.env.model, h.env.format)}${next ? '. Selected.' : ''}`);
}

function flowKeyDown(event: ReactKeyboardEvent, h: FlowHandlers) {
  if (event.target !== event.currentTarget) return;
  if (event.key === 'Escape') { h.dismissed.current = h.openId; h.ctl.setOpenId(null); h.ctl.setByKeys(false); return; }
  if ((event.key === 'Enter' || event.key === ' ') && h.selectable && h.open) {
    event.preventDefault();
    pickFlow(h.open, h);
    return;
  }
  const next = nextMark(h.cursor, event.key, h.env.lists);
  if (!next) return;
  event.preventDefault();
  showMark(next, true, h);
}

function focusFlow(event: ReactFocusEvent, h: FlowHandlers, cursor: Cursor) {
  if (event.target !== event.currentTarget) return;
  if (h.pointerFocus.current) { h.pointerFocus.current = false; return; }
  showMark(h.env.lists[cursor.list][cursor.index] ?? null, true, h);
}

function blurFlow(event: ReactFocusEvent, h: FlowHandlers) {
  if (event.target !== event.currentTarget) return;
  if (h.pointerFocus.current) return;
  h.ctl.setOpenId(null);
  h.ctl.setSaid('');
}

function hoverFlow(id: string | null, h: FlowHandlers) {
  if (Date.now() < h.ignoreMouseUntil.current) return;
  showMark(id ? h.byId.get(id) ?? null : null, false, h);
}

function leaveFlow(h: FlowHandlers) {
  if (Date.now() < h.ignoreMouseUntil.current) return;
  h.dismissed.current = null;
  h.ctl.setOpenId(null);
  h.ctl.setByKeys(false);
}

function touchEndFlow(target: EventTarget, h: FlowHandlers) {
  h.ignoreMouseUntil.current = Date.now() + 800;
  if (h.touchMoved.current) return;
  const id = markAt(target);
  if (id && id === h.openId) { h.opening.current = false; h.ctl.setOpenId(null); }
  else { h.dismissed.current = null; h.opening.current = Boolean(id); if (id) showMark(h.byId.get(id) ?? null, false, h); }
}

function tapFlow(target: EventTarget, frameEl: RefObject<HTMLDivElement | null>, h: FlowHandlers) {
  frameEl.current?.focus({ preventScroll: true });
  h.pointerFocus.current = false;
  const opened = h.opening.current;
  h.opening.current = false;
  const mark = h.byId.get(markAt(target) ?? '');
  if (!mark) return;
  h.ctl.setCursor({ list: listOf(mark), index: h.env.lists[listOf(mark)].indexOf(mark) });
  if (opened) return;
  pickFlow(mark, h);
}

function useFlowWidth(plotEl: RefObject<HTMLDivElement | null>) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = plotEl.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [plotEl]);
  return width;
}

function useFlowOverflow(regionEl: RefObject<HTMLDivElement | null>, watch: boolean) {
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const el = regionEl.current;
    if (!el) return;
    const read = () => setOverflows(el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth);
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [regionEl, watch]);
  return overflows;
}

function useFlowTip(
  tipEl: RefObject<HTMLSpanElement | null>, frameEl: RefObject<HTMLDivElement | null>,
  svgEl: RefObject<SVGSVGElement | null>, openId: string | null, width: number, plotHeight: number,
) {
  const topLayer = typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';
  useLayoutEffect(() => {
    const tip = tipEl.current;
    if (!tip) return;
    if (!openId) {
      if (topLayer && tip.matches(':popover-open')) tip.hidePopover();
      return;
    }
    if (!frameEl.current || !svgEl.current) return;
    const anchor = markOf(openId, svgEl.current);
    if (!anchor) return;
    if (topLayer && !tip.matches(':popover-open')) tip.showPopover();
    if (topLayer) placeChartTip(anchor, tip);
    else placeTip(frameEl.current, anchor, tip);
  }, [openId, width, plotHeight, topLayer, tipEl, frameEl, svgEl]);
  return topLayer;
}

function useFlowInteraction(props: {
  model: FlowModel; lists: FlowLists; byId: Map<string, FlowNode | FlowEdge>;
  format: (n: number) => string; selectable?: boolean; selected?: string | null; onSelect?: (id: string) => void;
}) {
  const { model, lists, byId, format, selectable, selected, onSelect } = props;
  const [openId, setOpenId] = useState<string | null>(null);
  const [byKeys, setByKeys] = useState(false);
  const [cursor, setCursor] = useState<Cursor>({ list: 'source', index: 0 });
  const [said, setSaid] = useState('');
  const [ownPick, setOwnPick] = useState<string | null>(null);
  const dismissed = useRef<string | null>(null);
  const pointerFocus = useRef(false);
  const ignoreMouseUntil = useRef(0);
  const touchMoved = useRef(false);
  const opening = useRef(false);
  const ctl: FlowCtl = { setOpenId, setByKeys, setCursor, setSaid, setOwnPick };
  const pick = selected === undefined ? ownPick : selected;
  const open = openId ? byId.get(openId) : undefined;
  const lit = useMemo(() => litMarks(open, selectable && pick ? byId.get(pick) ?? null : null), [open, pick, selectable, byId]);
  const h: FlowHandlers = { env: { model, lists, format }, byId, selectable, selected, onSelect, pick, open, openId,
    cursor, dismissed, pointerFocus, ignoreMouseUntil, touchMoved, opening, ctl };
  return { openId, byKeys, cursor, said, open, lit, h };
}

function useFlowChart(props: FlowChartProps) {
  const { title, format, height, table, selectable, selected, onSelect, className,
    flows, order = 'value', maxNodes = 7, otherLabel = 'Other', nodeWidth = 8, nodeGap = 8 } = props;
  const plotHeight = height ?? HEIGHT;
  const showTable = table ?? true;
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const asTable = showTable && view === 'table';
  const uid = useId().replace(/[^\w-]/g, '');
  const frameEl = useRef<HTMLDivElement>(null);
  const plotEl = useRef<HTMLDivElement>(null);
  const svgEl = useRef<SVGSVGElement>(null);
  const tipEl = useRef<HTMLSpanElement>(null);
  const regionEl = useRef<HTMLDivElement>(null);
  const card = useContext(CardTools);
  useLayoutEffect(() => (showTable && card?.claim ? card.claim(uid) : undefined), [showTable, card, uid]);
  const toCard = showTable && card?.owner === uid ? card.slot : null;
  const textWidth = useTextWidth(frameEl);
  const width = useFlowWidth(plotEl);
  const model = useMemo(() => buildFlowModel(flows, order, maxNodes, otherLabel), [flows, order, maxNodes, otherLabel]);
  const measure = useCallback((text: string, weight: 'regular' | 'semibold') => textWidth(text, weight), [textWidth]);
  const layout = useMemo(() => flowLayout(model, width || FALLBACK_WIDTH, plotHeight, nodeWidth, nodeGap, measure, format),
    [model, width, plotHeight, nodeWidth, nodeGap, measure, format]);
  const byId = useMemo(() => {
    const map = new Map<string, FlowNode | FlowEdge>();
    for (const n of [...model.sources, ...model.uses, ...model.bands]) map.set(n.id, n);
    return map;
  }, [model]);
  const lists = useMemo(() => ({ source: model.sources, flow: model.bands, use: model.uses }), [model]);
  const interact = useFlowInteraction({ model, lists, byId, format, selectable, selected, onSelect });
  const overflows = useFlowOverflow(regionEl, asTable);
  const topLayer = useFlowTip(tipEl, frameEl, svgEl, interact.openId, width, plotHeight);
  const frameLabel = `${title}. Arrow keys step through the ${model.sources.length} sources, `
    + `${model.bands.length} flows and ${model.uses.length} uses.`
    + (selectable ? ' Enter selects a source or a use.' : '');
  const flowText = model.rows.map((row) => `${row.source} to ${row.use} ${format(row.value)}`).join('. ');
  const textAlternative = flowText ? `${title}. ${flowText}.` : title;
  const viewSwitch = showTable && (
    <Segmented size="sm" label={`${title}, view`} value={view}
      onChange={(next) => setView(next as 'chart' | 'table')} options={[
        { value: 'chart', label: 'Chart', icon: 'chart', iconOnly: true },
        { value: 'table', label: 'Table', icon: 'table', iconOnly: true },
      ]} />
  );
  return { ...interact, plotHeight, showTable, asTable, viewSwitch, toCard, frameEl, plotEl, svgEl, tipEl, regionEl,
    layout, overflows, topLayer, frameLabel, textAlternative, model, format };
}

export function FlowChart(props: FlowChartProps) {
  const f = useFlowChart(props);
  const detail = f.open ? `${readout(f.open, f.model, f.format).share} of ${readout(f.open, f.model, f.format).basis}` : '';
  return (
    <div className={cx('ui-chart', 'ui-chart--flow', props.selectable && 'ui-chart--flow-pick', props.className)}
      style={{ '--ui-chart-h': `${f.plotHeight}px` } as CSSProperties}>
      <ChartHead title={props.title} figure={props.figure} trend={props.trend} ranges={props.ranges}
        range={props.range} onRangeChange={props.onRangeChange} />
      {f.toCard && createPortal(f.viewSwitch, f.toCard)}
      {f.showTable && !f.toCard && <div className="ui-chart__head">{f.viewSwitch}</div>}
      <div className="ui-chart__views">
        <div ref={f.frameEl} className={cx('ui-chart__frame ui-tip-host ui-focusable', f.asTable && 'is-away', f.byKeys && 'is-keys')}
          tabIndex={0} role="group" aria-label={f.frameLabel} inert={f.asTable}
          onKeyDown={(event) => flowKeyDown(event, f.h)}
          onFocus={(event) => focusFlow(event, f.h, f.cursor)}
          onBlur={(event) => blurFlow(event, f.h)}>
          <FlowPlot plotRef={f.plotEl} svgRef={f.svgEl} layout={f.layout} lit={f.lit} openId={f.openId} byKeys={f.byKeys}
            format={f.format} textAlternative={f.textAlternative}
            onHover={(id) => hoverFlow(id, f.h)} onLeave={() => leaveFlow(f.h)}
            onTap={(target) => tapFlow(target, f.frameEl, f.h)}
            onTouchEnd={(target) => touchEndFlow(target, f.h)}
            onTouchMove={() => { f.h.touchMoved.current = true; }}
            onTouchStart={() => { f.h.ignoreMouseUntil.current = Date.now() + 800; f.h.touchMoved.current = false; }}
            onPointerDown={() => { f.h.pointerFocus.current = true; }} />
          <span ref={f.tipEl} {...f.topLayer && { popover: 'manual' }} className={cx('ui-tip', f.openId && 'is-open')}
            role={f.open ? 'tooltip' : undefined}>
            {f.open && (
              <>
                <span className="ui-tip__label">{f.open.name}</span>
                <span className="ui-tip__value">{f.format(f.open.value)}</span>
                <span className="ui-tip__detail">{detail}</span>
              </>
            )}
          </span>
        </div>
        <FlowTable hidden={!f.asTable} regionRef={f.regionEl} title={props.title} model={f.model}
          overflows={f.overflows} format={f.format} />
      </div>
      <div className="ui-sr" role="status">{f.said}</div>
    </div>
  );
}

function FlowPlot(props: {
  plotRef: RefObject<HTMLDivElement | null>; svgRef: RefObject<SVGSVGElement | null>;
  layout: ReturnType<typeof flowLayout>; lit: ReadonlySet<string>; openId: string | null; byKeys: boolean;
  format: (n: number) => string; textAlternative: string;
  onHover: (id: string | null) => void; onLeave: () => void; onTap: (target: EventTarget) => void;
  onTouchEnd: (target: EventTarget) => void; onTouchMove: () => void; onTouchStart: () => void;
  onPointerDown: () => void;
}) {
  const { plotRef, svgRef, layout, lit, openId, byKeys, format, textAlternative,
    onHover, onLeave, onTap, onTouchEnd, onTouchMove, onTouchStart, onPointerDown } = props;
  const nodeW = layout.nodeW;
  const drawn = useMemo(() => [...layout.bands].sort((a, b) => b.value - a.value), [layout.bands]);
  const ordered = [...drawn].sort((a, b) => Number(lit.has(b.id)) - Number(lit.has(a.id)));
  return (
    <div ref={plotRef} className="ui-chart__plot">
      <svg ref={svgRef} className="ui-chart__svg" width={layout.width} height={layout.height}
        viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label={textAlternative}
        onMouseMove={(event) => onHover(markAt(event.target))}
        onMouseLeave={onLeave}
        onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchCancel={onTouchMove}
        onTouchEnd={(event) => onTouchEnd(event.target)}
        onPointerDown={onPointerDown}
        onClick={(event) => onTap(event.target)}>
        <text className="ui-chart__caption" x="0" y="12">Money in</text>
        <text className="ui-chart__caption" x={layout.width} y="12" textAnchor="end">Money out</text>
        {ordered.map((band) => (
          <path key={band.id} d={band.path}
            className={cx('ui-chart__flow', `ui-chart__tone--${band.tone}`,
              lit.has(band.id) && 'is-active', byKeys && openId === band.id && 'is-cursor')} />
        ))}
        {layout.nodes.map((node) => (
          <g key={node.id}>
            <rect className={cx('ui-chart__node', `ui-chart__tone--${node.tone}`,
              lit.has(node.id) && 'is-active', byKeys && openId === node.id && 'is-cursor')}
              x={node.x} y={node.y} width={nodeW} height={node.h}
              rx={Math.min(2, nodeW / 4, node.h / 2)} />
            <text className="ui-chart__text" x={node.textX} y={node.labelY}>{node.label}</text>
            <text className="ui-chart__text ui-chart__text--strong" x={node.textX} y={node.amountY}>{format(node.value)}</text>
          </g>
        ))}
        {ordered.map((band) => (
          <g key={`hit-${band.id}`} data-mark={band.id}>
            <path className="ui-chart__hit" d={band.path} />
            {band.thin && <path className="ui-chart__flow-hit" strokeWidth={12} d={band.spine} />}
          </g>
        ))}
        {layout.nodes.map((node) => (
          <rect key={`hit-${node.id}`} data-mark={node.id} className="ui-chart__hit"
            x={node.hitX} y={node.slotTop} width={node.hitW} height={node.slot} />
        ))}
        {ordered.map((band) => (
          <rect key={`anchor-${band.id}`} data-anchor={band.id} className="ui-chart__anchor"
            x={band.anchor.x} y={band.anchor.y} width={band.anchor.w} height={band.anchor.h} />
        ))}
        {layout.nodes.map((node) => (
          <rect key={`anchor-${node.id}`} data-anchor={node.id} className="ui-chart__anchor"
            x={node.x} y={node.slotTop} width={nodeW} height={node.slot} />
        ))}
      </svg>
    </div>
  );
}

function FlowTable(props: {
  hidden: boolean; regionRef: RefObject<HTMLDivElement | null>; title: string; model: FlowModel;
  overflows: boolean; format: (n: number) => string;
}) {
  const { hidden, regionRef, title, model, overflows, format } = props;
  const share = (value: number) => model.total > 0 ? `${(value / model.total * 100).toFixed(1)}%` : '0.0%';
  return (
    <div className="ui-chart__data" hidden={hidden}>
      <div ref={regionRef} className="ui-table-scroll" role="region" tabIndex={overflows ? 0 : -1} aria-label={title}>
        <table className="ui-table ui-table--dense ui-table--sticky" aria-label={title}>
          <thead>
            <tr>
              <th scope="col">Source</th>
              <th scope="col">Use</th>
              <th scope="col" className="ui-table__num">Amount</th>
              <th scope="col" className="ui-table__num">Share</th>
            </tr>
          </thead>
          <tbody>
            {model.rows.map((row, i) => (
              <tr key={`${row.source}-${row.use}-${i}`}>
                <th scope="row">{row.source}</th>
                <td>{row.use}</td>
                <td className="ui-table__num">{format(row.value)}</td>
                <td className="ui-table__num">{share(row.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
