import type { StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Dropdown, type DropdownItem } from './Dropdown';
import { Field } from './Field';
import { Card } from './primitives/Card';
import person from '../../stories/assets/demo-person.png';

export default { id: 'react-dropdown-pinned', title: 'Components/Dropdown pinned row and logos', component: Dropdown };

const PEOPLE: DropdownItem[] = ['Avery Example', 'Jordan Okafor', 'Mia Chen', 'Noor Haddad', 'Sam Rivera', 'Lena Novak']
  .map((name) => ({ label: name, value: name, avatar: { key: name, name, src: name === 'Jordan Okafor' ? person : undefined } }));
const NOBODY: DropdownItem = { label: 'Nobody', value: '', avatar: { empty: true } };

const PRODUCTS: DropdownItem[] = [
  { label: 'Invoicer', value: 'invoicer', logo: { key: 'invoicer', name: 'Invoicer', src: 'demo-assets/demo-logo.svg' } },
  { label: 'Formcraft', value: 'formcraft', logo: { key: 'formcraft', name: 'Formcraft' } },
  { label: 'Shiftboard', value: 'shiftboard', logo: { key: 'shiftboard', name: 'Shiftboard', src: 'photo-not-found.png' } },
];

export const PinnedRow: StoryObj<typeof Dropdown> = {
  render: () => {
    const [owner, setOwner] = useState('Jordan Okafor');
    return (
      <div style={{ width: 'min(100%, 420px)' }}><Card>
        <Field label="Transfer to">{(control) => (
          <Dropdown {...control} variant="select" items={PEOPLE} pinned={NOBODY} selectedValue={owner}
            onSelect={(value) => setOwner(String(value))} search={{ count: PEOPLE.length }} defaultOpen />
        )}</Field>
      </Card></div>
    );
  },
};

export const SeveralPeople: StoryObj<typeof Dropdown> = {
  render: () => {
    const [on, setOn] = useState(['Avery Example', 'Jordan Okafor', 'Mia Chen']);
    const checked = (item: DropdownItem) => ({ ...item, selected: on.includes(String(item.value)) });
    return (
      <Dropdown multiple ariaLabel="Owners" placeholder="Owners" items={PEOPLE.map(checked)} pinned={checked(NOBODY)} search defaultOpen
        onSelect={(value) => setOn((now) => (now.includes(String(value)) ? now.filter((name) => name !== value) : [...now, String(value)]))} />
    );
  },
};

export const PinnedRowWithoutSearch: StoryObj<typeof Dropdown> = {
  render: () => (
    <Dropdown variant="select" ariaLabel="Row" pinned={{ label: 'No row', value: 'none' }} defaultOpen
      items={Array.from({ length: 30 }, (_, i) => ({ label: `Row ${i + 1}`, value: i + 1 }))} />
  ),
};

export const ProductLogos: StoryObj<typeof Dropdown> = {
  render: () => <Dropdown variant="select" ariaLabel="Product" items={PRODUCTS} selectedValue="invoicer" defaultOpen />,
};

export const LetterLogoChosen: StoryObj<typeof Dropdown> = {
  render: () => <Dropdown variant="select" ariaLabel="Product" items={PRODUCTS} selectedValue="formcraft" search defaultOpen />,
};

export const SmallMarks: StoryObj<typeof Dropdown> = {
  render: () => (
    <div className="ui-toolbar">
      <Dropdown size="sm" variant="select" ariaLabel="Owner" items={PEOPLE} selectedValue="Avery Example" />
      <Dropdown size="sm" variant="select" ariaLabel="Product" items={PRODUCTS} selectedValue="formcraft" />
    </div>
  ),
};

export const GhostMarks: StoryObj<typeof Dropdown> = {
  render: () => (
    <div style={{ width: 'min(100%, 420px)' }}>
      <div className="ui-stack">
        <Field label="Owner">{(control) => <Dropdown {...control} ghost variant="select" items={PEOPLE} selectedValue="Jordan Okafor" />}</Field>
        <Field label="Product">{(control) => <Dropdown {...control} ghost variant="select" items={PRODUCTS} selectedValue="formcraft" />}</Field>
        <div className="ui-toolbar"><Dropdown ghost variant="select" ariaLabel="Reviewer" items={PEOPLE} selectedValue="Avery Example" /></div>
      </div>
    </div>
  ),
};
