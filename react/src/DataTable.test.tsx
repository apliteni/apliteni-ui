import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DEFAULT_PAGE_SIZE } from '@apliteni/apliteni-ui';
import { DataTable, sortTableRows, type Column, type TableSort } from './DataTable';
import { PinnedSortable, ServerPaged } from './DataTable.stories';
import { Card } from './primitives/Card';

type Row = { name: string; clicks: number };
const rows: Row[] = [
  { name: 'A', clicks: 10 }, { name: 'B', clicks: 30 }, { name: 'C', clicks: 20 },
];
const columns: Column<Row>[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'clicks', label: 'Clicks', num: true, sortable: true },
];

function Harness() {
  const [sel, setSel] = useState<Set<string>>(new Set());
  return (
    <DataTable columns={columns} rows={rows} pageSize={2}
      selected={sel}
      onToggle={(n) => setSel((s) => { const x = new Set(s); x.has(n) ? x.delete(n) : x.add(n); return x; })}
      onTogglePage={(ns) => setSel((s) => {
        const x = new Set(s);
        const all = ns.every((n) => x.has(n));
        ns.forEach((n) => (all ? x.delete(n) : x.add(n)));
        return x;
      })} />
  );
}

it('sorts by a column ascending on second click of default-desc', async () => {
  render(<Harness />);
  await userEvent.click(screen.getByText('Clicks'));           // default desc → B(30),C(20)
  const first = screen.getAllByRole('row')[1];
  expect(within(first).getByText('B')).toBeInTheDocument();
});

it('paginates (pageSize 2 of 3 rows → the first two)', () => {
  render(<Harness />);
  expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
  expect(screen.getByText(', page 1 of 2')).toBeInTheDocument();
  expect(screen.getAllByRole('row')).toHaveLength(3);   // header + 2
});

it('toggles a row selection', async () => {
  render(<Harness />);
  const boxes = screen.getAllByRole('checkbox');       // [selectAll, row0, row1]
  await userEvent.click(boxes[1]);
  expect(boxes[1]).toBeChecked();
});

it('toggles select-all for the visible page', async () => {
  render(<Harness />);
  const boxes = screen.getAllByRole('checkbox');       // [selectAll, row0, row1]
  await userEvent.click(boxes[0]);
  expect(boxes[1]).toBeChecked();
  expect(boxes[2]).toBeChecked();
  await userEvent.click(boxes[0]);
  expect(boxes[1]).not.toBeChecked();
  expect(boxes[2]).not.toBeChecked();
});

// jsdom checks the native state. Browser captures check its paint and accessible state.
it('marks only a partially selected visible page as indeterminate', async () => {
  render(<Harness />);
  const header = screen.getByRole('checkbox', { name: 'Select all rows on this page' });
  expect(header).not.toBePartiallyChecked();
  await userEvent.click(screen.getAllByRole('checkbox')[1]);
  expect(header).toBePartiallyChecked();
  expect(header).not.toBeChecked();

  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(header).not.toBePartiallyChecked();
  expect(header).not.toBeChecked();
  await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));
  expect(header).toBePartiallyChecked();

  await userEvent.click(header);
  expect(header).toBeChecked();
  expect(header).not.toBePartiallyChecked();
  await userEvent.click(screen.getAllByRole('checkbox')[1]);
  expect(header).toBePartiallyChecked();
  await userEvent.click(screen.getAllByRole('checkbox')[2]);
  expect(header).not.toBeChecked();
  expect(header).not.toBePartiallyChecked();
});

it('updates partial selection when a controlled page changes or becomes empty', () => {
  const props = { columns, selected: new Set(['A', 'B']), onToggle: () => {},
    onTogglePage: () => {}, page: 1, total: 4, onPageChange: () => {} };
  const { rerender } = render(<DataTable {...props} rows={[rows[0], rows[2]]} />);
  const header = screen.getByRole('checkbox', { name: 'Select all rows on this page' });
  expect(header).toBePartiallyChecked();
  rerender(<DataTable {...props} page={2} rows={[rows[0], rows[1]]} />);
  expect(header).toBeChecked();
  expect(header).not.toBePartiallyChecked();
  rerender(<DataTable {...props} rows={[]} />);
  expect(header).not.toBeChecked();
  expect(header).not.toBePartiallyChecked();
});


it('omits selection controls when the consumer has no selection action', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} />);
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  expect(screen.getAllByRole('columnheader')).toHaveLength(columns.length);
  expect(screen.getAllByRole('row')).toHaveLength(rows.length + 1);
});

it('keeps a sibling list in the controlled table order, including stable ties and external changes', async () => {
  const source = [...rows, { name: 'D', clicks: 20 }];
  function Controlled() {
    const [sort, setSort] = useState<TableSort<Row>>({ key: 'clicks', dir: -1 });
    return <>
      <DataTable columns={columns} rows={source} pageSize={source.length} selectable={false}
        sort={sort} onSortChange={setSort} />
      <ol aria-label="Cards">{sortTableRows(source, sort).map(row => <li key={row.name}>{row.name}</li>)}</ol>
      <button onClick={() => setSort({ key: undefined, dir: -1 })}>Original order</button>
    </>;
  }
  render(<Controlled />);
  const order = () => screen.getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell')[0].textContent);
  const cards = () => within(screen.getByRole('list', { name: 'Cards' })).getAllByRole('listitem').map(row => row.textContent);
  expect(order()).toEqual(['B', 'C', 'D', 'A']);
  expect(cards()).toEqual(order());
  screen.getByRole('button', { name: 'Clicks' }).focus();
  await userEvent.keyboard('{Enter}');
  expect(order()).toEqual(['A', 'C', 'D', 'B']);
  expect(cards()).toEqual(order());
  expect(screen.getByRole('columnheader', { name: 'Clicks' })).toHaveAttribute('aria-sort', 'ascending');
  await userEvent.click(screen.getByRole('button', { name: 'Original order' }));
  expect(order()).toEqual(['A', 'B', 'C', 'D']);
  expect(cards()).toEqual(order());
  expect(source.map(row => row.name)).toEqual(['A', 'B', 'C', 'D']);
});

it('returns to the first page when something other than a header changes the sort', async () => {
  const source: Row[] = [
    { name: 'A', clicks: 1 }, { name: 'B', clicks: 2 }, { name: 'C', clicks: 3 },
    { name: 'D', clicks: 4 }, { name: 'E', clicks: 5 }, { name: 'F', clicks: 6 },
  ];
  function Controlled() {
    const [sort, setSort] = useState<TableSort<Row>>({ key: 'name', dir: 1 });
    return <>
      {/* A FRESH OBJECT EVERY RENDER. The page must follow the sort's value, not its
          identity — an owner that builds this inline re-renders constantly. */}
      <DataTable columns={columns} rows={source} pageSize={2} selectable={false}
        sort={{ key: sort.key, dir: sort.dir }} onSortChange={setSort} />
      <button onClick={() => setSort((s) => ({ ...s }))}>Re-render</button>
      <button onClick={() => setSort({ key: 'clicks', dir: -1 })}>Newest first</button>
    </>;
  }
  render(<Controlled />);
  const order = () => screen.getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell')[0].textContent);

  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByText(', page 2 of 3')).toBeInTheDocument();
  expect(order()).toEqual(['C', 'D']);

  await userEvent.click(screen.getByRole('button', { name: 'Re-render' }));
  expect(screen.getByText(', page 2 of 3')).toBeInTheDocument();
  expect(order()).toEqual(['C', 'D']);

  await userEvent.click(screen.getByRole('button', { name: 'Newest first' }));
  expect(screen.getByText(', page 1 of 3')).toBeInTheDocument();
  expect(order()).toEqual(['F', 'E']);
});

it('hands back a list of its own even when there is no sort key', () => {
  const source: Row[] = [...rows];
  const ordered = sortTableRows(source, { key: undefined, dir: -1 });
  expect(ordered).toEqual(source);
  expect(ordered).not.toBe(source);
  ordered.reverse();
  expect(source.map(row => row.name)).toEqual(['A', 'B', 'C']);
});

it('announces the sorted column whether or not its header offers a sort control', () => {
  const oneSortable: Column<Row>[] = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'clicks', label: 'Clicks', num: true },
  ];
  const sorted = render(<DataTable columns={oneSortable} rows={rows} pageSize={3} selectable={false}
    sort={{ key: 'clicks', dir: -1 }} onSortChange={() => {}} />);
  const clicks = screen.getByRole('columnheader', { name: 'Clicks' });
  expect(clicks).toHaveAttribute('aria-sort', 'descending');
  // The announcement is the whole fix: the header stays non-interactive.
  expect(within(clicks).queryByRole('button')).toBeNull();
  expect(screen.getByRole('columnheader', { name: 'Name' })).toHaveAttribute('aria-sort', 'none');
  sorted.unmount();

  // A column that neither sorts nor is sorted by says nothing at all.
  render(<DataTable columns={oneSortable} rows={rows} pageSize={3} selectable={false} />);
  expect(screen.getByRole('columnheader', { name: 'Clicks' })).not.toHaveAttribute('aria-sort');
});

// ---- the page: controlled by its owner, or the table's own ------------------

it('renders the rows it is handed and never slices them when the page is controlled', async () => {
  // A server-paged surface: these three rows ARE page 2, and the range comes
  // from page/pageSize/total rather than from the rows in hand.
  const seen: number[] = [];
  render(<DataTable columns={columns} rows={rows} selectable={false}
    sort={{ key: undefined, dir: -1 }} onSortChange={() => {}}
    page={2} pageSize={2} total={10} onPageChange={(p) => seen.push(p)} />);
  const order = () => screen.getAllByRole('row').slice(1).map(row => within(row).getAllByRole('cell')[0].textContent);
  expect(order()).toEqual(['A', 'B', 'C']);
  expect(screen.getByText(', page 2 of 5')).toBeInTheDocument();

  // The table asks; it does not turn the page itself.
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(seen).toEqual([3]);
  expect(order()).toEqual(['A', 'B', 'C']);
});

it('takes the range from the caller when the page is controlled, whatever the row count', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false}
    page={4} pageSize={25} total={4812} onPageChange={() => {}} />);
  expect(screen.getByText(', page 4 of 193')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('data-page', '5');
});

it('draws Prev and Next alone when the caller cannot count the result', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false}
    page={2} pageSize={2} total={null} hasMore onPageChange={() => {}} />);
  expect(screen.getByRole('navigation')).toHaveClass('ui-pager--open');
  expect(screen.queryAllByRole('button', { name: /First|Last/ })).toHaveLength(0);
  expect(screen.getByText('Page 2')).toBeInTheDocument();
});

it('asks its owner for the first page when a header changes the sort', async () => {
  const seen: number[] = [];
  render(<DataTable columns={columns} rows={rows} selectable={false}
    page={3} pageSize={2} total={10} onPageChange={(p) => seen.push(p)} />);
  await userEvent.click(screen.getByRole('button', { name: /Clicks/ }));
  expect(seen).toEqual([1]);
});

// The row heights are CSS that jsdom does not lay out, so this holds the class each density sets.
it.each([['compact', 'ui-table--compact'], ['comfortable', 'ui-table--comfortable']] as const)('sets the %s rows class', (density, name) => {
  render(<DataTable columns={columns} rows={rows} selectable={false} pager={false} density={density} />);
  expect(screen.getByRole('table')).toHaveClass('ui-table', 'ui-table--hover', name);
});

it('shows every row, and a node of the consumer where the pager goes, when it draws no pager (#969)', () => {
  const { container, rerender } = render(<DataTable columns={columns} rows={rows} pageSize={2} selectable={false} pager={false} />);
  expect([screen.getAllByRole('row').length, container.querySelector('.rx-table-pager')]).toEqual([4, null]);   // header + all 3
  rerender(<DataTable columns={columns} rows={rows} pageSize={2} selectable={false} pager={<button type="button">Load more</button>} />);
  expect([screen.getAllByRole('row').length, screen.queryByRole('navigation')]).toEqual([4, null]);
  expect(container.querySelector('table + .rx-table-pager--part')).toContainElement(screen.getByRole('button', { name: 'Load more' }));
});

it('draws no pager for one page of content, and keeps one that still offers a size', () => {
  // GOV.UK: "Do not show pagination if there's only one page of content."
  const one = render(<DataTable columns={columns} rows={rows} pageSize={100} selectable={false} />);
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  one.unmount();
  render(<DataTable columns={columns} rows={rows} pageSize={100} selectable={false} pageSizes={[25, 100]} />);
  expect(screen.getByRole('navigation')).toHaveClass('ui-pager--single');
  expect(screen.getByLabelText('Rows')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Next page' })).not.toBeInTheDocument();
});

it('starts on the page size the kit ships rather than a number of its own', () => {
  const many: Row[] = Array.from({ length: 8 }, (_, i) => ({ name: `R${i}`, clicks: i }));
  render(<DataTable columns={columns} rows={many} selectable={false} />);
  expect(DEFAULT_PAGE_SIZE).toBeGreaterThan(8);
  expect(screen.getAllByRole('row')).toHaveLength(many.length + 1);
});

it('repages on a size the reader picks, and returns them to the first page', async () => {
  const source: Row[] = Array.from({ length: 6 }, (_, i) => ({ name: `R${i}`, clicks: i }));
  const seen: number[] = [];
  render(<DataTable columns={columns} rows={source} selectable={false} pageSizes={[2, 4]}
    onPageSizeChange={(s) => seen.push(s)} sort={{ key: undefined, dir: -1 }} onSortChange={() => {}} />);
  expect(screen.getAllByRole('row')).toHaveLength(source.length + 1);   // one page at the default

  await userEvent.selectOptions(screen.getByLabelText('Rows'), '2');
  expect(seen).toEqual([2]);
  expect(screen.getByText(', page 1 of 3')).toBeInTheDocument();
  expect(screen.getAllByRole('row')).toHaveLength(3);

  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByText(', page 2 of 3')).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText('Rows'), '4');
  expect(screen.getByText(', page 1 of 2')).toBeInTheDocument();
});

it('stops taking input while a page loads, and keeps the numbers legible', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} loading
    page={2} pageSize={2} total={10} onPageChange={() => {}} />);
  expect(screen.getByRole('navigation')).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByText(', page 2 of 5')).toBeInTheDocument();
  for (const name of ['First page', 'Previous page', 'Next page']) {
    expect(screen.getByRole('button', { name })).toBeDisabled();
  }
});

it('shows the size it is given and reports the one the reader picked', async () => {
  // A `pageSize` prop is the caller's statement of the size in use, exactly as
  // `sort` is: the table reports the choice and waits to be told.
  const source: Row[] = Array.from({ length: 6 }, (_, i) => ({ name: `R${i}`, clicks: i }));
  const seen: number[] = [];
  render(<DataTable columns={columns} rows={source} selectable={false} pageSize={2}
    pageSizes={[2, 4]} onPageSizeChange={(s) => seen.push(s)}
    sort={{ key: undefined, dir: -1 }} onSortChange={() => {}} />);
  await userEvent.selectOptions(screen.getByLabelText('Rows'), '4');
  expect(seen).toEqual([4]);
  expect(screen.getByText(', page 1 of 3')).toBeInTheDocument();
  expect(screen.getAllByRole('row')).toHaveLength(3);
});

it('names its pager, so two tables on one page publish two distinguishable landmarks', () => {
  // Axe will never report this: `landmark-unique` is a best-practice rule and
  // stories/a11y.test.js runs only the WCAG A/AA tags. So it is asserted here.
  render(<>
    <DataTable columns={columns} rows={rows} pageSize={2} selectable={false}
      pagerLabel="Invoice pages" pagerTotalLabel={['invoice', 'invoices']} />
    <DataTable columns={columns} rows={rows} pageSize={2} selectable={false}
      pagerLabel="Transaction pages" pagerTotalLabel="Transactions" />
  </>);
  const names = screen.getAllByRole('navigation').map((nav) => nav.getAttribute('aria-label'));
  expect(names).toEqual(['Invoice pages', 'Transaction pages']);
  for (const count of ['3 invoices', '3 Transactions']) expect(screen.getByText(count)).toBeInTheDocument(); // #953
});

it('falls back to one plain name when a caller does not supply one', () => {
  render(<DataTable columns={columns} rows={rows} pageSize={2} selectable={false} />);
  expect(screen.getByRole('navigation')).toHaveAttribute('aria-label', 'Pagination');
});

// ---- what a controlled table may not do to the page it was handed ----------

// Page 2 as a server ordered and cut it: not sorted by any column this table
// could name, which is the point — the order is somebody else's.
const served: Row[] = [
  { name: 'zeta', clicks: 3 }, { name: 'alpha', clicks: 1 }, { name: 'mike', clicks: 2 },
];
const rowNames = () => screen.getAllByRole('row').slice(1)
  .map((row) => within(row).getAllByRole('cell')[0].textContent);

it('leaves a controlled page in the order it arrived, and claims no sort it is not applying', () => {
  render(<DataTable columns={columns} rows={served} selectable={false}
    page={2} pageSize={3} total={300} onPageChange={() => {}} />);
  expect(rowNames()).toEqual(['zeta', 'alpha', 'mike']);
  // Nothing here knows what the server ordered by, so no header may say. A
  // direction caret is the loudest version of the claim; aria-sort is the one a
  // screen reader hears.
  for (const name of ['Name', 'Clicks']) {
    const th = screen.getByRole('columnheader', { name });
    expect(th).not.toHaveAttribute('aria-sort');
    expect(th.querySelectorAll('.rx-caret path')).toHaveLength(2);
  }
});

it('does not reorder a controlled page even when the sort it is told about names a column', () => {
  render(<DataTable columns={columns} rows={served} selectable={false}
    sort={{ key: 'clicks', dir: 1 }} onSortChange={() => {}}
    page={2} pageSize={3} total={300} onPageChange={() => {}} />);
  expect(rowNames()).toEqual(['zeta', 'alpha', 'mike']);
  // A controlled sort is still announced: the owner stated it, so the table can.
  expect(screen.getByRole('columnheader', { name: 'Clicks' })).toHaveAttribute('aria-sort', 'ascending');
});

it('takes the size of a controlled page from the page itself when no size is named', () => {
  const page1: Row[] = Array.from({ length: 20 }, (_, i) => ({ name: `R${i}`, clicks: i }));
  render(<DataTable columns={columns} rows={page1} selectable={false}
    page={1} total={5000} onPageChange={() => {}} />);
  expect(screen.getAllByRole('row')).toHaveLength(page1.length + 1);
  expect(screen.getByText(', page 1 of 250')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute('data-page', '2');
});

it('reports one size change and asks for no page when the page is controlled', async () => {
  // A size and a page turn in the same breath: the second call carries the old
  // size, and an owner that refetches on either lands back where it started.
  const calls: string[] = [];
  render(<DataTable columns={columns} rows={served} selectable={false}
    page={2} pageSize={3} total={300} pageSizes={[3, 5]}
    onPageChange={(p) => calls.push(`page ${p}`)}
    onPageSizeChange={(s) => calls.push(`size ${s}`)} />);
  await userEvent.selectOptions(screen.getByLabelText('Rows'), '5');
  expect(calls).toEqual(['size 5']);
});

it('coerces a page size exactly as the pager does, so the two can never disagree', async () => {
  const source: Row[] = Array.from({ length: 6 }, (_, i) => ({ name: `R${i}`, clicks: i }));
  // A fraction: the pager truncates it, so the slice has to truncate it too.
  // Page 1 agrees by accident — `slice(0, 2.5)` is two rows — so the case is
  // page 2, where `slice(2.5, 5)` hands over three under a range promising two.
  const fraction = render(<DataTable columns={columns} rows={source} selectable={false}
    pageSize={2.5} />);
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByText(', page 2 of 3')).toBeInTheDocument();
  // Two rows, because the range says two. (R3 before R2: this table sorts
  // itself, and its default is the first sortable column descending.)
  expect(rowNames()).toEqual(['R3', 'R2']);
  fraction.unmount();

  // `Number(searchParams.get('size'))` on a URL that carries no size. The pager
  // already falls back to the kit's default; a table that does not renders an
  // empty page under a pager announcing a full one.
  const nan = render(<DataTable columns={columns} rows={source} selectable={false}
    pageSize={Number.NaN} pageSizes={[2, 4]} />);
  expect(screen.getAllByRole('row')).toHaveLength(source.length + 1);
  expect(screen.getByText(', page 1 of 1')).toBeInTheDocument();
  nan.unmount();

  // Zero is no size rather than a size of one, as the factory reads it: clamping
  // it to 1 turns `?size=0` into six pages of one row.
  render(<DataTable columns={columns} rows={source} selectable={false}
    pageSize={0} pageSizes={[2, 4]} />);
  expect(screen.getAllByRole('row')).toHaveLength(source.length + 1);
  expect(screen.getByText(', page 1 of 1')).toBeInTheDocument();
});

// ---- the type a controlled table has to satisfy ----------------------------
//
// The pager arms are a discriminated union, so what a controlled table must
// state is a compile-time rule with nothing to assert at runtime: a call that
// says `page` and nothing about the size of the result renders a strip whose
// every control is dead, and no test that renders it can say why. So this one
// asks the compiler. It types the cases below against the real DataTable.tsx
// through a virtual file, and checks the errors land on the cases that earn
// them — the clean pair is what keeps the erroring pair from being a probe that
// rejects everything.
//
// What it does NOT reach: only the pager arms are typed here, and only through
// this file's own diagnostics. The declarations tsup emits are a separate
// question, asked in Pagination.test.tsx.
const PAGER_CASES: [string, boolean, string][] = [
  ['a page and a row count', false,
    '<DataTable columns={columns} rows={rows} selectable={false} page={2} total={300} onPageChange={f} />'],
  ['a page, no count, and whether more follows', false,
    '<DataTable columns={columns} rows={rows} selectable={false} page={2} total={null} hasMore onPageChange={f} />'],
  ['a page and nothing about the result', true,
    '<DataTable columns={columns} rows={rows} selectable={false} page={2} onPageChange={f} />'],
  ['a page, no count, and no word on whether more follows', true,
    '<DataTable columns={columns} rows={rows} selectable={false} page={2} total={null} onPageChange={f} />'],
  // The published scale is readonly, and the README passes it straight in.
  ['the published page sizes, handed to the table', false,
    '<DataTable columns={columns} rows={rows} selectable={false} pageSizes={PAGE_SIZES} />'],
  ['the published page sizes, handed to the pager', false,
    '<Pagination total={400} pageSizes={PAGE_SIZES} />'],
];
const PAGER_PREAMBLE = [
  "import { DataTable, Pagination, PAGE_SIZES, type Column } from './index';",
  "type Row = { name: string };",
  "const columns: Column<Row>[] = [{ key: 'name', label: 'Name' }];",
  "const rows: Row[] = [{ name: 'A' }];",
  "const f = (_page: number) => {};",
];

// One program for the cases below, built by whichever test asks first. The first two tests pay
// for it in two steps, so no one test carries the compiler's whole start-up.
let pagerProgram: Promise<{ ts: typeof import('typescript'); probe: string; program: import('typescript').Program }> | undefined;
function pagerProbeProgram() {
  pagerProgram ??= (async () => {
    const ts = (await import('typescript')).default;
    const path = (await import('node:path')).default;
    const { existsSync } = await import('node:fs');
    // From this file's own path. Not import.meta.url — under the jsdom environment
    // that is an http:// URL — and not cwd, which is the directory vitest was
    // started in rather than the one the sources are in.
    const src = path.dirname(expect.getState().testPath!);
    const probe = path.join(src, 'page-arms.probe.tsx');   // virtual, never written
    const declarations = path.join(src, '../../src/index.d.ts');
    const config = path.join(src, '..', 'tsconfig.json');
    // A path that has moved would type an empty program and report no errors at
    // all, which is the answer two of the four cases are watching for.
    for (const real of [path.join(src, 'DataTable.tsx'), declarations, config]) {
      expect(existsSync(real), `${real} is not on disk`).toBe(true);
    }
    const source = [...PAGER_PREAMBLE, ...PAGER_CASES.map(([, , jsx], i) => `export const case${i} = ${jsx};`)].join('\n');

    const read = ts.readConfigFile(config, ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, path.join(src, '..'));
    // `types` names vitest's globals, which this virtual file does not use and
    // whose absence would be an error of its own.
    const options = { ...parsed.options, noEmit: true, types: [] };
    const host = ts.createCompilerHost(options, true);
    const inherited = host.getSourceFile.bind(host);
    host.getSourceFile = (name, ...rest) => (name === probe
      ? ts.createSourceFile(name, source, ts.ScriptTarget.ES2020, true, ts.ScriptKind.TSX)
      : inherited(name, ...rest));
    host.fileExists = (name) => name === probe || ts.sys.fileExists(name);
    host.readFile = (name) => (name === probe ? source : ts.sys.readFile(name));

    return { ts, probe, program: ts.createProgram([probe, declarations], options, host) };
  })();
  return pagerProgram;
}

// What the compiler says about the probe file. The diagnostics of every other file in the program
// were always dropped, so they are not asked for.
let pagerLines: Promise<{ line: number; text: string }[]> | undefined;
function pagerProbeLines() {
  pagerLines ??= pagerProbeProgram().then(({ ts, probe, program }) => {
    const file = program.getSourceFile(probe)!;
    return [
      ...program.getSyntacticDiagnostics(file),
      ...program.getSemanticDiagnostics(file),
      ...program.getDeclarationDiagnostics(file),
    ]
      .filter((d) => d.file?.fileName === probe && d.start !== undefined)
      .map((d) => ({
        line: d.file!.getLineAndCharacterOfPosition(d.start!).line,
        text: ts.flattenDiagnosticMessageText(d.messageText, ' '),
      }));
  });
  return pagerLines;
}

describe('a controlled table typed against the real DataTable.tsx', () => {
  it('finds the files it types and builds the program', async () => {
    await pagerProbeProgram();
  }, 30_000);

  // Nothing may go wrong in the preamble: an error there would fail every case
  // for a reason that has nothing to do with the pager.
  it('has no error in its preamble', async () => {
    const lines = await pagerProbeLines();
    expect(lines.filter((d) => d.line < PAGER_PREAMBLE.length)).toEqual([]);
  }, 30_000);

  // The compiler's own words ride along as the message, so a failure names the case and what
  // was said rather than a bare boolean.
  for (const [i, [name, bad]] of PAGER_CASES.entries()) {
    it(`${bad ? 'rejects' : 'accepts'} ${name}`, async () => {
      const here = (await pagerProbeLines()).filter((d) => d.line === PAGER_PREAMBLE.length + i);
      const verdict = `${name}: ${here.length ? here[0].text.slice(0, 90) : 'compiles'}`;
      expect(verdict.startsWith(`${name}: compiles`), verdict).toBe(!bad);
    }, 30_000);
  }
});

it('turns the shipped ServerPaged story to the size the reader picked, and leaves it there', async () => {
  // The story, not a copy of it: this is the surface the kit publishes as the
  // way to page on a server, and one pick used to fire two callbacks — the
  // second carrying the size the first had just replaced, off a closure a
  // second late. It offers the Pagination page's sizes, 25, 50 and 100, from 100.
  const Story = ServerPaged.render as unknown as () => React.ReactElement;
  render(<Story />);
  const idle = () => waitFor(() => expect(screen.getByRole('navigation')).not.toHaveAttribute('aria-busy'));
  const sizes = screen.getByLabelText('Rows') as HTMLSelectElement;
  expect([[...sizes.options].map((o) => o.value), sizes.value]).toEqual([['25', '50', '100'], '100']);
  expect(screen.getByText(', page 1 of 2')).toBeInTheDocument();
  expect(screen.getAllByRole('row')).toHaveLength(101);
  await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
  await idle();
  expect(screen.getByText(', page 2 of 2')).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText('Rows'), '25');
  await idle();
  expect(screen.getByLabelText('Rows')).toHaveValue('25');
  expect(screen.getByText(', page 1 of 5')).toBeInTheDocument();
  expect(screen.getAllByRole('row')).toHaveLength(26);
});


it('rotates the same chevron for ascending sort by default while rows reorder immediately', async () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} />);
  const button = screen.getByRole('button', { name: 'Clicks' });
  const caret = button.querySelector('svg')!;
  expect(caret.querySelectorAll('path')).toHaveLength(2);
  await userEvent.click(button);
  const path = caret.querySelector('path')!;
  expect(caret.querySelectorAll('path')).toHaveLength(1);
  expect(caret).not.toHaveAttribute('data-up');
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('B');
  await userEvent.click(button);
  expect(button.querySelector('svg')).toBe(caret);
  expect(caret.querySelector('path')).toBe(path);
  expect(caret).toHaveAttribute('data-up', 'true');
  expect(screen.getAllByRole('row')[1]).toHaveTextContent('A');
  expect(screen.getByRole('columnheader', { name: 'Clicks' })).toHaveAttribute('aria-sort', 'ascending');
  await userEvent.click(button);
  expect(caret).not.toHaveAttribute('data-up');
});

// JSDOM supplies no layout; src/styles/table-identity.test.js holds the kit rule that
// leaves a control in a pinned identity cell unclipped, and the #500 captures show the
// drawn header at 390.
it('keeps a pinned sortable header a label that can give way and a caret that cannot', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} pager={false}
    pinnedIdentity stickyHeader scrollLabel="Ledger" />);
  const header = screen.getByRole('columnheader', { name: 'Name' });
  expect(header).toHaveClass('ui-table__identity');
  const button = within(header).getByRole('button', { name: 'Name' });
  const label = button.querySelector('.rx-sort__label')!;
  expect(label).toHaveTextContent('Name');
  // The caret is the button's own child, not the label's: what truncates must not
  // be able to take the sort direction with it.
  expect(label.querySelector('svg')).toBeNull();
  expect(button.querySelector('svg')).toHaveClass('rx-caret');
});

// #814: `pinnedIdentity` may name a column key, so a date can stand before the
// pinned identity. `true` keeps column 0; a key pins only the column it names.
it('pins the column a key names when a date stands before it', () => {
  type Ledger = { date: string; name: string; clicks: number };
  const ledgerColumns: Column<Ledger>[] = [
    { key: 'date', label: 'Date' },
    { key: 'name', label: 'Name' },
    { key: 'clicks', label: 'Clicks', num: true },
  ];
  const ledgerRows: Ledger[] = [{ date: '2026-09', name: 'A', clicks: 10 }];
  render(<DataTable columns={ledgerColumns} rows={ledgerRows} pager={false}
    pinnedIdentity="name" stickyHeader scrollLabel="Ledger" />);
  // Selectable by default: selection, date, name, clicks.
  const nameHeader = screen.getByRole('columnheader', { name: 'Name' });
  const dateHeader = screen.getByRole('columnheader', { name: 'Date' });
  expect(nameHeader).toHaveClass('ui-table__identity');
  expect(dateHeader).not.toHaveClass('ui-table__identity');
  const cells = within(screen.getAllByRole('row')[1]).getAllByRole('cell');
  expect(cells[2]).toHaveClass('ui-table__identity');
  expect(cells[1]).not.toHaveClass('ui-table__identity');
  expect(cells[0]).not.toHaveClass('ui-table__identity');
});

// The kit gate (src/styles/table-identity.test.js) holds the cell's side of #500:
// a control in a pinned identity cell is capped, never clipped. This holds the half
// that lives here — with the label unable to give way, its 231px of text runs over
// the caret and into the next column inside the 170px the cap leaves it.
it('gives the sortable label the rules that let it give way, and the caret none of them', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} pager={false}
    pinnedIdentity stickyHeader scrollLabel="Ledger" />);
  const header = screen.getByRole('columnheader', { name: 'Name' });
  const label = within(header).getByRole('button', { name: 'Name' }).querySelector('.rx-sort__label')!;
  const caret = within(header).getByRole('button', { name: 'Name' }).querySelector('svg')!;
  const style = document.createElement('style');
  style.textContent = readFileSync(join(dirname(expect.getState().testPath!), 'DataTable.css'), 'utf8');
  document.head.append(style);
  try {
    const declarations = (selector: Element) => Object.fromEntries(
      Array.from(style.sheet!.cssRules)
        .filter(rule => 'selectorText' in rule && selector.matches((rule as CSSStyleRule).selectorText))
        .flatMap(rule => Array.from((rule as CSSStyleRule).style).map(p => [p, (rule as CSSStyleRule).style.getPropertyValue(p)])));
    const onLabel = declarations(label);
    // jsdom 31 expands the `overflow` shorthand into its longhands when a rule's
    // declarations are iterated, so the pair is asserted here.
    expect(onLabel['overflow-x']).toBe('hidden');
    expect(onLabel['overflow-y']).toBe('hidden');
    expect(onLabel['text-overflow']).toBe('ellipsis');
    expect(onLabel['min-width']).toBe('0px');
    const onButton = declarations(label.parentElement!);
    expect(onButton['max-width']).toBe('100%');
    expect(onButton['min-width']).toBe('0px');
    // What must not give way: the caret is the only visible sort direction.
    expect(declarations(caret)['flex-shrink']).toBe('0');
    expect(declarations(caret)['overflow']).toBeUndefined();
  } finally { style.remove(); }
});

// A wrapped header keeps its sort mark on the first line, beside the start of the label (#806).
// Limits: jsdom resolves the cascade, not layout, so this proves the button's declaration.
it('holds the sort mark on the first line of a wrapped header', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} pager={false} />);
  const buttons = within(screen.getAllByRole('row')[0]).getAllByRole('button');
  expect(buttons).toHaveLength(2);
  const css = readFileSync(join(dirname(expect.getState().testPath!), 'DataTable.css'), 'utf8');
  const alignOf = (sheet: string) => {
    const style = document.createElement('style');
    style.textContent = sheet;
    document.head.append(style);
    try { return buttons.map(button => getComputedStyle(button).alignItems); } finally { style.remove(); }
  };
  expect(alignOf(css)).toEqual(['flex-start', 'flex-start']);
  // The check rejects the mark centred on the whole label again.
  const centred = css.replace('align-items: flex-start;', 'align-items: center;');
  expect(centred).not.toBe(css);
  expect(alignOf(centred)).toEqual(['center', 'center']);
});

// The 16px sort mark is top-aligned beside the header's 24px line box. Half the
// difference as its top margin centres it on the first line's text, so the mark sits
// the same beside a left and a numeric header. #1235
// Limits: jsdom resolves the cascade, not layout, so this proves the declaration.
it('centres the sort mark on the header text', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} pager={false} />);
  const carets = [...screen.getAllByRole('button')].map((button) => button.querySelector('svg')!);
  expect(carets).toHaveLength(2);
  const css = readFileSync(join(dirname(expect.getState().testPath!), 'DataTable.css'), 'utf8');
  const marginOf = (sheet: string) => {
    const style = document.createElement('style');
    style.textContent = `:root { --line-body: 1.5rem; } ${sheet}`;
    document.head.append(style);
    try { return carets.map((caret) => getComputedStyle(caret).marginTop); } finally { style.remove(); }
  };
  expect(marginOf(css)).toEqual(['4px', '4px']);
  const topAligned = css.replace('  margin-top: calc((var(--line-body) - 16px) / 2);\n', '');
  expect(topAligned).not.toBe(css);
  expect(marginOf(topAligned)).toEqual(['0px', '0px']);
});

it('disables the chevron transition under reduced motion', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} />);
  const caret = screen.getByRole('button', { name: 'Clicks' }).querySelector('svg')!;
  const style = document.createElement('style');
  style.textContent = readFileSync(join(dirname(expect.getState().testPath!), 'DataTable.css'), 'utf8');
  document.head.append(style);
  try {
    const rules = Array.from(style.sheet!.cssRules);
    const normal = rules.find(rule => 'selectorText' in rule && caret.matches((rule as CSSStyleRule).selectorText)) as CSSStyleRule;
    expect(normal.style.getPropertyValue('transition')).toBe('transform var(--dur-fast) var(--ease-out)');
    const reduced = rules.find(rule => 'conditionText' in rule &&
      (rule as CSSMediaRule).conditionText === '(prefers-reduced-motion: reduce)') as CSSMediaRule;
    const override = Array.from(reduced.cssRules).find(rule =>
      'selectorText' in rule && caret.matches((rule as CSSStyleRule).selectorText)) as CSSStyleRule;
    expect(override.style.getPropertyValue('transition')).toBe('none');
  } finally { style.remove(); }
});

// The column pager is retired (#581): a wide table is reached by scrolling it.
// The overflow this reproduces is the exact condition the pager keyed on, so the
// test fails the moment those controls come back. JSDOM supplies no layout, so
// what it cannot say is that the region actually scrolls — browser captures and
// stories/scroll-ring.test.js carry that half.
// The region is a keyboard stop only while it overflows, also after a resize. The sizes
// are set by hand and the observer is called by hand, because JSDOM lays nothing out.
it('offers no column pager when the columns overflow, only the scroll region', () => {
  const resized: (() => void)[] = [];
  vi.stubGlobal('ResizeObserver', class {
    constructor(read: () => void) { resized.push(read); }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  const resize = () => act(() => resized.forEach((read) => read()));
  try {
    render(<DataTable columns={columns} rows={rows} selectable={false} pager={false}
      pinnedIdentity scrollLabel="Ledger" />);
    const region = screen.getByRole('region', { name: 'Ledger' });
    // Nothing overflows yet, so a stop here would scroll nothing.
    expect(region).not.toHaveAttribute('tabindex');
    Object.defineProperties(region, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 450 },
    });
    resize();
    fireEvent.scroll(region);
    for (const name of ['Previous columns', 'More columns']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    expect(screen.queryByRole('group', { name: 'Ledger columns' })).toBeNull();
    // What replaces them: the region is a named keyboard stop, which is what the
    // kit's inward ring and the arrow keys hang off.
    expect(region).toHaveClass('ui-table-scroll');
    expect(region).toHaveAttribute('tabindex', '0');
    // A frame that grows to fit the columns stops being a stop.
    Object.defineProperty(region, 'clientWidth', { configurable: true, value: 450 });
    resize();
    expect(region).not.toHaveAttribute('tabindex');
    // A sticky header that scrolls down keeps the stop too.
    Object.defineProperties(region, {
      clientHeight: { configurable: true, value: 200 },
      scrollHeight: { configurable: true, value: 600 },
    });
    resize();
    expect(region).toHaveAttribute('tabindex', '0');
  } finally { vi.unstubAllGlobals(); }
});

// An engine scrolls a focused control into the frame only when it is fully hidden. JSDOM
// has no scrolling, so this checks the call and its options. A browser measured the result
// in the pull request. A card that scrolls a table directly is the frame too (#888).
it.each(['frame', 'card'])('brings a control that the %s shows in part fully into view on a keyboard focus, and no control outside the table', async (frame) => {
  const user = userEvent.setup();
  const revealed: Element[] = [];
  const reveal = vi.fn(function (this: Element) { revealed.push(this); });
  const own = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = reveal;
  try {
    const table = <DataTable selectable={false} pager={false} pinnedIdentity={frame === 'frame'} scrollLabel="Ledger" rows={rows}
      columns={[...columns, { key: 'name', label: 'Actions', render: (r) => <button type="button">Revoke {r.name}</button> }]} />;
    const after = <button type="button">Export</button>;
    render(frame === 'card' ? <Card>{table}{after}</Card> : <>{table}{after}</>);
    const [first, next] = screen.getAllByRole('button', { name: /^Revoke/ });
    await user.click(first);
    // A click does not move the control it lands on.
    expect(reveal).not.toHaveBeenCalled();
    await user.tab();
    expect(next).toHaveFocus();
    expect(revealed).toEqual([next]);
    expect(reveal).toHaveBeenLastCalledWith({ block: 'nearest', inline: 'nearest' });
    act(() => screen.getByRole('button', { name: 'Export' }).focus({ preventScroll: true }));
    expect(revealed).toEqual([next]);
  } finally { Element.prototype.scrollIntoView = own; }
});

// #500: a column whose body cells hold one link and nothing else can say so, and the kit
// then gives the link the whole cell and the inward focus band. The mark is the consumer's
// because CSS counts elements and not words — src/styles/table-focus.test.js holds what
// the stylesheet does with it, including the cell reading "Invoice 1162" that must not be
// filled. What is held here is that the prop reaches the body cell and nothing else.
it('marks the body cells of a linked column, and never the header', () => {
  const linked = [{ ...columns[0], linked: true }, ...columns.slice(1)];
  render(<DataTable columns={linked} rows={rows} selectable={false} pager={false}
    pinnedIdentity stickyHeader scrollLabel="Ledger" />);

  const header = screen.getByRole('columnheader', { name: 'Name' });
  expect(header).toHaveClass('ui-table__identity');
  // The header holds a label or a sort button, which keeps its own ring.
  expect(header).not.toHaveClass('ui-table__linked');

  const row = screen.getAllByRole('row')[1];
  const cells = within(row).getAllByRole('cell');
  expect(cells[0]).toHaveClass('ui-table__linked');
  expect(cells[0]).toHaveClass('ui-table__identity');
  // Only the column that asked for it: the mark is per column, not per table.
  for (const cell of cells.slice(1)) expect(cell).not.toHaveClass('ui-table__linked');
});

it('leaves every cell unmarked when no column asks for it', () => {
  render(<DataTable columns={columns} rows={rows} selectable={false} pager={false} />);
  expect(document.querySelectorAll('.ui-table__linked')).toHaveLength(0);
});

// #513: the cut the pinned cap draws reached no shipped frame, so the reviewer had to
// inject data to capture it. This holds the story that carries it — a marked cell whose
// whole content is a bare link, and one name longer than the column can draw.
//
// Limit: JSDOM lays nothing out, so the overrun is held as a character count against the
// cap's own basis rather than as a drawn box — 195px of 13px compact text is about 32
// characters. Chromium drew the ellipsis at 390 for the captures on the pull request.
const CAP_IN_CHARACTERS = 32;

it('ships a pinned story whose identity is a filled link and whose longest name overruns', () => {
  const Story = PinnedSortable.render as unknown as () => React.ReactElement;
  render(<Story />);

  const rowEls = screen.getAllByRole('row').slice(1);
  const identities = rowEls.map((row) => within(row).getAllByRole('cell')[0]);
  expect(identities.length).toBeGreaterThan(0);
  for (const cell of identities) {
    expect(cell).toHaveClass('ui-table__identity');
    expect(cell).toHaveClass('ui-table__linked');
    // The fill is written for a link that is all the cell holds; another element
    // beside it drops the cell back to an ordinary one.
    expect(cell.childElementCount).toBe(1);
    expect(cell.firstElementChild?.tagName).toBe('A');
    // A bare anchor: the fill names `a:not([class])`, and a class would miss it.
    expect(cell.firstElementChild).not.toHaveAttribute('class');
  }

  const longest = Math.max(...identities.map((cell) => cell.textContent!.length));
  expect(longest).toBeGreaterThan(CAP_IN_CHARACTERS);
});

/**
 * Rule: the strip that pages a table is never wider than the rows it pages (#504).
 *
 * The pager and the table are siblings — a wrapper around the table would be a third
 * element between a card and the table, and the card bleed reaches the table as a direct
 * child, so the width is measured here instead and applied as a cap.
 *
 * What it does not reach: layout. jsdom computes no widths, so this asks what the
 * component does with a measurement rather than what a browser measures. The numbers
 * themselves are in the pull request, read off Chromium.
 */

// Supplies the two rectangles jsdom has none of: a table `geometry.width` wide whose left edge
// sits at `geometry.tableLeft`, in a host box whose content starts at `geometry.hostLeft`. The
// object is read on every measurement, so a test may move an edge between interactions.
async function measuring<T>(
  geometry: { tableLeft: number; hostLeft: number; width?: number },
  run: (observed: Element[]) => Promise<T>,
): Promise<T> {
  const observed: Element[] = [];
  const realRect = Element.prototype.getBoundingClientRect;
  const realObserver = globalThis.ResizeObserver;
  class Observer {
    constructor(private run: () => void) {}
    observe(el: Element) { observed.push(el); this.run(); }
    disconnect() {}
  }
  globalThis.ResizeObserver = Observer as unknown as typeof ResizeObserver;
  Element.prototype.getBoundingClientRect = function rect(this: Element) {
    const real = realRect.call(this);
    const width = geometry.width ?? 331;
    if (this.matches('table.ui-table')) {
      return { ...real, left: geometry.tableLeft, right: geometry.tableLeft + width, width } as DOMRect;
    }
    if (this.matches('[data-host]')) {
      return { ...real, left: geometry.hostLeft, right: geometry.hostLeft + 900, width: 900 } as DOMRect;
    }
    return real;
  };
  try {
    return await run(observed);
  } finally {
    Element.prototype.getBoundingClientRect = realRect;
    globalThis.ResizeObserver = realObserver;
  }
}

// Returns what the component wrote on the strip, for a table mounted with its pager.
async function stripIn(geometry: { tableLeft: number; hostLeft: number }, props = {}) {
  return measuring(geometry, async () => {
    const { container } = render(
      <div data-host>
        <DataTable columns={columns} rows={rows} pageSize={2} selectable={false} {...props} />
      </div>);
    let box: HTMLElement | null = null;
    await waitFor(() => {
      box = container.querySelector<HTMLElement>('.rx-table-pager');
      expect(box?.style.maxWidth).not.toBe('');
    });
    return { style: box!.style };
  });
}

it('caps its pager at the width of the table it pages', async () => {
  await measuring({ tableLeft: 0, hostLeft: 0 }, async (observed) => {
    const { container } = render(
      <div data-host>
        <DataTable columns={columns} rows={rows} pageSize={2} selectable={false} />
      </div>);
    const box = await waitFor(() => {
      const found = container.querySelector<HTMLElement>('.rx-table-pager');
      expect(found?.style.maxWidth).toBe('331px');
      return found!;
    });
    expect(box.style.marginInlineStart).toBe('');
    expect(box.querySelector('.ui-pager')).not.toBeNull();
    // The table, not the strip: the strip follows what it pages.
    expect(observed.some((el) => el.matches('table.ui-table'))).toBe(true);
  });
});

/**
 * A surface that supplies its own pager can ask for this one later, and the cap has to
 * arrive with the strip. Keyed to the columns and the rows — which such a caller keeps
 * still — the measurement missed the mount and left a 1232px strip under a 111.5px table
 * in Chromium. Unmounting the strip drops the measurement with it, so the next one is
 * capped at its own table rather than at the last one's.
 */
it('caps a pager that mounts after the table, and re-measures a later one', async () => {
  const geometry = { tableLeft: 0, hostLeft: 0, width: 331 };
  await measuring(geometry, async () => {
    function Toggle() {
      const [pager, setPager] = useState(false);
      return (
        <div data-host>
          <button type="button" onClick={() => setPager(!pager)}>Toggle pager</button>
          {/* `columns` and `rows` never change identity: the dependencies the effect
              used to watch are exactly what stays still here. */}
          <DataTable columns={columns} rows={rows} pageSize={2} selectable={false} pager={pager} />
        </div>);
    }
    const { container } = render(<Toggle />);
    const strip = () => container.querySelector<HTMLElement>('.rx-table-pager');
    expect(strip()).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Toggle pager' }));
    await waitFor(() => expect(strip()!.style.maxWidth).toBe('331px'));

    geometry.width = 200;
    await userEvent.click(screen.getByRole('button', { name: 'Toggle pager' }));
    expect(strip()).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Toggle pager' }));
    await waitFor(() => expect(strip()!.style.maxWidth).toBe('200px'));
  });
});

/**
 * `.ui-table-scroll` carries a transparent `border-inline` of `var(--space-1)`, so a sticky or pinned table
 * starts 4px inside its region. A cap that copied the width but not the position left the
 * strip 4px left of the rows at both ends — in the one measurement #504 exists to get right.
 */
it("takes the scroll region's inset, so the strip starts where the rows do", async () => {
  const { style } = await stripIn({ tableLeft: 4, hostLeft: 0 },
    { stickyHeader: true, pinnedIdentity: true });
  expect(style.marginInlineStart).toBe('4px');
  expect(style.maxWidth).toBe('331px');
});

/**
 * A dense table in a card is bled 16px out of the card's text column on purpose, so its
 * columns land on that column's edge. Only the table hangs out: the strip stays inside and
 * ends where the table ends, which is 315 of the table's 331 here.
 */
it('keeps the strip inside the box when the table is bled out of it', async () => {
  const { style } = await stripIn({ tableLeft: 0, hostLeft: 16 }, { dense: true });
  expect(style.marginInlineStart).toBe('');
  expect(style.maxWidth).toBe('315px');
});

/**
 * The gap between a table and its pager is one step of the scale, in both faces. The
 * vanilla sheet declares it on the adjacency a caller writes; this component wraps both
 * parts, so neither selector reaches it and its own sheet carries the same step. Two
 * sheets, one value — which is the thing that drifts.
 */
it('stands its pager off the table by the step the vanilla sheet uses', () => {
  const here = dirname(expect.getState().testPath!);
  const step = /margin-top:\s*var\(--space-4\)/;
  const vanilla = readFileSync(join(here, '../../src/styles/pagination.css'), 'utf8');
  const react = readFileSync(join(here, 'DataTable.css'), 'utf8');
  // Comments out first: both rules carry one that names the other selector.
  const rule = (css: string, selector: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')
    .split('}').find((block) => block.includes(selector));
  expect(rule(vanilla, '.ui-table + .ui-pager')).toMatch(step);
  const mine = rule(react, '.rx-table-pager');
  expect(mine).toMatch(step);
  // The vanilla sheet hangs the step off the strip itself, which is never there when it is
  // empty. This one hangs it off a wrapper that is, so the step asks for the strip.
  expect(mine).toContain('.rx-table-pager:has(.ui-pager)');
  expect([rule(react, '.rx-table-pager--part {'), rule(react, '.rx-table-pager--part:empty')]).toEqual([expect.stringMatching(step), expect.stringMatching(/display:\s*none/)]);
});

/**
 * `Pagination` renders nothing for one page with no size menu, and the wrapper around it
 * stays. A step on the wrapper alone put 16px of empty space under exactly the short table
 * #504 is about, so the selector that carries it asks for a strip to be there.
 */
it('reserves no space under a table whose pager renders nothing', () => {
  const { container } = render(
    <DataTable columns={columns} rows={rows} selectable={false} />);   // one page, no sizes
  const box = container.querySelector('.rx-table-pager');
  expect(box).not.toBeNull();
  expect(box!.querySelector('.ui-pager')).toBeNull();
  expect(container.querySelector('.rx-table-pager:has(.ui-pager)')).toBeNull();

  const paged = render(<DataTable columns={columns} rows={rows} pageSize={2} selectable={false} />);
  expect(paged.container.querySelector('.rx-table-pager:has(.ui-pager)')).not.toBeNull();
});

/**
 * A table that has not been laid out reports zero, and a cap of zero would collapse the
 * strip instead of leaving it alone. This is the case jsdom hands every other test here.
 */
it('leaves the pager alone when there is no width to read', () => {
  const { container } = render(
    <DataTable columns={columns} rows={rows} pageSize={2} selectable={false} />);
  expect(container.querySelector<HTMLElement>('.rx-table-pager')!.style.maxWidth).toBe('');
});

/**
 * The card bleed reaches a dense table through the scroll region as the card's own direct
 * child — `.ui-card > .ui-table-scroll:has(> .ui-table--dense)`. A wrapper between them
 * silently cost every dense React table in a card its bleed, and no gate saw it, so the
 * shape this component renders is asserted here and the selector itself in
 * `src/styles/table.test.js`.
 */
it('renders the scroll region where the card bleed can reach it', () => {
  const { container } = render(
    <div className="ui-card">
      <DataTable columns={columns} rows={rows} pageSize={2} selectable={false} dense
        stickyHeader pinnedIdentity />
    </div>);
  expect(container.querySelector('.ui-card > .ui-table-scroll:has(> .ui-table--dense)')).not.toBeNull();
});

// A table without a sticky or pinned column sits directly in a card, and the card scrolls it
// sideways, so the card is the named keyboard stop the `.ui-table-scroll` frame otherwise is.
// JSDOM lays nothing out, so the observer is called by hand after the sizes are set. #885
it('names the card that scrolls a table directly, and makes it a stop only while it overflows', () => {
  const resized: (() => void)[] = [];
  vi.stubGlobal('ResizeObserver', class {
    constructor(read: () => void) { resized.push(read); }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  const resize = () => act(() => resized.forEach((read) => read()));
  try {
    const { container } = render(
      <div className="ui-card">
        <DataTable columns={columns} rows={rows} selectable={false} pager={false} scrollLabel="Payouts" />
      </div>);
    const card = container.querySelector('.ui-card')!;
    expect(card).toHaveAttribute('role', 'region');
    expect(card).toHaveAttribute('aria-label', 'Payouts');
    // Nothing overflows yet, so a stop here would scroll nothing.
    expect(card).not.toHaveAttribute('tabindex');
    Object.defineProperties(card, {
      clientWidth: { configurable: true, value: 300 },
      scrollWidth: { configurable: true, value: 450 },
    });
    resize();
    expect(card).toHaveAttribute('tabindex', '0');
    Object.defineProperty(card, 'clientWidth', { configurable: true, value: 450 });
    resize();
    expect(card).not.toHaveAttribute('tabindex');
  } finally { vi.unstubAllGlobals(); }
});

it('leaves a link card alone: href keeps the link role and name', () => {
  const { container } = render(
    <Card href="/summary" title="Summary Name Example">
      <DataTable columns={columns} rows={rows} selectable={false} pager={false} />
    </Card>);
  const link = container.querySelector('a.ui-card')!;
  expect(link.tagName).toBe('A');
  expect(link).not.toHaveAttribute('role');
  expect(link).not.toHaveAttribute('aria-label');
  expect(link).toHaveAccessibleName(/Summary Name Example/);
});

it('leaves a card that declares its own role alone', () => {
  const { container } = render(
    <div className="ui-card" role="group">
      <DataTable columns={columns} rows={rows} selectable={false} pager={false} />
    </div>);
  const card = container.querySelector('.ui-card')!;
  expect(card).toHaveAttribute('role', 'group');
  expect(card).not.toHaveAttribute('aria-label');
});

describe('the vanilla table hooks', () => {
  it('maps zebra and hover onto the kit modifiers, with hover on by default', () => {
    const { container, rerender } = render(<DataTable columns={columns} rows={rows} selectable={false} pager={false} />);
    const table = container.querySelector('table')!;
    expect(table).toHaveClass('ui-table--hover');
    expect(table).not.toHaveClass('ui-table--zebra');
    rerender(<DataTable columns={columns} rows={rows} selectable={false} pager={false} zebra hover={false} />);
    expect(container.querySelector('table')).toHaveClass('ui-table--zebra');
    expect(container.querySelector('table')).not.toHaveClass('ui-table--hover');
  });

  // #832: a set width lives on a <col>, so it holds while the rows are empty or reloading.
  // JSDOM does no layout, so this reads the markup only; the browser keeps the width.
  it('writes a set column width on a col, and draws no colgroup without one', () => {
    const { container, rerender } = render(<DataTable selectable={false} pager={false} rows={rows}
      columns={[{ key: 'name', label: 'Name', cell: 'title' }, { key: 'clicks', label: 'Clicks', num: true, width: '12ch' }]} />);
    const cols = [...container.querySelectorAll('colgroup > col')] as HTMLElement[];
    expect(cols.map((c) => c.style.width)).toEqual(['', '12ch']);
    rerender(<DataTable selectable={false} pager={false} rows={[]} columns={[{ key: 'name', label: 'Name' }, { key: 'clicks', label: 'Clicks', width: '12ch' }]} />);
    expect((container.querySelectorAll('colgroup > col')[1] as HTMLElement).style.width).toBe('12ch');
    rerender(<DataTable selectable={false} pager={false} rows={rows} columns={columns} />);
    expect(container.querySelector('colgroup')).toBeNull();
  });

  // #832: a title cell claims the rest of the row, so a cell of a sized column gives the
  // claim up. The edges are measured in src/styles/table-title-width.test.js.
  it('lets the col alone size a sized column, a title column too', () => {
    const { container } = render(<DataTable selectable={false} pager={false} rows={rows}
      columns={[{ key: 'name', label: 'Name', cell: 'title', width: '24ch' }, { key: 'clicks', label: 'Clicks', num: true }]} />);
    const firstRow = container.querySelectorAll('tbody tr')[0].querySelectorAll('td');
    expect(firstRow[0]).toHaveClass('ui-table__title');
    expect((firstRow[0] as HTMLElement).style.width).toBe('auto');
    expect((firstRow[1] as HTMLElement).style.width).toBe('');
  });

  it('lets an unsized title column take the free room when another column has a set width', () => {
    const titled = (width?: string) => render(<DataTable selectable={false} pager={false} rows={rows}
      columns={[{ key: 'name', label: 'Name', cell: 'title' }, { key: 'clicks', label: 'Clicks', num: true, width }]} />)
      .container.querySelector('tbody td.ui-table__title') as HTMLElement;
    expect(titled('10ch').style.width).toBe('auto');
    // Without a set width the title cell keeps its claim on the rest of the row.
    expect(titled().style.width).toBe('');
  });

  it('gives the selection column its own col, so a set width lands on its own column', () => {
    const { container } = render(<DataTable rows={rows} selected={new Set()} onToggle={() => {}} onTogglePage={() => {}}
      columns={[{ key: 'name', label: 'Name' }, { key: 'clicks', label: 'Clicks', width: '12ch' }]} />);
    const cols = [...container.querySelectorAll('colgroup > col')] as HTMLElement[];
    expect(cols).toHaveLength(3);
    expect(cols[2].style.width).toBe('12ch');
  });

  it('ignores the deprecated stack prop, so a phone table keeps its columns', () => {
    const { container } = render(<DataTable selectable={false} pager={false} stack rows={rows}
      columns={[{ key: 'name', label: 'Name', rowHeader: true }, { key: 'clicks', label: 'Clicks', num: true }]} />);
    expect(container.querySelector('table')).not.toHaveClass('ui-table--stack');
    expect(container.querySelector('[role], [data-label]')).toBeNull();
  });

  it('puts a table that does not scroll directly in its parent, so a card can bleed it', () => {
    const { container } = render(<div className="ui-card"><DataTable columns={columns} rows={rows} selectable={false} pager={false} density="dense" /></div>);
    expect(container.querySelector('.ui-card > table.ui-table--dense')).not.toBeNull();
  });

  it('marks target, dead and current rows', () => {
    const { container } = render(<DataTable columns={columns} rows={rows} selectable={false} pager={false}
      rowState={(r) => (r.name === 'A' ? 'target' : r.name === 'B' ? 'dead' : 'current')} />);
    const row = (name: string) => screen.getByText(name).closest('tr')!;
    expect(row('A')).toHaveClass('is-target');
    expect(row('B')).toHaveClass('is-dead');
    expect(row('C')).toHaveClass('is-current');
    expect([...container.querySelectorAll('tbody tr[aria-current]')]).toEqual([row('C')]);
  });

  it('renders cell classes, row headers, a caption and a footer', () => {
    const { container } = render(<DataTable selectable={false} pager={false} caption="Totals" rows={rows}
      columns={[{ key: 'name', label: 'Name', rowHeader: true, cell: 'title' }, { key: 'clicks', label: 'Clicks', num: true, cell: 'strong' }]}
      footer={<tr><th scope="row">Total</th><td className="ui-table__num">60</td></tr>} />);
    expect(container.querySelector('caption')).toHaveClass('ui-sr');
    expect(container.querySelector('tbody th[scope="row"]')).toHaveClass('ui-table__title');
    expect(container.querySelector('tbody td')).toHaveClass('ui-table__num', 'ui-table__num--strong');
    expect(container.querySelector('tfoot th[scope="row"]')).toHaveTextContent('Total');
  });
});
