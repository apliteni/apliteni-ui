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

export type TableGroup<T> = {
  by: (row: T) => string;
  heading?: (label: string, rows: T[]) => ReactNode;
  total?: (rows: T[]) => ReactNode;
};

type BodyProps<T> = {
  columns: Column<T>[]; rows: T[]; sized: boolean; pinnedIdentity: PinnedIdentity<T>;
  rowState?: (row: T) => 'target' | 'dead' | 'current' | undefined; empty?: ReactNode; loading: boolean; preview?: boolean;
  selection?: (row: T) => ReactNode;
  group?: TableGroup<T>;
};

function Rows<T extends { name: string }>({ columns, rows, sized, pinnedIdentity, rowState, selection }: BodyProps<T>) {
  return rows.map((row) => {
    const state = rowState?.(row);
    return <tr key={row.name} className={state ? `is-${state}` : undefined} aria-current={state === 'current' || undefined}>
      {selection?.(row)}
      {columns.map((column, index) => {
        const Cell = column.rowHeader ? 'th' : 'td';
        return <Cell key={column.key} scope={column.rowHeader ? 'row' : undefined} {...cellProps(column, index, sized, pinnedIdentity)}>
          {column.render ? column.render(row) : String(row[column.key])}
        </Cell>;
      })}
    </tr>;
  });
}

export function TableBody<T extends { name: string }>(props: BodyProps<T>) {
  const { columns, rows, sized, pinnedIdentity, empty, loading, preview, selection, group } = props;
  const words = useKitWords();
  const cells = columns.length + Number(!!selection);
  return <>
    {preview && <TablePreviewRows columns={columns} sized={sized} pinnedIdentity={pinnedIdentity} selectable={Boolean(selection)} />}
    {group && rows.length ? <GroupedRows {...props} group={group} cells={cells} /> : <tbody>
      {!rows.length && <tr className="ui-table__empty"><td colSpan={cells}>{loading ? words.loadingRows : empty === undefined ? words.noRows : empty}</td></tr>}
      <Rows {...props} />
    </tbody>}
  </>;
}

function GroupedRows<T extends { name: string }>({ group, cells, ...props }: BodyProps<T> & { group: TableGroup<T>; cells: number }) {
  const groups = new Map<string, T[]>();
  for (const row of props.rows) {
    const label = group.by(row);
    const list = groups.get(label);
    if (list) list.push(row);
    else groups.set(label, [row]);
  }
  const total = cells > 1 ? group.total : undefined;
  return [...groups].map(([label, rows]) => <tbody key={label}>
    <tr className="rx-table-group">
      <th scope="rowgroup" colSpan={cells - Number(!!total)}>{group.heading?.(label, rows) ?? label}</th>
      {total && <td className="ui-table__num">{total(rows)}</td>}
    </tr>
    <Rows {...props} rows={rows} />
  </tbody>);
}
