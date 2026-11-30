// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { useState, type ReactNode } from 'react';
import { GuidelinePage } from '../_guideline';
import { Switch } from '../../react/src/Switch';
import { Button } from '../../react/src/primitives/Button';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_microcopy.js';

const content = await loadGuideline('microcopy.md', new URL('../../guidelines/microcopy.md', import.meta.url));

// A setting or a notice as a screen shows it, with the name a screen reader says printed
// under it, so the difference is visible without a screen reader. why: #877, rev_410ee3d67d2b/d19
const Named = ({ lab, name, children }: { lab: string; name: string; children: ReactNode }) =>
  <div className="gl-stage">
    <div className="ui-card__row"><div className="lab">{lab}</div>{children}</div>
    <dl className="gm-name"><dt>Accessible name</dt><dd>{name}</dd></dl>
  </div>;

const SETTING = 'In-app notifications';
// The good switch renames itself when the reader presses it.
const StateSwitch = () => {
  const [on, setOn] = useState(true);
  const name = `${SETTING}, ${on ? 'on' : 'off'}`;
  return <Named lab={SETTING} name={name}><Switch checked={on} onChange={event => setOn(event.target.checked)} label={name} /></Named>;
};

// The good close button answers its press, and keeps its place and the focus.
const Dismiss = () => {
  const [gone, setGone] = useState(false);
  const dismiss = () => setGone(true);
  return <Named lab={gone ? 'Notice dismissed' : 'Export ready'} name="Dismiss">
    <Button variant="ghost" icon="x" iconOnly onClick={dismiss}>Dismiss</Button>
  </Named>;
};

const specimens = [
  { id: 'state-not-destination',
    do: () => <StateSwitch />,
    dont: () => <Named lab={SETTING} name="Turn off in-app notifications"><Switch defaultChecked label="Turn off in-app notifications" /></Named> },
  { id: 'never-nameless',
    do: () => <Dismiss />,
    // The picture of a nameless button. Its readout says it has no name, and the page names
    // it as an example, so the page itself has no nameless control. why: #877, rev_410ee3d67d2b/d19
    dont: () => <Named lab="Export ready" name="None in the example"><Button variant="ghost" icon="x" iconOnly aria-label="Unnamed button example" /></Named> },
];

const meta: Meta = { title: 'Guidelines/Microcopy and tone', parameters: { layout: 'fullscreen' } };
export default meta;

export const Microcopy: StoryObj = {
  name: 'Microcopy and tone',
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
