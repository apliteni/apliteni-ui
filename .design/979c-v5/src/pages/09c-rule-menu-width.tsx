import { useLayoutEffect, useRef, useState } from 'react';
import { Dropdown } from '../../../../react/src';
import { RulePage } from '../rules';
import { mount, useVariant } from '../shared';

const ITEMS = ['Bank fees', 'Equipment rental and maintenance contracts', 'Insurance', 'Legal, accounting and professional services', 'Marketing', 'Meals', 'Office supplies', 'Rent', 'Sales', 'Shipping',
  'Software', 'Taxes', 'Training', 'Travel'].map(label => ({ label, value: label }));

function Menu({ fit }: { fit: boolean }) {
  const [value, setValue] = useState('Bank fees');
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = box.current?.querySelector<HTMLElement>('.proto-menu-fit');
    if (panel) panel.style.minInlineSize = `${panel.getBoundingClientRect().width}px`;
  }, []);
  return <div ref={box} className="proto-rule__menu">
    <Dropdown variant="select" size="sm" ariaLabel="Category" items={ITEMS} value={value} selectedValue={value} search open panelClass={fit ? 'proto-menu-fit' : undefined}
      onOpenChange={() => {}} onSelect={next => setValue(String(next))} />
  </div>;
}

function App() {
  useVariant();
  return <RulePage title="A menu as wide as its longest option"
    current={{ text: 'Give a dropdown a search field at ten options, or whenever its options come from data, and size a form dropdown or native select to its longest option up to the field width.', result: <Menu fit={false} /> }}
    proposed={{ text: 'Give a dropdown search at ten options or when options come from data. Size its menu for the longest option, up to 420 px and within the viewport. Wrap longer options. Keep that width while searching. Size a form trigger to its longest option within the field width.', result: <Menu fit /> }} />;
}

mount(App);
