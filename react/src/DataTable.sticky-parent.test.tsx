import { expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DataTable } from './DataTable';

it('sticks the head in the parent with no scroll region of its own, and keeps the region for true', () => {
  const props = { columns: [{ key: 'name', label: 'Name' }], rows: [{ name: 'A' }], selectable: false, pager: false, scrollLabel: 'Ledger' } as const;
  const { rerender } = render(<DataTable {...props} scroll pinnedIdentity stickyHeader="parent" />);
  expect(screen.getByRole('table')).toHaveClass('ui-table--sticky-parent');
  expect(screen.getByRole('table')).not.toHaveClass('ui-table--sticky');
  expect(screen.queryByRole('region')).toBeNull();
  rerender(<DataTable {...props} stickyHeader />);
  expect(screen.getByRole('table')).toHaveClass('ui-table--sticky');
  expect(screen.getByRole('table')).not.toHaveClass('ui-table--sticky-parent');
  expect(screen.getByRole('region', { name: 'Ledger' })).toContainElement(screen.getByRole('table'));
});
