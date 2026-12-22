// What ./dialog gives Modal and Drawer alike: while a dialog leaves, it keeps the content it
// showed while open. A caller that clears its state on close, as an edit form often does,
// must not empty the title, a field label or the footer while the panel fades or slides:
// the label's line would go, and the panel would change its height under the reader. #987
//
// Limits: jsdom runs no transition, so each test states the panel's timing, and the panel
// stays mounted only because its transitionend never comes.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition, Suspense, useState, type ReactNode } from 'react';
import { afterEach, vi } from 'vitest';
import { Drawer } from './Drawer';
import { Modal } from './Modal';
import { Toast, useToast } from './Toast';

const slow = (selector: string) => {
  const style = document.createElement('style');
  style.dataset.fixture = '';
  style.textContent = `${selector} { transition-duration: 10s; }`;
  document.head.appendChild(style);
};
const text = (selector: string) => document.querySelector(selector)?.textContent;
afterEach(() => document.head.querySelectorAll('style[data-fixture]').forEach((s) => s.remove()));

it('a Modal keeps what it showed while open until it has left', () => {
  slow('.rx-modal');
  const shown = (field: string | null) => <Modal open={field !== null} title={`Edit ${field ?? ''}`} onClose={() => {}}
    footer={field && <button type="button">Save</button>}><label>{field ?? ''}</label></Modal>;
  const { rerender } = render(shown('phone'));
  rerender(shown(null));
  expect(document.querySelector('.rx-scrim')).not.toBeNull();
  expect([text('.rx-modal__title'), text('.rx-modal__body label'), text('.rx-modal__foot')]).toEqual(['Edit phone', 'phone', 'Save']);
  rerender(shown('email'));
  expect(text('.rx-modal__title')).toBe('Edit email');
});

it('a Drawer keeps what it showed while open until it has left', () => {
  slow('.ui-drawer__panel');
  const shown = (name: string | null) => <Drawer open={name !== null} title={name ?? ''} onClose={() => {}}
    status={name && <span>Active</span>} footer={name && <button type="button">Revoke</button>}>{name}</Drawer>;
  const { rerender } = render(shown('Invoice reader'));
  rerender(shown(null));
  expect(document.querySelector('.ui-drawer')).not.toBeNull();
  expect([text('.ui-drawer__title'), text('.ui-drawer__status'), text('.ui-drawer__body'), text('.ui-drawer__footer')])
    .toEqual(['Invoice reader', 'Active', 'Invoice reader', 'Revoke']);
});

// It holds only what React committed. A transition to "email" whose body suspends is
// dropped, so the screen still shows "phone". Closing then must leave with "phone", not
// with the dropped "email", which would suspend again and put the fallback in the
// dialog's place. #987
const never = new Promise<never>(() => {});
const Body = ({ field }: { field: string }) => { if (field === 'email') throw never; return <label>{field}</label>; };
type Show = (field: string | null) => void;
type Dialog = (field: string | null, body: ReactNode) => ReactNode;
function Dropped({ dialog, expose }: { dialog: Dialog; expose: (show: Show) => void }) {
  const [field, setField] = useState<string | null>('phone');
  expose(setField);
  return <>{dialog(field, field && <Body field={field} />)}</>;
}
const leaveAfterDroppedRender = (dialog: Dialog) => {
  let show: Show = () => {};
  render(<Suspense fallback={<p>Loading</p>}><Dropped dialog={dialog} expose={(s) => { show = s; }} /></Suspense>);
  act(() => { startTransition(() => show('email')); });
  act(() => { show('phone'); });
  act(() => { show(null); });
  expect(screen.queryByText('Loading')).toBeNull();
};

it('a Modal leaves with what React committed, not with a dropped render', () => {
  slow('.rx-modal');
  leaveAfterDroppedRender((field, body) => <Modal open={field !== null} title={`Edit ${field ?? ''}`} onClose={() => {}}>{body}</Modal>);
  expect([text('.rx-modal__title'), text('.rx-modal__body label')]).toEqual(['Edit phone', 'phone']);
});

it('a Drawer leaves with what React committed, not with a dropped render', () => {
  slow('.ui-drawer__panel');
  leaveAfterDroppedRender((field, body) => <Drawer open={field !== null} title={field ?? ''} onClose={() => {}}>{body}</Drawer>);
  expect([text('.ui-drawer__title'), text('.ui-drawer__body label')]).toEqual(['phone', 'phone']);
});

it('keeps the notification stack in the Tab cycle while the page behind the dialog is inert', async () => {
  const retry = vi.fn();
  function Content() {
    const [open, setOpen] = useState(false);
    const push = useToast();
    return (
      <>
        <button type="button" onClick={() => push({ tone: 'danger', title: 'Not saved', action: { label: 'Retry', onClick: retry } })}>Fail</button>
        <button type="button" onClick={() => setOpen(true)}>Open</button>
        <Modal open={open} title="Edit" onClose={() => setOpen(false)}><input aria-label="Name" /></Modal>
      </>
    );
  }
  const { container } = render(<Toast><Content /></Toast>);
  fireEvent.click(screen.getByRole('button', { name: 'Fail' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  await waitFor(() => expect(container).toHaveAttribute('inert'));
  expect(document.querySelector('.ui-toast-stack')).not.toHaveAttribute('inert');
  expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  const action = screen.getByRole('button', { name: 'Retry' });
  const dismiss = screen.getByRole('button', { name: 'Dismiss' });
  const close = screen.getByRole('button', { name: 'Close' });
  await userEvent.tab();
  expect(action).toHaveFocus();
  await userEvent.tab();
  expect(dismiss).toHaveFocus();
  await userEvent.tab();
  expect(close).toHaveFocus();
  await userEvent.tab({ shift: true });
  expect(dismiss).toHaveFocus();
  await userEvent.click(action);
  expect(retry).toHaveBeenCalledTimes(1);
});

it('Escape on a focused notification dismisses the notification and leaves the dialog open', async () => {
  function Content() {
    const [open, setOpen] = useState(false);
    const push = useToast();
    return (
      <>
        <button type="button" onClick={() => push({ tone: 'danger', title: 'Not saved', action: { label: 'Retry', onClick() {} } })}>Fail</button>
        <button type="button" onClick={() => setOpen(true)}>Open</button>
        <Modal open={open} title="Edit" onClose={() => setOpen(false)}><input aria-label="Name" /></Modal>
      </>
    );
  }
  render(<Toast><Content /></Toast>);
  fireEvent.click(screen.getByRole('button', { name: 'Fail' }));
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  await userEvent.tab();
  const action = screen.getByRole('button', { name: 'Retry' });
  expect(action).toHaveFocus();
  fireEvent.keyDown(action, { key: 'Escape' });
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByText('Not saved').closest('.ui-toast')).toHaveClass('is-leaving');
});
