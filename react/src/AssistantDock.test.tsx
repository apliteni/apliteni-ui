import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { AssistantDock, AssistantTools, KitWordsProvider, type AssistantDockProps, type AssistantTurn } from './index';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const QUESTION = 'Which invoices are overdue this month?';
const STEPS = [
  { label: 'Read 42 invoices', state: 'done' as const },
  { label: 'Compare the due dates', state: 'now' as const },
  { label: 'Write the answer', state: 'next' as const },
];
const turn = (status: AssistantTurn['status'], more: Partial<AssistantTurn> = {}): AssistantTurn =>
  ({ id: 't1', question: QUESTION, status, steps: STEPS, answer: 'Three invoices are overdue.', ...more });

function dock(props: Partial<AssistantDockProps> = {}) {
  const calls = { onSend: vi.fn(), onStop: vi.fn(), onRetry: vi.fn() };
  const view = render(<AssistantDock turns={[]} placeholder="Ask about your invoices" {...calls} {...props} />);
  return { ...calls, view, box: () => screen.getByRole('textbox', { name: 'Message' }) };
}

it('sends the trimmed message on Enter, clears the box and keeps the focus in it', async () => {
  const user = userEvent.setup();
  const { onSend, box } = dock();
  await user.click(box());
  await user.keyboard('  Which invoices are late?  {Enter}');
  expect(onSend).toHaveBeenCalledExactlyOnceWith('Which invoices are late?');
  expect(box()).toHaveValue('');
  expect(box()).toHaveFocus();
});

it('adds a line on Shift+Enter, and sends nothing while the box is empty', async () => {
  const user = userEvent.setup();
  const { onSend, box } = dock();
  await user.click(box());
  await user.keyboard('{Enter}');
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  await user.keyboard('First{Shift>}{Enter}{/Shift}second');
  expect(box()).toHaveValue('First\nsecond');
  expect(onSend).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Send' }));
  expect(onSend).toHaveBeenCalledExactlyOnceWith('First\nsecond');
});

it('sends a starter question when the reader picks it', async () => {
  const user = userEvent.setup();
  const { onSend } = dock({ starters: [QUESTION, 'Draft a reminder'] });
  expect(screen.getByText('Start with a question')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: QUESTION }));
  expect(onSend).toHaveBeenCalledExactlyOnceWith(QUESTION);
});

it('shows the steps as a status while the assistant works, and Stop in place of Send', async () => {
  const user = userEvent.setup();
  const { onSend, onStop, box } = dock({ turns: [turn('thinking')] });
  expect(screen.getByText('You asked:', { exact: false })).toHaveClass('ui-sr');
  const status = screen.getByRole('status');
  expect(within(status).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    'Read 42 invoices, done', 'Compare the due dates, in progress', 'Write the answer, not started',
  ]);
  expect(within(status).getByText('Compare the due dates').closest('li')).toHaveAttribute('aria-current', 'step');
  expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
  await user.click(box());
  await user.keyboard('Next question{Enter}');
  expect(onSend).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Stop' }));
  expect(onStop).toHaveBeenCalledOnce();
  expect(box()).toHaveFocus();
});

it('marks the answer busy while it comes in, and shows it in one piece under reduced motion', () => {
  const { view } = dock({ turns: [turn('answering')] });
  const answer = view.container.querySelector('.ui-assistant__answer');
  expect(answer).toHaveAttribute('aria-busy', 'true');
  expect(answer).toHaveTextContent('Three invoices are overdue.');
  cleanup();
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} }));
  const still = dock({ turns: [turn('answering')] });
  expect(still.view.container.querySelector('.ui-assistant__answer')).toHaveTextContent('');
  still.view.rerender(<AssistantDock turns={[turn('answered')]} placeholder="Ask about your invoices" onSend={still.onSend} onStop={still.onStop} onRetry={still.onRetry} />);
  expect(still.view.container.querySelector('.ui-assistant__answer')).toHaveAttribute('aria-busy', 'false');
  expect(still.view.container.querySelector('.ui-assistant__answer')).toHaveTextContent('Three invoices are overdue.');
});

it('shows a failed answer as an alert with Retry, which retries that turn', async () => {
  const user = userEvent.setup();
  const failed = turn('error', { error: { title: 'The answer did not arrive.', detail: 'Your question is saved.' } });
  const { onRetry, box } = dock({ turns: [failed] });
  expect(screen.getByRole('alert')).toHaveTextContent('The answer did not arrive. Your question is saved.');
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(onRetry).toHaveBeenCalledExactlyOnceWith(failed);
  expect(box()).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
});

it('opens the window from Ask assistant, and closes it on Escape and on Collapse with the focus back on the button', async () => {
  const user = userEvent.setup();
  const onOpenChange = vi.fn();
  dock({ form: 'window', pageHref: '/assistant', onOpenChange });
  const launcher = screen.getByRole('button', { name: 'Ask assistant' });
  expect(launcher).toHaveAttribute('aria-expanded', 'false');
  await user.click(launcher);
  const window = screen.getByRole('region', { name: 'Assistant' });
  expect(within(window).getByRole('heading', { level: 2, name: 'Assistant' })).toBeInTheDocument();
  expect(within(window).getByRole('link', { name: 'Open page' })).toHaveAttribute('href', '/assistant');
  expect(within(window).getByRole('textbox', { name: 'Message' })).toHaveFocus();
  expect(window.querySelector('.ui-assistant-window__body')).toHaveAttribute('tabindex', '0');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('region', { name: 'Assistant' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Ask assistant' })).toHaveFocus();
  await user.keyboard('{Enter}');
  await user.click(screen.getByRole('button', { name: 'Collapse' }));
  expect(screen.getByRole('button', { name: 'Ask assistant' })).toHaveFocus();
  expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
});

it.each([['defaultOpen', { defaultOpen: true }], ['open', { open: true }]] as const)('puts the focus in the message box of a window that is open at mount with %s', (_, props) => {
  dock({ form: 'window', ...props });
  expect(within(screen.getByRole('region', { name: 'Assistant' })).getByRole('textbox', { name: 'Message' })).toHaveFocus();
});

it('keeps the window open on an Escape or an Enter that ends an input method composition', () => {
  const onOpenChange = vi.fn();
  const { onSend, box } = dock({ form: 'window', defaultOpen: true, onOpenChange });
  fireEvent.change(box(), { target: { value: 'にほん' } });
  fireEvent.keyDown(box(), { key: 'Escape', isComposing: true });
  fireEvent.keyDown(box(), { key: 'Escape', keyCode: 229 });
  fireEvent.keyDown(box(), { key: 'Enter', keyCode: 229 });
  expect(screen.getByRole('region', { name: 'Assistant' })).toBeInTheDocument();
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(onSend).not.toHaveBeenCalled();
  fireEvent.keyDown(box(), { key: 'Escape' });
  expect(screen.queryByRole('region', { name: 'Assistant' })).toBeNull();
});

it('keeps a closing window on the page, hidden and inert, until its motion ends', async () => {
  const user = userEvent.setup();
  const { view } = dock({ form: 'window', defaultOpen: true });
  const window = view.container.querySelector('.ui-assistant-window')!;
  expect(window).toHaveClass('is-open');
  await user.keyboard('{Escape}');
  expect(window).toBeInTheDocument();
  expect(window).not.toHaveClass('is-open');
  expect(window).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByRole('button', { name: 'Ask assistant' })).toHaveFocus();
  await waitFor(() => expect(window).not.toBeInTheDocument());
});

it('scrolls to the newest turn when a turn is added, unless the reader scrolled up', () => {
  const scrollTo = vi.fn();
  HTMLElement.prototype.scrollTo = scrollTo;
  const first = [turn('answered')];
  const { view, onSend, onStop, onRetry } = dock({ form: 'window', defaultOpen: true, turns: first });
  const body = view.container.querySelector<HTMLElement>('.ui-assistant-window__body')!;
  Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1000 });
  Object.defineProperty(body, 'clientHeight', { configurable: true, value: 300 });
  const props = { form: 'window' as const, defaultOpen: true, placeholder: 'Ask about your invoices', onSend, onStop, onRetry };
  expect(scrollTo).toHaveBeenCalledOnce();
  scrollTo.mockClear();
  const second = [...first, turn('thinking', { id: 't2' })];
  view.rerender(<AssistantDock {...props} turns={second} />);
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 1000, behavior: 'smooth' });
  scrollTo.mockClear();
  body.scrollTop = 700;
  fireEvent.scroll(body);
  body.scrollTop = 200;
  fireEvent.scroll(body);
  view.rerender(<AssistantDock {...props} turns={[...second, turn('thinking', { id: 't3' })]} />);
  expect(scrollTo).not.toHaveBeenCalled();
  body.scrollTop = 700;
  fireEvent.scroll(body);
  view.rerender(<AssistantDock {...props} turns={[...second, turn('answered', { id: 't3' }), turn('thinking', { id: 't4' })]} />);
  expect(scrollTo).toHaveBeenCalledOnce();
  delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
});

it('waits for the fonts to settle before it scrolls to the newest turn', async () => {
  const scrollTo = vi.fn();
  HTMLElement.prototype.scrollTo = scrollTo;
  const fonts = Object.getOwnPropertyDescriptor(document, 'fonts');
  let loaded!: () => void;
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: new Promise<void>((resolve) => { loaded = resolve; }) } });
  try {
    const { view, onSend, onStop, onRetry } = dock({ form: 'window', defaultOpen: true, turns: [turn('answered')] });
    const body = view.container.querySelector<HTMLElement>('.ui-assistant-window__body')!;
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(body, 'clientHeight', { configurable: true, value: 300 });
    expect(scrollTo).not.toHaveBeenCalled();
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1024 });
    loaded();
    await waitFor(() => expect(scrollTo).toHaveBeenCalledOnce());
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 1024, behavior: 'smooth' });
  } finally {
    delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
    Reflect.deleteProperty(document, 'fonts');
    if (fonts) Object.defineProperty(document, 'fonts', fonts);
  }
});

it('follows a streamed answer that grows with the same turn count, until the reader scrolls up', () => {
  const scrollTo = vi.fn();
  HTMLElement.prototype.scrollTo = scrollTo;
  let resized: ResizeObserverCallback = () => undefined;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) { resized = callback; }
    observe() { return undefined; }
    disconnect() { return undefined; }
  });
  try {
    const { view, onSend, onStop, onRetry } = dock({ form: 'window', defaultOpen: true, turns: [turn('answering', { answer: 'Three' })] });
    const body = view.container.querySelector<HTMLElement>('.ui-assistant-window__body')!;
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(body, 'clientHeight', { configurable: true, value: 300 });
    const props = { form: 'window' as const, defaultOpen: true, placeholder: 'Ask about your invoices', onSend, onStop, onRetry };
    scrollTo.mockClear();
    view.rerender(<AssistantDock {...props} turns={[turn('answering', { answer: 'Three invoices are overdue.' })]} />);
    resized([], {} as ResizeObserver);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 1000, behavior: 'smooth' });
    scrollTo.mockClear();
    body.scrollTop = 700;
    fireEvent.scroll(body);
    body.scrollTop = 200;
    fireEvent.scroll(body);
    resized([], {} as ResizeObserver);
    expect(scrollTo).not.toHaveBeenCalled();
  } finally {
    delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
  }
});

it('does not scroll when the dock unmounts before the fonts settle', async () => {
  const scrollTo = vi.fn();
  HTMLElement.prototype.scrollTo = scrollTo;
  const fonts = Object.getOwnPropertyDescriptor(document, 'fonts');
  let loaded!: () => void;
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: new Promise<void>((resolve) => { loaded = resolve; }) } });
  try {
    const { view } = dock({ form: 'window', defaultOpen: true, turns: [turn('answered')] });
    const body = view.container.querySelector<HTMLElement>('.ui-assistant-window__body')!;
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(body, 'clientHeight', { configurable: true, value: 300 });
    expect(scrollTo).not.toHaveBeenCalled();
    view.unmount();
    loaded();
    await Promise.resolve();
    expect(scrollTo).not.toHaveBeenCalled();
  } finally {
    delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
    Reflect.deleteProperty(document, 'fonts');
    if (fonts) Object.defineProperty(document, 'fonts', fonts);
  }
});

it('cancels the frame the fonts settle scheduled when the dock unmounts first', async () => {
  const scrollTo = vi.fn();
  HTMLElement.prototype.scrollTo = scrollTo;
  const fonts = Object.getOwnPropertyDescriptor(document, 'fonts');
  let loaded!: () => void;
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: new Promise<void>((resolve) => { loaded = resolve; }) } });
  let frame: FrameRequestCallback | null = null;
  let cancelled = 0;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { frame = cb; return 1; });
  vi.stubGlobal('cancelAnimationFrame', () => { cancelled += 1; });
  try {
    const { view } = dock({ form: 'window', defaultOpen: true, turns: [turn('answered')] });
    const body = view.container.querySelector<HTMLElement>('.ui-assistant-window__body')!;
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(body, 'clientHeight', { configurable: true, value: 300 });
    loaded();
    await waitFor(() => expect(frame).not.toBeNull());
    view.unmount();
    expect(cancelled).toBe(1);
    frame?.(performance.now());
    expect(scrollTo).not.toHaveBeenCalled();
  } finally {
    delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
    Reflect.deleteProperty(document, 'fonts');
    if (fonts) Object.defineProperty(document, 'fonts', fonts);
  }
});

it('keeps the first scroll across a StrictMode replay', async () => {
  const scrollTo = vi.fn();
  HTMLElement.prototype.scrollTo = scrollTo;
  const fonts = Object.getOwnPropertyDescriptor(document, 'fonts');
  let loaded!: () => void;
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: new Promise<void>((resolve) => { loaded = resolve; }) } });
  try {
    const view = render(<StrictMode>
      <AssistantDock form="window" defaultOpen turns={[turn('answered')]} placeholder="Ask about your invoices" onSend={() => undefined} onStop={() => undefined} onRetry={() => undefined} />
    </StrictMode>);
    const body = view.container.querySelector<HTMLElement>('.ui-assistant-window__body')!;
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1000 });
    Object.defineProperty(body, 'clientHeight', { configurable: true, value: 300 });
    expect(scrollTo).not.toHaveBeenCalled();
    loaded();
    await waitFor(() => expect(scrollTo).toHaveBeenCalledOnce());
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 1000, behavior: 'smooth' });
  } finally {
    delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
    Reflect.deleteProperty(document, 'fonts');
    if (fonts) Object.defineProperty(document, 'fonts', fonts);
  }
});

it('lists past conversations under History, with search, and opens the one the reader picks', async () => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  const onNewChat = vi.fn();
  render(<AssistantTools current="overdue" onOpen={onOpen} onNewChat={onNewChat} conversations={[
    { id: 'overdue', title: QUESTION, date: 'Today' },
    { id: 'vat', title: 'Explain the VAT on invoice INV-2019', date: '9 Dec' },
  ]} />);
  await user.click(screen.getByRole('button', { name: 'History' }));
  const panel = screen.getByRole('dialog', { name: 'History' });
  expect(within(panel).getByRole('combobox', { name: 'Search the conversations' })).toHaveFocus();
  expect(within(panel).getByRole('option', { name: 'Which invoices are overdue this month? Today' })).toHaveAttribute('aria-selected', 'true');
  await user.keyboard('VAT');
  expect(within(panel).getAllByRole('option').map((option) => option.textContent)).toEqual(['Explain the VAT on invoice INV-2019 9 Dec']);
  await user.keyboard('{ArrowDown}{Enter}');
  expect(onOpen).toHaveBeenCalledExactlyOnceWith('vat');
  await user.click(screen.getByRole('button', { name: 'New chat' }));
  expect(onNewChat).toHaveBeenCalledOnce();
});

it('turns New chat off when no conversation is open', () => {
  render(<AssistantTools conversations={[]} onOpen={() => undefined} onNewChat={() => undefined} />);
  expect(screen.getByRole('button', { name: 'New chat' })).toBeDisabled();
});

it('takes its words from the kit words', () => {
  render(<KitWordsProvider words={{ send: 'Отправить', message: 'Сообщение', askAssistant: 'Спросить ассистента' }}>
    <AssistantDock turns={[]} placeholder="Вопрос" onSend={() => undefined} onStop={() => undefined} onRetry={() => undefined} />
    <AssistantDock form="window" turns={[]} placeholder="Вопрос" onSend={() => undefined} onStop={() => undefined} onRetry={() => undefined} />
  </KitWordsProvider>);
  expect(screen.getByRole('textbox', { name: 'Сообщение' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Отправить' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Спросить ассистента' })).toBeInTheDocument();
});
