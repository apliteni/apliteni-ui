import { act, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { useState } from 'react';
import { afterEach, vi } from 'vitest';
import { Modal } from './Modal';
import { tabbablesIn } from './dialog';
import {
  parseColour, substitute, tokensFor,
  // @ts-expect-error -- untyped JS module, deliberately shared across the two gates.
} from '../../stories/lib/contrast.js';

afterEach(() => {
  vi.useRealTimers();
  document.head.querySelectorAll('style[data-fixture]').forEach((s) => s.remove());
});

it('renders nothing when closed', () => {
  const { container } = render(<Modal open={false} title="X" onClose={() => {}} />);
  expect(container.querySelector('[role="dialog"]')).toBeNull();
});

it('uses the small panel only when size is small', () => {
  const { rerender } = render(<Modal open title="New campaign" onClose={() => {}}>body</Modal>);
  expect(screen.getByRole('dialog')).not.toHaveClass('rx-modal--lg');
  expect(screen.getByRole('dialog')).not.toHaveClass('rx-modal--sm');
  rerender(<Modal open title="New campaign" size="sm" onClose={() => {}}>body</Modal>);
  expect(screen.getByRole('dialog')).toHaveClass('rx-modal--sm');
});

// ---- motion ------------------------------------------------------------------
// Modal.css fades the scrim and raises the panel on `is-open`. jsdom runs no
// transition and computes only the longhands, never the shorthand the sheet writes,
// so these tests state the panel's timing themselves.
function panelTiming(css: string) {
  const style = document.createElement('style');
  style.dataset.fixture = '';
  style.textContent = `.rx-modal { ${css} }`;
  document.head.appendChild(style);
}
const scrim = () => document.querySelector('.rx-scrim');

it('styles the panel without is-open before it adds is-open', () => {
  const seen: (string | undefined)[] = [];
  const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains('rx-modal')) seen.push(scrim()?.className);
    return new DOMRect();
  });
  render(<Modal open title="New campaign" onClose={() => {}}>body</Modal>);
  spy.mockRestore();
  expect(seen).toEqual(['rx-scrim']);
  expect(scrim()).toHaveClass('is-open');
});

it('on close drops is-open and stays mounted until the panel\'s transitionend', () => {
  panelTiming('transition-duration: 10s;');
  const { rerender } = render(<Modal open title="New campaign" onClose={() => {}}>body</Modal>);
  rerender(<Modal open={false} title="New campaign" onClose={() => {}}>body</Modal>);
  expect(scrim()).not.toBeNull();
  expect(scrim()).not.toHaveClass('is-open');
  expect(scrim()).toHaveAttribute('inert');
  // Still role=dialog while it leaves, so it is hidden from assistive tech as well.
  expect(scrim()).toHaveAttribute('aria-hidden', 'true');
  fireEvent.transitionEnd(document.querySelector('.rx-modal')!);
  expect(scrim()).toBeNull();
});

it('unmounts on a timer sized from the computed transition when transitionend never comes', () => {
  vi.useFakeTimers();
  panelTiming('transition-duration: 250ms;');
  const { rerender } = render(<Modal open title="New campaign" onClose={() => {}}>body</Modal>);
  rerender(<Modal open={false} title="New campaign" onClose={() => {}}>body</Modal>);
  // 250ms, and the 50ms of slack that keeps the timer off the transition's last frame.
  act(() => { vi.advanceTimersByTime(299); });
  expect(scrim()).not.toBeNull();
  act(() => { vi.advanceTimersByTime(1); });
  expect(scrim()).toBeNull();
});

it('closes under the reduced-motion net\'s 0.01ms', async () => {
  panelTiming('transition-duration: 0.01ms !important;');
  const { rerender } = render(<Modal open title="New campaign" onClose={() => {}}>body</Modal>);
  rerender(<Modal open={false} title="New campaign" onClose={() => {}}>body</Modal>);
  await waitFor(() => expect(scrim()).toBeNull());
});

it('re-opened mid-exit, it stays open and takes the keyboard back', async () => {
  function Harness() {
    const [open, setOpen] = useState(true);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>Open</button>
        <Modal open={open} title="New campaign" onClose={() => setOpen(false)}>
          <input aria-label="Name" />
        </Modal>
      </>
    );
  }
  panelTiming('transition-duration: 10s;');
  render(<Harness />);
  await userEvent.keyboard('{Escape}');
  expect(scrim()).not.toHaveClass('is-open');
  await userEvent.click(screen.getByRole('button', { name: 'Open' }));
  expect(scrim()).toHaveClass('is-open');
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')));
  // The abandoned exit's transitionend arrives, and does not count. The end state alone
  // would not show it if it did — the Modal re-enters on its own — so what is asserted is
  // that nothing changes: no is-open dropped, no inert set, focus never sent to the opener.
  const changes: MutationRecord[] = [];
  const watch = new MutationObserver((records) => changes.push(...records));
  watch.observe(scrim()!, { attributes: true, attributeFilter: ['class', 'inert'], attributeOldValue: true });
  fireEvent.transitionEnd(document.querySelector('.rx-modal')!);
  changes.push(...watch.takeRecords());
  watch.disconnect();
  expect(changes.map((r) => `${r.attributeName} was ${r.oldValue}`)).toEqual([]);
  expect(document.activeElement).toBe(screen.getByLabelText('Name'));
  await userEvent.keyboard('{Escape}');
  expect(scrim()).not.toHaveClass('is-open');
});

it('closes on Escape', async () => {
  let closed = 0;
  render(<Modal open title="New campaign" onClose={() => { closed++; }}>body</Modal>);
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  await userEvent.keyboard('{Escape}');
  expect(closed).toBe(1);
});

it('focuses the first field in the body on open, not the header Close button', async () => {
  render(
    <Modal open title="New campaign" onClose={() => {}}>
      <input aria-label="Name" />
    </Modal>,
  );
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByLabelText('Name'));
  });
});

it('shows the split form: the text, then the action, then a picture that assistive technology skips', () => {
  const { rerender } = render(<Modal open title="How payouts work" onClose={() => {}} art="invoices" role="alertdialog"
    footer={<button type="button">Got it</button>}><p>Each working day we send one payout.</p></Modal>);
  const dialog = screen.getByRole('alertdialog', { name: 'How payouts work' });
  const body = dialog.querySelector('.rx-modal__body')!;
  expect(dialog).toHaveClass('rx-modal', 'rx-modal--split');
  expect([...body.children].map(part => part.className)).toEqual(['rx-modal__text', 'rx-modal__foot', 'rx-modal__art']);
  expect(dialog).toHaveAccessibleDescription('Each working day we send one payout.');
  expect(within(body.children[1] as HTMLElement).getByRole('button', { name: 'Got it' })).toBeInTheDocument();
  expect(body.children[2]).toHaveAttribute('aria-hidden', 'true');
  expect(body.children[2].querySelector('svg.ui-illo')).not.toBeNull();
  expect(within(dialog).queryByRole('img')).toBeNull();
  expect(dialog.querySelectorAll('.rx-modal__foot')).toHaveLength(1);
  rerender(<Modal open title="How payouts work" onClose={() => {}} art={<svg data-own="" />}>text</Modal>);
  expect(screen.getByRole('dialog').querySelector('.rx-modal__art[aria-hidden="true"] > svg[data-own]')).not.toBeNull();
  rerender(<Modal open title="New campaign" onClose={() => {}}>text</Modal>);
  expect(screen.getByRole('dialog')).not.toHaveClass('rx-modal--split');
  expect(screen.getByRole('dialog').querySelector('.rx-modal__art, .rx-modal__text')).toBeNull();
});

it('fills the picture half with surface-2 in dark, also with no theme attribute, and keeps surface-3 in light', () => {
  const sheet = './Modal.css';
  const css = readFileSync(new URL(sheet, import.meta.url), 'utf8');
  const style = document.createElement('style');
  style.setAttribute('data-fixture', '');
  document.head.appendChild(style);
  render(<Modal open title="How payouts work" onClose={() => {}} art="invoices">text</Modal>);
  const art = document.querySelector('.rx-modal__art')!;
  const fillIn = (theme: 'dark' | 'light' | null) => {
    const vars = tokensFor(theme ?? 'dark');
    style.textContent = substitute(css, vars);
    if (theme) document.documentElement.setAttribute('data-theme', theme);
    else document.documentElement.removeAttribute('data-theme');
    return parseColour(getComputedStyle(art).backgroundColor);
  };
  try {
    expect(fillIn(null)).toEqual(parseColour(tokensFor('dark').get('--surface-2')));
    expect(fillIn('dark')).toEqual(parseColour(tokensFor('dark').get('--surface-2')));
    expect(fillIn('light')).toEqual(parseColour(tokensFor('light').get('--surface-3')));
  } finally {
    document.documentElement.removeAttribute('data-theme');
  }
});

it('keeps Tab in the split form, closes it on Escape and gives the focus back to the opener', async () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>How payouts work</button>
        <Modal open={open} title="How payouts work" onClose={() => setOpen(false)} art="invoices"
          footer={<button type="button" onClick={() => setOpen(false)}>Got it</button>}>
          <p>Each working day we send one payout.</p>
        </Modal>
      </>
    );
  }
  render(<Harness />);
  const opener = screen.getByRole('button', { name: 'How payouts work' });
  opener.focus();
  await userEvent.click(opener);
  const dialog = await screen.findByRole('dialog', { name: 'How payouts work' });
  const names = new Map<Element | null, string>([
    [dialog.querySelector('.rx-modal__body'), 'body'],
    [within(dialog).getByRole('button', { name: 'Got it' }), 'Got it'],
    [within(dialog).getByRole('button', { name: 'Close' }), 'Close'],
  ]);
  const stops = [names.get(document.activeElement)];
  for (let n = 0; n < 3; n++) {
    await userEvent.tab();
    stops.push(names.get(document.activeElement));
  }
  expect(stops).toEqual(['Got it', 'Close', 'body', 'Got it']);
  expect(dialog.querySelector('.rx-modal__body')).toContainElement(within(dialog).getByRole('button', { name: 'Got it' }));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(document.activeElement).toBe(opener));
});

// A dialog that lets Tab wander into the page behind it is a dialog only in looks.
it('traps Tab inside the panel, wrapping both ways', async () => {
  render(
    <Modal open title="New campaign" onClose={() => {}}
      footer={<button type="button">Create</button>}>
      <input aria-label="Name" />
    </Modal>,
  );
  const close = screen.getByRole('button', { name: 'Close' });
  const create = screen.getByRole('button', { name: 'Create' });
  create.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(close);
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(create);
});

it('hides the page behind it and gives focus back to the opener on close', async () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>Open</button>
        <Modal open={open} title="New campaign" onClose={() => setOpen(false)}>
          <input aria-label="Name" />
        </Modal>
      </>
    );
  }
  const { container } = render(<Harness />);
  const opener = screen.getByRole('button', { name: 'Open' });
  opener.focus();
  await userEvent.click(opener);
  await waitFor(() => expect(container).toHaveAttribute('inert'));

  await userEvent.keyboard('{Escape}');
  await waitFor(() => {
    expect(container).not.toHaveAttribute('inert');
    expect(document.activeElement).toBe(opener);
  });
});

// The opener can leave the page while the dialog is up. Focus then goes where the vanilla
// overlay's returnFocus sends it: to whatever took the opener's id in the re-render, or
// else to the page — never left on a control inside the dialog that is leaving.
function Page({ open, swapped, id }: { open: boolean; swapped: boolean; id?: string }) {
  return (
    <>
      {swapped
        ? <button key="after" type="button" id={id}>Open again</button>
        : <button key="before" type="button" id={id}>Open</button>}
      <Modal open={open} title="New campaign" onClose={() => {}}><input aria-label="Name" /></Modal>
    </>
  );
}

it.each([
  ['whatever took its id', 'opener', () => screen.getByRole('button', { name: 'Open again' })],
  ['the page, with no id to follow', undefined, () => document.body],
] as const)('gives focus to %s when the opener was removed before close', async (_, id, expected) => {
  panelTiming('transition-duration: 10s;');
  const { rerender } = render(<Page open={false} swapped={false} id={id} />);
  screen.getByRole('button', { name: 'Open' }).focus();
  rerender(<Page open swapped={false} id={id} />);
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')));
  rerender(<Page open swapped id={id} />);
  rerender(<Page open={false} swapped id={id} />);
  expect(scrim()).not.toBeNull();
  expect(document.activeElement).toBe(expected());
});

// #262. A dialog whose body folds its fields inside a closed <details> opened with the
// reader left on <body>: focus() on a control the browser is not rendering is a silent
// no-op, and the trap counted the same unreachable controls when it looked for its ends.
// jsdom has no layout, so what it holds is the structural half — a closed disclosure, a
// `hidden` subtree, a disabled control. The visibility half is a browser's answer and is
// verified there.
function Folded({ link = false }: { link?: boolean }) {
  return (
    <>
      {link && <a href="#full">Open full page</a>}
      <details>
        <summary>Advanced options</summary>
        <label>Channel<select /></label>
      </details>
    </>
  );
}

const disclosure = () => screen.getByText('Advanced options');

it('opens onto the disclosure when the body folds its fields inside a closed <details>', async () => {
  render(<Modal open title="Item settings" onClose={() => {}}><Folded /></Modal>);
  await waitFor(() => expect(document.activeElement).toBe(disclosure()));
});

it('opens onto a visible link that sits before the folded fields', async () => {
  render(<Modal open title="Item settings" onClose={() => {}}><Folded link /></Modal>);
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Open full page' }));
  });
});

it('leaves folded fields out of the Tab cycle and takes them back when it opens', async () => {
  render(<Modal open title="Item settings" onClose={() => {}}><Folded /></Modal>);
  const close = screen.getByRole('button', { name: 'Close' });
  disclosure().focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(close);

  disclosure().closest('details')!.open = true;
  disclosure().focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('combobox'));
});

it('cycles neither a disabled nor a hidden control', async () => {
  render(
    <Modal open title="Item settings" onClose={() => {}}>
      <input aria-label="Name" />
      <input aria-label="Legacy id" disabled />
      <input aria-label="Note" hidden />
    </Modal>,
  );
  screen.getByLabelText('Name').focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
});

it('falls back to the dialog itself, and Shift+Tab wraps to the body, then Close', async () => {
  render(
    <Modal open title="Item settings" onClose={() => {}}>
      <input aria-label="Note" hidden />
    </Modal>,
  );
  const dialog = screen.getByRole('dialog');
  await waitFor(() => expect(document.activeElement).toBe(dialog));
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(document.querySelector('.rx-modal__body'));
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
});

// The scrim's mousedown is cancelled, and that is what lets the opener keep the focus
// the dialog hands back: the default action of mousedown moves focus to the nearest
// focusable ancestor of what was hit, and it runs after this handler has closed the
// dialog. jsdom runs no such default action, so it holds the cancellation; the focus it
// protects is proven in a browser.
it('cancels the scrim mousedown it dismisses on, and leaves one inside the panel alone', () => {
  let closed = 0;
  render(<Modal open title="Item settings" onClose={() => { closed++; }}>body</Modal>);
  const scrim = document.querySelector('.rx-scrim')!;
  const outside = createEvent.mouseDown(scrim);
  fireEvent(scrim, outside);
  expect([closed, outside.defaultPrevented]).toEqual([1, true]);

  const inside = createEvent.mouseDown(screen.getByRole('dialog'));
  fireEvent(screen.getByRole('dialog'), inside);
  expect([closed, inside.defaultPrevented]).toEqual([1, false]);
});

// The same list decides where the dialog opens and where the trap wraps, and Tab is the
// stricter of the two questions: a control with a negative tabindex answers focus() and is
// skipped by Tab, and one a disabled fieldset locks answers neither — outside that
// fieldset's first legend, which stays enabled.
it('steps over a control a disabled fieldset locks and keeps the first legend own', async () => {
  render(
    <Modal open title="Item settings" onClose={() => {}}>
      <fieldset disabled>
        <legend><label>Override <input /></label></legend>
        <label>Locked <input /></label>
      </fieldset>
    </Modal>,
  );
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Override')));
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
});

it('opens past a control only a script can focus', async () => {
  render(
    <Modal open title="Item settings" onClose={() => {}}>
      <a href="#full" tabIndex={-1}>Script only</a>
      <input aria-label="Name" />
    </Modal>,
  );
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Name')));
});

// A radio group is one Tab stop: its checked radio, or its first one while none is checked.
// A dialog that opened onto an unchecked radio drew the ring on the wrong choice (#1009).
it('opens onto the checked radio of a group, and wraps onto it', async () => {
  render(
    <Modal open title="Theme" onClose={() => {}}>
      <input type="radio" name="theme" aria-label="System" />
      <input type="radio" name="theme" aria-label="Light" defaultChecked />
      <input type="radio" name="theme" aria-label="Dark" />
    </Modal>,
  );
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Light')));
  // The checked radio is the last stop, so Tab from it wraps to Close.
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
});

it('opens onto the first radio of a group that has none checked', async () => {
  render(
    <Modal open title="Theme" onClose={() => {}}>
      <input type="radio" name="theme" aria-label="System" />
      <input type="radio" name="theme" aria-label="Light" />
    </Modal>,
  );
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('System')));
});

// The group's stop falls past a first radio Tab cannot reach, instead of dropping the
// whole group from the order (#1039). Each first radio is unchecked and unreachable.
it.each([
  ['hidden', <input type="radio" name="theme" aria-label="System" hidden />],
  ['in a disabled fieldset', <fieldset disabled><input type="radio" name="theme" aria-label="System" /></fieldset>],
  ['script-only', <input type="radio" name="theme" aria-label="System" tabIndex={-1} />],
])('opens onto the next radio when the first is %s', async (_case, first) => {
  render(
    <Modal open title="Theme" onClose={() => {}}>
      {first}
      <input type="radio" name="theme" aria-label="Light" />
      <input type="radio" name="theme" aria-label="Dark" />
    </Modal>,
  );
  await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Light')));
  const stops = tabbablesIn(screen.getByRole('dialog'));
  expect(stops.filter((el) => (el as HTMLInputElement).name === 'theme')).toEqual([screen.getByLabelText('Light')]);
});

// Any negative value, not the literal -1: `[tabindex]:not([tabindex="-1"])` matches a
// `tabindex="-2"` the browser's own cycle skips.
it('never wraps onto a control only a script can focus', async () => {
  render(
    <Modal open title="Item settings" onClose={() => {}}>
      <input aria-label="Name" />
      <a href="#full" tabIndex={-2}>Script only</a>
    </Modal>,
  );
  screen.getByLabelText('Name').focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
});

// labels-and-titles: title-is-heading — the dialog's title is a real heading, as
// the kit's own drawer and confirm titles are, not a div styled to look like one.
// The tag is checked here; the typeface it opts into is a stylesheet rule.
it('names the dialog with a heading, not a styled div', () => {
  render(<Modal open title="New campaign" onClose={() => {}}>body</Modal>);
  const heading = screen.getByRole('heading', { name: 'New campaign' });
  expect(heading.tagName).toBe('H2');
  expect(screen.getByRole('dialog')).toHaveAttribute('aria-labelledby', heading.id);
});

// button-labels: wordless-earns-it — the close control is a wordless button, so its
// name must reach a hover title as well as assistive technology. Button adds a title
// for an iconOnly control only when the caller sets no aria-label, and this one does.
it('gives the wordless close control a hover title', () => {
  render(<Modal open title="New campaign" onClose={() => {}}>body</Modal>);
  expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('title', 'Close');
});

// The body is a scroll region (Modal.css gives it :focus-visible), so a keyboard
// reader must be able to Tab into it and scroll it. The body's own tabindex makes it
// a stop without moving focus from the first control on open, which firstIn still
// reads from the body's descendants.
it('gives the scrolling body a keyboard stop', () => {
  render(<Modal open title="New campaign" onClose={() => {}}>body</Modal>);
  expect(document.querySelector('.rx-modal__body')).toHaveAttribute('tabindex', '0');
});

// accessibility-floor: tap-zone — to a coarse pointer, each 36px foot button reaches 44.
// A source read: jsdom resolves no @media and lays nothing out. The layer is tap-zone.css's
// `.ui-btn::after`, clamped to 100% + --tap-clear-y, so the foot's clearance has to give
// it 8px. stories/tap-zone.test.js measures a Confirm's foot at 390 in Chromium.
it('opens the foot to a coarse pointer, so each foot button reaches the 44px tap floor', () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const touch = read('./Modal.css').match(/@media \(pointer: coarse\) \{([^]*?)\n\}/)?.[1] ?? '';
  const clear = touch.match(/\.rx-modal__foot \{[^}]*--tap-clear-y: var\((--tap-[\w-]+)\);/)?.[1];
  expect(clear, 'Modal.css gives the foot no coarse-pointer clearance').toBeDefined();
  const px = Number(read('../../src/styles/tap-zone.css').match(new RegExp(`${clear}: var\\(--space-\\d+, (\\d+)px\\)`))?.[1]);
  expect(36 + px).toBeGreaterThanOrEqual(44);
});
