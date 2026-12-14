import type { ReactNode } from 'react';
import { useKitWords } from '../KitWords';
import { CELL_CLASS, pinnedColumn, type Column, type PinnedIdentity } from './columns';

function cellProps<T>(column: Column<T>, index: number, sized: boolean, pinnedIdentity: PinnedIdentity<T>) {
  return {
    className: [column.num && 'ui-table__num', column.cell && CELL_CLASS[column.cell],
      pinnedColumn(pinnedIdentity, column.key, index) && 'ui-table__identity',
      column.linked && 'ui-table__linked', column.className].filter(Boolean).join(' ') || undefined,
    style: column.width || (sized && column.cell === 'title') ? { width: 'auto' } : undefined,
  };
}

function TablePreviewRows<T>({ columns, sized, pinnedIdentity, selectable }: {
  columns: Column<T>[]; sized: boolean; pinnedIdentity: PinnedIdentity<T>; selectable: boolean;
}) {
  return <tbody className="rx-table-preview" aria-hidden="true">
    {[0, 1, 2, 3].map((row) => <tr key={row} className="ui-table__empty">
      {selectable && <td className="ui-table__selection" />}
      {columns.map((column, index) => <td key={column.key} {...cellProps(column, index, sized, pinnedIdentity)}><span /></td>)}
    </tr>)}
  </tbody>;
}

export function TableBody<T extends { name: string }>({ columns, rows, sized, pinnedIdentity, rowState, empty, loading, preview, selection }: {
  columns: Column<T>[]; rows: T[]; sized: boolean; pinnedIdentity: PinnedIdentity<T>;
  rowState?: (row: T) => 'target' | 'dead' | undefined; empty?: ReactNode; loading: boolean; preview?: boolean;
  /** The selection cell of a row, or nothing for a table without selection. */
  selection?: (row: T) => ReactNode;
}) {
  const words = useKitWords();
  return (
    <>
      {preview && <TablePreviewRows columns={columns} sized={sized} pinnedIdentity={pinnedIdentity} selectable={Boolean(selection)} />}
      <tbody>
        {!rows.length && <tr className="ui-table__empty"><td colSpan={columns.length + (selection ? 1 : 0)}>{loading ? words.loadingRows : empty === undefined ? words.noRows : empty}</td></tr>}
        {rows.map((r) => (
          <tr key={r.name}
            className={rowState?.(r) ? `is-${rowState(r)}` : undefined}>
            {selection ? selection(r) : null}
            {columns.map((c, columnIndex) => {
              const Cell = c.rowHeader ? 'th' : 'td';
              return (
                // A set width lives on the col alone. In a table with a set width, a title
                // cell gives up its claim on the rest of the row, so the edges hold when the
                // rows arrive: the free room goes to the unsized columns in both states. #832
                <Cell key={c.key} scope={c.rowHeader ? 'row' : undefined} {...cellProps(c, columnIndex, sized, pinnedIdentity)}>
                  {c.render ? c.render(r) : String(r[c.key])}
                </Cell>
              );
            })}
          </tr>
        ))}
      </tbody>
    </>
  );
}
