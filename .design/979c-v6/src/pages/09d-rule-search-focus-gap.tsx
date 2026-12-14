import { useState } from 'react';
import { Dropdown } from '../../../../react/src';
import { CATEGORIES, mount, useVariant } from '../shared';
import { RulePage } from '../rules';

const ITEMS = CATEGORIES.map(label => ({ label, value: label }));

function Menu({ gap }: { gap: boolean }) {
  const [value, setValue] = useState(CATEGORIES[0]);
  return <div className={`proto-rule__menu proto-ring${gap ? ' proto-ring--gap' : ''}`}>
    <Dropdown variant="select" ariaLabel="Category" items={ITEMS} value={value} selectedValue={value} search open onOpenChange={() => {}} onSelect={next => setValue(String(next))} />
  </div>;
}

function App() {
  useVariant();
  return <RulePage title="Keep the current focus rule"
    current={{ text: 'Show the kit ring on visible focus, and keep a focused field’s border. Do: ring a button with a clear gap, and a field right outside its border.', result: <Menu gap={false} /> }}
    proposed={{ text: 'Keep the current rule. The focus-gap change is rejected.', result: <Menu gap={false} /> }} />;
}

mount(App);
