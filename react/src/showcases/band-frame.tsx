import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { AppShell, type AppShellSection } from '../AppShell';
import { Card } from '../primitives/Card';
import { DataTable, type Column } from '../DataTable';
import { NumericValue } from '../TableValues';

export type Heads = [string, string, string];
export type Rows = [string, string, string][];
type Row = { name: string; first: string; second: string; amount: string };

const columns = ([first, second, amount]: Heads): Column<Row>[] => [
  { key: 'first', label: first, cell: 'title' },
  { key: 'second', label: second },
  { key: 'amount', label: amount, num: true, render: (row) => <NumericValue value={row.amount} unit="€" /> },
];

export function BandTable({ id, label, heads, rows }: { id: string; label: string; heads: Heads; rows: Rows }) {
  return <Card elevation="flat">
    <DataTable key={id} columns={columns(heads)} selectable={false} pager={false} scroll scrollLabel={label}
      rows={rows.map(([first, second, amount], i) => ({ name: `${id}-${i}`, first, second, amount }))} />
  </Card>;
}

type BandFrameProps = { word: string; pathname: string; title: string; sections: AppShellSection[];
  bandControl: ReactNode; onPath: (href: string) => void; children: ReactNode };

export function BandFrame({ word, pathname, title, sections, bandControl, onPath, children }: BandFrameProps) {
  const link = (href: string, props: ComponentPropsWithoutRef<'a'>) => <a {...props} onClick={(event) => {
    props.onClick?.(event);
    event.preventDefault();
    onPath(href);
  }} />;
  return <AppShell word={word} brandHref="#" pathname={pathname} title={title} sections={sections} bandControl={bandControl}
    renderLink={(section, props) => link(section.href, props)} account={{ name: 'Dana Reyes', email: 'dana@example.com' }} onSignOut={() => {}}>
    {children}
  </AppShell>;
}
