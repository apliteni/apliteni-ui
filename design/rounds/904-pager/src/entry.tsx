// DESIGN ROUND for issue 904, not for merge. A Transactions page with the kit's own DataTable
// and its steps pager. The page stands in for a server: row `i` of the whole result is a
// function of `i`, so a page turn reads the next rows. Every record is fabricated.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@apliteni/apliteni-ui/css';
import { AppShell } from '../../../../react/src/AppShell';
import { DataTable, type Column, type TableSort } from '../../../../react/src/DataTable';
import './proposal.css';

const NAV = ['Overview', 'Transactions', 'Accounts', 'Reports'];
const ICONS = ['grid', 'table', 'wallet', 'chart'];
const SIZES = [25, 50, 100];
const WHAT = ['Invoice', 'Office rent', 'Cloud hosting', 'Software licences', 'Equipment', 'Travel', 'Insurance', 'Payroll'];
// A page turn waits this long for its rows. It stands in for the network, so that the busy
// state shows. It is a test value, not a motion token.
const WAIT = 450;

type Row = { name: string; date: string; description: string; account: string; amount: number };
const rowAt = (i: number): Row => {
  const what = WHAT[(i * 5) % WHAT.length];
  const income = what === 'Invoice';
  const date = new Date(Date.UTC(2026, 10, 26) - Math.floor(i / 3) * 86_400_000).toISOString().slice(0, 10);
  const amount = income ? 12_000 + ((i * 7919) % 90_000) : -(240 + ((i * 3571) % 4_800));
  return { name: `${i}`, date, description: income ? `Invoice ${1_300_000 - i}` : what, account: income || what === 'Payroll' ? 'Operating' : 'Card', amount };
};

const money = (n: number) => `${n < 0 ? '−' : '+'}€${Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`;
const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
// Only the date sorts. The server order is the date, so the other direction is the same
// rows from the far end.
const COLUMNS: Column<Row>[] = [
  { key: 'date', label: 'Date', sortable: true, render: row => day(row.date) },
  { key: 'description', label: 'Description', cell: 'title' },
  { key: 'account', label: 'Account' },
  { key: 'amount', label: 'Amount', num: true, render: row => money(row.amount) },
];

// The address after `#` is `<line>-<state>`. `today` draws the kit as it is, for the compare.
type Line = 'line' | 'rule' | 'today';
type State = { line: Line; page: number; total: number; loading: boolean };
const PRESETS: Record<string, Omit<State, 'line'>> = {
  middle: { page: 24, total: 4808, loading: false },
  first: { page: 1, total: 4808, loading: false },
  // The last page has 8 rows, so the table ends above the frame's edge.
  last: { page: 49, total: 4808, loading: false },
  loading: { page: 24, total: 4808, loading: true },
  'one-page': { page: 1, total: 9, loading: false },
  'long-count': { page: 24, total: 1_204_808, loading: false },
};
const readState = (): State => {
  const [line, ...rest] = window.location.hash.slice(1).split('-');
  return { line: line === 'rule' || line === 'today' ? line : 'line', ...(PRESETS[rest.join('-')] ?? PRESETS.middle) };
};

function Transactions({ start }: { start: State }) {
  const [page, setPage] = useState(start.page);
  const [size, setSize] = useState(100);
  const [loading, setLoading] = useState(start.loading);
  const [sort, setSort] = useState<TableSort<Row>>({ key: 'date', dir: -1 });
  const frame = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  // The state opens with the pager in view. On a short screen it is below the first view.
  useEffect(() => { frame.current?.querySelector('.rx-table-pager')?.scrollIntoView({ block: 'end' }); }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const later = (apply: () => void) => {
    setLoading(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { apply(); setLoading(false); }, WAIT);
  };
  const last = Math.max(1, Math.ceil(start.total / size));
  const at = Math.min(page, last);
  const from = (at - 1) * size;
  const rows = Array.from({ length: Math.min(size, start.total - from) },
    (_, i) => rowAt(sort.dir === -1 ? from + i : start.total - 1 - from - i));
  return <AppShell word="Finance" title="Transactions" width="wide" pathname="/transactions"
    sections={NAV.map((label, i) => ({ href: `/${label.toLowerCase()}`, label, icon: ICONS[i] }))}
    account={{ name: 'Ada Lovelace', email: 'ada@example.com' }} onSignOut={() => {}}>
    <div ref={frame}>
      <DataTable caption="Transactions" scrollLabel="Transactions" columns={COLUMNS} rows={rows} selectable={false}
        pinnedIdentity="description" stickyHeader sort={sort} onSortChange={next => later(() => { setSort(next); setPage(1); })}
        page={at} total={start.total} pageSize={size} pageSizes={SIZES} loading={loading}
        pagerLabel="Transaction pages" pagerTotalLabel="Transactions"
        onPageChange={next => later(() => setPage(next))} onPageSizeChange={next => later(() => { setSize(next); setPage(1); })} />
    </div>
  </AppShell>;
}

function App() {
  const [state, setState] = useState(readState);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const onHash = () => { setState(readState()); setTurn(n => n + 1); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => { document.documentElement.dataset.pager = state.line; }, [state.line]);
  return <Transactions key={turn} start={state} />;
}

// The frame that shows this page sets `data-theme` on the root. The shell's theme menu reads
// `data-theme-choice`, so the choice follows the root, and the shell never sets a theme of
// its own over the frame's.
const root = document.documentElement;
const follow = () => {
  const theme = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  if (root.getAttribute('data-theme-choice') !== theme) root.setAttribute('data-theme-choice', theme);
};
follow();
new MutationObserver(follow).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
// A shell link has no page to open here, and a jump would leave the state.
document.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('a[href]')) event.preventDefault();
});

createRoot(document.getElementById('root')!).render(<App />);
