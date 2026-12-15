import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Modal } from './Modal';
import { KeyValueList } from './KeyValueList';
import { Button } from './primitives/Button';

const meta: Meta<typeof Modal> = { id: 'react-modal', title: 'Components/Modal', component: Modal };
export default meta;

export const Playground: StoryObj<typeof Modal> = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>Open</Button>
        <Modal open={open} title="New campaign" onClose={() => setOpen(false)}
          footer={<Button variant="primary" onClick={() => setOpen(false)}>Create</Button>}>
          <div className="ui-field">
            <label className="ui-field__label" htmlFor="rx-modal-demo-name">Name</label>
            <input id="rx-modal-demo-name" className="ui-input" placeholder="e.g. Nutra — DE push" />
          </div>
          {/* The one textarea in the React catalogue: without it the touch-zoom
              gate next door covers only two of the net's three element kinds,
              and react/src/field-zoom.test.tsx pins that it stays.
              why: docs/foundations.md#a-field-is-16px-on-a-touch-screen */}
          <div className="ui-field">
            <label className="ui-field__label" htmlFor="rx-modal-demo-notes">Notes</label>
            <textarea id="rx-modal-demo-notes" className="ui-textarea" rows={3}
              placeholder="What this campaign is for" />
          </div>
        </Modal>
      </>
    );
  },
};

// The shape #262 was reported on: the body's fields are folded inside a closed
// <details>, so the field a dialog would reach for first is one focus cannot reach.
export const CollapsedForm: StoryObj<typeof Modal> = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>Open</Button>
        <Modal open={open} title="Item settings" onClose={() => setOpen(false)}
          footer={<Button variant="primary" onClick={() => setOpen(false)}>Save</Button>}>
          <a href="#full">Open full page</a>
          <details>
            <summary className="ui-focusable">Advanced options</summary>
            <div className="ui-field">
              <label className="ui-field__label" htmlFor="rx-modal-demo-channel">Channel</label>
              <select id="rx-modal-demo-channel" className="ui-select">
                <option>Email</option>
                <option>SMS</option>
              </select>
            </div>
          </details>
        </Modal>
      </>
    );
  },
};

// The shape #531 was reported on: a body of prose and nothing focusable in it. A
// browser makes an overflowing box a keyboard stop with no `tabindex` and no author
// rule, so this body IS one — and until #531 it answered with the browser's own
// outline, black in both themes. The ring is painted on the modal, because the body
// is flush with the panel's sides, the panel clips with `overflow: hidden`, and the
// body has no radius of its own. why: docs/foundations.md#the-focus-ring
export const LongNotice: StoryObj<typeof Modal> = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="primary" onClick={() => setOpen(true)}>Open</Button>
        <Modal open={open} title="Before you continue" onClose={() => setOpen(false)}
          footer={<Button variant="primary" onClick={() => setOpen(false)}>I understand</Button>}>
          {Array.from({ length: 14 }, (_, i) => (
            <p key={i} style={{ margin: 0 }}>
              Line {i + 1} of the notice: a plain sentence of prose, which is what makes
              this body a scroll container and nothing inside it a keyboard target.
            </p>
          ))}
        </Modal>
      </>
    );
  },
};

const payouts = [
  { label: 'Schedule', value: 'Each working day' },
  { label: 'Cut-off', value: '17:00' },
  { label: 'Arrives', value: 'Next working day' },
  { label: 'Paid to', value: 'Main account' },
];

const Explanation: StoryObj<typeof Modal> = {
  parameters: {
    layout: 'fullscreen',
    viewport: { options: {
      phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
      tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
      laptop: { name: 'Laptop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
    } },
  },
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button variant="ghost" onClick={() => setOpen(true)}>How payouts work</Button>
        <Modal open={open} title="How payouts work" onClose={() => setOpen(false)} art="invoices"
          footer={<Button variant="primary" onClick={() => setOpen(false)}>Got it</Button>}>
          <p>Each working day we add up the sales that cleared before the cut-off and send them to your bank account as one payout.</p>
          <KeyValueList form="strong" rows={payouts} />
        </Modal>
      </>
    );
  },
};
const at = (value: 'phone' | 'tablet' | 'laptop') => ({ ...Explanation, globals: { viewport: { value, isRotated: false } } });

export const ExplanationPhone = at('phone');
export const ExplanationTablet = at('tablet');
export const ExplanationLaptop = at('laptop');
