import { render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { ReactElement } from 'react';
import { SparkInScrollingTable } from './Chart.stories';
import { DataTable, type Column } from './DataTable';

type Row = { name: string; clicks: number };
const rows: Row[] = [{ name: 'A', clicks: 10 }, { name: 'B', clicks: 30 }];
const columns: Column<Row>[] = [{ key: 'name', label: 'Name' }, { key: 'clicks', label: 'Clicks', num: true }];

describe('the table frame, the empty row and the column class', () => {
  it('puts a plain table in its own named frame when it asks to scroll', () => {
    const { container } = render(<div className="ui-card"><DataTable columns={columns} rows={rows} selectable={false} pager={false} scroll scrollLabel="Ledger" /></div>);
    const region = screen.getByRole('region', { name: 'Ledger' });
    expect(container.querySelector('.ui-card > .ui-table-scroll > table')).not.toBeNull();
    expect(region).toHaveClass('ui-table-scroll');
    expect(region.querySelector('table')).not.toHaveClass('ui-table--sticky');
    expect(region.querySelector('table')).not.toHaveClass('ui-table--pinned');
    expect(container.querySelector('.ui-card')).not.toHaveAttribute('role');
  });

  it('marks the row that says the table is empty, so it takes no hover fill', () => {
    const { container, rerender } = render(<DataTable columns={columns} rows={[]} selectable={false} pager={false} empty="No campaigns" />);
    expect(screen.getByText('No campaigns').closest('tr')).toHaveClass('ui-table__empty');
    rerender(<DataTable columns={columns} rows={[]} selectable={false} pager={false} loading />);
    expect(screen.getByText('Loading rows…').closest('tr')).toHaveClass('ui-table__empty');
    rerender(<DataTable columns={columns} rows={rows} selectable={false} pager={false} />);
    expect(container.querySelector('.ui-table__empty')).toBeNull();
  });

  it('puts a column class on the header cell and the body cells of that column only', () => {
    const classed: Column<Row>[] = [columns[0], { ...columns[1], className: 'clicks-col' }];
    const { container } = render(<DataTable columns={classed} rows={rows} selectable={false} pager={false} />);
    expect(screen.getByRole('columnheader', { name: 'Clicks' })).toHaveClass('ui-table__num', 'clicks-col');
    expect(screen.getByRole('columnheader', { name: 'Name' })).not.toHaveClass('clicks-col');
    expect([...container.querySelectorAll('tbody td.clicks-col')].map((td) => td.textContent)).toEqual(['10', '30']);
    expect(container.querySelectorAll('tbody td.ui-table__num.clicks-col')).toHaveLength(2);
  });
  it('caps the frame of the Spark in scrolling table story, so its last spark sits at the edge of a scrolling frame', () => {
    const style = document.createElement('style');
    style.textContent = readFileSync(join(dirname(expect.getState().testPath!), '../../src/styles/table.css'), 'utf8');
    document.head.append(style);
    try {
      const Story = SparkInScrollingTable.render as () => ReactElement;
      render(<Story />);
      expect(getComputedStyle(screen.getByRole('region', { name: 'Cash trends' })).maxHeight).not.toBe('none');
    } finally {
      style.remove();
    }
  });
});

it('shows four still, hidden rows under the table head only when empty and ready', () => {
  const view = (data: Row[], loading = false, emptyPreview = true) => (
    <DataTable columns={columns.map((column) => ({ ...column, sortable: true, cell: column.num ? undefined : 'title', width: column.num ? '14ch' : undefined }))}
      rows={data} loading={loading} emptyPreview={emptyPreview} density="compact" stickyHeader selected={new Set()} onToggle={() => {}} onTogglePage={() => {}}
      caption="Payments" empty="Payments will appear here" />
  );
  const { rerender } = render(view([]));
  const table = screen.getByRole('table', { name: 'Payments' });
  expect(table.tBodies[0]).toHaveAttribute('aria-hidden', 'true');
  expect(table.tBodies[0].rows).toHaveLength(4);
  expect(table).toHaveClass('ui-table--compact', 'ui-table--sticky');
  expect(table.tBodies[0].rows[0].cells).toHaveLength(columns.length + 1);
  expect(table.tBodies[0].rows[0].cells[0]).toHaveClass('ui-table__selection');
  expect(table.tBodies[0].rows[0].cells[1]).toHaveClass('ui-table__title');
  expect(within(table).getByRole('checkbox')).toBeDisabled();
  expect(within(table).getAllByRole('columnheader')).toHaveLength(columns.length + 1);
  expect(within(table).queryByRole('button')).toBeNull();
  expect(table).not.toHaveAttribute('aria-busy');
  expect(screen.getByText('Payments will appear here').closest('tr')).toHaveClass('ui-table__empty');

  rerender(view([], true));
  expect(table.tBodies[0]).not.toHaveAttribute('aria-hidden');
  expect(table).toHaveAttribute('aria-busy', 'true');

  rerender(view(rows));
  expect(table.tBodies[0].rows).toHaveLength(rows.length);
  expect(within(table).getAllByRole('button')).toHaveLength(columns.length);

  rerender(view([], false, false));
  expect(table.tBodies[0].rows).toHaveLength(1);
  expect(screen.getByText('Payments will appear here').closest('tr')).toHaveClass('ui-table__empty');
});
