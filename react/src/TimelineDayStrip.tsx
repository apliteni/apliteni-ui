import '../../src/styles/tooltip.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useIsoLayoutEffect } from './dialog';
import { placeTip } from './tip';
export type TimelineDay = { date: string; count: number };
export type TimelineDayRange = { start: string; end: string };

type StripProps = {
  days: readonly TimelineDay[];
  start: number;
  end: number;
  value: TimelineDayRange | null;
  locale: string;
  label: string;
  onChange: (value: TimelineDayRange) => void;
  reveal: (index: number) => void;
};

type Drag = { pointer: number; start: number; end: number };

const buttonAt = (host: HTMLElement | null, index: number) =>
  host?.querySelector<HTMLButtonElement>(`[data-day="${index}"]`) ?? null;

function indexOf(target: EventTarget | null) {
  const index = target instanceof Element ? target.closest<HTMLElement>('[data-day]')?.dataset.day : undefined;
  return index === undefined ? null : Number(index);
}

function rangeOf(days: readonly TimelineDay[], start: number, end: number): TimelineDayRange {
  return { start: days[Math.min(start, end)].date, end: days[Math.max(start, end)].date };
}

function useSelection({ days, start, end, value, onChange, reveal }: StripProps) {
  const host = useRef<HTMLDivElement>(null);
  const anchor = useRef<number | null>(null);
  const pendingFocus = useRef<number | null>(null);
  const [cursor, setCursor] = useState<number>();
  const selectedEnd = days.findIndex(day => day.date === value?.end);
  const active = cursor ?? selectedEnd;
  const tab = active >= start && active <= end ? active : end;

  useIsoLayoutEffect(() => {
    if (pendingFocus.current == null) return;
    const button = buttonAt(host.current, pendingFocus.current);
    if (!button) return;
    pendingFocus.current = null;
    button.focus({ preventScroll: true });
  });

  function select(index: number, extend: boolean) {
    if (!extend) anchor.current = index;
    onChange(rangeOf(days, extend ? (anchor.current ?? tab) : index, index));
    setCursor(index);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const from = indexOf(event.target);
    if (from == null) return;
    const moves: Record<string, number> = {
      ArrowLeft: from - 1, ArrowRight: from + 1, Home: start, End: end,
      PageUp: from - (end - start + 1), PageDown: from + (end - start + 1),
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = Math.max(0, Math.min(days.length - 1, next));
    if (event.shiftKey) anchor.current ??= from;
    const button = buttonAt(host.current, index);
    if (button) button.focus({ preventScroll: true });
    else {
      pendingFocus.current = index;
      reveal(index);
    }
    select(index, event.shiftKey);
  }

  function leave() {
    anchor.current = null;
    setCursor(undefined);
  }

  return { host, anchor, tab, select, onKeyDown, leave };
}

function pointerIndex(event: PointerEvent) {
  const { currentTarget, clientX, clientY } = event;
  const target = currentTarget.ownerDocument.elementFromPoint(clientX, clientY);
  return currentTarget.contains(target) ? indexOf(target) : null;
}

function useDrag({ host, anchor, select }: ReturnType<typeof useSelection>, open: number | null, show: (index: number | null) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);

  function onPointerDown(event: PointerEvent) {
    const index = indexOf(event.target);
    if (index == null || !event.isPrimary || event.button !== 0) return;
    buttonAt(host.current, index)?.setPointerCapture?.(event.pointerId);
    setDrag({ pointer: event.pointerId, start: index, end: index });
  }

  function onPointerMove(event: PointerEvent) {
    const index = pointerIndex(event);
    if (drag?.pointer === event.pointerId && index != null && index !== drag.end) {
      setDrag({ ...drag, end: index });
    }
    if (event.pointerType === 'mouse') show(index);
  }

  function onPointerUp(event: PointerEvent) {
    if (!drag || drag.pointer !== event.pointerId) return;
    const index = pointerIndex(event);
    setDrag(null);
    if (index == null || !buttonAt(host.current, index)) return;
    if (!event.shiftKey || drag.start !== index) anchor.current = drag.start;
    select(index, event.shiftKey || drag.start !== index);
    buttonAt(host.current, index)?.focus({ preventScroll: true });
    const repeatTap = event.pointerType === 'touch' && drag.start === index && open === index;
    show(repeatTap ? null : index);
  }

  return { drag, onPointerDown, onPointerMove, onPointerUp, cancelDrag: () => setDrag(null) };
}

function useDayTip(host: ReturnType<typeof useSelection>['host'], start: number, end: number) {
  const [index, show] = useState<number | null>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const open = index != null && index >= start && index <= end ? index : null;

  useIsoLayoutEffect(() => {
    if (open == null || !host.current || !tip.current) return;
    const mark = buttonAt(host.current, open);
    if (!mark) return;
    placeTip(host.current, mark, tip.current, 'bottom', false);
  });

  useEffect(() => {
    if (open == null || !host.current) return;
    const doc = host.current.ownerDocument;
    const dismiss = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      show(null);
    };
    const outside = (event: globalThis.PointerEvent) => {
      if (!host.current?.contains(event.target as Node)) show(null);
    };
    doc.addEventListener('keydown', dismiss, true);
    doc.addEventListener('pointerdown', outside);
    return () => {
      doc.removeEventListener('keydown', dismiss, true);
      doc.removeEventListener('pointerdown', outside);
    };
  }, [host, open]);

  return { open, tip, show };
}

function useDayLabels(locale: string) {
  return useMemo(() => ({
    date: new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }),
    number: new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone: 'UTC' }),
    month: new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' }),
    count: new Intl.NumberFormat(locale),
  }), [locale]);
}

const actions = (count: number, label: Intl.NumberFormat) => `${label.format(count)} ${count === 1 ? 'action' : 'actions'}`;

function MonthLabels({ days, columns, format }: {
  days: readonly TimelineDay[]; columns: CSSProperties; format: Intl.DateTimeFormat;
}) {
  const change = days.findIndex(({ date }, index) => index > 0 && date.endsWith('-01'));
  return <div className="ui-timeline-days__months" style={columns} aria-hidden="true">
    {days.map(({ date }, index) => {
      const room = days.length - index;
      const start = index === 0 && (change < 0 || change >= 4 || days.length < 5);
      const newMonth = index > 0 && date.endsWith('-01') && room >= 4;
      if (!start && !newMonth) return null;
      return <span key={date} style={{ gridColumn: `${index + 1} / span ${Math.min(4, room)}` }}>
        {format.format(new Date(date))}
      </span>;
    })}
  </div>;
}

export function TimelineDayStrip(props: StripProps) {
  const { days, start, end, value, label, locale } = props;
  const selection = useSelection(props);
  const { host, select, tab, onKeyDown } = selection;
  const { open, tip, show } = useDayTip(host, start, end);
  const { drag, onPointerDown, onPointerMove, onPointerUp, cancelDrag } = useDrag(selection, open, show);
  const format = useDayLabels(locale);
  const shown = days.slice(start, end + 1);
  const maximum = useMemo(() => days.reduce((max, day) => Math.max(max, day.count), 1), [days]);
  const span = drag && days[drag.start] && days[drag.end] ? rangeOf(days, drag.start, drag.end) : value;
  const columns = { gridTemplateColumns: `repeat(${shown.length}, minmax(0, 1fr))` };

  return <div ref={host} className="ui-tip-host">
    <div className="ui-timeline-days__plot" style={columns} role="group" aria-labelledby={label}
      onKeyDown={event => { if (event.key === 'Escape') cancelDrag(); else onKeyDown(event); }}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
      onPointerCancel={cancelDrag} onLostPointerCapture={cancelDrag}
      onPointerLeave={event => { if (event.pointerType === 'mouse') show(null); }}
      onFocus={event => { if (event.target.matches(':focus-visible')) show(indexOf(event.target)); }}
      onBlur={event => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        selection.leave();
        show(null);
      }}>
      {shown.map(({ date, count }, offset) => {
        const index = start + offset;
        const instant = new Date(date);
        const pressed = span != null && span.start <= date && date <= span.end;
        return <button key={date} type="button" className="ui-timeline-days__day ui-focusable"
          data-day={index} aria-label={`${format.date.format(instant)}, ${actions(count, format.count)}`}
          aria-pressed={pressed} tabIndex={index === tab ? 0 : -1}
          onClick={event => { if (event.detail === 0) select(index, event.shiftKey); }}>
          <span className="ui-timeline-days__bar" aria-hidden="true">
            <span className="ui-timeline-days__height" style={{ blockSize: `${count / maximum * 100}%` }} />
          </span>
          <span aria-hidden="true">{format.number.format(instant)}</span>
        </button>;
      })}
    </div>
    <MonthLabels days={shown} columns={columns} format={format.month} />
    {open != null && <span ref={tip} role="tooltip" className="ui-tip is-open">
      <span className="ui-timeline-days__date">{format.date.format(new Date(days[open].date))}</span>
      <strong className="ui-timeline-days__count">{actions(days[open].count, format.count)}</strong>
    </span>}
  </div>;
}
