// The steps pager's status (#953): the total and the noun a consumer gives, with the page for a
// screen reader. The numbered and jump pagers keep the row range. This reads the DOM in JSDOM.
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach } from 'vitest';
import { PAGE_SIZES } from '@apliteni/apliteni-ui';
import { Pagination, type PaginationProps } from './Pagination';

afterEach(cleanup);

it('counts the whole result in the steps pager and gives a screen reader the page (#953)', () => {
  const status = (opts: PaginationProps) => {
    const nav = render(<Pagination {...opts} />).container.querySelector('nav')!;
    const p = nav.querySelector('.ui-pager__status')!;
    const said = [p.querySelector('.ui-crossfade')?.textContent, p.querySelector('.ui-sr')?.textContent ?? null];
    cleanup();
    return said;
  };
  expect(status({ page: 24, pageSize: 100, total: 4812 })).toEqual(['4,812 rows', ', page 24 of 49']);
  expect(status({ page: 24, pageSize: 100, total: 4812, totalLabel: 'Transactions' }))
    .toEqual(['4,812 Transactions', ', page 24 of 49']);
  // The pair gives the noun for one, so a result of one row reads as one.
  const pair = ['transaction', 'transactions'] as const;
  expect(status({ page: 1, pageSize: 100, total: 1, pageSizes: PAGE_SIZES, totalLabel: pair }))
    .toEqual(['1 transaction', ', page 1 of 1']);
  expect(status({ page: 2, pageSize: 2, total: 3, totalLabel: pair })).toEqual(['3 transactions', ', page 2 of 2']);
  // Nothing found has no page to name.
  expect(status({ page: 1, pageSize: 10, total: 0, pageSizes: PAGE_SIZES, totalLabel: 'Transactions' }))
    .toEqual(['0 Transactions', null]);
  // A total nobody knows has no count: the page is the whole status, as before.
  expect(status({ page: 3, total: null, hasMore: true, totalLabel: 'Transactions' })).toEqual(['Page 3', null]);
  // The numbered and jump pagers keep the row range and take no noun.
  for (const variant of ['numbered', 'jump'] as const) {
    expect(status({ page: 24, pageSize: 100, total: 4812, totalLabel: 'Transactions', variant }))
      .toEqual(['2,301–2,400 of 4,812', null]);
  }
});

it('announces the new page once when a step turns it (#953)', async () => {
  function Owned() {
    const [page, setPage] = useState(24);
    return <Pagination page={page} pageSize={100} total={4812} totalLabel="Transactions" onPageChange={setPage} />;
  }
  const { container } = render(<Owned />);
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  const live = container.querySelectorAll('[aria-live]');
  expect(live).toHaveLength(1);
  expect(live[0].textContent).toBe('4,812 Transactions, page 25 of 49');
});


it('shows a loading status until the requested page arrives', () => {
  const { rerender } = render(<Pagination total={80} pageSize={20} loading />);
  expect(document.querySelector('.ui-pager__status .ui-crossfade')).toHaveTextContent('Loading');
  rerender(<Pagination total={80} pageSize={20} loading={false} />);
  expect(document.querySelector('.ui-pager__status .ui-crossfade')).toHaveTextContent('80 rows');
});
