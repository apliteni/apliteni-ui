// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { useState, type ReactNode } from 'react';
import { GuidelinePage, NoticePicture } from '../_guideline';
import { Badge } from '../../react/src/primitives/Badge';
import { Button } from '../../react/src/primitives/Button';
import { Card } from '../../react/src/primitives/Card';
import { Icon } from '../../react/src/primitives/Icon';
import { Crossfade } from '../../react/src/Crossfade';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_motion.js';

const content = await loadGuideline('motion.md', new URL('../../guidelines/motion.md', import.meta.url));

// Each pair is live: a press changes the result beside the button, the Do with the kit's
// motion and the Don't with the motion the rule forbids. Nothing moves until a press, and
// the kit's reduced-motion net stops every motion here when the reader asks for less.
const Demo = ({ children }: { children: ReactNode }) => <div className="gm-demo">{children}</div>;

// A notice that arrives after load. Each press brings a new one, so the Do enters again.
const Notice = ({ enter }: { enter: boolean }) => {
  const [shown, setShown] = useState(0);
  return <Demo>
    <Button onClick={() => setShown(n => n + 1)}>Show notice</Button>
    <div className="gm-result">
      {shown === 0
        ? <span>No notices</span>
        : <div key={shown} className={enter ? 'm-slide-up' : undefined}>
          <NoticePicture tone="success" title="Export ready" close={false} />
        </div>}
    </div>
  </Demo>;
};

// A count that changes in place: cross-faded by the kit, or swapped in one frame.
const Count = ({ fade }: { fade: boolean }) => {
  const [count, setCount] = useState(3);
  return <Demo>
    <Button onClick={() => setCount(n => n + 1)}>Add item</Button>
    <span className="gm-count">{fade ? <Crossfade value={count} /> : count} items</span>
  </Demo>;
};

// A caret that turns when its details open: 150ms in the Do, 300ms in the Don't.
const Details = ({ slow }: { slow: boolean }) => {
  const [open, setOpen] = useState(false);
  return <Demo>
    <Button aria-expanded={open} onClick={() => setOpen(o => !o)}
      leading={<span className={slow ? 'gm-caret gm-caret--slow' : 'gm-caret'}><Icon name="chevronDown" /></span>}>Details</Button>
    <span>{open ? 'Open' : 'Closed'}</span>
  </Demo>;
};

// A button's hover: the kit's at once, or faded in over 150ms.
const Hover = ({ fade }: { fade: boolean }) => <Demo>
  <Button className={fade ? 'gm-hover-fade' : undefined}>Hover or focus</Button>
</Demo>;

// A panel that comes and goes: --ease with linear visibility, or CSS ease for both.
const Panel = ({ kit }: { kit: boolean }) => {
  const [open, setOpen] = useState(false);
  return <Demo>
    <Button aria-expanded={open} onClick={() => setOpen(o => !o)}>Show panel</Button>
    <div className={`gm-panel${kit ? '' : ' gm-panel--ease'}${open ? ' is-open' : ''}`}>
      <Card><span>Report summary</span></Card>
    </div>
  </Demo>;
};

// A state change as a reader who asked for less motion sees it: at once, or still faded.
const State = ({ fade }: { fade: boolean }) => {
  const [presses, setPresses] = useState(0);
  const on = presses % 2 === 1;
  return <Demo>
    <Button aria-pressed={on} onClick={() => setPresses(n => n + 1)}>Change state</Button>
    <span key={presses} className={fade && presses > 0 ? 'm-fade-in' : undefined}>
      {on ? <Badge variant="success">Enabled</Badge> : <Badge>Disabled</Badge>}
    </span>
  </Demo>;
};

const specimens = [
  { id: 'after-load', do: () => <Notice enter />, dont: () => <Notice enter={false} /> },
  { id: 'every-change', do: () => <Count fade />, dont: () => <Count fade={false} /> },
  { id: 'durations', do: () => <Details slow={false} />, dont: () => <Details slow /> },
  { id: 'hover-at-once', do: () => <Hover fade={false} />, dont: () => <Hover fade /> },
  { id: 'easing', do: () => <Panel kit />, dont: () => <Panel kit={false} /> },
  { id: 'reduced', do: () => <State fade={false} />, dont: () => <State fade /> },
];

const meta: Meta = { title: 'Guidelines/Motion', parameters: { layout: 'fullscreen' } };
export default meta;

export const Motion: StoryObj = {
  name: 'Motion',
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
