import type { Meta, StoryObj } from '@storybook/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { LoadMore } from './LoadMore';
import { DataTable, type Column } from './DataTable';
import { Card } from './primitives/Card';
import { Badge } from './primitives/Badge';
import { useTableFilters } from '../../stories/_table-filters';

// Padded, not centred: a centred root takes the width of the table and scrolls the page sideways.
const meta: Meta = { id: 'react-loadmore', title: 'Components/Load more', parameters: { layout: 'padded' } };
export default meta;

// Fabricated support requests. The source gives 25 at a time and no total, as #969 describes.
const SIZE = 25;
const ALL = 87;
type Request = { name: string; subject: string; requester: string; status: 'Open' | 'Waiting' | 'Solved' };
const SUBJECTS = ['Invoice shows the wrong VAT rate', 'Cannot add a second user', 'Export to CSV stops at 1,000 rows',
  'Password reset email does not arrive', 'Change the billing address', 'Two charges for one month', 'API key expired early',
  'Report totals differ from the dashboard', 'Add a cost centre to old invoices', 'Remove a former employee'];
const PEOPLE = ['Mira Okafor', 'Jonas Weil', 'Lena Duarte', 'Tomas Rehn', 'Aiko Brandt', 'Sven Ilic', 'Nora Castell'];
const STATUSES: Request['status'][] = ['Open', 'Waiting', 'Open', 'Solved'];
const TONE = { Open: 'info', Waiting: 'warn', Solved: 'success' } as const;
const REQUESTS: Request[] = Array.from({ length: ALL }, (_, i) => ({
  name: `REQ-${4210 - i}`, subject: SUBJECTS[(i * 7) % SUBJECTS.length], requester: PEOPLE[(i * 3) % PEOPLE.length],
  status: STATUSES[i % STATUSES.length],
}));
const columns: Column<Request>[] = [
  { key: 'subject', label: 'Request', rowHeader: true },
  { key: 'name', label: 'Reference', cell: 'code', width: '10ch' },
  { key: 'requester', label: 'Requester', width: '16ch' },
  { key: 'status', label: 'Status', width: '10ch', render: (r) => <Badge variant={TONE[r.status]}>{r.status}</Badge> },
];
const noun = ['request', 'requests'] as const;
const FAILED = 'The next requests did not load.';

type Start = { count?: number; loading?: boolean; error?: string | null; auto?: boolean };

/** The list as a consumer wires it: the rows, the load and its error are the owner's state.
 *  The second load fails once, so the live stories also show Retry. */
function Requests({ count: first = SIZE, loading: busy = false, error: failed = null, auto = false }: Start) {
  const [count, setCount] = useState(first);
  const [loading, setLoading] = useState(busy);
  const [error, setError] = useState<string | null>(failed);
  const loads = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Each long table has its filter bar directly above it, in the small size of the rows under
  // it. why: guidelines/dense-tables.md
  const { bar, shown } = useTableFilters(REQUESTS, {
    search: 'Search requests', placeholder: 'Request or requester', label: 'Request filters', size: 'sm',
    text: (r) => `${r.subject} ${r.requester}`, facets: [{ id: 'status', label: 'Status', any: 'Any status', of: (r) => r.status }],
  });
  const load = useCallback(() => {
    if (loading) return;
    setLoading(true); setError(null);
    timer.current = setTimeout(() => {
      setLoading(false);
      loads.current += 1;
      if (loads.current === 2) { setError(FAILED); return; }
      setCount((c) => c + SIZE);
    }, 900);
  }, [loading]);
  const rows = shown.slice(0, count);
  return <div className="ui-card-stack">
    {bar}
    <Card>
      <DataTable columns={columns} rows={rows} loading={loading} selectable={false} caption="Support requests" scrollLabel="Support requests" empty="No requests match"
        pager={<LoadMore shown={rows.length} noun={noun} hasMore={count < shown.length} loading={loading} error={error} onLoad={load} auto={auto} />} />
    </Card>
  </div>;
}

// Load more: each press adds the next 25 under the rows.
export const Default: StoryObj = { render: () => <Requests /> };
// The states, as still pictures. They do not load.
export const Loading: StoryObj = { render: () => <Requests count={SIZE * 2} loading /> };
export const LoadError: StoryObj = { render: () => <Requests count={SIZE * 2} error={FAILED} /> };
export const End: StoryObj = { render: () => <Requests count={ALL} /> };
// The infinite list: a feed with nothing under it loads the next page when its end comes near
// the view. While it loads, only the busy dots show. An error stops it until Retry.
export const Infinite: StoryObj = { render: () => <Requests auto /> };
export const InfiniteLoading: StoryObj = { render: () => <Requests count={SIZE * 2} loading auto /> };
