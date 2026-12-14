export type StillColumn = { label: string; share: number; num?: boolean };

export function StillTable({ caption, columns, rows = 4 }: { caption: string; columns: StillColumn[]; rows?: number }) {
  return <table className="ui-table proto-still">
    <caption className="ui-sr">{caption}</caption>
    <colgroup>{columns.map(column => <col key={column.label} style={{ width: `${column.share}%` }} />)}</colgroup>
    <thead><tr>{columns.map(column => <th key={column.label} scope="col" className={column.num ? 'ui-table__num' : undefined}>{column.label}</th>)}</tr></thead>
    <tbody aria-hidden="true">
      {Array.from({ length: rows }, (_, row) => <tr key={row} className="proto-still__row">
        {columns.map(column => <td key={column.label}><span className="proto-still__bar" /></td>)}
      </tr>)}
    </tbody>
  </table>;
}
