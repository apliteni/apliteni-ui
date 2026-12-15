import { vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DataTable, type Column } from './DataTable';

type Row = { name: string; clicks: number };
const groupRows: Row[] = [{ name: 'A', clicks: 10 }, { name: 'C', clicks: 20 }, { name: 'B', clicks: 30 }];
const groupColumns: Column<Row>[] = [
  { key: 'name', label: 'Name', sortable: true }, { key: 'clicks', label: 'Clicks', num: true },
];

it('keeps one table head and groups rows in the order they first occur', () => {
  const { container } = render(<DataTable columns={groupColumns} rows={groupRows}
    selectable={false} pager={false} group={{ by: row => row.clicks > 10 ? 'Over 10' : 'Up to 10' }} />);
  expect(container.querySelectorAll('thead')).toHaveLength(1);
  expect([...container.querySelectorAll('tbody')].map(body => body.textContent)).toEqual([
    'Over 10C20B30', 'Up to 10A10',
  ]);
  expect(container.querySelectorAll('th[scope="rowgroup"]')).toHaveLength(2);
});

it('keeps loading, empty and preview rows when grouping is configured', () => {
  const by = vi.fn(() => 'Empty group');
  const props = { columns: groupColumns, rows: [], selectable: false, pager: false as const,
    group: { by }, empty: 'No matches' };
  const { container, rerender } = render(<DataTable {...props} loading emptyPreview />);
  const preview = () => container.querySelectorAll('.rx-table-preview tr');
  expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByText('Loading rows…')).toBeInTheDocument();
  expect(preview()).toHaveLength(0);

  rerender(<DataTable {...props} />);
  expect(screen.getByText('No matches')).toBeInTheDocument();
  expect(preview()).toHaveLength(0);

  rerender(<DataTable {...props} emptyPreview />);
  expect(preview()).toHaveLength(4);
  expect(screen.getByText('No matches')).toBeInTheDocument();
  expect(by).not.toHaveBeenCalled();
});
