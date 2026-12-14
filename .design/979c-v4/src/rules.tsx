import type { ReactNode } from 'react';
import { Card, DataTable } from '../../../react/src';
import { COLUMNS, type Tx } from './shared';

type Side = { text: string; result: ReactNode | ReactNode[] };

export function RulePage({ title, current, proposed }: { title: string; current: Side; proposed: Side }) {
  return <main className="ui-app__main proto-page">
    <h1>{title}</h1>
    <div className="proto-rule">
      {[{ name: 'Current rule', side: current }, { name: 'Proposed rule', side: proposed }].map(({ name, side }) => {
        const results = Array.isArray(side.result) ? side.result : [side.result];
        return <section key={name} className="proto-rule__side" style={{ gridRow: `span ${results.length + 2}` }}>
          <h2 className="ui-section-title">{name}</h2>
          <p className="proto-rule__text">{side.text}</p>
          {results.map((result, index) => <div key={index} className="proto-rule__result">{result}</div>)}
        </section>;
      })}
    </div>
  </main>;
}

export function Rows({ label, rows, footer, empty }: { label: string; rows: Tx[]; footer?: ReactNode; empty?: ReactNode }) {
  return <Card elevation="flat"><DataTable columns={COLUMNS as never} rows={rows} selectable={false} pager={false} scroll scrollLabel={label} caption={label} footer={footer} empty={empty} /></Card>;
}
