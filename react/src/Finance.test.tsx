import { useState } from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { FilterBar } from './FilterBar';
import { Segmented } from './Segmented';
import { DataTable } from './DataTable';
import { RowIdentity, NumericValue, DeltaValue } from './TableValues';
import { Comparison, PinnedSelection } from './Finance.stories';

// The selectable table names each company once, with no symbol, and takes the width of its
// columns: the story sets no width of its own (#877).
it('shows each company name once in the pinned selection, at the width of its columns', () => {
  const { container } = render(<PinnedSelection.render />, { container: document.body.appendChild(document.createElement('div')) });
  expect([...container.querySelectorAll('tbody .ui-table__identity')].map(cell => cell.textContent)).toEqual(['Aster Systems', 'Birch Energy']);
  expect(container.querySelector('style')).toBeNull();
  expect(container.querySelector('main')!.getAttribute('style')).toBeNull();
  fireEvent.click(screen.getByRole('checkbox', { name: /Aster Systems/ }));
  expect(screen.getByRole('status')).toHaveTextContent('1 selected');
  // Clear leaves with the selection, so the focus goes to Select all and the status empties.
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(screen.getByRole('status')).toHaveTextContent('');
  expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  expect(document.activeElement).toBe(container.querySelector('thead input[type="checkbox"]'));
});

// This checks rendered tone classes and signs. Browser evidence checks the paint in both themes.
it('matches comparison daily-change tones to their signs', () => {
  const { container } = render(<Comparison.render />);
  const deltas = [...container.querySelectorAll('.ui-delta')];
  const positive = deltas.filter(delta => delta.textContent?.startsWith('+'));
  const negative = deltas.filter(delta => delta.textContent?.startsWith('−'));
  const zero = deltas.filter(delta => delta.textContent === '0.00%');
  expect(deltas).toHaveLength(20);
  expect(positive.length).toBeGreaterThan(0);
  expect(negative.length).toBeGreaterThan(0);
  expect(zero.length).toBeGreaterThan(0);
  expect(positive.length + negative.length + zero.length).toBe(deltas.length);
  for (const delta of positive) {
    expect(delta).toHaveClass('ui-delta--success');
    expect(delta).not.toHaveClass('ui-delta--danger');
  }
  for (const delta of negative) {
    expect(delta).toHaveClass('ui-delta--danger');
    expect(delta).not.toHaveClass('ui-delta--success');
  }
  for (const delta of zero) {
    expect(delta).not.toHaveClass('ui-delta--success');
    expect(delta).not.toHaveClass('ui-delta--danger');
  }
});

describe('finance composition', () => {
  it('keeps short option text while exposing the supplied full accessible name', () => {
    render(<Segmented label="Period" value="apr" onChange={() => {}} options={[
      { label: 'Apr', value: 'apr', ariaLabel: 'April 2026, Closed' },
      { label: 'May', value: 'may' },
    ]} />);
    expect(screen.getByRole('radio', { name: 'April 2026, Closed' })).toHaveTextContent('Apr');
    expect(screen.getByRole('radio', { name: 'May' })).toBeInTheDocument();
  });
  // JSDOM lays nothing out, so the sizes are set by hand and the observer is called by hand.
  it('keeps the first data column pinned with selection enabled and exposes scroll semantics', () => {
    const resized: (() => void)[] = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(read: () => void) { resized.push(read); }
      observe() {}
      disconnect() {}
    });
    try {
      const { container } = render(<DataTable rows={[{ name: 'Aster', price: 0 }]} columns={[{ key: 'name', label: 'Company', render: r => <RowIdentity symbol="ASTR" name={r.name} /> }, { key: 'price', label: 'Price', num: true, render: r => <NumericValue value={r.price} unit="USD" /> }]} selected={new Set()} onToggle={() => {}} onTogglePage={() => {}} density="compact" pinnedIdentity stickyHeader scrollLabel="Stocks" />);
      const region = screen.getByRole('region', { name: 'Stocks' });
      const size = (clientWidth: number) => {
        Object.defineProperties(region, { clientWidth: { configurable: true, value: clientWidth }, scrollWidth: { configurable: true, value: 720 } });
        act(() => resized.forEach((read) => read()));
      };
      // The columns overflow the frame, so the frame is a keyboard stop.
      size(390);
      expect(region).toHaveAttribute('tabindex', '0');
      // The columns fit, so a stop would scroll nothing.
      size(720);
      expect(region).not.toHaveAttribute('tabindex');
      expect(container.querySelector('tbody .ui-table__identity')).toHaveTextContent('ASTR');
      expect(container.querySelector('tbody td')).toHaveClass('ui-table__selection');
      expect(container.querySelector('thead th')).toHaveClass('ui-table__selection');
      expect(screen.getByText('USD')).toBeInTheDocument();
    } finally { vi.unstubAllGlobals(); }
  });
  it('clears controlled filters while recovering keyboard focus', () => {
    function Demo() {
      const [filters, setFilters] = useState([{ id: 'a', label: 'Sector', value: 'Energy', items: [] }, { id: 'b', label: 'Market', value: 'US', items: [] }]);
      return <><FilterBar filters={filters} focusAfterAction onChange={() => {}} onClear={() => setFilters([])} />
        <button type="button">Add filter</button></>;
    }
    render(<Demo />);
    const clear = screen.getByRole('button', { name: 'Clear all' }); clear.focus(); fireEvent.click(clear);
    // The bar is empty and draws no box, so the focus leaves it for the action beside it.
    expect(screen.getByRole('button', { name: 'Add filter' })).toHaveFocus();
  });
  it('skips disabled views and keeps zero deltas neutral', () => {
    function Demo() { const [value, set] = useState('a'); return <Segmented label="Views" value={value} onChange={set} options={[{ label: 'A', value: 'a' }, { label: 'B', value: 'b', disabled: true }, { label: 'C', value: 'c' }]} appearance="underline" />; }
    const { container } = render(<><Demo /><DeltaValue value="0.00%" tone="danger" /></>);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'A' }), { key: 'ArrowRight' });
    expect(screen.getByRole('radio', { name: 'C' })).toHaveAttribute('aria-checked', 'true');
    expect(container.querySelector('.ui-delta')).not.toHaveClass('ui-delta--danger');
  });
});

// This checks filtering and recovery. Browser evidence checks column visibility and text alignment.
it('recovers the twenty-company comparison from an empty sector', () => {
  const { container } = render(<Comparison.render />);
  expect(container.querySelectorAll('tbody a')).toHaveLength(20);
  fireEvent.click(screen.getByRole('button', { name: 'Sector: any' }));
  fireEvent.click(screen.getByRole('option', { name: 'Technology' }));
  expect(container.querySelectorAll('tbody a')).toHaveLength(4);
  fireEvent.click(screen.getByRole('button', { name: 'Sector: Technology' }));
  fireEvent.click(screen.getByRole('option', { name: 'Utilities' }));
  expect(screen.getByText('No companies match these filters.')).toBeInTheDocument();
  const clear = screen.getByRole('button', { name: 'Clear' });
  expect(clear.closest('.ui-table-scroll')).toBeNull();
  fireEvent.click(clear);
  expect(container.querySelectorAll('tbody a')).toHaveLength(20);
  expect(screen.getByRole('button', { name: 'Filter' })).toHaveFocus();
});

// This checks the combined filter state, and that the views, the small filters and the table
// sit in one open group (#877). Browser evidence checks the table's measured width.
it('adds and unsets a market filter inside the one open group of the comparison', () => {
  const { container } = render(<Comparison.render />);
  const group = container.querySelector('.finance-composition__group')!;
  expect([...group.children].map(part => part.className.split(' ')[0])).toEqual(['ui-seg', 'ui-toolbar', 'ui-table-scroll']);
  // A kit card stack, so the kit's touch rule moves the table down with the chips on a phone.
  expect(group).toHaveClass('ui-card-stack');
  expect(container.querySelector('.ui-card')).toBeNull();
  expect(group.querySelectorAll('.ui-input--sm, .ui-seg--sm, .ui-filter-bar--sm')).toHaveLength(3);
  expect(container.querySelectorAll('tbody a')).toHaveLength(20);
  fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'New York' }));
  expect(screen.getByRole('button', { name: 'Market: New York' })).toHaveFocus();
  expect(container.querySelectorAll('tbody a')).toHaveLength(10);
  fireEvent.click(screen.getByRole('button', { name: 'Sector: any' }));
  fireEvent.click(screen.getByRole('option', { name: 'Technology' }));
  expect(container.querySelectorAll('tbody a')).toHaveLength(2);
  fireEvent.click(screen.getByRole('button', { name: 'Market: New York' }));
  fireEvent.click(screen.getByRole('option', { name: 'All markets' }));
  expect(screen.getByRole('button', { name: 'Market: any' })).toBeInTheDocument();
  expect(container.querySelectorAll('tbody a')).toHaveLength(4);
  fireEvent.click(screen.getByRole('button', { name: 'Sector: Technology' }));
  fireEvent.click(screen.getByRole('option', { name: 'All sectors' }));
  expect(container.querySelectorAll('tbody a')).toHaveLength(20);
});
