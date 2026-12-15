import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { icon } from '@apliteni/apliteni-ui';
import { Card, DataTable, Dropdown, NumericValue, TopBar, type DropdownEntry } from '../../../../react/src';
import { mount, useVariant } from '../shared';

type Business = { id: string; label: string; accounts: [string, string, string][] };
type Row = { name: string; account: string; kind: string; balance: string };

const BUSINESSES: Business[] = [
  { id: 'bakery', label: 'Linden Bakery', accounts: [['Main account', 'Current', '18,420.55'], ['Savings', 'Deposit', '42,000.00'], ['Tax reserve', 'Deposit', '9,310.20']] },
  { id: 'wholesale', label: 'Linden Wholesale', accounts: [['Main account', 'Current', '61,075.10'], ['Supplier account', 'Current', '12,640.00']] },
  { id: 'cafe', label: 'Pine Street Cafe', accounts: [['Main account', 'Current', '4,902.35'], ['Tips', 'Current', '318.00'], ['Tax reserve', 'Deposit', '2,150.00']] },
];

const COLUMNS = [
  { key: 'account' as const, label: 'Account', cell: 'title' as const },
  { key: 'kind' as const, label: 'Kind' },
  { key: 'balance' as const, label: 'Balance', num: true, render: (row: Row) => <NumericValue value={row.balance} unit="€" /> },
];

const ROWS: DropdownEntry[] = [{ label: 'Preferences', value: 'prefs' }, { label: 'Access & agents', value: 'access' }, { label: 'Business', value: 'business' }, '---', { label: 'Sign out', value: 'sign-out' }];
const glyph = (name: string, className: string) => <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon(name) }} />;

/* The kit AccountMenu with one more row. The Business row and its submenu copy the Theme row of the kit menu.
   The trigger takes its name from its content, as the account trigger of AppShell does. */
function AccountMenu({ name, email, business, onBusiness }: { name: string; email: string; business: Business; onBusiness: (id: string) => void }) {
  const [sub, setSub] = useState(false);
  const refocus = useRef(false);
  const row = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const close = () => { refocus.current = true; setSub(false); };
  const subKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    const rows = [...e.currentTarget.querySelectorAll<HTMLElement>('.ui-dropdown__item')];
    const i = rows.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') rows[(i + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length]?.focus();
    else if (e.key === 'Home' || e.key === 'End') rows[e.key === 'Home' ? 0 : rows.length - 1]?.focus();
    else if (e.key === 'Enter' || e.key === ' ') rows[i]?.click();
    else if (e.key === 'ArrowLeft' || e.key === 'Escape') close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  useEffect(() => {
    if (sub) list.current?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]')?.focus();
    else if (refocus.current) { refocus.current = false; row.current?.focus(); }
  }, [sub]);
  const mark = name.split(' ').map((word) => word[0]).join('');
  const choices = <div ref={list} role="menu" aria-label="Business" className="ui-dropdown__sub" onClick={(e) => e.stopPropagation()} onKeyDown={subKeys}>
    <div role="menuitem" tabIndex={-1} className="ui-dropdown__item" aria-label="Back from Business" onClick={close}>
      {glyph('chevronLeft', 'ui-dropdown__ic')}
      <span className="ui-dropdown__main"><span className="ui-dropdown__label">Business</span></span>
    </div>
    {BUSINESSES.map((item) => <div key={item.id} role="menuitemradio" aria-checked={item.id === business.id} tabIndex={-1}
      className={`ui-dropdown__item${item.id === business.id ? ' is-selected' : ''}`} onClick={() => { onBusiness(item.id); close(); }}>
      <span className="ui-dropdown__main"><span className="ui-dropdown__label">{item.label}</span></span>
      {glyph('check', 'ui-dropdown__tick')}
    </div>)}
  </div>;
  return <div className="acct on">
    <Dropdown variant="menu" align="end" chevron={false} triggerClass="avatar" panelClass={`amenu${sub ? ' is-sub' : ''}`}
      onOpenChange={(next) => { if (!next) setSub(false); }}
      triggerContent={<><span className="ui-sr">Signed in as {name}, {email}</span><span className="ui-dropdown__text" aria-hidden="true">{mark}</span></>}
      header={<div className="ahead"><span className="avatar">{mark}</span><span className="aw"><span className="anm">{name}</span><span className="aem" title={email}>{email}</span></span></div>}
      items={ROWS}
      row={(item, props) => item.value === 'business' ? <>
        <div {...props} ref={row} aria-haspopup="menu" aria-expanded={sub}
          onClick={(e) => { e.stopPropagation(); setSub((v) => !v); }}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); setSub(true); } }}>
          <span className="ui-dropdown__main"><span className="ui-dropdown__label">Business</span></span>
          <span className="ui-dropdown__aside">{business.label}</span>
          {glyph('chevronRight', 'ui-dropdown__more')}
        </div>
        {sub && choices}
      </> : <a {...props} href={`#${item.value}`} className={[props.className, item.value === 'sign-out' && 'aout'].filter(Boolean).join(' ')}>
        <span className="ui-dropdown__main"><span className="ui-dropdown__label">{item.label}</span></span>
      </a>} />
  </div>;
}

function App() {
  useVariant();
  const [id, setId] = useState('bakery');
  const business = BUSINESSES.find((item) => item.id === id)!;
  return <>
    <TopBar word="Banking" brandHref="#" account={<AccountMenu name="Dana Reyes" email="dana@example.com" business={business} onBusiness={setId} />} />
    <main className="ui-app__main proto-page">
      <h1>{business.label}</h1>
      <div className="ui-app__body">
        <Card elevation="flat" title="Accounts"><DataTable columns={COLUMNS} selectable={false} pager={false} scroll scrollLabel="Accounts"
          rows={business.accounts.map(([account, kind, balance], i) => ({ name: `${business.id}-${i}`, account, kind, balance }))} /></Card>
      </div>
    </main>
  </>;
}

mount(App);
