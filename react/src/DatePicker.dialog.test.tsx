// A <DatePicker> in a Modal or a Drawer, split from DatePicker.test.tsx for the file limit.
// The panel is lifted over the body as a <Dropdown> panel is. why: docs/components/forms.md#date-picker
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DatePicker } from './DatePicker';
import { Field } from './Field';
import { Drawer } from './Drawer';
import { Modal } from './Modal';

const BODY = '.rx-modal__body, .ui-drawer__body';
/** A dialog body from 100px to 800px of an 844px view, with a 276px calendar and the
 *  trigger's bottom at `at.bottom`, which a test may move. The panel is as tall as its
 *  room lets it be, and scrolls the rest. JSDOM lays nothing out, so this holds the
 *  wiring. */
function layout(at: { bottom: number }, moving = false, view = 844) {
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(view);
  const box = (top: number, end: number, width = 280) =>
    ({ top, bottom: end, left: 20, right: 20 + width, width, height: end - top, x: 20, y: top, toJSON: () => ({}) }) as DOMRect;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.matches(BODY)) return box(100, 800);
    return this.matches('.ui-datepicker__trigger') ? box(at.bottom - 40, at.bottom) : box(0, 0, 0);
  });
  const shown = (el: HTMLElement) => Math.min(276, parseFloat(el.style.getPropertyValue('--ui-dropdown-avail')) || 276);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
    if (this.matches(BODY)) return 700;
    return this.matches('.ui-datepicker__panel') ? shown(this) : 0;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.matches('.ui-datepicker__panel') ? shown(this) : 0;
  });
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return this.matches('.ui-datepicker__panel') ? 276 : 0;
  });
  // The bodies scroll, and a moving dialog has a transform.
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, 'getComputedStyle').mockImplementation((e: Element) => {
    const style = real(e);
    return new Proxy(style, { get: (t, k) => {
      if (k === 'overflowY' && e.matches(BODY)) return 'auto';
      if (k === 'transform' && moving && e.matches('[aria-modal="true"]')) return 'matrix(1, 0, 0, 1, 0, 8)';
      const v = Reflect.get(t, k);
      return typeof v === 'function' ? v.bind(t) : v;
    } });
  });
}
const panelOf = () => document.querySelector('.ui-datepicker__panel') as HTMLElement;
describe('in a dialog', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const inModal = () => render(<Modal open title="Edit invoice" onClose={() => {}}>
    <Field label="Due">{({ id }) => <DatePicker id={id} defaultValue="2026-08" defaultOpen />}</Field>
  </Modal>);

  it('lifts the panel out of the dialog body, so the dialog edge does not clip it', () => {
    layout({ bottom: 300 });
    inModal();
    expect(panelOf().getAttribute('data-dd-lifted')).toBe('down');
    expect(panelOf().style.top).toBe(`${300 + 9}px`);
    // Measured against the viewport, as a Dropdown panel is.
    expect(panelOf().style.getPropertyValue('--ui-dropdown-avail')).toBe(`${844 - 300 - 9 - 8}px`);
  });

  // 235px below holds a list's 120px floor but not the 276px calendar, and above has more room.
  it('opens the whole calendar above when only part of it fits below', () => {
    layout({ bottom: 600 });
    inModal();
    expect(panelOf().getAttribute('data-dd-lifted')).toBe('up');
    expect(panelOf().style.bottom).toBe(`${844 - 560 + 9}px`);
    expect(panelOf().style.getPropertyValue('--ui-dropdown-avail')).toBe(`${560 - 9 - 8}px`);
  });

  // #1006: the Drawer body cut the calendar off at the footer.
  it('lifts the panel out of a Drawer body, above a trigger near its end', async () => {
    layout({ bottom: 760 });
    render(<Drawer open title="Edit product" onClose={() => {}}>
      <Field label="Expected from">{({ id }) => <DatePicker id={id} mode="day" defaultValue="2026-09-15" />}</Field>
    </Drawer>);
    await userEvent.setup().click(screen.getByRole('button', { name: /Expected from/ }));
    expect(panelOf().getAttribute('data-dd-lifted')).toBe('up');
    expect(panelOf().style.bottom).toBe(`${844 - (760 - 40) + 9}px`);
    expect(panelOf().style.getPropertyValue('--ui-dropdown-avail')).toBe(`${760 - 40 - 9 - 8}px`);
  });

  it('places the panel again when the dialog comes to rest after its slide', () => {
    const at = { bottom: 300 };
    layout(at);
    inModal();
    expect(panelOf().style.top).toBe(`${300 + 9}px`);
    at.bottom = 320;
    document.querySelector('.rx-modal')!.dispatchEvent(new Event('transitionend'));
    expect(panelOf().style.top).toBe(`${320 + 9}px`);
  });

  it('places the panel at once under reduced motion and waits on no dialog transition', () => {
    vi.stubGlobal('matchMedia', (q: string) => Object.assign(new EventTarget(), { matches: q.includes('reduce'), media: q }));
    try {
      layout({ bottom: 300 });
      inModal();
      expect(panelOf().getAttribute('data-dd-lifted')).toBe('down');
      expect(panelOf().style.top).toBe(`${300 + 9}px`);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps the panel unseen while the dialog still moves', () => {
    layout({ bottom: 300 }, true);
    inModal();
    expect(panelOf().style.visibility).toBe('hidden');
  });

  it('leaves a panel outside a dialog where its trigger hangs it', () => {
    render(<Field label="Due">{({ id }) => <DatePicker id={id} defaultValue="2026-08" defaultOpen />}</Field>);
    expect(panelOf().style.position).toBe('');
    expect(panelOf().hasAttribute('data-dd-lifted')).toBe(false);
  });
});

describe('with no room on either side', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  // #1006 at 844x390: 181px above the trigger and 151px below, and neither holds the calendar.
  it('opens the calendar as the bottom sheet when it fits on neither side of its trigger', async () => {
    layout({ bottom: 230 }, false, 390);
    render(<Drawer open title="Edit product" onClose={() => {}}>
      <Field label="Delivery date">{({ id }) => <DatePicker id={id} mode="day" defaultValue="2026-09-22" />}</Field>
    </Drawer>);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Delivery date/ }));
    expect(document.querySelector('.ui-datepicker__body.is-sheet')).not.toBeNull();
    expect(screen.getByRole('dialog', { name: 'Delivery date' })).toBeTruthy();
    expect(panelOf()).toBeNull();
    // The next open asks again, and a calendar that fits now is lifted again.
    await user.keyboard('{Escape}');
    vi.restoreAllMocks();
    layout({ bottom: 230 }, false, 844);
    await user.click(screen.getByRole('button', { name: /Delivery date/ }));
    expect(document.querySelector('.ui-datepicker__body.is-sheet')).toBeNull();
    expect(panelOf().getAttribute('data-dd-lifted')).toBe('down');
  });
  // A controlled caller shuts and opens it through `open`, which calls no handler inside.
  it('asks again when a controlled caller opens it, so a calendar that fits is lifted again', () => {
    layout({ bottom: 230 }, false, 390);
    const at = (open: boolean) => <Drawer open title="Edit product" onClose={() => {}}>
      <Field label="Delivery date">{({ id }) => <DatePicker id={id} mode="day" defaultValue="2026-09-22" open={open} />}</Field>
    </Drawer>;
    const { rerender } = render(at(true));
    expect(document.querySelector('.ui-datepicker__body.is-sheet')).not.toBeNull();
    rerender(at(false));
    vi.restoreAllMocks();
    layout({ bottom: 230 }, false, 844);
    rerender(at(true));
    expect(document.querySelector('.ui-datepicker__body.is-sheet')).toBeNull();
    expect(panelOf().getAttribute('data-dd-lifted')).toBe('down');
  });
});


it('places an initially open calendar sheet above its containing modal', () => {
  render(<Modal open title="Edit invoice" onClose={() => {}}>
    <DatePicker sheet defaultValue="2026-08" defaultOpen />
  </Modal>);
  const modal = document.querySelector<HTMLElement>('.rx-scrim')!;
  const sheet = document.querySelector<HTMLElement>('.ui-drawer')!;
  expect(modal.style.zIndex).toBe('calc(var(--z-overlay) + 1)');
  expect(sheet.style.zIndex).toBe('calc(var(--z-overlay) + 2)');
  expect(sheet).not.toHaveAttribute('inert');
  expect(sheet).toContainElement(document.activeElement as HTMLElement);
});
