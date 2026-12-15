import { useState } from 'react';
import { Dropdown } from '../Dropdown';
import { BandFrame, BandTable, type Heads, type Rows } from './band-frame';

type Section = { id: 'accounts' | 'payments'; label: string; icon: string; heads: Heads };
type Business = { id: string; label: string; tables: Record<Section['id'], Rows> };

const SECTIONS: Section[] = [
  { id: 'accounts', label: 'Accounts', icon: 'wallet', heads: ['Account', 'Kind', 'Balance'] },
  { id: 'payments', label: 'Payments', icon: 'transfer', heads: ['Payee', 'Sent', 'Amount'] },
];

const BUSINESSES: Business[] = [
  { id: 'bakery', label: 'Linden Bakery', tables: {
    accounts: [['Main account', 'Current', '18,420.55'], ['Savings', 'Deposit', '42,000.00'], ['Tax reserve', 'Deposit', '9,310.20']],
    payments: [['Harbor Print', '14 Dec', '412.00'], ['Northside Rent', '1 Dec', '1,200.00'], ['Mill Road Flour', '28 Nov', '86.40']],
  } },
  { id: 'wholesale', label: 'Linden Wholesale', tables: {
    accounts: [['Main account', 'Current', '61,075.10'], ['Supplier account', 'Current', '12,640.00']],
    payments: [['Mill Road Flour', '12 Dec', '5,310.00'], ['Quay Transport', '9 Dec', '940.00']],
  } },
  { id: 'cafe', label: 'Pine Street Cafe', tables: {
    accounts: [['Main account', 'Current', '4,902.35'], ['Tips', 'Current', '318.00'], ['Tax reserve', 'Deposit', '2,150.00']],
    payments: [['Linden Wholesale', '13 Dec', '1,265.50'], ['Pine Street Rent', '1 Dec', '1,850.00']],
  } },
];

export type BusinessSwitchProps = {
  defaultBusiness?: string;
  onBusiness?: (business: string) => void;
};

export function BusinessSwitch({ defaultBusiness = 'bakery', onBusiness }: BusinessSwitchProps) {
  const [businessId, setBusinessId] = useState(defaultBusiness);
  const [path, setPath] = useState('/banking/accounts');
  const business = BUSINESSES.find((item) => item.id === businessId) ?? BUSINESSES[0];
  const section = SECTIONS.find((item) => path.endsWith(`/${item.id}`)) ?? SECTIONS[0];
  const pick = (picked: string | number | undefined) => {
    if (picked == null) return;
    setBusinessId(String(picked));
    onBusiness?.(String(picked));
  };
  const menu = <Dropdown variant="select" ariaLabel="Business" selectedValue={business.id} onSelect={pick}
    items={BUSINESSES.map((item) => ({ label: item.label, value: item.id, selected: item.id === business.id }))} />;
  return <BandFrame word="Banking" pathname={`/banking/${section.id}`} title={section.label}
    sections={SECTIONS.map((item) => ({ href: `/banking/${item.id}`, label: item.label, icon: item.icon }))}
    bandControl={menu} onPath={setPath}>
    <BandTable id={`${business.id}-${section.id}`} label={section.label} heads={section.heads} rows={business.tables[section.id]} />
  </BandFrame>;
}
