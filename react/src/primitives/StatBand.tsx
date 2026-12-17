import { useId, useRef, type ReactNode } from 'react';
import { prefersReducedMotion } from '@apliteni/apliteni-ui';
import { Icon } from './Icon';
import { Tooltip } from '../Tooltip';
import { Crossfade } from '../Crossfade';
import { useIsoLayoutEffect } from '../dialog';

// The React face of statBand(). Same classes, same <dl>, same rules; the one
// difference is that `value` and `trend` take React nodes, so a figure can be a
// link to its drill-down and a trend can be an interactive chart.
// why: docs/components/tables-and-figures.md#stat-bands

export type StatTone = 'good' | 'bad' | 'neutral';
export type StatVariant = 'band' | 'tiles' | 'open';

export interface StatDelta {
  value: string | null;
  tone?: StatTone;
  basis?: string;
  tooltip?: string;
  direction?: 'up' | 'down' | 'flat';
}

export type StatMeterTone = 'warn' | 'bad';

export interface StatMeter {
  value: number;
  limit: number;
  tone?: StatMeterTone;
}

export interface StatFigure {
  label: string;
  value: ReactNode;
  /** Context that is not a change, such as "of revenue": no arrow, no tone. It
   *  takes the row a change would take, and leads that row beside one. A short
   *  phrase: the row is one line, and a longer caption is clipped. */
  caption?: string;
  delta?: StatDelta;
  trend?: ReactNode;
  meter?: StatMeter;
}

export interface StatBandProps {
  stats: StatFigure[];
  variant?: StatVariant;
  basis?: string;
  /** Existing caption before the figures; used when basis is omitted. */
  basisId?: string;
  label?: string;
  id?: string;
}

const GLYPH = { up: 'arrowUp', down: 'arrowDown', flat: 'minus' } as const;
// Read off the printed sign, as the factory does; the parity test holds the two together.
const directionOf = (text: string) => {
  const t = text.trim();
  return /^[-−–(]/.test(t) ? 'down' : /^\+/.test(t) ? 'up' : 'flat';
};
const hasChange = (d?: StatDelta): d is StatDelta & { value: string } => !!d && d.value != null && d.value !== '';

// The row under the value, as the factory builds it, in one line: the caption,
// the change, then what the change is measured against.
// why: docs/components/tables-and-figures.md#stat-bands
function ContextRow({ caption, delta, basisId }: { caption?: string; delta?: StatDelta; basisId?: string }) {
  if (!hasChange(delta)) return caption ? <dd className="ui-stat__caption">{caption}</dd> : null;
  // The trailing space is read, where the gap beside it is only drawn.
  const lead = caption ? <><span className="ui-stat__caption">{caption}</span>{' '}</> : null;
  const dir = delta.direction && GLYPH[delta.direction] ? delta.direction : directionOf(delta.value);
  const own = delta.basis || '';
  return (
    <dd className="ui-stat__delta" aria-describedby={!own && basisId ? basisId : undefined}>
      {lead}
      {/* With a tooltip the arrow is part of the focus target, so the ring goes round both. */}
      {delta.tooltip
        ? <Tooltip text={delta.tooltip}><Icon name={GLYPH[dir]} /><span className="ui-stat__change">{delta.value}</span></Tooltip>
        : <><Icon name={GLYPH[dir]} /><span className="ui-stat__change">{delta.value}</span></>}
      {own ? <>{' '}<span className="ui-stat__basis">{own}</span></> : null}
    </dd>
  );
}

function Meter({ meter, label, value, caption }: { meter: StatMeter; label: string; value: ReactNode; caption?: string }) {
  const limit = Math.max(0, meter.limit);
  const now = Math.min(Math.max(0, meter.value), limit);
  const share = limit ? Math.round((now / limit) * 100) : meter.value > 0 ? 100 : 0;
  const text = [typeof value === 'string' || typeof value === 'number' ? String(value) : '', caption ?? '']
    .filter(Boolean).join(', ');
  const tone = meter.tone ? `ui-meter--${meter.tone}` : '';
  return (
    <span className={['ui-meter', tone].filter(Boolean).join(' ')} role="meter" aria-label={label}
      aria-valuemin={0} aria-valuemax={limit} aria-valuenow={now} aria-valuetext={text || undefined}>
      <span className="ui-meter__fill" style={{ inlineSize: `${share}%` }} />
    </span>
  );
}

// A flex row cannot say that its figures do not fit, so the band reads its rows before paint.
// A fold gives each figure a share of the row, such as 34% for two to a row; with no share
// every figure is meant for one row. More rows than that means a figure wrapped alone, and
// then every figure stacks, as a fold stacks them. A band that is not laid out, as in jsdom,
// has one row. why: docs/components/tables-and-figures.md#stat-bands, #944
function stackOnWrap(list: HTMLElement): boolean {
  // A new width moves the value's size and the gaps, and a value in that move still has its
  // old size. So the band keeps its rows until the move ends, and reads them at its end.
  if (list.getAnimations?.({ subtree: true }).some(move => 'transitionProperty' in move)) return false;
  list.removeAttribute('data-stack');
  const figures = Array.from(list.children);
  if (figures.length < 2) return true;
  const share = getComputedStyle(figures[0]!).flexBasis;
  const perRow = share.endsWith('%') ? Math.max(1, Math.floor(100 / parseFloat(share))) : figures.length;
  const rows = new Set(figures.map(f => Math.round(f.getBoundingClientRect().top))).size;
  if (rows > Math.ceil(figures.length / perRow)) list.setAttribute('data-stack', '');
  return true;
}

// The longest move of the kit, --duration-slow.
const MOVE_MS = 400;

// Reads again when the figures or the variant change, when the band's width changes, when a
// move of a part ends and when a font loads.
function useStackOnWrap(stats: StatFigure[], variant: StatVariant) {
  const list = useRef<HTMLDListElement>(null);
  const refit = useRef<() => void>(() => {});
  useIsoLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    let later: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      clearTimeout(later);
      // A move that is cut short or hidden sends no end event, so a timer reads the rows after it.
      if (!stackOnWrap(el)) later = setTimeout(read, MOVE_MS);
    };
    refit.current = read;
    const reduced = prefersReducedMotion();
    if (!reduced) {
      el.addEventListener('transitionend', read);
      el.addEventListener('transitioncancel', read);
    }
    document.fonts?.addEventListener?.('loadingdone', read);
    // A stack changes the band's height only, so the width alone starts a new read.
    const band = el.parentElement;
    let width = band?.clientWidth;
    const watch = band && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      if (band.clientWidth === width) return;
      width = band.clientWidth;
      read();
    }) : null;
    if (band) watch?.observe(band);
    return () => {
      clearTimeout(later);
      watch?.disconnect();
      if (!reduced) {
        el.removeEventListener('transitionend', read);
        el.removeEventListener('transitioncancel', read);
      }
      document.fonts?.removeEventListener?.('loadingdone', read);
    };
  }, []);
  // After the effect above, so the read on the first render has its timer too.
  useIsoLayoutEffect(() => refit.current(), [stats, variant]);
  return list;
}

export function StatBand({ stats, variant = 'tiles', basis, basisId: sharedBasisId, label, id }: StatBandProps) {
  const auto = useId();
  const v: StatVariant = ['band', 'tiles', 'open'].includes(variant) ? variant : 'tiles';
  const basisId = basis ? `${id || auto}-basis` : sharedBasisId;
  const root = ['ui-stats', `ui-stats--${v}`, v === 'band' && 'ui-card'].filter(Boolean).join(' ');
  const list = useStackOnWrap(stats, v);
  return (
    <div className={root} role={label ? 'group' : undefined} aria-label={label || undefined}>
      {basis ? <p className="ui-stats__basis" id={basisId}>{basis}</p> : null}
      <dl className="ui-stats__list" ref={list}>
        {stats.map((s, i) => {
          const tone = hasChange(s.delta) && (s.delta.tone === 'good' || s.delta.tone === 'bad') ? s.delta.tone : '';
          const cls = ['ui-stat', tone && `ui-stat--${tone}`, v === 'tiles' && 'ui-card ui-card--pad-sm']
            .filter(Boolean).join(' ');
          return (
            <div className={cls} key={`${s.label}-${i}`}>
              <dt className="ui-stat__label">{s.label}</dt>
              <dd className="ui-stat__value"><Crossfade value={s.value} /></dd>
              <ContextRow caption={s.caption} delta={s.delta} basisId={basisId} />
              {s.meter ? <dd className="ui-stat__trend"><Meter meter={s.meter} label={s.label} value={s.value} caption={s.caption} /></dd> : null}
              {s.trend ? <dd className="ui-stat__trend">{s.trend}</dd> : null}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
