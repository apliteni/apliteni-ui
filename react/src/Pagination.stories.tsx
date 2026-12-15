import type { Meta, StoryObj } from '@storybook/react';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Pagination } from './Pagination';
import { DataTable, type Column } from './DataTable';
import { Card } from './primitives/Card';
import { SearchField } from './SearchField';
import { PAGE_SIZES, DEFAULT_PAGE_SIZE } from '@apliteni/apliteni-ui';

const meta: Meta = { id: 'react-pagination', title: 'Components/Pagination' };
export default meta;

const TOTAL = 4812;

// The strip sits on the card, the way the vanilla gallery has rendered it since #556
// and the way a pager ships — under the table it pages, inside that table's surface.
// The pager carries a size select and a jump input, both of which paint --surface and
// so have only an edge to be seen by. react/src/field-ground.test.tsx holds them here.
const onCard = (strip: ReactNode) => <Card>{strip}</Card>;

/** The strip as a consumer wires it: the page and the size are the owner's state. */
function Pager(props: { variant?: 'steps' | 'numbered' | 'jump'; sizes?: number[] | null; loading?: boolean }) {
  const [page, setPage] = useState(24);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  return onCard(
    <Pagination page={page} pageSize={size} total={TOTAL} totalLabel="Transactions" variant={props.variant}
      pageSizes={props.sizes ?? null} loading={props.loading}
      onPageChange={setPage}
      onPageSizeChange={(next) => { setSize(next); setPage(1); }} />,
  );
}

// steps is the default: the three variants are all here, and only the default is settled.
// #953: the steps are First, Previous and Next as circular glyphs, with no rows select. The
// status is the total and the noun the consumer gives, and a screen reader also hears the page.
export const Steps: StoryObj = { render: () => <Pager /> };
// A consumer that gives page sizes still gets the rows select.
export const StepsWithSizes: StoryObj = { render: () => <Pager sizes={PAGE_SIZES} /> };
export const Numbered: StoryObj = { render: () => <Pager variant="numbered" /> };
export const Jump: StoryObj = { render: () => <Pager variant="jump" sizes={PAGE_SIZES} /> };

export const UnknownTotal: StoryObj = {
  render: function Render() {
    // An API that cannot count what it has not fetched: Prev and Next, and no
    // control claiming a last page.
    const [page, setPage] = useState(3);
    return onCard(<Pagination page={page} total={null} hasMore={page < 5} totalLabel="Transactions" onPageChange={setPage} />);
  },
};

export const Loading: StoryObj = { render: () => <Pager sizes={PAGE_SIZES} loading /> };

export const SinglePage: StoryObj = {
  render: () => onCard(
    // One page of content keeps its row count and the size control, and nothing
    // else. Offered no size, this renders nothing at all.
    <Pagination page={1} pageSize={100} total={12} totalLabel="Transactions" pageSizes={PAGE_SIZES}
      onPageSizeChange={() => {}} />,
  ),
};

type Payment = { name: string; payee: string; amount: number };
const PAYMENTS: Payment[] = Array.from({ length: 120 }, (_, i) => ({
  name: `PAY-${String(i + 1).padStart(4, '0')}`,
  payee: ['Northwind Ltd', 'Contoso GmbH', 'Fabrikam SL', 'Tailspin Oy'][i % 4],
  amount: 120 + ((i * 7919) % 4800),
}));
const paymentColumns: Column<Payment>[] = [
  { key: 'name', label: 'Payment' },
  { key: 'payee', label: 'Payee' },
  { key: 'amount', label: 'Amount', num: true, render: (r) => `€${r.amount.toLocaleString('en-US')}` },
];

// #953: a page change brings the start of the table back into view, so the reader who
// pressed Next at the foot of a long page meets the first new row. #904: the rows select
// stands on the pager's one row, so the walk reads that row under a real table.
function PaymentLedger() {
  const [query, setQuery] = useState('');
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  const shown = PAYMENTS.filter((p) => `${p.name} ${p.payee}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <Card>
    <div className="ui-filter-bar"><SearchField ariaLabel="Filter payments" value={query} onChange={(e) => setQuery(e.currentTarget.value)} /></div>
    <DataTable columns={paymentColumns} rows={shown} selectable={false} pageSize={size}
      pageSizes={PAGE_SIZES} onPageSizeChange={setSize}
      pagerLabel="Payment pages" pagerTotalLabel="Payments" scrollOnPageChange />
  </Card>;
}
export const ScrollToTable: StoryObj = {
  parameters: { layout: 'padded' },
  render: () => <PaymentLedger />,
};

export const LoadingScrollToTable: StoryObj = {
  parameters: { layout: 'padded' },
  render: function Render() {
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const start = useRef<HTMLDivElement>(null);
    const size = 50;
    const shown = PAYMENTS.filter((p) => `${p.name} ${p.payee}`.toLowerCase().includes(query.trim().toLowerCase()));
    const at = Math.min(page, Math.max(1, Math.ceil(shown.length / size)));
    const turn = (next: number) => {
      setLoading(true);
      setPage(next);
      setTimeout(() => setLoading(false), 400);
    };
    return <Card>
      <div className="ui-filter-bar" ref={start}><SearchField ariaLabel="Filter payments" value={query} onChange={(e) => { setQuery(e.currentTarget.value); setPage(1); }} /></div>
      <DataTable columns={paymentColumns} rows={shown.slice((at - 1) * size, at * size)} selectable={false}
        pager={<Pagination page={at} pageSize={size} total={shown.length} totalLabel="Payments" loading={loading}
          onPageChange={turn} scrollOnPageChange={start} focusAfterAction />} />
    </Card>;
  },
};
