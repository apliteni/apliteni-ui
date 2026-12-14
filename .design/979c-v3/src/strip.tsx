import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { Button } from '../../../react/src';
import { placeTip } from '../../../react/src/tip';
import { dateNumber, longDay, monthName, plural, TODAY, yearOf } from './days';

export type Span = { from: number; to: number };

const WIDE = 560;
const MONTH_ROOM = 120;
const STEPS = [0, 1, 6, 10];
const stepOf = (count: number) => STEPS.findLastIndex(from => count >= from);
const columnsFor = (width: number) => (width >= WIDE ? 91 : 30);

export function useDays() {
  const [end, setEnd] = useState(TODAY);
  const [size, setSize] = useState({ columns: 91, width: 0 });
  const first = Math.max(0, Math.min(end, TODAY) - size.columns + 1);
  const view = { first, last: Math.min(TODAY, first + size.columns - 1) };
  return {
    ...size, setSize, view,
    reveal: (day: number) => {
      if (day < view.first) setEnd(view.last - Math.ceil((view.first - day) / size.columns) * size.columns);
      if (day > view.last) setEnd(Math.min(TODAY, view.last + Math.ceil((day - view.last) / size.columns) * size.columns));
    },
    earlier: view.first > 0 ? () => setEnd(view.first - 1) : undefined,
    later: view.last < TODAY ? () => setEnd(Math.min(TODAY, view.last + size.columns)) : undefined,
  };
}
export type Days = ReturnType<typeof useDays>;

const dayAt = (target: EventTarget | null) => {
  const day = target instanceof Element ? target.closest<HTMLElement>('[data-day]') : null;
  return day ? Number(day.dataset.day) : null;
};

export function Strip({ days, counts, span, onSpan }: { days: Days; counts: number[]; span: Span | null; onSpan: (span: Span) => void }) {
  const { view, columns, setSize } = days;
  const host = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const anchor = useRef<number | null>(span?.from ?? null);
  const drag = useRef(false);
  const focus = useRef<number | null>(null);
  const earlier = useRef<HTMLButtonElement>(null);
  const [cursor, setCursor] = useState(span?.to ?? view.last);
  const [tip, setTip] = useState<number | null>(null);
  const legend = useId();
  const tab = cursor >= view.first && cursor <= view.last ? cursor : view.last;
  const open = tip != null && tip >= view.first && tip <= view.last ? tip : null;

  useLayoutEffect(() => {
    const measure = () => {
      const width = plot.current!.clientWidth;
      const next = columnsFor(host.current!.clientWidth);
      setSize(now => (now.columns === next && now.width === width ? now : { columns: next, width }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host.current!);
    return () => observer.disconnect();
  }, [setSize]);

  useEffect(() => {
    const stop = () => { drag.current = false; };
    const away = (event: Event) => { if (!plot.current?.contains(event.target as Node)) setTip(null); };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    document.addEventListener('pointerdown', away);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      document.removeEventListener('pointerdown', away);
    };
  }, []);

  useEffect(() => {
    if (!days.earlier && document.activeElement === earlier.current) focus.current = tab;
    if (focus.current == null) return;
    plot.current?.querySelector<HTMLElement>(`[data-day="${focus.current}"]`)?.focus();
    focus.current = null;
  });

  useLayoutEffect(() => {
    const mark = open == null ? null : plot.current?.querySelector(`[data-day="${open}"]`);
    if (mark) placeTip(host.current!, mark, readout.current!);
  }, [open, view.first, columns, days.width]);

  const choose = (from: number, to: number) => onSpan({ from: Math.min(from, to), to: Math.max(from, to) });
  const pick = (day: number, extend: boolean) => {
    if (!extend || anchor.current == null) anchor.current = day;
    choose(anchor.current, day);
    setCursor(day);
  };
  const onPointerDown = (event: PointerEvent) => {
    const day = dayAt(event.target);
    if (day == null || event.button !== 0) return;
    pick(day, event.shiftKey);
    drag.current = !event.shiftKey;
    if (event.pointerType !== 'mouse') setTip(day);
  };
  const onPointerMove = (event: PointerEvent) => {
    const day = dayAt(document.elementFromPoint(event.clientX, event.clientY));
    if (drag.current && day != null && day !== cursor) pick(day, true);
    if (event.pointerType === 'mouse' || drag.current) setTip(day);
  };
  const onClick = (event: MouseEvent) => {
    const day = dayAt(event.target);
    if (day != null && event.detail === 0) pick(day, event.shiftKey);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') return setTip(null);
    const moves: Record<string, number> = { ArrowLeft: tab - 1, ArrowRight: tab + 1, Home: view.first, End: view.last, PageUp: tab - columns, PageDown: tab + columns };
    if (!(event.key in moves) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const day = Math.min(TODAY, Math.max(0, moves[event.key]));
    if (event.shiftKey) {
      anchor.current ??= tab;
      choose(anchor.current, day);
    }
    setCursor(day);
    if (day >= view.first && day <= view.last) return plot.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus();
    days.reveal(day);
    focus.current = day;
  };

  const shown = Array.from({ length: columns }, (_, index) => view.first + index);
  const columnStyle = { '--proto-columns': columns } as CSSProperties;
  const marks = shown.filter(day => day <= TODAY && (day === view.first || dateNumber(day) === 1));
  const room = days.width / columns;
  const labels = days.width > 0 ? marks.filter((day, index) => index > 0 || ((marks[1] ?? view.first + columns) - day) * room >= MONTH_ROOM) : [];

  return <div ref={host} className="proto-days ui-tip-host">
    <div className="proto-days__row">
      <Button ref={earlier} variant="secondary" size="sm" iconOnly icon="chevronLeft" aria-label="Earlier days" title={days.earlier ? 'Earlier days' : `The log starts on ${longDay(0)}`}
        disabled={!days.earlier} onClick={days.earlier} />
      <div className="proto-days__main">
        <div ref={plot} role="group" aria-label="Days" aria-describedby={legend} style={columnStyle} className="proto-days__plot"
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerLeave={() => setTip(null)} onClick={onClick} onKeyDown={onKeyDown}
          onFocus={event => { if (event.target.matches(':focus-visible')) setTip(dayAt(event.target)); }}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setTip(null); }}>
          {shown.map(day => {
            if (day > TODAY) return <span key={day} />;
            const chosen = span != null && day >= span.from && day <= span.to;
            const edge = span != null && (day === span.from || day === span.to);
            return <button key={day} type="button" data-day={day} tabIndex={day === tab ? 0 : -1} aria-pressed={chosen}
              aria-label={`${longDay(day)}, ${plural(counts[day])}`}
              className={`proto-days__day${chosen ? ' is-chosen' : ''}${edge ? ' is-edge' : ''}${open === day ? ' is-active' : ''}`}>
              <span className={`proto-days__bar proto-days__bar--${stepOf(counts[day])}`} />
            </button>;
          })}
        </div>
        <div aria-hidden="true" className="proto-days__months" style={columnStyle}>
          {labels.map((day, index) => <span key={day} style={{ gridColumnStart: day - view.first + 1 }}>{index === 0 ? `${monthName(day)} ${yearOf(day)}` : monthName(day)}</span>)}
        </div>
      </div>
      {days.later ? <Button variant="secondary" size="sm" iconOnly icon="chevronRight" aria-label="Later days" title="Later days" onClick={days.later} />
        : <span className="proto-days__gap" />}
    </div>
    <div className="proto-days__foot">
      <span id={legend} className="proto-days__legend">
        Less activity
        <span aria-hidden="true" className="proto-days__key"><span className="proto-days__bar proto-days__bar--1" /><span className="proto-days__bar proto-days__bar--2" /><span className="proto-days__bar proto-days__bar--3" /></span>
        More activity
        <span aria-hidden="true" className="proto-days__key"><span className="proto-days__bar proto-days__bar--0" /></span>
        No activity
      </span>
      <span>Updated 2 min ago</span>
    </div>
    <span ref={readout} aria-hidden="true" className={`ui-tip${open == null ? '' : ' is-open'}`}>
      {open != null && <>
        <span className="ui-tip__label">{longDay(open)}</span>
        <span className="ui-tip__value">{plural(counts[open])}</span>
      </>}
    </span>
  </div>;
}
