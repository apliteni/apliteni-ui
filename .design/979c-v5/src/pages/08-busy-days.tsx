import '../days.css';
import { useMemo, useState } from 'react';
import { Button, Card, DatePicker, EmptyState, LoadMore, Segmented, Timeline, type DatePickerRange } from '../../../../react/src';
import { Bar, ListChip } from '../filters';
import { dayOf, EVENTS, isoOf, longDay, ME, monthName, shortDay, TODAY, yearOf, type LogEvent } from '../days';
import { mount, Page, useVariant } from '../shared';
import { Strip, useDays, type Span } from '../strip';

const PAGE = 12;
const KINDS: Record<string, string> = { 'Actions of people': 'person', 'Actions of rules': 'rule', Reversals: 'reversal' };
const SCOPES = [{ label: 'Whole company', value: 'all' }, { label: 'Personal', value: 'own' }];
const groupOf = (day: number) => (day > TODAY - 7 ? 'This week' : `${monthName(day)} ${yearOf(day)}`);

function App() {
  useVariant();
  const [scope, setScope] = useState('all');
  const [kind, setKind] = useState('');
  const [span, setSpan] = useState<Span | null>(null);
  const [half, setHalf] = useState<string | null>(null);
  const [pages, setPages] = useState(1);
  const days = useDays();
  const byDay = useMemo(() => EVENTS.map(list => list.filter(event => (scope === 'all' || event.actor === ME) && (!kind || event.kind === KINDS[kind]))
    .map(event => (scope === 'own' ? { ...event, actor: 'You' } : event))), [scope, kind]);
  const counts = byDay.map(list => list.length);
  const events = useMemo(() => byDay.slice(span?.from ?? 0, (span?.to ?? TODAY) + 1).flat().reverse(), [byDay, span]);
  const oneDay = span != null && span.from === span.to;
  const choose = (next: Span | null) => { setSpan(next); setHalf(null); setPages(1); };
  const clear = () => { choose(null); setKind(''); };
  const range: DatePickerRange = half ? { start: half, end: null } : span ? { start: isoOf(span.from), end: isoOf(span.to) } : { start: null, end: null };
  const onRange = (next: DatePickerRange) => {
    if (next.start && next.end) {
      choose({ from: dayOf(next.start), to: dayOf(next.end) });
      days.reveal(dayOf(next.end));
    } else if (next.start) setHalf(next.start);
    else choose(null);
  };
  const shown = events.slice(0, PAGE * pages);
  const groups: { title: string; events: LogEvent[] }[] = [];
  for (const event of shown) {
    const title = oneDay ? longDay(event.day) : groupOf(event.day);
    if (groups.at(-1)?.title !== title) groups.push({ title, events: [] });
    groups.at(-1)!.events.push({ ...event, timestamp: oneDay ? event.time : shortDay(event.day) });
  }
  return <Page title="Activity log" tools={<Button variant="secondary" size="sm" icon="download">Export</Button>}>
    <div className="ui-toolbar">
      <Segmented label="Whose actions" size="sm" options={SCOPES} value={scope} onChange={value => { setScope(value); setPages(1); }} />
      <span className="ui-toolbar__sep" aria-hidden="true" />
      <DatePicker mode="day-range" size="sm" ariaLabel="Days" placeholder="All days" range={range} onRangeChange={onRange} min={isoOf(0)} max={isoOf(TODAY)} today={isoOf(TODAY)} />
      <Bar filled={span != null || kind !== ''} onClear={clear}>
        <ListChip id="kind" label="Kind" values={Object.keys(KINDS)} value={kind} onChange={value => { setKind(value); setPages(1); }} />
      </Bar>
    </div>
    <Strip days={days} counts={counts} span={span} onSpan={choose} />
    {events.length === 0
      ? <EmptyState variant="no-matches" title="No actions in this time" sub="Choose other days or another kind."
        actions={<Button variant="secondary" size="sm" onClick={() => choose(null)}>Show all days</Button>} />
      : <>
        {groups.map(group => <Card key={group.title} title={group.title} elevation="flat"><Timeline aria-label={`Actions, ${group.title}`} events={group.events} /></Card>)}
        <LoadMore shown={shown.length} noun={['action', 'actions']} hasMore={events.length > shown.length} onLoad={() => setPages(pages + 1)} />
      </>}
  </Page>;
}

mount(App);
