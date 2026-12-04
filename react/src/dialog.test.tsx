// What ./dialog gives Modal and Drawer alike: while a dialog leaves, it keeps the content it
// showed while open. A caller that clears its state on close, as an edit form often does,
// must not empty the title, a field label or the footer while the panel fades or slides:
// the label's line would go, and the panel would change its height under the reader. #987
//
// Limits: jsdom runs no transition, so each test states the panel's timing, and the panel
// stays mounted only because its transitionend never comes.
import { render } from '@testing-library/react';
import { afterEach } from 'vitest';
import { Drawer } from './Drawer';
import { Modal } from './Modal';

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
