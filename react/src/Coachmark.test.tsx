import { createRef } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { composeStories } from '@storybook/react';
import { Coachmark, KitWordsProvider } from './index';
import * as stories from './Coachmark.stories';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const { Tip, WithLink, Closed } = composeStories(stories);
const DESCRIPTION = 'Export is new Download this list as a CSV file or an Excel file.';

const exportButton = () => screen.getByRole('button', { name: 'Export' });

it('shows a note named by its title, describes the part with the title and the text, and takes no focus', () => {
  render(<Tip />);
  const note = screen.getByRole('note', { name: 'Export is new' });
  expect(note).toHaveClass('ui-card', 'ui-card--accent', 'ui-coachmark');
  expect(exportButton()).toHaveAccessibleDescription(DESCRIPTION);
  expect(note).not.toContainElement(document.activeElement as HTMLElement);
  expect(document.body).toHaveFocus();
});

it('makes the close button the next Tab stop after the part, and the link the one after it', async () => {
  const user = userEvent.setup();
  render(<WithLink />);
  exportButton().focus();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  await user.tab();
  expect(screen.getByRole('link', { name: 'See the file format' })).toHaveAttribute('href', '#file-format');
  expect(screen.getByRole('link', { name: 'See the file format' })).toHaveFocus();
});

it('closes on Escape at the part, keeps the focus on the part and drops its description', async () => {
  const user = userEvent.setup();
  render(<Tip />);
  exportButton().focus();
  await user.keyboard('{Escape}');
  await vi.waitFor(() => expect(screen.queryByRole('note')).toBeNull());
  expect(exportButton()).toHaveFocus();
  expect(exportButton()).not.toHaveAttribute('aria-describedby');
});

it('closes on Escape in the tip and gives the focus back to the part', async () => {
  const user = userEvent.setup();
  render(<WithLink />);
  screen.getByRole('link', { name: 'See the file format' }).focus();
  await user.keyboard('{Escape}');
  expect(exportButton()).toHaveFocus();
  await vi.waitFor(() => expect(screen.queryByRole('note')).toBeNull());
});

it('calls onClose once for a press of Close, gives the focus to the part and ignores a second Escape', async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const part = createRef<HTMLButtonElement>();
  render(<><button type="button" ref={part}>Export</button>
    <Coachmark id="tip" target={part} title="Export is new" text="Download this list." onClose={onClose} /></>);
  await user.click(screen.getByRole('button', { name: 'Close' }));
  expect(exportButton()).toHaveFocus();
  await user.keyboard('{Escape}');
  await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole('note')).toBeNull();
  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('makes the tip inert as soon as it starts to fold, after the focus goes back to the part', async () => {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: false, media: query, onchange: null, addListener: () => undefined, removeListener: () => undefined,
    addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => false,
  }));
  const user = userEvent.setup();
  render(<WithLink />);
  screen.getByRole('button', { name: 'Close' }).focus();
  await user.keyboard('{Escape}');
  const note = document.querySelector('.ui-coachmark');
  expect(note).toHaveClass('is-folding');
  expect(note).toHaveAttribute('inert');
  expect(exportButton()).toHaveFocus();
  await vi.waitFor(() => expect(screen.queryByRole('note')).toBeNull());
});

it('names the close button with the kit word', () => {
  const part = createRef<HTMLButtonElement>();
  render(<KitWordsProvider words={{ close: 'Закрыть' }}>
    <Coachmark id="tip" target={part} title="Export is new" text="Download this list." onClose={() => undefined} />
  </KitWordsProvider>);
  expect(screen.getByRole('button', { name: 'Закрыть' })).toBeInTheDocument();
});

const box = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

function placed(part: DOMRect | null) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function rect(this: HTMLElement) {
    if (this.classList.contains('ui-coachmark')) return box(40, 120, 600, 90);
    return part ?? box(0, 0, 0, 0);
  });
  const target = createRef<HTMLButtonElement>();
  render(<>{part && <button type="button" ref={target}>Export</button>}
    <Coachmark id="tip" target={target} title="Export is new" text="Download this list." onClose={() => undefined} /></>);
  return screen.getByRole('note');
}

it('draws the line from the middle of the part above it down to the tip', () => {
  const note = placed(box(520, 56, 100, 44));
  expect(note.style.getPropertyValue('--ui-coachmark-x')).toBe('530px');
  expect(note.style.getPropertyValue('--ui-coachmark-reach')).toBe('20px');
  expect(note.querySelector('.ui-coachmark__line')).toHaveAttribute('aria-hidden', 'true');
});

it('moves the line with the part in the same callback that sees the part resize, before React renders again', async () => {
  let resized: ResizeObserverCallback = () => undefined;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) { resized = callback; }
    observe() { return undefined; }
    disconnect() { return undefined; }
  });
  let part = box(520, 56, 100, 44);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function rect(this: HTMLElement) {
    return this.classList.contains('ui-coachmark') ? box(40, 120, 600, 90) : part;
  });
  const target = createRef<HTMLButtonElement>();
  render(<><button type="button" ref={target}>Export</button>
    <Coachmark id="tip" target={target} title="Export is new" text="Download this list." onClose={() => undefined} /></>);
  const note = screen.getByRole('note');
  expect(note.style.getPropertyValue('--ui-coachmark-x')).toBe('530px');
  part = box(518.6, 56, 97.5, 44);
  resized([], {} as ResizeObserver);
  expect(note.style.getPropertyValue('--ui-coachmark-x')).toBe('527px');
  await act(async () => undefined);
  vi.unstubAllGlobals();
});

it('draws no line when the part is missing, below the tip or past its side', () => {
  expect(placed(null).querySelector('.ui-coachmark__line')).toBeNull();
  cleanup();
  vi.restoreAllMocks();
  expect(placed(box(520, 240, 100, 44)).querySelector('.ui-coachmark__line')).toBeNull();
  cleanup();
  vi.restoreAllMocks();
  const past = placed(box(700, 56, 100, 44));
  expect(past.querySelector('.ui-coachmark__line')).toBeNull();
  expect(past.style.getPropertyValue('--ui-coachmark-x')).toBe('');
});

it('shows the page without a tip when it starts closed', () => {
  render(<Closed />);
  expect(screen.queryByRole('note')).toBeNull();
  expect(exportButton()).not.toHaveAttribute('aria-describedby');
});
