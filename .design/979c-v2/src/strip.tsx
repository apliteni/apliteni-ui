import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { Button } from '../../../react/src/primitives/Button';
import { placeTip } from '../../../react/src/tip';
import { COUNTS, dateNumber, DAYS, longDay, monthName, MOST, plural, TODAY, WEEKDAY_NAMES, yearOf } from './days';

export type Span = { from: number; to: number };
export type StripLayout = 'a' | 'b' | 'c';

const UNIT: Record<StripLayout, number> = { a: 1, b: 1, c: 7 };
const FIRST_COLUMNS: Record<StripLayout, number> = { a: 91, b: 7, c: 13 };
const WIDE = 560;
const MONTH_ROOM = 32;
const YEAR_ROOM = 64;
export const STEPS = [{ from: 0, label: '0' }, { from: 1, label: '1 to 4' }, { from: 5, label: '5 to 9' }, { from: 10, label: '10 or more' }];

const columnsFor = (layout: StripLayout, width: number, pitch: number) => {
  if (layout === 'a') return width >= WIDE ? 91 : 35;
  if (layout === 'b') return Math.max(7, Math.floor(width / (pitch * 2) / 7) * 7);
  return Math.min(Math.ceil(DAYS / 7), Math.max(4, Math.floor(width / pitch)));
};

const viewOf = (layout: StripLayout, columns: number, end: number) => {
  const unit = UNIT[layout];
  const most = Math.max(0, Math.ceil(DAYS / unit) - columns);
  const first = Math.min(Math.max(Math.floor(end / unit) - columns + 1, 0), most) * unit;
  return { first, last: Math.min(TODAY, first + columns * unit - 1) };
};

export function useDays(layout: StripLayout, startAt: number) {
  const [at, setAt] = useState({ end: startAt, turn: -1 });
  const [size, setSize] = useState({ columns: FIRST_COLUMNS[layout], width: 0 });
  const view = viewOf(layout, size.columns, at.end);
  const step = size.columns * UNIT[layout];
  const show = (end: number) => setAt(now => ({ end, turn: now.turn + 1 }));
  return {
    layout, ...size, setSize, view, step, turn: at.turn,
    reveal: (day: number) => {
      if (day < view.first) show(view.last - Math.ceil((view.first - day) / step) * step);
      if (day > view.last) show(Math.min(TODAY, view.last + Math.ceil((day - view.last) / step) * step));
    },
    earlier: view.first > 0 ? () => show(view.first - 1) : undefined,
    later: view.last < TODAY ? () => show(Math.min(TODAY, view.last + step)) : undefined,
  };
}

export type Days = ReturnType<typeof useDays>;

export function DaysNav({ days }: { days: Days }) {
  const earlier = useRef<HTMLButtonElement>(null);
  const later = useRef<HTMLButtonElement>(null);
  // Why: a browser drops the focus from a button that turns off, so the other button takes it.
  useEffect(() => {
    if (!days.earlier && document.activeElement === earlier.current) later.current?.focus();
    if (!days.later && document.activeElement === later.current) earlier.current?.focus();
  });
  if (!days.earlier && !days.later) return null;
  return <>
    <Button ref={earlier} variant="ghost" size="sm" iconOnly icon="chevronLeft" aria-label="Earlier days" disabled={!days.earlier} onClick={days.earlier} />
    <Button ref={later} variant="ghost" size="sm" iconOnly icon="chevronRight" aria-label="Later days" disabled={!days.later} onClick={days.later} />
  </>;
}

const labelsOf = ({ view, layout, columns, width }: Days) => {
  const unit = UNIT[layout];
  const room = width / columns;
  const marks: { column: number; day: number }[] = [];
  for (let day = view.first; day <= view.last; day++) {
    if (day === view.first || dateNumber(day) === 1) marks.push({ column: Math.floor((day - view.first) / unit), day });
  }
  const spanOf = (list: typeof marks, index: number) => (list[index + 1]?.column ?? columns) - list[index].column;
  const kept = marks.filter((_, index) => spanOf(marks, index) * room >= (index === 0 ? YEAR_ROOM : MONTH_ROOM));
  return kept.map((mark, index) => ({
    key: mark.day, text: index === 0 ? `${monthName(mark.day)} ${yearOf(mark.day)}` : monthName(mark.day),
    style: { gridColumn: `${mark.column + 1} / span ${spanOf(kept, index)}` },
  }));
};

const stepOf = (count: number) => STEPS.findLastIndex(step => count >= step.from);
const dayAt = (target: EventTarget | null) => {
  const day = target instanceof Element ? target.closest<HTMLElement>('[data-day]') : null;
  return day ? Number(day.dataset.day) : null;
};

export function Strip({ days, span, onSpan }: { days: Days; span: Span | null; onSpan: (span: Span) => void }) {
  const { layout, view, columns, setSize } = days;
  const host = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const anchor = useRef<number | null>(span?.from ?? null);
  const drag = useRef(false);
  const focus = useRef<number | null>(null);
  const [cursor, setCursor] = useState(span?.to ?? view.last);
  const [tip, setTip] = useState<number | null>(null);
  const tab = cursor >= view.first && cursor <= view.last ? cursor : view.last;
  const open = tip != null && tip >= view.first && tip <= view.last ? tip : null;

  useLayoutEffect(() => {
    const measure = () => {
      const width = plot.current!.clientWidth;
      const pitch = parseFloat(getComputedStyle(plot.current!).getPropertyValue('--proto-pitch'));
      const next = columnsFor(layout, width, pitch);
      setSize(now => now.columns === next && now.width === width ? now : { columns: next, width });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(plot.current!);
    return () => observer.disconnect();
  }, [layout, setSize]);

  useEffect(() => {
    const stop = () => { drag.current = false; };
    const away = (event: Event) => { if (!host.current?.contains(event.target as Node)) setTip(null); };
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
    const across = UNIT[layout];
    const moves: Record<string, number> = {
      ArrowLeft: tab - across, ArrowRight: tab + across, Home: view.first, End: view.last,
      PageUp: tab - days.step, PageDown: tab + days.step,
      ...(layout === 'c' && { ArrowUp: tab - 1, ArrowDown: tab + 1 }),
    };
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

  const shown = Array.from({ length: columns * UNIT[layout] }, (_, index) => view.first + index);
  const columnStyle = { '--proto-columns': columns } as CSSProperties;
  const labels = days.width > 0 ? labelsOf(days) : [];
  const months = <div aria-hidden="true" className={`proto-days__months proto-days__months--${layout}`} style={columnStyle}>
    {labels.map(label => <span key={label.key} style={label.style}>{label.text}</span>)}
  </div>;

  return <div ref={host} className={`proto-days proto-days--${layout} ui-tip-host`}>
    {layout === 'c' && months}
    {layout === 'c' && <div aria-hidden="true" className="proto-days__weekdays">
      {WEEKDAY_NAMES.map(name => <span key={name}>{name}</span>)}
    </div>}
    <div ref={plot} role="group" aria-label="Busy days" style={columnStyle}
      className={`proto-days__plot proto-days__plot--${layout}${days.turn < 0 ? '' : ` proto-days__plot--turn${days.turn % 2}`}`}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerLeave={() => setTip(null)} onClick={onClick} onKeyDown={onKeyDown}
      onFocus={event => { if (event.target.matches(':focus-visible')) setTip(dayAt(event.target)); }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setTip(null); }}>
      {shown.map(day => {
        if (day > TODAY) return <span key={day} />;
        const chosen = span != null && day >= span.from && day <= span.to;
        return <button key={day} type="button" data-day={day} tabIndex={day === tab ? 0 : -1} aria-pressed={chosen}
          aria-label={`${longDay(day)}, ${plural(COUNTS[day])}`}
          className={`proto-days__day${chosen ? ' is-chosen' : ''}${open === day ? ' is-active' : ''}`}>
          {layout === 'c' ? <span className={`proto-days__cell proto-days__cell--${stepOf(COUNTS[day])}`} />
            : <span className="proto-days__rise">
              {COUNTS[day] > 0 && <span className="proto-days__bar" style={{ '--proto-fill': COUNTS[day] / MOST } as CSSProperties} />}
            </span>}
          {layout === 'b' && <span className="proto-days__number">{dateNumber(day)}</span>}
        </button>;
      })}
    </div>
    {layout !== 'c' && months}
    <span ref={readout} aria-hidden="true" className={`ui-tip${open == null ? '' : ' is-open'}`}>
      {open != null && <>
        <span className="ui-tip__label">{longDay(open)}</span>
        <span className="ui-tip__value">{plural(COUNTS[open])}</span>
      </>}
    </span>
  </div>;
}

export function Legend() {
  const id = useId();
  return <div className="proto-legend">
    <span id={id}>Actions in a day</span>
    <ul aria-labelledby={id} className="proto-legend__list">
      {STEPS.map((step, index) => <li key={step.label} className="proto-legend__item">
        <span aria-hidden="true" className={`proto-days__cell proto-days__cell--${index}`} />{step.label}
      </li>)}
    </ul>
  </div>;
}
