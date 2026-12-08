import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Toast, useToast, type ToastNotice } from './Toast';

// The scroll decision is read from the stack's box and written back as the class that moves the
// box. When the stack's scroll height sits exactly on the edge of the box, the write changes the
// next read, and a layout effect that lists `scroll` as its own dependency re-runs forever (#1067).
// JSDOM lays nothing out, so the box is stubbed to flip at the edge; the real edge is a browser
// question. Its limit: it models the flip with a box whose bottom crosses the scroll height, not
// with the real viewport and page heights that a full-page screenshot reaches.
afterEach(() => { cleanup(); });
function Trigger({ notice }: { notice: ToastNotice }) {
  const push = useToast();
  return <button onClick={() => push(notice)}>Notify</button>;
}
it('settles when the stack height sits on the edge of its box', () => {
  const real = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function () {
    if (!this.classList.contains('rx-toast-stack')) return real.call(this);
    // The class pins the stack's top 16px from the view's top, so it moves the box's bottom edge
    // across the scroll height. Model the edge: below the scroll height while plain, above it
    // while scrolling.
    const scrolled = this.classList.contains('rx-toast-stack--scroll');
    return { height: 0, top: 0, bottom: scrolled ? 110 : 90, left: 0, right: 0, width: 0, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
  };
  const scrollHeight = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollHeight')!;
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true,
    get() { return this.classList.contains('rx-toast-stack') ? 100 : 0; } });
  try {
    expect(() => render(<Toast><Trigger notice={{ title: 'Saved' }} /></Toast>)).not.toThrow();
    const stack = document.querySelector('.rx-toast-stack')!;
    expect(stack).toHaveClass('rx-toast-stack--scroll');
  } finally {
    HTMLElement.prototype.getBoundingClientRect = real;
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', scrollHeight);
  }
});
