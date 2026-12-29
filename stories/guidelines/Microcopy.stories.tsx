// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { useState, type ReactNode } from 'react';
import { ConfirmPicture, GuidelinePage } from '../_guideline';
import { Switch } from '../../react/src/Switch';
import { Button } from '../../react/src/primitives/Button';
import { TextField } from '../../react/src/Field';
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

// A plain control picture for the lean-word rules, without the accessible-name
// readout the naming rules print under their controls.
const Stage = ({ children }: { children: ReactNode }) => <div className="gl-stage">{children}</div>;
const Row = ({ children }: { children: ReactNode }) => <div className="gm-row">{children}</div>;

const specimens = [
  { id: 'state-not-destination',
    do: () => <StateSwitch />,
    dont: () => <Named lab={SETTING} name="Turn off in-app notifications"><Switch defaultChecked label="Turn off in-app notifications" /></Named> },
  { id: 'never-nameless',
    do: () => <Dismiss />,
    // The picture of a nameless button. Its readout says it has no name, and the page names
    // it as an example, so the page itself has no nameless control. why: #877, rev_410ee3d67d2b/d19
    dont: () => <Named lab="Export ready" name="None in the example"><Button variant="ghost" icon="x" iconOnly aria-label="Unnamed button example" /></Named> },
  { id: 'lean-words',
    do: () => <Stage><TextField label="Email" /></Stage>,
    dont: () => <Stage><TextField label="Email" hint="Enter the email address you use to sign in." /></Stage> },
  { id: 'label-names-action',
    do: () => <Row><Button variant="primary">Save changes</Button><Button>Cancel</Button></Row>,
    dont: () => <Row><Button variant="primary">OK</Button><Button>Cancel</Button></Row> },
  { id: 'dialog-body-acts',
    do: () => <div className="gl-stage gl-stage--confirm"><ConfirmPicture title="Delete the invoice?" body="This removes the invoice and every payment in it, and cannot be undone." confirmLabel="Delete" cancelLabel="Cancel" /></div>,
    dont: () => <div className="gl-stage gl-stage--confirm"><ConfirmPicture title="Delete the invoice?" body="This action cannot be undone and will permanently remove the invoice and every payment in it. Are you sure you want to continue?" confirmLabel="Delete" cancelLabel="Cancel" /></div> },
];

const meta: Meta = { title: 'Guidelines/Microcopy and tone', parameters: { layout: 'fullscreen' } };
export default meta;

export const Microcopy: StoryObj = {
  name: 'Microcopy and tone',
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
