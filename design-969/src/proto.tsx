import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell } from '../../react/src/AppShell';
import { DataTable, type Column } from '../../react/src/DataTable';
import { Card } from '../../react/src/primitives/Card';
import { Badge } from '../../react/src/primitives/Badge';
import { Segmented } from '../../react/src/Segmented';
import { Checkbox } from '../../react/src/Checkbox';
import { LoadMore } from './LoadMore';

// Design prototype for #969. All data is fabricated. The source gives 25 requests at a
// time and no total, as the issue describes. PATTERN is set at build time.
declare const PATTERN: 'more' | 'infinite';
const AUTO = PATTERN === 'infinite';
const SIZE = 25;
const ALL = 87;

type Request = { name: string; subject: string; requester: string; status: 'Open' | 'Waiting' | 'Solved'; updated: string };
const SUBJECTS = ['Invoice shows the wrong VAT rate', 'Cannot add a second user', 'Export to CSV stops at 1,000 rows',
  'Password reset email does not arrive', 'Change the billing address', 'Two charges for one month', 'API key expired early',
  'Report totals differ from the dashboard', 'Add a cost centre to old invoices', 'Remove a former employee'];
const PEOPLE = ['Mira Okafor', 'Jonas Weil', 'Lena Duarte', 'Tomas Rehn', 'Aiko Brandt', 'Sven Ilic', 'Nora Castell'];
const STATUSES: Request['status'][] = ['Open', 'Waiting', 'Open', 'Solved'];
const TONE = { Open: 'info', Waiting: 'warn', Solved: 'success' } as const;
const day = (i: number) => new Date(Date.UTC(2026, 11, 2) - Math.floor(i / 3) * 86_400_000)
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const REQUESTS: Request[] = Array.from({ length: ALL }, (_, i) => ({
  name: `REQ-${4210 - i}`, subject: SUBJECTS[(i * 7) % SUBJECTS.length], requester: PEOPLE[(i * 3) % PEOPLE.length],
  status: STATUSES[i % STATUSES.length], updated: day(i),
}));

const columns: Column<Request>[] = [
  { key: 'subject', label: 'Request', cell: 'title', rowHeader: true, linked: true, render: (r) => <a href={`#${r.name}`}>{r.subject}</a> },
  { key: 'name', label: 'Reference', cell: 'code', width: '10ch' },
  { key: 'requester', label: 'Requester', width: '16ch' },
  { key: 'status', label: 'Status', width: '10ch', render: (r) => <Badge variant={TONE[r.status]}>{r.status}</Badge> },
  { key: 'updated', label: 'Updated', width: '8ch' },
];
const NAV = [
  { href: '/home', label: 'Home', icon: 'home' },
  { href: '/support', label: 'Support', icon: 'circleCheck' },
  { href: '/invoices', label: 'Invoices', icon: 'doc' },
  { href: '/reports', label: 'Reports', icon: 'chart' },
];

type Shown = 'live' | 'idle' | 'loading' | 'error' | 'end';
type Layout = 'row' | 'centre' | 'head';
const hash = () => new URLSearchParams(window.location.hash.slice(1));
const LAYOUTS: Layout[] = ['row', 'centre', 'head'];

function Page() {
  const [layout, setLayout] = useState<Layout>(() => (LAYOUTS.find((l) => l === hash().get('v')) ?? 'row'));
  const [shownState, setShownState] = useState<Shown>(() => (hash().get('s') as Shown) || 'live');
  const [count, setCount] = useState(SIZE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failNext, setFailNext] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  // A fixed state for review pictures: the infinite list does not load by itself in it.
  // Live runs the real loop.
  useEffect(() => {
    clearTimeout(timer.current);
    const fixed = { live: [SIZE, false, null], idle: [SIZE * 2, false, null], loading: [SIZE * 2, true, null],
      error: [SIZE * 2, false, 'The next requests did not load.'], end: [ALL, false, null] } as const;
    const [n, busy, err] = fixed[shownState];
    setCount(n); setLoading(busy); setError(err);
    window.history.replaceState(null, '', `#v=${layout}&s=${shownState}`);
  }, [shownState]);
  useEffect(() => { window.history.replaceState(null, '', `#v=${layout}&s=${shownState}`); }, [layout]);

  const load = useCallback(() => {
    if (loading) return;
    setLoading(true); setError(null);
    timer.current = setTimeout(() => {
      setLoading(false);
      if (failNext) { setFailNext(false); setError('The next requests did not load.'); return; }
      setCount((c) => Math.min(ALL, c + SIZE));
    }, 900);
  }, [loading, failNext]);

  const rows = REQUESTS.slice(0, count);
  const hasMore = count < ALL;
  const noun = ['request', 'requests'] as const;
  const more = <LoadMore shown={count} noun={noun} hasMore={hasMore} loading={loading} error={error} onLoad={load}
    auto={AUTO && shownState === 'live'} layout={layout} />;

  return <AppShell layout="topbar" width="wide" title="Support requests" pathname="/support" sections={NAV}
    account={{ name: 'Demo User', email: 'demo@example.com' }} onSignOut={() => {}}
    renderLink={(_, linkProps) => <a {...linkProps} href="#" />}>
    <div className="proto-stack">
      <Card>
        <div className="proto-controls" aria-label="Prototype controls" role="group">
          <Segmented label="Variant" size="sm" value={layout} onChange={(v) => setLayout(v as Layout)}
            options={[{ value: 'row', label: 'A' }, { value: 'centre', label: 'B' }, { value: 'head', label: 'C' }]} />
          <Segmented label="State" size="sm" value={shownState} onChange={(v) => setShownState(v as Shown)}
            options={['live', 'idle', 'loading', 'error', 'end'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} />
          <Checkbox label="Fail the next load" checked={failNext} onChange={(e) => setFailNext(e.currentTarget.checked)} />
        </div>
      </Card>
      {layout === 'head'
        ? <p className="ui-pager__status proto-count" aria-live="polite" aria-atomic="true">{`${count} requests`}</p> : null}
      <Card>
        <DataTable columns={columns} rows={rows} selectable={false} pager={false} pageSize={ALL} caption="Support requests"
          scrollLabel="Support requests" />
        {/* Where DataTable puts its own pager: the proposal lets DataTable take this part in its pager slot. */}
        <div className="rx-table-pager">{more}</div>
      </Card>
    </div>
  </AppShell>;
}

createRoot(document.getElementById('root')!).render(<Page />);
