import { render, screen } from '@testing-library/react';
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
