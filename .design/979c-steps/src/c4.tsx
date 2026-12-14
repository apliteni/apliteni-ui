import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../../react/src/primitives/Button';
import { Card } from '../../../react/src/primitives/Card';
import { Crossfade } from '../../../react/src/Crossfade';
import { DatePicker, type DatePickerRange } from '../../../react/src/DatePicker';
import { EmptyState } from '../../../react/src/EmptyState';
import { LoadMore } from '../../../react/src/LoadMore';
import { Timeline } from '../../../react/src/Timeline';
import { countIn, dayOf, eventsIn, isoOf, longDay, plural, shortDay, TODAY, yearOf } from './days';
import { mount } from './shell';
import { DaysNav, Legend, Strip, useDays, type Span, type StripLayout } from './strip';

const PAGE = 12;
const PRESETS: Record<string, { span: Span | null; end: number }> = {
  all: { span: null, end: TODAY },
  day: { span: { from: TODAY - 3, to: TODAY - 3 }, end: TODAY },
  range: { span: { from: TODAY - 12, to: TODAY - 2 }, end: TODAY },
  empty: { span: { from: TODAY - 1, to: TODAY - 1 }, end: TODAY },
  start: { span: null, end: 0 },
};

const nameOf = (span: Span | null) => {
  if (!span) return 'All days';
  if (span.from === span.to) return longDay(span.from);
  return `${shortDay(span.from)} to ${shortDay(span.to)} ${yearOf(span.to)}`;
};

function Log({ layout, state }: { layout: StripLayout; state: string }) {
  const preset = PRESETS[state];
  const [span, setSpan] = useState(preset.span);
  const [half, setHalf] = useState<string | null>(null);
  const [pages, setPages] = useState(1);
  const days = useDays(layout, preset.end);
  const title = useRef<HTMLHeadingElement>(null);
  const cleared = useRef(false);
  const from = span?.from ?? 0;
  const to = span?.to ?? TODAY;
  const total = countIn(from, to);
  const events = useMemo(() => eventsIn(from, to), [from, to]);
  const name = nameOf(span);

  const choose = (next: Span | null) => { setSpan(next); setHalf(null); setPages(1); };
  const clear = () => { cleared.current = true; choose(null); };
  // Why: the clear button leaves the page and drops the focus, so the title of the choice takes it.
  useEffect(() => {
    if (cleared.current) title.current?.focus();
    cleared.current = false;
  }, [span]);

  const range: DatePickerRange = half ? { start: half, end: null }
    : span ? { start: isoOf(span.from), end: isoOf(span.to) } : { start: null, end: null };
  const onRange = (next: DatePickerRange) => {
    if (next.start && next.end) {
      choose({ from: dayOf(next.start), to: dayOf(next.end) });
      days.reveal(dayOf(next.end));
    } else if (next.start) setHalf(next.start);
    else choose(null);
  };

  return <Card title="Actions" tools={<DaysNav days={days} />}>
    <div className="proto-log">
      <Strip days={days} span={span} onSpan={choose} />
      {layout === 'c' && <Legend />}
      <div className="proto-choice">
        {layout === 'a' && <DatePicker mode="day-range" ariaLabel="Days" placeholder="All days" range={range} onRangeChange={onRange}
          min={isoOf(0)} max={isoOf(TODAY)} today={isoOf(TODAY)} />}
        <h3 ref={title} tabIndex={-1} className="proto-title proto-focus">
          <Crossfade value={layout === 'a' ? plural(total) : name} />
        </h3>
        {layout !== 'a' && <span className="proto-choice__count"><Crossfade value={plural(total)} /></span>}
        {span && <Button variant="ghost" size="sm" className="proto-choice__clear" onClick={clear}>Show all days</Button>}
      </div>
      {total === 0
        ? <EmptyState variant="no-matches" title={`No actions on ${name}`} sub=""
          actions={<Button variant="secondary" onClick={clear}>Show all days</Button>} />
        : <>
          <Timeline aria-label={`Actions, ${name}`} events={events.slice(0, PAGE * pages)} />
          <LoadMore shown={Math.min(events.length, PAGE * pages)} noun={['action', 'actions']} hasMore={events.length > PAGE * pages} onLoad={() => setPages(pages + 1)} />
        </>}
    </div>
  </Card>;
}

mount({
  title: 'Audit log',
  pathname: '/audit',
  layouts: [
    { value: 'a', label: 'A. Thin bars and a date field' },
    { value: 'b', label: 'B. Wide bars' },
    { value: 'c', label: 'C. Week columns' },
  ],
  states: [
    { value: 'all', label: 'All days' },
    { value: 'day', label: 'One day' },
    { value: 'range', label: 'A range of days' },
    { value: 'empty', label: 'A day with no actions' },
    { value: 'start', label: 'The start of the log' },
  ],
  render: (layout, state) => <Log layout={layout as StripLayout} state={state} />,
});
