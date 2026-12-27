import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { DataTable, sortTableRows, type Column, type TableSort } from './DataTable';
import { Badge } from './primitives/Badge';
import { Card } from './primitives/Card';
import { BusyRegion } from './Loading';
import { useTableFilters } from '../../stories/_table-filters';

type Row = { name: string; status: string; clicks: number };
const rows: Row[] = [
  { name: 'Nutra — DE push', status: 'live', clicks: 48210 },
  { name: 'Sweeps — BR pop', status: 'live', clicks: 91032 },
  { name: 'Dating — FR native', status: 'paused', clicks: 33890 },
  { name: 'Crypto — global', status: 'paused', clicks: 60112 },
  { name: 'Ecom — UK shopping', status: 'live', clicks: 8830 },
];
// A server's worth of campaigns: 120 rows, so the pager's 25, 50 and 100 each leave
// more than one page. Fabricated: 8 verticals × 5 geos × 3 channels.
const VERTICALS = ['Nutra', 'Sweeps', 'Dating', 'Crypto', 'Ecom', 'Finance', 'Gaming', 'Travel'];
const GEOS = ['DE', 'BR', 'FR', 'UK', 'US'];
const CHANNELS = ['push', 'pop', 'native'];
const serverRows: Row[] = VERTICALS.flatMap((vertical, v) => GEOS.flatMap((geo, g) => CHANNELS.map((channel, c) => {
  const i = (v * GEOS.length + g) * CHANNELS.length + c;
  return { name: `${vertical} — ${geo} ${channel}`, status: i % 4 === 3 ? 'paused' : 'live', clicks: 1200 + (i * 7919) % 96000 };
})));
const TONE: Record<string, string> = { live: 'live', paused: 'warn' };
const columns: Column<Row>[] = [
  { key: 'name', label: 'Campaign', sortable: true },
  { key: 'status', label: 'Status', render: (r) => <Badge variant={TONE[r.status]}>{r.status}</Badge> },
  { key: 'clicks', label: 'Clicks', num: true, sortable: true, render: (r) => r.clicks.toLocaleString() },
];

// Each long table has its filter bar directly above it. why: guidelines/dense-tables.md
const useCampaignFilters = <R extends Row>(list: R[]) => useTableFilters(list, {
  search: 'Search campaigns', placeholder: 'Campaign', label: 'Campaign filters', text: (r) => r.name,
  facets: [{ id: 'status', label: 'Status', any: 'Any status', of: (r) => r.status }],
});

const meta: Meta<typeof DataTable> = { id: 'react-datatable', title: 'Components/DataTable', component: DataTable as never };
export default meta;

// The campaign name opens the campaign. One linked cell, so a DataTable surface shows the
// kit's focus ring on a cell link (#510); the rest of the stories keep plain names.
const linkedColumns: Column<Row>[] = [
  { ...columns[0], render: (r) => <a href={`#${encodeURIComponent(r.name)}`}>{r.name}</a> },
  ...columns.slice(1),
];

// A centred canvas sizes the story to its widest row, so a bar and its table
// would push a phone page sideways. Padded gives them the view's width.
const FULL_WIDTH = { layout: 'padded' };

export const Playground: StoryObj = {
  parameters: FULL_WIDTH,
  render: () => {
    const [sel, setSel] = useState<Set<string>>(new Set());
    const { bar, shown } = useCampaignFilters(rows);
    return <div className="ui-card-stack">
      {bar}
      <Card><DataTable columns={linkedColumns} rows={shown} pageSize={3} selected={sel} empty="No campaigns match"
        onToggle={(n) => setSel((s) => { const x = new Set(s); x.has(n) ? x.delete(n) : x.add(n); return x; })}
        onTogglePage={(ns) => setSel((s) => {
          const x = new Set(s); const all = ns.every((n) => x.has(n));
          ns.forEach((n) => all ? x.delete(n) : x.add(n)); return x;
        })} /></Card>
    </div>;
  },
};


export const SharedOrder: StoryObj = {
  parameters: FULL_WIDTH,
  render: function Render() {
    const [sort, setSort] = useState<TableSort<Row>>({ key: 'clicks', dir: -1 });
    const { bar, shown } = useCampaignFilters(rows);
    return <div className="ui-card-stack">
      {bar}
      {/* pager={false}, not pageSize={rows.length}. The second is the workaround
          this release exists to retire, and it would read as the recommendation
          sitting in the kit's own story. */}
      <Card><DataTable columns={columns} rows={shown} pager={false} selectable={false} empty="No campaigns match"
        sort={sort} onSortChange={setSort} /></Card>
      <section className="ui-card" aria-label="Same rows as a list">
        <ol>{sortTableRows(shown, sort).map(row => <li key={row.name}>{row.name}</li>)}</ol>
      </section>
    </div>;
  },
};

export const ServerPaged: StoryObj = {
  parameters: FULL_WIDTH,
  render: function Render() {
    // Stands in for a server: the page is the owner's, the table renders the
    // rows it is handed and states the range from `total`.
    const [page, setPage] = useState(1);
    const [size, setSize] = useState(100);
    const [loading, setLoading] = useState(false);
    // The sort is CONTROLLED, which is what the readme tells a server-paged
    // surface to do. A constant sort with a no-op handler compiles and looks
    // right, and then every header press asks for page 1 again for a sort that
    // never changed. The table itself asks for page 1 through onPageChange on a
    // real sort change, so the handler here only records the sort.
    const [sort, setSort] = useState<TableSort<Row>>({ key: 'clicks', dir: -1 });
    // The server orders and slices; this stands in for both, so the rows handed
    // over are already the page and the table divides them no further.
    const { bar, shown } = useCampaignFilters(serverRows);
    // A filter that leaves fewer pages than the one on screen lands on the last page.
    const at = Math.min(page, Math.max(1, Math.ceil(shown.length / size)));
    const fetched = sortTableRows(shown, sort).slice((at - 1) * size, at * size);
    const turn = (next: number, nextSize = size) => {
      setLoading(true);
      setPage(next);
      setSize(nextSize);
      setTimeout(() => setLoading(false), 400);
    };
    // On the card, the way the vanilla Table gallery renders every table: the pager's
    // size select is a field, and `.ui-card` is also what declares the table's
    // --table-bg. On the page ground the select had only its edge to be seen by.
    // react/src/field-ground.test.tsx holds it here.
    return <div className="ui-card-stack">
      {bar}
      <Card>
        <DataTable columns={columns} rows={fetched} selectable={false} empty="No campaigns match"
          sort={sort} onSortChange={setSort}
          page={at} total={shown.length} pageSize={size} pageSizes={[25, 50, 100]}
          loading={loading} onPageChange={turn} onPageSizeChange={(s) => turn(1, s)} scrollOnPageChange focusAfterAction />
      </Card>
    </div>;
  },
};

export const NoPager: StoryObj = {
  parameters: FULL_WIDTH,
  render: function Render() {
    const { bar, shown } = useCampaignFilters(rows);
    // A surface that pages elsewhere on the screen asks for no pager at all. The
    // table then shows every row that it gets, so pageSize={2} cuts nothing here
    // (#969). Take pager={false} off and a three-page strip appears.
    return <div className="ui-card-stack">
      {bar}
      <Card><DataTable columns={columns} rows={shown} pageSize={2} selectable={false} pager={false} empty="No campaigns match" /></Card>
    </div>;
  },
};

// The pinned identity column is capped from 561px to 720px (#500), and the first column is
// the one that can be sortable and long at the same time. The label gives way; the
// caret does not, because the direction has no other visible signal.
// The name opens the campaign and is all the cell holds, so the cell is marked and the
// link fills it — the composition the cap has to cut, which no story carried. #513
const pinnedColumns: Column<Row>[] = [
  { key: 'name', label: 'Campaign and registered trading name', sortable: true, linked: true,
    render: (r) => <a href={`#${encodeURIComponent(r.name)}`}>{r.name}</a> },
  ...columns.slice(1),
];
// The last name is longer than the cap, so the ellipsis is in the frame rather than
// only in the gate; the rest fit the column at 390 and are left as they are.
const pinnedRows: Row[] = [
  ...rows,
  { name: 'Sweeps — BR pop, seasonal retargeting and lookalikes', status: 'live', clicks: 12408 },
];

export const PinnedSortable: StoryObj = {
  render: function Render() {
    const { bar, shown } = useCampaignFilters(pinnedRows);
    return <div className="ui-card-stack" style={{ maxWidth: 'var(--panel-lg)' }}>
      {bar}
      <div className="ui-card">
        <DataTable columns={pinnedColumns} rows={shown} selectable={false} pager={false} empty="No campaigns match"
          density="compact" stickyHeader pinnedIdentity scrollLabel="Campaigns" />
      </div>
    </div>;
  },
};

// Set widths hold while the rows load again, so Try again does not move the columns.
// The empty table and the loaded one share their column edges. #832
const sizedColumns: Column<Row>[] = [
  { ...columns[0], cell: 'title' }, { ...columns[1], width: '10ch' }, { ...columns[2], width: '10ch' },
];
export const SetWidths: StoryObj = {
  parameters: FULL_WIDTH,
  render: () => <div className="ui-card-stack">
    {/* No filter bar: the story compares column edges, not a long list. why: guidelines/dense-tables.md#give-a-long-table-its-filter-bar */}
    <Card title="Loading again"><DataTable columns={sizedColumns} rows={[]} loading selectable={false} pager={false} empty="Loading campaigns" /></Card>
    {/* No filter bar: five rows, all on view. why: guidelines/dense-tables.md#give-a-long-table-its-filter-bar */}
    <Card title="Loaded"><DataTable columns={sizedColumns} rows={rows} selectable={false} pager={false} /></Card>
  </div>,
};

type Note = { name: string; brief: string; review: string; clicks: number };
const notes: Note[] = [
  { name: 'Nutra — DE push', brief: 'Push the spring offer to returning buyers in the north.', review: 'The landing page loads slowly on older phones. Check the image sizes.', clicks: 48210 },
  { name: 'Sweeps — BR pop', brief: 'Test two prize pages against the current one for a week.', review: 'The second prize page wins on sign-ups. Keep it for the next round.', clicks: 91032 },
  { name: 'Dating — FR native', brief: 'Move the budget from the weekend to weekday evenings.', review: 'Weekday evenings bring more replies. The cost per reply stays the same.', clicks: 33890 },
];
const noteColumns: Column<Note>[] = [
  { key: 'name', label: 'Campaign', cell: 'title' },
  { key: 'brief', label: 'Brief', cell: 'long' },
  { key: 'review', label: 'Review', cell: 'long' },
  { key: 'clicks', label: 'Clicks', num: true, width: '10ch', render: (r) => r.clicks.toLocaleString() },
];
export const ScrollFrame: StoryObj = {
  parameters: FULL_WIDTH,
  render: function Render() {
    const { bar, shown } = useTableFilters(notes, { search: 'Search notes', placeholder: 'Campaign or note', label: 'Note filters', text: (r) => `${r.name} ${r.brief} ${r.review}`, facets: [] });
    return <div className="ui-card-stack">
      {bar}
      <Card title="Campaign notes">
        <BusyRegion busy={false} message="Notes loaded">
          <DataTable columns={noteColumns} rows={shown} selectable={false} pager={false} empty="No notes match" scroll scrollLabel="Campaign notes" />
        </BusyRegion>
      </Card>
    </div>;
  },
};

export const LongFrame: StoryObj = {
  parameters: FULL_WIDTH,
  render: function Render() {
    const { bar, shown } = useCampaignFilters(serverRows.slice(0, 40));
    return <div className="ui-card-stack">
      {bar}
      <div className="ui-card">
        <DataTable columns={columns} rows={shown} selectable={false} pager={false} empty="No campaigns match" pinnedIdentity scrollLabel="Campaigns" />
      </div>
    </div>;
  },
};

const stateRows = serverRows.slice(0, 6);
const rowStates: Record<string, 'current' | 'target'> = {
  [stateRows[2].name]: 'current', [stateRows[3].name]: 'current', [stateRows[4].name]: 'target', [stateRows[5].name]: 'target',
};
const STATE_LOOKS = [
  { title: 'Row table', look: { scrollLabel: 'Campaigns, row table' } },
  { title: 'Dense table', look: { density: 'dense' as const, scrollLabel: 'Campaigns, dense' } },
  { title: 'Zebra table', look: { zebra: true, scrollLabel: 'Campaigns, zebra' } },
  { title: 'Pinned table', look: { pinnedIdentity: true, scrollLabel: 'Campaigns, pinned' } },
  { title: 'Flat card', look: { elevation: 'flat' as const, scrollLabel: 'Campaigns, flat card' } },
];
function StateTable({ title, look, shown }: { title: string; look: { density?: 'dense'; zebra?: boolean; pinnedIdentity?: boolean; elevation?: 'flat'; scrollLabel?: string }; shown: Row[] }) {
  const { elevation, ...tableLook } = look;
  const [sel, setSel] = useState(() => new Set([stateRows[1].name, stateRows[3].name, stateRows[5].name]));
  const flip = (names: string[]) => setSel((s) => {
    const next = new Set(s);
    const on = !names.every((n) => s.has(n));
    for (const n of names) if (on) next.add(n); else next.delete(n);
    return next;
  });
  return <Card title={title} elevation={elevation}>
    <DataTable columns={columns} rows={shown} pager={false} empty="No campaigns match" selected={sel}
      onToggle={(name) => flip([name])} onTogglePage={flip} rowState={(r) => rowStates[r.name]} {...tableLook} />
  </Card>;
}

export const RowStates: StoryObj = {
  parameters: { ...FULL_WIDTH, docs: { description: { story: 'The six rows: the first row, a checked row, a current row, a checked current row, a target row and a checked target last row.' } } },
  render: function Render() {
    const { bar, shown } = useCampaignFilters(stateRows);
    return <div className="ui-card-stack">
      {bar}
      {STATE_LOOKS.map(({ title, look }) => <StateTable key={title} title={title} look={look} shown={shown} />)}
    </div>;
  },
};
