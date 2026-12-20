import { useId, useMemo, useRef, useState } from 'react';
import { DatePicker, type DatePickerRange } from './DatePicker';
import { useIsoLayoutEffect } from './dialog';
import { Button } from './primitives/Button';
import { TimelineDayStrip, type TimelineDay, type TimelineDayRange } from './TimelineDayStrip';
import './TimelineDays.css';

export type { TimelineDay, TimelineDayRange } from './TimelineDayStrip';

export type TimelineDaysProps = {
  days: readonly TimelineDay[];
  value: TimelineDayRange | null;
  onChange: (range: TimelineDayRange | null) => void;
  locale?: string;
};

const emptyRange: DatePickerRange = { start: null, end: null };

function useDayWindow(length: number) {
  const plot = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(7);
  const [pageEnd, setPageEnd] = useState<number>();
  const last = length - 1;
  const end = Math.min(last, Math.max(columns - 1, pageEnd ?? last));
  const start = Math.max(0, end - columns + 1);

  useIsoLayoutEffect(() => {
    const node = plot.current;
    if (!node) return;
    const measure = () => {
      const width = parseFloat(getComputedStyle(node).getPropertyValue('--timeline-day-width')) || 44;
      if (!node.clientWidth) return;
      const next = Math.min(24, Math.max(1, Math.floor(node.clientWidth / width)));
      setColumns(next);
      const focused = node.ownerDocument.activeElement?.getAttribute('data-day');
      if (focused == null || !node.contains(node.ownerDocument.activeElement)) return;
      const index = Number(focused);
      setPageEnd(previous => {
        const first = Math.max(0, Math.min(last, previous ?? last) - next + 1);
        return index < first ? index + next - 1 : previous;
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [last]);

  function reveal(index: number, first = index) {
    const requestedStart = Math.max(first, index - columns + 1);
    if (requestedStart < start) setPageEnd(Math.max(index, Math.min(requestedStart + columns - 1, start - 1)));
    else if (index > end) setPageEnd(Math.min(requestedStart + columns - 1, last));
  }

  return { plot, start, end, reveal, setPageEnd, earlier: start > 0, later: end < last };
}

function DaysControl({ first, last, locale, value, onChange }: Omit<TimelineDaysProps, 'days'> & {
  first: string; last: string;
}) {
  const [draft, setDraft] = useState<DatePickerRange>();
  const pending = draft ?? value ?? emptyRange;
  const toolbar = useRef<HTMLDivElement>(null);

  function pick(range: DatePickerRange) {
    if (range.start && range.end) onChange({ start: range.start, end: range.end });
    else setDraft(range);
  }

  return <div className="ui-toolbar" ref={toolbar}>
    <DatePicker mode="day-range" size="sm" ariaLabel="Days" placeholder="All days"
      min={first} max={last} locale={locale} range={pending}
      onRangeChange={pick} onOpenChange={open => { if (!open) setDraft(undefined); }} />
    {value && <Button size="sm" variant="ghost" onClick={() => {
      // Focus the Days trigger before the clear removes this focused button.
      toolbar.current?.querySelector<HTMLButtonElement>('[data-dropdown-trigger]')?.focus({ preventScroll: true });
      onChange(null);
    }}>
      Show all days
    </Button>}
  </div>;
}

export function TimelineDays({ days, value, onChange, locale = 'en-US' }: TimelineDaysProps) {
  const window = useDayWindow(days.length);
  const legend = useId();
  const nav = useRef<HTMLDivElement>(null);
  const refocus = useRef<string | null>(null);
  useIsoLayoutEffect(() => {
    if (!refocus.current) return;
    nav.current?.querySelector<HTMLButtonElement>(`[aria-label="${refocus.current}"]`)?.focus();
    refocus.current = null;
  });
  const period = useMemo(() => ({
    day: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }),
    year: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }),
  }), [locale]);
  if (!days.length) return null;
  const first = days[0].date;
  const last = days[days.length - 1].date;
  const from = new Date(days[window.start].date);
  const to = new Date(days[window.end].date);
  const opening = from.getUTCFullYear() === to.getUTCFullYear() ? period.day : period.year;
  const shown = window.start === window.end ? period.year.format(to) : `${opening.format(from)} – ${period.year.format(to)}`;

  const span = window.end - window.start + 1;

  function turn(end: number, edge: boolean, other: string) {
    if (edge) refocus.current = other;
    window.setPageEnd(end);
  }

  function pick(range: TimelineDayRange | null) {
    if (range) {
      window.reveal(days.findIndex(day => day.date === range.end), days.findIndex(day => day.date === range.start));
    } else window.setPageEnd(undefined);
    onChange(range);
  }

  return <div className="ui-timeline-days">
    <DaysControl first={first} last={last} locale={locale} value={value} onChange={pick} />
    <div>
      <div className="ui-timeline-days__head">
        <span className="ui-timeline-days__period">
          {shown}
        </span>
        <div className="ui-timeline-days__nav" ref={nav}>
          <Button size="sm" variant="ghost" iconOnly icon="chevronLeft" aria-label="Previous days"
            disabled={!window.earlier}
            onClick={() => turn(window.start - 1, window.start <= span, 'Next days')} />
          <Button size="sm" variant="ghost" iconOnly icon="chevronRight" aria-label="Next days"
            disabled={!window.later}
            onClick={() => turn(2 * window.end - window.start + 1, window.end + span >= days.length - 1, 'Previous days')} />
        </div>
      </div>
      <div className="ui-timeline-days__chart">
        <span className="ui-timeline-days__legend" id={legend}>Actions per day</span>
        <div className="ui-timeline-days__main" ref={window.plot}>
          <TimelineDayStrip days={days} start={window.start} end={window.end} value={value} locale={locale}
            label={legend} onChange={onChange} reveal={window.reveal} />
        </div>
      </div>
    </div>
  </div>;
}
